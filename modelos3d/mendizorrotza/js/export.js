/* Each primitive has a single repeating material and its own position bounds. */
async function modelFile(m){
  const a=m.v,geo=new ArrayBuffer(24*m.count/8),f=new Float32Array(geo),u=new Uint8Array(geo);
  const scene={asset:{version:"2.0",generator:"Mendizorrotza en el tiempo"},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0,name:"Mendizorrotza · "+m.year}],meshes:[{primitives:[]}],
    materials:[],textures:[],images:[],accessors:[],buffers:[],
    bufferViews:[{buffer:0,byteOffset:0,byteLength:geo.byteLength,byteStride:24,target:34962}],
    extras:{interpretacion:'Reconstrucción histórica aproximada en metros. Entorno interpretado a partir de vuelos y fotografías. Público ilustrativo. Materiales de Poly Haven, CC0, y procedurales. Lona adaptada de Zarateman, 2019, CC0.',cubiertas:m.roof,aficion:m.crowd}};
  let size=geo.byteLength,parts=[geo],total=0;
  let g=m.atlas.getContext('2d');g.fillStyle='white';g.fillRect(2030,0,18,24);
  for(let id=0;id<finishes.length;id++){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],start=total;
    const mask=!id||(id>=8&&id<=10)||id===21,cutout=mask||id===15||id===16;
    for(let i=0;i<m.count;i+=24){
      if(materialOf(a[i+3])!==id)continue;
      for(let j=i;j<i+24;j+=8){
        const t=total*6;
        for(let k=0;k<3;k++){
          let v=a[j+k];lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);
          f[t+k]=v;u[24*total+20+k]=Math.round(255*Math.pow(clamp((mask?1:1.51)*a[j+5+k]/255,0,1),2.2))
        }
        u[24*total+23]=255;
        f[t+3]=id?unpackUV(id,a[j+3]):(a[j+3]<0?2039:a[j+3])/2048;
        f[t+4]=id?a[j+4]:(a[j+3]<0?12:a[j+4])/2048;
        total++
      }
    }
    const count=total-start;
    if(!count)continue;
    let tex=id?films[id]:m.atlas;
    const image=await new Promise((ok,fail)=>tex.toBlob(b=>b?ok(b):fail(new Error('Textura')),cutout?'image/png':'image/jpeg',.93));
    const k=scene.images.length,off=start*24,n=scene.accessors.length;
    scene.meshes[0].primitives.push({attributes:{POSITION:n,TEXCOORD_0:n+1,COLOR_0:n+2},material:k});
    scene.materials.push({name:finishes[id]||'Campo y detalles',doubleSided:true,...(cutout?{alphaMode:'MASK',alphaCutoff:id?.32:.36}:{}),pbrMetallicRoughness:{baseColorTexture:{index:k},metallicFactor:0,roughnessFactor:1}});
    scene.accessors.push({bufferView:0,byteOffset:off,componentType:5126,count,type:'VEC3',min:lo,max:hi},{bufferView:0,byteOffset:off+12,componentType:5126,count,type:'VEC2'},{bufferView:0,byteOffset:off+20,componentType:5121,count,normalized:true,type:'VEC4'});
    scene.images.push({mimeType:image.type,bufferView:scene.bufferViews.length});scene.textures.push({source:k});
    scene.bufferViews.push({buffer:0,byteOffset:size,byteLength:image.size});
    let pad=(4-image.size%4)%4;parts.push(image,new Uint8Array(pad));size+=image.size+pad
  }
  if(total!==m.count/8)throw Error('Material desconocido');
  scene.buffers.push({byteLength:size});
  const json=new TextEncoder().encode(JSON.stringify(scene)),fill=new Uint8Array((4-json.length%4)%4).fill(32),j=json.length+fill.length;
  return new Blob([new Uint32Array([0x46546c67,2,28+j+size,j,0x4e4f534a]),json,fill,new Uint32Array([size,0x004e4942]),...parts],{type:'model/gltf-binary'})
}
async function exportGLB(m){
  let url=URL.createObjectURL(await modelFile(m)),a=document.createElement('a');a.href=url;
  a.download='Mendizorrotza-'+m.year+(m.roof?'':'-sin-cubiertas')+'.glb';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),40000)
}

