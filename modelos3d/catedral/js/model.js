// Geometría de la catedral. Unidades: metros. Origen: centro del crucero.
// +z = fachada principal (este), -z = ábside (oeste), +x = norte (calle Magdalena), -x = sur (Cadena y Eleta).
const {ZONES, evalZone, buildModel} = (() => {
const T = THREE, PI = Math.PI;

// Cada zona tiene una curva [año, altura alcanzada]. El sombreador oculta lo que queda por encima.
// En cubiertas y suelos la "altura" es un avance de 0 a 10.
const ZONES = {
  apse:  [[1907.8,-4.2],[1911,3],[1914.2,8],[1946.2,8],[1949.6,29]],
  crypt: [[1907.7,-4.3],[1910.9,2.6]],
  col:   [[1909,0],[1914.2,8],[1946.2,8],[1949.4,21]],
  pres:  [[1909,0],[1914.2,8],[1946.2,8],[1949.6,20],[1952.5,41]],
  cross: [[1909,0],[1914.2,8],[1946.2,8],[1949.6,20],[1952.7,48]],
  tn:    [[1908.4,-1],[1914.2,8],[1946.2,8],[1949.6,12],[1952.6,21],[1964.2,21],[1967.4,47]],
  ts:    [[1908.4,-1],[1914.2,8],[1946.2,8],[1949.6,12],[1964.2,12],[1967.4,47]],
  nave:  [[1908.2,-1],[1914.2,8],[1964.2,8],[1966.4,24]],
  naveHi:[[1908.6,0],[1914.2,8],[1964.2,8],[1966.2,20],[1968.4,47]],
  port:  [[1969.8,-1],[1973,32]],
  rC:    [[1949.2,-1],[1950.3,10]],
  rP:    [[1951.8,-1],[1952.9,10]],
  rT:    [[1967,-1],[1968.2,10]],
  rN:    [[1966,-1],[1967.2,10]],
  rNh:   [[1967.8,-1],[1969.4,10]],
  fC:    [[1910.7,-1],[1912,10]],
  fN:    [[1967.8,-1],[1969.4,10]],
  gA:    [[1960,-1],[1963,22]],
  gP:    [[1953.7,19],[1954.8,40]],
  gN:    [[1968.4,0],[1969.6,45]],
  mob:   [[1969.2,0],[1970,12]],      // altar, bancos
  tim:   [[1975,0],[1979,10]],        // tímpanos de Aurelio Rivas
  est:   [[1975,-1],[2018,10.5]],     // estatuas de la fachada (orden y fechas supuestos)
  mus:   [[1998.6,0],[1999.6,12]]     // Museo de Arte Sacro en la girola
};
const names = Object.keys(ZONES), zi = n => names.indexOf(n);
function evalZone(n, y){
  const k = ZONES[n];
  if (y <= k[0][0]) return -50;
  for (let i=1;i<k.length;i++) if (y < k[i][0]) {
    const a=k[i-1], b=k[i]; return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);
  }
  return 99;
}

function bag(){ return {p:[],n:[],z:[],h:[],u:[]}; }
let M = new T.Matrix4();            // marco local activo
const tv = new T.Vector3(), nm = new T.Matrix3();
function put(b, g, m, zone, hf, ex){    // vuelca una geometría en la bolsa
  if (g.index) g = g.toNonIndexed();
  const w = M.clone().multiply(m), P=g.attributes.position, N=g.attributes.normal, z=zi(zone);
  nm.getNormalMatrix(w);
  for (let i=0;i<P.count;i++){
    if(ex) b.u.push(...ex(P.getX(i),P.getY(i)));
    tv.fromBufferAttribute(P,i).applyMatrix4(w); b.p.push(tv.x,tv.y,tv.z);
    b.h.push(hf?hf(tv):tv.y); b.z.push(z);
    tv.fromBufferAttribute(N,i).applyMatrix3(nm).normalize(); b.n.push(tv.x,tv.y,tv.z);
  }
}
const at = (x,y,z,ry=0) => new T.Matrix4().makeRotationY(ry).setPosition(x,y,z);
// caja: centro x,z ; de y0 a y1
function box(b,x,z,w,d,y0,y1,zone,ry=0,hf){ put(b,new T.BoxGeometry(w,y1-y0,d),at(x,(y0+y1)/2,z,ry),zone,hf); }
function cyl(b,x,z,r0,r1,y0,y1,zone,n=8,ry=0){ put(b,new T.CylinderGeometry(r1,r0,y1-y0,n),at(x,(y0+y1)/2,z,ry),zone); }
function pin(b,x,z,r,y0,y1,y2,zone,ry=PI/8){ // fuste + aguja con florón
  cyl(b,x,z,r,r,y0,y1,zone,8,ry); cyl(b,x,z,r*1.3,r*1.3,y1-.35,y1,zone,8,ry);
  cyl(b,x,z,r*1.05,.08,y1,y2,zone,8,ry); box(b,x,z,r*.7,r*.7,y2-.55,y2-.15,zone);
}
function arch(p,cx,w,sill,spring,k=1,n=9){ // arco apuntado
  const R=w*k, a=w/2, top=Math.acos((R-a)/R);
  p.moveTo(cx-a,sill); p.lineTo(cx+a,sill); p.lineTo(cx+a,spring);
  for(let i=1;i<=n;i++){const t=top*i/n; p.lineTo(cx+a-R+R*Math.cos(t),spring+R*Math.sin(t));}
  for(let i=n-1;i>=0;i--){const t=top*i/n; p.lineTo(cx-a+R-R*Math.cos(t),spring+R*Math.sin(t));}
  p.closePath(); return p;
}
const apex=(w,k=1)=>Math.sqrt((w*k)**2-(w*k-w/2)**2);
// ---- tracería, en el plano del muro ----
const bar=(b,m,x0,y0,x1,y1,w,d,zone)=>{ const L=Math.hypot(x1-x0,y1-y0), g=new T.BoxGeometry(L+w*.6,w,d); g.rotateZ(Math.atan2(y1-y0,x1-x0)); g.translate((x0+x1)/2,(y0+y1)/2,0); put(b,g,m,zone); };
const ring=(b,m,x,y,r,w,zone,n=16)=>{ const g=new T.TorusGeometry(r,w/2,4,n); g.scale(1,1,1.5); g.translate(x,y,0); put(b,g,m,zone); };
const archPts=(c,w,sill,spring,k,n=7)=>arch(new T.Path(),c,w,sill,spring,k,n).getPoints(1);
function hood(b,m,o,zone,th,grow=.22){ const p=archPts(o.c||0,o.w+grow*2,o.sill,o.spring,o.k||1,6).slice(1,-1); for(let i=1;i<p.length;i++) bar(b,m,p[i-1].x,p[i-1].y,p[i].x,p[i].y,.26,th+.42,zone); }
function rose(b,G,m,c,y,R,gz,zone){
  const q=new T.Shape(); q.absarc(c,y,R,0,2*PI); const e=new T.ExtrudeGeometry(q,{depth:.16,bevelEnabled:false,curveSegments:14}); e.translate(0,0,-.08); put(G,e,m,gz,null,(X,Y)=>[(X-c)/R,(Y-y)/R,1]);
  ring(b,m,c,y,R,.34,zone,28); ring(b,m,c,y,R*.24,.16,zone,14); ring(b,m,c,y,R*.66,.1,zone,24);
  for(let i=0;i<12;i++){ const a=i*PI/6, C=Math.cos(a), S=Math.sin(a), a2=a+PI/12; bar(b,m,c+C*R*.24,y+S*R*.24,c+C*R*.68,y+S*R*.68,.11,.24,zone); ring(b,m,c+Math.cos(a2)*R*.82,y+Math.sin(a2)*R*.82,R*.15,.09,zone,8); }
}
function pane(G,m,q,c,y0,gz,d=.1){ const e=new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:false,curveSegments:8}); e.translate(0,0,-d/2); put(G,e,m,gz,null,(X,Y)=>[X-c,Y-y0,0]); }
function glaze(b,G,m,o,zone,th){
  const c=o.c||0, k=o.k||1;
  if(o.r) return rose(b,G,m,c,o.y,o.r,o.glass,zone);
  const q=new T.Shape(); arch(q,c,o.w,o.sill,o.spring,k); pane(G,m,q,c,o.sill,o.glass);
  if(o.w<1.7) return;
  hood(b,m,o,zone,th);
  const lanc=(x0,w,n,y0,y1,h)=>{ const s=w/n; for(let i=0;i<=n;i++) bar(b,m,x0+i*s,y0,x0+i*s,y1,i%n?.15:.2,.34,zone); for(let i=0;i<n;i++){ const x=x0+i*s; bar(b,m,x,y1,x+s/2,y1+h,.11,.28,zone); bar(b,m,x+s,y1,x+s/2,y1+h,.11,.28,zone); } };
  if(o.great){ // gran ventanal: lancetas abajo y rosa arriba
    const R=o.w*.41, yr=o.spring+R*.42, tr=yr-R-.25; bar(b,m,c-o.w/2,tr,c+o.w/2,tr,.3,.5,zone); lanc(c-o.w/2,o.w,8,o.sill,tr-1,.75); rose(b,G,m,c,yr,R,o.glass,zone);
    for(const s of [-1,1]) ring(b,m,c+s*o.w*.41,tr+.75,.42,.1,zone,8); return; }
  if(o.portal){ // puerta, dintel y rosa en el tímpano
    const R=o.w*.42; bar(b,m,c-o.w/2,o.portal,c+o.w/2,o.portal,.5,.9,zone); rose(b,G,m,c,o.portal+R+.45,R,o.glass,zone); return; }
  const n=o.w>2.6?3:2, h=apex(o.w,k), y1=o.spring-(n===3?.5:.2);
  lanc(c-o.w/2,o.w,n,o.sill,y1,n===3?.95:.85);
  if(n===3){ const r=o.w*.145; ring(b,m,c-r*1.12,o.spring+h*.27,r,.13,zone,12); ring(b,m,c+r*1.12,o.spring+h*.27,r,.13,zone,12); ring(b,m,c,o.spring+h*.27+r*1.85,r,.13,zone,12); }
  else ring(b,m,c,o.spring+h*.5,o.w*.2,.12,zone,12);
}
// viga entre dos puntos (nervios, gárgolas)
const vA=new T.Vector3(), vB=new T.Vector3(), up=new T.Vector3(0,1,0), qm=new T.Matrix4();
function beam(b,p,q,w,h,zone,hf){ vA.set(...p); vB.set(...q); const L=vA.distanceTo(vB); qm.lookAt(vA,vB,Math.abs(vA.y-vB.y)>L*.98?new T.Vector3(1,0,0):up); qm.setPosition((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2); put(b,new T.BoxGeometry(w,h,L+w*.4),qm,zone,hf); }
// muro de A a B con huecos {c,w,sill,spring,k,glass} o {c,r,y,glass}
function wall(b,G,ax,az,bx,bz,y0,y1,th,zone,ops=[]){
  const L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(-(bz-az),bx-ax), m=at((ax+bx)/2,0,(az+bz)/2,ry);
  const s=new T.Shape(), open=ops.filter(o=>!o.r&&!o.glass&&o.sill-y0<.1).sort((a,b)=>(b.c||0)-(a.c||0)); // vanos hasta el suelo
  s.moveTo(-L/2,y0); s.lineTo(-L/2,y1); s.lineTo(L/2,y1); s.lineTo(L/2,y0);
  for(const o of open){ const q=new T.Path(); arch(q,o.c||0,o.w,y0,o.spring,o.k); for(const v of q.getPoints(1).slice(1,-1)) s.lineTo(v.x,v.y); s.lineTo((o.c||0)-o.w/2,y0); }
  s.closePath();
  for(const o of ops){ if(open.includes(o)) continue;
    const h=new T.Path(), c=o.c||0;
    if(o.r) h.absarc(c,o.y,o.r,0,2*PI,true); else arch(h,c,o.w,o.sill,o.spring,o.k);
    s.holes.push(h);
    if(o.glass) glaze(b,G,m,o,zone,th);
    else if(!o.r&&o.hood) hood(b,m,o,zone,th);
  }
  const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:16}); g.translate(0,0,-th/2); put(b,g,m,zone);
}
function prism(b,x,z,ry,w,y0,y1,th,zone){ // gablete
  const s=new T.Shape(); s.moveTo(-w/2,y0); s.lineTo(w/2,y0); s.lineTo(0,y1); s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}); g.translate(0,0,-th/2); const m=at(x,0,z,ry); put(b,g,m,zone);
  const n=Math.max(3,Math.round((y1-y0)/1.5)); for(const s of [-1,1]) for(let i=1;i<n;i++){ const t=i/n, k=new T.BoxGeometry(.34,.3,.3); k.rotateZ(s*.6); k.translate(s*w/2*(1-t)+s*.1,y0+(y1-y0)*t+.12,0); put(b,k,m,zone); }
}
// figura de piedra: túnica, hombros, cabeza
function fig(b,x,y,z,ry,h,zone,hf){ const m=at(x,y,z,ry), P=(g,X,Y,Z)=>{g.translate(X*h,Y*h,Z*h);put(b,g,m,zone,hf);};
  P(new T.CylinderGeometry(.13*h,.19*h,.6*h,9),0,.3,0); P(new T.CylinderGeometry(.09*h,.17*h,.22*h,9),0,.71,0); P(new T.IcosahedronGeometry(.082*h,1),0,.9,.01); P(new T.BoxGeometry(.26*h,.07*h,.12*h),0,.6,.12); P(new T.BoxGeometry(.05*h,.4*h,.05*h),.15,.5,.1); }
