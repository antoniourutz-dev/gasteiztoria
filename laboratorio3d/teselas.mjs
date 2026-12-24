import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import earcut from 'earcut'
import {Tile} from './glb.mjs'

const source=process.argv[3]||new URL('./ciudad.deflate64',import.meta.url)
const {edificios,terreno,arboles}=JSON.parse(inflateSync(Buffer.from(readFileSync(source,'utf8'),'base64')))
const dir=process.argv[2]||'salida/tiles'
mkdirSync(dir,{recursive:true})
const catalog={origen:[526750,4743800,510],epsg:25830,lado:350,teselas:{},total:edificios.length}
const unique=new Set(edificios.map(e=>e[0]))
assert.equal(unique.size,edificios.length)
function triangles(rings,dim,fn) {
  const arr=rings.flat(),holes=[]
  let index=0
  for(const r of rings.slice(0,-1)){index+=r.length/dim;holes.push(index)}
  const t=earcut(arr,holes,dim)
  const point=i=>arr.slice(t[i]*dim,t[i]*dim+dim).map(v=>v/10)
  for(let i=0;i<t.length;i+=3)fn([point(i),point(i+1),point(i+2)])
}
const terrain=new Tile()
for(const rings of terreno)triangles(rings,3,t=>terrain.tri(...t.map(([x,z,y])=>[x,y,z]),'b9b69f',true))
catalog.terreno=terrain.write(join(dir,'suelo.glb'),{fuente:'MDT 2017 geoEuskadi',evidencia:'documentado'})
// Grupos por punto de inserción. La copa y la altura son interpretaciones de intervalos.
const trees={}
for(const row of arboles){
  const [x,z]=row,k=(Math.floor((x+1750)/3500)+2)+'_'+(Math.floor((z+1750)/3500)+3)
  ;(trees[k]??=[]).push(row)
}
writeFileSync(join(dir,'arboles.json'),JSON.stringify(trees))
catalog.arboles=arboles.length
const colors={
  residential:['e6d6ba','e2c29f','d6b49b','e9d8bd','d7ac8e','e6c6a9','dfc9ac','d1b795'],
  publicServices:['cab594','d8c6a6'],industrial:['b6b9b3','c7beb0'],office:['d8c9b8','d3bda5'],
  trade:['d5b999','d2b799'],ancillary:['c5b29d','c1b09c']
}
const teja=['bc6749','ab523d','ce7250','ad604b','b85741','c17551']
function make(tile,block,meta,seed){
  const [rings,base,h,r,angle,mode,kind,nf,label,disp,npts,peri]=block
  const p={...meta,altura:h/10,cota:510+base/10,plantas:nf,rotulo:label,altura_fuente:mode,
    fuente_planta:'GeoAraba BU + Katastroa',fuente_alzado:peri?'PERI 2006 + tipología':'tipología',
    peri,tejado:'interpretado',clase:kind,subida:r/10,puntos:npts,dispersion:disp/10,
    evidencia:meta.proyeccion||mode==='rasante'?'conjetural':mode==='lidar'?'documentado':'interpretado',
    notas:meta.proyeccion?'Huella actual filtrada por año. Continuidad sin verificar.':mode==='rasante'?'Recinto sin cubierta acreditada.':'Alzado esquemático. La cumbrera se infiere.',
    inicio:tile.count}
  const wall=colors[meta.uso]||colors.ancillary
  const facade=wall[(seed+(meta.anio<1940?0:3))%wall.length]
  const roof=mode==='rasante'?'a9a890':!r?'958f85':meta.ensanche&&meta.anio>1960?'676769':teja[seed%teja.length]
  const nx=Math.cos(angle/1e4),nz=Math.sin(angle/1e4)
  const project=([x,z])=>nx*x+nz*z
  const polys=rings.map(a=>Array.from({length:a.length/2},(_,i)=>[a[i*2]/10,a[i*2+1]/10]))
  const offsets=polys[0].map(project)
  const low=Math.min(...offsets),high=Math.max(...offsets),half=(high-low)/2
  const dist=v=>project(v)-(low+high)/2
  const peak=(base+h)/10+(mode==='rasante'?.15:0)
  const top=v=>[v[0],peak-(r?Math.abs(dist(v))*r/(10*half):0),v[1]]
  const crossing=(a,b)=>a.map((v,i)=>v+(b[i]-v)*dist(a)/(dist(a)-dist(b)))
  const crosses=(a,b)=>dist(a)*dist(b)<0
  function wallStrip(a,b) {
    const A=top(a),B=top(b),C=[A[0],base/10-5,A[2]],D=[B[0],C[1],B[2]]
    tile.tri(A,C,B,facade);tile.tri(B,C,D,facade)
  }
  const eave=peak-r/10
  for(const ring of polys){
    let signed=0
    ring.forEach(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];signed+=x*v-u*z})
    const sign=(signed<0?-1:1)*(ring===polys[0]?1:-1)
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length]
      if(mode==='rasante')return
      if(r&&crosses(a,b)){const c=crossing(a,b);wallStrip(a,c);wallStrip(c,b)}
      else wallStrip(a,b)
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
      if(len<4.2||nf<2||h-r<54||ring!==polys[0])return
      const cols=Math.min(11,Math.floor(len/3.5)),floors=Math.min(8,nf,Math.floor((h-r)/26))
      const uv=(t,y)=>[a[0]+dx*t+sign*dz*.07/len,y,a[1]+dz*t-sign*dx*.07/len]
      for(let j=0;j<cols;j++){
        const mid=(j+.5)/cols,u=mid-.55/len,v=mid+.55/len
        for(let l=0;l<floors;l++){
          const y=eave-.97-l*(h-r)/(10*floors)
          const c=(l+j+seed)%7?'655f58':'947866'
          tile.tri(uv(u,y),uv(u,y-1.42),uv(v,y),c)
          tile.tri(uv(u,y-1.42),uv(v,y-1.42),uv(v,y),c)
        }
      }
    })
  }
  p.cubierta=tile.count
  // Cortar cada triángulo por el plano de cumbrera conserva concavidades y agujeros.
  triangles(rings,2,t=>{
    for(const side of r?[1,-1]:[1]){
      const poly=[]
      t.forEach((a,i)=>{
        const b=t[(i+1)%3]
        if(!r||dist(a)*side>=0)poly.push(top(a))
        if(r&&crosses(a,b))poly.push(top(crossing(a,b)))
      })
      for(let i=2;i<poly.length;i++)tile.tri(poly[0],poly[i-1],poly[i],roof,true)
    }
  })
  p.fin=tile.count
  assert(p.fin>p.cubierta&&p.altura_fuente&&p.evidencia&&p.fuente_planta&&p.fuente_alzado&&p.notas&&p.tejado)
  tile.partes.push(p)
}
for(const year of [1932,1957,1970,2026]){
  const records=catalog.teselas[year]={}
  mkdirSync(join(dir,String(year)),{recursive:true})
  const active=new Set()
  for(const id of [...new Set(edificios.map(e=>e[1]))].sort()){
    const tile=new Tile(),input=edificios.filter(e=>e[1]===id)
    const valid=input.filter(e=>year===2026||(e[2]&&e[2]<=year))
    const row=records[id]={entrada:input.length,emitidos:valid.length,fueraDeFecha:input.length-valid.length,partes:0}
    if(!valid.length)continue
    for(const [ref,,anio,ensanche,uso,blocks]of valid){
      assert(!active.has(ref));active.add(ref)
      for(const b of blocks)make(tile,b,{ref,anio,ensanche,uso,proyeccion:year!==2026},Number(ref.slice(4,8))+Number(ref.slice(-3)))
    }
    row.partes=tile.partes.length
    assert.equal(new Set(tile.partes.map(p=>p.ref)).size,valid.length)
    Object.assign(row,tile.write(join(dir,String(year),id+'.glb'),{id,year}))
    assert(row.bytes<2000000)
  }
  if(year===2026)assert.deepEqual(active,unique)
  const values=Object.values(records)
  console.log(year,active.size,values.reduce((s,t)=>s+t.partes,0),Math.max(...values.map(t=>t.bytes||0)),values.reduce((s,t)=>s+(t.triangulos||0),0))
}
writeFileSync(join(dir,'index.json'),JSON.stringify(catalog,null,2))
