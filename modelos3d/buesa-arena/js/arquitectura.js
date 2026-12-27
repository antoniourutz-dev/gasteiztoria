// Exterior y cubiertas. Las cotas de 2012 en adelante se han medido sobre la malla fotográfica de 2026 de geoEuskadi.
const TORRES=Array.from({length:12},(_,i)=>(i*30+15)*Math.PI/180);
const CORTEN=0x8a5b44,CHAPA=0xb3b9bb,PINTADO=0xd9d8d0,HORMIGON=0xb7b2a6;
function explanada(m,year){
  m.target(m.outer,'pavimento');
  const r=year>=2012?80:year>=1998?72:62,inner=36;
  if(year!==2011){
    m.ring(r,.012,inner,.012,0xc9c3b5,120);
    // Despiece radial de las losas.
    for(let i=0;i<60;i++){const a=i*TAU/60;m.quad(polar(r,a-.0009,.022),polar(r,a+.0009,.022),polar(56,a+.0009,.022),polar(56,a-.0009,.022),0x8c877b)}
    for(let k=0;k<3;k++)m.ring(r-k*7,.022,r-k*7-.14,.022,0x8c877b,120);
    m.ring(r+.25,.09,r,.09,0x9c978b,120);
  }else m.ring(76,.012,30,.012,0xb9ad99,90);
  m.flush();
}
/* Cubierta metálica de la antigua plaza: chapa nervada por fuera, cerchas radiales por dentro. */
function cupula(m,r=41.5,rise=12.4){
  const y=d=>rise*(1-(d/r)**2),n=96,rings=[4,10,16,22,28,34,r];
  m.target(m.dome,'liso');
  const ribs=LIGERO?96:192;
  for(let i=0;i<ribs;i++){
    const a=i*TAU/ribs,b=(i+1)*TAU/ribs,up=i%2;
    for(let j=0;j<rings.length-1;j++){
      const u=rings[j],v=rings[j+1],e=.13,h=(d,k)=>y(d)+.55+(k?e:0);
      const nor=(t,d)=>{const s=2*rise*d/r/r,q=Math.hypot(s,1);return[-sin(t+(up?.05:-.05))*s/q,1/q,cos(t+(up?.05:-.05))*s/q]};
      m.quad(polar(v,a,h(v,up)),polar(v,b,h(v,!up)),polar(u,b,h(u,!up)),polar(u,a,h(u,up)),0xe4e6e4,1,'liso',[nor(a,v),nor(b,v),nor(b,u),nor(a,u)]);
    }
  }
  m.ring(3.4,y(3)+1,0,y(0)+1.35,0xaeb4b4,48);m.ring(3.4,y(3)+.4,3.4,y(3)+1,0x4b5256,48);
  m.ring(r,.7,r,.1,0x9aa1a3,n);m.ring(r,.45,3,y(3)+.4,0x6f7a80,48,.9,'chapa');
  m.flush();
  m.target(m.dome,'acero');const N=36,C=9,t=1.55;
  for(let i=0;i<N;i++){
    const a=TAU*i/N,b=TAU*(i+1)/N;
    for(let j=0;j<C;j++){
      const u=mix(3,r-.6,j/C),v=mix(3,r-.6,(j+1)/C),p=polar(u,a,y(u)),q=polar(v,a,y(v)),k=polar(u,a,y(u)-t),o=polar(v,a,y(v)-t);
      m.rod(k,o,i%3?.11:.2,0xa9aeb0);m.rod(p,q,.13,0x9aa1a5);m.rod(j%2?k:p,j%2?q:o,.075,0x959da1);
      m.rod(o,polar(v,b,y(v)-t),.09,0x959da1);m.rod(p,polar(v,b,y(v)),.07,0x8f979b);
    }
  }
  m.flush();
}
/* Cubierta de 2012: malla espacial de tubos sobre un anillo apoyado en las doce torres. */
function malla(m){
  const R=51.5,s=LIGERO?7.4:5.7,low=d=>25.7+3.1*(1-(d/R)**2),top=()=>30.65,col=0xb4a996;
  m.target(m.lid,'chapa');
  const up=d=>32.6-1.45*Math.min(1,d/48);
  m.ring(57.2,30.95,0,30.95,0x73838c,72,.8);
  const nodes=new Map(),key=(i,j)=>i+','+j,point=(i,j)=>[(i+j*.5)*s,j*s*.866];
  for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const [x,z]=point(i,j),d=Math.hypot(x,z);if(d<R)nodes.set(key(i,j),[x,low(d),z])}
  const caps=[];
  for(const [k,p] of nodes){
    const [i,j]=k.split(',').map(Number);caps.push(p);
    for(const [a,b] of [[1,0],[0,1],[-1,1]]){
      const q=nodes.get(key(i+a,j+b));if(!q)continue;
      m.rod(p,q,.17,col);m.rod([p[0]+s*.5,top(),p[2]+s*.289],[q[0]+s*.5,top(),q[2]+s*.289],.13,col,'acero');
    }
    const c=[p[0]+s*.5,top(),p[2]+s*.289];
    m.rod(p,c,.105,col);m.rod(p,[p[0]-s*.5,top(),p[2]+s*.289],.105,col);m.rod(p,[p[0],top(),p[2]-s*.577],.105,col);
  }
  for(const p of caps)m.panel(p,.36,.36,.36,.4,0x9d9482,0,'acero');
  // Pasarelas circulares con instalaciones.
  for(const r of [21,42]){
    for(let i=0;i<72;i++){
      const a=i*TAU/72,b=a+TAU/72,y=low(r)+.75;
      for(const [d,h,w] of [[0,0,.13],[.8,0,.13],[.8,1,.05],[0,1,.05]])m.rod(polar(r+d,a,y+h),polar(r+d,b,y+h),w,0x8f8878);
      m.quad(polar(r,a,y),polar(r,b,y),polar(r+.8,b,y),polar(r+.8,a,y),0x5d5b55,1,'chapa');
    }
    m.ring(r+1.5,low(r)+1.4,r+1.5,low(r)+1.9,0x8e9497,72,1,'acero');
  }
  // Anillo de borde.
  for(let i=0;i<72;i++){
    const a=i*TAU/72,b=a+TAU/72;
    for(const [r,y,w] of [[51.6,25.6,.42],[51.6,29.9,.36],[48.9,27.4,.3]])m.rod(polar(r,a,y),polar(r,b,y),w,0xb9b5a8);
    m.rod(polar(51.6,i%2?a:b,25.6),polar(51.6,i%2?b:a,29.9),.17,0xb9b5a8);m.rod(polar(51.6,a,25.6),polar(48.9,a,27.4),.13,0xb9b5a8);
  }
  for(const a of TORRES)for(const [x,r] of [[-6,47],[6,47],[-3,42.5],[3,42.5]]){
    const foot=polar(47.4,a,20.6);m.rod(foot,site(polar(r,a,low(r)),x,0,0,-a),.3,0xa39a88);
  }
  m.flush();
  /* Cubierta exterior con las placas solares de cada época. */
  m.target(m.lid,'liso');
  m.ring(57.2,up(57)-.05,30,up(30),0xe9e8e2,120,1,'liso',true);m.ring(30,up(30),0,up(0),0xe9e8e2,90,1,'liso',true);
  m.ring(57.4,32.1,57.4,31,0xd6d5ce,120);
  for(let i=0;i<24;i++){
    const a=i*2.39996,r=1.6+2*Math.sqrt(i)*1.02,p=polar(r,a,up(r)+.28);
    m.panel(p,1.35,.5,1.2,i*1.7,0xc9cdca);m.panel(site(p,0,.27),1.15,.05,1,i*1.7,0x8fa3ab,0,'cristalera');
  }
  const y=m.e.year,dense=y>=2026,[a0,a1,dx,dz,w,d]=dense?[29.5,48.6,2.06,1.72,1.96,1.62]:[15.5,47.5,3.1,2.3,2.95,1.05];
  for(let j=-30;j<=30;j++)for(let i=-26;i<=26;i++){
    const x=(i+.5)*dx,z=(j+.5)*dz,[X,Z]=enNorte(x,z),r=Math.hypot(x,z);
    if(r<a0||r>a1||Math.abs(x)<1.1||dense&&Math.abs(z)<.9)continue;
    m.blocks.has('cristalera')||m.blocks.set('cristalera',[]);
    m.blocks.get('cristalera').push([[X,up(r)+.3,Z],[w,.05,d],GIRO,0x15233c,1,dense?.04:.16]);
  }
  m.flush();
}
/* Focos de la pista: 54 proyectores LED desde 2018; antes, la misma corona con lámparas de descarga. */
function focos(m,high,radius,count){
  m.target(m.rig,'acero');
  const spots=[],led=m.e.year>=2019,disc=document.createElement('canvas');disc.width=disc.height=64;
  const g=disc.getContext('2d'),f=g.createRadialGradient(32,32,2,32,32,31);
  for(const [x,c] of [[0,'#fff'],[.75,'#fffdf6'],[.95,'#8b8f94'],[1,'#3a3d40']])f.addColorStop(x,c);g.fillStyle=f;g.fillRect(0,0,64,64);
  const mat=m.texture(disc,led?14:11,{side:THREE.FrontSide}),lens=new THREE.InstancedMesh(m.plane,mat,count);
  const o=new THREE.Object3D();m.assets.add(lens);
  for(let i=0;i<count;i++){
    const cluster=Math.floor(i/(count/12)),a=(cluster+.5+((i%(count/12))/(count/12)-.45)*.86)*TAU/12+TAU/24,p=polar(radius,a,high);
    m.rod(p,site(p,0,1.5),.07,0x6a6d6f);m.panel(site(p,0,.18),.6,.42,.42,-a,0x25282c);
    o.position.fromArray(site(p,0,-.06,-.28,-a));o.lookAt(...polar(5,a+(i%2?1.2:-1.2)));o.scale.set(.58,.42,1);o.updateMatrix();lens.setMatrixAt(i,o.matrix);
    m.rod(polar(radius,a-.045,high+1.5),polar(radius,a+.045,high+1.5),.12,0x6a6d6f);
  }
  lens.frustumCulled=false;m.rig.add(lens);m.lens=mat;m.flush();
  // Haces visibles durante la presentación de los equipos.
  const cone=new THREE.CylinderGeometry(.35,3.4,1,24,1,true);cone.translate(0,-.5,0);cone.rotateX(-Math.PI/2);m.assets.add(cone);
  const beam=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:{c:{value:new THREE.Color()}},
    vertexShader:'varying float k;varying vec3 n,v;void main(){k=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying float k;varying vec3 n,v;uniform vec3 c;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*pow(e,2.2)*(.05+.95*k*k)*.34,1.);}'});
  m.assets.add(beam);m.beams=new THREE.Group();
  for(let i=0;i<12;i++){
    const mt=beam.clone();mt.uniforms.c.value.setHex([0x4468ff,0xffffff,0xff2c4c][i%3]).multiplyScalar(i%3===1?.7:1.6);m.assets.add(mt);
    const b=new THREE.Mesh(cone,mt),a=(i+.5)*TAU/12,from=polar(radius,a,high),to=polar(i%3===1?1.5:11,a+(i%2?.9:-.9),0);
    b.position.fromArray(from);b.lookAt(...to);b.scale.set(1,1,Math.hypot(from[0]-to[0],high,from[2]-to[2]));m.beams.add(b);
  }
  m.beams.visible=false;m.rig.add(m.beams);
}
function roof(m,epoch){
  const modern=epoch.year>=2012,big=epoch.year>=1998,works=epoch.year===2011;
  cupula(m);const high=big?18.5:7.7;m.dome.position.y=high;
  if(modern||works){
    /* Los 36 apoyos que sostienen hoy la cúpula en el aparcamiento. */
    m.target(m.north,'hormigon');const c=[213.1,0,13.4];
    for(let i=0;i<36;i++){const p=polar(39.5,TAU*i/36);m.rod(site(p,c[0],0,c[2]),site(p,c[0],10,c[2]),.95,0xcfcabd,'hormigon')}
    const move=q=>site(q,c[0],0,c[2]);
    for(let i=0;i<72;i++){
      const a=TAU*i/72,b=TAU*(i+1)/72;
      for(const [r,y,s,z] of [[44.8,10.9,38,10.9],[44.8,10,44.8,10.9],[44.8,10,38,10]])m.quad(move(polar(r,a,y)),move(polar(r,b,y)),move(polar(s,b,z)),move(polar(s,a,z)),0xd3cfc4);
      m.rod(move(polar(40,a,10.9)),move(polar(41.4,i%2?a:b,13.9)),.16,0x7d858a);
    }
    m.flush();
  }
  if(modern){malla(m);focos(m,26.4,43,54)}
  else if(!works){
    m.target(m.lid,'liso');
    if(big){m.ring(41.5,18.5,47.4,18.2,0xa9afb0,96);m.ring(41.8,18.3,41.8,17,0x4b5358,96)}
    m.flush();focos(m,big?17.8:9.6,big?26:20,big?48:36);
  }
}
/* 2012 en adelante: doce tambores de chapa entre las torres de acero corten. */
function tambores(m,epoch){
  const year=epoch.year,edge=5*Math.PI/180;
  for(let i=0;i<12;i++){
    const mid=i*TAU/12,a=mid-TAU/24+edge,b=mid+TAU/24-edge,n=10,ang=k=>mix(a,b,k/n);
    m.target(m.outer,'panel');
    m.ring(65.5,18,65.5,32.05,CHAPA,n,1,'panel',true,a,b);
    for(const s of [a,b]){
      m.quad(polar(65.5,s,14.2),polar(56.4,s,14.2),polar(56.4,s,32.05),polar(65.5,s,32.05),CHAPA,.97);
      m.quad(polar(65.5,s,14.2),polar(65.5,s+(s===a?.007:-.007),14.2),polar(65.5,s+(s===a?.007:-.007),18),polar(65.5,s,18),CHAPA);
    }
    m.ring(65.5,32.05,65.1,32.05,0xc9ccca,n,1,'liso',false,a,b);m.ring(65.1,32.05,65.1,31.4,0xc9ccca,n,1,'liso',false,a,b);
    m.ring(65.1,31.4,57,31.2,0xdedcd4,n,1,'pavimento',false,a,b);m.ring(65.5,18,64.4,18,0x868c8f,n,1,'liso',false,a,b);
    // Galería acristalada bajo el tambor.
    m.ring(64.4,14.4,64.4,18,0x6c7f8a,n*2,1,'cristalera',false,a+.012,b-.012);
    for(let k=0;k<=n;k++){const p=polar(64.5,ang(k),14.4);m.rod(p,site(p,0,3.6),k%5?.07:.34,k%5?0x8d9698:0xcfccc2,'blanco')}
    m.ring(64.55,15.5,64.55,15.58,0xb9bfc0,n,1,'acero',false,a,b);m.ring(64.55,17,64.55,17.06,0xb9bfc0,n,1,'acero',false,a,b);
    // Losa blanca, soportes y muro interior.
    m.ring(65.7,13.35,65.7,14.4,PINTADO,n,1,'hormigon',false,a,b);m.ring(65.7,14.4,64.3,14.4,PINTADO,n,1,'hormigon',false,a,b);
    m.ring(65.7,13.35,57,13.35,0xa8a69f,n,1,'hormigon',false,a,b);
    for(const k of [.045,.35,.65,.955]){const p=polar(64.7,mix(a,b,k));m.rod(p,site(p,0,13.4),.92,PINTADO,'hormigon')}
    m.ring(59.4,3.7,59.4,13.35,0x9da4a7,n,1,'chapa',false,mid-TAU/24,mid+TAU/24);
    m.ring(59.4,3.7,56.4,3.7,0x8c8b86,n,1,'hormigon',false,mid-TAU/24,mid+TAU/24);
    // El vestíbulo de la puerta 1 lleva su propia fachada de vidrio transparente.
    if(i)m.ring(56.4,0,56.4,3.7,0x5d6d76,n*2,1,'cristalera',false,mid-TAU/24,mid+TAU/24);
    else for(const s of [-1,1])m.ring(56.4,0,56.4,3.7,0x5d6d76,3,1,'cristalera',false,s*VESTIBULO.a,s*TAU/24);
    for(let k=0;k<=8;k++){if(!i&&k===6)continue;const p=polar(57,mix(a,b,k/8));m.rod(p,site(p,0,3.7),k%2?.12:.6,k%2?0x747c80:PINTADO,'hormigon')}
    /* Rótulos. Los números son los que lleva hoy la chapa. */
    const num=String(i+1),font=(g,s)=>g.font='700 '+s+'px "DM Sans",Arial,sans-serif';
    const skin=new THREE.CylinderGeometry(65.56,65.56,1,12,1,true,-(b-a)/2*.985,(b-a)*.985);m.assets.add(skin);
    const cv=document.createElement('canvas');cv.width=year>=2020?1024:1536;cv.height=cv.width*13.6/22.2|0;const g=cv.getContext('2d'),W=cv.width,H=cv.height;
    if(year===2019){
      const k=g.createLinearGradient(0,0,W,H);k.addColorStop(0,i%2?'#e2512a':'#17223b');k.addColorStop(1,i%2?'#8f1f1c':'#4b1b52');g.fillStyle=k;g.fillRect(0,0,W,H);
      g.globalAlpha=.16;g.strokeStyle='#fff';g.lineWidth=9;for(let q=-6;q<22;q++){g.beginPath();g.moveTo(q*110,H);g.bezierCurveTo(q*110+200,H*.6,q*110+100,H*.4,q*110+420,0);g.stroke()}g.globalAlpha=1;
      g.fillStyle='#fff';g.textAlign='center';font(g,H*.2);g.fillText('FINAL FOUR',W/2,H*.47,W*.86);font(g,H*.1);g.fillText('VITORIA-GASTEIZ 2019',W/2,H*.64,W*.86);font(g,H*.06);g.fillText('17 · 19  MAIATZA / MAYO',W/2,H*.77);
    }else if(year<2019){
      const blue=i%2;g.fillStyle=blue?'#16305e':'#a01c33';g.fillRect(0,0,W,H);g.fillStyle=blue?'#a01c33':'#16305e';g.beginPath();g.moveTo(0,H);g.lineTo(W*.45,H);g.lineTo(W*.72,0);g.lineTo(W*.55,0);g.lineTo(0,H*.84);g.fill();
      g.fillStyle='#fff';g.textAlign='center';font(g,H*.24);g.fillText('BASKONIA',W/2,H*.55,W*.86);font(g,H*.085);g.fillText('FERNANDO BUESA ARENA',W/2,H*.73,W*.86);
    }else{
      g.fillStyle='#d8cf6d';g.textAlign='right';font(g,H*.42);g.fillText(num,W*.965,H*.955);
      if(i%2){g.fillStyle='#454b50';g.textAlign='left';font(g,H*.095);g.fillText('Buesa',W*.07,H*.83);g.fillText('arena',W*.07,H*.93);
        g.strokeStyle='#a8683f';g.lineWidth=H*.012;for(const s of [-1,0,1]){g.beginPath();g.ellipse(W*.125,H*.64,H*.07-Math.abs(s)*H*.03,H*.07,s*.5,0,TAU);g.stroke()}}
      else{g.fillStyle='#e6e8e6';g.textAlign='left';font(g,H*.043);g.fillText('Arabako Foru Aldundia',W*.03,H*.5);g.fillText('Diputación Foral de Álava',W*.03,H*.56)}
    }
    const map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;map.anisotropy=8;
    const ad=new THREE.MeshStandardMaterial({map,transparent:year>=2020,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2});m.assets.add(map);m.assets.add(ad);
    const sheet=new THREE.Mesh(skin,ad);sheet.scale.y=13.6;sheet.position.y=25.05;sheet.rotation.y=-mid;sheet.receiveShadow=true;m.outer.add(sheet);
    if(i===0){
      // Acceso principal: el pórtico que se ve al sur en la ortofoto.
      for(const x of [-8.6,-.4])m.solid([x,0,69.5],1.3,3.9,8,0,0xb9b4a8,'hormigon');m.solid([-4.5,3.35,69.5],9.5,.55,8,0,0xb9b4a8,'hormigon');
      for(const x of [-7.2,-1.8])m.quad([x-.72,.05,73.4],[x+.72,.05,73.4],[x+.72,3.2,73.4],[x-.72,3.2,73.4],0xa9c6d2,1,'vidrio');
      for(const x of [-7.9,-6.48,-2.52,-1.1])m.rod([x,0,73.4],[x,3.35,73.4],.09,0x3b4248);
      // Hojas abiertas hacia dentro.
      for(const [x,a] of [[-6.4,-1.35],[-2.6,1.35]]){const q=site([x,0,73.3],0,1.55,-.9,a*.12);m.panel(q,.05,3,1.7,a*.12,0xa9c6d2,0,'vidrio');m.panel(site(q,0,-.4,-.6),.12,.7,.04,0,0xd0d4d6)}
      m.solid([-4.5,3.9,69.8],11,.55,9.6,0,0xcac5b8,'hormigon');
      m.sign([-4.5,3.52,73.62],8.6,.6,0,t('ACCESO PRINCIPAL','SARRERA NAGUSIA'),'#f4f0e2','#4a5054');
    }
    m.flush();
  }
}
function torres(m,epoch){
  const works=epoch.year===2011,width=y=>y<33?4.4:mix(4.4,2.6,(y-33)/15.4);
  TORRES.forEach((a,i)=>{
    m.target(m.outer,'corten');
    // Perfil medido: vuela hacia fuera, con el escalón interior cerca de la punta.
    const profile=[[58,17.4],[58.6,27],[60.6,33],[64,48.4],[63.1,48.4],[60.6,45.4],[60.2,44.6],[56.9,44.2],[51.7,32],[47,20.6],[47,17.4]];
    m.fin(works&&i%4===2?profile.slice(0,3).concat([[56,33],[51.7,32],[47,20.6],[47,17.4]]):profile,a,width,CORTEN,'corten');
    m.rod(polar(57,a,43.6),site(polar(44,a,32),0,0,0),.09,0x767c7e);
    // Núcleo de hormigón.
    m.target(m.outer,'hormigon');m.solid(polar(53,a),4.6,17.4,11,-a,HORMIGON);
    if(works){m.flush();return}
    // Caja de escaleras: celosía galvanizada sobre un zócalo de hormigón.
    const face=-a,p=polar(59.7,a);
    for(let f=0;f<6;f++)m.solid(site(p,0,4.4+f*2.18),8.6,2.02,.16,face,f%2?0x99a29f:0xa5adaa,'chapa',f===5?.92:1);
    for(const s of [-4.3,4.3])m.solid(site(polar(57.5,a),s,4.4,0,face),.2,13.1,4.6,face,0x8c9391,'chapa');
    m.quad(site(p,-4.4,17.5,.1,face),site(p,4.4,17.5,.1,face),site(p,4.4,17.5,-3,face),site(p,-4.4,17.5,-3,face),0x9aa09d,1,'liso');
    for(let f=0;f<=6;f++)m.panel(site(p,0,4.35+f*2.18,.12,face),8.7,.14,.12,face,0x6f7775);
    m.solid(polar(62.2,a),9.9,4.35,5.6,face,0xb4b0a6,'hormigon');m.solid(site(polar(62.2,a),0,4.35),10.2,.22,6,face,0xc5c1b6,'hormigon');
    const front=site(polar(65.02,a),0,0,.03,face);
    for(const s of [-3.1,-1.05,1.05,3.1]){m.panel(site(front,s,0,0,face),1.92,2.7,.07,face,0x6f797b,1.36,'chapa');m.panel(site(front,s*.92,0,.06,face),.05,1,.05,face,0xd5d8d8,1.2)}
    m.sign(site(front,0,3.52,.05,face),1.15,1.05,face,String((i+1)%12+1),'#f3e9a4','#2d3133');
    m.flush();
  });
}
/* 1998-2010: bandas de chapa entre doce parejas de pantallas de hormigón. Cotas estimadas sobre la fotografía. */
function araba(m,epoch){
  m.target(m.outer,'chapa');
  m.ring(47.4,13.4,47.4,18.6,0xc7cccd,120,1,'chapa');m.ring(47.4,18.6,46.6,18.6,0xa7adae,120,1,'liso');m.ring(47.4,13.4,44,13.4,0x6a6f72,120,1,'hormigon');
  m.ring(44,10.4,44,13.4,0x33424c,120,1,'cristalera');
  m.ring(46.4,6.6,46.4,10.4,0xc2c8ca,120,1,'chapa');m.ring(46.4,10.4,44,10.4,0x8b8f90,120,1,'hormigon');
  m.ring(45.6,3.5,45.6,6.6,0x9db1c1,120,1,'panel');m.ring(45.6,0,45.6,3.5,0xaaa79d,120,1,'hormigon');
  for(let i=0;i<72;i++){
    const a=(i+.5)*TAU/72,p=polar(45.7,a);
    if(i%6>0&&i%6<5)m.panel(p,.62,1.3,.1,-a,0x27343e,4.9,'cristalera');
    if(i%3===0){const q=polar(45.4,a,10.4);m.rod(q,site(q,0,3),.42,HORMIGON,'hormigon')}
  }
  m.flush();
  TORRES.forEach((a,i)=>{
    const face=-a;m.target(m.outer,'hormigon');
    for(const s of [-2.6,2.6])m.fin([[44,0],[54.6,0],[54.6,21.6],[49.4,26.6],[44,24.6]],a,()=>.62,HORMIGON,'hormigon',1,s);
    // Entre pantallas: ventanas, lona del equipo y apoyo de la cúpula.
    const p=polar(51.4,a);
    m.quad(site(p,-2.3,7.4,0,face),site(p,2.3,7.4,0,face),site(p,2.3,18,0,face),site(p,-2.3,18,0,face),0xb9bdbb,1,'panel');
    for(const s of [-1.1,1.1])m.panel(site(p,s,16,.08,face),1.9,2.6,.08,face,0x2d3b46,0,'cristalera');
    const tau=epoch.year<2010;
    m.sign(site(p,0,11.8,.12,face),4.2,5,face,tau?'TAU\nCERÁMICA\nBASKONIA':'BASKONIA',i%2?'#ffffff':'#c2203b',i%2?'#b7203a':'#f3f1ec');
    for(const s of [-2.2,2.2]){m.rod(site(polar(50,a,19),s,0,0,face),site(polar(42,a,19.4),s*.5,0,0,face),.24,0x4d5559);m.rod(site(polar(50,a,22),s,0,0,face),site(polar(42,a,19.4),s*.5,0,0,face),.2,0x4d5559)}
    m.rod(site(polar(50,a,22),-2.2,0,0,face),site(polar(50,a,19),2.2,0,0,face),.16,0x4d5559);
    m.sign(site(polar(54.64,a),2.6,8.8,0,face),.5,1.6,face,String((i+1)%12+1),'#d8b92f','#a9a498');
    // Escalera exterior de dos tramos y bajante.
    m.solid(site(polar(57.4,a),0,7.1,0,face),10.6,.32,5,face,0xaaa69a,'hormigon');
    for(const s of [-1,1]){
      m.solid(site(polar(57.4,a),s*3.3,0,-.6,face),.8,7.1,.8,face,HORMIGON,'hormigon');
      for(let k=0;k<20;k++)m.panel(site(polar(57.6,a),s*(5.5+k*.3),7-k*.35,1,face),.32,.34,2.1,face,0xb3aea2,-.1,'hormigon');
      m.rail(site(polar(57.6,a),s*5.3,7.4,2.05,face),site(polar(57.6,a),s*11.5,.35,2.05,face));
    }
    m.rail(site(polar(59.8,a),-5.2,7.42,0,face),site(polar(59.8,a),5.2,7.42,0,face));
    m.rod(site(polar(50.5,a),-4.2,0,0,face),site(polar(50.5,a),-4.2,17.4,0,face),.78,0xc9cfd1);
    m.rod(site(polar(50.5,a),-4.2,17.3,0,face),site(polar(46.5,a),-4.2,18.4,0,face),.78,0xc9cfd1);
    m.flush();
  });
  /* Pórtico de entrada. */
  m.target(m.outer,'hormigon');
  m.solid([0,3.9,57],25,.7,8.4,0,0xb1ab9e);m.quad([-12.5,3.9,61.2],[12.5,3.9,61.2],[14,5,62.4],[-14,5,62.4],0xb8b2a5);
  for(const x of [-12,12])m.solid([x,0,57],.6,3.9,8,0,HORMIGON);
  m.solid([0,0,59.4],6.2,3.9,.6,0,HORMIGON);m.solid([-1.4,4.4,57.4],4.3,7.4,.8,0,HORMIGON);
  m.quad([3.3,0,60],[11.6,0,60],[11.6,3.1,60],[3.3,3.1,60],0xa03a28,1,'panel');m.quad([-11.6,0,60],[-3.3,0,60],[-3.3,3.4,60],[-11.6,3.4,60],0x3a4a52,1,'cristalera');
  m.sign([1.6,9.9,58.1],13.6,1.35,0,epoch.year<2000?'PABELLÓN ARABA':'FERNANDO BUESA ARENA','#1d3f7c','#c5ccd4');
  m.flush();
}
/* 1989-1997: la plaza del ganado, con la cúpula posada a 7,63 m. */
function feria(m,epoch){
  m.target(m.outer,'hormigon');
  m.ring(45,6.7,45,7.7,0xc4bfb2,96);m.ring(45,7.7,40,7.7,0xc4bfb2,96);m.ring(45,6.7,37,6.7,0xa19c90,96);
  for(let i=0;i<36;i++){const p=polar(39.5,i*TAU/36);m.rod(p,site(p,0,6.8),.95,HORMIGON,'hormigon')}
  if(epoch.capacity){
    m.ring(41.2,0,41.2,1.2,HORMIGON,96);m.ring(41,1.2,41,5.2,0x8fa7b4,96,1,'chapa');m.ring(41,5.2,41,6.7,0x2f3d46,96,1,'cristalera');
    for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
      const p=polar(43.5,a);m.solid(site(p,0,3,0,-a),11,.4,6,-a,0xb7b1a4);for(const s of [-5,5])m.solid(site(p,s,0,2.5,-a),.5,3,.5,-a,HORMIGON);
      m.sign(site(polar(46.6,a),0,3.75,0,-a),10,1.1,-a,'PABELLÓN ARABA','#ffffff','#274c86');
      m.quad(site(p,-4.6,0,-2.1,-a),site(p,4.6,0,-2.1,-a),site(p,4.6,2.8,-2.1,-a),site(p,-4.6,2.8,-2.1,-a),0x35454e,1,'cristalera');
    }
  }
  m.flush();
}
/* 2011: la estructura nueva a medio montar, como en el vuelo de ese verano. */
function obra(m){
  for(let i=0;i<12;i++){
    const mid=i*TAU/12,a=mid-TAU/24+.09,b=mid+TAU/24-.09;m.target(m.outer,'hormigon');
    for(const [r,y] of [[65.5,14],[57,7.5]]){m.ring(r,y,46,y,0xbab4a7,8,1,'hormigon',false,a,b);m.ring(r,y-.7,r,y,0xbab4a7,8,1,'hormigon',false,a,b);m.ring(r,y-.7,46,y-.7,0x8f8a80,8,1,'hormigon',false,a,b)}
    for(const k of [.05,.35,.65,.95]){const p=polar(64.6,mix(a,b,k));m.rod(p,site(p,0,13.4),.9,HORMIGON,'hormigon')}
    if(i%3)for(let k=0;k<7;k++){const q=mix(a,b,k/6),p=polar(65,q,14);m.rod(p,site(p,0,17.5),.22,0x9c5a3a);m.rod(site(p,0,17.5),polar(56,q,31),.2,0x9c5a3a);if(k<6)m.rod(site(p,0,17.5),polar(65,mix(a,b,(k+1)/6),31.5),.12,0x9c5a3a)}
    m.flush();
  }
  // Anillo y malla sin chapa.
  m.target(m.outer,'acero');const R=40;
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=a+TAU/48;
    for(let j=0;j<8;j++){const u=mix(2,R,j/8),v=mix(2,R,(j+1)/8),h=d=>31.5-2.4*(d/R)**2;
      m.rod(polar(u,a,h(u)),polar(v,a,h(v)),.12,0xa39a88);m.rod(polar(v,a,h(v)),polar(v,b,h(v)),.12,0xa39a88);m.rod(polar(u,a,h(u)),polar(v,b,h(v)),.08,0xa39a88)}
    m.rod(polar(R,a,27.4),polar(R,b,27.4),.36,0xa39a88);m.rod(polar(R,a,27.4),polar(R,a,29.1),.16,0xa39a88);
  }
  for(let i=0;i<4;i++){
    // Grúas torre.
    const a=i*TAU/4+.5,p=polar(78,a),top=62;
    for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.rod(site(p,x,0,z),site(p,x,top,z),.17,0xd9a21c);
    for(let y=0;y<top;y+=3)for(const [x,z,X,Z] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])m.rod(site(p,x,y,z),site(p,X,y+3,Z),.08,0xd9a21c);
    const dir=-a+i*.7,e=x=>site(p,x,top,0,dir);
    for(const z of [-.7,.7])m.rod(site(p,-16,top,z,dir),site(p,52,top,z,dir),.15,0xd9a21c);
    m.rod(site(p,-16,top+1.6,0,dir),site(p,50,top+1.6,0,dir),.13,0xd9a21c);
    for(let x=-16;x<50;x+=3)m.rod(e(x),site(p,x+1.5,top+1.6,0,dir),.07,0xd9a21c);
    m.rod(site(p,0,top+8),e(38),.07,0x5c5c5c);m.rod(site(p,0,top+8),e(-14),.07,0x5c5c5c);m.rod(site(p,0,top),site(p,0,top+8),.4,0xd9a21c);
    m.solid(site(p,-14,top-2.6,0,dir),3,2.6,1.6,dir,0x8c8a84,'hormigon');m.rod(e(34),site(e(34),0,-22),.05,0x333333);
  }
  m.flush();
}
function shell(m,epoch){
  explanada(m,epoch.year);
  if(epoch.year>=2012){tambores(m,epoch);torres(m,epoch)}
  else if(epoch.year===2011){torres(m,epoch);obra(m)}
  else if(epoch.year>=1998)araba(m,epoch);
  else feria(m,epoch);
}
