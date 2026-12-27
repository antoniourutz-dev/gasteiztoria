// El modelo usa Three r147 del propio sitio. Una unidad equivale a un metro.
class Building{
  constructor(epoch){
    this.e=epoch;
    this.root=new THREE.Group();
    this.inner=new THREE.Group();this.outer=new THREE.Group();this.lid=new THREE.Group();
    this.dome=new THREE.Group();this.public=new THREE.Group();
    this.root.add(this.inner,this.outer,this.lid,this.dome);
    this.inner.add(this.public);
    this.mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    this.viewerMat=this.mat.clone();
    this.viewerMat.onBeforeCompile=shader=>{
      // El observador sustituye a la persona de su asiento.
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nif (length((modelViewMatrix * instanceMatrix[3]).xyz) < 1.03) gl_Position = vec4(2.,2.,2.,1.);');
    };
    this.assets=new Set([this.mat,this.viewerMat]);this.labels=new Map();this.seed=2399;
    this.geos={box:new THREE.BoxGeometry(),beam:new THREE.CylinderGeometry(.5,.5,1,6,1,true),
      back:new THREE.BoxGeometry(1,1,1,2,2,1),body:new THREE.CylinderGeometry(.51,.36,1,6),
      head:new THREE.SphereGeometry(.5,6,4)};
    for(const [kind,g] of Object.entries(this.geos)){
      this.assets.add(g);
      const n=g.attributes.normal,p=g.attributes.position,arr=[];
      for(let i=0;i<n.count;i++){
        const x=p.getX(i),y=p.getY(i);
        if(kind==='back'){
          if(y>0)p.setY(i,y-.22*x*x);
          p.setZ(i,p.getZ(i)+1.4*x*x);
        }
        let k=.78+.19*n.getY(i)+.08*n.getX(i)-.03*n.getZ(i);
        if(kind==='back')k+=.23*y;
        if(kind==='head'&&(y>.24||p.getZ(i)<-.15))k*=.32;
        arr.push(k,k,k);
      }
      g.setAttribute('color',new THREE.Float32BufferAttribute(arr,3));
    }
    this.tmp=new THREE.Object3D();this.clr=new THREE.Color();
    this.plane=new THREE.PlaneGeometry(1,1);this.assets.add(this.plane);
    this.target(this.inner);
  }
  rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
  target(group){this.group=group;this.pos=[];this.colors=[];this.blocks=[];this.rods=[]}
  flush(){
    if(this.pos.length){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
      this.assets.add(g);this.group.add(new THREE.Mesh(g,this.mat));
    }
    if(this.blocks.length){
      const b=this.instances('box',this.blocks.length);this.blocks.forEach((v,i)=>this.put(b,i,...v));
    }
    if(this.rods.length){
      const b=this.instances('beam',this.rods.length),up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3();
      this.rods.forEach(([a,z,d,c],i)=>{
        dir.fromArray(z).sub(new THREE.Vector3(...a));let o=this.tmp;
        o.position.fromArray(between(a,z,.5));o.scale.set(d,dir.length(),d);
        o.quaternion.setFromUnitVectors(up,dir.normalize());o.updateMatrix();
        b.setMatrixAt(i,o.matrix);b.setColorAt(i,this.clr.setHex(c));
      });
    }
  }
  instances(kind,n,fan=false){
    const b=new THREE.InstancedMesh(this.geos[kind],fan?this.viewerMat:this.mat,n);
    b.frustumCulled=false;(fan?this.public:this.group).add(b);this.assets.add(b);return b;
  }
  put(b,i,p,size,angle,col,k=1,tilt=0){
    let o=this.tmp;o.position.fromArray(p);o.rotation.set(tilt,angle,0,'YXZ');
    o.scale.fromArray(size);o.updateMatrix();
    b.setMatrixAt(i,o.matrix);b.setColorAt(i,this.clr.setHex(col).multiplyScalar(k));
  }
  quad(a,b,c,d,col,shade=1){
    const rgb=this.clr.setHex(col).multiplyScalar(shade);
    for(const v of [a,b,c,a,c,d]){this.pos.push(...v);this.colors.push(rgb.r,rgb.g,rgb.b)}
  }
  panel(p,w,h,d,a,col,y=0){this.blocks.push([site(p,0,y),[w,h,d],a,col])}
  rod(a,b,d,c){this.rods.push([a,b,d,c])}
  texture(canvas){
    const map=new THREE.CanvasTexture(canvas);map.anisotropy=4;
    const mat=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});this.assets.add(mat);this.assets.add(map);
    return mat;
  }
  sign(p,w,h,a,label,fg,bg){
    const key=[label,fg,bg].join('/');
    if(!this.labels.has(key)){
      const cv=document.createElement('canvas');cv.width=w/h>3?512:256;cv.height=128;
      const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,128);
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 83px Arial,sans-serif';
      ctx.fillText(label,cv.width/2,69,cv.width*.91);this.labels.set(key,this.texture(cv));
    }
    const mesh=new THREE.Mesh(this.plane,this.labels.get(key));mesh.position.fromArray(p);
    mesh.scale.set(w,h,1);mesh.rotation.y=a;this.group.add(mesh);
  }
  ring(r,y,r2,y2,c,n=96,shade=0){
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n;
      this.quad(polar(r,a,y),polar(r,b,y),polar(r2,b,y2),polar(r2,a,y2),c,1-shade*(1+sin(a+.65))*.5);
    }
  }
  dispose(){this.assets.forEach(a=>a.dispose());this.root.clear()}
}
function canopy(m,r,high,modern){
  // Cerchas de canto variable, anillos de arriostramiento y pasarelas.
  const height=d=>high+(modern?0:11.85*(1-(d/r)**2));
  const truss=modern?2.45:1.04, n=modern?48:36, count=modern?12:9;
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    for(let j=0;j<count;j++){
      const u=mix(3,r,j/count),v=mix(3,r,(j+1)/count);
      const x=height(u),y=height(v),p=polar(u,a,x),q=polar(v,a,y),t=polar(v,b,y);
      m.quad(p,q,t,polar(u,b,x),modern?0x4d5865:0x797e82,.82+.16*u/r+.05*cos(a*3));
      const l=polar(u,a,x-truss),k=polar(v,a,y-truss);
      m.rod(l,k,i%4?.108:.285,0xa0a8ac);
      m.rod(j%2?l:p,j%2?q:k,.083,0x939ca3);
      m.rod(l,polar(u,b,x-truss),.086,0x919ca5);
      if(modern){m.rod(l,t,.076,0xa6b1b8);m.rod(k,polar(u,b,x),.064,0x97a4ad)}
      if(!modern){
        m.quad(site(p,0,.115),site(q,0,.115),site(t,0,.115),polar(u,b,x+.115),0xd3dadf,.94+.08*cos(a));
        for(let l=0;l<3;l++){
          const ang=mix(a,b,l/3);
          m.rod(polar(u,ang,x+.13),polar(v,ang,y+.13),.078,0x8c979e);
        }
      }
    }
  }
  m.ring(3.1,height(3)+.26,0,height(3)+.26,0x84949c);
  if(!modern)m.ring(r,high-truss,r,high,0x78838b);
}
function roof(m,epoch){
  const modern=epoch.year>=2012,works=epoch.year===2011,big=epoch.year>=1998;
  const r=big?40:38,high=big?18.98:7.63;
  m.target(m.dome);canopy(m,r,0,false);m.flush();m.dome.position.y=high;
  if(modern||works){
    m.target(m.outer);
    for(let i=0;i<36;i++){
      let a=TAU*i/36;
      m.rod(site(polar(38.6,a),211,0,13.5),site(polar(38.6,a),211,8.35,13.5),1.02,0xcac6b9);
      m.rod(site(polar(38.6,a),211,7,13.5),site(polar(38.6,a+TAU/36),211,7,13.5),1.1,0x8a8882);
    }
    m.flush();m.dome.position.set(211,8.35,13.5);
  }
  m.target(m.lid);
  if(modern){
    canopy(m,60,32.8,true);
    m.ring(60,32.93,0,32.93,0xd3d2c9);
    if(epoch.year>=2026){
      for(let j=-12;j<=12;j++)for(let i=-9;i<=9;i++){
        const x=i*5.2,z=j*3.85,h=Math.hypot(x,z);
        if(h>30&&h<48)m.panel([x,33.08,z],5.03,.22,3.69,0,0x34445b);
      }
    }
  }else if(big&&!works){
    m.ring(40,high,48,high-.6,0x929ca2);
    m.ring(48,high-.65,48,high-1.6,0x626e76);
  }
  if(!works){
    // Halo compartido de los proyectores, sin posprocesado de pantalla completa.
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [x,c] of [[0,'#fffefa'],[.11,'#ebf5ffad'],[.29,'#bfd9ff30'],[1,'#a8c6ff00']])g.addColorStop(x,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const map=new THREE.CanvasTexture(cv),lamp=new THREE.SpriteMaterial({map,transparent:true,opacity:.61,blending:THREE.AdditiveBlending,depthWrite:false});
    m.assets.add(map);m.assets.add(lamp);
    const light=modern?25.7:big?17:10;
    for(const radius of [modern?21:15,modern?31:23]){
      for(let i=0;i<60;i++){
        const a=i*TAU/60,p=polar(radius,a,light);
        m.rod(p,polar(radius,a+TAU/60,light),.19,0x444955);
        if(i%3===0)m.rod(p,polar(radius,a,modern?31:high+10*(1-(radius/r)**2)),.07,0x555c60);
        if(i%5!==4){
          const glare=new THREE.Sprite(lamp);glare.position.fromArray(site(p,0,-.52,-.39,-a));glare.scale.set(6,5,1);
          m.lid.add(glare);
          m.panel(p,1.35,.55,.72,-a,0xabb7c4);
          m.panel(p,1.22,.13,.69,-a,0xfffbe6,-.32);
          m.panel(site(p,0,-.08,-.37,-a),1.18,.38,.055,-a,0xfffff9);
        }
      }
    }
  }
  m.flush();
}
function shell(m,epoch){
  const modern=epoch.year>=2012,works=epoch.year===2011,big=epoch.year>=1998;
  const r=modern?60:big?48:38,h=modern?32.8:big?18.98:7.63;
  m.target(m.outer);
  m.ring(560,-.15,0,-.15,0x8f9b85);
  m.ring(modern||works?68:big?53:42,-.08,0,-.08,0xbfbeb2);
  for(let j=0;j<7;j++)m.ring(r+6-j*.9,-.065,r+5.1-j*.9,-.065,0xbfbeb2,96,j*.08);
  if(modern){
    for(let i=0;i<36;i++){
      const a=i*TAU/36;
      const p=polar(i%3?76:86,a);
      m.rod(p,site(p,0,6.6),.14,0x373f42);
      m.panel(site(p,0,6.65),1,.25,.54,-a,0xd2cbb8);
      if(i<2||i>14)continue;
      for(let j=0;j<3;j++){
        const trunk=site(polar(83+i%2*4,a),j*3.4,0,3,-a);
        m.rod(trunk,site(trunk,0,3.9),.29,0x665848);
        for(let n=0;n<9;n++){
          const base=site(trunk,m.rand()*3.4-1.7,3.7+m.rand()*3,m.rand()*3.4-1.7);
          m.blocks.push([base,[2.1,2.2,2.6],m.rand()*5,n%2?0x496538:0x718547,.85+.3*m.rand(),.65]);
        }
      }
    }
  }
  const title=epoch.year<1990?'BETOÑO':epoch.year<2000?'PABELLÓN ARABA':'FERNANDO BUESA ARENA';
  if(!works){
    m.ring(r-3,0,r-3,h,0x445667,96,.34);
    m.ring(r-1,h*.52,r-1,h,0xb2bbc1,96,.31);
    m.ring(r-1,h*.49,r-3,h*.49,0x626b72);
    m.ring(r-1,h*.49,r-1,h*.52,0xc7c8c0);
    for(let j=0;j<192;j++){
      const a=TAU*j/192;
      m.rod(polar(r-2.95,a),polar(r-2.95,a,h*.5),.17,0x9aa8ad);
      m.rod(polar(r-.95,a,h*.5),polar(r-.95,a,h),.097,0x79868d);
    }
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12,face=-a,mid=a+TAU/24,sign=polar(r+1,mid,h*.76);
    const p=polar(r,a);
    if(big){
      for(let k of [-1,1]){
        const u=site(p,k*2.15,0,0,face);
        m.panel(u,.78,modern?30:24,7.5,face,0xa09d91,modern?15:12);
        if((modern||works)&&k===1){
          const pt=(x,y,z)=>site(p,x,y,z,face);
          for(let side of [-.54,.54])m.quad(pt(side,21,3.8),pt(side,48,7.1),pt(side,48,3.8),pt(side,30,-12),0xa44e32,k===1?.96:.74);
          m.quad(pt(-.54,21,3.8),pt(.54,21,3.8),pt(.54,48,7.1),pt(-.54,48,7.1),0x6a3728);
          m.rod(pt(0,47,3),pt(0,33,-26),.16,0x757b78);
          for(let j=31;j<=46;j+=1.3)m.rod(pt(.57,j,3.8+(j-21)*.12),pt(.57,j,-11+(j-31)*.8),.07,0x6d392d);
        }
        m.rod(polar(r-1,mid+k*.125),polar(r-1,mid+k*.125,h*.51),.83,0xc9c7bc);
      }
      m.panel(p,4.6,h*.82,3,face,0x454947,h*.42);
      m.sign(site(p,0,5,4,face),3.7,3.7,face,String((i+1)%12+1),'#f9d469','#72432f');
    }
    if(!works){
      m.panel(sign,r*.38,h*.46,2.1,-mid,0x536473);
      const line=i%3===0?title:epoch.year===2019?'FINAL FOUR  2019':epoch.year<1990?'ZURBANO':'BASKONIA';
      const color=i%3===0?'#142d4c':i%3===1?'#8f2336':'#233e65';
      m.sign(site(sign,0,0,1.07,-mid),r*.36,h*.135,-mid,line,'#fcf1db',color);
      if(big){
        m.sign(site(sign,0,h*.128,1.07,-mid),r*.36,h*.12,-mid,'V I T O R I A    •    G A S T E I Z','#e0c495',color);
        m.sign(site(sign,0,-h*.128,1.07,-mid),r*.36,h*.12,-mid,epoch.year===2019?'17   /   19      MAY':'S A S K I   •   1 9 5 9','#ede6d7',color);
        for(let k=-6;k<=6;k++){
          m.panel(site(sign,k*1.6,-h*.294,-.85,-mid),1.52,2.85,.22,-mid,k%2?0x748c9a:0x61798a);
        }
        m.panel(site(sign,0,-h*.344,-.6,-mid),22,.39,1.55,-mid,0xd3cfc5);
        for(let j=0;j<3;j++)m.panel(site(sign,0,-h*.695+j*.48,-2,-mid),17,.12,3.05,-mid,0x939592);
      }
      for(let j=-3;j<=3;j++){
        const d=site(polar(r-2.66,mid),j*1.25,1.5,0,-mid);
        m.panel(d,1.21,3,.18,-mid,0xacb9bc);m.panel(site(d,0,.17,.1,-mid),1.04,2.3,.09,-mid,0x3c535f);
      }
    }
    if(modern){
      const b=polar(50.7,a);
      m.panel(b,5.75,31,2,face,0x757679,15.5);
      m.sign(site(b,0,27,-1.04,face),4.6,5.8,face+Math.PI,epoch.year===2019?'2019':'BKN','#f9f2dc',i%2?'#8e2341':'#192e55');
    }
  }
  m.flush();
}
