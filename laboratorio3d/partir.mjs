// Copia las teselas propias de la malla fotográfica y anota cuáles son en la tabla que lee la página.
import fs from 'node:fs'
import {join} from 'node:path'
import {unzlibSync} from 'fflate'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
// Con toda la ciudad en pantalla un píxel abarca más de seis metros: las teselas L6 llevan otro índice, sobre los mismos vértices, que se aparta ocho como mucho.
// Va entre la geometría y la imagen, y la última casilla de la cabecera dice cuánto ocupa.
const TOLERANCIA=8;let antes=0,claros=0
function aclarar(b){
  const paso=b.readFloatLE(0),[vertices,indices,lp,lu,li,lg]=[4,8,12,16,20,24].map(k=>b.readUInt32LE(k)),geo=unzlibSync(b.subarray(32,32+lg))
  const pos=new Uint8Array(vertices*8),ids=new Uint8Array(indices*4)
  MeshoptDecoder.decodeVertexBuffer(pos,vertices,8,geo.subarray(0,lp));MeshoptDecoder.decodeIndexBuffer(ids,indices,4,geo.subarray(lp+lu,lp+lu+li))
  const corto=new Int16Array(pos.buffer),xyz=new Float32Array(vertices*3);for(let i=0;i<vertices;i++)for(let k=0;k<3;k++)xyz[i*3+k]=corto[i*4+k]*paso
  const [claro]=MeshoptSimplifier.simplify(new Uint32Array(ids.buffer),xyz,3,Math.floor(indices*.1/3)*3,TOLERANCIA,['LockBorder','ErrorAbsolute'])
  antes+=indices/3;claros+=claro.length/3
  const cuenta=Buffer.alloc(4);cuenta.writeUInt32LE(claro.length)
  const extra=Buffer.concat([cuenta,MeshoptEncoder.encodeIndexBuffer(new Uint8Array(claro.buffer,claro.byteOffset,claro.byteLength),claro.length,4)]),cabeza=Buffer.from(b.subarray(0,32))
  cabeza.writeUInt32LE(extra.length,28)
  return Buffer.concat([cabeza,b.subarray(32,32+lg),extra,b.subarray(32+lg)])
}
const out=process.argv[2],here=f=>new URL(f,import.meta.url),table=JSON.parse(fs.readFileSync(here('fotogrametria.json')));let bytes=0
table.propias=fs.readdirSync(here('malla/')).filter(f=>f.endsWith('.bin')).map(f=>parseInt(f)).sort((a,b)=>a-b)
for(const i of table.propias){const b=table.rutas[i].startsWith('L6/')?aclarar(fs.readFileSync(here('malla/'+i+'.bin'))):fs.readFileSync(here('malla/'+i+'.bin'));bytes+=b.length;fs.writeFileSync(join(out,'tiles','malla-'+i+'.z'),b)}
fs.writeFileSync(join(out,'fotogrametria.json'),JSON.stringify(table))
console.log(table.propias.length,'teselas propias de la malla fotográfica,',bytes,'bytes. Las de toda la ciudad, de lejos:',antes,'→',claros,'triángulos')
