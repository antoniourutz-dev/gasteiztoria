// Relieve general: 481 × 481 cotas en diferencias, con los bytes bajos y altos por separado.
export function relieve(buffer){
  const side=481,raw=new Uint8Array(buffer),n=side*side,out=new Uint16Array(n)
  const step=k=>(raw[k]|raw[k+n]<<8)<<16>>16
  for(let j=0,k=0,first=0;j<side;j++){
    let v=first+=step(k);out[k++]=v
    for(let i=1;i<side;i++){v+=step(k);out[k++]=v}
  }
  return out
}
