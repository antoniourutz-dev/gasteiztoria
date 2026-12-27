function courtMap(m,year){
  const cv=document.createElement('canvas');cv.width=MOVIL||LIGERO?2048:4096;cv.height=Math.round(cv.width*19.25/32.7);
  const g=cv.getContext('2d'), grey=year>=2020,modern=year>=2010,final=year===2019;
  const blue=final?'#1e2c36':grey?'#173971':'#fdf8e8', surround=final?'#dcdad5':grey?'#16356b':'#173e70';
  g.scale(cv.width/32.7,cv.height/19.25);g.translate(16.35,9.625);
  g.fillStyle=surround;g.fillRect(-16.35,-9.625,32.7,19.25);
  g.save();g.beginPath();g.rect(-14,-7.5,28,15);g.clip();
  const colors=final?['#dddad4','#e4e1db','#d8d5cf','#e8e5e0','#dfdcd7']:grey?['#c8beb3','#cfc6bb','#c1b6ab','#d8cfc1','#c4bcb0']:['#d39b61','#e2b477','#dfad70','#e9c18a','#c98e56'];
  for(let i=0;i<101;i++){
    const z=-7.55+i*.15;
    for(let x=-16.6+m.rand()*1.7;x<14;){
      const size=1.35+m.rand()*1.18;
      g.fillStyle=colors[Math.floor(m.rand()*colors.length)];g.fillRect(x,z,size+.012,.17);
      g.fillStyle='#77552e26';g.fillRect(x,z,.009,.15);g.fillRect(x,z,size,.009);
      for(let j=0;j<4;j++)g.fillRect(x+m.rand()*.5,z+m.rand()*.15,size*.63,.004);
      x+=size;
    }
  }
  g.fillStyle=final?'#f2f1ee90':grey?'#e7e6eb58':'#eec78d55';g.fillRect(-14,-7.5,28,15);
  g.restore();g.strokeStyle=blue;g.lineWidth=.05;
  const arc=(x,z,r,a=0,b=TAU)=>{g.beginPath();g.arc(x,z,r,a,b);g.stroke()};
  const path=(...p)=>{g.beginPath();g.moveTo(...p[0]);p.slice(1).forEach(i=>g.lineTo(...i));g.stroke()};
  const text=(s,x,y,sz,c,w)=>{g.textBaseline='middle';g.fillStyle=c;g.textAlign='center';g.font='900 '+sz+'px Arial,sans-serif';g.fillText(s,x,y,w)};
  g.strokeRect(-14.025,-7.525,28.05,15.05);path([0,-7.7],[0,7.7]);arc(0,0,1.8);
  for(let side=0;side<2;side++){
    g.save();g.rotate(Math.PI*side);
    const wide=modern?2.45:3,narrow=modern?2.45:1.8;
    path([-14,-wide],[-8.2,-narrow],[-8.2,narrow],[-14,wide]);
    g.fillStyle=grey?'#47618a36':final?'#b9b4ab':'#2a5788';g.fill();
    arc(-8.2,0,1.8,-Math.PI/2,Math.PI/2);g.setLineDash([.3,.28]);arc(-8.2,0,1.8,Math.PI/2,Math.PI*1.5);g.setLineDash([]);
    for(const k of [-1,1])for(const x of [1.75,2.6,3,3.85,4.7]){
      let y=k*mix(wide,narrow,x/5.8);path([x-14,y],[x-14,y+.14*k]);
    }
    const r=modern?6.75:6.25,ang=modern?Math.asin(6.6/r):Math.PI/2;
    arc(-12.425,0,r,-ang,ang);
    for(let k of [-1,1])path([-14,k*r*sin(ang)],[-12.425+r*cos(ang),k*r*sin(ang)]);
    if(modern){arc(-12.425,0,1.3,-Math.PI/2,Math.PI/2);
      for(let k of [-1,1])path([-12.8,k*1.3],[-12.425,k*1.3]);
    }
    g.rotate(Math.PI/2);text(final?'FINAL FOUR':'B A S K O N I A',0,15.2,.92,final?'#8c3a20':'#fdf9ea',12);
    g.restore();
  }
  const name=final?'FINAL FOUR':year<1998?'TAUGRES':year<2010?'TAU CERÁMICA':'BASKONIA';
  g.beginPath();g.arc(0,0,1.76,0,TAU);g.fillStyle='#f0ece1';g.fill();
  g.beginPath();g.moveTo(-1.28,-1.15);g.lineTo(1.28,-1.15);g.lineTo(1.08,.54);g.lineTo(0,1.43);g.lineTo(-1.08,.54);g.closePath();g.fillStyle='#16396e';g.fill();
  for(let i=-1;i<=1;i++){g.fillStyle='#be2040';g.fillRect(i*.61-.145,-1.14,.29,1.77)}
  g.fillStyle='#102745';g.fillRect(-1.56,-.39,3.12,.76);
  text(name,0,.01,.51,'#ffffff',2.93);
  text(final?'VITORIA-GASTEIZ  ·  2019':year>=2000?'V I T O R I A - G A S T E I Z':'A R A B A',0,8.52,.83,final?'#8c3a20':'#f1f3eb',18);
  const mat=m.texture(cv,0,{roughness:.32,envMapIntensity:.12,color:0xc9c9c9});
  mat.map.anisotropy=16;return espejo.material(mat);
}
function hoop(m,k,year){
  // Canasta hidráulica con base acolchada, brazo articulado, tablero de vidrio, aro y red.
  const a=k===1?-Math.PI/2:Math.PI/2,from=(x,y,z)=>[x*k,y,z];
  const box=(x,y,z,d,h,w,col,mat='liso')=>m.panel(from(x,y,z),w,h,d,a,col,0,mat);
  box(16.75,.52,0,1.9,.86,1.5,0x16305f,'tela');box(15.78,1.1,0,.36,2.1,1.3,0x1b3a74,'tela');box(17,1.06,0,1.2,.24,1.1,0x2a2f36);
  for(const z of [-.6,.6])for(const x of [16.05,17.4])box(x,.08,z,.2,.16,.1,0x16181a);
  m.sign(from(15.585,1.45,0),1.1,.42,a,year<2000?'ARABA':'BASKONIA','#fdf8e8','#a61f38');
  for(const z of [-.32,.32]){
    m.rod(from(17.1,1,z),from(15.5,3.5,z),.15,0xc9d2d8);m.rod(from(16.1,1,z),from(15.1,3.2,z),.11,0xaab4bb);
    m.rod(from(15.7,3.5,z),from(12.95,3.5,z*.8),.13,0xd4dbdf);m.rod(from(15.5,3.5,z),from(12.95,3.12,z*.8),.08,0xb3bcc2);
  }
  for(const x of [13.4,14.2,15])m.rod(from(x,3.5,-.3),from(x,3.5,.3),.07,0xc3cbd0);
  m.rod(from(16.4,1.6,0),from(15.2,3.3,0),.09,0x30353a);
  const board=new THREE.Mesh(m.plane,m.glass||(m.glass=new THREE.MeshStandardMaterial({transparent:true,opacity:.16,color:0xcfe6ee,roughness:.04,metalness:.2,side:THREE.DoubleSide,depthWrite:false})));
  m.assets.add(m.glass);board.rotation.y=a;board.scale.set(1.8,1.05,1);board.position.set(...from(12.8,3.425,0));m.inner.add(board);
  for(let [w,h,y] of [[1.8,1.05,2.9],[.59,.45,3.05]]){
    for(let s of [-1,1])box(12.795,y+h*.5,s*(w-.045)*.5,.03,h,.05,0xffffff);
    for(let j of [y,y+h-.045])box(12.795,j+.022,0,.03,.05,w,0xffffff);
  }
  box(12.81,2.88,0,.1,.1,1.84,0x1b3a74,'tela');for(const s of [-1,1])box(12.81,3.1,s*.91,.1,.45,.05,0x1b3a74,'tela');
  box(12.7,3.03,0,.18,.09,.2,0xe3490e);
  const net=(i,j)=>{const q=.226-[0,.05,.085,.105,.115,.11,.1][j];return from(12.425+q*cos((i+j*.5)*TAU/12),3.035-j*.07,q*sin((i+j*.5)*TAU/12))};
  for(let i=0;i<24;i++){const p=i=>from(12.425+.229*cos(i*TAU/24),3.05,.229*sin(i*TAU/24));m.rod(p(i),p(i+1),.022,0xf0500f)}
  for(let i=0;i<12;i++)for(let j=0;j<6;j++)for(let d of [0,-1])m.rod(net(i,j),net(i+d,j+1),.011,0xfffdf6,'blanco');
  box(13.12,4.18,0,.08,.6,.08,0xbec5ce);box(13.1,4.62,0,.16,.62,.86,0x10121a);
  for(const s of [-1,1])m.sign(from(13.1-s*.085,4.62,0),.78,.54,s>0?a:-a,year<2000?'30':year===2019?'24':'14','#ff4a2b','#0a0b10',2.2);
}
function pantalla(m,year,kind){
  // Contenido del marcador. Solo el resultado final de 2012 y 2019 es histórico; el resto es la pantalla de espera.
  const cv=document.createElement('canvas');cv.width=1024;cv.height=kind==='alta'?896:704;
  const g=cv.getContext('2d'),W=cv.width,H=cv.height,final=year===2019,f=(s,w=800)=>g.font=w+' '+s+'px "DM Sans",Arial,sans-serif';
  const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,final?'#3a0f16':'#0c1e46');bg.addColorStop(1,final?'#d5401c':'#05080f');g.fillStyle=bg;g.fillRect(0,0,W,H);
  const [l,r,x,y]=final?['CSKA','EFES','91','83']:year===2012?['BKN','RMA','67','66']:['BKN','VIS','0','0'];
  g.globalAlpha=.2;g.strokeStyle=final?'#ffb37a':'#c12a49';g.lineWidth=26;for(let i=-3;i<9;i++){g.beginPath();g.moveTo(i*190,H);g.lineTo(i*190+330,0);g.stroke()}g.globalAlpha=1;
  g.fillStyle='#000000a0';g.fillRect(0,H*.2,W,H*.6);g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#fff';f(H*.105);g.fillText(final?'EUROLEAGUE FINAL FOUR':'BASKONIA',W/2,H*.108,W*.9);
  g.fillStyle='#e9edf2';f(H*.115);g.fillText(l,W*.21,H*.3);g.fillText(r,W*.79,H*.3);
  g.fillStyle='#ffc845';f(H*.32);g.fillText(x,W*.21,H*.55);g.fillText(y,W*.79,H*.55);
  const done=final||year===2012;g.fillStyle='#fff';f(H*.15);g.fillText(done?'0:00':'10:00',W/2,H*.44);g.fillStyle='#8fd8ff';f(H*.07);g.fillText(done?'FINAL':t('1.er CUARTO','1. LAURDENA'),W/2,H*.61);
  g.fillStyle=final?'#fff':'#ff5a72';f(H*.085);g.fillText('VITORIA-GASTEIZ',W/2,H*.9,W*.9);
  // Trama fina de los ledes.
  g.fillStyle='#0000001c';for(let i=0;i<H;i+=4)g.fillRect(0,i,W,1.4);
  return m.texture(cv,1.45,{side:THREE.FrontSide});
}
function cube(m,year){
  const news=year>=2025,final=year===2019,oct=year>=2018,sides=oct?8:4,H=news?4:final||oct?3.5:2.9,W=news?144/8/H:oct?3.85:5.6;
  const ap=W/2/Math.tan(Math.PI/sides),R=ap/Math.cos(Math.PI/sides),y=year<2012?11.6:15.1,top=y+H/2,bottom=y-H/2,mat=pantalla(m,year,news?'alta':'');
  const half=TAU/sides/2,high=year<2012?18.4:28.4;
  const bandCanvas=document.createElement('canvas');bandCanvas.width=1024;bandCanvas.height=128;const g=bandCanvas.getContext('2d');
  g.fillStyle=final?'#c93a1c':'#a51b37';g.fillRect(0,0,512,128);g.fillStyle=final?'#5e1420':'#14357c';g.fillRect(512,0,512,128);g.fillStyle='#fff';g.font='800 76px "DM Sans",Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillText('BASKONIA',256,68,460);g.fillText(final?'FINAL FOUR':'GASTEIZ',768,68,460);const band=m.texture(bandCanvas,1.25,{side:THREE.FrontSide});
  const face=(r,p,w,h,material,tilt=0)=>{const q=new THREE.Mesh(m.plane,material);q.position.fromArray(p);q.rotation.set(tilt,-r,0,'YXZ');q.scale.set(w,h,1);m.cube.add(q);return q};
  for(let i=0;i<sides;i++){
    const a=TAU*i/sides,p=polar(ap,a,y);
    face(a,polar(ap+.02,a,y),W-.04,H-.04,mat);
    m.quad(polar(R,a-half,top),polar(R,a+half,top),polar(R,a+half,bottom),polar(R,a-half,bottom),0x111318,1,'liso');
    for(const j of [-1,1])m.panel(site(p,0,j*(H/2+.09),0,-a),W+.1,.18,.3,-a,0x1c1f25);
    if(oct){
      face(a,polar(ap*.985+.03,a,bottom-.62),W*.985,.72,band);
      m.quad(polar(R*.98,a-half,bottom-1.02),polar(R*.98,a+half,bottom-1.02),polar(R*.6,a+half,bottom-1.02),polar(R*.6,a-half,bottom-1.02),0x15171c,1,'liso');
    }
    m.quad(polar(R,a-half,top+.18),polar(R,a+half,top+.18),polar(.6,a+half,top+.9),polar(.6,a-half,top+.9),0x24282f,1,'chapa');
    m.rod(polar(ap*.9,a,top),polar(ap*.75,a,high),.045,0x8b9298);
    m.rod(polar(R*.97,a-half,top+.2),polar(R*.97,a+half,top+.2),.12,0x5b6167);
  }
  // Aro luminoso inferior y tramoya.
  m.ring(ap*.6,bottom-(oct?1.02:.25),0,bottom-(oct?.7:.25),0x101217,32,1,'liso');
  if(oct){
    const torus=new THREE.Mesh(new THREE.TorusGeometry(ap*.62,.09,8,48),new THREE.MeshBasicMaterial({color:new THREE.Color(final?0xff7a33:0x6db9ff).multiplyScalar(2.4)}));
    torus.rotation.x=Math.PI/2;torus.position.y=bottom-1.08;m.assets.add(torus.geometry);m.assets.add(torus.material);m.cube.add(torus);
  }
  const mast=polar(0,0,top+.7);for(const [x,z] of [[-.45,-.45],[.45,-.45],[.45,.45],[-.45,.45]])m.rod(site(mast,x,0,z),site([0,high,0],x,0,z),.07,0x8b9298);
  if(year>=2012){
    // Altavoces colgados en columna y puentes de luces.
    for(let i=0;i<6;i++){
      const a=(i+.5)*TAU/6,p=polar(16.5,a,21.6);for(let k=0;k<9;k++)m.panel(site(p,0,-k*.33,k*k*.016,-a),1.15,.3,.62,-a,0x1a1c20,0,'liso',.9);
      m.rod(site(p,0,.2),site(p,0,6.6),.05,0x55585c);
      const q=polar(24.5,a+TAU/12,23.6);for(const [y,z] of [[0,-.25],[0,.25],[.45,0]])m.rod(site(q,-4,y,z,-a-TAU/12),site(q,4,y,z,-a-TAU/12),.06,0x2c2f33);
      for(let k=-3;k<=3;k++){m.panel(site(q,k*1.2,-.4,0,-a-TAU/12),.34,.55,.34,k,0x17191c);m.rod(site(q,k*1.3,.1,0,-a-TAU/12),site(q,k*1.3,3.6,0,-a-TAU/12),.02,0x55585c)}
    }
  }
}
function buildCourt(m,e){
  const year=e.year;m.target(m.inner,'pavimento');
  m.ring(year<1998?38:year<2012?45:55.5,-.01,0,-.01,e.capacity?0x4d5055:0x9c968b,72);
  if(!e.capacity){
    if(year===1989){
      m.target(m.inner,'madera');
      for(let i=-4;i<=4;i++)for(let k of [-3,-1,1,3]){
        const p=[6.2*i,0,5.6*k];if(length(p,[0,0,0])>32)continue;
        for(const j of [-1,1]){
          for(const l of [-1,0,1]){m.solid(site(p,j*2.7,0,l*2.3),.12,1.55,.12,0,0x8b6f4c);m.solid(site(p,l*2.7,0,j*2.3),.12,1.55,.12,0,0x8b6f4c)}
          for(let y=.4;y<1.6;y+=.5){m.panel(site(p,0,y,j*2.3),5.4,.14,.05,0,0xa08057);m.panel(site(p,j*2.7,y,0),.05,.14,4.6,0,0xa08057)}
        }
        m.quad(site(p,-2.6,.02,-2.2),site(p,2.6,.02,-2.2),site(p,2.6,.02,2.2),site(p,-2.6,.02,2.2),0xb79c5c,1,'tela');
        for(let q=0;q<3;q++)vaca(m,site(p,m.rand()*3.4-1.7,0,m.rand()*2.4-1.2),m.rand()*TAU);
      }
    }else{
      m.target(m.inner,'hormigon');
      for(let i=0;i<30;i++)m.solid(polar(26+i%3*4,i*TAU/30),4.8,1+i%4,1,-i*TAU/30,0xa8a49a);
      for(let i=0;i<60;i++)m.solid(polar(8+m.rand()*26,m.rand()*TAU),.4+m.rand()*2.4,.3+m.rand(),.4+m.rand()*3,m.rand()*6,[0xa5784a,0x9a958b,0xc0562f,0x7b8184][i%4],'madera');
    }
    m.flush();return;
  }
  const floor=new THREE.Mesh(m.plane,courtMap(m,year));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  floor.scale.set(32.7,19.25,1);m.inner.add(floor);m.floor=floor;
  m.target(m.inner,'liso');
  const news=year>=2012,led=news?.9:0,ink='#fffcf4',tone=j=>year===2019?(j%2?'#d1431f':'#1f57c4'):j%2?'#1b3974':'#af2038';
  for(let k of [-1,1]){
    hoop(m,k,year);
    // Banquillo: sillas tapizadas.
    for(let j=0;j<13;j++){
      const p=[k*(5.2+j*.64),0,10.43];
      m.panel(p,.54,.1,.5,Math.PI,0x24447c,.47,'tela');m.panel(site(p,0,.8,.25),.54,.58,.07,0,0x1b3566,0,'tela');
      for(let l of [-1,1])for(const z of [.2,-.2])m.rod(site(p,.23*l,0,z),site(p,.23*l,z>0?.55:.44,z),.03,0xb9bec2);
    }
    for(let j=-2;j<=2;j++){
      const b=[5.7*j,.46,10.48*k],a=k>0?Math.PI:0;
      if(k>0&&j!==0)continue;
      m.panel(b,5.66,.92,.34,a,0x16181d);
      m.sign(site(b,0,0,.178,a),5.6,.84,a,year===2019?'EUROLEAGUE':j%2?'VITORIA-GASTEIZ':year<1998?'TAUGRES':year<2010?'TAU CERÁMICA':'BASKONIA',ink,tone(j),led);
    }
    for(let j of [-1,1]){m.panel([17.02*k,.46,j*5.45],6.9,.92,.3,-k*Math.PI/2,0x16181d);m.sign([16.86*k,.46,j*5.45],6.86,.84,-k*Math.PI/2,year<1998?'TAUGRES':'BASKONIA',ink,tone(j+2),led)}
  }
  // Mesa de anotadores.
  for(let i=-3;i<=3;i++){m.panel([i*.82,1.02,10.72],.36,.26,.03,Math.PI,0x14161a);m.panel([i*.82,.48,11.35],.46,.08,.44,0,0x2a2d33,0,'tela');m.panel([i*.82,.78,11.6],.46,.5,.05,0,0x2a2d33,0,'tela')}
  if(year>=1998){m.flush();m.cube=new THREE.Group();m.inner.add(m.cube);m.target(m.cube);cube(m,year);m.target(m.inner,'liso')}
  else for(let j of [-1,1]){
    const p=[j*31.7,6.6,0];m.panel(p,6.7,2.04,.25,-j*Math.PI/2,0x15171b);m.sign(site(p,0,0,.14,-j*Math.PI/2),6.5,1.84,-j*Math.PI/2,year===1996?'TAU  88 – 81  PAOK':'ARABA   0 : 0','#ffca62','#13171b',1.5);
  }
  m.flush();
  m.match=partido(m,year);m.match.visible=false;m.inner.add(m.match);
}
function vaca(m,p,a){
  // Res de ambiente para la feria de ganado.
  const c=[0x6b4a33,0x2c2622,0xb89a78,0xd8cfc0][m.rand()*4|0],q=(x,y,z)=>site(p,x,y,z,a);
  const b=new Cuerpo(8),lin=new THREE.Color(c).toArray(),dark=new THREE.Color(0x2a2320).toArray();
  b.limb(q(0,1.02,-.75),q(0,1.06,.62),.36,.33,0,undefined,lin);b.limb(q(0,1.16,.55),q(0,1.36,1.05),.2,.15,0,undefined,lin);b.limb(q(0,1.4,1),q(0,1.12,1.38),.14,.085,0,undefined,lin);
  for(const [x,z] of [[-.2,-.7],[.2,-.7],[-.2,.52],[.2,.52]])b.limb(q(x,.9,z),q(x,.02,z),.1,.055,0,undefined,lin);
  for(const s of [-1,1]){b.limb(q(s*.08,1.5,1),q(s*.27,1.62,1.02),.03,.012,0,undefined,dark);b.limb(q(s*.1,1.42,1),q(s*.25,1.38,.98),.05,.03,0,undefined,lin)}
  b.limb(q(0,1.2,-.92),q(0,.5,-1.02),.03,.045,0,undefined,dark);
  const mat=m.hide||(m.hide=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));m.assets.add(mat);m.add(b.geometry(true),mat);
}
