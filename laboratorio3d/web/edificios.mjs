import * as T from 'three'
// Una máscara de índices por nivel de detalle y año, con correspondencia a la parte original.
export function preparar(mesh,hitos){
 const g=mesh.geometry,partes=mesh.userData.partes
 const col=g.getAttribute('color'),a=col.array,old=a.slice(),lights=new Uint8Array(col.count)
 const owner=new Uint16Array(col.count/3),win=new Uint8Array(col.count/3)
 const refs=new Set()
 let cursor=0
 for(const [n,p]of partes.entries()){
   const ref=p.ref.slice(4)
   p.singular=hitos.find(m=>m.refs?.includes(ref)||m.prefijos?.some(k=>ref.startsWith(k)))
   refs.add(ref)
   for(let j=p.inicio;j<p.fin;j++){
     owner[j]=n
     const offset=j*12
     if(j>=p.cubierta)continue
     const r=a[offset],b=a[offset+2]
     if((r===33&&b===25)||(r===77&&b===34)){
       win[j]=1
       if(Math.floor(cursor++/2)%5<2)lights.fill(255,j*3,j*3+3)
     }
   }
 }
 g.setAttribute('luz',new T.BufferAttribute(lights,1,true))
 let level=null,year=0,selected
 function show(y,full,models){
   if(level===full&&y===year&&mesh.userData.models===models)return
   level=full;year=y;mesh.userData.models=models
   let c=0
   if(!g.index){g.setIndex(new T.BufferAttribute(new Uint32Array(col.count),1).setUsage(T.DynamicDrawUsage))}
   let out=g.index.array
   for(const p of partes){
     if(p.singular&&models&&p.singular.desde<=y||y!==2026&&(!p.anio||p.anio>y))continue
     for(let i=p.inicio;i<p.fin;i++){
       if(!full&&win[i])continue
       out[c++]=3*i;out[c++]=3*i+1;out[c++]=3*i+2
     }
   }
   g.index.needsUpdate=true;g.setDrawRange(0,c);mesh.visible=c!==0
 }
 function paint(ev,sel){
   a.set(old)
   selected=sel
   const past=year!==2026
   mesh.material.transparent=ev&&(past||partes.some(p=>p.evidencia==='conjetural'))
   mesh.material.forceSinglePass=true
   if(ev||sel)for(const p of partes){
     if(!ev&&p!==sel)continue
     for(let j=p.inicio*12;j<p.fin*12;j+=4){
       if(p===sel){a[j]=16;a[j+1]=130;a[j+2]=123;continue}
       if(past||p.evidencia==='conjetural'){a[j+3]=120;continue}
       if(p.evidencia==='interpretado'||j>=p.cubierta*12){
          const grey=.27*a[j]+.61*a[j+1]+.12*a[j+2]
          for(let k=0;k<3;k++)a[j+k]=grey*.88+a[j+k]*.12
       }
     }
   }
   col.needsUpdate=true
 }
 g.computeBoundingSphere()
 return {mesh,show,paint,refs,get selected(){return selected},pick(hit){return partes[owner[Math.floor(hit.face.a/3)]]}}
}
