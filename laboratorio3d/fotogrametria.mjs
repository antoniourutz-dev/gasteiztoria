// Empaqueta el nivel L6 de la malla fotogramétrica: posiciones y texturas en enteros, meshopt y WebP.
// Uso: node fotogrametria.mjs directorio-de-datos/malla-L6
import fs from 'node:fs'
import {join} from 'node:path'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const dir=process.argv[2],here=new URL('.',import.meta.url),rows=JSON.parse(fs.readFileSync(new URL('fotogrametria.json',here)))
const base=rows.rutas.filter(p=>p.startsWith('L6/')),parts=[],head=[];let at=0
const add=b=>{const start=at;parts.push(b);at+=b.length;const pad=-at&3;if(pad){parts.push(Buffer.alloc(pad));at+=pad}return [start,b.length]}
for(const path of base){
  const name=path.split('/').at(-1),b=fs.readFileSync(join(dir,name+'.glb')),size=b.readUInt32LE(12)
  const model=JSON.parse(b.subarray(20,20+size)),bin=b.subarray(28+size),prim=model.meshes[0].primitives[0]
  const read=(i,Kind,k)=>{const a=model.accessors[i],v=model.bufferViews[a.bufferView];const start=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new Kind(bin.buffer.slice(start,start+a.count*k*Kind.BYTES_PER_ELEMENT))}
  const pos=read(prim.attributes.POSITION,Float32Array,3),uv=read(prim.attributes.TEXCOORD_0,Float32Array,2),index=read(prim.indices,model.accessors[prim.indices].componentType===5123?Uint16Array:Uint32Array,1)
  const n=pos.length/3,vert=new Int16Array(n*4),tex=new Uint16Array(n*2)
  // El paso depende del tamaño de la tesela, unos 5 cm. El eje vertical de la malla es Z; el del atlas, Y.
  let lejos=1;for(const v of pos)lejos=Math.max(lejos,Math.abs(v))
  const paso=lejos/32000
  for(let i=0;i<n;i++){
    vert[i*4]=Math.round(pos[i*3]/paso);vert[i*4+1]=Math.round(pos[i*3+2]/paso);vert[i*4+2]=Math.round(-pos[i*3+1]/paso)
    for(const j of[0,1])tex[i*2+j]=Math.round(Math.min(1,Math.max(0,uv[i*2+j]))*65535)
  }
  // Desde lejos basta la mitad de los triángulos. El borde no se toca, para que las teselas sigan casando.
  const [kept]=MeshoptSimplifier.simplify(new Uint32Array(index),pos,3,Math.round(index.length/6)*3,2.4/MeshoptSimplifier.getScale(pos,3),['LockBorder'])
  const ids=kept,[remap,unique]=MeshoptEncoder.reorderMesh(ids,true,false)
  const v2=new Int16Array(unique*4),t2=new Uint16Array(unique*2)
  for(let i=0;i<n;i++)if(remap[i]!==0xffffffff){v2.set(vert.subarray(i*4,i*4+4),remap[i]*4);t2.set(tex.subarray(i*2,i*2+2),remap[i]*2)}
  const enc=(a,stride)=>Buffer.from(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(a.buffer),unique,stride))
  head.push({ruta:path,paso:+paso.toFixed(7),vertices:unique,indices:ids.length,pos:add(enc(v2,8)),uv:add(enc(t2,4)),index:add(Buffer.from(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ids.buffer),ids.length,4))),foto:add(fs.readFileSync(join(dir,name+'.webp')))})
}
fs.writeFileSync(new URL('fotogrametria.bin',here),Buffer.concat(parts))
rows.base=head
fs.writeFileSync(new URL('fotogrametria.json',here),JSON.stringify(rows))
console.log(head.length,'teselas',at,'bytes',head.reduce((a,h)=>a+h.indices/3,0),'triángulos')
