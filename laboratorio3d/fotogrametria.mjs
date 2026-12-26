// Comprime las teselas de la malla fotogramétrica que viajan con la web: L6 en toda la ciudad, L4 en la parte edificada
// y L3 en el Casco y el Ensanche. Cada tesela sale a malla/<número en fotogrametria.json>.bin.
//   geometría: enteros de 16 bits, menos triángulos donde no se nota y meshopt
//   imagen: KTX2 con ETC1S, que la tarjeta gráfica lee sin descomprimir (ocho veces menos memoria que un JPEG abierto)
// Uso: npm install --no-save ktx2-encoder@0.6.0 && node fotogrametria.mjs directorio-de-datos [parte] [partes]
// En directorio-de-datos/{L6,L4,L3} están los GLB que descarga fotogrametria.py. Necesita python3 con Pillow.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {deflateSync} from 'node:zlib'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {encodeToKTX2} from 'ktx2-encoder'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const [dir,parte=0,partes=1]=process.argv.slice(2),here=new URL('.',import.meta.url),{rutas}=JSON.parse(fs.readFileSync(new URL('fotogrametria.json',here)))
const out=new URL('malla/',here);fs.mkdirSync(out,{recursive:true})
// Por nivel: qué parte de los triángulos se queda, cuánto se puede mover la superficie, precisión de los vértices (m), y calidad y tamaño
// de la imagen. L4 se ve a más de 300 m, donde su foto a tres cuartos ya llena los píxeles de la pantalla.
const NIVEL={6:{queda:.5,error:2.4,grano:.25,calidad:90,foto:1},4:{queda:.5,error:.5,grano:.1,calidad:90,foto:.75},3:{queda:.5,error:.25,grano:.05,calidad:90,foto:1}}
const ABRIR=`import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA')
# La tarjeta gráfica exige lados múltiplos de cuatro.
w,h=(max(4,round(v*float(sys.argv[1])/4)*4)for v in im.size)
if (w,h)!=im.size: im=im.resize((w,h),Image.LANCZOS)
sys.stdout.buffer.write(w.to_bytes(4,'little')+h.to_bytes(4,'little')+im.tobytes())`
const suyas=rutas.map((r,i)=>[r,i,join(dir,r.slice(0,2),r.split('/').at(-1)+'.glb')]).filter(([r,i,f])=>+r[1]>2&&fs.existsSync(f)).filter((_,k)=>k%partes==parte)
const nada={log:console.log};console.log=()=>{} // el codificador escribe un informe por imagen
let bytes=0
for(const [ruta,i,file]of suyas){
  const destino=new URL(i+'.bin',out);if(fs.existsSync(destino))continue
  const {queda,error,grano,calidad,foto:escala}=NIVEL[ruta[1]],b=fs.readFileSync(file),size=b.readUInt32LE(12)
  const model=JSON.parse(b.subarray(20,20+size)),bin=b.subarray(28+size),prim=model.meshes[0].primitives[0]
  const read=(i,Kind,k)=>{const a=model.accessors[i],v=model.bufferViews[a.bufferView];const start=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new Kind(bin.buffer.slice(start,start+a.count*k*Kind.BYTES_PER_ELEMENT))}
  const pos=read(prim.attributes.POSITION,Float32Array,3),uv=read(prim.attributes.TEXCOORD_0,Float32Array,2),index=new Uint32Array(read(prim.indices,model.accessors[prim.indices].componentType===5123?Uint16Array:Uint32Array,1))
  const n=pos.length/3,vert=new Int16Array(n*4),tex=new Uint16Array(n*2)
  // El eje vertical de la malla es Z; el del atlas, Y.
  let lejos=1;for(const v of pos)lejos=Math.max(lejos,Math.abs(v))
  const paso=Math.max(grano,lejos/32000)
  for(let k=0;k<n;k++){
    vert[k*4]=Math.round(pos[k*3]/paso);vert[k*4+1]=Math.round(pos[k*3+2]/paso);vert[k*4+2]=Math.round(-pos[k*3+1]/paso)
    for(const j of[0,1])tex[k*2+j]=Math.round(Math.min(1,Math.max(0,uv[k*2+j]))*4095)
  }
  // El borde no se toca, para que las teselas sigan casando.
  const [ids]=MeshoptSimplifier.simplify(index,pos,3,Math.round(index.length*queda/3)*3,error/MeshoptSimplifier.getScale(pos,3),['LockBorder'])
  const [remap,unique]=MeshoptEncoder.reorderMesh(ids,true,false),v2=new Int16Array(unique*4),t2=new Uint16Array(unique*2)
  for(let k=0;k<n;k++)if(remap[k]!==0xffffffff){v2.set(vert.subarray(k*4,k*4+4),remap[k]*4);t2.set(tex.subarray(k*2,k*2+2),remap[k]*2)}
  const enc=(a,stride)=>Buffer.from(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(a.buffer),unique,stride))
  const w=model.bufferViews[model.images[0].bufferView],jpeg=bin.subarray(w.byteOffset||0,(w.byteOffset||0)+w.byteLength)
  const raw=execFileSync('python3',['-I','-c',ABRIR,String(escala)],{input:jpeg,maxBuffer:2**28}),lados={width:raw.readUInt32LE(0),height:raw.readUInt32LE(4)}
  const foto=Buffer.from(await encodeToKTX2(new Uint8Array(raw.subarray(8)),{isUASTC:false,qualityLevel:calidad,compressionLevel:2,generateMipmap:true,isPerceptual:true,isSetKTX2SRGBTransferFunc:true,imageDecoder:async data=>({data,...lados})}))
  const partesBin=[enc(v2,8),enc(t2,4),Buffer.from(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ids.buffer,ids.byteOffset,ids.byteLength),ids.length,4))]
  // Cabecera: paso, vértices, índices y lo que ocupan posiciones, coordenadas e índices; el resto es la imagen.
  const geo=deflateSync(Buffer.concat(partesBin),{level:9}),head=Buffer.alloc(32)
  head.writeFloatLE(paso,0);[unique,ids.length,...partesBin.map(p=>p.length),geo.length,0].forEach((v,k)=>head.writeUInt32LE(v,4+k*4))
  const todo=Buffer.concat([head,geo,foto]);fs.writeFileSync(destino,todo);bytes+=todo.length
  nada.log(ruta,`${index.length/3|0}→${ids.length/3|0} tri`,`geometría ${partesBin.map(p=>p.length>>10)} → ${geo.length>>10} KB`,lados.width+'×'+lados.height,(foto.length>>10)+' KB',(b.length>>10)+'→'+(todo.length>>10)+' KB')
}
nada.log(parte,suyas.length,'teselas',bytes>>20,'MB')
