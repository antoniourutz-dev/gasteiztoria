// Constructor de piezas con fecha. Cada vértice sabe cuándo nace, cuándo se termina, cuándo desaparece
// y entre qué cotas crece: la línea de tiempo entera cabe en un solo juego de vértices.
const {hypot,min,max,sqrt,abs,cos,sin,PI,ceil,round}=Math
export const SIEMPRE=6000
export class Obra{
  constructor(n=1<<14){this.n=0;this.cap=n;this.pos=new Float32Array(n*9);this.col=new Uint8Array(n*12);this.vida=new Uint16Array(n*12);this.cota=new Int16Array(n*6);this.fase(0,0);this.crece(0,0)}
  fase(start,end=start,death=SIEMPRE,evidence=1){this.v=[round(start*10),round(end*10),round(death*10)];this.e=evidence;return this}
  crece(y0,y1){this.y=[round(y0*10)-1,round(y1*10)+1];return this}
  tri(a,b,c,rgb,flag=0){
    if(this.n===this.cap){
      this.cap*=2
      for(const k of ['pos','col','vida','cota']){const old=this[k];this[k]=new old.constructor(old.length*2);this[k].set(old)}
    }
    const n=this.n++
    this.pos.set(a,n*9);this.pos.set(b,n*9+3);this.pos.set(c,n*9+6)
    for(let i=0;i<3;i++){
      const k=n*12+i*4
      this.col[k]=rgb>>16;this.col[k+1]=rgb>>8;this.col[k+2]=rgb;this.col[k+3]=flag|this.e<<4
      this.vida.set(this.v,k);this.vida[k+3]=+(flag===6) // el vidrio deja pasar el sol
      ;this.cota.set(this.y,n*6+i*2)
    }
  }
  quad(a,b,c,d,rgb,flag){this.tri(a,b,c,rgb,flag);this.tri(a,c,d,rgb,flag)}
  done(){const n=this.n;return {pos:this.pos.slice(0,n*9),col:this.col.slice(0,n*12),vida:this.vida.slice(0,n*12),cota:this.cota.slice(0,n*6)}}
}
export const tono=(c,d)=>[16,8,0].reduce((s,k)=>s|min(255,max(0,(c>>k&255)+d))<<k,0)
// Altura del arco apuntado sobre la línea de impostas, a `x` del eje. `k` rebaja la flecha.
export const ojiva=(x,w,k=1)=>k*sqrt(max(0,w*w-(abs(x)+w/2)**2))
const medio=(x,w)=>sqrt(max(0,w*w/4-x*x))

