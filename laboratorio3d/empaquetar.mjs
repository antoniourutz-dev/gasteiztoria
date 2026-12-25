import fs from 'node:fs'
import {join} from 'node:path'
import {deflateSync,inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
const out=process.argv[2]
const read=f=>fs.readFileSync(new URL(f,import.meta.url))
const compressed=Buffer.from(read('hitos.deflate64').toString(),'base64')
const b=inflateSync(compressed)
const {issues}=await validator.validateBytes(b)
assert.equal(issues.numErrors,0,JSON.stringify(issues.messages.slice(0,2)))
const model=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
const records=JSON.parse(read('hitos.json'))
assert.deepEqual(model.nodes.map(n=>n.name).sort(),records.filter(n=>!n.propio).map(n=>n.id).sort())
for(const h of records){
  Object.assign(h,{fuente_planta:'GeoAraba BU + geoEuskadi LiDAR 2017',fuente_alzado:h.doc,altura_fuente:'interpretada',tejado:'interpretado',evidencia:'interpretado',notas:h.detalle[0]})
}
fs.writeFileSync(join(out,'hitos.z'),compressed)
fs.writeFileSync(join(out,'hitos.json'),JSON.stringify(records))
fs.writeFileSync(join(out,'calles.json'),read('calles.json'))
const index=JSON.parse(fs.readFileSync(join(out,'index.json')))
let bytes=0
for(const key of Object.keys(index.teselas['2026'])){
  const src=fs.readFileSync(join(out,'2026',key+'.glb'))
  const stream=deflateSync(src,{level:9})
  assert(inflateSync(stream).equals(src))
  fs.writeFileSync(join(out,key+'.z'),stream);bytes+=stream.length
}
console.log('13 sectores comprimidos',bytes,'bytes. Hitos',compressed.length)
const src=JSON.parse(inflateSync(Buffer.from(read('ciudad.deflate64').toString(),'base64')))
index.barrios={}
for(const y of Object.keys(index.teselas)){
 const rows=src.edificios.filter(r=>y==='2026'||(r[2]&&r[2]<=+y))
 const e=rows.filter(r=>r[3]).length
 index.barrios[y]={ensanche:e,casco:rows.length-e,todo:rows.length}
 assert.equal(rows.length,Object.values(index.teselas[y]).reduce((a,r)=>a+r.emitidos,0))
}
fs.writeFileSync(join(out,'index.json'),JSON.stringify(index,null,2))
