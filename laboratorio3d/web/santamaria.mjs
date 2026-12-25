// Santa María de Vitoria, del templo románico a la catedral abierta por obras.
// Medidas: Catálogo Monumental (1970) y planta del catastro. Fases: Plan Director de la Fundación Catedral Santa María.
import {SIEMPRE,Obra,taller,tono} from './obra.mjs'
const {cos,sin,PI,hypot}=Math
export const SUELO=27 // cota del pavimento sobre el cero del modelo (510 m)
export const eje=[.946,-.324]
// u: eje del templo hacia la cabecera; v: hacia el mediodía; h: altura sobre el pavimento.
export const situar=(u,v,h=0)=>[23.9+.946*u+.324*v,SUELO+h,-497.2-.324*u+.946*v]
export const medir=(x,z)=>{const a=x-23.9,b=z+497.2;return [a*.946-b*.324,a*.324+b*.946]}
const piedra=0xd3b78f,ceniza=0xb9a381,clara=0xe6d3ac,teja=0xb25439,pizarra=0x4d5662,madera=0x7d5a3c,cal=0xe9dcc0
export const TRAMOS=[-33.73,-28.23,-22.53,-17.23,-11.08,-4.93] // 5,50 · 5,70 · 5,30 · 6,15 · 6,15 m