// Piezas de cantería en un sistema local (u, v, altura).
export function taller(obra,P){
  const quad=(a,b,c,d,rgb,f)=>obra.quad(P(...a),P(...b),P(...c),P(...d),rgb,f)
  const tri=(a,b,c,rgb,f)=>obra.tri(P(...a),P(...b),P(...c),rgb,f)
  // Muro de `a` a `b` con grosor `t` hacia la izquierda y la derecha del eje, y huecos que lo atraviesan.
  function muro(a,b,h0,h1,t,vanos=[],color=0xd0b38b,{flag=5,dentro=color,tapa=true}={}){
    const L=hypot(b[0]-a[0],b[1]-a[1]),du=(b[0]-a[0])/L,dv=(b[1]-a[1])/L
    const at=(s,side,h)=>[a[0]+du*s-dv*side,a[1]+dv*s+du*side,h]
    const both=(s0,s1,y0,y1,z0=y0,z1=y1)=>{
      for(const side of [t/2,-t/2])quad(at(s0,side,y0),at(s1,side,z0),at(s1,side,z1),at(s0,side,y1),side>0?color:dentro,flag)
    }
    const jamb=(s0,y0,s1,y1)=>quad(at(s0,t/2,y0),at(s1,t/2,y1),at(s1,-t/2,y1),at(s0,-t/2,y0),tono(color,-10),flag)
    let last=0
    for(const o of [...vanos].sort((p,q)=>p.c-q.c)){
      const {c,w,y0=h0,y1,forma='ojiva',k=1,vidrio,luces=0}=o,l=c-w/2,r=c+w/2,curve=forma==='ojiva'?x=>ojiva(x,w,k):forma==='medio'?x=>medio(x,w):()=>0
      if(l>last)both(last,l,h0,h1)
      if(y0>h0)both(l,r,h0,y0)
      jamb(l,y0,r,y0);jamb(l,y0,l,y1);jamb(r,y0,r,y1)
      const N=forma==='recto'?1:w>2?10:6
      for(let i=0;i<N;i++){
        const x0=-w/2+w*i/N,x1=-w/2+w*(i+1)/N,p=y1+curve(x0),q=y1+curve(x1)
        both(c+x0,c+x1,p,h1,q,h1);jamb(c+x0,p,c+x1,q)
        if(vidrio)quad(at(c+x0,0,y0),at(c+x1,0,y0),at(c+x1,0,q),at(c+x0,0,p),typeof vidrio==='number'?vidrio:0x3c4c62,6)
      }
      // Tracería: maineles y lancetas de piedra delante del vidrio.
      for(let i=1;i<luces;i++){
        const x=-w/2+w*i/luces,top=y1+curve(x)-.02
        for(const side of [.14,-.14])quad(at(c+x-.09,side,y0),at(c+x+.09,side,y0),at(c+x+.09,side,top),at(c+x-.09,side,top),0xe0cda6,0)
      }
      if(luces>1)for(let i=0;i<luces;i++){
        const m=w/luces,x=-w/2+m*(i+.5)
        for(let j=0;j<4;j++){
          const p=-m/2+m*j/4,q=p+m/4,f=z=>y1-m*.55+ojiva(z,m)
          for(const side of [.14,-.14])quad(at(c+x+p,side,f(p)),at(c+x+q,side,f(q)),at(c+x+q,side,f(q)+.17),at(c+x+p,side,f(p)+.17),0xe0cda6,0)
        }
      }
      last=r
    }
    if(last<L)both(last,L,h0,h1)
    for(const s of [0,L])quad(at(s,t/2,h0),at(s,-t/2,h0),at(s,-t/2,h1),at(s,t/2,h1),color,flag)
    if(tapa)quad(at(0,t/2,h1),at(L,t/2,h1),at(L,-t/2,h1),at(0,-t/2,h1),tono(color,8),flag)
  }
  function caja(u,v,h0,h1,w,d,color=0xd0b38b,flag=5,giro=0,rem=1){
    const c=cos(giro),s=sin(giro),p=(x,y,h,k=1)=>[u+k*(x*c-y*s),v+k*(x*s+y*c),h],q=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
    for(let i=0;i<4;i++){const [a,b]=[q[i],q[(i+1)%4]];quad(p(...a,h0),p(...b,h0),p(...b,h1,rem),p(...a,h1,rem),color,flag)}
    quad(...q.map(a=>p(...a,h1,rem)),tono(color,8),flag)
  }
  // Tronco de pirámide o cono de n lados.
  function fuste(u,v,h0,h1,r0,r1,n=8,color=0xd0b38b,flag=5,giro=PI/n){
    const p=(i,r,h)=>[u+r*cos(giro+i*2*PI/n),v+r*sin(giro+i*2*PI/n),h]
    for(let i=0;i<n;i++){
      if(r1>.01)quad(p(i,r0,h0),p(i+1,r0,h0),p(i+1,r1,h1),p(i,r1,h1),color,flag);else tri(p(i,r0,h0),p(i+1,r0,h0),[u,v,h1],color,flag)
      if(r1>.01)tri(p(i,r1,h1),p(i+1,r1,h1),[u,v,h1],color,flag)
    }
  }
  function poligono(points,h0,h1,color,flag=5){points.forEach((a,i)=>{const b=points[(i+1)%points.length];quad([...a,h0],[...b,h0],[...b,h1],[...a,h1],color,flag)})}
  function suelo(points,h,color,flag=7){for(let i=2;i<points.length;i++)tri([...points[0],h],[...points[i-1],h],[...points[i],h],color,flag)}
  // Bóveda de crucería sobre un tramo rectangular, con nervios.
  function boveda(u0,u1,v0,v1,hs,hk,color=0xe3d2b1,nervio=0xc9ae83){
    const N=8,um=(u0+u1)/2,vm=(v0+v1)/2,arc=t=>sqrt(max(0,1-abs(t)**1.75))
    const h=(s,t)=>hs+(hk-hs)*(max(arc(s),arc(t))*(1-.04*(s*s+t*t)))
    const p=(i,j)=>{const s=i/N*2-1,t=j/N*2-1;return [um+s*(u1-u0)/2,vm+t*(v1-v0)/2,h(s,t)]}
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      const [a,b,c,d]=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)]
      if((i<N/2)===(j<N/2)){tri(a,b,c,color);tri(a,c,d,color)}else{tri(a,b,d,color);tri(b,c,d,color)}
    }
    for(const sign of [1,-1])for(let i=0;i<N;i++){
      const [a,b]=[p(i,sign>0?i:N-i),p(i+1,sign>0?i+1:N-i-1)]
      costilla(a,b,.3,.34,nervio)
    }
    fuste(um,vm,hk-.5,hk-.02,.24,.5,8,nervio,0)
  }
  function costilla(a,b,w,d,color){
    const L=hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/L*w/2,y=(b[0]-a[0])/L*w/2,q=(p,s,h)=>[p[0]+s*x,p[1]+s*y,p[2]-h]
    quad(q(a,1,0),q(b,1,0),q(b,1,d),q(a,1,d),color,0);quad(q(a,-1,0),q(b,-1,0),q(b,-1,d),q(a,-1,d),color,0);quad(q(a,-1,d),q(b,-1,d),q(b,1,d),q(a,1,d),color,0)
  }
  // Arco fajón entre dos puntos en planta.
  function fajon(a,b,hs,hk,w=.55,color=0xc9ae83){
    const N=10,f=i=>{const t=i/N*2-1;return [a[0]+(b[0]-a[0])*i/N,a[1]+(b[1]-a[1])*i/N,hs+(hk-hs)*sqrt(max(0,1-abs(t)**1.75))]}
    for(let i=0;i<N;i++)costilla(f(i),f(i+1),w,.5,color)
  }
  function pilar(u,v,h0,h1,r=.95,{basa=true,capitel=true,color=0xcfb68f}={}){
    if(basa){fuste(u,v,h0,h0+.55,r+.42,r+.36,8,tono(color,-12),0);fuste(u,v,h0+.55,h0+.95,r+.28,r+.2,8,tono(color,-4),0)}
    fuste(u,v,h0,h1,r*.8,r*.8,12,color,0)
    for(let i=0;i<4;i++)fuste(u+r*.84*cos(i*PI/2),v+r*.84*sin(i*PI/2),h0,h1,.24,.24,6,tono(color,8),0)
    if(capitel){fuste(u,v,h1-.75,h1-.2,r*.84,r+.2,8,tono(color,14),0);fuste(u,v,h1-.2,h1,r+.24,r+.24,8,tono(color,4),0)}
  }
  // Tejado a dos aguas sobre un eje de `a` a `b`.
  function cubierta(a,b,w,h0,h1,color=0xae5037,flag=3,{testero=0xd0b38b,alero=.5}={}){
    const L=hypot(b[0]-a[0],b[1]-a[1]),du=(b[0]-a[0])/L,dv=(b[1]-a[1])/L,W=w/2+alero,drop=(h1-h0)*alero/(w/2)
    const p=(s,side,h)=>[a[0]+du*s-dv*side,a[1]+dv*s+du*side,h]
    for(const side of [W,-W]){quad(p(0,side,h0-drop),p(L,side,h0-drop),p(L,0,h1),p(0,0,h1),color,flag);quad(p(0,side,h0-drop-.25),p(L,side,h0-drop-.25),p(L,side,h0-drop),p(0,side,h0-drop),0x7d5a3c,7)}
    if(testero!==null)for(const s of [0,L])tri(p(s,-w/2,h0),p(s,w/2,h0),p(s,0,h1),testero,5)
  }
  return {quad,tri,muro,caja,fuste,poligono,suelo,boveda,costilla,fajon,pilar,cubierta}
}