function garg(b,x,y,z,dx,dz,zone){ beam(b,[x,y,z],[x+dx*1.5,y+.22,z+dz*1.5],.36,.42,zone); beam(b,[x+dx*1.4,y+.3,z+dz*1.4],[x+dx*2,y+.18,z+dz*2],.5,.46,zone); }
function crossF(b,x,y,z,s,zone,ry=0){ box(b,x,z,s*.22,s*.22,y,y+s*1.5,zone,ry); box(b,x,z,s,s*.22,y+s*.8,y+s*1.05,zone,ry); }
function rail(b,ax,az,bx,bz,y,zone,h=1.2){ // antepecho calado
  const L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(-(bz-az),bx-ax), mx=(ax+bx)/2, mz=(az+bz)/2;
  box(b,mx,mz,L,.5,y,y+.25,zone,ry); box(b,mx,mz,L,.4,y+h-.22,y+h,zone,ry);
  const n=Math.max(1,Math.round(L/1.1)); for(let i=0;i<n;i++){const t=(i+.5)/n; box(b,ax+(bx-ax)*t,az+(bz-az)*t,.32,.22,y+.2,y+h-.2,zone,ry);}
}
// superficies paramétricas (bóvedas y cubiertas)
function surf(b,f,nu,nv,zone,hf){
  const g=new T.BufferGeometry(), a=[]; const P=(i,j)=>f(i/nu,j/nv);
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const A=P(i,j),B=P(i+1,j),C=P(i+1,j+1),D=P(i,j+1); a.push(...A,...B,...C,...A,...C,...D);}
  g.setAttribute('position',new T.Float32BufferAttribute(a,3)); g.computeVertexNormals(); put(b,g,new T.Matrix4(),zone,hf);
}
const pt=s=>{const a=Math.abs(s); return apex(2)?Math.sqrt(Math.max(0,4-(1+a)**2))/Math.sqrt(3):0;}; // perfil apuntado
let RB=null; // bolsa de nervios
function vaultF(b,P,zone,hf,w=.42,n=10,skip){ surf(b,(u,v)=>P(u,v),n,n,zone,hf);
  const K=9, line=f=>{ let a=f(0); for(let i=1;i<=K;i++){ const c=f(i/K); beam(RB,[a[0],a[1]-w*.3,a[2]],[c[0],c[1]-w*.3,c[2]],w,w*.9,zone,hf); a=c; } };
  line(t=>P(t,t)); line(t=>P(t,1-t)); if(!skip) line(t=>P(t,0)); const c=P(.5,.5); put(RB,new T.CylinderGeometry(w*.75,w*1.15,w*1.2,8),at(c[0],c[1]-w*.7,c[2]),zone,hf); }
