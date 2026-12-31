// Las quince épocas de la maqueta. El generador es determinista: a igual época, igual ciudad.
// Trabaja en el encuadre del atlas y entrega vértices listos para la GPU. Se ejecuta en un Worker.
import earcut from 'earcut'
import {aAtlas,muralla} from './marco.mjs'
const {cos,sin,PI,hypot,exp,min,max,abs,round,floor,ceil,sqrt}=Math;
export const anios=[850,1025,1181,1202,1256,1431,1600,1812,1848,1888,1932,1956,1977,1991,2025];
const sat=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t;
let seed=1;
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[floor(r()*a.length)],range=(a,b)=>a+(b-a)*r();
function rgb(a,b,c){return (min(255,max(0,a))<<16)+(min(255,max(0,b))<<8)+floor(min(255,max(0,c)))}
function tint(c,d){return rgb((c>>16)+d,((c>>8)&255)+d,(c&255)+d)}
function blend(c,b,t){return rgb(mix(c>>16,b>>16,t),mix((c>>8)&255,(b>>8)&255,t),mix(c&255,b&255,t))}
// Dos capas: lo que se apoya en el terreno y lo que se levanta sobre él. La planta (calles, solares, huertas y agua) va aparte, en `traza`.
let era=0,year=0,out,flats,solids,trees,evidence=0,traza,libre,campo={caminos:[],arboles:[]},conFoto=false,vuelos=null;
let grid,relief,catastro={},streetBlocks={},G={B:[],R:[]},models=new Set();
function layer(){
 let size=1<<17,n=0,pos=new Float32Array(size*9),col=new Uint8Array(size*12),car=new Int16Array(size*12);
 return {
  // `k`: ficha de cada vértice para el sombreado: centímetros a lo largo, centésimas de planta (o de faldón), largo y tipo.
  tri(a,b,c,rgb,flag,k){
   if(n===size){
    size*=2;const p=new Float32Array(size*9),q=new Uint8Array(size*12),t=new Int16Array(size*12);
    p.set(pos);q.set(col);t.set(car);pos=p;col=q;car=t
   }
   let i=n*9;
   // El generador trabaja en (x, z, altura). La escena, en (x, altura, z).
   for(const v of [a,b,c]){pos[i++]=v[0];pos[i++]=v[2];pos[i++]=v[1]}
   for(i=n*12;i<n*12+12;i+=4){col[i]=rgb>>16;col[i+1]=rgb>>8;col[i+2]=rgb;col[i+3]=flag|evidence<<4}
   if(k)for(let v=0;v<3;v++)car.set(k[v],n*12+v*4);
   n++
  },
  done(){return {pos:pos.slice(0,n*9),col:col.slice(0,n*12),cara:car.slice(0,n*12)}}
 }
}
function tri(a,b,c,rgb,f=0,k){out.tri(a,b,c,rgb,f,k)}
function quad(a,b,c,d,k,f,q){tri(a,b,c,k,f,q&&[q[0],q[1],q[2]]);tri(a,c,d,k,f,q&&[q[0],q[2],q[3]])}
// Relieve general: 481 × 481 cotas cada 50 m, en decímetros sobre la cota 310.
const outsideGround=(x,z)=>{
 if(!relief)return 5;
 const a=min(479.999,max(0,x/50+240)),b=min(479.999,max(0,z/50+240)),i=floor(a),j=floor(b),u=a-i,v=b-j,k=i+481*j;
 return .1*mix(mix(relief[k],relief[k+1],u),mix(relief[k+481],relief[k+482],u),v)-200
};
// Same grid as the walking model, with the inverse atlas transform and a feathered boundary.
function ground(x,z){
 if(!grid)return outsideGround(x,z);
 const u=.48+x/9300,v=.53+z/9040;
 const a=(9314.800627*u+35.080565*v-4440.64953+425.5)/3,
       b=(-35.992569*u+9015.963936*v-4755.55376+534.5)/3;
 const edge=min(a,b,332-a,365-b);
 if(edge<=0)return outsideGround(x,z);
 const k=floor(a)+333*floor(b), t=grid;
 const h=.05*mix(mix(t[k],t[k+1],a%1),mix(t[k+333],t[k+334],a%1),b%1);
 if(edge>=29)return h;
 const f=edge/29;return mix(outsideGround(x,z),h,f*f*(3-2*f));
}
function at(x,z,h=.35){return [x,z,ground(x,z)+h]}
function off(p,h){return [p[0],p[1],p[2]+h]}
function pt(x,z,h,a=0){let s=sin(a),c=cos(a);return (u,v,y=0)=>[x+c*u-s*v,z+s*u+c*v,h+y]}
function box(x,z,h,w,l,t,color,a=0,flag=0,top=color,tapa=flag){
 let m=pt(x,z,h,a),p=m(-w/2,-l/2),q=m(w/2,-l/2),s=m(w/2,l/2),d=m(-w/2,l/2);
 let e=off(p,t),f=off(q,t),g=off(s,t),b=off(d,t);
 quad(p,q,f,e,color,flag);quad(q,s,g,f,color,flag);quad(s,d,b,g,color,flag);quad(d,p,e,b,color,flag);quad(e,f,g,b,top,tapa)
}
function disk(x,z,h,rad,top,height,color,n=8,flag=0){
 let a=[x+rad,z,h],b=[x+top,z,h+height],c=[x,z,h+height];
 for(let i=1;i<=n;i++){let s=sin(i*2*PI/n),u=cos(i*2*PI/n),d=[x+rad*u,z+rad*s,h],e=[x+top*u,z+top*s,h+height];
 tri(a,d,b,color,flag);if(top>0){tri(d,e,b,color,flag);tri(b,e,c,color,flag)}a=d;b=e}
}
// Cubierta a cuatro aguas o, con `hip` 0, a dos. Lleva el canto del alero y la ficha del faldón: de 0 en el alero a 100 en la cumbre.
function lid(x,z,y,w,l,h,col,ang=0,hip=.17,material=3,canto=material===9?.36:.15){
 let m=pt(x,z,y,ang),a=m(-w/2,-l/2),b=m(w/2,-l/2),c=m(w/2,l/2),d=m(-w/2,l/2),u=m(w*(hip-.5),0,h),v=m(w*(.5-hip),0,h);
 const F=round(100*hypot(l/2,h)),s=(floor(abs(x*7.3+z*3.1))%128)*256,k=t=>[0,t,F,s],faldon=[k(0),k(100),k(100),k(0)];
 quad(a,u,v,b,col,material,faldon);quad(c,v,u,d,col,material,faldon);
 if(hip>.001){const t=[k(0),k(100),k(0)];tri(b,v,c,col,material,t);tri(d,u,a,col,material,t)}
 const g=blend(col,0x3a2a1c,.45);
 for(const [p,q]of hip>.001?[[a,b],[b,c],[c,d],[d,a]]:[[a,b],[c,d],[b,v],[v,c],[d,u],[u,a]])quad(p,q,off(q,-canto),off(p,-canto),g,7);
}
const clay=[0xa2603f,0xac6e4c,0x96563b,0xb68059,0x9a6249,0xa8683f,0x8d5440,0xba8a63,0xa0765a,0xaa6a50],stone=[0xe7d2a7,0xf5e7cc,0xe6c294,0xe1b386,0xf5dab7,0xc8aa86],limestone=0xceaf84;
// Tipos de casa: 1 mampostería, 2 entramado, 3 cal con balcones, 4 choza o casa de barro y madera, 5 sillar. `s` es el azar de cada una.
const ficha=(estilo,pisos,s)=>estilo+16*min(15,max(1,pisos))+256*(floor(s*127.9));
function estilo(){
 const t=r();
 if(era<2)return 4;
 if(era<6)return t<.60?2:t<.92?1:3;
 if(era<8)return t<.36?2:t<.52?1:3;
 return t<.14?2:t<.20?1:3
}
// Con qué se cubría: paja y tablilla en la aldea, teja casi siempre desde el siglo XIII.
const PAJA=[1,.72,.42,.30,.10,.02],TABLA=[0,.12,.30,.28,.18,.08];
function techo(){
 const t=r(),p=PAJA[era]||0,q=TABLA[era]||0;
 if(t<p)return [pick([0x937a55,0x8a7352,0x9f8860,0x7d6b50]),9];
 if(t<p+q)return [pick([0x7d6d5a,0x8b7a66,0x6f6252]),10];
 return [pick(clay),3]
}
const enlucido=[0xe3d6bb,0xd9c6a2,0xe8dfcb,0xd8bf97,0xcfb58c,0xdccaab,0xe0c9a0,0xc9b394];
// Paño de muro entre dos puntos del plano, con la ficha que lee el sombreado.
function lienzo(p,q,py,qy,pt_,qt_,y,hp,col,code,pico){
 const L=min(32700,round(100*hypot(q[0]-p[0],q[1]-p[1]))),k=(u,h)=>[round(u*L),round((h-y)/hp*100),L,code];
 quad([...p,py],[...q,qy],[...q,qt_],[...p,pt_],col,0,[k(0,py),k(1,qy),k(1,qt_),k(0,pt_)]);
 if(pico)tri([...p,pt_],[mix(p[0],q[0],pico[0]),mix(p[1],q[1],pico[0]),pico[1]],[...q,qt_],col,0,[k(0,pt_),k(pico[0],pico[1]),k(1,qt_)])
}
function home(x,z,y,w,d,h,ang=0,roof=pick(clay),walls=pick(stone),type=0){
 const m=pt(x,z,y,ang),aldea=type===1&&era<2,s=r(),e=type===3?1:aldea?4:type===5?5:estilo(),pisos=max(1,round(h/2.9)),hp=h/pisos,code=ficha(e,pisos,s);
 const [tono,material]=type===5?[roof,3]:techo(),hip=aldea?.10:type===5?.12:r()<.62?0:.2,alto=min(d*(material===9?.52:.36),type?5.8:5),col=material===3?roof:tono;
 const muro=e===3?pick(enlucido):walls,v=[m(-w/2,-d/2),m(w/2,-d/2),m(w/2,d/2),m(-w/2,d/2)].map(p=>[p[0],p[1]]);
 for(let i=0;i<4;i++)lienzo(v[i],v[(i+1)%4],y-3,y-3,y+h,y+h,y,hp,muro,code,i%2&&!hip?[.5,y+h+alto]:null);
 lid(x,z,y+h-.12,w+1.05,d+1.1,alto+.16,col,ang,hip,material);
 if(aldea&&d>6)box(x,z,y+h+alto-.05,w*(1-2*hip)*.96,.34,.26,0x5b4630,ang,7);
 if(!aldea&&type!==3&&r()<.75){const [a,b]=m((r()-.5)*w*.6,(r()<.5?-1:1)*d*.16);chimenea(a,b,y+h+alto*.35,alto*.65+1.1,ang)}
}
function chimenea(x,z,y,h,a=0){
 const c=pick([0xb79c7a,0xa7886a,0x9c6a50]);
 box(x,z,y,.92,.78,h,c,a);box(x,z,y+h,1.14,1,.16,0xb9a68c,a);box(x,z,y+h+.16,.6,.5,.34,0x4b3a30,a)
}
// La planta: un canal por clase (0 calle, 1 solar, 2 huerta, 3 agua). `libre` guarda por casillas de 4 m dónde no puede haber un árbol.
const LADO=800,celda=v=>floor(v/4)+LADO/2;
function ocupa(x,z,rad=0){
 for(let i=celda(x-rad);i<=celda(x+rad);i++)for(let j=celda(z-rad);j<=celda(z+rad);j++)if(i>=0&&j>=0&&i<LADO&&j<LADO)libre[j*LADO+i]=1
}
const despejado=(x,z)=>{const i=celda(x),j=celda(z);return i<0||j<0||i>=LADO||j>=LADO||!libre[j*LADO+i]};
function tinta(a,b,c,canal,fuerza=255){traza.pos.push(a[0],a[1],b[0],b[1],c[0],c[1]);for(let i=0;i<3;i++)for(let k=0;k<4;k++)traza.clase.push(k===canal?fuerza:0)}
function franja(p,ancho,canal,fuerza=255,reserva=true){
 const w=ancho/2;
 for(let j=1;j<p.length;j++){
  const [x,z]=p[j-1],[u,v]=p[j],d=hypot(u-x,v-z)||.01,a=(v-z)*w/d,b=(x-u)*w/d;
  tinta([x+a,z+b],[x-a,z-b],[u-a,v-b],canal,fuerza);tinta([x+a,z+b],[u-a,v-b],[u+a,v+b],canal,fuerza);
  if(reserva)for(let t=0;t<=d;t+=4)ocupa(mix(x,u,t/d),mix(z,v,t/d),w+1.5)
 }
 for(const [x,z]of p)for(let k=0;k<8;k++)tinta([x,z],[x+w*cos(k*PI/4),z+w*sin(k*PI/4)],[x+w*cos((k+1)*PI/4),z+w*sin((k+1)*PI/4)],canal,fuerza)
}
function mancha(ring,canal,fuerza=255){
 const ix=earcut(ring.flat());for(let i=0;i<ix.length;i+=3)tinta(ring[ix[i]],ring[ix[i+1]],ring[ix[i+2]],canal,fuerza)
}
const dentroDe=(x,z,ring)=>{let q=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)q=!q}return q};
// Curva suave por los puntos dados, con el paso que se pida.
function curva(p,paso=9){
 const o=[];
 for(let i=1;i<p.length;i++){
  const a=p[max(0,i-2)],b=p[i-1],c=p[i],d=p[min(p.length-1,i+1)],n=max(1,round(hypot(c[0]-b[0],c[1]-b[1])/paso));
  for(let k=0;k<n;k++){const t=k/n,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t);o.push([f(0),f(1)])}
 }
 o.push(p[p.length-1]);return o
}
function path(p,width,color,height=.41,flag=2){
 for(let j=1;j<p.length;j++){
  let [x,z]=p[j-1],[u,v]=p[j],d=hypot(u-x,v-z)||.01,a=(v-z)*width/(2*d),b=(x-u)*width/(2*d);
  let count=Math.ceil(d/(abs(x)+abs(z)>760?26:6));
  let p1=at(x+a+.13*b,z+b-.13*a,height),p2=at(x-a+.13*b,z-b-.13*a,height);
  for(let i=1;i<=count;i++){let X=mix(x,u,i/count),Z=mix(z,v,i/count),t=i===count?.16:0;
   let q1=at(X+a-t*b,Z+b+t*a,height),q2=at(X-a-t*b,Z-b+t*a,height);
   quad(p1,p2,q2,q1,color,flag);p1=q1;p2=q2
  }
 }
}
// Hoy, dentro del levantamiento, los árboles y las calles son los del inventario.
const levantado=(x,z)=>era===14&&x>-420&&x<415&&z>-478&&z<950;
function tree(x,z,h=range(6,15),slim=false,especie=-1){if(levantado(x,z))return;trees.push(x,ground(x,z)-.3,z,h,0,r(),especie>=0?10+especie:slim?1:0)}
function readFronts(records,atWall,L,H,hei,wall){
 let count=0;
 for(let j=0;j<records.length;j++){
  const [offset,, ,rows,paint]=records[j];
  if(!rows.length)continue;
  const left=j?L*(offset+records[j-1][0])*.5:0;
  const right=j+1<records.length?L*(offset+records[j+1][0])*.5:L;
  if(right-left<1.6)continue;
  count++;
  const front=(a,b,h,k,c,d=.14)=>quad(atWall(a,h,d),atWall(b,h,d),atWall(b,k,d),atWall(a,k,d),c,6);
  front(left,right,H-hei-.42,H,paint?blend(wall,paint,.72):wall,.07);
  const bay=(hei-3.1)/rows.length;
  front(left+(right-left)*.13,left+min(2.2,(right-left)*.46),H-hei,H-hei+2.55,0x51392a);
  for(let r=0;r<rows.length;r++){
   const spacing=(right-left)/rows[r].length;
   for(let i=0;i<rows[r].length;i++){
    const kind=rows[r][i],m=left+spacing*(i+.5),bot=H-hei+3.1+r*bay;
    const balcony=kind==='B', glass=kind==='M';
    const half=min(spacing*.34,glass?1.12:.59),a=m-half,b=m+half;
    if(kind==='-'||kind==='.')continue;
    front(a,b,bot+(balcony?.08:.6),bot+bay*.86,glass?0x628085:0x503f35,glass?.61:.16);
    if(balcony||glass){
      const ledge=glass?.68:.59;
      quad(atWall(a-.1,bot,.12),atWall(b+.1,bot,.12),atWall(b+.1,bot,ledge),atWall(a-.1,bot,ledge),0xdecdb3);
      if(balcony)front(a-.1,b+.1,bot+.28,bot+.88,0x423e37,ledge);
      else {
       front(m-.09,m+.09,bot+.58,bot+bay*.88,0xdac6a9,.66);
       for(const edge of [a,b])quad(atWall(edge,bot,.1),atWall(edge,bot,.61),atWall(edge,bot+bay*.86,.61),atWall(edge,bot+bay*.86,.1),0xb6aea0);
      }
    }
   }
  }
 }
 return count;
}
function footprint(data){
 let [born,x,z,area,id,ps,len,ix,dx,dz]=data;if(born>era||era===2&&abs(x+16-.12*z)>65)return;
 // Los edificios del catastro que ya existían en esta época se dibujan con su medida real.
 // Fuera del Casco y el Ensanche el año va en negativo: allí no se supone una casa anterior.
 const hecho=era>=9&&catastro[id];
 if(hecho&&hecho<=year)return;
 seed=id*1009+13;evidence=era>=7?1:0;
 let y=ground(x,z),modern=born>=11,old=born<=6,hei=modern?range(13,28):old?range(7,13.7):range(9,17);
 if(era<5)hei*=.70;
 if(area>2500)hei=min(hei,14);
 if(era>=10&&old)hei+=2.6;
 let wall=pick(stone),roof=modern?pick([0xaba9a0,0x9e8a73,0xc5c0af,0xe1d6c5,0x865b4d,0xaf7460,0x9f593f]):pick(clay);
 const match=streetBlocks[id], current=year;
 const compatible=r=>r[1]?current>=r[1]:current>=1888;
 if(match){
   const heights=Object.values(match[2]).flat().filter(r=>compatible(r)&&r[2]&&abs(r[2]-match[0])<4);
   const target=era>=9&&heights.length?heights.reduce((s,r)=>s+r[2],0)/heights.length:match[0];
   hei=max(3.9,min(target,era<4?6.4:era===4?7.9:era===5?9.8:era===6?11.2:era<9?14.2:80));
 }
 let H=y+hei;
 const s_=r(),vieja=!modern,[tono,material]=vieja?techo():[roof,3],cubre=material===3?roof:tono;
 const e=modern?0:area>900?(r()<.5?5:3):estilo(),pisos=max(1,round(hei/3)),hp=hei/pisos,code=ficha(e,pisos,s_);
 if(e===3)wall=pick(enlucido);
 let D=ps.map(([X,Z])=>(X-x)*dz-(Z-z)*dx);
 let width=max(...D.map(abs),1);
 let rise=modern?0:min(old?4.7:5.2,width*.54);
 if(material===9)rise=min(6,width*.8);
 if(match&&era>=9)rise=min(width*.74,max(0,match[1]-match[0]),6);
 const cae=rise/width,F=round(100*hypot(width,rise)),sello=code-code%256;
 let top=ps.map(([X,Z],i)=>[X,Z,H+rise*(1-abs(D[i])/width)]);
 const falda=i=>[0,round(100*(1-abs(D[i])/width)),F,sello];
 for(let j=0;j<ix.length;j+=3)tri(top[ix[j]],top[ix[j+1]],top[ix[j+2]],cubre,modern?0:material,modern?undefined:[falda(ix[j]),falda(ix[j+1]),falda(ix[j+2])]);
 const canto=blend(cubre,0x3a2a1c,.5);
 for(let i=0;i<len;i++){
  let j=(i+1)%len,[a,b]=ps[i],[c,d]=ps[j];
  let L=hypot(c-a,d-b);if(L<.05)continue;
  const ya=ground(a,b)-2,yc=ground(c,d)-2,cruza=abs(D[i]-D[j])>.01&&D[i]*D[j]<0,u0=cruza?D[i]/(D[i]-D[j]):0;
  if(modern)quad([a,b,ya],[c,d,yc],top[j],top[i],wall);
  else lienzo([a,b],[c,d],ya,yc,top[i][2],top[j][2],y,hp,wall,code,cruza?[u0,H+rise]:null);
  if(modern&&cruza)tri(top[i],[mix(a,c,u0),mix(b,d,u0),H+rise],top[j],wall);
  let sx=(c-a)/L,sz=(d-b)/L,face=((a-x)*sz-(b-z)*sx)>0?1:-1;
  if(vieja&&L>1.2){
   // Alero: la cubierta sigue medio metro fuera del muro, con su canto de madera.
   const vuela=material===9?.75:.52,nx=sz*face,nz=-sx*face,fuera=q=>{const X=q[0]+nx*vuela,Z=q[1]+nz*vuela;return [X,Z,min(q[2],H+rise*(1-abs((X-x)*dz-(Z-z)*dx)/width))]};
   const tramo=cruza?[top[i],[mix(a,c,u0),mix(b,d,u0),H+rise],top[j]]:[top[i],top[j]];
   for(let k=1;k<tramo.length;k++){
    const p=tramo[k-1],q=tramo[k],P=fuera(p),Q=fuera(q),g=material===9?-.34:-.17,z0=[0,2,F,sello];
    quad(p,q,Q,P,cubre,material,[z0,z0,z0,z0]);quad(P,Q,off(Q,g),off(P,g),canto,7)
   }
  }
  if(L<3||abs(x)+abs(z)>1190||modern&&L<7)continue;
  let atWall=(u,v,depth=.11)=>[a+sx*u+sz*depth*face,b+sz*u-sx*depth*face,v];
  const front=match?.[2][i]?.filter(compatible);
  if(front?.length&&hei>5&&era>=9&&readFronts(front,atWall,L,H,hei,wall))continue;
  if(!modern)continue;
  let cols=min(9,max(1,floor(L/4.7)));
  for(let k=0;k<cols;k++)for(let row=0;row<min(5,floor(hei/3));row++){
   let m=L*(k+.5)/cols,hh=H-1.2-row*3.1;
   quad(atWall(m-1.32,hh-1.42),atWall(m+1.32,hh-1.42),atWall(m+1.32,hh),atWall(m-1.32,hh),0x686967,6)
  }
 }
 if(vieja&&area>46&&r()<.8){
  // Chimeneas junto a la cumbre y, en las casas hondas, alguna buhardilla.
  const n=area>420?2:1,a=Math.atan2(dz,dx);
  for(let k=0;k<n;k++){
   const t=(r()-.5)*min(14,sqrt(area)*.7),v=(r()-.5)*width*.7,X=x+dx*t+dz*v,Z=z+dz*t-dx*v;
   if(!dentroDe(X,Z,ps.slice(0,len)))continue;
   chimenea(X,Z,H+rise*(1-abs(v)/width)-.5,1.9,a)
  }
  if(era>=5&&material===3&&area>90&&r()<.42){
   const t=(r()-.5)*sqrt(area)*.5,lado=r()<.5?-1:1,v=lado*width*.52,X=x+dx*t+dz*v,Z=z+dz*t-dx*v;
   if(dentroDe(X,Z,ps.slice(0,len))){const yy=H+rise*.48-.5;box(X,Z,yy,1.5,2,1.7,wall,a);lid(X,Z,yy+1.6,2.1,2.6,.6,cubre,a+PI/2,0);const m=pt(X,Z,yy,a);quad(m(-.42,-lado*1.03,.65),m(.42,-lado*1.03,.65),m(.42,-lado*1.03,1.5),m(-.42,-lado*1.03,1.5),0x4b3a2e,6)}
  }
 }
}
function bastion(x,z,h,s=7,arch=false){
 let y=ground(x,z);
 box(x,z,y-2,s,s,h+2,0xbda381,0,5,0xb8a27e);
 box(x,z,y+h-1.25,s+.7,s+.7,1.35,0xcdb58c,0,5);
 for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){let a=PI*j/2;box(x+cos(a)*(s/2-.28)+sin(a)*k*s*.39,z+sin(a)*(s/2-.28)-cos(a)*k*s*.39,y+h,1.1,1.1,1.38,0xd0b88f,0,5)}
 for(let j=0;j<4;j++){let m=pt(x,z,y,j*PI/2);quad(m(-.36,s*.5+.05,h-5),m(.36,s*.5+.05,h-5),m(.36,s*.5+.05,h-2.8),m(-.36,s*.5+.05,h-2.8),0x473e35,6)}
 if(arch)lid(x,z,y+h+1,s+1,s+1,s*.45,0x9b5438,0,.49);
}
function wall(points,h=8,gaps=[],towers=true){
 let distance=0,next=18;const color=0xccae84,hechas=new Set();
 for(let i=1;i<points.length;i++){
  let [x,z]=points[i-1],[u,v]=points[i],L=hypot(u-x,v-z),n=round(L/3.25)||1,a=Math.atan2(v-z,u-x);
  // Las almenas miran hacia fuera, del lado contrario a la villa.
  const fuera=(-sin(a))*((x+u)/2+14)+cos(a)*((z+v)/2+20)>0?1:-1;
  for(let j=0;j<n;j++){
   let t=(j+.5)/n,X=mix(x,u,t),Z=mix(z,v,t),Y=ground(X,Z);distance+=L/n;
   const k=gaps.findIndex(([gx,gz])=>hypot(gx-X,gz-Z)<5.4);
   if(k>=0){if(towers&&!hechas.has(k)){hechas.add(k);puerta(...gaps[k],a,h)}continue}
   box(X,Z,Y-1.2,L/n+.38,2.7,h+1.2,tint(color,range(-10,6)),a,5,0xb9a581);ocupa(X,Z,4);
   if(towers){
    const X1=X-sin(a)*fuera*1.02,Z1=Z+cos(a)*fuera*1.02;
    box(X1,Z1,Y+h,L/n+.38,.62,.72,0xcdb58a,a,5);box(X1,Z1,Y+h+.72,1.7,.62,1.05,0xd2bb92,a,5)
   }
   if(distance>next&&towers){bastion(X,Z,h+3.1,6.4);next=distance+42}
  }
 }
}
// Puerta de la cerca: dos cubos, el paso en arco y las hojas de madera abiertas.
function puerta(x,z,a,h){
 const y=ground(x,z),m=pt(x,z,y,a);
 for(const u of [-6.1,6.1]){const [X,Z]=m(u,0);bastion(X,Z,h+3.6,5.8)}
 box(x,z,y+4.6,7,3.2,h-3.4,0xc9ae84,a,5);
 for(const u of [-2.9,2.9])box(...m(u,0,-1.5),1.3,3.2,6.4,0xc3a77d,a,5);
 for(let k=-1;k<=1;k++)box(...m(k*2.2,1.3,h+1.2),1.3,.6,1.1,0xd2bb92,a,5);
 for(const o of [-1,1])box(...m(o*2.15,-2.3,0),.22,2.1,4.2,0x5c422c,a,7)
}
function church(x,z,ang,s=1,steeple=true,kind=1){
 let y=ground(x,z)+1,wp=pt(x,z,y,ang),m=(u,v,h=0)=>wp(u*s,v*s,h*s);
 function piece(u,v,w,d,h,base=-5,c=0xdfc79e){box(...m(u,v,base),w*s,d*s,(h-base)*s,c,ang,5)}
 function roof(u,v,h,w,d,r,hip=.12){lid(...m(u,v,h),w*s,d*s,r*s,0xa85a3c,ang,hip)}
 piece(0,0,54,30,14);roof(0,0,14,57,32,5);piece(0,0,54,15.2,23);
 roof(0,0,23,56,17.4,8,.025);piece(10,0,13,39,20);roof(10,0,20,15,42,6,.45);
 disk(...m(24,0,-4),11*s,11*s,24*s,0xe3c69d,10,5);
 disk(...m(24,0,20),12*s,0,8*s,0xa65439,10,3);
 for(let u=-24;u<25;u+=6)for(let side of [-1,1]){
  piece(u,15.2*side,1.65,4,14,-4,0xba9a74);
  piece(u,7.8*side,1.2,1.5,23,13,0xc6aa85);
  for(let [v,h] of [[15.12,12.3],[7.7,22]]){
   let a=u+2.9,b=v*side,k=0x594e43;
   quad(m(a-1,b,h-5),m(a+1,b,h-5),m(a+1,b,h-1),m(a-1,b,h-1),k,6);tri(m(a-1,b,h-1),m(a+1,b,h-1),m(a,b,h+.3),k,6)
  }
 }
 if(kind===3)return;
 let v=kind===1?10:7,h=steeple?39:28;
 piece(-23,v,11,11,h,-5,0xd3b48b);
 for(let k of [14,h-10,h-2,h])piece(-23,v,12.2,12.2,k+.85,k,0xeddfb8);
 for(let j=0;j<4;j++){let T=pt(...m(-23,v),ang+j*PI/2);for(let u of [-2.25,2.25]){
  let f=(a,b)=>T(a*s,5.55*s,b*s);
  quad(f(u-1.23,h-9),f(u+1.23,h-9),f(u+1.23,h-4.9),f(u-1.23,h-4.9),0x413526,6);
  tri(f(u-1.23,h-4.9),f(u+1.23,h-4.9),f(u,h-3.4),0x413526,6)
 }}
 if(steeple){
  disk(...m(-23,v,h+1),7.6*s,4.2*s,5*s,0x545c5a);
  disk(...m(-23,v,h+6),4.4*s,4.1*s,5*s,0xccae89,8,5);
  disk(...m(-23,v,h+11),5*s,.0,13*s,0x495552);
  piece(-23,v,.5,.5,h+26,h+22,0x4c4941)
 }else roof(-23,v,h+.85,13,13,7,.48);
}
export const river=[[-850,1600],[-580,1030],[-407,690],[-316,514],[-259,347],[-219,235],[-233,139],[-245,87],[-229,8],[-226,-111],[-190,-234],[-171,-322],[-201,-423],[-298,-635],[-277,-812],[-349,-1080],[-371,-1850],[-685,-2450]];
// Salidas de la villa hasta enlazar con los caminos reales, que vienen calcados del vuelo de 1956-57 (campo.bin).
const salidas=[[[15,159],[-40,232],[-98,348]],[[20,-179],[52,-268],[84,-353]],[[-60,-182],[-46,-290],[-6,-384]],[[20,-179],[36,-290],[34,-383]],[[54,169],[140,206],[222,219]],[[-68,256],[-118,368]]];
const poniente=[[-73,0],[-206,-11],[-364,-51],[-817,-163],[-1540,-311],[-2600,-560]];
function cauce(){
 const p=curva(river,8).map(([x,z],i)=>[x+4.5*sin(i*.35)+3*sin(i*.83+1),z]);
 return era<9?[p]:[p.filter(q=>q[1]>560),p.filter(q=>q[1]<-470)]
}
// Monte y pasto de cada época: la parte de la Llanada que cubrían, de más a menos. La forma de las manchas es una estimación.
const MONTE=[.52,.44,.36,.33,.27,.18,.12,.06,.045,.03],PASTO=[.80,.70,.60,.55,.45,.35,.27,.21,.17,.15],LM=256;
const dado=(i,j,s)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
const onda=(x,z,s)=>{const i=floor(x),j=floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(dado(i,j,s),dado(i+1,j,s),u),mix(dado(i,j+1,s),dado(i+1,j+1,s),u),v)};
let manchas=null;
function campos(){
 const una=(s,lado)=>{const a=new Float32Array(LM*LM);for(let j=0,k=0;j<LM;j++)for(let i=0;i<LM;i++,k++){const x=(i+.5)*12000/LM/lado,z=(j+.5)*12000/LM/lado;a[k]=.55*onda(x,z,s)+.28*onda(x*2.3,z*2.3,s+1)+.17*onda(x*5.1,z*5.1,s+2)}return {a,orden:Float32Array.from(a).sort()}};
 return manchas??=[una(11,760),una(41,520)]
}
function monte(){
 const e=min(era,9),[a,b]=campos(),out=new Uint8Array(LM*LM*2);
 const corte=(q,f)=>q.orden[floor((1-f)*(LM*LM-1))],ca=corte(a,MONTE[e]),cb=corte(b,PASTO[e]),cerca=era<3?150:era<7?380:620;
 for(let j=0,k=0;j<LM;j++)for(let i=0;i<LM;i++,k++){
  const x=(i+.5)*12000/LM-6000,z=(j+.5)*12000/LM-6000,d=hypot(x+14,z*.72+15),villa=(1-sat((d-cerca)/420))*.16;
  out[k*2]=255*sat(.5+(a.a[k]-ca-villa)*4);out[k*2+1]=255*sat(.5+(b.a[k]-cb-(era>2?villa*.5:0))*4)
 }
 return out
}
function fields(){
 // Caminos: primero los reales y luego las calles de la época, que ya vienen fechadas.
 if(era<10){
  const [burgos,francia,bilbao,gamarra,salvatierra,subijana]=campo.caminos,de=[burgos,francia,bilbao,gamarra,salvatierra,subijana];
  salidas.forEach((p,i)=>{
   if(era===0&&i!==0&&i!==2&&i!==4||era<4&&i===5||era<3&&i===3)return;
   franja(curva(p,7),era<2?3:i<3||i===4?6.5:4.5,0,era<2?205:255);if(de[i])franja(curva(de[i],18),era<2?3.4:i<3||i===4?7:4.5,0,era<2?200:255)
  });
  if(era>0)franja(curva(poniente,14),era<3?3:4.2,0,era<3?205:245);
  for(const p of cauce())if(p.length>1){franja(p,era<9?8.5:7,3);}
  if(era<9)for(let [x,z,a] of [[-229,-16,.18],[-257,375,-.39]]){out=solids;const y=ground(x,z)+1.1;box(x,z,y-1.6,21,6.4,2,0xb7a07a,a,5,0xa8926c);for(const o of [-3,3]){const m=pt(x,z,y,a);box(...m(0,o,.4),21,.5,.75,0xc2ab84,a,5)}out=flats}
 }
 for(let [age,w,p] of G.R){
  if(age>era||era===1&&age===1)continue;
  if(era>=10&&w<4&&age>7||p.every(([x,z])=>levantado(x,z)))continue;
  franja(p,w*(era<8?.94:1.04),0)
 }
 if(era>=2){
  // Suelo de la villa: la cumbre dentro de la primera muralla y, desde 1256, los barrios bajos hasta la segunda cerca.
  mancha(muralla.map(p=>aAtlas(...p)),1,era<4?150:235);
  if(era>=4)mancha(cerca2(),1,era<6?170:215);else if(era===3)mancha([...G.west.slice(0,8),[-40,150],[-60,-150]],1,150)
 }
 huertas();
 if(era>=9){
  evidence=1;let track=[[-2000,511],[-1179,698],[-750,742],[-228,826],[260,885],[740,912],[1291,780],[2250,400]];
  franja(track,17,1);path(track,9,0x857a6a,1.1);for(let i of [-6,-3,3,6])path(track.map(([x,z])=>[x,z+i]),1.06,0x413b35,1.4);
  out=solids;station();out=flats;evidence=0
 }
}
const cerca2=()=>[...G.west.slice(0,8),[28,197],[119,198],[246,212],[253,118],[211,-31],[153,-194],[70,-275],[-38,-305],[-82,-306]];
// Huertas y frutales pegados a la cerca. Su reparto es una estimación.
function huertas(){
 if(era<2||era>9)return;
 seed=6151;
 const dentro=era<3?muralla.map(p=>aAtlas(...p)):cerca2(),n=[0,0,15,22,34,46,58,74,84,64][era];
 for(let i=0,k=0;i<n*9&&k<n;i++){
  const a=r()*2*PI,f=range(1.06,era<4?1.7:1.62),x=-14+cos(a)*(era<3?150:300)*f,z=-20+sin(a)*(era<3?265:345)*f*(sin(a)>0&&era>=7?1.35:1);
  const w=range(16,34),d=range(20,46),g=a+range(-.15,.15),m=pt(x,z,0,g),e=[m(-w/2,-d/2),m(w/2,-d/2),m(w/2,d/2),m(-w/2,d/2)].map(p=>[p[0],p[1]]);
  if([...e,[x,z]].some(p=>!despejado(...p)||dentroDe(...p,dentro)))continue;
  k++;mancha(e,2);
  // Tapia o seto y algún frutal.
  const tapia=r()<.45;
  for(let q=0;q<4;q++){
   const [A,B]=e[q],[C,D]=e[(q+1)%4],L=hypot(C-A,D-B),h=Math.atan2(D-B,C-A);
   if(tapia){const t=ceil(L/7);for(let j=0;j<t;j++){const X=mix(A,C,(j+.5)/t),Z=mix(B,D,(j+.5)/t);out=solids;box(X,Z,ground(X,Z)-.6,L/t+.1,.5,2,0xb8a07a,h,5);out=flats}}
   else for(let j=2;j<L;j+=range(3,5.5))tree(mix(A,C,j/L),mix(B,D,j/L),range(1.7,3.2),false,6)
  }
  for(let q=0;q<3+r()*5;q++){const p=m(range(-.42,.42)*w,range(-.42,.42)*d);tree(p[0],p[1],range(3.4,6),false,5)}
  for(let q=-d/2;q<=d/2;q+=4)for(let u=-w/2;u<=w/2;u+=4){const p=m(u,q);ocupa(p[0],p[1])}
 }
}
function landscape(){
 seed=872;
 if(era<10&&!conFoto){
  // Árboles sueltos y setos del vuelo de 1956-57, y monte por donde aún no había labor.
  const {arboles:a}=campo,m=monte(),lee=(x,z)=>{const i=min(LM-1,max(0,floor((x+6000)/12000*LM))),j=min(LM-1,max(0,floor((z+6000)/12000*LM)));return m[(j*LM+i)*2]/255};
  for(let i=0;i<a.length;i+=3){
   const x=a[i],z=a[i+1],d=hypot(x,z);if(!despejado(x,z)||d>3600&&r()<.55)continue;
   tree(x,z,range(5.5,12.5)*(1.12-a[i+2]*.25),false,pick([0,0,0,2,1,6,4]))
  }
  let x,z,p;
  const especies=[0,0,0,1,1,2,0,6];
  // En las aldeas, el claro: ninguna copa grande encima de las cabañas.
  const claro=(x,z)=>era>1||[0,1,2,3,4,5,6,7].every(k=>despejado(x+cos(k*.785)*13,z+sin(k*.785)*13)&&despejado(x+cos(k*.785)*7,z+sin(k*.785)*7));
  for(const [r0,r1,paso] of [[0,620,9.5],[620,1300,14],[1300,2700,24]])for(let j=-ceil(r1/paso);j<=r1/paso;j++)for(let i=-ceil(r1/paso);i<=r1/paso;i++){
   x=(i+r()*.9)*paso-14;z=(j+r()*.9)*paso-20;p=r();const d=hypot(x+14,z+20);if(d<r0||d>=r1)continue;
   const q=lee(x,z)+(onda(x*.021,z*.021,77)-.5)*.36;
   if(q>.47+p*.22&&despejado(x,z)&&claro(x,z))tree(x,z,range(8,17)*(paso>20?1.25:1),false,pick(especies));
   else if(p<(era<4?.035:.016)&&despejado(x,z))tree(x,z,range(3,11),false,pick([0,6,6,5]))
  }
  // Ribera: alisos y sauces, y chopos cuando se plantaron.
  seed=884;for(const c of cauce())for(let i=1;i<c.length;i++){
   if(r()<.42)continue;const lado=pick([-1,1]),[X,Z]=c[i],x=X+lado*range(6.5,13),z=Z+range(-4,4);
   if(abs(Z+16)>9&&abs(Z-375)>9&&!dentroDe(x,z,cerca2()))tree(x,z,range(5,14),false,r()<.18&&era>5?3:r()<.7?4:6)
  }
 }
 if(era>=8){
  seed=177;for(let i=0;i<170;i++){let a=range(0,6.28),d=sqrt(r());let x=-335+cos(a)*95*d,z=514+sin(a)*88*d,h=range(9,19);
   if(era<9||hypot(x+323,z-512)>15)tree(x,z,h,false,pick([7,7,1,4,2]))}
  for(let i=0;i<30;i++)for(let side of [-1,1])tree(-424-i*8+side*11,562+i*12,range(12,21),true)
 }
 if(era>=10){
  seed=70;for(let [born,w,p] of G.R){
   if(born>era||w<10||r()<.45)continue;
   for(let i=1;i<p.length;i++){
    let [x,z]=p[i-1],[u,v]=p[i],d=hypot(u-x,v-z);
    if(abs(x)+abs(z)>2100)continue;
    for(let j=6;j<d;j+=18)tree(mix(x,u,j/d)+(v-z)/d*w/2,mix(z,v,j/d)-(u-x)/d*w/2,range(7,13),false,pick([7,1]))
   }
  }
 }
}
function village(){
 seed=423;
 if(era===0){
  franja(curva([[-60,-182],[-53,-161],[-36,-127],[-14,-24],[0,102],[15,164]],6),3.2,0,235);
  franja(curva([[-61,-143],[-30,-149],[12,-157],[25,-172],[19,-201]],6),2.6,0,225);
  for(let [x,z,w,d,a] of [[-12,-181,25,9,-.28],[-50,-177,11,7,-.2],[15,-207,14,7,.2],[-61,-143,14,7,.5],[-5,-140,12,8,.28],[-21,-110,16,8,-.4],[-44,-225,13,7,.15],[16,-110,11,6,.4],[-56,-92,9,7,.22],[-13,-60,12,6,.7],[-47,-51,14,7,-.2],[7,-85,8,6,.43]]){
   home(x,z,ground(x,z),w,d,3.8,a,pick([0x937a55,0x9f8860,0x8a7352,0xa48f68]),0xb99363,1);
   let m=pt(x,z,0,a);
   for(let i of [-1,1]){
    let p=m(i*(w/2+2),d/2+3);for(let j=0;j<=6;j++){
      const [u,v]=m(i*(w/2+2),.5+j*(d+5)/6)
      box(u,v,ground(u,v)-.35,.2,.2,1.86,0x6c4123,a,7)
    }
    for(const dy of [.59,1.12])box(p[0],p[1],ground(p[0],p[1])+dy,.14,d+5,.16,0x916542,a,7)
   }
   for(let j=0;j<4;j++){let p=m(range(-w/2,w/2),-d/2-3);disk(...at(p[0],p[1],-.2),.9,.65,1.5,0xa27b4c)}
  }
  for(let [x,z,a] of [[-80,-203,.15],[35,-106,.36],[-34,-70,-.34],[3,-229,-.42],[8,-117,.35]]){
    let m=pt(x,z,0,a);
    mancha([m(-6,-6),m(6,-6),m(6,6),m(-6,6)].map(p=>[p[0],p[1]]),2);
    for(let i of [-1,1]){for(let k=-6;k<=6;k+=3){let [u,v]=m(i*6,k);box(u,v,ground(u,v)-.2,.27,.27,1.8,0x644933,a,7)}
     let [u,v]=m(i*6,0);box(u,v,ground(u,v)+1,.16,12,.23,0x705038,a,7)}
   }
   for(let [x,z] of [[-68,-177],[6,-192],[-30,-126],[25,-118],[-28,-39],[9,-79],[-40,-238],[-66,-130]]){
    for(let i=0;i<4;i++)tree(x+range(-5,5),z+range(-5,5),range(2.5,6),false,5);
    disk(...at(x+4,z+3,0),2.6,1.3,2.4,0xb89458,10,9);disk(...at(x+4,z+3,2.4),1.35,0,1.3,0xb89458,10,9)
   }
   for(let i=0;i<36;i++){let a=r()*6.28;tree(-25+cos(a)*96,-131+sin(a)*143,range(6,14))}
 }else{
  for(let p of [[[-61,-239],[-45,-145],[-59,-67],[-47,65],[-15,143]],[[-33,-165],[-16,-30],[-5,84],[11,144]],[[-1,-148],[23,3],[41,98],[13,151]]])franja(curva(p,7),4,0,245);
  for(let z=-203;z<=114;z+=19)for(let [x,k] of [[-66,.04],[-39,.13],[-6,.15],[32,.17]]){
   if(r()<.38||z<-145&&x>0||z>47&&x<-35)continue;
   x+=z*k+range(-2,2);
   home(x,z,ground(x,z),range(10,14),range(6,9),range(4,6),PI*.5-.16,pick([0x937a55,0x9f8860,0x8a7352]),pick(stone),1)
   // Huertos y frutales interpretativos, con una semilla distinta de la de las casas.
   const saved=seed
   seed=5231+Math.floor(x*19+z*11)
   const m=pt(x,z,0,PI*.5-.16)
   const lado=x<-50||x>-22&&x<15?1:-1
   mancha([m(-5,6*lado),m(5,6*lado),m(5,14*lado),m(-5,14*lado)].map(p=>[p[0],p[1]]),2)
   for(const u of [-5,5]){
    const [a,b]=m(u,11*lado)
    tree(a,b,range(3.2,6),false,5)
    box(a,b,ground(a,b)+.51,.18,6,.37,0x856041,PI*.5-.16,7)
   }
   seed=saved
  }
 }
}
function landmarks(){
 if(era<2){village();return}
 if(era<=6)wall(muralla.map(p=>aAtlas(...p)),era<4?8:6,[[-83,-244],[-102,-10],[-18,202],[77,41]],era<5);
 else wall([[-99,-127],[-109,-40],[-99,78]],5,[],false);
 if(era===3||era===4||era===5||era===6){
  let line=G.west.slice(0,8);
  
  if(era>=4)line.push([28,197],[119,198],[246,212],[253,118],[211,-31],[153,-194],[70,-275],[-38,-305],[-82,-306]);
  wall(line,era>=6?5.8:7,[[-111,288],[-81,-305],[-211,-9],[129,198],[209,-32],[-65,229]],true);
 }
 if(era<5){
    home(-48,186,ground(-48,186),19,11,7,.14,0xa65935,0xc3a17a);
 }else{
  if(!models.has('miguel'))church(-44,189,.16,.84,era>=7,2);
  if(!models.has('pedro'))church(-208,89,-.14,.84,era>=7,2)
 }
 if(era<6){bastion(62,145,17,14,true);bastion(46,156,11,10);box(56,153,ground(56,153)-5,28,21,14,0xc7ab85,-.43,5,0xb39d79)}
 else if(!models.has('vicente'))church(67,154,-.4,.74,false,2);
 if(era>=4&&era<=9){
  for(let [x,z,ang] of [[155,246,.11],[-155,-311,.42]]){
   let y=ground(x,z);church(x,z-12,ang,.78,false,3);
   for(let [u,v,w,d] of [[0,33,61,10],[-24,14,11,39],[25,14,11,39]])home(x+u,z+v,y,w,d,8,0,0x9f4f32,0xcbb28a,3)
  }
 }
 if(era>=5&&era<7){
  seed=553;for(let i=0;i<24;i++){let x=range(-92,-12),z=range(234,307);home(x,z,ground(x,z),6,4,2.6,.15,pick([0x944326,0xd7b16a,0xb97844]),0x966743,3)}
 }
 if(era>=7&&!models.has('plaza')){
  let x=-12,z=291,y=ground(x,z);
  for(let i=0;i<4;i++){let a=.123+i*PI*.5,m=pt(x,z,y,a),p=m(0,43);
   home(p[0],p[1],p[2],100,15,14,a,0xae573c,0xdec49d);
   for(let j=-8;j<=8;j++)box(...m(j*5,35.25,-2),1.2,1.3,7,0xe7d3ae,a);
  }
  box(x,z,y-1.6,79,79,2,0xdfc79c,.123);
  for(let [x,z,w,a] of [[6,223,56,.12],[68,210,56,-.52]]){
   let y=ground(x,z);
   home(x,z,y,w,12,12,a,0xae5633,0xe4c99d);
   let m=pt(x,z,y,a);for(let j=-6;j<=6;j++)box(...m(j*4.3,6.8,-2),1.15,1.8,7.3,0xefddb8,a)
  }
 }
 if(era===10||era===11)home(151,386,ground(151,386),53,32,12,.1,0x6a766d,0xcbb896);
}
// Recreaciones a escala de la maqueta. Posiciones aproximadas y
// siluetas inspiradas en las fotografías del catálogo municipal / foral.
function lifeInSquares(){
 function pavilion(x,z,y,dye){
  disk(x,z,y,6.6,6.6,.38,0xcbbb98);
  disk(x,z,y+.38,6.23,6.23,1.26,0xc1ac84);
  for(let i=0;i<8;i++){
   const a=PI*i/4,c=cos(a),s=sin(a),cx=x+5.73*c,cz=z+5.73*s;
   const mid=a+PI/8;
   disk(cx,cz,y+1.6,.158,.133,5.47,dye,6);
   disk(cx,cz,y+6.45,.19,.38,.55,dye,6);
   if(i!==2){
    const place=pt(x+5.29*cos(mid),z+5.29*sin(mid),y+1.65,mid);
    for(let k=1;k<=5;k++)box(...place(0,(k-3)*.74),.069,.093,1.19,dye,mid);
    box(...place(0,0,1.15),.19,4.36,.147,dye,mid)
   }
  }
  for(let i=0;i<6;i++)box(x-2.42-i*.25,z+5.73+i*.42,y,2.4,.455,(6-i)*.27,0xd4c19e,.17);
  disk(x,z,y+6.92,7.13,7.13,.37,dye);
  disk(x,z,y+7.28,7.1,1.09,2.23,0x44685e);
  disk(x,z,y+9.47,1.19,.44,1.23,dye);
  disk(x,z,y+10.66,.35,0,2.1,0xc3a165)
 }
 function crowd(m,u,v,i){
  const c=[0x3f4540,0x914932,0xb9975d,0x30504c,0x564744,0xe3c996][i%6];
  disk(...m(u,v),i%3===0?.45:.31,.215,1.42,c,5);
  disk(...m(u,v,1.42),.173,.15,.32,0xc99973,5);
  if(era<12)disk(...m(u,v,1.69),.29,.183,.16,0x433832,6)
 }
 if(era>=7){
  const y=ground(-12,291)+.43;
  // El quiosco está documentado en la postal de 1905. Se usa la fase más próxima.
  if(era===9)pavilion(-12,291,y,0x394741);
  for(let side=0;side<4;side++){
   const a=.123+side*PI/2,m=pt(-12,291,y,a);
   if(era<=11)for(let k of [-3,-2,2,3]){
    let u=k*6.6,v=30.9;
    box(...m(u,v),4.34,1.78,1.03,0x875531,a);
    for(let j=-1;j<2;j++){
     disk(...m(u+1.21*j,v,1.03),.403,.56,.47,0xad814d);
     disk(...m(u+1.21*j,v,1.51),.52,.23,.18,[0xab5532,0x869145,0xd3a449][j+1])
    }
    crowd(m,u,32.5,k+side+6);crowd(m,u-1.6,29.3,k+side+5)
   }
   for(let j=0;j<7;j++)crowd(m,10*sin(j*77+side),12+11*abs(cos(j*35+7*side)),side*7+j);
  }
  if(!models.has('plaza')){
  const [x,z]=pt(-12,291,y,.123)(0,-43);
  disk(x,z,y+17,3.8,3.48,5,0xd7b98b,8);
  disk(x,z,y+22,4.07,1.83,2.9,0x4d5650,8);
  disk(x,z,y+24.9,1.45,1.28,3.1,0xd7bf99,8);
  disk(x,z,y+28,1.71,0,4.2,0x444946,8);
  box(x-.46,z+3.46,y+18.3,2.33,.151,2.3,0xf9ecd0,.123)}
 }
 if(era<9)return;
 pavilion(-323,512,ground(-323,512)+.41,0x48594d);
 // Los coches siguen el trazado que ya utiliza el visor, incluida la cota de vía.
 const a=Math.atan2(59,488);
 function train(u,track,steam){
  const x=-29+u,z=826+(x+228)*59/488+track;
  const m=pt(x,z,ground(x,z)+1.55,a);
  box(...m(0,0),16,2.9,.8,0x353934,a);
  if(steam){
   box(...m(-5,0,.79),4,3.6,3.74,0x2a413d,a);
   box(...m(-5,0,4.5),4.56,4.13,.42,0x2e3332,a);
   box(...m(2,0,.78),10.85,2.92,2.93,0x333632,a);
   disk(...m(5,0,3.68),.61,.91,1.65,0x252421);
   disk(...m(.13,0,3.5),1,.67,.95,0xaa7f52);
  }else{
   box(...m(0,0,.76),15.77,3.48,3.18,era<11?0x495641:era<13?0x52667a:0xe6e1d0,a);
   box(...m(0,0,3.94),16.02,3.71,.32,era<12?0x88847b:0x646764,a);
   for(let j=-3;j<=3;j++)for(let s of [-1,1])box(...m(j*2.02,s*1.754,2.11),1.52,.08,1.16,0x243b43,a)
  }
 }
 for(let j=-3;j<=2;j++)train(j*16.5,4.5,j===2&&era<11);
 if(era===11)for(let j=0;j<4;j++)train(5+j*16.5,-4.5,false);
 const m=pt(-29,838,ground(-29,838)+1.47,a);
 for(let j=0;j<30;j++)crowd(m,-41+2.7*j,13.13+1.16*sin(j*274),j)
}
function station(){
 if(era<9||models.has('estacion'))return;
 home(-29,838,ground(-29,838),97,18,11,.12,0x655f59,0xe6ca96);
 home(-29,838,ground(-29,838),31,23,17,.12,0x554f4e);
}
// Casas de relleno en la cima, donde la parcela actual no conserva edificio.
function infill(){
 for(let z=-110;z<=141;z+=11)for(let xx of [-71,-38,0,43]){
  let x=xx+z*.13;
  if(z>84&&xx<0||z>112||z<-60&&xx>40)continue;
  if(era>=6&&z>-76&&z<84&&xx>=-38)continue;
  if(era<4&&r()<.19)continue;
  if(G.B.some(([born,X,Z,area,id,ps,len])=>{
   if(born>era||abs(X-x)+abs(Z-z)>78)return false;
   const p=ps.slice(0,len);
   return min(...p.map(v=>v[0]))<x+4.4&&max(...p.map(v=>v[0]))>x-4.4&&min(...p.map(v=>v[1]))<z+4.4&&max(...p.map(v=>v[1]))>z-4.4;
  }))continue;
  home(x,z,ground(x,z),range(7,10),range(9,12),range(6,10),1.4,pick(clay),pick(stone),era<6?1:0)
 }
}
// Con ortofoto, el viario ya está en la imagen y no se dibuja encima.
export function epoca(n,foto){
 era=n;year=anios[n];seed=1;evidence=0;conFoto=foto;
 flats=layer();solids=layer();trees=[];traza={pos:[],clase:[]};libre=new Uint8Array(LADO*LADO);
 out=solids;
 for(const b of G.B)footprint(b);
 // Los árboles y las huertas se apartan de las casas ya puestas.
 for(const [born,,,,,ps,len] of G.B)if(born<=n&&!(n===2&&abs(ps[0][0]+16-.12*ps[0][1])>65)){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<len;i++){const [x,z]=ps[i];x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
  if(x1-x0<90&&z1-z0<90)for(let x=x0-2;x<=x1+2;x+=4)for(let z=z0-2;z<=z1+2;z+=4)ocupa(x,z)
 }
 evidence=0;seed=71;
 if(n>=2&&n<=6)infill();
 landmarks();lifeInSquares();
 out=flats;evidence=0;if(!foto)fields();
 out=solids;if(foto){evidence=1;station()}
 evidence=0;landscape();
 if(vuelos?.[n])trees=vistos(vuelos[n]);
 const marco=n<2?[-20,-60,330]:n<7?[-14,-20,470]:n<9?[-14,60,560]:[-14,180,820];
 return {flats:flats.done(),solids:solids.done(),trees:new Float32Array(trees),traza:{planta:Float32Array.from(traza.pos),clase:Uint8Array.from(traza.clase)},monte:monte(),marco}
}
export function preparar(data){
 ({grid,relief,catastro,streetBlocks,G}=data);
 if(!data.campo)return;
 // campo.bin: caminos y árboles en metros; aquí se pasan al encuadre del atlas.
 const b=data.campo,n=new DataView(b).getUint32(0,true),{n:total,caminos}=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
 const xz=new Int16Array(b,4+n,total*2),tono=new Uint8Array(b,4+n+total*4,total),a=new Float32Array(total*3);
 for(let i=0;i<total;i++){const [x,z]=aAtlas(xz[i*2],xz[i*2+1]);a[i*3]=x;a[i*3+1]=z;a[i*3+2]=tono[i]/88}
 campo={arboles:a,caminos:caminos.map(c=>{const p=[];for(let i=0;i<c.length;i+=2)p.push(aAtlas(c[i],c[i+1]));return p})}
}
// Árboles que se ven en la fotografía aérea de cada época: sitio, radio de copa y altura estimada.
export function conVuelos(b){
 const h=new DataView(b).getUint32(0,true),{n}=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h))),total=Object.values(n).reduce((a,b)=>a+b,0);
 const xz=new Int16Array(b.slice(4+h,4+h+total*4)),rh=new Uint8Array(b,4+h+total*4,total*2);let at=0;vuelos={};
 for(const [k,m]of Object.entries(n)){vuelos[k]={xz:xz.subarray(at*2,(at+m)*2),rh:rh.subarray(at*2,(at+m)*2)};at+=m}
}
function vistos({xz,rh}){
 const list=[];seed=5;
 for(let i=0;i<xz.length/2;i++){
  const [x,z]=aAtlas(xz[i*2]/10,xz[i*2+1]/10),R=rh[i*2]/10,h=rh[i*2+1]/5,fino=h>R*3.4;
  if(!levantado(x,z))list.push(x,ground(x,z)-.3,z,h,0,r(),10+(fino?3:h<4?6:h<6.5?5:pick([7,7,1,4,2,0])))
 }
 return list
}
export function conModelos(ids){models=new Set(ids)}
export {ground};
