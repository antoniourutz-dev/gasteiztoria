// MDS de 1 m con las teselas L4 de la malla de 2026. Salida: Int16 en dm sobre 510 m.
import fs from 'node:fs'
const [,,dir,index,out]=process.argv,t=JSON.parse(fs.readFileSync(index))
const X0=-7700,Z0=-4100,W=13000,H=7700,g=new Int16Array(W*H).fill(-32768);let tris=0,miss=0
t.rutas.forEach((p,q)=>{
  const name=p.split('/').at(-1);if(!name.includes('_lv4_'))return
  const f=dir+'/'+name+'.glb';if(!fs.existsSync(f)){miss++;return}
  const [ox,oy,oz]=[0,1,2].map(k=>t.origen[q*3+k]/10),b=fs.readFileSync(f),size=b.readUInt32LE(12),m=JSON.parse(b.subarray(20,20+size)),bin=b.subarray(28+size)
  for(const mesh of m.meshes)for(const prim of mesh.primitives){
    const read=(i,K,k)=>{const a=m.accessors[i],v=m.bufferViews[a.bufferView],s=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new K(bin.buffer.slice(s,s+a.count*k*K.BYTES_PER_ELEMENT))}
    const pos=read(prim.attributes.POSITION,Float32Array,3),ix=read(prim.indices,m.accessors[prim.indices].componentType===5123?Uint16Array:Uint32Array,1)
    for(let i=0;i<ix.length;i+=3){tris++
      const [a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],ax=pos[a]+ox-X0,az=-pos[a+1]+oz-Z0,ay=pos[a+2]+oy,bx=pos[b]+ox-X0,bz=-pos[b+1]+oz-Z0,by=pos[b+2]+oy,cx=pos[c]+ox-X0,cz=-pos[c+1]+oz-Z0,cy=pos[c+2]+oy
      const d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(d)<1e-6)continue
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5)),z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-.5)),z1=Math.min(H-1,Math.floor(Math.max(az,bz,cz)-.5))
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const px=x+.5-ax,pz=z+.5-az,u=(px*(cz-az)-(cx-ax)*pz)/d,v=((bx-ax)*pz-px*(bz-az))/d
        if(u<-1e-3||v<-1e-3||u+v>1.001)continue
        const h=Math.round((ay+u*(by-ay)+v*(cy-ay))*10),k=z*W+x;if(h>g[k])g[k]=h}
    }}
})
let n=0;for(const v of g)if(v>-32768)n++
fs.writeFileSync(out,Buffer.from(g.buffer));console.log(tris,'triángulos',n/1e6,'km²',miss,'faltan')
