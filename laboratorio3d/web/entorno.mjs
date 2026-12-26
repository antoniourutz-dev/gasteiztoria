// Edificios del catastro fuera del Casco y el Ensanche. De cada uno se conocen la planta, el año y la altura.
// Uno puede tener varios cuerpos: los bajos, la torre o las naves de distinta altura.
// Cada zona es una sola malla con los edificios ordenados por año: cambiar de época solo mueve el final del
// rango que se dibuja. Las ventanas no son geometría, las pinta el sombreado a partir de `muro`.
import earcut from 'earcut'
import {unzlibSync} from 'fflate'
import {aAtlas} from './marco.mjs'

const {abs,cos,sin,hypot,floor,round,max,min}=Math
export const PRIMERA=10000 // primer número de pieza, por encima de los del levantamiento
const USOS=['','residential','publicServices','industrial','office','trade','ancillary','agriculture']
const hex=t=>t.split(' ').map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)))
// Tonos de ambiente según el uso y la década. No son los colores reales de cada fachada.
const VIEJA=hex('e6d6ba e2c29f d6b49b e9d8bd e6c6a9 dfc9ac d1b795'),LADRILLO=hex('d9b196 e4cbb0 d3ab8c e9d6bb dba98c eedfc6 cb9c80 e3cdb2')
const CLARA=hex('f0e8d8 e8ddc9 dfc6ab f3eee2 e4e0d6 dccab4'),NAVE=hex('c9cbc6 d5d1c5 bfc4c4 cfc8ba'),OTRA=hex('d8c9b2 cdbda4 dcd3c2')
const TEJA=hex('bc6749 ab523d c4694c ad604b b85741 b96f52'),PLANA=hex('c6c4be b9b6ae d0cdc6 aeaeab'),CHAPA=hex('cfd3d3 c3c6c4 d8d6cf c9b3a4')
const PASO=3.1

