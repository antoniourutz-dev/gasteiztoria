// Comprobar el contenedor con Khronos y la extensión por separado con meshoptimizer.
import validator from 'gltf-validator'
import {MeshoptDecoder} from 'meshoptimizer'
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const path=process.argv[2]||'salida/visor/tiles'
const index=JSON.parse(file(join(path,'index.json')))
let checked=0
await MeshoptDecoder.ready
async function check(name,row) {
  const b=file(join(path,name))
  assert.equal(row.bytes,b.byteLength)
  assert.equal(createHash('sha256').update(b).digest('hex'),row.sha256)
  const {issues}=await validator.validateBytes(b,{maxIssues:20})
  assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages))
  const end=20+b.readUInt32LE(12)
  const gltf=JSON.parse(b.subarray(20,end).toString())
  const {partes}=gltf.meshes[0].extras
  assert.equal(gltf.materials.length,1)
  const ext=gltf.bufferViews[0].extensions.EXT_meshopt_compression
  const out=Buffer.alloc(ext.count*ext.byteStride)
  MeshoptDecoder.decodeGltfBuffer(out,ext.count,ext.byteStride,b.subarray(end+8,end+8+ext.byteLength),ext.mode,ext.filter)
  assert.equal(ext.count,row.triangulos*3)
  for(let i=0;i<ext.count;i++)assert.equal(out[i*ext.byteStride+11],255)
  if(row.partes){
    assert.equal(partes.length,row.partes)
    assert.equal(new Set(partes.map(p=>p.ref)).size,row.emitidos)
    let last=0
    for(const p of partes){
      assert(p.altura_fuente&&p.evidencia&&p.fuente_planta&&p.fuente_alzado&&p.notas&&p.tejado==='interpretado')
      assert(p.inicio===last&&p.cubierta>=last&&p.cubierta<p.fin)
      assert(!p.proyeccion||(p.evidencia==='conjetural'&&p.anio&&p.anio<=gltf.meshes[0].extras.year))
      last=p.fin
    }
    assert.equal(last,row.triangulos)
  }
  checked++
}
await check('suelo.glb',index.terreno)
for(const [year,tiles]of Object.entries(index.teselas)){
  let n=0
  for(const [key,r]of Object.entries(tiles)){
    assert.equal(r.entrada,r.emitidos+r.fueraDeFecha)
    n+=r.emitidos
    if(r.emitidos)await check(year+'/'+key+'.glb',r)
  }
  if(year==='2026')assert.equal(n,index.total)
}
console.log(checked+' GLB. Contenedor, geometría, evidencia y conteos correctos.')
