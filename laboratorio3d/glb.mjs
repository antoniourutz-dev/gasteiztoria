// glTF 2.0. Posición en metros y color RGBA lineal en un solo flujo por tesela.
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const ext='EXT_meshopt_compression'
function chunk(data,type,pad) {
  const part=Buffer.alloc(8+Math.ceil(data.length/4)*4,pad)
  part.writeUInt32LE(part.length-8); part.writeUInt32LE(type,4);part.set(data,8)
  return part
}
const linear=new Map()
function rgb(hex) {
  if(!linear.has(hex))linear.set(hex,hex.match(/../g).map(a=>Math.round((parseInt(a,16)/255)**2.2*255)))
  return linear.get(hex)
}
export class Tile {
  points=[]; colors=[]; partes=[]
  get count(){return this.points.length/9}
  tri(a,b,c,col,up=false) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
    const y=dz*ex-dx*ez
    if(Math.hypot(y,dx*ey-dy*ex,dy*ez-dz*ey)<1e-6)return
    if(up&&y<0)[b,c]=[c,b]
    this.points.push(...a,...b,...c)
    this.colors.push(rgb(col))
  }
  write(file,extras) {
    const scale=32, n=this.count*3
    assert(n>0)
    const raw=Buffer.alloc(n*12),min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
    for(let i=0;i<n;i++) {
      for(let j=0;j<3;j++){
        const f=Math.round(this.points[i*3+j]*scale)
        assert(Number.isFinite(f))
        raw.writeInt16LE(f,i*12+j*2)
        min[j]=Math.min(min[j],f);max[j]=Math.max(max[j],f)
      }
      raw.set(this.colors[Math.floor(i/3)],i*12+8);raw[i*12+11]=255
    }
    const packed=MeshoptEncoder.encodeGltfBuffer(raw,n,12,'ATTRIBUTES')
    const decoded=Buffer.alloc(raw.length)
    MeshoptDecoder.decodeGltfBuffer(decoded,n,12,packed,'ATTRIBUTES','NONE')
    assert(raw.equals(decoded))
    const material={pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1},doubleSided:true}
    const json={
      asset:{version:'2.0',generator:'Gasteiztoria · piloto',copyright:'DFA GeoAraba & Ayuntamiento de Vitoria-Gasteiz CC BY 4.0 · Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi'},
      extensionsRequired:[ext,'KHR_mesh_quantization'],extensionsUsed:[ext,'KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,scale:[1/scale,1/scale,1/scale]}],
      meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1},material:0}],extras:{...extras,partes:this.partes}}],
      materials:[material],
      accessors:[{bufferView:0,componentType:5122,count:n,type:'VEC3',min,max},
                 {bufferView:0,byteOffset:8,componentType:5121,count:n,normalized:true,type:'VEC4'}],
      buffers:[{byteLength:packed.length},{byteLength:raw.length,extensions:{[ext]:{fallback:true}}}],
      bufferViews:[{buffer:1,byteLength:raw.length,byteStride:12,target:34962,extensions:{
        [ext]:{buffer:0,byteOffset:0,byteLength:packed.length,byteStride:12,count:n,mode:'ATTRIBUTES',filter:'NONE'}}}]
    }
    const h=Buffer.alloc(12);h.write('glTF');h.writeUInt32LE(2,4)
    const out=Buffer.concat([h,chunk(Buffer.from(JSON.stringify(json)),0x4e4f534a,32),chunk(packed,0x004e4942,0)])
    out.writeUInt32LE(out.length,8);writeFileSync(file,out)
    return {bytes:out.length,triangulos:this.count,sha256:createHash('sha256').update(out).digest('hex'),min:min.map(x=>x/scale),max:max.map(x=>x/scale)}
  }
}