export function leerEntorno(buffer){
  const b=unzlibSync(new Uint8Array(buffer)),raw=b.byteOffset%4?b.slice():b
  const view=new DataView(raw.buffer,raw.byteOffset),size=view.getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+size)))
  let at=4+size
  const take=(Kind,n)=>{const a=new Kind(raw.buffer,raw.byteOffset+at,n);at+=a.byteLength;return a}
  const {n,cuerpos,anillos,puntos}=head,inicio=take(Int32Array,anillos*2)
  const base=take(Int16Array,n),anio=take(Int16Array,n),altos=take(Int16Array,cuerpos),giro=take(Int16Array,cuerpos),largo=take(Uint16Array,anillos)
  const plantas=take(Uint8Array,n),uso=take(Uint8Array,n),modo=take(Uint8Array,n),piezas=take(Uint8Array,n),subida=take(Uint8Array,cuerpos),partes=take(Uint8Array,cuerpos)
  const paso=puntos-anillos,split=()=>{const l=take(Uint8Array,paso),h=take(Uint8Array,paso);return Int16Array.from(l,(v,i)=>v|h[i]<<8)}
  const dx=split(),dz=split()
  const anillosDe=[]
  for(let i=0,ring=0,k=0;i<cuerpos;i++){
    const set=[]
    for(let j=0;j<partes[i];j++,ring++){
      let x=inicio[ring*2],z=inicio[ring*2+1];const p=[[x/10,z/10]]
      for(let q=1;q<largo[ring];q++,k++)p.push([(x+=dx[k])/10,(z+=dz[k])/10])
      set.push(p)
    }
    anillosDe.push(set)
  }
  // Primer cuerpo de cada edificio, y su altura mayor.
  const primero=new Uint32Array(n+1),alto=new Int16Array(n)
  for(let i=0;i<n;i++){
    primero[i+1]=primero[i]+piezas[i]
    for(let k=primero[i];k<primero[i+1];k++)alto[i]=max(alto[i],altos[k])
  }
  return {n,lado:head.lado,refs:head.refs,base,alto,anio,plantas,uso,modo,primero,altos,giro,subida,anillos:anillosDe}
}
// Recorte por el plano de la cumbrera.
function mitad(p,d,s){
  const out=[]
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length,a=d[i]*s,b=d[j]*s
    if(a>=0)out.push(p[i])
    if(a*b<0){const t=a/(a-b);out.push([p[i][0]+(p[j][0]-p[i][0])*t,p[i][1]+(p[j][1]-p[i][1])*t])}
  }
  return out
}
function lienzo(ox,oz,oy){
  let n=0,m=0,cap=4096,cai=8192
  let pos=new Int16Array(cap*4),nor=new Int8Array(cap*4),col=new Uint8Array(cap*4),muro=new Int16Array(cap*4),index=new Uint32Array(cai)
  const grow=(a,k)=>{const b=new a.constructor(k);b.set(a);return b}
  return {
    punto(x,y,z,nx,ny,nz,c,marca,u,l,v,id){
      if(n===cap){cap*=2;pos=grow(pos,cap*4);nor=grow(nor,cap*4);col=grow(col,cap*4);muro=grow(muro,cap*4)}
      const k=n*4
      pos[k]=round((x-ox)*10);pos[k+1]=round((y-oy)*10);pos[k+2]=round((z-oz)*10)
      nor[k]=nx*127;nor[k+1]=ny*127;nor[k+2]=nz*127
      col[k]=c[0];col[k+1]=c[1];col[k+2]=c[2];col[k+3]=marca
      muro[k]=round(u*10);muro[k+1]=round(l*10);muro[k+2]=max(-3000,min(9000,round(v*100)));muro[k+3]=id
      return n++
    },
    cara(a,b,c){if(m+3>cai){cai*=2;index=grow(index,cai)}index[m++]=a;index[m++]=b;index[m++]=c},
    get indices(){return m},
    fin(){return {pos:pos.slice(0,n*4),nor:nor.slice(0,n*4),col:col.slice(0,n*4),muro:muro.slice(0,n*4),index:n<65536?Uint16Array.from(index.subarray(0,m)):index.slice(0,m)}}
  }
}
const area=p=>p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0)
function edificio(out,e,i,suelo){
  // El edificio se apoya en el terreno que se dibuja; la altura es la medida sobre el suelo.
  const cotas=[];for(let k=e.primero[i];k<e.primero[i+1];k++)for(const [x,z]of e.anillos[k][0])cotas.push(suelo(...aAtlas(x,z)))
  const piso=cotas.reduce((a,b)=>a+b,0)/cotas.length,bajo=min(...cotas)-1.2
  for(let k=e.primero[i];k<e.primero[i+1];k++)cuerpo(out,e,i,k,piso,bajo)
}
function cuerpo(out,e,i,pieza,piso,bajo){
  const rings=e.anillos[pieza],id=PRIMERA+i,uso=USOS[e.uso[i]],year=e.anio[i],alto=e.altos[pieza]/10,nave=uso==='industrial'||uso==='agriculture'||uso==='ancillary'
  const rise=rings.length>1?0:e.subida[pieza]/10,alero=max(2,alto-rise),varios=e.primero[i+1]-e.primero[i]>1
  let plantas=nave?max(1,round(alero/5)):!varios&&e.plantas[i]||max(1,round(alero/PASO))
  if(!nave&&(alero/plantas<2.5||alero/plantas>4.6))plantas=max(1,round(alero/PASO))
  const paso=alero/plantas,peak=piso+alto,eave=piso+alero
  const azar=(i*2654435761>>>8)%997
  const tonos=nave?NAVE:uso!=='residential'&&uso?OTRA:year<1945?VIEJA:year<1985?LADRILLO:CLARA
  const teja=!nave&&(rise&&(uso==='residential'||year<1945)||year&&year<1945),pared=tonos[azar%tonos.length],techo=(teja?TEJA:nave?CHAPA:PLANA)[azar%4]
  const grado=e.modo[i]?2:e.plantas[i]?1:0,marcaMuro=grado<<4,marcaTecho=(teja?3:2)|min(1,grado)<<4
  const nx=cos(e.giro[pieza]/1e4),nz=sin(e.giro[pieza]/1e4)
  const pr=rings[0].map(([x,z])=>nx*x+nz*z),lo=min(...pr),hi=max(...pr),medio=(lo+hi)/2,half=max(.5,(hi-lo)/2)
  const dist=([x,z])=>nx*x+nz*z-medio,top=p=>rise?peak-abs(dist(p))*rise/half:peak
  for(const p of rings){
    // Hacia fuera en el contorno y hacia el patio en los huecos, con las caras giradas en el mismo sentido.
    const giro=(area(p)>0)===(p===rings[0])?1:-1
    for(let j=0;j<p.length;j++){
      const a=p[j],b=p[(j+1)%p.length],L=hypot(b[0]-a[0],b[1]-a[1])
      if(L<.05)continue
      const ax=giro*(b[1]-a[1])/L,az=-giro*(b[0]-a[0])/L,cuts=[[a,0],[b,L]],da=dist(a),db=dist(b)
      if(rise&&da*db<0){const t=da/(da-db);cuts.splice(1,0,[[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],L*t])}
      const ancho=L<2.4?0:nave?-L:L
      let prev
      for(const [q,u]of cuts){
        const y=top(q)
        const s=[out.punto(q[0],y,q[1],ax,0,az,pared,marcaMuro,u,ancho,(eave-y)/paso,id),out.punto(q[0],bajo,q[1],ax,0,az,pared,marcaMuro,u,ancho,(eave-bajo)/paso,id)]
        if(prev){const [q,r]=giro>0?[s,prev]:[prev,s];out.cara(q[0],q[1],r[1]);out.cara(q[0],r[1],r[0])}
        prev=s
      }
    }
  }
  for(const s of rise?[1,-1]:[0]){
    const polys=s?[mitad(rings[0],rings[0].map(dist),s)]:rings
    if(polys[0].length<3)continue
    const holes=[];let count=polys[0].length
    for(const p of polys.slice(1)){holes.push(count);count+=p.length}
    const k=s*rise/half,l=hypot(1,k),flat=polys.flat()
    const ids=flat.map(p=>out.punto(p[0],top(p),p[1],nx*k/l,1/l,nz*k/l,techo,marcaTecho,0,0,0,id))
    const t=earcut(flat.flat(),holes)
    for(let j=0;j<t.length;j+=3){
      const [a,b,c]=[t[j],t[j+1],t[j+2]],sube=(flat[b][1]-flat[a][1])*(flat[c][0]-flat[a][0])-(flat[b][0]-flat[a][0])*(flat[c][1]-flat[a][1])>0
      out.cara(ids[a],ids[sube?b:c],ids[sube?c:b])
    }
  }
}
// Zonas de más cercana a más lejana del centro.
export function* zonas(e,suelo,fuera){
  const sets=new Map()
  for(let i=0;i<e.n;i++){
    if(fuera(e.refs[i]))continue
    const [x,z]=e.anillos[e.primero[i]][0][0],k=floor(x/e.lado)+'_'+floor(z/e.lado)
    if(!sets.has(k))sets.set(k,[])
    sets.get(k).push(i)
  }
  const fecha=i=>e.anio[i]||9999
  const list=[...sets].map(([k,rows])=>{const [x,z]=k.split('_').map(n=>(+n+.5)*e.lado);return {x,z,rows}}).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))
  for(const {x,z,rows}of list){
    rows.sort((a,b)=>fecha(a)-fecha(b))
    const y=round(suelo(...aAtlas(x,z))),out=lienzo(x,z,y),anios=[],fines=[]
    for(const i of rows){
      edificio(out,e,i,suelo)
      if(anios.at(-1)!==fecha(i)){anios.push(fecha(i));fines.push(0)}
      fines[fines.length-1]=out.indices
    }
    yield {x,y,z,anios,fines,...out.fin()}
  }
}
