// Plano en vectores de toda la ciudad (plano.py): polígonos por clase y época, triangulados fuera del hilo principal.
import earcut from 'earcut'
import {unzlibSync} from 'fflate'

export const CLASES=10
export function triangular(buffer){
  const b=unzlibSync(new Uint8Array(buffer)),raw=b.byteOffset%4?b.slice():b,view=new DataView(raw.buffer,raw.byteOffset),size=view.getUint32(0,true)
  const {n,anillos,puntos,epocas}=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+size)));let at=4+size
  const take=(Kind,k)=>{const a=new Kind(raw.buffer.slice(raw.byteOffset+at,raw.byteOffset+at+k*Kind.BYTES_PER_ELEMENT));at+=a.byteLength;return a}
  const inicio=take(Int32Array,anillos*2),largo=take(Uint32Array,anillos),partes=take(Uint16Array,n),clase=take(Uint8Array,n),paso=puntos-anillos
  const split=()=>{const l=take(Uint8Array,paso),h=take(Uint8Array,paso);return Int16Array.from(l,(v,i)=>v|h[i]<<8)}
  const dx=split(),dz=split(),pos=new Float32Array(puntos*2),caras=[]
  // Final del rango de índices de cada clase y época: una época posterior solo alarga lo que se dibuja.
  const tramos=Array.from({length:CLASES+1},()=>({desde:-1,fines:epocas.map(()=>0)}))
  for(let i=0,ring=0,k=0,v=0;i<n;i++){
    const c=clase[i]>>4,e=clase[i]&15,plano=[],huecos=[],first=v
    for(let j=0;j<partes[i];j++,ring++){
      if(j)huecos.push(plano.length/2)
      let x=inicio[ring*2],z=inicio[ring*2+1];plano.push(x/10,z/10)
      for(let q=1;q<largo[ring];q++,k++)plano.push((x+=dx[k])/10,(z+=dz[k])/10)
    }
    pos.set(plano,first*2);v+=plano.length/2
    const t=tramos[c];if(t.desde<0)t.desde=caras.length
    for(const q of earcut(plano,huecos))caras.push(first+q)
    for(let q=e;q<epocas.length;q++)t.fines[q]=caras.length
  }
  return {pos,index:Uint32Array.from(caras),tramos,epocas}
}