export function santaMaria(obra=new Obra()){
  const t=taller(obra,situar),{muro,caja,fuste,poligono,suelo,boveda,fajon,pilar,cubierta,quad,tri}=t
  const f=(a,b,c,e)=>obra.fase(a,b,c,e),sube=(a,b)=>obra.crece(SUELO+a,SUELO+b)
  const centros=TRAMOS.slice(1).map((b,i)=>[(TRAMOS[i]+b)/2,b-TRAMOS[i]])
  const nave=4.65,lado=9.95

  // 1. Iglesia románica junto a la muralla, con dos ábsides semicirculares. Alzado propuesto.
  f(1100,1128,1268,0);sube(-3,12)
  for(const v of [-4.2,3.6])muro([-24,v],[-6,v],-3,7.5,1.1,[-20,-15,-10].map(u=>({c:u+24,w:.7,y0:4,y1:5.4,forma:'medio',vidrio:true})),ceniza)
  muro([-24,-4.2],[-24,3.6],-3,7.5,1.1,[{c:3.9,w:1.9,y0:0,y1:2.3,forma:'medio'},{c:3.9,w:.8,y0:5,y1:6,forma:'medio',vidrio:true}],ceniza)
  cubierta([-24.5,-.3],[-5.6,-.3],8.9,7.5,10.8,teja,3,{testero:ceniza})
  for(const v of [-2.4,2]){fuste(-5.6,v,-3,6,2,2,14,ceniza,5);fuste(-5.6,v,6,7.6,2.4,0,14,teja,3)}
  caja(-26.2,1.9,-3,12,4,4,ceniza);fuste(-26.2,1.9,12,14.4,3.1,0,4,teja,3)

  // 2. Iglesia fortaleza: cabecera y crucero fuera de la muralla, muros de cuatro metros y saeteras.
  const saetera=(c,y=3.2)=>({c,w:.34,y0:y,y1:y+1.9,forma:'recto',vidrio:0x2b2620})
  const CU=8.4,anillo=(R,n,a0=-PI/2,a1=PI/2)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [CU+R*cos(a),R*sin(a)]})
  f(1204,1232,SIEMPRE,2);sube(-10,7)
  const cinto=anillo(13.2,7)
  cinto.slice(1).forEach((b,i)=>{const a=cinto[i],L=hypot(b[0]-a[0],b[1]-a[1]);muro(a,b,-10,7,2.6,[saetera(L/2)],ceniza)})
  muro([5,-13.2],[5,-22.8],-10,7,3.4,[saetera(3.4),saetera(6.8)],ceniza)
  muro([6.6,-23.2],[-6.6,-23.2],-8,7,3.4,[saetera(3.6),saetera(6.6),saetera(9.6)],ceniza)
  muro([5,13.2],[5,24],-5,7,3,[saetera(5)],ceniza)
  muro([-5,-10.5],[-5,-22.8],-6,7,2.4,[],ceniza)
  // Remate provisional de madera durante el parón.
  f(1233,1235,1262,0);sube(6,10)
  cubierta([-6,-18],[6,-18],11,7,9.6,0x9a7a4b,3,{testero:madera})

  // 3. La iglesia pasa al interior de la villa: muros bajos y arranque de pilares.
  f(1256,1290,SIEMPRE,2);sube(-4,7)
  for(const s of [-1,1]){
    muro([-34.6,s*11.2],[-5,s*11.2],-4,7,2.3,s>0?[{c:5.5,w:1.7,y0:0,y1:2.5}]:[],piedra)
    for(const u of TRAMOS.slice(1,5))caja(u,s*13.1,-4,7,1.5,1.9,piedra)
  }
  muro([-5,10.5],[-5,24],-4,7,2.2,[],piedra)
  // El hastial sur se abre después a la capilla de Santiago.
  muro([-6,23.6],[6.4,23.6],-4,7,2.2,[{c:6.2,w:2.6,y0:0,y1:3.6}],piedra)
  // Hastial de los pies: tres portadas.
  muro([-34.8,-11.2],[-34.8,11.2],-4,7,2.4,[{c:3.8,w:2.2,y0:0,y1:3},{c:11.2,w:3.4,y0:0,y1:3.4},{c:18.6,w:2.2,y0:0,y1:3}],piedra)
  const pilares=[];for(const u of TRAMOS.slice(1))for(const s of [-1,1])pilares.push([u,s*nave])
  pilares.push([4.93,-nave],[4.93,nave])
  for(const [u,v]of pilares)pilar(u,v,0,7,u>-6?1.25:.98,{capitel:false})
  for(const u of [-4.93,4.93])for(const s of [-1,1])for(const v of [lado,16])if(!(u<0&&v===16))pilar(u,s*v,0,8.8,.9)

  // 4. Siglo XIV: arquerías, triforio, claristorio y cubiertas de madera.
  f(1300,1345,SIEMPRE,2);sube(7,24)
  for(const [u,v]of pilares)pilar(u,v,7,8.6,u>-6?1.25:.98,{basa:false})
  for(const s of [-1,1]){
    // Muros exteriores de las naves laterales.
    muro([-34.6,s*11.2],[-5,s*11.2],7,13.2,1.7,centros.map(([c])=>({c:c+34.6,w:1.9,y0:8,y1:10.4,vidrio:true,luces:2})),piedra)
    for(const u of TRAMOS.slice(1,5)){caja(u,s*12.9,7,13.6,1.3,1.7,piedra);fuste(u,s*12.9,13.6,15.4,.9,0,4,clara,5)}
    // Nave mayor: arcos, triforio y ventanas altas.
    const bays=centros.map(([c,w])=>[c+34.2,w])
    muro([-34.2,s*nave],[-4.4,s*nave],8.6,13.2,1.25,bays.map(([c,w])=>({c,w:w-1.5,y0:8.6,y1:8.6,k:.86})),clara)
    muro([-34.2,s*nave],[-4.4,s*nave],13.2,16.6,1.25,bays.flatMap(([c,w])=>[-1.32,0,1.32].map(d=>({c:c+d,w:.92,y0:13.9,y1:15.1,vidrio:0x6d5c46}))),clara)
    muro([-34.2,s*nave],[-4.4,s*nave],16.6,23.8,1.1,bays.map(([c])=>({c,w:2.2,y0:17.6,y1:20,vidrio:true,luces:2})),piedra,{dentro:clara})
    // Tejado de la nave lateral.
    quad([-35.2,s*12.6,13],[-4.6,s*12.6,13],[-4.6,s*5.2,16.5],[-35.2,s*5.2,16.5],teja,3)
    // Brazos del crucero.
    const lejos=s<0?-23.2:23.6,L=Math.abs(lejos)-nave
    for(const u of [-5,5]){
      const west=u<0
      muro([u,s*(west?lado+1:16.6)],[u,lejos],6.9,8.8,west?1.5:1.9,[],clara)
      muro([u,s*nave],[u,lejos],8.8,13.4,west?1.5:1.9,(west?[[2.7,3.6]]:[[2.7,3.6],[8.4,3.6]]).map(([c,w])=>({c,w,y0:8.8,y1:8.8,k:.86})),clara)
      muro([u,s*nave],[u,lejos],13.4,16.6,1.4,[2.7,8.4,14].map(c=>({c,w:1,y0:13.9,y1:15,vidrio:0x6d5c46})),clara)
      muro([u,s*nave],[u,lejos],16.6,23.8,1.3,[2.7,8.4,14.2].map(c=>({c,w:1.7,y0:17.8,y1:20.2,vidrio:true,luces:2})),piedra,{dentro:clara})
      for(const c of [10.2,16.2])caja(u+(west?-1.1:1.1),s*c,west?13:14,22.6,1.4,1,piedra)
    }
    muro([-6,lejos],[6.4,lejos],7,23.8,2,s<0?[{c:6.2,w:2.2,y0:14.6,y1:19,vidrio:true,luces:2}]:[{c:6.2,w:3.6,y0:13.4,y1:18.4,vidrio:0x6a4358,luces:3}],piedra)
    for(const u of [-6.2,6.6])caja(u,lejos+s*.4,s<0?-8:-4,24.2,2.2,2.6,s<0?ceniza:piedra)
    // Capilla abierta al este de cada brazo.
    muro([5,s*13.2],[12.2,s*13.2],7,12,1.2,[],piedra)
    quad([5.4,s*13.8,12.2],[14.6,s*13.4,12.2],[13,s*6,15.8],[5.4,s*5,15.8],teja,3)
  }
  muro([-34.8,-11.2],[-34.8,11.2],7,13.2,2,[],piedra)
  muro([-34.8,-5.2],[-34.8,5.2],13.2,23.8,1.7,[{c:5.2,w:3,y0:15.5,y1:19.4,vidrio:0x54617c,luces:3}],piedra)
  // Cabecera: presbiterio de cinco lados, girola de tramos trapezoidales y capillas.
  const dentro=anillo(5.3,5),fuera=anillo(10.1,5)
  dentro[0]=[5,-nave];dentro[5]=[5,nave]
  for(const [u,v]of anillo(5.3,5))pilar(u,v,0,9.2,.8)
  dentro.slice(1).forEach((b,i)=>{
    const a=dentro[i],L=hypot(b[0]-a[0],b[1]-a[1]),c=L/2,end=i===0||i===4
    muro(a,b,9.2,13.2,1,[{c,w:Math.min(L-1.3,3.6),y0:9.2,y1:9.3,k:.8}],clara)
    muro(a,b,13.2,16.6,1,(end?[-1.4,0,1.4]:[-.7,.7]).map(d=>({c:c+d,w:.9,y0:13.9,y1:15,vidrio:0x6d5c46})),clara)
    muro(a,b,16.6,23.8,.95,[{c,w:1.7,y0:17.5,y1:20.3,vidrio:0x4a5f86,luces:2}],piedra,{dentro:clara})
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],k=(p,r)=>[CU+(p[0]-CU)*r,p[1]*r]
    quad([...k(a,2.05),12.6],[...k(b,2.05),12.6],[...k(b,1.1),16.4],[...k(a,1.1),16.4],teja,3)
    // Faldón del tejado alto.
    tri([...k(a,1.14),23.6],[...k(b,1.14),23.6],[CU-1.2,0,27.6],teja,3)
    // Capillas de la girola.
    const g=Math.atan2(m[1],m[0]-CU),C=[CU+11*cos(g),11*sin(g)]
    if(i&&i<4){
      const r=3.9,pts=[-1.55,-.8,0,.8,1.55].map(q=>[C[0]+r*cos(g+q),C[1]+r*sin(g+q)])
      pts.slice(1).forEach((q,j)=>{const p=pts[j],l=hypot(q[0]-p[0],q[1]-p[1]);muro(p,q,6.9,12.4,1,[{c:l/2,w:1.1,y0:7.6,y1:9.9,vidrio:0x5a6f90}],piedra);tri([...p,12.4],[...q,12.4],[C[0]-1.5*cos(g),C[1]-1.5*sin(g),14.6],teja,3)})
    }
  })
  cinto.slice(1).forEach((b,i)=>muro(cinto[i],b,7,11.6,1.3,[],piedra))
  // Cubiertas altas, primero sobre armadura de madera.
  f(1345,1380,SIEMPRE,2);sube(23.4,29)
  cubierta([-35.7,0],[8,0],10.6,23.8,28,teja,3,{testero:piedra})
  cubierta([0,-24.4],[0,24.8],11.4,23.8,28.2,teja,3,{testero:piedra})
  f(1345,1380,1510,1);sube(20,23.6)
  for(let u=-33;u<8;u+=1.9)if(u<-5||u>5)caja(u,0,22.7,23.1,.32,9,madera,7)
  for(let v=-22;v<23;v+=1.9)caja(0,v,22.7,23.1,9.4,.32,madera,7)

  // 5. Pórtico occidental, de tres tramos, y las portadas esculpidas.
  f(1385,1430,SIEMPRE,2);sube(-3,12)
  muro([-46.6,-12],[-46.6,3.2],-3,11.4,1.5,[2.8,7.6,12.4].map(c=>({c,w:3.7,y0:0,y1:4.8})),piedra)
  muro([-46.6,-12],[-35,-12],-3,11.4,1.5,[{c:5.8,w:4,y0:0,y1:4.8}],piedra)
  for(const v of [-12,-7.1,-2.3])caja(-47.7,v,-3,12,1.1,1.2,clara)
  quad([-47.6,-12.9,11.4],[-47.6,3.4,11.4],[-35.6,3.4,14.2],[-35.6,-12.9,14.2],teja,3)
  for(const [a,b]of [[-12,-7.1],[-7.1,-2.3],[-2.3,3.2]])boveda(-46,-36.4,a,b,5.6,9.6)
  for(const [v,w]of [[-7.4,2.2],[0,3.4],[7.4,2.2]])for(let k=0;k<5;k++){
    // Arquivoltas: arcos concéntricos cada vez más salientes.
    const W=w+.55+k*.62,u=-36.05-k*.2,N=12,y=3.2,c=[0xdcc49a,0xc9a87a,0xe3cfa8,0xbf9f74,0xd8bd92][k]
    const arc=(x,q)=>[u-q,v+x,y+Math.sqrt(Math.max(0,W*W-(Math.abs(x)+W/2)**2))]
    for(let i=0;i<N;i++){const p=-W/2+W*i/N,q=p+W/N,A=arc(p,0),B=arc(q,0),A2=[A[0],v+p*1.16,A[2]+.34],B2=[B[0],v+q*1.16,B[2]+.34];quad(A,B,B2,A2,c,0);quad(A,B,[B[0]+.2,B[1],B[2]],[A[0]+.2,A[1],A[2]],tono(c,-24),0)}
    for(const s of [-1,1])caja(u,v+s*(W/2+.12),0,y,.26,.3,c,0)
  }
  for(const [v,w]of [[-7.4,2.2],[0,3.4],[7.4,2.2]])for(let i=0;i<4;i++)caja(-36.02,v,3.3+i*w*.2,3.3+(i+.86)*w*.2,.1,w*(1-.24*i),[0xe0caa2,0xb78f6b,0x9aa38a,0xd9be93][i],0)

  // 6. Capilla de Santiago.
  f(1401,1419,SIEMPRE,2);sube(-4,20)
  const sant=[[-8.6,26.6],[-8.6,39.6],[8.4,39.6],[12.8,36.4],[14.6,33],[12.8,29.4],[8.4,26.6]]
  sant.forEach((a,i)=>{
    const b=sant[(i+1)%7],L=hypot(b[0]-a[0],b[1]-a[1])
    if(i===6){muro(a,b,-4,15,1.6,[{c:8.4,w:2.6,y0:0,y1:3.6}],piedra);return}
    muro(a,b,-4,15,1.5,i===1?[4.4,12.8].map(c=>({c,w:2,y0:6.5,y1:10.4,vidrio:0x54617c,luces:2})):[{c:L/2,w:i?1.5:2.4,y0:6.5,y1:10.4,vidrio:0x54617c,luces:2}],piedra)
    if(i)caja(a[0]+Math.sign(a[0])*.9*(i>2),a[1]+(i<4?1.1:-.2),-4,15.6,1.4,2,piedra)
  })
  cubierta([-9.4,33.1],[8.2,33.1],14.4,15,19.7,teja,3,{testero:piedra})
  for(let i=2;i<6;i++){const k=p=>[8.2+(p[0]-8.2)*1.12,33.1+(p[1]-33.1)*1.12,14.8];tri(k(sant[i]),k(sant[i+1]),[8.2,33.1,19.7],teja,3)}
  boveda(-7.8,0,27.4,38.8,8,13.6);boveda(0,8.2,27.4,38.8,8,13.6)
  f(1419,1420,SIEMPRE,2);suelo(sant.slice(0,7),.05,0xb9a586)

  // 7. Bóvedas de piedra: sustituyen a los techos de madera al hacerse colegiata.
  f(1496,1520,SIEMPRE,2);sube(8,24)
  for(let i=0;i<5;i++){
    const [a,b]=[TRAMOS[i],TRAMOS[i+1]]
    boveda(a,b,-nave+.6,nave-.6,16.8,23.3)
    for(const s of [-1,1])boveda(a,b,s>0?nave+.6:-lado-.4,s>0?lado+.4:-nave-.6,8.6,12.4)
    if(i)fajon([a,-nave+.4],[a,nave-.4],16.8,22.8)
  }
  boveda(-4.5,4.5,-nave+.3,nave-.3,16.8,23.5)
  for(const s of [-1,1]){
    const cuts=s<0?[nave,11.05,17.45,22.4]:[nave,10.7,16.35,22.6]
    for(let i=0;i<3;i++){const p=[s*cuts[i],s*cuts[i+1]].sort((a,b)=>a-b);boveda(-4.4,4.4,...p,16.8,23.3);if(i)fajon([-4.4,s*cuts[i]],[4.4,s*cuts[i]],16.8,22.8)}
  }
  dentro.slice(1).forEach((b,i)=>{
    // Plementos del presbiterio y tramos trapezoidales de la girola.
    const a=dentro[i],A=fuera[i],B=fuera[i+1],K=[CU-2.4,0,23.2],m=(p,q,h)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,h]
    const top=m(a,b,21.6),x=m(a,b,11.6),y=m(A,B,11.4),c=m([...x],[...y],12.4)
    for(const [p,q]of [[a,b]]){tri([...p,17.4],top,K,0xe3d2b1);tri([...q,17.4],top,K,0xe3d2b1);t.costilla([...p,17.4],K,.3,.34,0xc9ae83)}
    for(const [p,q]of [[[...a,8.8],x],[x,[...b,8.8]],[[...b,8.8],m(b,B,11.5)],[m(b,B,11.5),[...B,8.8]],[[...B,8.8],y],[y,[...A,8.8]],[[...A,8.8],m(a,A,11.5)],[m(a,A,11.5),[...a,8.8]]])tri(p,q,c,0xe3d2b1)
    for(const p of [a,b,A,B])t.costilla([...p,8.8],c,.26,.3,0xc9ae83)
  })

  // 8. Capillas añadidas entre contrafuertes y sacristía.
  f(1545,1553,SIEMPRE,2);sube(-4,12)
  muro([-28.6,-12.4],[-28.6,-17],-4,9,1,[],piedra);muro([-28.6,-17],[-17,-17],-4,9,1,[{c:5.8,w:1.8,y0:3.4,y1:6,vidrio:true,luces:2}],piedra);muro([-17,-17],[-17,-12.4],-4,9,1,[],piedra)
  quad([-29.2,-17.6,9],[-16.4,-17.6,9],[-16.4,-12,11.6],[-29.2,-12,11.6],teja,3)
  f(1587,1590,SIEMPRE,2);muro([-17.4,-15.8],[-8.8,-15.8],-4,8,1,[],piedra);muro([-17.4,-23.6],[-8.8,-23.6],-6,17,1.2,[{c:4.3,w:1.3,y0:9,y1:12,forma:'medio',vidrio:true}],piedra)
  muro([-17.4,-23.6],[-17.4,-15.8],-6,17,1.2,[],piedra);muro([-8.8,-23.6],[-8.8,-15.8],-6,17,1.2,[],piedra);sube(-4,21)
  cubierta([-17.9,-19.7],[-8.3,-19.7],8.8,17,20.2,teja,3,{testero:piedra})

  // 9. Torre: cuerpo del siglo XVI, campanario del XVII y chapitel rehecho tras el incendio de 1856.
  const TU=-42.1,TV=8.1,esquinas=(r)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>[TU+a,TV+b])
  f(1577,1583,SIEMPRE,2);sube(-3,28)
  esquinas(4.75).forEach((a,i,q)=>{
    const b=q[(i+1)%4]
    muro(a,b,-3,16,1.7,i===3?[{c:4.75,w:2.8,y0:0,y1:4,forma:'medio'}]:[{c:4.75,w:.7,y0:9,y1:10.6,forma:'recto',vidrio:0x2b2620}],piedra)
    muro(a,b,16,28,1.7,[{c:4.75,w:1.1,y0:20,y1:22.4,forma:'medio',vidrio:0x2b2620}],piedra)
  })
  for(const [u,v]of esquinas(4.9))caja(u,v,-3,28,2.1,2.1,clara)
  for(const h of [8,16,27.6])caja(TU,TV,h,h+.55,11.6,11.6,clara,0)
  // Cubierta de espera hasta el campanario. No está documentada.
  f(1583,1584,1614,0);sube(28,33);fuste(TU,TV,28.1,32.4,8,0,4,teja,3)
  f(1614,1632,SIEMPRE,2);sube(28,48)
  const och=(r,h0,h1,vanos,c)=>{const p=Array.from({length:8},(_,i)=>[TU+r*cos(PI/8+i*PI/4),TV+r*sin(PI/8+i*PI/4)]);p.forEach((a,i)=>{const b=p[(i+1)%8];muro(a,b,h0,h1,1,vanos(hypot(b[0]-a[0],b[1]-a[1])),c)})}
  och(5.3,28,37.6,L=>[{c:L/2,w:1.7,y0:29.6,y1:34,forma:'medio'}],piedra)
  fuste(TU,TV,37.6,38.3,6.3,6.1,8,clara,0)
  och(4.6,38.3,46,L=>[{c:L/2,w:1.4,y0:39.4,y1:43,forma:'medio'}],piedra)
  fuste(TU,TV,46,46.7,5.6,5.4,8,clara,0)
  for(let i=0;i<8;i++){const a=PI/8+i*PI/4;fuste(TU+5.6*cos(a),TV+5.6*sin(a),38.3,40.4,.35,0,4,clara,0)}
  const chapitel=(rows,c)=>rows.slice(1).forEach(([h,r],i)=>fuste(TU,TV,rows[i][0],h,rows[i][1],r,8,c,0))
  f(1632,1640,1856.05,1);sube(46,59);chapitel([[46.7,5],[49,3.4],[50.4,3.6],[51.6,2],[57.6,0]],pizarra)
  f(1857,1860,SIEMPRE,2);chapitel([[46.7,5.1],[48.2,4],[50.2,2.9],[51.4,2.4],[52,2.6],[53.4,1.3],[57.4,.08]],pizarra)
  caja(TU,TV,57.2,58.75,.12,.12,0x33383c,0);caja(TU,TV,58,58.14,.12,.8,0x33383c,0)

  // 10. Refuerzos: arbotantes al exterior y arcos «del miedo» dentro, retirados en los años sesenta.
  f(1635,1660,SIEMPRE,1);sube(-4,22)
  for(const u of TRAMOS.slice(1,5))for(const s of [-1,1]){
    caja(u,s*14,-4,17,1.5,2.2,piedra)
    const N=8,g=i=>{const x=i/N;return [u,s*(13.6-8.2*x),14.2+5.6*sin(x*PI/2)]}
    for(let i=0;i<N;i++){
      const a=g(i),b=g(i+1),h=q=>[q[0],q[1],17+4.4*(1-(Math.abs(q[1])-5.4)/8.2)]
      for(const d of [-.5,.5])quad([u+d,a[1],a[2]],[u+d,b[1],b[2]],[u+d,b[1],h(b)[2]],[u+d,a[1],h(a)[2]],piedra,5)
      quad([u-.5,a[1],h(a)[2]],[u+.5,a[1],h(a)[2]],[u+.5,b[1],h(b)[2]],[u-.5,b[1],h(b)[2]],clara,5)
      quad([u-.5,a[1],a[2]],[u+.5,a[1],a[2]],[u+.5,b[1],b[2]],[u-.5,b[1],b[2]],ceniza,5)
    }
  }
  f(1647,1652,1962,1);sube(9,18)
  for(const u of [...TRAMOS.slice(1,5),-4.93,4.93]){
    const N=10,g=i=>{const x=i/N*2-1;return [u,x*(nave-.6),12.2+2.2*(1-x*x)]}
    for(let i=0;i<N;i++){
      const a=g(i),b=g(i+1)
      for(const d of [-.45,.45])quad([u+d,a[1],a[2]],[u+d,b[1],b[2]],[u+d,b[1],16.4],[u+d,a[1],16.4],cal,0)
      quad([u-.45,a[1],16.4],[u+.45,a[1],16.4],[u+.45,b[1],16.4],[u-.45,b[1],16.4],cal,0)
      quad([u-.45,a[1],a[2]],[u+.45,a[1],a[2]],[u+.45,b[1],b[2]],[u-.45,b[1],b[2]],0xcdbf9f,0)
    }
  }
  f(1734,1745,SIEMPRE,2);sube(-6,13)
  const sac=[[15.6,13.4],[27,13.4],[27,25.6],[13,25.6]]
  sac.forEach((a,i)=>{if(i===3)return;const b=sac[i+1],L=hypot(b[0]-a[0],b[1]-a[1]);muro(a,b,-8,9,1,[.3,.7].map(k=>({c:L*k,w:1.3,y0:3,y1:5.2,forma:'recto',vidrio:true})),cal,{flag:0})})
  quad([14,12.8,9],[27.8,12.8,9],[23,19.5,12.4],[17,19.5,12.4],teja,3);quad([12.4,26.2,9],[27.8,26.2,9],[23,19.5,12.4],[17,19.5,12.4],teja,3)
  tri([27.8,12.8,9],[27.8,26.2,9],[23,19.5,12.4],teja,3);quad([14,12.8,9],[12.4,26.2,9],[17,19.5,12.4],[17,19.5,12.4],teja,3)

  // Pavimento. Entre 1998 y 2007 la excavación retira el suelo de las naves.
  const planta=(h,c,f=h>0?1:7)=>{suelo([[-34,-10.6],[-5,-10.6],[-5,10.6],[-34,10.6]],h,c,f);suelo([[-5,-22],[5,-22],[5,22.8],[-5,22.8]],h,c,f);suelo([[5,-10],...anillo(11.6,7),[5,10]],h,c,f)}
  f(1290,1300,1998,1);sube(-1,1);planta(.02,0xa99574)
  f(2008,2010,SIEMPRE,2);planta(.02,0xb7a68a)
  f(1998,2000,2009,2);sube(-6,1);planta(-4.2,0x8d6f4c)
  for(const [u,v,w,d,h]of [[-29,0,.8,17,-2.6],[-19,3,.7,12,-2.9],[-13,-2,14,.8,-3],[-24,-5,9,.7,-3.1],[0,-8,.8,14,-2.4],[-2,9,8,.7,-3]])caja(u,v,-4.2,h,w,d,ceniza)
  for(let u=-33;u<4;u+=2)for(const v of [-2.4,2.4])caja(u,v,-4.2,.1,.09,.09,0x8b9196,0)
  suelo([[-33.6,-2.6],[4,-2.6],[4,-1.2],[-33.6,-1.2]],.1,0x9b7a50);suelo([[-33.6,1.2],[4,1.2],[4,2.6],[-33.6,2.6]],.1,0x9b7a50)
  // Andamiaje de la restauración, visible en el proceso «abierto por obras».
  f(1997,1999,2014,1);sube(-4,30)
  for(let u=-36;u<=-6;u+=3)for(const v of [14.2,15.6])caja(u,v,-2,24.6,.08,.08,0x9aa2a8,0)
  for(let h=0;h<24;h+=2)for(const v of [14.2,15.6])caja(-21,v,h,h+.07,30,.07,0x9aa2a8,0)
  for(let h=2;h<25;h+=4)caja(-21,14.9,h,h+.08,30,1.3,0xb99a66,7)
  return obra
}