function vault(b,x0,x1,z0,z1,ys,yt,zone,hf){ // crucería sencilla
  vaultF(b,(u,v)=>[x0+(x1-x0)*u, ys+(yt-ys)*Math.max(pt(2*u-1),pt(2*v-1)*.985), z0+(z1-z0)*v],zone,hf,Math.abs(x1-x0)>10?.55:.36);
}

function buildModel(){
  const S=bag(), G=bag(), R=bag(), V=bag(), F=bag(), D=bag(), E=bag(), X=bag(); RB=S;
  const zN=[14.3,20.95,27.6,34.2,40.85,47.5];      // tramos de la nave
  const sides=[-1,1];

  /* ---------- Cabecera: girola y siete capillas ---------- */
  const O=[], cz=-28;
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){const a=(i+j/3)*PI/7, r=j?26.3:24.3; O.push([r*Math.cos(a),cz-r*Math.sin(a),a,j===0]);}
  O.push([-24.3,cz,PI,true]);
  for(let i=0;i<21;i++){
    const A=O[i],B=O[i+1], mx=(A[0]+B[0])/2, mz=(A[1]+B[1])/2, L=Math.hypot(B[0]-A[0],B[1]-A[1]), ry=Math.atan2(-(B[1]-A[1]),B[0]-A[0]);
    const nx=(A[1]-B[1])/L*-1, nz=-(B[0]-A[0])/L*-1, out=(nx*mx+nz*(mz-cz))>0?1:-1, ox=nx*out, oz=nz*out;
    wall(S,G,A[0],A[1],B[0],B[1],-.4,20,1,'apse',[
      {w:1.9,sill:.25,spring:1.7,glass:'gA'},{w:2.05,sill:6.9,spring:14.6,k:1.1,glass:'gA'}]);
    for(const y of [4.1,6.4,18]) box(S,mx+ox*.55,mz+oz*.55,L,.4,y,y+.3,'apse',ry);
    for(const o of [-1,0,1]) box(S,mx+ox*.55+Math.cos(ry)*o*.85,mz+oz*.55-Math.sin(ry)*o*.85,.22,.24,4.4,6.4,'apse',ry);
    prism(S,mx+ox*.62,mz+oz*.62,ry,2.9,17,24.4,.45,'apse'); crossF(S,mx+ox*.62,24,mz+oz*.62,1.1,'apse',ry);
  }
  O.forEach(([x,z,a,big])=>{ const ry=a+PI/2, c=Math.cos(a), s=-Math.sin(a), w=big?1.35:1;
    box(S,x+c*.7,z+s*.7,w,2.6,-.4,6.6,'apse',ry); box(S,x+c*.45,z+s*.45,w,2,6.6,20.6,'apse',ry);
    box(S,x+c*.45,z+s*.45,w+.35,2.4,20.6,21.5,'apse',ry); if(big){ box(S,x+c*1.5,z+s*1.5,w*.8,.9,12,13.6,'apse',ry); prism(S,x+c*1.75,z+s*1.75,ry,w*.8,13.6,14.8,.5,'apse'); } garg(S,x+c*1.4,18.9,z+s*1.4,c,s,'apse'); });
  // cripta: muro perimetral, pilares y suelo
  for(let i=0;i<21;i++){const A=O[i],B=O[i+1]; wall(S,G,A[0]*.985,cz+(A[1]-cz)*.985,B[0]*.985,cz+(B[1]-cz)*.985,-4.2,.2,1.1,'crypt');}
  for(let i=0;i<8;i++){const a=i*PI/7; for(const r of [8.5,15.6]) cyl(S,r*Math.cos(a),cz-r*Math.sin(a),.6,.6,-4.2,2.1,'crypt',10);}
  box(S,0,cz+.3,49,.9,-4.2,1.9,'crypt');
  for(let i=0;i<7;i++){const f=(r,t)=>{const a=(i+t)*PI/7;return[r*Math.cos(a),cz-r*Math.sin(a)]};
    vaultF(V,(u,v)=>{const [x,z]=f(8.5+(15.6-8.5)*u,v);return[x,-.6+2*Math.max(pt(2*u-1),pt(2*v-1)),z]},'crypt',null,.3,6);
    vaultF(V,(u,v)=>{const [x,z]=f(15.6+(24-15.6)*u,v);return[x,-.6+2*Math.max(pt(2*u-1),pt(2*v-1)),z]},'crypt',null,.3,6);}
  // soleras
  surf(F,(u,v)=>{const a=v*PI,r=24.2*u;return[r*Math.cos(a),2.1,cz-r*Math.sin(a)]},3,28,'fC',p=>(p.x+25)/5);
  box(F,0,-21,49,14,1.6,2.1,'fC',0,p=>(p.x+25)/5);
  box(F,0,0,61,28.6,.7,1.2,'fN',0,p=>(p.z+14)/6.2); box(F,0,31,49,33,.7,1.2,'fN',0,p=>(p.z+14)/6.2);

  /* ---------- Muros exteriores rectos ---------- */
  const bay=(x,za,zb,zone,g)=>{ const s=Math.sign(x);
    wall(S,G,x,za,x,zb,-.4,19.5,1,zone,[{w:3.3,sill:6.9,spring:13.2,glass:g}]);
    for(const y of [4.1,6.4]) box(S,x+s*.55,(za+zb)/2,.4,Math.abs(zb-za),y,y+.3,zone);
    prism(S,x+s*.6,(za+zb)/2,PI/2,4.3,16.4,21.4,.35,zone); };
  const pier=(x,z,zone)=>{const s=Math.sign(x); box(S,x+s*.8,z,2.6,1.25,-.4,6.6,zone); box(S,x+s*.5,z,2,1.25,6.6,20.2,zone); box(S,x+s*.5,z,2.3,1.5,20.2,21,zone); garg(S,x+s*1.4,19,z,s,0,zone);};
  for(const s of sides){
    for(let i=0;i<5;i++) bay(25*s,zN[i],zN[i+1],'nave','gN');
    for(let i=1;i<6;i++) pier(25*s,zN[i],'nave');
    rail(S,25*s,14.3,25*s,47.5,19.5,'nave');
    bay(25*s,-14.3,-21.15,'apse','gA'); bay(25*s,-21.15,-28,'apse','gA'); pier(25*s,-21.15,'apse');
    rail(S,25*s,-14.3,25*s,-28,19.5,'apse');
  }

  /* ---------- Pilares y arquerías ---------- */
  const pil=(x,z,r,top,zone)=>{ cyl(S,x,z,r*1.45,r*1.45,.8,2.2,zone,8,PI/8); cyl(S,x,z,r,r,2.2,top,zone,14);
    const nk=r>.9?8:4; for(let k=0;k<nk;k++){const q=k*2*PI/nk; cyl(S,x+Math.cos(q)*r,z+Math.sin(q)*r,r*(k%2&&nk>4?.2:.32),r*(k%2&&nk>4?.2:.32),2.2,top,zone,7);} cyl(S,x,z,r*1.35,r*1.35,top-.7,top,zone,8,PI/8); };
  const arc=(ax,az,bx,bz,zone,y1,spring)=>{const L=Math.hypot(bx-ax,bz-az); wall(S,G,ax,az,bx,bz,9,y1,1,zone,[{w:L-1.6,sill:9.02,spring,k:.85,hood:1}]);};
  for(const s of sides){
    for(const z of zN.slice(0,5)){ pil(7*s,z,.95,20,'naveHi'); pil(15.3*s,z,.7,12.5,'nave'); pil(22.2*s,z,.6,12.5,'nave'); }
    const zz=[7.1,...zN];
    for(let i=0;i<6;i++){ arc(7*s,zz[i],7*s,zz[i+1],'naveHi',20.3,14); arc(15.3*s,zz[i],15.3*s,zz[i+1],'nave',17.4,11.2); }
    for(const z of [-14.3,-21.15,-28]){ pil(15.3*s,z,.7,12.5,'col'); if(z>-28) pil(22.2*s,z,.6,12.5,'col'); }
    for(const [a,b] of [[-7.1,-14.3],[-14.3,-21.15],[-21.15,-28]]) arc(15.3*s,a,15.3*s,b,'col',17.4,11.2);
    for(const z of [-7.1,7.1]) for(const x of [15.3,22.2]) pil(x*s,z,.9,20,s>0?'tn':'ts');
  }
  for(let i=1;i<7;i++){const a=i*PI/7; pil(15.6*Math.cos(a),cz-15.6*Math.sin(a),.7,12.5,'col');}
  for(let i=0;i<7;i++){const a=i*PI/7,b=a+PI/7; arc(15.6*Math.cos(a),cz-15.6*Math.sin(a),15.6*Math.cos(b),cz-15.6*Math.sin(b),'col',17.4,11.2);}

  /* ---------- Nave alta y presbiterio ---------- */
  const hi=(ax,az,bx,bz,zone,g,w)=>{ const L=Math.hypot(bx-ax,bz-az), tri=L>5?[-1.8,0,1.8]:[-.65,.65], tw=L>5?1.2:.9;
    wall(S,G,ax,az,bx,bz,20.3,36,1,zone,[...tri.map(c=>({c,w:tw,sill:20.9,spring:22.1})),{w,sill:24.6,spring:30.6,glass:g}]); rail(S,ax,az,bx,bz,36,zone,1.3); };
  const cz2=-30.5, I=[]; for(let i=0;i<=7;i++){const a=i*PI/7; I.push([7.2*Math.cos(a),cz2-7.2*Math.sin(a),a]);}
  for(let i=0;i<7;i++){ const A=I[i],B=I[i+1]; hi(A[0],A[1],B[0],B[1],'pres','gP',1.8); wall(S,G,A[0],A[1],B[0],B[1],2,20.3,.9,'pres',[{w:2.1,sill:2.05,spring:12.5}]); }
  I.forEach(([x,z,a])=>{const c=Math.cos(a),s=-Math.sin(a); cyl(S,x,z,.6,.6,2,20.3,'pres',12); box(S,x+c*.6,z+s*.6,.9,1.3,20.3,36.4,'pres',a+PI/2); box(S,x+c*.6,z+s*.6,1.2,1.6,36.4,38,'pres',a+PI/2); });
  const zP=[-7.1,-14.9,-22.7,-30.5];
  for(const s of sides){
    for(let i=0;i<3;i++){ hi(7.2*s,zP[i],7.2*s,zP[i+1],'pres','gP',3); arc(7*s,zP[i],7*s,zP[i+1],'pres',20.3,14); }
    for(const z of [zP[1],zP[2]]){ pil(7*s,z,.95,20,'pres'); box(S,8*s,z,1.4,1,20.3,37.4,'pres'); for(const q of [-.62,0,.62]) cyl(S,(q?6.35:6.05)*s,z+q,.24,.24,2,27,'pres',7); cyl(S,6.15*s,z,.75,.75,26.5,27.1,'pres',8,PI/8); }
    const zz=[7.1,...zN];
    for(let i=0;i<6;i++){ hi(7.2*s,zz[i],7.2*s,zz[i+1],'naveHi','gN',3); if(i) {box(S,8*s,zz[i],1.4,1,20.3,37.4,'naveHi'); for(const q of [-.62,0,.62]) cyl(S,(q?6.35:6.05)*s,zz[i]+q,.24,.24,2,27,'naveHi',7); cyl(S,6.15*s,zz[i],.75,.75,26.5,27.1,'naveHi',8,PI/8);} }
  }
  /* ---------- Crucero y torreón ---------- */
  for(const x of sides)for(const z of sides){ pil(7*x,7.1*z,1.35,24,'cross'); box(S,7.2*x,7.2*z,2,2,24,42.3,'cross'); pin(S,7.4*x,7.4*z,.8,42,43.4,46,'cross'); }
  for(const s of sides){
    wall(S,G,-7,7.1*s,7,7.1*s,20,36.6,1.2,'cross',[{w:11.4,sill:20.05,spring:23,k:.85}]); wall(S,G,7*s,-7.1,7*s,7.1,20,36.6,1.2,'cross',[{w:11.4,sill:20.05,spring:23,k:.85}]);
    const ops=[-4,0,4].map(c=>({c,w:1.6,sill:38.2,spring:40,glass:'gP'}));
    wall(S,G,-7.2,7.4*s,7.2,7.4*s,36.6,42,1,'cross',ops); wall(S,G,7.4*s,-7.2,7.4*s,7.2,36.6,42,1,'cross',ops);
    rail(S,-7.2,7.4*s,7.2,7.4*s,42,'cross'); rail(S,7.4*s,-7.2,7.4*s,7.2,42,'cross');
  }
  put(R,new T.ConeGeometry(9.6,2.4,4,1),at(0,43,0,PI/4),'rP',()=>9); crossF(S,0,43.8,0,2.1,'cross');

  /* ---------- Testeros: norte, sur y pies ---------- */
  const layers=(W,H,w0,dw,n,spring,k,z0,dz,zone,y0=-.4,sill)=>{ for(let i=0;i<n;i++) wall(S,G,-W/2,z0+i*dz,W/2,z0+i*dz,y0,H,dz,zone,[{w:w0+i*dw,sill:sill??y0+.02,spring:spring,k}]); };
  const crown=(hw,zone,g)=>{ // cuerpo alto con piñón escalonado y torrecillas
    wall(S,G,-hw,0,hw,0,20.3,36.4,1,zone,[{w:6.4,sill:21.6,spring:27.4,k:.85,great:1,glass:g}]);
    layers(hw*2-1,35.6,7,1,4,27.6,.85,.75,.45,zone,20.3); box(S,0,2.6,hw*2-1,.5,35.4,35.9,zone);
    prism(S,0,.2,0,hw*2,36.4,40.6,1,zone);
    for(let i=0;i<8;i++){const t=(i+.5)/8, y=36.4+4.2*t; for(const s of sides) box(S,s*hw*(1-t),.3,hw/8+.04,1.1,y-.8,y+1.1,zone);}
    crossF(S,0,41.2,.3,2,zone);
    for(const s of sides){ box(S,s*(hw+.4),.2,2.1,2.4,19.5,38.6,zone); for(const [a,b2] of [[22,29.5],[30.5,34.5]]){ box(S,s*(hw+.4)-.7,1.45,.18,.2,a,b2,zone); box(S,s*(hw+.4)+.7,1.45,.18,.2,a,b2,zone); } box(S,s*(hw+.4),.3,2.5,2.8,35,35.6,zone); prism(S,s*(hw+.4),1.3,0,1.9,38.2,40.4,.3,zone); pin(S,s*(hw+.4),.2,.75,38.6,39.6,44.2,zone); }
  };
  for(const s of sides){
    const zone=s>0?'tn':'ts';
    M=at(31*s,0,0,s*PI/2);
    wall(S,G,-7.3,-.3,7.3,-.3,-.4,20.3,1,zone,[{w:5.6,sill:1.2,spring:7.6,k:.85,portal:5.7,glass:'gN'}]);
    layers(13.4,18.4,6.1,1.05,5,7.8,.86,.35,.42,zone); box(D,0,-.1,5.5,.3,1.2,5.5,'gN'); for(const q of sides) for(const y of [2,3.3,4.6]) box(D,q*1.35,.12,2.1,.12,y-.45,y+.5,'gN');
    for(const q of sides){ const mm=at(0,0,2.45); ring(S,mm,q*5.4,16.6,.85,.2,zone,14); for(let k=0;k<4;k++) ring(S,mm,q*5.4+Math.cos(k*PI/2)*.36,16.6+Math.sin(k*PI/2)*.36,.3,.1,zone,8); for(let i=0;i<3;i++) box(S,q*(3.4+i*.55),.95+i*.42,.3,.3,1,7.6,zone); } box(S,0,1.6,13.8,2.6,18.4,19,zone); rail(S,-6.9,2.6,6.9,2.6,19,zone);
    for(const q of sides){ wall(S,G,q>0?7.3:-14.3,0,q>0?14.3:-7.3,0,-.4,19.5,1,zone,[{w:3.1,sill:6.9,spring:13,glass:'gN'}]); rail(S,q*7.6,0,q*14.3,0,19.5,zone);
      box(S,q*7.7,.7,2,2.6,-.4,19.6,zone); box(S,q*14.2,.1,1.9,1.9,-.4,20.4,zone); pin(S,q*14.2,.1,.8,20.4,21.8,26,zone); }
    crown(7.3,zone,'gN');
    for(let k=0;k<4;k++) box(S,0,3.6+(3-k)*.55-.2,14+(3-k)*1.2,3.4,-.3+k*.3,k*.3+.2,zone);
    M=new T.Matrix4();
    for(const q of sides){ wall(S,G,25*s,14.3*q,31*s,14.3*q,-.4,19.5,1,zone,[{w:2.6,sill:6.9,spring:13.2,glass:'gN'}]); rail(S,25*s,14.3*q,31*s,14.3*q,19.5,zone);
      hi(7.2*s,7.2*q,15.3*s,7.2*q,zone,'gN',3); hi(15.3*s,7.2*q,22.2*s,7.2*q,zone,'gN',3); hi(22.2*s,7.2*q,30.6*s,7.2*q,zone,'gN',3);
      arc(7*s,7.1*q,15.3*s,7.1*q,zone,20.3,14); arc(15.3*s,7.1*q,22.2*s,7.1*q,zone,20.3,14); arc(22.2*s,7.1*q,31*s,7.1*q,zone,20.3,14);
      for(const x of [15.3,22.2]) box(S,x*s,8*q,1,1.4,20.3,37.4,zone); }
  }
  M=at(0,0,47.5);
  wall(S,G,-25,0,25,0,-.4,20.3,1.4,'nave',[{w:5,sill:1.2,spring:6,k:.9},{c:-14.8,w:3.2,sill:1.2,spring:5.4,k:.9},{c:14.8,w:3.2,sill:1.2,spring:5.4,k:.9}]);
  for(const [c,w,sp] of [[0,5,6],[-14.8,3.2,5.4],[14.8,3.2,5.4]]){ box(D,c,0,w,.3,1.2,sp-.9,'gN'); box(S,c,.1,w,.6,sp-.9,sp-.4,'nave');
    const q=new T.Shape(); arch(q,c,w-.1,sp-.4,sp,.9); const g=new T.ExtrudeGeometry(q,{depth:.3,bevelEnabled:false}); g.translate(0,0,-.2); put(S,g,new T.Matrix4(),'nave');
    for(let i=0;i<4;i++) wall(S,G,c-w/2-2.4,.9+i*.4,c+w/2+2.4,.9+i*.4,.6,sp+w*.75+3,.4,'port',[{w:w+.5+i*.8,sill:.62,spring:sp,k:.88}]);
    if(c) for(const o of [-.7,.1,.8]) fig(E,c+o,sp-.35,.25,0,o===.1?1.7:1.3,'tim',()=>5); else { fig(E,0,sp-.2,.3,0,2.5,'tim',()=>3); for(let k=0;k<10;k++){const a=k*PI/9; box(E,1.6*Math.cos(a),.2,.16,.16,sp+.6+1.9*Math.sin(a),sp+.76+1.9*Math.sin(a),'tim',0,()=>6);} } }
  box(S,0,-1.2,8.6,1.6,19.6,20.2,'naveHi'); rail(S,-4.3,-1.9,4.3,-1.9,20.2,'naveHi',1);
  crown(7.9,'naveHi','gN');

  /* ---------- Pórtico ---------- */
  const P='port', fz=14.2;
  for(let k=0;k<4;k++){ const e=(3-k)*.9; box(S,0,8+e/2,47+e*2,16.4+e,-.3+k*.3,k*.3+.25,P); }
  const ports=[[0,18.4,6.4,1.5,5,8.4,.8],[-14.85,11.3,3.4,.95,4,8.4,.9],[14.85,11.3,3.4,.95,4,8.4,.9]];
  for(const [cx,W,w0,dw,n,sp,k] of ports) for(let i=0;i<n;i++){ const z=fz-(n-1-i)*.5; wall(S,G,cx-W/2,z,cx+W/2,z,.6,20.2,.5,P,[{w:w0+i*dw,sill:.62,spring:sp,k}]); }
  box(S,0,fz+.3,41.5,.5,18.5,18.9,P); box(S,0,fz+.4,41.5,.7,20.2,20.7,P); rail(S,-20.5,fz+.2,20.5,fz+.2,20.7,P,1.4);
  for(let i=0;i<37;i++){const x=-18.9+i*1.05; if(Math.abs(Math.abs(x)-9.2)>1) { box(S,x,fz+.33,.16,.3,Math.abs(x)<9?14.8+Math.max(0,3.2-Math.abs(x)*.5):14.6,17.4,P); for(const q of sides) beam(S,[x,17.3,fz+.33],[x+q*.52,18.3,fz+.33],.13,.26,P); if(Math.abs(x)>10.5&&Math.abs(x)<18.6) box(D,x+.52,fz+.27,.2,.1,14.9,16.9,P); } }
  for(const s of sides){
    for(const x of [9.2,20.6]){ box(S,x*s,fz+.3,2.7,3,.3,1.9,P); cyl(S,x*s,fz+.4,1.15,1.15,1.9,8.6,P,8,PI/8); cyl(S,x*s,fz+.4,1.35,1.35,8.4,8.9,P,8,PI/8); cyl(S,x*s,fz+.4,1.05,1.05,8.9,20.2,P,8,PI/8); cyl(S,x*s,fz+.4,1.4,1.4,19.9,20.6,P,8,PI/8); pin(S,x*s,fz+.4,.85,20.6,24.8,29.4,P); }
    wall(S,G,22.4*s,1,22.4*s,fz-.6,.6,20.2,1.2,P,[{w:6,sill:.62,spring:7.4,k:.9}]); rail(S,22.4*s,1,22.4*s,fz,20.4,P,1.4);
    box(S,22.6*s,fz-1.2,2.2,2.2,.3,20.6,P); pin(S,22.8*s,fz-1.2,.8,20.6,23.6,27.6,P); box(S,22.6*s,1.4,2.4,2.4,.3,20.6,P); pin(S,22.6*s,1.4,.8,20.6,23.6,27.6,P);
    pil(6*s,2.8,1.1,12,P); pil(15.4*s,2.2,1,12,P);
    const niche=(x,z,full,o,hh=2.25)=>{ cyl(S,x,z,.2,.24,1.9,4.4,P,7); cyl(S,x,z,.42,.36,4.4,4.8,P,8); pin(S,x,z,.32,7.35,7.75,8.7,P); if(full) fig(E,x,4.8,z,0,hh,'est',()=>o); };
    for(let i=0;i<4;i++) niche(s*(3.55+.75*i),fz-1.55+.5*i,true,i+(s>0?4:0)+.3);            // jambas de la portada central
    for(const q of sides) for(let i=0;i<3;i++) niche(14.85*s+q*(2.05+.48*i),fz-1.05+.5*i,q===-s&&i===2,8+(s>0?.6:0)); // portadas laterales: casi todas vacías
    niche(9.2*s,fz+1.85,true,9+(s>0?.7:.2),2.4); niche(20.6*s,fz+1.85,false,0);
    for(let i=0;i<6;i++) fig(E,s*(3.4+i*.72+(i>2?4.6:0)),4.2,2.7+(i%3)*.1,0,2,P);             // apostolado bajo el pórtico
    for(let i=0;i<6;i++) cyl(S,s*(3.4+i*.72+(i>2?4.6:0)),2.7+(i%3)*.1,.28,.36,.9,4.2,P,8);
    pin(S,14.85*s,fz-3.6,1.7,20.4,22,27.2,P);
  }
  box(S,0,7.2,44,13,19.4,20.3,P);
  M=new T.Matrix4();

  /* ---------- Bóvedas y cubiertas ---------- */
  const fr=(a,b,ax='z')=>p=>10*(p[ax]-a)/(b-a);
  const zz=[7.1,...zN], hL=fr(14,47.5), hH=fr(7,47.6);
  for(let i=0;i<6;i++){ vault(V,-7,7,zz[i],zz[i+1],26.5,35,'rNh',hH);
    for(const s of sides){ vault(V,7*s,15.3*s,zz[i],zz[i+1],12.5,17.5,'rN',fr(7,47.6)); vault(V,15.3*s,22.2*s,zz[i],zz[i+1],12.5,17.5,'rN',fr(7,47.6)); if(i) vault(V,22.2*s,24.6*s,zz[i],zz[i+1],14,17.5,'rN',fr(7,47.6)); } }
  for(let i=0;i<3;i++) vault(V,-7,7,zP[i],zP[i+1],26.5,35,'rP',fr(-38,-7));
  surf(V,(u,v)=>{const a=v*PI,r=7*u;return[r*Math.cos(a),26.5+8.5*pt(u),cz2-r*Math.sin(a)]},8,14,'rP',fr(-38,-7));
  for(const s of sides){
    for(const [a,b] of [[-7.1,-14.3],[-14.3,-21.15],[-21.15,-28]]) for(const [c,d] of [[7,15.3],[15.3,22.2]]) vault(V,c*s,d*s,a,b,12.5,17.5,'rC',fr(-55,-7));
    for(const [c,d] of [[7,15.3],[15.3,22.2],[22.2,30.5]]) vault(V,c*s,d*s,-7,7,26.5,35,'rT',p=>10*(Math.abs(p.x)-7)/24);
    for(const q of sides) vault(V,22.2*s,30.5*s,7.1*q,14.3*q,12.5,17.5,'rT',p=>10*(Math.abs(p.x)-7)/24);
  }
  for(let i=0;i<7;i++) for(const [r0,r1] of [[7.6,15.6],[15.6,24]]) vaultF(V,(u,v)=>{const a=(i+v)*PI/7,r=r0+(r1-r0)*u;return[r*Math.cos(a),12.5+5*Math.max(pt(2*u-1),pt(2*v-1)),cz-r*Math.sin(a)]},'rC',fr(-55,-7),.36,8);
  for(let i=0;i<8;i++){const a=i*PI/7; let p=null; for(let k=0;k<=8;k++){const u=k/8*.98,rr=7*u,q=[rr*Math.cos(a),26.2+8.5*pt(u),cz2-rr*Math.sin(a)]; if(p) beam(S,p,q,.4,.4,'rP',fr(-38,-7)); p=q;}}
  // falsa bóveda del crucero: casquete blanco y estrella de ocho puntas
  const hN=()=>9, Y=r=>18.6+Math.sqrt(256-r*r); put(V,new T.SphereGeometry(16,32,6,0,2*PI,0,.46),at(0,18.6,0),'rP',hN);
  { const q=new T.Shape(); q.moveTo(-7,-7);q.lineTo(7,-7);q.lineTo(7,7);q.lineTo(-7,7);q.closePath(); const h=new T.Path(); h.absarc(0,0,6.95,0,2*PI,true); q.holes.push(h); const g=new T.ShapeGeometry(q,24); g.rotateX(PI/2); put(V,g,at(0,Y(7),0),'rP',hN);
    const P=(r,a)=>[r*Math.cos(a),Y(r)-.16,r*Math.sin(a)], poly=(f,n,w)=>{let p=f(0);for(let i=1;i<=n;i++){const c=f(i/n);beam(S,p,c,w,.3,'rP',hN);p=c;}};
    poly(t=>P(6.75,t*2*PI),36,.55); poly(t=>P(1.15,t*2*PI),14,.28);
    for(let i=0;i<8;i++){ const a=i*PI/4; for(const s of sides) poly(t=>P(1.2+5.2*t,a+s*.36*Math.sin(t*PI)*(1-.35*t)),8,.26); const c=[4.95*Math.cos(a+PI/8),4.95*Math.sin(a+PI/8)]; poly(t=>{const x=c[0]+1.12*Math.cos(t*2*PI),z=c[1]+1.12*Math.sin(t*2*PI);return[x,Y(Math.hypot(x,z))-.16,z];},14,.24); beam(S,P(1.2,a+PI/8),P(3.8,a+PI/8),.22,.28,'rP',hN); } }

  /* ---------- Interior: presbiterio, bancos, museo ---------- */
  for(let k=0;k<4;k++) box(X,0,-20.4+k*.3,13-k*.02,24.6-k*.6,1.15,1.6+k*.36,'mob');
  box(X,0,-13,3.4,1.2,2.68,3.75,'mob'); box(X,0,-13,4,1.6,3.75,3.92,'mob'); box(X,-4.6,-10.6,.8,.7,2.68,4,'mob');
  for(let i=0;i<5;i++) box(D,(i-2)*1.25,-26,1,.9,2.68,i===2?5:4.2,'mob');
  box(D,3.4,-15,.22,.18,2.68,7.4,'mob'); box(D,3.4,-15,2.3,.18,6.1,6.32,'mob'); fig(E,3.4,4.15,-14.8,0,2.2,'mob'); box(E,3.4,-14.82,1.9,.12,6.02,6.2,'mob'); fig(E,0,6.2,-29,0,2.3,'mob'); cyl(S,0,-29,.6,.45,2,6.2,'mob',10);
  for(const s of sides){ for(let i=0;i<8;i++) box(D,s*5.9,-24+i*1.35,.8,1.2,2.68,4.9,'mob');
    for(let i=0;i<26;i++){ const z=11+i*1.18; box(D,s*3.55,z,4.5,.42,1.62,1.7,'mob'); box(D,s*3.55,z+.24,4.5,.07,1.7,2.18,'mob'); for(const q of [-2.22,2.22]) box(D,s*3.55+q,z+.05,.1,.6,1.2,2.24,'mob'); } }
  for(let i=0;i<7;i++){ const a=(i+.5)*PI/7, C=Math.cos(a), Q=-Math.sin(a), ry=a+PI/2; box(X,20.4*C,cz+20.4*Q,4.6,.18,2.1,5.2,'mus',ry); for(const o of [-1.7,1.7]) box(X,17.6*C+Math.cos(ry)*o,cz+17.6*Q-Math.sin(ry)*o,1.1,.8,2.1,3.2,'mus',ry); box(D,20.25*C,cz+20.25*Q,2,.1,3,4.8,'mus',ry); }
  surf(R,(u,v)=>{const a=v*PI,q=[7.6*Math.cos(a),cz2-7.6*Math.sin(a)],o=[24.4*Math.cos(a),cz-25*Math.sin(a)];return[q[0]+(o[0]-q[0])*u,22.6-3.2*u,q[1]+(o[1]-q[1])*u]},2,42,'rC',fr(-55,-7));
  for(const s of sides){
    surf(R,(u,v)=>[s*(7.6+17*u),22.6-3.2*u,-7-23.5*v],2,6,'rC',fr(-55,-7));
    surf(R,(u,v)=>[s*(7.6+17*u),22.6-3.2*u,14+33.2*v],2,8,'rN',hL);
    for(const q of sides) surf(R,(u,v)=>[s*(7.6+23*v),22.6-3.2*u,q*(7.4+6.6*u)],2,6,'rT',p=>10*(Math.abs(p.x)-7)/24);
    surf(R,(u,v)=>[s*7*u,40-4.2*u,7+40.2*v],2,10,'rNh',hH);
    surf(R,(u,v)=>[s*7*u,39.4-3.6*u,-7-23.5*v],2,8,'rP',fr(-38,-7));
    for(const q of sides) surf(R,(u,v)=>[s*(7+23.6*v),40-4.2*u,q*7*u],2,6,'rT',p=>10*(Math.abs(p.x)-7)/24);
  }
  surf(R,(u,v)=>{const a=v*PI,r=7*u;return[r*Math.cos(a),39.4-3.6*u,cz2-r*Math.sin(a)]},2,21,'rP',fr(-38,-7));

  /* ---------- Andamios: siguen a la zona en obra ---------- */
  const W=bag(); 
  const scaf=(ax,az,bx,bz,y0,y1,zone)=>{ const L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(-(bz-az),bx-ax), n=Math.max(1,Math.round(L/2.7)), nx=(bz-az)/L, nz=-(bx-ax)/L;
    for(const o of [0,1.3]){ for(let i=0;i<=n;i++){const t=i/n; box(W,ax+(bx-ax)*t+nx*o,az+(bz-az)*t+nz*o,.15,.15,y0,y1,zone,ry);}
      for(let y=y0+2;y<y1;y+=2.1) box(W,(ax+bx)/2+nx*o,(az+bz)/2+nz*o,L,.1,y,y+.12,zone,ry); }
    for(let y=y0+2.1;y<y1;y+=4.2) box(W,(ax+bx)/2+nx*.65,(az+bz)/2+nz*.65,L,1.2,y,y+.08,zone,ry); };
  for(let i=0;i<21;i++){const A=O[i],B=O[i+1],f=1.14; scaf(B[0]*f,cz+(B[1]-cz)*f,A[0]*f,cz+(A[1]-cz)*f,0,23,'apse');}
  scaf(28,14.3,28,47.5,0,22,'nave'); scaf(-28,47.5,-28,14.3,0,22,'nave');
  scaf(28,-28,28,-15,0,21,'apse'); scaf(-28,-15,-28,-28,0,21,'apse');
  scaf(36,-9,36,9,0,45,'tn'); scaf(-36,9,-36,-9,0,45,'ts');
  scaf(9.6,14.5,9.6,47,22,39,'naveHi'); scaf(-9.6,47,-9.6,14.5,22,39,'naveHi');
  scaf(9.6,-30,9.6,-9,22,39,'pres'); scaf(-9.6,-9,-9.6,-30,22,39,'pres');
  for(let i=0;i<7;i++){const A=I[i],B=I[i+1],f=1.35; scaf(B[0]*f,cz2+(B[1]-cz2)*f,A[0]*f,cz2+(A[1]-cz2)*f,22,39,'pres');}
  scaf(-9.4,-9.4,9.4,-9.4,36,45,'cross'); scaf(9.4,9.4,-9.4,9.4,36,45,'cross'); scaf(9.4,-9.4,9.4,9.4,36,45,'cross'); scaf(-9.4,9.4,-9.4,-9.4,36,45,'cross');
  scaf(23,66,-23,66,0,24,'port'); scaf(-9,50.4,9,50.4,0,43,'naveHi');

  /* ---------- Proyecto original (fantasma) ---------- */
  const H=[]; const gh=(g,x,y,z,ry=0)=>{ g=g.index?g.toNonIndexed():g; g.applyMatrix4(at(x,y,z,ry)); H.push(g); };
  const gb=(x,z,w,d,y0,y1)=>gh(new T.BoxGeometry(w,y1-y0,d),x,(y0+y1)/2,z);
  const gc=(x,z,r0,r1,y0,y1,n=8)=>gh(new T.CylinderGeometry(r1,r0,y1-y0,n),x,(y0+y1)/2,z,PI/8);
  const gw=(x,z,ry,w,sill,spring,k=1.2)=>{const s=new T.Shape();arch(s,0,w,sill,spring,k,6);const g=new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});g.translate(0,0,-.15);gh(g,x,0,z,ry);};
  const gg=(x,z,ry,w,y0,y1)=>{const s=new T.Shape();s.moveTo(-w/2,y0);s.lineTo(w/2,y0);s.lineTo(0,y1);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false});gh(g,x,0,z,ry);};
  const gp=(x,z,r,y0,y1)=>{gc(x,z,r,r,y0,y0+(y1-y0)*.45);gc(x,z,r*1.2,.03,y0+(y1-y0)*.45,y1);};
  for(const s of sides){ const x=15.6*s, z=55.6;
    gb(x,z,14.6,15,0,33); gb(x,z,13.4,13.8,33,53); gc(x,z,5,4.6,53,66); gc(x,z,5,.1,66,97);
    for(const a of sides)for(const b of sides){ gb(x+a*7,z+b*7.2,2.2,2.2,0,53); gp(x+a*7,z+b*7.2,1.2,53,65); gp(x+a*4.6,z+b*4.6,.7,60,71); }
    for(const c of [-2.7,2.7]){ gw(x+c,z+7.6,0,3,21,28); gw(x+c,z+7.1,0,2.8,35.5,45); gw(x+s*7.4,z+c,PI/2,3,21,28); gw(x+s*6.9,z+c,PI/2,2.8,35.5,45); }
    gg(x,z+7.1,0,8,51,60); gg(x+s*6.7,z,PI/2,8,51,60); gw(x,z+7.7,0,6.5,.5,8,.9); gg(x,z+7.7,0,8,11.5,19);
  }
  gb(0,55.6,16.6,13.4,0,36); gw(0,62.6,0,8.4,21,28.5,.9); gw(0,62.6,0,11,.5,9,.85); gg(0,62.6,0,13,14,25); gg(0,62,0,16,36,49);
  gc(0,0,8.6,8.2,37,56); gc(0,0,8.4,3,56,61); gc(0,0,3,.1,61,69); for(let i=0;i<8;i++){const a=(i+.5)*PI/4; gp(8.9*Math.cos(a),8.9*Math.sin(a),.9,42,63); gw(8.2*Math.cos(i*PI/4),8.2*Math.sin(i*PI/4),PI/2-i*PI/4,3,40,50);}
  const fly=(x0,z0,x1,z1)=>{ const L=Math.hypot(x1-x0,z1-z0), s=new T.Shape(); s.moveTo(0,33.6); s.lineTo(L,28); s.lineTo(L,24.5); s.quadraticCurveTo(L*.55,31,0,31.4); s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:.7,bevelEnabled:false,curveSegments:8}); g.translate(0,0,-.35); gh(g,x0,0,z0,Math.atan2(-(z1-z0),x1-x0)); gb(x1,z1,1.9,1.9,20,29); gp(x1,z1,.95,29,37); };
  for(const s of sides){ for(const z of zN.slice(1,5)) fly(8.6*s,z,24.6*s,z); for(const z of [-14.9,-22.7]) fly(8.6*s,z,24.6*s,z); for(const z of zN.slice(1,5)) gp(8*s,z,.6,37.4,43);
    for(const q of sides){ gp(31.2*s,q*7.7,1.2,38,53); gp(31.2*s,q*14.2,1.1,21,35);} }
  for(let i=1;i<7;i++){const a=i*PI/7,c=Math.cos(a),d=-Math.sin(a); fly(8.6*c,cz2+8.6*d,24*c,cz+24*d); gp(8*c,cz2+8*d,.6,38,43.5);}

  const geo=b=>{const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3)); g.setAttribute('zn',new T.Float32BufferAttribute(b.z,1)); g.setAttribute('ah',new T.Float32BufferAttribute(b.h,1)); if(b.u.length) g.setAttribute('gu',new T.Float32BufferAttribute(b.u,3)); return g;};
  const gpos=[],gl=[]; for(const g of H){ const a=g.attributes.position.array; for(let i=0;i<a.length;i++) gpos.push(a[i]); const e=new T.EdgesGeometry(g,24).attributes.position.array; for(let i=0;i<e.length;i++) gl.push(e[i]); }
  const ghost=new T.BufferGeometry(); ghost.setAttribute('position',new T.Float32BufferAttribute(gpos,3)); ghost.computeVertexNormals();
  const lines=new T.BufferGeometry(); lines.setAttribute('position',new T.Float32BufferAttribute(gl,3));
  const foot=[]; for(const p of O) foot.push([p[0],p[1]]); foot.push([-25,-28],[-25,-14.3],[-31,-14.3],[-31,14.3],[-25,14.3],[-25,47.5],[-23.5,47.5],[-23.5,63],[23.5,63],[23.5,47.5],[25,47.5],[25,14.3],[31,14.3],[31,-14.3],[25,-14.3],[25,-28]);
  return {stone:geo(S),glass:geo(G),roof:geo(R),vault:geo(V),floor:geo(F),wood:geo(W),door:geo(D),statue:geo(E),mus:geo(X),ghost,lines,foot,apse:O};
}
return {ZONES, evalZone, buildModel};
})();
