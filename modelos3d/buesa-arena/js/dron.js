/* Elegir butaca sobre el modelo y volar hasta ella: se rodea el edificio, se entra por la puerta 1,
   se recorre el pasillo y el túnel y, ya en la pista, se sube en espiral mirando al centro. */
const CERRADAS=['vestibulo','pasillo','local','visitante','prensa'];
function trayecto(m,from,dir,s){
  // Cada nodo: posición, velocidad en m/s y cuánto mira al centro de la pista (0 = hacia delante).
  const n=[[from.x,from.y,from.z,10,1]],add=(p,v,w=0)=>n.push([p[0],p[1],p[2],v,w]),modern=conSalas(m.e),big=m.e.year>=1998;
  let a0,r0,y0;
  if(modern){
    const far=Math.hypot(from.x,from.z);
    if(from.z<80||far>140)add([Math.sign(from.x||1)*34,mix(from.y,16,.62),122],36,1);
    add([-3,8,110],30,.85);add([-4.5,2.7,90],20,.25);add([-4.5,2.05,75],12);add([-4.5,2,63],10);add([-4,1.95,55],9);add(polar(50.6,1.2*GRADO,1.95),9);add(polar(46.9,2.6*GRADO,1.9),8);
    for(const a of [7,14,22,30,38])add(polar(45.3,a*GRADO,1.85),13);
    add(polar(44.9,44.4*GRADO,1.8),10);add(enTunel(0,1.75,TUNEL.l-3.2),10);add(enTunel(0,1.75,13),13);add(enTunel(0,1.8,3),12);add(enTunel(0,1.95,-3.5),12);
    a0=66*GRADO;r0=9.4;y0=2.5;add([-r0*1.15*sin(a0),y0,r0*cos(a0)],12,.55);
  }else{
    // En las épocas antiguas no hay salas conocidas: se entra desde arriba, con la cubierta abierta.
    add([24,72,84],30,1);add([6,60,46],26,1);add([2,34,22],20,1);a0=0;r0=13;y0=big?13:8;add([0,y0,r0],14,1);
  }
  const [X,Y,Z]=s.p,phi=atan(-X,Z),R=Math.hypot(X,Z);let turn=(phi-a0)%TAU;if(turn>Math.PI)turn-=TAU;if(turn<-Math.PI)turn+=TAU;
  if(Math.abs(turn)<1.1)turn-=Math.sign(turn||1)*TAU;
  const steps=Math.max(3,Math.ceil(Math.abs(turn)/.62)),top=Y+3;
  for(let i=1;i<steps;i++){
    const k=i/steps,a=a0+turn*k,r=mix(r0,Math.max(r0,R-7),k**1.5),y=Math.max(mix(y0,top,k**1.1),r>17?1.9+(r-17)*(r>37?.73:.63):0);
    add([-r*(r<16?1.15:1)*sin(a),Math.min(y,big?27:11),r*cos(a)],14,1);
  }
  add(site(s.p,0,Math.min(3,1.6+R*.03),6,s.angle),8,1);add(site(s.p,0,1.75,2,s.angle),3.4,1);add(site(s.p,0,1.22,.025,s.angle),1.1,1);
  const curve=new THREE.CatmullRomCurve3(n.map(q=>new THREE.Vector3(...q)),false,'centripetal'),N=n.length-1,per=26,pts=[],time=[0],look=[],dist=[0];
  for(let i=0;i<=N*per;i++){
    const u=i/per,j=Math.min(N-1,Math.floor(u)),f=u-j,p=curve.getPoint(i/(N*per));pts.push(p);look.push(mix(n[j][4],n[j+1][4],f*f*(3-2*f)));
    if(i){const d=p.distanceTo(pts[i-1]);dist.push(dist[i-1]+d);time.push(time[i-1]+d/mix(n[j][3],n[j+1][3],f))}
  }
  const seek=(list,v)=>{let a=0,b=list.length-1;while(b-a>1){const c=(a+b)>>1;list[c]<=v?a=c:b=c}return[a,b,clamp((v-list[a])/((list[b]-list[a])||1),0,1)]};
  const total=time.at(-1),first=dir.clone();
  return{total,at(s){
    const [i,j,f]=seek(time,Math.min(s,total)),p=pts[i].clone().lerp(pts[j],f),d=mix(dist[i],dist[j],f),w=mix(look[i],look[j],f);
    const [a,b,g]=seek(dist,Math.min(dist.at(-1),d+4.2)),front=pts[a].clone().lerp(pts[b],g).sub(p);if(front.lengthSq()<1e-6)front.set(0,0,-1);front.normalize();
    front.y*=.7;const centre=new THREE.Vector3(0,p.z>75?13:1.9,0).sub(p).normalize();front.lerp(centre,w).normalize();
    const e=clamp(s/2.2,0,1);if(e<1)front.lerp(first,1-e*e*(3-2*e)).normalize();
    return{at:p,yaw:atan(front.x,-front.z),pitch:Math.asin(clamp(front.y,-1,1)),w};
  }};
}
/* La butaca elegida se ilumina, con un haz que la señala desde lejos. */
let marcaMat;
function marcar(m,s){
  if(m.marca){m.marca.removeFromParent();m.marca=null}
  if(!s)return;
  marcaMat||(marcaMat=[new THREE.MeshStandardMaterial({color:0xff9a3c,emissive:0xff7a1a,emissiveIntensity:1.6,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffa53d).multiplyScalar(1.7),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending})]);
  const g=new THREE.Group(),b=new THREE.Mesh(butacas.high,marcaMat[0]),h=m.e.year>=2012?46:32,ray=new THREE.Mesh(m.beam,marcaMat[1]);
  b.scale.set(.56,1.06,1.06);ray.scale.set(.5,h,.5);ray.position.set(0,h/2+.9,0);g.add(b,ray);g.position.fromArray(s.p);g.rotation.y=s.angle;g.userData.haz=ray;m.inner.add(g);m.marca=g;
}
const rayo=new THREE.Raycaster();
function apuntar(x,y,camera,w,h){camera.clearViewOffset();camera.updateMatrixWorld();rayo.setFromCamera(new THREE.Vector2(x/w*2-1,1-y/h*2),camera);return rayo}
// Butaca bajo el dedo, con un margen de unos píxeles porque de lejos son muy pequeñas.
function butacaEn(m,x,y,camera,w,h){
  const zones=m.lods.filter(l=>l.sitios),was=zones.map(l=>l.mesh.geometry);zones.forEach(l=>l.mesh.geometry=l.low);let hit=null;
  for(const [a,b] of [[0,0],[5,0],[-5,0],[0,5],[0,-5],[9,9],[-9,9],[9,-9],[-9,-9]]){
    const r=apuntar(x+a,y+b,camera,w,h).intersectObjects(zones.map(l=>l.mesh),false)[0];
    if(r){hit=zones.find(l=>l.mesh===r.object).sitios[r.instanceId];break}
  }
  zones.forEach((l,i)=>l.mesh.geometry=was[i]);return hit;
}
