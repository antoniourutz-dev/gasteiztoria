function courtMap(m,year){
  const cv=document.createElement('canvas');cv.width=2048;cv.height=1206;
  const g=cv.getContext('2d'), grey=year>=2020,modern=year>=2010,final=year===2019;
  const blue=final?'#1e2c36':grey?'#173971':'#fdf8e8', surround=final?'#c74329':grey?'#16356b':'#173e70';
  g.scale(cv.width/32.7,cv.height/19.25);g.translate(16.35,9.625);
  g.fillStyle=surround;g.fillRect(-16.35,-9.625,32.7,19.25);
  g.save();g.beginPath();g.rect(-14,-7.5,28,15);g.clip();
  const colors=grey?['#c8beb3','#cfc6bb','#c1b6ab','#d8cfc1','#c4bcb0']:['#d39b61','#e2b477','#dfad70','#e9c18a','#c98e56'];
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
  g.fillStyle=grey?'#e7e6eb80':'#eec78d55';g.fillRect(-14,-7.5,28,15);
  g.restore();g.strokeStyle=blue;g.lineWidth=.05;
  const arc=(x,z,r,a=0,b=TAU)=>{g.beginPath();g.arc(x,z,r,a,b);g.stroke()};
  const path=(...p)=>{g.beginPath();g.moveTo(...p[0]);p.slice(1).forEach(i=>g.lineTo(...i));g.stroke()};
  const text=(s,x,y,sz,c,w)=>{g.textBaseline='middle';g.fillStyle=c;g.textAlign='center';g.font='900 '+sz+'px Arial,sans-serif';g.fillText(s,x,y,w)};
  g.strokeRect(-14.025,-7.525,28.05,15.05);path([0,-7.7],[0,7.7]);arc(0,0,1.8);
  for(let side=0;side<2;side++){
    g.save();g.rotate(Math.PI*side);
    const wide=modern?2.45:3,narrow=modern?2.45:1.8;
    path([-14,-wide],[-8.2,-narrow],[-8.2,narrow],[-14,wide]);
    g.fillStyle=grey?'#47618a36':final?'#203c55':'#2a5788';g.fill();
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
    g.rotate(Math.PI/2);text(final?'FINAL FOUR':'B A S K O N I A',0,15.2,.92,'#fdf9ea',12);
    g.restore();
  }
  const name=final?'FINAL FOUR':year<1998?'TAUGRES':year<2010?'TAU CERÁMICA':'BASKONIA';
  g.beginPath();g.arc(0,0,1.76,0,TAU);g.fillStyle='#f0ece1';g.fill();
  g.beginPath();g.moveTo(-1.28,-1.15);g.lineTo(1.28,-1.15);g.lineTo(1.08,.54);g.lineTo(0,1.43);g.lineTo(-1.08,.54);g.closePath();g.fillStyle='#16396e';g.fill();
  for(let i=-1;i<=1;i++){g.fillStyle='#be2040';g.fillRect(i*.61-.145,-1.14,.29,1.77)}
  g.fillStyle='#102745';g.fillRect(-1.56,-.39,3.12,.76);
  text(name,0,.01,.51,'#ffffff',2.93);
  text(final?'VITORIA-GASTEIZ  ·  2019':year>=2000?'V I T O R I A - G A S T E I Z':'A R A B A',0,8.52,.83,'#f1f3eb',18);
  const gleam=g.createLinearGradient(0,-9,0,9);
  for(let i=0;i<=12;i++)gleam.addColorStop(i/12,i%2?'#fffff522':'#f8f6dd03');
  g.fillStyle=gleam;g.fillRect(-16.35,-9.625,32.7,19.25);
  return m.texture(cv);
}
function hoop(m,k,year){
  const a=k===1?-Math.PI/2:Math.PI/2;
  const from=(x,y,z)=>[x*k,y,z];
  const box=(x,y,z,d,h,w,col)=>m.panel(from(x,y,z),w,h,d,a,col);
  box(16.65,.53,0,1.65,1.06,1.42,0x183161);box(15.89,1.02,0,.34,2,1.24,0x254375);
  m.sign(from(15.698,1.3,0),1.16,.4,a,year<2000?'ARABA':'BKN','#fdf8e8','#ab213b');
  for(const z of [-.35,.35]){
    m.rod(from(16.85,.94,z),from(15.21,3.38,z),.16,0x8798a4);
    m.rod(from(16,.8,z),from(15.21,3.38,z),.13,0x909db0);
    m.rod(from(16.18,3.4,z),from(12.81,3.4,z),.15,0xd1dadf);
    m.rod(from(15.22,3.35,z),from(12.81,3.83,z),.08,0xa3b1bc);
  }
  const glass=new THREE.MeshBasicMaterial({transparent:true,opacity:.18,color:0x9ac4dc,side:THREE.DoubleSide,depthWrite:false});
  m.assets.add(glass);const board=new THREE.Mesh(m.plane,glass);board.rotation.y=a;
  board.scale.set(1.8,1.05,1);board.position.set(...from(12.8,3.425,0));m.inner.add(board);
  for(let [w,h,y] of [[1.8,1.05,2.9],[.59,.45,3.05]]){
    for(let s of [-1,1])box(12.795,y+h*.5,s*(w-.045)*.5,.05,h,.045,0xfffcf4);
    for(let j of [y,y+h-.045])box(12.795,j+.022,0,.05,.045,w,0xfffcf4);
  }
  box(12.796,2.87,0,.13,.115,1.82,0x204589);
  box(12.67,3.017,0,.22,.07,.17,0xe3490e);
  const net=(i,j)=>from(12.425+(.226-.014*j)*cos((i+j*.5)*TAU/12),3.04-j*.064,(.226-.014*j)*sin((i+j*.5)*TAU/12));
  for(let i=0;i<12;i++){
    m.rod(net(i,0),net(i+.5,0),.02,0xf64b0b);m.rod(net(i+.5,0),net(i+1,0),.02,0xf64b0b);
    for(let j=0;j<6;j++)for(let d of [0,-1])m.rod(net(i,j),net(i+d,j+1),.008,0xfff9f0);
  }
  box(13.13,4.05,0,.1,.76,.1,0xbec5ce);box(13.1,4.43,0,.18,.59,.78,0x10121a);
  m.sign(from(13,4.43,0),.72,.54,a,year<2000?'30':'24','#ff4727','#10121a');
}
function cube(m,year){
  const news=year>=2025,final=year===2019,oct=news||final;
  const sides=oct?8:4,H=news?4:final?3.5:2.9,W=news?144/8/H:oct?3.85:5.85;
  const ap=W/2/Math.tan(Math.PI/sides),R=ap/Math.cos(Math.PI/sides),y=year<2012?11.8:15.1;
  const cv=document.createElement('canvas');cv.width=768;cv.height=512;
  const g=cv.getContext('2d');g.fillStyle='#101925';g.fillRect(0,0,768,512);
  for(let i=0;i<7;i++){g.fillStyle=i%2?'#152950':'#a31b37';g.fillRect(i*110,0,111,118)}
  g.textAlign='center';g.fillStyle='#fff9ea';g.font='bold 80px Arial';g.fillText(final?'FINAL FOUR':'BASKONIA',384,90);
  g.font='bold 46px Arial';g.fillStyle='#d5dadf';g.fillText(final?'CSKA                  EFES':year===2012?'BKN                     RMA':'VITORIA  •  GASTEIZ',384,190);
  g.font='bold 170px monospace';g.fillStyle='#ffcb54';g.fillText(final?'91  83':year===2012?'67  66':'00  00',384,362);
  g.fillStyle='#6fe4d2';g.font='bold 74px monospace';g.fillText(final||year===2012?'00:00':'10:00',384,465);
  const mat=m.texture(cv);
  for(let i=0;i<sides;i++){
    const a=TAU*i/sides,p=polar(ap,a,y);
    const face=new THREE.Mesh(m.plane,mat);face.position.fromArray(p);face.rotation.y=-a;face.scale.set(W,H,1);m.inner.add(face);
    for(const j of [-1,1])m.panel(p,W+.08,.25,.23,-a,0x18202d,j*(H/2+.1));
    m.rod(polar(ap*.94,a,y+H/2),polar(ap*.94,a,year<2012?28:31),.075,0x343b44);
    const left=polar(R,a-TAU/sides/2,y-H/2),right=polar(R,a+TAU/sides/2,y-H/2);
    m.quad(left,right,[0,y-H/2,0],[0,y-H/2,0],0x121c2f);
  }
  m.ring(ap*.96,y-H/2-.2,ap*.96,y-H/2-.75,0x9c193d);
  m.ring(ap*.97,y-H/2-.76,ap*.79,y-H/2-.76,0x5ba9d5);
}
function buildCourt(m,e){
  const year=e.year;
  m.ring(year<1998?35:year<2012?45:53,-.01,0,-.01,e.capacity?0x292f39:0x9c968b);
  if(!e.capacity){
    if(year===1989){
      for(let i=-3;i<=3;i++)for(let k of [-1,1]){
        const p=[6*i,0,9*k];
        for(let j of [-1,1]){
          for(let l of [-1,1])m.rod(site(p,j*2.7,0,l*4),site(p,j*2.7,1.45,l*4),.09,0x655947);
          for(let y=.4;y<1.6;y+=.5){
            m.rod(site(p,-2.7,y,j*4),site(p,2.7,y,j*4),.09,0x796341);
            m.rod(site(p,j*2.7,y,-4),site(p,j*2.7,y,4),.09,0x796341);
          }
        }
      }
    }else{
      for(let i=0;i<30;i++)m.panel(polar(26,i*TAU/30),4.8,3.4,1,-i*TAU/30,0x9e9a90,1.7);
    }
    return;
  }
  const floor=new THREE.Mesh(m.plane,courtMap(m,year));floor.rotation.x=-Math.PI/2;
  floor.scale.set(32.7,19.25,1);m.inner.add(floor);
  for(let k of [-1,1]){
    hoop(m,k,year);
    for(let j=0;j<13;j++){
      const p=[k*(5.2+j*.64),0,10.43];
      m.panel(p,.58,.13,.54,Math.PI,0x405e8d,.45);m.panel(site(p,0,.79,.25),.56,.68,.11,0,0x162e54);
      for(let l of [-1,1])m.rod(site(p,.2*l,0,.17),site(p,.2*l,.56,.17),.043,0x98989b);
    }
    for(let j=-2;j<=2;j++){
      const b=[5.7*j,.50,10.48*k],a=k>0?Math.PI:0;
      if(k>0&&j!==0)continue;
      m.panel(b,5.7,1,.46,a,0x141923);
      m.sign(site(b,0,0,.239,a),5.65,.9,a,year===2019?'EUROLEAGUE':j%2?'VITORIA-GASTEIZ':year<1998?'TAUGRES':'BASKONIA','#fffcf4',j%2?'#1b3974':'#af2038');
    }
    for(let j of [-1,1])m.sign([16.84*k,.48,j*5.45],6.9,.95,-k*Math.PI/2,'B A S K O N I A','#fff8e4','#203456');
  }
  if(year>=1998)cube(m,year);
  else for(let j of [-1,1]){
    const p=[j*31.7,6.37,0];m.sign(p,6.5,1.84,-j*Math.PI/2,year===1996?'TAU  88  –  81  PAOK':'ARABA   00 : 00','#ffca62','#13171b');
  }
}
