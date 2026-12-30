// Las quince épocas de la maqueta. El generador es determinista: a igual época, igual ciudad.
// Trabaja en el encuadre del atlas y entrega vértices listos para la GPU. Se ejecuta en un Worker.
import {aAtlas,muralla} from './marco.mjs'
const {cos,sin,PI,hypot,exp,min,max,abs,round,floor,sqrt}=Math;
export const anios=[850,1025,1181,1202,1256,1431,1600,1812,1848,1888,1932,1956,1977,1991,2025];
const sat=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t;
let seed=1;
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[floor(r()*a.length)],range=(a,b)=>a+(b-a)*r();
function rgb(a,b,c){return (min(255,max(0,a))<<16)+(min(255,max(0,b))<<8)+floor(min(255,max(0,c)))}
function tint(c,d){return rgb((c>>16)+d,((c>>8)&255)+d,(c&255)+d)}
function blend(c,b,t){return rgb(mix(c>>16,b>>16,t),mix((c>>8)&255,(b>>8)&255,t),mix(c&255,b&255,t))}
// Dos capas: lo que se apoya en el terreno y lo que se levanta sobre él.
let era=0,year=0,out,flats,solids,trees,evidence=0;
let grid,relief,catastro={},streetBlocks={},G={B:[],R:[]},models=new Set();
function layer(){
 let size=1<<17,n=0,pos=new Float32Array(size*9),col=new Uint8Array(size*12);
 return {
  tri(a,b,c,rgb,flag){
   if(n===size){
    size*=2;const p=new Float32Array(size*9),k=new Uint8Array(size*12);
    p.set(pos);k.set(col);pos=p;col=k
   }
   let i=n*9;
   // El generador trabaja en (x, z, altura). La escena, en (x, altura, z).
   for(const v of [a,b,c]){pos[i++]=v[0];pos[i++]=v[2];pos[i++]=v[1]}
   for(i=n*12;i<n*12+12;i+=4){col[i]=rgb>>16;col[i+1]=rgb>>8;col[i+2]=rgb;col[i+3]=flag|evidence<<4}
   n++
  },
  done(){return {pos:pos.slice(0,n*9),col:col.slice(0,n*12)}}
 }
}
function tri(a,b,c,rgb,f=0){out.tri(a,b,c,rgb,f)}
function quad(a,b,c,d,k,f){tri(a,b,c,k,f);tri(a,c,d,k,f)}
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
function box(x,z,h,w,l,t,color,a=0,flag=0,top=color){
 let m=pt(x,z,h,a),p=m(-w/2,-l/2),q=m(w/2,-l/2),s=m(w/2,l/2),d=m(-w/2,l/2);
 let e=off(p,t),f=off(q,t),g=off(s,t),b=off(d,t);
 quad(p,q,f,e,color,flag);quad(q,s,g,f,color,flag);quad(s,d,b,g,color,flag);quad(d,p,e,b,color,flag);quad(e,f,g,b,top,flag)
}
function disk(x,z,h,rad,top,height,color,n=8,flag=0){
 let a=[x+rad,z,h],b=[x+top,z,h+height],c=[x,z,h+height];
 for(let i=1;i<=n;i++){let s=sin(i*2*PI/n),u=cos(i*2*PI/n),d=[x+rad*u,z+rad*s,h],e=[x+top*u,z+top*s,h+height];
 tri(a,d,b,color,flag);if(top>0){tri(d,e,b,color,flag);tri(b,e,c,color,flag)}a=d;b=e}
}
function lid(x,z,y,w,l,h,col,ang=0,hip=.17,material=3){
 let m=pt(x,z,y,ang),a=m(-w/2,-l/2),b=m(w/2,-l/2),c=m(w/2,l/2),d=m(-w/2,l/2),u=m(w*(hip-.5),0,h),v=m(w*(.5-hip),0,h);
 quad(a,b,v,u,col,material);quad(c,d,u,v,col,material);tri(b,c,v,col,material);tri(d,a,u,col,material);
}
const clay=[0xaf5635,0xba6341,0xb76f51,0xa65a3c,0x9f4d34,0xd58455,0xad5132,0xc9714f,0xcd7654],stone=[0xe7d2a7,0xf5e7cc,0xe6c294,0xe1b386,0xf5dab7,0xc8aa86],limestone=0xceaf84;
function home(x,z,y,w,d,h,ang=0,roof=pick(clay),walls=pick(stone),type=0){
 let m=pt(x,z,y,ang);
 box(x,z,y-3,w,d,h+3,walls,ang);
 lid(x,z,y+h,w+1.15,d+1.2,min(d*.37,type?5.8:5),roof,ang,type?.07:.19,type===1&&era<2?9:3);
 if(type===1&&era<2){
  // Alero con espesor y caballete de madera.
  box(x,z,y+h-.16,w+1.15,d+1.2,.19,0x67452c,ang)
  box(x,z,y+h+min(d*.37,5.8)-.09,w*.91,.38,.28,0x634529,ang)
  for(const lado of [-1,1]){
   const u=lado*(w*.5+.042)
   for(const a of [-1,1])quad(m(u,a*d*.48,.18),m(u,a*(d*.48-.26),.18),m(u,-a*d*.43,h),m(u,-a*(d*.43+.26),h),0x6d4326,7)
  }
 }
 if(type!==3)for(let side of [-1,1]){
  let v=side*(d/2+.065);
  for(let i=0;i<floor(w/3.2);i++){
   let a=(i+.5)*w/floor(w/3.2)-w/2;
   for(let j=0;j<max(1,floor(h/3));j++){
    let door=j===0&&i===1,b=door?-.15:j*3+1.15,t=door?2.45:b+1.18;
    quad(m(a-.59,v,b),m(a+.59,v,b),m(a+.59,v,t),m(a-.59,v,t),door?0x573623:0x49392f,6)
   }
  }
  if(type)for(let a=-w/2;a<=w/2;a+=w/4)quad(m(a-.12,v,-.3),m(a+.12,v,-.3),m(a+.12,v,h),m(a-.12,v,h),0x765030,6)
  quad(m(-w/2,v,h-.27),m(w/2,v,h-.27),m(w/2,v,h),m(-w/2,v,h),0x77543b,6)
 }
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
function tree(x,z,h=range(6,15),slim=false){if(levantado(x,z))return;trees.push(x,ground(x,z)-.3,z,h,h*range(.19,.34)*(slim?.56:1),r(),slim?1:0)}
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
 let D=ps.map(([X,Z])=>(X-x)*dz-(Z-z)*dx);
 let width=max(...D.map(abs),1);
 let rise=modern?0:min(old?4.7:5.2,width*.54);
 if(match&&era>=9)rise=min(width*.74,max(0,match[1]-match[0]),6);
 let top=ps.map(([X,Z],i)=>[X,Z,H+rise*(1-abs(D[i])/width)]);
 for(let j=0;j<ix.length;j+=3)tri(top[ix[j]],top[ix[j+1]],top[ix[j+2]],roof,3);
 for(let i=0;i<len;i++){
  let j=(i+1)%len,[a,b]=ps[i],[c,d]=ps[j];
  let p=at(a,b,-2),q=at(c,d,-2);
  if(abs(D[i]-D[j])>.01&&D[i]*D[j]<0){
   let u=D[i]/(D[i]-D[j]);tri(top[i],[mix(a,c,u),mix(b,d,u),H+rise],top[j],wall)
  }
  quad(p,q,top[j],top[i],wall);
  let L=hypot(c-a,d-b);
  if(L<3||abs(x)+abs(z)>1190||modern&&L<7)continue;
  let sx=(c-a)/L,sz=(d-b)/L,face=((a-x)*sz-(b-z)*sx)>0?1:-1;
  let atWall=(u,v,depth=.11)=>[a+sx*u+sz*depth*face,b+sz*u-sx*depth*face,v];
  const front=match?.[2][i]?.filter(compatible);
  if(front?.length&&hei>5&&readFronts(front,atWall,L,H,hei,wall))continue;
  let cols=min(9,max(1,floor(L/(modern?4.7:3.15))));
  for(let k=0;k<cols;k++)for(let row=0;row<min(5,floor(hei/3));row++){
   let m=L*(k+.5)/cols,hh=H-1.2-row*3.1;
   let w=modern?1.32:.58;
   quad(atWall(m-w,hh-1.42),atWall(m+w,hh-1.42),atWall(m+w,hh),atWall(m-w,hh),modern?0x686967:0x564437,6)
  }
  if(old&&L<19&&hei>6){quad(atWall(0,H-.38),atWall(L,H-.38),atWall(L,H),atWall(0,H),0x694e37,6)}
 }
 if(area>68&&!modern&&area<640&&r()<.65)box(x+dx*2,z+dz*2,H+rise-2,1.26,1.3,3.8,0xcfa986,0,7)
}
function bastion(x,z,h,s=7,arch=false){
 let y=ground(x,z);
 box(x,z,y-2,s,s,h+2,0xbda381);
 box(x,z,y+h-1.25,s+.7,s+.7,1.35,0xd9bf94);
 for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){let a=PI*j/2;box(x+cos(a)*(s/2-.28)+sin(a)*k*s*.39,z+sin(a)*(s/2-.28)-cos(a)*k*s*.39,y+h,1.1,1.1,1.38,0xdcc39a)}
 for(let j=0;j<4;j++){let m=pt(x,z,y,j*PI/2);quad(m(-.36,s*.5+.05,h-5),m(.36,s*.5+.05,h-5),m(.36,s*.5+.05,h-2.8),m(-.36,s*.5+.05,h-2.8),0x473e35,6)}
 if(arch)lid(x,z,y+h+1,s+1,s+1,s*.45,0x9b5438,0,.49);
}
function wall(points,h=8,gaps=[],towers=true){
 let distance=0,next=18;const color=0xccae84;
 for(let i=1;i<points.length;i++){
  let [x,z]=points[i-1],[u,v]=points[i],L=hypot(u-x,v-z),n=round(L/3.25)||1,a=Math.atan2(v-z,u-x);
  for(let j=0;j<n;j++){
   let t=(j+.5)/n,X=mix(x,u,t),Z=mix(z,v,t),Y=ground(X,Z);distance+=L/n;
   if(gaps.some(([gx,gz])=>hypot(gx-X,gz-Z)<5))continue;
   box(X,Z,Y-1.2,L/n+.38,2.7,h+1.2,tint(color,range(-10,6)),a,0,0xddc69f);
   if(towers)box(X,Z,Y+h,1.72,2.65,1.15,0xdec89e,a);
   if(distance>next&&towers){bastion(X,Z,h+3.1,6.4);next=distance+54}
  }
 }
}
function church(x,z,ang,s=1,steeple=true,kind=1){
 let y=ground(x,z)+1,wp=pt(x,z,y,ang),m=(u,v,h=0)=>wp(u*s,v*s,h*s);
 function piece(u,v,w,d,h,base=-5,c=0xdfc79e){box(...m(u,v,base),w*s,d*s,(h-base)*s,c,ang)}
 function roof(u,v,h,w,d,r,hip=.12){lid(...m(u,v,h),w*s,d*s,r*s,0x9a4933,ang,hip)}
 piece(0,0,54,30,14);roof(0,0,14,57,32,5);piece(0,0,54,15.2,23);
 roof(0,0,23,56,17.4,8,.025);piece(10,0,13,39,20);roof(10,0,20,15,42,6,.45);
 disk(...m(24,0,-4),11*s,11*s,24*s,0xe3c69d,10);
 disk(...m(24,0,20),12*s,0,8*s,0xa65439,10);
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
  disk(...m(-23,v,h+6),4.4*s,4.1*s,5*s,0xccae89);
  disk(...m(-23,v,h+11),5*s,.0,13*s,0x495552);
  piece(-23,v,.5,.5,h+26,h+22,0x4c4941)
 }else roof(-23,v,h+.85,13,13,7,.48);
}
export const river=[[-850,1600],[-580,1030],[-407,690],[-316,514],[-259,347],[-219,235],[-233,139],[-245,87],[-229,8],[-226,-111],[-190,-234],[-171,-322],[-201,-423],[-298,-635],[-277,-812],[-349,-1080],[-371,-1850],[-685,-2450]];
const roadsOut=[[[15,159],[-68,256],[-130,320],[-232,363],[-480,476],[-980,675],[-2450,1200]],[[-60,-182],[-72,-329],[-99,-488],[-210,-765],[-470,-1360],[-630,-2550]],[[20,-179],[111,-264],[253,-399],[572,-647],[1540,-1254]],[[54,169],[161,227],[500,274],[1100,402],[2340,800]],[[-73,0],[-206,-11],[-364,-51],[-817,-163],[-1540,-311]],[[-173,337],[-185,569],[-245,960],[-173,1357],[-344,2100]]];
function fields(){
 seed=34;
 if(era<10){
  seed=192;
  for(let j=-10;j<=10;j++)for(let i=-14;i<=14;i++){
   let x=i*118+sin(j*3)*38,z=j*105+sin(i*2)*22;
   let hx=x-.17*z,hz=.17*x+z;
   let skip=(hx/(era<3?158:era<7?330:425))**2+((hz+25)/(era<3?280:410))**2<1.12||abs(hx+245)<58&&abs(hz)<470;
   let w=range(62,115),d=range(50,91),k=pick([0xc3b061,0xb6b46a,0xb4a161,0xcfb471,0x829958,0x9ea961,0xa99a56,0xbe9a65]),ridges=floor(range(5,15));
   if(skip||r()>.72||era>=7&&hz>210&&hz<934&&abs(hx)<450||era>=9&&hz<100&&abs(hx)<530&&hz>-515)continue;
   let n=abs(hz)+abs(hx)<1160?ridges:2;
   for(let q=0;q<n;q++){
    let f=(a,b)=>{let u=hx+a*w-.17*b*d,v=hz+.17*a*w+b*d;return at(u,v,.44)};
    let u=q/n-.5,v=(q+1)/n-.5;
    for(let b=-.5;b<.48;b+=.25)quad(f(u,b),f(v,b),f(v,b+.25),f(u,b+.25),tint(k,(q%2?2:-2)+range(-1,1)),1)
   }
  }
  for(let i=0;i<roadsOut.length;i++){if(era>=8&&i===5||era===0&&i!==0&&i!==1)continue;path(roadsOut[i],era<2?3.5:6,0xe3c691,era<2?.48:1)}
  if(era<9){path(river,14,0x829656,1.11);path(river,8,0x67989a,1.26,8);for(let [x,z,a] of [[-229,-16,.18],[-257,375,-.39]])box(x,z,ground(x,z)+1,19,7,1.3,0x946849,a);}
 }
 seed=218;
 for(let [age,w,p] of G.R){
  if(age>era||era===1&&age===1)continue;
  if(era>=10&&w<4&&age>7||p.every(([x,z])=>levantado(x,z)))continue;
  path(p,w*(era<8?.94:1.04),age<8?0xebd4ac:era>=11?0x9e9c92:0xd9c498,.76);
 }
 if(era>=9){
  evidence=1;let track=[[-2000,511],[-1179,698],[-750,742],[-228,826],[260,885],[740,912],[1291,780],[2250,400]];
  path(track,22,0x907e68,1.2);for(let i of [-6,-3,3,6])path(track.map(([x,z])=>[x,z+i]),1.06,0x413b35,1.5);
  out=solids;station();out=flats;
 }
}
function landscape(){
 seed=872;
 const groups=era<10?154:30;
 for(let i=0;i<groups;i++){
  let x=range(-1210,1210),z=range(-1160,1270);
  let clear=(x/(era<2?118:era===2?156:era<7?295:437))**2+((z+31)/(era<2?244:era<3?305:era<7?389:468))**2<1.04;
  if(clear||era>=7&&z>190&&z<995&&abs(x)<455||era>=10)continue;
  for(let k=0;k<11;k++)tree(x+range(-44,44),z+range(-42,42),range(7,21));
 }
 if(era<9){
  seed=884;for(let i=1;i<river.length;i++)for(let j=0;j<20;j++){
   let t=r(),side=pick([-1,1]),xx=mix(river[i-1][0],river[i][0],t)+side*range(7,16),zz=mix(river[i-1][1],river[i][1],t);
   if(abs(zz+16)>8&&abs(zz-375)>8)tree(xx,zz,range(5,16),r()<.32)
  }
  seed=123;
  for(let i=0;i<530;i++){
   let a=r()*PI*2,d=range(1,2.1),x=cos(a)*d*163,z=sin(a)*d*272-45;
   if(era>=3&&(x<0||era>=4)&&((x/295)**2+((z+28)/389)**2<1.05)||era>=7)continue;
   if(era<=2||r()<.39)tree(x,z,range(5,13))
  }
 }
 if(era>=8){
  seed=177;for(let i=0;i<130;i++){let a=range(0,6.28),d=sqrt(r());let x=-335+cos(a)*95*d,z=514+sin(a)*88*d,h=range(8,19);
   if(era<9||hypot(x+323,z-512)>15)tree(x,z,h)}
  for(let i=0;i<30;i++)for(let side of [-1,1])tree(-424-i*8+side*11,562+i*12,range(12,21),true)
 }
 if(era>=10){
  seed=70;for(let [born,w,p] of G.R){
   if(born>era||w<10||r()<.45)continue;
   for(let i=1;i<p.length;i++){
    let [x,z]=p[i-1],[u,v]=p[i],d=hypot(u-x,v-z);
    if(abs(x)+abs(z)>2100)continue;
    for(let j=6;j<d;j+=18)tree(mix(x,u,j/d)+(v-z)/d*w/2,mix(z,v,j/d)-(u-x)/d*w/2,range(7,13))
   }
  }
 }
}
function village(){
 seed=423;
 if(era===0){
  path([[-60,-182],[-53,-161],[-36,-127],[-14,-24],[0,102],[15,164]],3,0xd1ae75,1.4);
  path([[-61,-143],[-30,-149],[12,-157],[25,-172],[19,-201]],3,0xd1aa6d,1.4);
  for(let [x,z,w,d,a] of [[-12,-181,25,9,-.28],[-50,-177,11,7,-.2],[15,-207,14,7,.2],[-61,-143,14,7,.5],[-5,-140,12,8,.28],[-21,-110,16,8,-.4],[-44,-225,13,7,.15],[16,-110,11,6,.4],[-56,-92,9,7,.22],[-13,-60,12,6,.7],[-47,-51,14,7,-.2],[7,-85,8,6,.43]]){
   home(x,z,ground(x,z),w,d,3.8,a,pick([0xa17440,0xb48749,0x946535,0xbd954e]),0xb99363,1);
   let m=pt(x,z,0,a);
   for(let i of [-1,1]){
    let p=m(i*(w/2+2),d/2+3);for(let j=0;j<=6;j++){
      const [u,v]=m(i*(w/2+2),.5+j*(d+5)/6)
      box(u,v,ground(u,v)-.35,.2,.2,1.86,0x6c4123,a)
    }
    for(const dy of [.59,1.12])box(p[0],p[1],ground(p[0],p[1])+dy,.14,d+5,.16,0x916542,a)
   }
   for(let j=0;j<4;j++){let p=m(range(-w/2,w/2),-d/2-3);disk(...at(p[0],p[1],-.2),.9,.65,1.5,0xa27b4c)}
  }
  for(let [x,z,a] of [[-80,-203,.15],[35,-106,.36],[-34,-70,-.34],[3,-229,-.42],[8,-117,.35]]){
    let m=pt(x,z,0,a);
    for(let i=0;i<10;i++){
     let u=i*1.14-5.7,p=m(u,0);
     path([m(u,-6),m(u,6)],1.04,pick([0x9b733e,0x93973d,0x7c9137,0xa38150]),.43)
    }
    for(let i of [-1,1]){for(let k=-6;k<=6;k+=3){let [u,v]=m(i*6,k);box(u,v,ground(u,v)-.2,.27,.27,1.8,0x644933,a)}
     let [u,v]=m(i*6,0);box(u,v,ground(u,v)+1,.16,12,.23,0x705038,a)}
   }
   for(let [x,z] of [[-68,-177],[6,-192],[-30,-126],[25,-118],[-28,-39],[9,-79],[-40,-238],[-66,-130]]){
    for(let i=0;i<4;i++)tree(x+range(-5,5),z+range(-5,5),range(2,7));
    disk(...at(x+4,z+3,0),2.6,1.3,2.4,0xc79955,10);disk(...at(x+4,z+3,2.4),1.35,0,1.3,0xcc9e52,10)
   }
   for(let i=0;i<36;i++){let a=r()*6.28;tree(-25+cos(a)*96,-131+sin(a)*143,range(6,14))}
 }else{
  for(let p of [[[-61,-239],[-45,-145],[-59,-67],[-47,65],[-15,143]],[[-33,-165],[-16,-30],[-5,84],[11,144]],[[-1,-148],[23,3],[41,98],[13,151]]])path(p,4,0xdab574,.8);
  for(let z=-203;z<=114;z+=19)for(let [x,k] of [[-66,.04],[-39,.13],[-6,.15],[32,.17]]){
   if(r()<.38||z<-145&&x>0||z>47&&x<-35)continue;
   x+=z*k+range(-2,2);
   home(x,z,ground(x,z),range(10,14),range(6,9),range(4,6),PI*.5-.16,pick([0x96673b,0xb58142,0xa77b46]),pick(stone),1)
   // Huertos y frutales interpretativos, con una semilla distinta de la de las casas.
   const saved=seed
   seed=5231+Math.floor(x*19+z*11)
   const m=pt(x,z,0,PI*.5-.16)
   const lado=x<-50||x>-22&&x<15?1:-1
   for(let j=0;j<7;j++){
    const u=j*1.12-3.4
    path([m(u,6*lado),m(u,13*lado)],.94,pick([0x728442,0x9b733e,0x93973d,0xa38150]),.51)
   }
   for(const u of [-5,5]){
    const [a,b]=m(u,11*lado)
    tree(a,b,range(3.2,6))
    box(a,b,ground(a,b)+.51,.18,6,.37,0x856041,PI*.5-.16)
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
 if(era<6){bastion(62,145,17,14,true);bastion(46,156,11,10);box(56,153,ground(56,153)-5,28,21,14,0xc7ab85,-.43)}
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
 era=n;year=anios[n];seed=1;evidence=0;
 flats=layer();solids=layer();trees=[];
 out=flats;if(!foto)fields();
 out=solids;if(foto){evidence=1;station()}
 evidence=0;landscape();
 for(const b of G.B)footprint(b);
 evidence=0;seed=71;
 if(n>=2&&n<=6)infill();
 landmarks();lifeInSquares();
 return {flats:flats.done(),solids:solids.done(),trees:new Float32Array(trees)}
}
export function preparar(data){({grid,relief,catastro,streetBlocks,G}=data)}
export function conModelos(ids){models=new Set(ids)}
export {ground};
