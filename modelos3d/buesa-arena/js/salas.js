/* Zonas interiores del edificio de 2012. No hay planos públicos: se conocen las salas, sus superficies y sus usos,
   y la distribución se ha recreado en el hueco real que dejan las gradas. */
const GRADO=Math.PI/180,VIP={y:8.15,techo:10.8,a0:-6.6*GRADO,a1:51.6*GRADO,k0:-1.15,k1:9.3};
const conSalas=e=>e.capacity===15504;
// Elipse del tercer nivel: k son los metros hacia fuera desde su primera fila.
const vip=(k,a,y=VIP.y)=>[-(31.9+k)*sin(a),y,(29.1+k)*cos(a)];
// Marco de una sala rectangular: x a lo largo de la circunferencia y z hacia fuera, desde el eje del edificio.
const SALAS={
  local:{a:30*GRADO,r0:33.6,r1:43.1,w:10.6,h:3.05,puerta:3.7},
  visitante:{a:65*GRADO,r0:34,r1:43.1,w:9.4,h:3.05,puerta:-3.2},
  prensa:{a:7.6*GRADO,r0:34,r1:43.1,w:11.8,h:3.05,puerta:4.7}
};
const enSala=(s,x,y,z)=>site([0,0,0],x,y,z,-s.a);
const PASILLO={r0:43.7,r1:47.3,a0:-13.5*GRADO,a1:79*GRADO,h:3.15},VESTIBULO={r0:47.7,r1:56.3,a:10.9*GRADO,h:3.55},PORTICO={x:-4.5,w:6.6,z0:55.6,z1:73.6};
// El túnel sale por el chaflán entre la tribuna y el fondo oeste, bajo dos filas retiradas del segundo nivel.
const TUNEL=(()=>{
  const p=[-16.52,0,11.13],a=atan(-.655,.756),w=4.2,h=2.62;let l=20;while(Math.hypot(...[0,2].map(i=>site(p,0,0,l,a)[i]))<PASILLO.r0+.1)l+=.05;
  return{p,a,w,h,l};
})();
const enTunel=(x,y,z)=>site(TUNEL.p,x,y,z,TUNEL.a);
function lona(m,p,w,h,a,paint,extra={}){
  // Superficie dibujada a medida: camisetas, pizarras, murales y fotografías.
  const cv=document.createElement('canvas');cv.width=extra.px||512;cv.height=Math.max(8,Math.round(cv.width*h/w));
  paint(cv.getContext('2d'),cv.width,cv.height);
  const mat=m.texture(cv,extra.fuerza||0,extra.fuerza?{}:{roughness:.75,transparent:!!extra.calada,alphaTest:extra.calada?.4:0});
  return colgar(m,mat,p,w,h,a,extra.suelo);
}
function colgar(m,mat,p,w,h,a,suelo=false){
  const mesh=new THREE.Mesh(m.plane,mat);mesh.position.fromArray(p);mesh.scale.set(w,h,1);mesh.rotation.set(suelo?-Math.PI/2:0,a,0,'YXZ');
  mesh.receiveShadow=true;m.group.add(mesh);return mesh;
}
const letra=(g,s,w=800)=>g.font=w+' '+s+'px "DM Sans",Arial,sans-serif';
function escudo(g,x,y,s,claro=false){
  // Banderín genérico con los colores del equipo: el mismo del círculo central.
  g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(-1.28,-1.15);g.lineTo(1.28,-1.15);g.lineTo(1.08,.54);g.lineTo(0,1.43);g.lineTo(-1.08,.54);g.closePath();
  g.fillStyle=claro?'#f3f0e6':'#16396e';g.fill();g.save();g.clip();for(let i=-1;i<=1;i++){g.fillStyle='#be2040';g.fillRect(i*.61-.145,-1.2,.29,3)}g.restore();
  g.fillStyle='#102745';g.fillRect(-1.56,-.39,3.12,.76);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 .5px Arial';g.fillText('BASKONIA',0,.01,2.9);g.restore();
}
/* Muro entre dos puntos, con huecos de paso [desde, hasta, alto] y un zócalo de otro color. */
function muro(m,p,q,h,col,{huecos=[],banda=0,tono=0,mat='bloque',y=0}={}){
  const l=length(p,q),at=(d,y)=>{const v=between(p,q,d/l);v[1]=y;return v};
  const cut=[0,...huecos.flatMap(o=>[o[0],o[1]]),l];
  const strip=(a,b,y0,y1)=>{
    if(b-a<.01||y1-y0<.01)return;
    if(banda&&y0<y+banda&&y1>y+banda){strip(a,b,y0,y+banda);strip(a,b,y+banda,y1);return}
    m.quad(at(a,y0),at(b,y0),at(b,y1),at(a,y1),banda&&y1<=y+banda?tono:col,1,mat);
  };
  for(let i=0;i<cut.length-1;i++){const door=i%2?huecos[(i-1)/2]:null;strip(cut[i],cut[i+1],door?y+door[2]:y,y+h)}
  const face=atan(p[2]-q[2],q[0]-p[0]);
  for(const [a,b,H] of huecos){
    // Cerco metálico del paso.
    for(const d of [a,b])m.solid(at(d,y),.1,H,.24,face,0x3b4248,'acero');m.solid(at((a+b)/2,y+H-.1),b-a,.1,.24,face,0x3b4248,'acero');
  }
}
function puerta(m,p,a,label,col=0x274b86,w=1){
  // Hoja cerrada con marco, manilla y rótulo.
  m.panel(site(p,0,1.08,.03,a),w+.16,2.2,.08,a,0x32383d,0,'acero');m.panel(site(p,0,1.06,.07,a),w,2.1,.05,a,col,0,'liso');
  m.panel(site(p,w*.38,1.04,.13,a),.13,.03,.05,a,0xd0d4d6,0,'acero');m.panel(site(p,0,.14,.1,a),w*.94,.24,.01,a,0xb6babc,0,'acero');
  if(label)m.sign(site(p,0,2.42,.05,a),1.5,.3,a,label,'#ffffff','#1b2c49');
}
function luminaria(m,p,w,d,a=0,color=0xf4f7ff,k=1){
  m.panel(p,w+.06,.05,d+.06,a,0xd9dcdc,.012,'blanco');m.panel(p,w,.02,d,a,0xffffff,-.02,'luminaria');m.luces.push({p:[p[0],p[1]-.25,p[2]],color,k});
}
function mueble(m,p,w,d,a=0){m.muebles.push({x:p[0],z:p[2],w:w/2+.28,d:d/2+.28,c:cos(a),s:sin(a),y:p[1]>4?1:0})}
function silla(m,p,a,col,brazos=false){
  // Silla tapizada con patas metálicas.
  m.panel(site(p,0,.45,0,a),.5,.09,.48,a,col,0,'tela');m.panel(site(p,0,.75,-.25,a),.5,.5,.07,a,col,0,'tela',.92);
  for(const x of [-.21,.21])for(const z of [-.2,.2])m.rod(site(p,x,0,z,a),site(p,x,.43,z,a),.026,0xb9bec2);
  if(brazos)for(const x of [-.27,.27])m.panel(site(p,x,.66,.02,a),.06,.04,.38,a,0x23272c);
}
const camisetas=new Map();
function camiseta(m,num,col,ink){
  const key=num+col;if(m.ropa.has(key))return m.ropa.get(key);
  const cv=document.createElement('canvas');cv.width=192;cv.height=256;const g=cv.getContext('2d');
  g.fillStyle=col;g.beginPath();g.moveTo(52,8);g.quadraticCurveTo(96,58,140,8);g.lineTo(166,16);g.quadraticCurveTo(152,70,178,96);g.lineTo(176,250);g.lineTo(16,250);g.lineTo(14,96);g.quadraticCurveTo(40,70,26,16);g.closePath();g.fill();
  const s=g.createLinearGradient(0,0,192,0);for(const [k,c] of [[0,'#0005'],[.25,'#0000'],[.45,'#0002'],[.6,'#fff1'],[1,'#0004']])s.addColorStop(k,c);g.fillStyle=s;g.globalCompositeOperation='source-atop';g.fillRect(0,0,192,256);
  g.strokeStyle=ink;g.lineWidth=5;g.beginPath();g.moveTo(52,8);g.quadraticCurveTo(96,58,140,8);g.stroke();
  g.fillStyle=ink;g.textAlign='center';letra(g,22);g.fillText('BASKONIA',96,92,130);letra(g,96);g.fillText(num,96,188);
  const mat=m.texture(cv,0,{alphaTest:.5,roughness:.85});m.ropa.set(key,mat);return mat;
}
/* Vestuarios: taquillas abiertas en U alrededor de la moqueta. */
function vestuario(m,s,home){
  const P=(x,y,z)=>enSala(s,x,y,z),A=-s.a,{r0,r1,w,h}=s,W=w/2,wood=home?0xb98a58:0x9a9d9c,mat=home?'madera':'liso',wall=home?0xe9e7e1:0xe3e4e2;
  m.target(m.salas,'bloque');
  m.quad(P(-W,0,r1),P(W,0,r1),P(W,0,r0),P(-W,0,r0),home?0x1c2f55:0x565c62,1,'moqueta');
  m.quad(P(-W,h,r1),P(W,h,r1),P(W,h,r0),P(-W,h,r0),0xf1f0ec,1,'techo');
  const wide=[W+s.puerta-.6,W+s.puerta+.6,2.2],opt={banda:1.15,tono:home?0x203f7a:0x6e757a};
  muro(m,P(-W,0,r1),P(W,0,r1),h,wall,{...opt,huecos:[wide]});muro(m,P(-W,0,r0),P(W,0,r0),h,wall,opt);muro(m,P(-W,0,r0),P(-W,0,r1),h,wall,opt);muro(m,P(W,0,r0),P(W,0,r1),h,wall,opt);
  const nums=[1,3,4,5,7,8,9,10,11,12,13,15,20,21,23,30,33,42,50,55],each=home?1.02:.92,list=[];
  const back=Math.floor((w-1.5)/each),side=home?6:5;
  for(let i=0;i<back;i++)list.push([(i-(back-1)/2)*each,r0+.04,0]);
  for(let i=0;i<side;i++){list.push([-W+.04,r0+1.35+i*each,Math.PI/2]);list.push([W-.04,r0+1.35+i*each,-Math.PI/2])}
  list.forEach(([x,z,turn],i)=>{
    // En cada taquilla, +z local mira al centro de la sala.
    const p=P(x,0,z),a=A+turn,D=.62,H=2.22,w=each-.04,num=nums[i%nums.length];
    for(const k of [-1,1])m.solid(site(p,k*(w/2),0,D/2,a),.045,H,D,a,wood,mat);
    m.quad(site(p,-w/2,.5,.03,a),site(p,w/2,.5,.03,a),site(p,w/2,1.78,.03,a),site(p,-w/2,1.78,.03,a),home?0x1a2a4a:0x83898c,1,'liso');
    m.solid(site(p,0,1.78,D/2,a),w,.44,D,a,wood,mat,.93);m.panel(site(p,0,2,D+.012,a),w-.05,.38,.02,a,home?0xd8ae7a:0xb5b9b9,0,mat);
    m.solid(site(p,0,0,D/2+.04,a),w,.42,D+.08,a,wood,mat,.82);m.panel(site(p,0,.47,D/2+.06,a),w-.03,.1,D+.1,a,home?0x8f1f34:0x2c3138,0,'tela');
    m.panel(site(p,0,1.765,D-.05,a),w-.12,.02,.03,a,0xffffff,0,'luminaria');
    m.rod(site(p,-w/2,1.66,.3,a),site(p,w/2,1.66,.3,a),.022,0xc9cdd0);
    if(home||i%3===0){
      const mt=home?camiseta(m,num,i%2?'#f3f1ea':'#14336b',i%2?'#17306a':'#ffffff'):camiseta(m,num,'#2f6b4f','#ffffff');
      colgar(m,mt,site(p,-.12,1.27,.3,a),.56,.74,a+.12*((i%3)-1));m.rod(site(p,-.12,1.66,.3,a),site(p,-.12,1.62,.3,a),.014,0x3a3f44);
      m.panel(site(p,.3,1.32,.26,a),.2,.62,.09,a,[0x24447c,0xe9e6de,0x7f1d2f][i%3],0,'tela');
    }
    for(const k of [-1,1])m.panel(site(p,.18+k*.07,.055,D+.24,a),.1,.1,.29,a+k*.05,[0xf0f0ee,0x23262b,0xb52a3c][i%3],0,'liso');
    if(i%4===1){m.panel(site(p,-.2,.62,D*.55,a),.4,.2,.27,a+.2,0xf5f4ef,0,'tela')}
    if(i%5===2){m.solid(site(p,-.15,.52,D*.5,a),.42,.26,.28,a-.15,home?0x16356b:0x202428,'tela')}
    if(home)m.sign(site(p,0,2,D+.026,a),.34,.24,a,String(num),'#f8f6ee','#17315f');
  });
  mueble(m,P(0,0,r0+.35),w,.9,A);mueble(m,P(-W+.35,0,r0+3.6),.9,7.2,A);mueble(m,P(W-.35,0,r0+3.6),.9,7.2,A);
  const c=(r0+r1)/2;
  if(home){
    const rug=document.createElement('canvas');rug.width=rug.height=512;const g=rug.getContext('2d');g.fillStyle='#8f1f34';g.beginPath();g.arc(256,256,254,0,TAU);g.fill();g.fillStyle='#e9e4d6';g.beginPath();g.arc(256,256,232,0,TAU);g.fill();escudo(g,256,238,128);
    colgar(m,m.texture(rug,0,{alphaTest:.5,roughness:.95}),P(0,.012,c),3.3,3.3,A,true);
  }
  // Pared de la puerta: pizarra, pantalla, nevera y camilla.
  const f=A+Math.PI,q=P(home?-1.1:1,0,r1-.05);
  lona(m,site(q,0,1.62,.03,f),2.5,1.35,f,(g,w,h)=>{
    g.fillStyle='#fdfdfb';g.fillRect(0,0,w,h);g.strokeStyle='#23457c';g.lineWidth=5;g.strokeRect(w*.06,h*.08,w*.88,h*.84);g.beginPath();g.moveTo(w/2,h*.08);g.lineTo(w/2,h*.92);g.stroke();g.beginPath();g.arc(w/2,h/2,h*.13,0,TAU);g.stroke();
    for(const k of [0,1]){const x=k?w*.94:w*.06,s=k?-1:1;g.strokeRect(Math.min(x,x+s*w*.18),h*.34,w*.18,h*.32);g.beginPath();g.arc(x+s*w*.05,h/2,h*.36,k?Math.PI/2:-Math.PI/2,k?Math.PI*1.5:Math.PI/2);g.stroke()}
    g.lineWidth=6;g.strokeStyle='#c22a3f';for(const [x,y,X,Y] of [[.62,.5,.8,.3],[.7,.78,.86,.52],[.58,.25,.72,.22]]){g.beginPath();g.moveTo(w*x,h*y);g.quadraticCurveTo(w*(x+X)/2,h*(y-.08),w*X,h*Y);g.stroke();g.beginPath();g.arc(w*x,h*y,13,0,TAU);g.stroke()}
    g.fillStyle='#1b1b1b';letra(g,30);['1','2','3','4','5'].forEach((n,i)=>g.fillText(n,w*[.63,.71,.59,.8,.88][i],h*[.56,.84,.31,.68,.45][i]));
  },{px:768});
  m.panel(site(q,0,1.62,.01,f),2.62,1.47,.03,f,0xaab0b3,0,'acero');m.panel(site(q,0,.92,.06,f),2.4,.03,.1,f,0xaab0b3,0,'acero');
  const n=P(home?-3.9:4,0,r1-.36);m.solid(n,.72,1.86,.66,f,0x1b1f24);m.quad(site(n,-.31,.12,.34,f),site(n,.31,.12,.34,f),site(n,.31,1.74,.34,f),site(n,-.31,1.74,.34,f),0xbfe0ee,1,'vidrio');
  m.panel(site(n,0,1.72,.28,f),.56,.02,.03,f,0xffffff,0,'luminaria');
  for(let y=0;y<4;y++){m.panel(site(n,0,.22+y*.4,.2,f),.6,.02,.24,f,0xc8ccce,0,'acero');for(let x=0;x<6;x++)m.rod(site(n,-.25+x*.1,.23+y*.4,.24,f),site(n,-.25+x*.1,.47+y*.4,.24,f),.062,[0x3f8fc9,0xd9e7ee,0xdb6a2a,0x3f8fc9][y],'plastico')}
  mueble(m,n,.75,.7,f);
  const b=P(home?1.55:-1.2,0,r1-.75);if(home){
    m.panel(site(b,0,.74,0,f),1.9,.12,.68,f,0x2b4d86,0,'tela');for(const x of [-.8,.8])for(const z of [-.26,.26])m.rod(site(b,x,0,z,f),site(b,x*.92,.7,z,f),.045,0xb9bec2);m.panel(site(b,-.78,.84,0,f),.3,.1,.4,f,0xf4f3ee,0,'tela');mueble(m,b,1.95,.7,f);
  }
  for(const x of [-W*.52,0,W*.52])for(const z of [r0+2.3,r1-2.4])luminaria(m,P(x,h-.01,z),1.15,.58,A,home?0xfff0dc:0xf3f6ff);
  for(const z of [r0+1,r1-1])for(const x of [-W*.26,W*.26])m.panel(P(x,h-.01,z),.5,.03,.5,A,0xc3c8c9,0,'acero');
  m.sign(P(0,2.66,r0+.03),home?4.4:3.4,.44,A,home?'BASKONIA':t('VESTUARIO VISITANTE','KANPOKOEN ALDAGELA'),home?'#ffffff':'#39434a',home?'#8f1f34':'#e3e4e2');
  m.flush();
}
/* Sala de prensa: 62 plazas y mesa presidencial, como indica la ficha del recinto. */
function prensa(m,s){
  const P=(x,y,z)=>enSala(s,x,y,z),A=-s.a,{r0,r1,w,h}=s,W=w/2,wall=0xdcdedd,opt={banda:.95,tono:0x26344d};
  m.target(m.salas,'bloque');
  m.quad(P(-W,0,r1),P(W,0,r1),P(W,0,r0),P(-W,0,r0),0x3f464d,1,'moqueta');m.quad(P(-W,h,r1),P(W,h,r1),P(W,h,r0),P(-W,h,r0),0xeeeeea,1,'techo');
  muro(m,P(-W,0,r1),P(W,0,r1),h,wall,{...opt,huecos:[[W+s.puerta-.6,W+s.puerta+.6,2.2]]});muro(m,P(-W,0,r0),P(W,0,r0),h,0x1d2b45,{mat:'liso'});muro(m,P(-W,0,r0),P(-W,0,r1),h,wall,opt);muro(m,P(W,0,r0),P(W,0,r1),h,wall,opt);
  // Tarima, mesa y panel de fondo.
  m.solid(P(0,0,r0+1.35),6.6,.22,2.5,A,0x7b5a3c,'madera');
  lona(m,P(0,1.62,r0+.05),6.2,2.5,A,(g,w,h)=>{
    g.fillStyle='#14305f';g.fillRect(0,0,w,h);for(let j=0;j<5;j++)for(let i=0;i<7;i++){const x=(i+.5+(j%2)*.5)*w/7,y=(j+.5)*h/5;if((i+j)%2)escudo(g,x,y-6,h*.052);else{g.fillStyle=(i%3)?'#ffffff':'#f0c9cf';g.textAlign='center';g.textBaseline='middle';letra(g,h*.05);g.fillText((i+j)%4?'VITORIA-GASTEIZ':'BUESA ARENA',x,y,w/7.6)}}
  },{px:1536});
  const d=P(0,.22,r0+1.75);m.panel(d,3.6,.05,.72,A,0xe7e3da,.75,'madera');m.panel(site(d,0,.4,.3,A),3.56,.68,.03,A,0x16305f,0,'tela');for(const x of [-1.7,1.7])m.panel(site(d,x,.37,0,A),.05,.72,.6,A,0x16305f);
  m.sign(site(d,0,.42,.325,A),2.4,.42,A,'BASKONIA','#ffffff','#16305f');
  for(const x of [-1.15,0,1.15]){silla(m,P(x,.22,r0+1.05),A,0x23272c,true);m.rod(site(d,x+.05,.78,.05,A),site(d,x,1.02,-.06,A),.016,0x23262a);m.panel(site(d,x,1.03,-.07,A),.05,.05,.09,A,0x16181b);
    m.rod(site(d,x+.32,.78,.1,A),site(d,x+.32,.98,.1,A),.06,0xbfe2f2,'vidrio');m.sign(site(d,x,.86,.3,A),.42,.13,A,['PRENSA','BASKONIA','ACB'][Math.round(x/1.15)+1],'#1b2c49','#f5f3ec')}
  mueble(m,P(0,0,r0+1.35),6.7,2.7,A);
  // Butacas en dos bloques con pasillo central.
  for(let j=0;j<7;j++)for(let i=0;i<10;i++){if(j===6&&i>1&&i<8||j===6&&i>8)continue;const x=(i-4.5)*.84+(i<5?-.52:.52),p=P(x,0,r0+3.75+j*.77),a=A+Math.PI;silla(m,p,a,0x27487f);m.panel(site(p,.25,.69,.2,a),.24,.02,.3,a,0x3a4047)}
  for(const x of [-1,1])mueble(m,P(x*2.62,0,r0+6),3.5,4.9,A);
  for(const x of [-.35,.4]){
    // Cámaras de televisión sobre trípode.
    const p=P(x*1.15,0,r1-.9),top=1.52;for(let k=0;k<3;k++)m.rod(site(p,.36*sin(k*TAU/3),0,.36*cos(k*TAU/3),A),site(p,0,top-.12,0,A),.032,0x1d2024);
    m.panel(site(p,0,top,0,A),.17,.21,.42,A,0x1a1c20);m.rod(site(p,0,top,-.2,A),site(p,0,top,-.4,A),.11,0x0d0e10);m.panel(site(p,.12,top+.13,.1,A),.02,.12,.17,A,0x2a2d32);
  }
  for(const x of [-W+.08,W-.08])lona(m,P(x,1.95,r0+2.6),1.9,1.07,A+(x<0?1:-1)*Math.PI/2,(g,w,h)=>{const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,'#0f2a5c');k.addColorStop(1,'#8f1f34');g.fillStyle=k;g.fillRect(0,0,w,h);escudo(g,w/2,h*.45,h*.22)},{fuerza:1.1});
  for(const x of [-W*.6,0,W*.6])for(const z of [r0+3.4,r0+6.9])luminaria(m,P(x,h-.01,z),1.15,.58,A,0xfff6e8);
  for(const x of [-2,-.7,.7,2]){m.rod(P(x,h,r0+3),P(x,h-.18,r0+3),.03,0x23262a);m.panel(P(x,h-.24,r0+2.95),.13,.13,.2,A,0x1a1c20);}
  m.luces.push({p:P(0,h-.3,r0+3),color:0xfff3e0,k:1.2});m.flush();
}
/* Pasillo de servicio en arco, con las puertas y el palmarés. */
const PALMARES=[[1995,'COPA DEL REY','ERREGEAREN KOPA'],[1996,'RECOPA DE EUROPA','EUROPAKO ERREKOPA'],[1999,'COPA DEL REY','ERREGEAREN KOPA'],[2002,'LIGA Y COPA','LIGA ETA KOPA'],[2004,'COPA DEL REY','ERREGEAREN KOPA'],[2005,'SUPERCOPA','SUPERKOPA'],[2006,'COPA Y SUPERCOPA','KOPA ETA SUPERKOPA'],[2007,'SUPERCOPA','SUPERKOPA'],[2008,'LIGA Y SUPERCOPA','LIGA ETA SUPERKOPA'],[2009,'COPA DEL REY','ERREGEAREN KOPA'],[2010,'LIGA','LIGA'],[2020,'LIGA','LIGA'],[2026,'COPA DEL REY','ERREGEAREN KOPA']];
function pasillo(m){
  const {r0,r1,a0,a1,h}=PASILLO,step=1.55*GRADO,wall=0xe4e2db,blue=0x1f4079,year=m.e.year;
  const gaps=[],tun=enTunel(0,0,TUNEL.l),at=atan(-tun[0],tun[2]);
  gaps.push([at-2.75/r0,at+2.75/r0,TUNEL.h,0]);
  for(const s of Object.values(SALAS)){const q=enSala(s,s.puerta,0,s.r1),a=atan(-q[0],q[2]);gaps.push([a-.62/r0,a+.62/r0,2.2,0])}
  gaps.push([-4*GRADO,5.4*GRADO,2.75,1]);
  m.target(m.salas,'bloque');
  for(const [side,r] of [[0,r0],[1,r1]]){
    // Tramos de pared en arco, recortados en cada paso.
    const list=gaps.filter(g=>g[3]===side).sort((a,b)=>a[0]-b[0]);let from=a0;
    const run=(a,b,y0)=>{
      if(b-a<1e-5)return;const n=Math.max(1,Math.ceil((b-a)/step));
      if(y0===0){m.ring(r,0,r,.12,0x3b4248,n,1,'liso',false,a,b);m.ring(r,.12,r,1.1,blue,n,1,'bloque',false,a,b);m.ring(r,1.1,r,1.2,0xa61f38,n,1,'liso',false,a,b);m.ring(r,1.2,r,h,wall,n,1,'bloque',false,a,b)}
      else m.ring(r,y0,r,h,wall,n,1,'bloque',false,a,b);
    };
    for(const [a,b,H] of list){run(from,a,0);run(a,b,H);from=b;for(const q of [a,b])m.solid(polar(r,q),.24,H,.1,-q+Math.PI/2,0x3b4248,'acero')}
    run(from,a1,0);
  }
  // Uniones de los vestuarios y la sala de prensa, que son rectos, con la pared curva.
  for(const s of Object.values(SALAS))for(const k of [-.6,.6]){const x=s.puerta+k,p=enSala(s,x,0,s.r1),q=enSala(s,x,0,Math.sqrt(r0*r0-x*x)+.02);muro(m,p,q,h,wall)}
  for(const s of Object.values(SALAS)){const c=enSala(s,s.puerta,0,(s.r1+r0)/2);m.panel(c,1.3,.02,Math.abs(r0-s.r1)+.7,-s.a,0x565c62,0,'liso');m.panel(site(c,0,2.22),1.3,.04,Math.abs(r0-s.r1)+.02,-s.a,wall)}
  const n=Math.ceil((a1-a0)/step);
  m.ring(r1,.004,r0,.004,0xa9a9a3,n,1,'epoxi',false,a0,a1);m.ring(r1-.3,.01,r1-.38,.01,0xa61f38,n,1,'liso',false,a0,a1);m.ring(r1-.42,.01,r1-.5,.01,blue,n,1,'liso',false,a0,a1);
  m.ring(r1,h,r0,h,0x8f918d,n,1,'hormigon',false,a0,a1);
  for(const a of [a0,a1]){muro(m,polar(r0,a),polar(r1,a),h,wall,{banda:1.1,tono:blue});puerta(m,polar((r0+r1)/2,a),a===a0?-a+Math.PI/2:-a-Math.PI/2,t('SALIDA','IRTEERA'),0x8f1f34,1.6)}
  // Bandejas, conductos y luminarias del techo.
  for(let i=0;i<n;i++){
    const a=mix(a0,a1,i/n),b=mix(a0,a1,(i+1)/n);
    m.rod(polar(r0+.55,a,h-.22),polar(r0+.55,b,h-.22),.24,0xb7bcbd,'acero');m.rod(polar(r0+.9,a,h-.13),polar(r0+.9,b,h-.13),.08,0xa61f38);m.rod(polar(r1-.55,a,h-.12),polar(r1-.55,b,h-.12),.07,0xc7cbcc);
    m.quad(polar(r1-.95,a,h-.16),polar(r1-.95,b,h-.16),polar(r1-.7,b,h-.16),polar(r1-.7,a,h-.16),0x70777a,1,'acero');
  }
  for(let a=a0+3*GRADO;a<a1;a+=5.2*GRADO)luminaria(m,polar((r0+r1)/2+.1,a,h-.3),1.5,.16,-a,0xf2f6ff);
  // Puertas cerradas y rótulos.
  const word=(r,a,y,w,hh,txt,out,fg='#ffffff',bg='#1b2c49')=>m.sign(polar(r+(out?-.03:.03),a,y),w,hh,out?-a+Math.PI:-a,txt,fg,bg);
  for(const [s,txt] of [[SALAS.local,t('VESTUARIO LOCAL','ETXEKOEN ALDAGELA')],[SALAS.visitante,t('VISITANTE','KANPOKOAK')],[SALAS.prensa,t('SALA DE PRENSA','PRENTSA-ARETOA')]]){const q=enSala(s,s.puerta,0,s.r1),a=atan(-q[0],q[2]);word(r0,a,2.45,1.9,.34,txt,false)}
  word(r0,at,2.86,3,.34,t('PISTA','KANTXA')+'  ↓',false,'#ffffff','#a61f38');word(r1,.7*GRADO,2.94,2.6,.28,t('VESTÍBULO','ATARIA')+'  ↑',true);
  for(const [a,txt] of [[-10,t('ALMACÉN','BILTEGIA')],[22,t('ÁRBITROS','EPAILEAK')],[58,t('ENFERMERÍA','ERIZAINDEGIA')],[74,t('CONTROL MÉDICO','MEDIKU-KONTROLA')]])puerta(m,polar(r0-.02,a*GRADO),-a*GRADO,txt);
  for(const [a,txt] of [[20,t('INSTALACIONES','INSTALAZIOAK')],[62,t('UTILLERÍA','TRESNERIA')]])puerta(m,polar(r1+.02,a*GRADO),-a*GRADO+Math.PI,txt,0x5d666c);
  // Palmarés enmarcado en la pared exterior: títulos ganados hasta el año que se visita.
  const wins=PALMARES.filter(v=>v[0]<=year);
  wins.forEach(([y,es,eu],i)=>{
    const a=(24.6+i*3.05)*GRADO,p=polar(r1-.05,a,1.82),f=-a+Math.PI;m.panel(p,1.36,.98,.05,f,0x1d2024,0,'liso');
    lona(m,site(p,0,0,.035,f),1.24,.86,f,(g,w,h)=>{
      const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,i%2?'#a61f38':'#17336b');k.addColorStop(1,i%2?'#5c1022':'#0b1a3a');g.fillStyle=k;g.fillRect(0,0,w,h);
      g.fillStyle='#e7c367';g.beginPath();g.moveTo(w*.12,h*.2);g.lineTo(w*.3,h*.2);g.quadraticCurveTo(w*.3,h*.52,w*.23,h*.56);g.lineTo(w*.23,h*.7);g.lineTo(w*.28,h*.8);g.lineTo(w*.14,h*.8);g.lineTo(w*.19,h*.7);g.lineTo(w*.19,h*.56);g.quadraticCurveTo(w*.12,h*.52,w*.12,h*.2);g.fill();
      g.strokeStyle='#e7c367';g.lineWidth=w*.014;for(const s of [-1,1]){g.beginPath();g.arc(w*.21+s*w*.1,h*.32,h*.09,0,TAU);g.stroke()}
      g.fillStyle='#fff';g.textAlign='left';letra(g,h*.36);g.fillText(y,w*.38,h*.55);letra(g,h*.115);g.fillText(t(es,eu),w*.385,h*.74,w*.58);
    },{px:512});
    m.panel(site(p,0,.66,.1,f),.5,.04,.06,f,0xffffff,0,'luminaria');
  });
  // Detalles: extintores, bancos, carros de balones.
  for(const a of [15.5,52.5,71]){const p=polar(r0+.14,a*GRADO);m.rod(site(p,0,.85),site(p,0,1.35),.15,0xc0202a,'liso');m.rod(site(p,0,1.35),site(p,0,1.43),.05,0x16181a);m.sign(polar(r0+.03,a*GRADO,1.75),.24,.24,-a*GRADO,'▲','#ffffff','#c0202a')}
  for(const a of [35.4,57]){const A=-a*GRADO,p=polar(r1-.55,(a+(a>50?4:-14))*GRADO),q=-(a+(a>50?4:-14))*GRADO;for(const x of [-.55,.55])for(const z of [-.24,.24])m.rod(site(p,x,.08,z,q),site(p,x,1.05,z,q),.03,0xb9bec2);
    for(const y of [.2,.52,.84]){for(const z of [-.24,.24])m.rod(site(p,-.55,y,z,q),site(p,.55,y,z,q),.022,0xb9bec2);m.balones.push(...[-.4,-.14,.12,.38].map(x=>site(p,x,y+.13,0,q)))}mueble(m,p,1.2,.6,q)}
  m.flush();
}
/* Vestíbulo tras la puerta 1: tornos, mostrador y mural. */
function vestibulo(m){
  const {r0,r1,a,h}=VESTIBULO,n=14;m.target(m.salas,'bloque');
  m.ring(r1+.1,.03,r0-.4,.03,0x8d8b86,n,1,'baldosa',false,-a,a);m.ring(r1+.1,h,r0-.4,h,0xefeee9,n,1,'techo',false,-a,a);
  const gate=[-4*GRADO,5.4*GRADO];
  for(const [u,v] of [[-a,gate[0]],[gate[1],a]])m.ring(r0,0,r0,h,0xece9e2,5,1,'liso',false,u,v);m.ring(r0,2.75,r0,h,0xece9e2,6,1,'liso',false,...gate);
  for(const q of gate)muro(m,polar(PASILLO.r1,q),polar(r0,q),h,0x1f4079,{mat:'liso'});m.ring(r0,2.75,PASILLO.r1,2.75,0x1f4079,6,1,'liso',false,...gate);
  for(const s of [-1,1])muro(m,polar(r0,s*a),polar(r1,s*a),h,0xd9d5cb,{mat:'madera'});
  // Fachada de vidrio con carpintería. Las puertas de la entrada están abiertas.
  const door=[2.1*GRADO,7.1*GRADO];
  for(const [u,v] of [[-a,door[0]],[door[1],a]]){m.ring(r1,.1,r1,h,0xb6d2dc,6,1,'vidrio',false,u,v);m.ring(r1,0,r1,.1,0x3b4248,6,1,'acero',false,u,v);m.ring(r1,2.6,r1,2.66,0x3b4248,6,1,'acero',false,u,v)}
  m.ring(r1,2.75,r1,h,0xb6d2dc,4,1,'vidrio',false,...door);
  for(let k=0;k<=10;k++){const q=mix(-a,a,k/10);if(q>door[0]&&q<door[1])continue;m.rod(polar(r1,q),polar(r1,q,h),.08,0x3b4248)}
  for(const q of door)m.rod(polar(r1,q),polar(r1,q,2.75),.12,0x3b4248);
  // Tornos de acceso.
  for(let i=0;i<7;i++){
    const q=(i-3)*1.7*GRADO+.7*GRADO,A=-q,p=polar(52.1,q);m.solid(site(p,-.42,0,0,A),.2,.98,1.25,A,0xc9cdce,'acero');m.panel(site(p,-.42,1,0,A),.22,.05,1.28,A,0x22262a);
    m.panel(site(p,-.42,1.12,.42,A),.13,.2,.1,A,0x15181c);m.panel(site(p,-.42,1.14,.475,A),.09,.12,.01,A,0x59e08a,0,'luminaria');
    if(i<6)for(let k=0;k<3;k++){const g=k*TAU/3+.5;m.rod(site(p,-.31,.82,0,A),site(p,.1,.82+.34*sin(g),.34*cos(g),A),.035,0xd8dbdc)}
    if(i===0||i===6||i===3)mueble(m,site(p,-.42,0,0,A),.25,1.3,A);
  }
  // Mostrador de información.
  const c=-7.6*GRADO,p=polar(50.4,c),A=-c;m.solid(p,3.4,1.08,.7,A,0x1f4079,'liso');m.panel(p,3.6,.06,.85,A,0xe9e4d8,1.1,'madera');m.sign(site(p,0,.56,.36,A),2.2,.42,A,t('INFORMACIÓN','INFORMAZIOA'),'#ffffff','#1f4079');mueble(m,p,3.5,.9,A);
  for(const x of [-.9,.9]){m.panel(site(p,x,1.36,-.1,A),.52,.34,.03,A,0x15181c);m.panel(site(p,x,1.16,-.1,A),.1,.1,.1,A,0x15181c)}
  // Mural y ascensor a la sala VIP.
  for(const [u,v,k] of [[-10.6,-4.3,0],[5.7,10.6,1]]){
    const q=(u+v)/2*GRADO,w=(v-u)*GRADO*r0-.1;
    if(!k)lona(m,polar(r0+.06,q,1.85),w,2.9,-q,(g,W,H)=>{const f=g.createLinearGradient(0,0,W,H);f.addColorStop(0,'#17336b');f.addColorStop(1,'#a61f38');g.fillStyle=f;g.fillRect(0,0,W,H);g.globalAlpha=.16;g.strokeStyle='#fff';g.lineWidth=H*.05;for(let i=-3;i<9;i++){g.beginPath();g.moveTo(i*W*.16,H);g.lineTo(i*W*.16+H*.8,0);g.stroke()}g.globalAlpha=1;escudo(g,W*.2,H*.45,H*.25);g.fillStyle='#fff';g.textAlign='left';letra(g,H*.19);g.fillText('BUESA ARENA',W*.4,H*.47,W*.56);letra(g,H*.09);g.fillText('VITORIA-GASTEIZ',W*.4,H*.63,W*.56)},{px:1280});
    else{
      const z=polar(r0+.05,q);m.panel(site(z,0,1.25,0,-q),1.9,2.6,.08,-q,0x3b4248,0,'acero');for(const s of [-1,1])m.panel(site(z,s*.41,1.12,.05,-q),.8,2.2,.05,-q,0xc6cacc,0,'acero');m.panel(site(z,1.15,1.15,.05,-q),.12,.24,.03,-q,0x22262a);m.panel(site(z,1.15,1.2,.07,-q),.05,.05,.01,-q,0xffc46b,0,'luminaria');
      m.sign(site(z,0,2.86,.08,-q),2,.38,-q,t('SALA VIP','VIP ARETOA')+'  ↑','#ffe2a6','#1b2c49');m.portales.push({p:site(z,0,0,.75,-q),r:.75,a:'vip'});
    }
  }
  for(const q of [-7.2,-2.4,2.4,7.2])for(const r of [49.6,53.8])luminaria(m,polar(r,q*GRADO,h-.01),1.7,.3,-q*GRADO,0xfff4e4);
  /* Pórtico de entrada y paso acristalado hasta el edificio. */
  const {x,w,z0,z1}=PORTICO,W=w/2;
  m.quad([x-W,.035,z1+.5],[x+W,.035,z1+.5],[x+W,.035,z0],[x-W,.035,z0],0x8d8b86,1,'baldosa');m.quad([x-W,3.3,65.5],[x+W,3.3,65.5],[x+W,3.3,z0+.4],[x-W,3.3,z0+.4],0xeceae4,1,'techo');
  for(const s of [-1,1]){m.quad([x+s*W,.03,z0+.6],[x+s*W,.03,65.5],[x+s*W,3.3,65.5],[x+s*W,3.3,z0+.6],0xb6d2dc,1,'vidrio');for(let z=57;z<=65.5;z+=1.7)m.rod([x+s*W,0,z],[x+s*W,3.3,z],.07,0x3b4248)}
  for(const z of [58.5,62,68,71])luminaria(m,[x,3.28,z],2.2,.22,0,0xfff4e4);
  m.panel([x,.04,70.6],3.4,.02,2.2,0,0x24282d,0,'moqueta');
  m.flush();
}
/* Túnel de jugadores. Se construye con el pabellón porque su boca se ve desde la pista. */
function tunel(m){
  const {w,h,l,a}=TUNEL,W=w/2,P=enTunel,blue=0x17336b,red=0xa61f38;m.target(m.inner,'liso');
  m.quad(P(-W,.006,l+.5),P(W,.006,l+.5),P(W,.006,-1.6),P(-W,.006,-1.6),0x2a2f37,1,'epoxi');
  m.quad(P(-W,h,l),P(W,h,l),P(W,h,0),P(-W,h,0),0x1f242c,1,'liso');
  for(const s of [-1,1]){
    m.quad(P(s*W,0,0),P(s*W,0,l),P(s*W,h,l),P(s*W,h,0),0xd6d5d0,1,'bloque');
    m.quad(P(s*W,0,0),P(s*2.72,0,.02),P(s*2.72,h+.12,.02),P(s*W,h+.12,0),0x16181d);
    m.panel(P(s*(W-.03),h-.06,l/2),.05,.05,l,a,0xffffff,0,'luminaria');m.panel(P(s*(W-.05),.05,l/2),.04,.04,l,a,s>0?0x5f8dff:0xff5470,0,'luminaria');
    for(let k=0;k<5;k++){
      const z=2.8+k*(l-4.5)/5+.9,f=a-s*Math.PI/2;
      lona(m,P(s*(W-.02),1.32,z),3.5,2.1,f,(g,wd,H)=>{g.fillStyle=(k+(s>0))%2?'#17336b':'#a61f38';g.fillRect(0,0,wd,H);g.fillStyle=(k+(s>0))%2?'#a61f38':'#17336b';g.beginPath();g.moveTo(0,H);g.lineTo(wd*.32,0);g.lineTo(wd*.46,0);g.lineTo(wd*.14,H);g.fill();
        if(k%2)escudo(g,wd*.68,H*.46,H*.25);else{g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';letra(g,H*.21);g.fillText(k===2?'GASTEIZ':'BASKONIA',wd*.66,H*.5,wd*.6)}},{px:640});
    }
  }
  m.quad(P(-2.72,h,.02),P(2.72,h,.02),P(2.72,h+.42,.02),P(-2.72,h+.42,.02),0x16181d);
  m.sign(P(0,h+.2,-.03),4.2,.34,a+Math.PI,'BASKONIA','#fffcf4','#a61f38',.95);
  for(let z=2.5;z<l;z+=4)m.luces.push({p:P(0,h-.3,z),color:0xe9efff,k:.7});
  for(let k=0;k<6;k++)m.quad(P(-.05,.012,1+k*l/6),P(.05,.012,1+k*l/6),P(.05,.012,3+k*l/6),P(-.05,.012,3+k*l/6),0xe9e6da);
  m.flush();
}
/* Sala VIP sobre la pista, con bar. La ficha del recinto le da 451 m². */
function salaVip(m){
  const {y,techo,a0,a1,k0,k1}=VIP,n=36,glass=3.1,arc=(k,y,q,Y,c,mat,u=a0,v=a1)=>{const N=Math.max(1,Math.round(n*(v-u)/(a1-a0)));for(let i=0;i<N;i++){const a=mix(u,v,i/N),b=mix(u,v,(i+1)/N);m.quad(vip(k,a,y),vip(k,b,y),vip(q,b,Y),vip(q,a,Y),c,1,mat)}};
  const faceAt=a=>{const p=vip(0,a-.01),q=vip(0,a+.01);return atan(q[2]-p[2],p[0]-q[0])};
  m.target(m.inner,'madera');
  arc(k1,y+.02,k0,y+.02,0xb08d66,'madera');arc(k1,techo,glass,techo,0xe9e5dc,'techo');arc(k0,y-.5,k0,y+.06,0x2a3038,'liso');
  arc(k1,y,k1,techo,0x2b3a55,'liso');
  for(const a of [a0,a1])m.quad(vip(k0,a,y),vip(k1,a,y),vip(k1,a,techo),vip(k0,a,techo),0xb08d66,1,'madera');
  // Balcón de vidrio y dos filas de butacas.
  arc(k0,y+.06,k0,y+1.02,0xcfe6ee,'cristal');
  for(let i=0;i<n;i++)m.rod(vip(k0,mix(a0,a1,i/n),y+1.04),vip(k0,mix(a0,a1,(i+1)/n),y+1.04),.05,0xc9ced0);
  for(const [k,cnt] of [[.0,38],[1.25,40]])for(let i=0;i<cnt;i++){
    if(i%10===9)continue;const a=mix(a0+.02,a1-.02,(i+.5)/cnt),p=vip(k,a,y),f=faceAt(a);
    m.panel(site(p,0,.42,.02,f+Math.PI),.6,.16,.58,f+Math.PI,0x5a1524,0,'tela');m.panel(site(p,0,.78,-.27,f+Math.PI),.6,.72,.13,f+Math.PI,0x5a1524,0,'tela',.95);
    for(const x of [-.33,.33])m.panel(site(p,x,.52,.02,f+Math.PI),.07,.28,.52,f+Math.PI,0x2b2f36,0,'tela');m.panel(site(p,0,.18,0,f+Math.PI),.12,.36,.4,f+Math.PI,0x2b2f36);
    if(i%2===0)mueble(m,p,1.35,.62,f);
  }
  // Cierre de vidrio con pasos cada quince grados.
  const doors=[.14,.5,.86];
  for(let i=0;i<n;i++){
    const u=(i+.5)/n,a=mix(a0,a1,i/n),b=mix(a0,a1,(i+1)/n),open=doors.some(d=>Math.abs(u-d)<.032);
    m.rod(vip(glass,a,y),vip(glass,a,techo),.055,0x2f353b);if(!open)m.quad(vip(glass,a,y+.05),vip(glass,b,y+.05),vip(glass,b,techo),vip(glass,a,techo),0xb6d2dc,1,'vidrio');
    m.rod(vip(glass,a,techo-.03),vip(glass,b,techo-.03),.08,0x2f353b);
    if(i%2===0)m.panel(vip(glass+.4,(a+b)/2,techo-.05),.06,.08,1.6,faceAt((a+b)/2),0xb08d66,0,'madera');
  }
  // Bar: barra, taburetes, estantes iluminados y lámparas.
  const B0=.36,B1=.74,seg=18;
  for(let i=0;i<seg;i++){
    const a=mix(a0,a1,mix(B0,B1,i/seg)),b=mix(a0,a1,mix(B0,B1,(i+1)/seg)),c=(a+b)/2,f=faceAt(c),w=length(vip(7,a),vip(7,b))+.03;
    m.solid(vip(7.1,c,y),w,1.06,.62,f,0x26324a,'madera');m.panel(vip(7.05,c,y),w+.02,.06,.84,f,0xe9e6df,1.09,'liso');m.panel(vip(6.72,c,y),w,.03,.02,f,0xffffff,.98,'luminaria');
    m.panel(vip(8.95,c,y),w,1,.5,f,0x33405c,.5,'madera');
    for(const h of [1.35,1.78,2.2]){m.panel(vip(9.05,c,y),w,.035,.3,f,0xcfa877,h,'madera');m.panel(vip(9.2,c,y),w,.02,.02,f,0xffffff,h+.05,'luminaria');
      for(let k=0;k<5;k++){const p=vip(9.02,mix(a,b,(k+.5)/5),y+h+.02),H=.2+.06*((i*3+k)%3);m.rod(p,site(p,0,H),.07,[0x2f6b3a,0x7a3d1d,0xc9b27a,0x24415e,0xb9d3cf][(i+k*2)%5],'vidrio');m.rod(site(p,0,H),site(p,0,H+.09),.028,0xd9c89a)}}
    if(i%2===0){const p=vip(6.1,c,y);m.rod(p,site(p,0,.74),.05,0xaab0b3);m.rod(p,site(p,0,.03),.4,0xaab0b3);m.rod(site(p,0,.74),site(p,0,.83),.38,0x5a1524,'tela');mueble(m,p,.4,.4)}
    if(i%3===1){const p=vip(7,c,techo);m.rod(p,site(p,0,-.62),.015,0x1b1d20);m.rod(site(p,0,-.62),site(p,0,-.86),.24,0xb8863c,'acero');m.panel(site(p,0,-.87),.16,.02,.16,f,0xffffff,0,'luminaria');m.luces.push({p:site(p,0,-1),color:0xffd9a3,k:.9})}
    m.muebles.push({x:vip(8,c)[0],z:vip(8,c)[2],w:w/2+.2,d:1.5,c:cos(f),s:sin(f),y:1});
  }
  // Sofás, mesas altas y pantallas.
  for(const u of [.06,.24,.8,.93]){
    const a=mix(a0,a1,u),f=faceAt(a),p=vip(7.6,a,y),q=vip(5.6,a,y);
    for(const [s,g] of [[p,f+Math.PI]]){m.solid(s,2.3,.4,.86,g,0x2b3a55,'tela');m.panel(site(s,0,.62,-.36,g),2.3,.56,.18,g,0x2b3a55,0,'tela');for(const x of [-1.1,1.1])m.panel(site(s,x,.46,0,g),.17,.3,.86,g,0x2b3a55,0,'tela');for(const x of [-.6,.55])m.panel(site(s,x,.56,-.2,g),.4,.36,.13,g+.1,x<0?0xa61f38:0xe9e4d8,0,'tela');mueble(m,s,2.4,.95,g)}
    m.rod(q,site(q,0,.36),.06,0x2f353b);m.rod(site(q,0,.36),site(q,0,.41),.95,0xd9c29c,'madera');m.rod(q,site(q,0,.02),.5,0x2f353b);mueble(m,q,.8,.8);
    for(const s of [-.18,.2])m.rod(site(q,s,.41,s),site(q,s,.53,s),.07,0xe6eef0,'vidrio');
    lona(m,vip(k1-.08,a,y+1.72),2,1.13,f+Math.PI,(g,w,h)=>{g.fillStyle='#0c1e46';g.fillRect(0,0,w,h);g.fillStyle='#2f6a45';g.fillStyle='#c9a77b';g.fillRect(w*.08,h*.2,w*.84,h*.55);g.strokeStyle='#17336b';g.lineWidth=5;g.strokeRect(w*.08,h*.2,w*.84,h*.55);g.beginPath();g.arc(w/2,h*.475,h*.12,0,TAU);g.stroke();g.fillStyle='#a61f38';g.fillRect(0,h*.82,w,h*.18);g.fillStyle='#fff';letra(g,h*.1);g.fillText('BKN 0 · VIS 0     1Q 10:00',w*.06,h*.94)},{fuerza:1});
  }
  for(const u of [.1,.3,.42,.6,.9]){const p=vip(4.4,mix(a0,a1,u),y);m.rod(p,site(p,0,1.05),.07,0x2f353b);m.rod(site(p,0,1.05),site(p,0,1.09),.68,0xe9e6df,'liso');m.rod(p,site(p,0,.02),.46,0x2f353b);m.rod(site(p,.1,1.09),site(p,.1,1.3,.02),.05,0xdfe9ea,'vidrio');mueble(m,p,.5,.5)}
  for(let i=0;i<14;i++)for(const k of [4.1,6.2]){const p=vip(k,mix(a0,a1,(i+.5)/14),techo-.01);m.rod(p,site(p,0,-.03),.2,0xffffff,'luminaria')}
  for(let i=0;i<6;i++)m.luces.push({p:vip(4.8,mix(a0,a1,(i+.5)/6),techo-.4),color:0xffe2bd,k:.8});
  m.sign(vip(k1-.06,mix(a0,a1,.55),y+2.5),3,.32,faceAt(mix(a0,a1,.55))+Math.PI,t('SALA VIP','VIP ARETOA'),'#ffe2a6','#2b3a55');
  // Ascensor de vuelta al vestíbulo.
  const a=mix(a0,a1,.155),f=faceAt(a)+Math.PI,p=vip(k1-.05,a,y);m.panel(site(p,0,1.22,0,f),1.9,2.4,.08,f,0x3b4248,0,'acero');for(const s of [-1,1])m.panel(site(p,s*.41,1.1,.05,f),.8,2.14,.05,f,0xc6cacc,0,'acero');m.sign(site(p,0,2.52,.07,f),1.7,.26,f,'↓  '+t('VESTÍBULO','ATARIA'),'#ffe2a6','#1b2c49');m.portales.push({p:site(p,0,0,.7,f),r:.7,a:'vestibulo'});
  m.flush();
}
/* Sillas de pista: una fila tapizada tras la publicidad, frente a los banquillos. */
function sillasDePista(m){
  m.target(m.inner,'tela');m.quad([-12.6,.02,-10.72],[12.6,.02,-10.72],[12.6,.02,-11.62],[-12.6,.02,-11.62],0x2a2f37,1,'moqueta');
  for(let i=0;i<42;i++){
    if(i===20||i===21)continue;const p=[(i-20.5)*.585,.02,-11.24];
    m.panel(p,.52,.13,.5,0,0x23272e,.44);m.panel(site(p,0,.78,-.24),.52,.62,.1,0,0x23272e,0,'tela',.95);m.panel(site(p,0,.94,-.183),.5,.2,.012,0,i%2?0xa61f38:0x17336b,0,'tela');
    for(const x of [-.22,.22])for(const z of [-.2,.2])m.rod(site(p,x,0,z),site(p,x,.4,z),.03,0xb9bec2);
  }
  m.flush();
}
/* Lonas de los títulos, colgadas del techo desde diciembre de 2024. */
// Izados en diciembre de 2024 y, el de la Copa de 2026, en abril de ese año (gasteizhoy.com).
function titulos(m){
  const list=[['LIGA','2002'],['LIGA','2008'],['LIGA','2010'],['LIGA','2020'],['COPA','1995'],['COPA','1999'],['COPA','2002'],['COPA','2004'],['COPA','2006'],['COPA','2009'],...(m.e.year>=2026?[['COPA','2026']]:[]),['SUPERCOPA','2005'],['SUPERCOPA','2006'],['SUPERCOPA','2007'],['SUPERCOPA','2008'],[t('RECOPA','ERREKOPA'),'1996']];
  m.target(m.inner,'acero');
  list.forEach(([a,b],i)=>{
    const q=TAU*(i<8?-.115+i*.033:.385+(i-8)*.036),p=polar(29.5,q,22.8),f=-q+Math.PI;
    lona(m,p,1.7,2.7,f,(g,w,h)=>{g.fillStyle=i%2?'#a61f38':'#17336b';g.fillRect(0,0,w,h);g.strokeStyle='#e7c367';g.lineWidth=w*.03;g.strokeRect(w*.05,w*.05,w*.9,h-w*.1);escudo(g,w/2,h*.24,w*.2);g.fillStyle='#fff';g.textAlign='center';letra(g,w*.17);g.fillText(a,w/2,h*.6,w*.82);letra(g,w*.33);g.fillText(b,w/2,h*.83,w*.84)},{px:256});
    m.rod(site(p,-.9,1.37,0,f),site(p,.9,1.37,0,f),.06,0x2a2c2e);for(const x of [-.8,.8])m.rod(site(p,x,1.37,0,f),site(p,x,4,0,f),.015,0x55585c);
  });
  m.flush();
}
/* Las salas cerradas se construyen la primera vez que se entra en ellas. */
function interiores(m){
  if(m.conSalas||!conSalas(m.e))return;m.conSalas=true;
  pasillo(m);vestuario(m,SALAS.local,true);vestuario(m,SALAS.visitante,false);prensa(m,SALAS.prensa);vestibulo(m);
  // Balones de los carros, todos en una malla.
  if(m.balones.length){
    const g=new THREE.SphereGeometry(.12,16,10);g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));m.assets.add(g);
    m.target(m.salas,'tela');const b=m.instances(g,materia('tela'),m.balones.length);m.balones.forEach((p,i)=>m.put(b,i,p,[1,1,1],i,0xc9662a));
  }
}

/* Por dónde se puede caminar. Devuelve el nombre de la zona o null si hay un muro o un mueble. */
function zonaLibre(m,x,z,y=0){
  const r=Math.hypot(x,z),a=atan(-x,z);let zone=null;
  if(y>4){
    const k=(Math.hypot(x/(31.9+4),z/(29.1+4))-1)*33,q=atan(-x/35.9,z/33.1);if(q>VIP.a0+.016&&q<VIP.a1-.016&&k>VIP.k0-4+.35&&k<VIP.k1-4-.3)zone='vip';
  }else if(conSalas(m.e)){
    const local=s=>[x*cos(s.a)+z*sin(s.a),-x*sin(s.a)+z*cos(s.a)];
    const v=[(x-TUNEL.p[0])*cos(TUNEL.a)-(z-TUNEL.p[2])*sin(TUNEL.a),(x-TUNEL.p[0])*sin(TUNEL.a)+(z-TUNEL.p[2])*cos(TUNEL.a)];
    if(Math.abs(x)<15&&Math.abs(z)<9.5)zone='centro';
    else if(Math.abs(v[0])<TUNEL.w/2-.4&&v[1]>-3.4&&v[1]<TUNEL.l+.8&&r<PASILLO.r0+.35)zone=v[1]<0?'centro':'tunel';
    else if(r>PASILLO.r0+.35&&r<PASILLO.r1-.35&&a>PASILLO.a0+.01&&a<PASILLO.a1-.01)zone='pasillo';
    else if(r>=PASILLO.r1-.4&&r<VESTIBULO.r0+.4&&a>-3.6*GRADO&&a<5*GRADO)zone='vestibulo';
    else if(r>VESTIBULO.r0+.35&&r<VESTIBULO.r1-.35&&Math.abs(a)<VESTIBULO.a-.012)zone='vestibulo';
    else if(Math.abs(x-PORTICO.x)<2&&z>=54&&z<75)zone=z<66?'vestibulo':'pie';
    else if(r>67.6&&r<190&&!(Math.abs(x+4.5)<5.4&&z<74.2&&z>60))zone='pie';
    else for(const [id,s] of Object.entries(SALAS)){
      const [u,w]=local(s);
      if(Math.abs(u)<s.w/2-.35&&w>s.r0+.35&&w<s.r1-.35||Math.abs(u-s.puerta)<.42&&w>s.r1-.4&&r<PASILLO.r0+.4){zone=id;break}
    }
  }else{
    const e=m.e.year;
    if(e===1989?r<36:Math.abs(x)<15&&Math.abs(z)<9.5)zone=e===1989?'feria':'centro';
    else if(r>(e>=2011?67.6:e>=1998?63.5:47)&&r<190)zone='pie';
  }
  if(zone&&zone!=='pie')for(const f of m.muebles){
    if(f.y!==(y>4?1:0))continue;
    const dx=x-f.x,dz=z-f.z;if(Math.abs(dx)>9||Math.abs(dz)>9)continue;
    if(Math.abs(dx*f.c-dz*f.s)<f.w&&Math.abs(dx*f.s+dz*f.c)<f.d)return null;
  }
  return zone;
}
// Camino a pie hasta el punto tocado: búsqueda en una cuadrícula de 35 cm y atajo en línea recta.
function camino(m,from,to,y){
  const S=.35,key=(i,j)=>i*8192+j,cell=p=>[Math.round(p[0]/S)+4096,Math.round(p[1]/S)+4096],spot=(i,j)=>[(i-4096)*S,(j-4096)*S],free=(i,j)=>zonaLibre(m,...spot(i,j),y);
  const straight=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.2);for(let i=1;i<=n;i++)if(!zonaLibre(m,mix(a[0],b[0],i/n),mix(a[1],b[1],i/n),y))return false;return true};
  if(straight(from,to))return[to];
  const [si,sj]=cell(from),[ti,tj]=cell(to),prev=new Map([[key(si,sj),null]]);let q=[[si,sj]],best=null,bd=1e9;
  for(let count=0;q.length&&count<90000;){
    const next=[];
    for(const [i,j] of q){
      count++;const d=Math.hypot(i-ti,j-tj);if(d<bd){bd=d;best=key(i,j)}if(d<1){next.length=0;q=[];break}
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const k=key(i+a,j+b);if(prev.has(k)||!free(i+a,j+b))continue;prev.set(k,key(i,j));next.push([i+a,j+b])}
    }
    if(!q.length)break;q=next;
  }
  if(best===null)return[];
  const pts=[];for(let k=best;k!==null;k=prev.get(k))pts.push(spot(Math.floor(k/8192),k%8192));pts.reverse();
  if(bd<1.5&&zonaLibre(m,...to,y))pts.push(to);
  const out=[];let a=from;for(let i=0;i<pts.length;){let j=pts.length-1;while(j>i&&!straight(a,pts[j]))j-=Math.max(1,(j-i)>>2);a=pts[j];out.push(a);i=j+1}
  return out;
}
