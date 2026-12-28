// Malla del terreno: nodos juntos en la colina y cada vez más separados hacia los montes.
const eje=(()=>{
  const a=[0]
  for(let x=0;x<11900;){x+=x<300?6:x<650?12:x<1350?34:x<3600?92:x<6000?200:420;a.push(x)}
  return [...a.slice(1).reverse().map(v=>-v),...a]
})()
export const lado=eje.length
export function nodos(ground){
  const alturas=new Float32Array(lado*lado)
  for(let j=0,k=0;j<lado;j++)for(let i=0;i<lado;i++)alturas[k++]=ground(eje[i],eje[j])
  return {alturas}
}
// Cota de la malla tal como se dibuja, para que nada flote ni se hunda entre dos nodos.
export function sobreMalla(alturas){
  const celda=v=>{let a=0,b=lado-1;while(b-a>1){const m=(a+b)>>1;if(eje[m]<=v)a=m;else b=m}return a}
  return (x,z)=>{
    const i=celda(x),j=celda(z),u=(x-eje[i])/(eje[i+1]-eje[i]),v=(z-eje[j])/(eje[j+1]-eje[j]),k=j*lado+i
    const a=alturas[k],b=alturas[k+lado],c=alturas[k+1],d=alturas[k+lado+1]
    return u+v<=1?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v)
  }
}
// Dos detalles sobre los mismos nodos. De cerca, la cuadrícula fina llega hasta `BORDE` y fuera se aclara;
// de lejos se usa la clara en todo el terreno. Donde se juntan, cada celda grande recoge los nodos finos de su lado.
const BORDE=660,MEDIO=(lado-1)/2,INI=eje.indexOf(-BORDE),FIN=eje.indexOf(BORDE)
const claros=eje.map((v,i)=>i).filter(i=>{const v=Math.abs(eje[i]),k=Math.abs(i-MEDIO);return v>=BORDE||(v<276?k%4===0:v>=300&&(k-50)%3===0)})
function indices(){
  const fino=[],claro=[],c=claros,dentro=i=>i>=INI&&i<=FIN
  const quad=(out,a,b,p,q)=>{const n=(i,j)=>j*lado+i;out.push(n(a,p),n(a,q),n(b,p),n(a,q),n(b,q),n(b,p))}
  const cinta=(i,j,di,dj,k)=>Array.from({length:k},(_,t)=>(j+dj*t)*lado+i+di*t)
  for(let j=0;j<c.length-1;j++)for(let i=0;i<c.length-1;i++){
    const a=c[i],b=c[i+1],p=c[j],q=c[j+1],enX=dentro(a)&&dentro(b),enZ=dentro(p)&&dentro(q)
    quad(claro,a,b,p,q)
    if(enX&&enZ){for(let v=p;v<q;v++)for(let u=a;u<b;u++)quad(fino,u,u+1,v,v+1);continue}
    // Vecinas del cuadrado fino: un abanico desde el lado contrario.
    const n=(u,v)=>v*lado+u
    let borde=null,lejos=null
    if(enX&&p===FIN){borde=cinta(a,p,1,0,b-a+1).reverse();lejos=[n(a,q),n(b,q)]}
    else if(enX&&q===INI){borde=cinta(a,q,1,0,b-a+1);lejos=[n(b,p),n(a,p)]}
    else if(enZ&&a===FIN){borde=cinta(a,p,0,1,q-p+1);lejos=[n(b,q),n(b,p)]}
    else if(enZ&&b===INI){borde=cinta(b,p,0,1,q-p+1).reverse();lejos=[n(a,p),n(a,q)]}
    if(!borde){quad(fino,a,b,p,q);continue}
    for(let t=0;t<borde.length-1;t++)fino.push(borde[t],borde[t+1],lejos[0])
    fino.push(borde[0],lejos[0],lejos[1])
  }
  return {fino:Uint32Array.from(fino),claro:Uint32Array.from(claro)}
}
export function posiciones(alturas){
  const pos=new Float32Array(lado*lado*3),uv=new Float32Array(lado*lado*2)
  for(let j=0,k=0;j<lado;j++)for(let i=0;i<lado;i++,k++){
    pos.set([eje[i],alturas[k],eje[j]],k*3)
    uv.set([.48+eje[i]/9300,.53+eje[j]/9040],k*2)
  }
  return {pos,uv,...indices()}
}
const mix=(a,b,t)=>a+(b-a)*t,sat=v=>Math.min(1,Math.max(0,v))
const {sin,cos}=Math
// Prado, tierra pisada en torno a las casas y monte por encima de la llanada. Son colores de ambiente, no usos del suelo.
export function coloresSuelo(alturas,era){
  const out=new Uint8Array(lado*lado*4)
  for(let j=0,k=0;j<lado;j++)for(let i=0;i<lado;i++,k++){
    const x=eje[i],z=eje[j],h=alturas[k]
    const v=sin(x/156+sin(z/245))*12+cos(z/110+x/136)*6+sin(z/43+x/88)*3
    const xx=x+14-.125*z,zz=z+34
    let base=(xx/(era<2?60:96))**2+(zz/242)**2
    if(era===3&&xx<0||era>=4)base=Math.min(base,(xx/222)**2+(zz/331)**2)
    if(era>=7)base=Math.min(base,((x+14)/275)**2+((z-48)/392)**2)
    if(era>=9&&z>192)base=Math.min(base,(x/317)**2+((z-431)/458)**2)
    const town=era?sat((1.06-base)*3)*Math.min(.93,era*.25):0
    const wild=sat((h-70)/110)*(.75+.25*sin(x/390+z/510))
    const far=Math.hypot(x,z)>2600?.5+.5*sin(x/310+2*sin(z/420))*cos(z/270):0
    let c=[160+v,174+v,104+v]
    c=c.map((n,q)=>mix(n,[186,176,104][q],far*.38*(1-wild)))
    c=c.map((n,q)=>mix(n,[94,117,72][q],wild))
    c=c.map((n,q)=>mix(n,[203,179,136][q],town))
    out[k*4]=c[0];out[k*4+1]=c[1];out[k*4+2]=c[2];out[k*4+3]=1
  }
  return out
}
// Normales por cara, en bytes: cuatro por vértice para respetar la alineación de la GPU.
export function normales(pos){
  const out=new Int8Array(pos.length/3*4)
  for(let i=0,k=0;i<pos.length;i+=9,k+=12){
    const a=pos[i+3]-pos[i],b=pos[i+4]-pos[i+1],c=pos[i+5]-pos[i+2]
    const d=pos[i+6]-pos[i],e=pos[i+7]-pos[i+1],f=pos[i+8]-pos[i+2]
    const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,l=127/(Math.hypot(x,y,z)||1)
    for(let j=0;j<12;j+=4){out[k+j]=x*l;out[k+j+1]=y*l;out[k+j+2]=z*l}
  }
  return out
}
