// Constructor común: reúne la geometría por materiales. Una unidad equivale a un metro.
// El norte del modelo está girado: las torres reales quedan a 3,49° del sur y aquí a 15°, para que la pista siga los ejes.
const GIRO=-(15-3.4856)*Math.PI/180;
const enNorte=(x,z)=>[x*cos(GIRO)+z*sin(GIRO),z*cos(GIRO)-x*sin(GIRO)];
class Building{
  constructor(epoch){
    this.e=epoch;this.scene=new THREE.Scene();
    this.root=new THREE.Group();this.scene.add(this.root);
    for(const k of ['inner','outer','lid','dome','public','north','rig','salas'])this[k]=new THREE.Group();
    this.root.add(this.inner,this.outer,this.lid,this.dome,this.north,this.rig,this.salas);
    this.inner.add(this.public);this.north.rotation.y=GIRO;
    this.assets=new Set();this.labels=new Map();this.lods=[];this.leds=[];this.glow=[];this.luces=[];this.muebles=[];this.portales=[];this.balones=[];this.ropa=new Map();this.seed=2399;
    this.box=new THREE.BoxGeometry();this.beam=new THREE.CylinderGeometry(.5,.5,1,MOVIL?6:8,1,true);
    this.plane=new THREE.PlaneGeometry(1,1);
    this.disc=new THREE.CylinderGeometry(.5,.5,1,MOVIL?16:24,1);
    for(const g of [this.box,this.beam,this.disc]){
      g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));
    }
    for(const g of [this.box,this.beam,this.disc,this.plane])this.assets.add(g);
    this.tmp=new THREE.Object3D();this.clr=new THREE.Color();
    this.target(this.inner);
  }
  rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
  target(group,mat='liso'){
    if(this.group!==group){if(this.lots)this.flush();this.group=group;this.lots=new Map();this.blocks=new Map();this.rods=new Map()}
    this.mat=mat;return this;
  }
  lot(mat){
    if(!this.lots.has(mat))this.lots.set(mat,{pos:[],nor:[],uv:[],col:[]});
    return this.lots.get(mat);
  }
  flush(){
    for(const [mat,l] of this.lots){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(l.pos,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(l.nor,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(l.uv,2));
      g.setAttribute('color',new THREE.Float32BufferAttribute(l.col,3));
      this.add(g,materia(mat));
    }
    for(const [mat,list] of this.blocks){
      const b=this.instances(this.box,materia(mat),list.length);
      list.forEach((v,i)=>this.put(b,i,...v));b.computeBoundingSphere?.();
    }
    const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),o=this.tmp;
    for(const [mat,all] of this.rods)for(const wide of [false,true]){
      // Los tubos gruesos llevan tapas: tableros redondos, columnas y botes.
      const list=all.filter(r=>r[2]>=.14===wide);if(!list.length)continue;
      const b=this.instances(wide?this.disc:this.beam,materia(mat),list.length);
      list.forEach(([a,z,d,c],i)=>{
        dir.set(z[0]-a[0],z[1]-a[1],z[2]-a[2]);
        o.position.fromArray(between(a,z,.5));o.scale.set(d,dir.length(),d);
        o.quaternion.setFromUnitVectors(up,dir.normalize());o.updateMatrix();
        b.setMatrixAt(i,o.matrix);b.setColorAt(i,this.clr.setHex(c));
      });
      o.rotation.set(0,0,0);
    }
    this.lots.clear();this.blocks.clear();this.rods.clear();
  }
  add(g,mat,sombra=true){
    const mesh=new THREE.Mesh(g,mat);mesh.castShadow=sombra&&mat!==materiales.get('vidrio')&&mat!==materiales.get('cristal');mesh.receiveShadow=true;
    this.assets.add(g);this.group.add(mesh);return mesh;
  }
  instances(g,mat,n,group=this.group){
    const b=new THREE.InstancedMesh(g,mat,n);b.castShadow=b.receiveShadow=true;
    b.frustumCulled=false;group.add(b);this.assets.add(b);return b;
  }
  put(b,i,p,size,angle,col,k=1,tilt=0){
    const o=this.tmp;o.position.fromArray(p);o.rotation.set(tilt,angle,0,'YXZ');
    o.scale.fromArray(size);o.updateMatrix();
    b.setMatrixAt(i,o.matrix);b.setColorAt(i,this.clr.setHex(col).multiplyScalar(k));
  }
  // Cuadrilátero con textura en metros: u sigue el lado ab y v, el lado ad.
  quad(a,b,c,d,col,shade=1,mat=this.mat,normals=null,uv0=null){
    const l=this.lot(mat),ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ad=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let n=[ab[1]*ad[2]-ab[2]*ad[1],ab[2]*ad[0]-ab[0]*ad[2],ab[0]*ad[1]-ab[1]*ad[0]],m=Math.hypot(...n);
    if(m<1e-9){n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];m=Math.hypot(...n)||1}
    n=n.map(v=>v/m);
    const w=Math.hypot(...ab)||1,e=ab.map(v=>v/w),f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
    const [u0,v0]=uv0||[(a[0]*e[0]+a[1]*e[1]+a[2]*e[2])%60,(a[0]*f[0]+a[1]*f[1]+a[2]*f[2])%60];
    const rgb=this.clr.setHex(col).multiplyScalar(shade),P=[a,b,c,d];
    // Si las normales dadas miran al otro lado, se invierte el orden de los vértices.
    const vuelta=normals&&normals[0][0]*n[0]+normals[0][1]*n[1]+normals[0][2]*n[2]<0;
    for(const i of vuelta?[0,2,1,0,3,2]:[0,1,2,0,2,3]){
      const v=P[i],q=[v[0]-a[0],v[1]-a[1],v[2]-a[2]];
      l.pos.push(v[0],v[1],v[2]);l.nor.push(...(normals?normals[i]:n));
      l.uv.push(u0+q[0]*e[0]+q[1]*e[1]+q[2]*e[2],v0+q[0]*f[0]+q[1]*f[1]+q[2]*f[2]);
      l.col.push(rgb.r,rgb.g,rgb.b);
    }
  }
  panel(p,w,h,d,a,col,y=0,mat=this.mat,k=1){
    if(!this.blocks.has(mat))this.blocks.set(mat,[]);
    this.blocks.get(mat).push([site(p,0,y),[w,h,d],a,col,k]);
  }
  // Prisma con textura: para muros de hormigón, chapa o corten.
  solid(p,w,h,d,a,col,mat=this.mat,k=1){
    const v=(x,y,z)=>site(p,x*w/2,y*h,z*d/2,a);
    const A=v(-1,0,1),B=v(1,0,1),C=v(1,1,1),D=v(-1,1,1),E=v(-1,0,-1),F=v(1,0,-1),G=v(1,1,-1),H=v(-1,1,-1);
    this.quad(A,B,C,D,col,k,mat);this.quad(F,E,H,G,col,k,mat);this.quad(B,F,G,C,col,k,mat);this.quad(E,A,D,H,col,k,mat);
    this.quad(D,C,G,H,col,k,mat);this.quad(E,F,B,A,col,k*.7,mat);
  }
  rod(a,b,d,c,mat='acero'){
    if(!this.rods.has(mat))this.rods.set(mat,[]);
    this.rods.get(mat).push([a,b,d,c]);
  }
  rail(a,b,h=1,n=3,col=0xb8c0c4){
    // Barandilla con montantes y pasamanos.
    this.rod(site(a,0,h),site(b,0,h),.05,col);
    for(let i=1;i<n;i++)this.rod(site(a,0,h*i/n),site(b,0,h*i/n),.022,col);
    const k=Math.max(1,Math.round(length(a,b)/1.5));
    for(let i=0;i<=k;i++){const p=between(a,b,i/k);this.rod(p,site(p,0,h),.036,col)}
  }
  texture(canvas,fuerza=0,extra={}){
    const map=new THREE.CanvasTexture(canvas);map.anisotropy=8;map.encoding=THREE.sRGBEncoding;
    const mat=fuerza?emisor(map,fuerza,extra):new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.72,...extra});
    this.assets.add(mat);this.assets.add(map);if(fuerza)this.leds.push(mat);
    return mat;
  }
  // Rótulo rectangular. fuerza > 0 lo convierte en pantalla.
  sign(p,w,h,a,label,fg,bg,fuerza=0,paint=null){
    const ratio=Math.min(8,Math.max(.4,w/h)),key=[label,fg,bg,fuerza,ratio.toFixed(1)].join('/');
    if(!this.labels.has(key)){
      const cv=document.createElement('canvas'),H=ratio>4?96:ratio<1?256:160;cv.height=H;cv.width=Math.round(H*ratio);
      const g=cv.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,cv.width,H);
      if(paint)paint(g,cv.width,H);
      else{
        g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='800 '+H*.62+'px "DM Sans",Arial,sans-serif';
        const lines=label.split('\n');
        if(lines.length>1)g.font='800 '+H*.74/lines.length+'px "DM Sans",Arial,sans-serif';
        lines.forEach((t,i)=>g.fillText(t,cv.width/2,H*((i+.5)/lines.length*.84+.1),cv.width*.9));
      }
      this.labels.set(key,this.texture(cv,fuerza));
    }
    const mesh=new THREE.Mesh(this.plane,this.labels.get(key));mesh.position.fromArray(p);
    mesh.scale.set(w,h,1);mesh.rotation.y=a;mesh.receiveShadow=!fuerza;this.group.add(mesh);return mesh;
  }
  // Superficie de revolución entre dos circunferencias. Con smooth, las normales siguen la curva.
  ring(r,y,r2,y2,c,n=96,shade=1,mat=this.mat,smooth=false,from=0,to=TAU){
    const slope=[y-y2,r2-r],l=Math.hypot(...slope)||1;
    for(let i=0;i<n;i++){
      const a=mix(from,to,i/n),b=mix(from,to,(i+1)/n);
      const nor=t=>{const s=Math.sign(slope[0]||1);return[-sin(t)*slope[0]/l*s*s,slope[1]/l,cos(t)*slope[0]/l]};
      this.quad(polar(r,a,y),polar(r,b,y),polar(r2,b,y2),polar(r2,a,y2),c,shade,mat,smooth?[nor(a),nor(b),nor(b),nor(a)]:null,
        [Math.max(r,r2)*a%600,0]);
    }
  }
  // Prisma vertical a partir de un perfil (radio, cota) y su ancho a cada cota.
  fin(profile,a,width,col,mat,k=1,off=0){
    const at=(q,s)=>site(polar(q[0],a,q[1]),off+s*width(q[1])/2,0,0,-a),shape=THREE.ShapeUtils.triangulateShape(profile.map(q=>new THREE.Vector2(...q)),[]);
    for(const s of [-1,1])for(const t of shape){
      const [x,y,z]=t.map(i=>at(profile[i],s)),l=this.lot(mat);
      const n=[s*cos(-a),0,-s*sin(-a)],rgb=this.clr.setHex(col).multiplyScalar(s>0?k:k*.96);
      for(const [i,v] of [[t[0],x],[t[1],y],[t[2],z]]){l.pos.push(...v);l.nor.push(...n);l.uv.push(profile[i][0],profile[i][1]);l.col.push(rgb.r,rgb.g,rgb.b)}
    }
    profile.forEach((q,i)=>{const w=profile[(i+1)%profile.length];this.quad(at(q,-1),at(q,1),at(w,1),at(w,-1),col,k*.94,mat)});
  }
  dispose(){this.assets.forEach(a=>a.dispose());this.root.clear()}
}
