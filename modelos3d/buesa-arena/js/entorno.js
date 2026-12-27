// Entorno real del pabellón, medido por scripts/buesa_entorno.py: x al este, z al sur, en metros desde su eje.
const RECURSOS=document.documentElement.dataset.recursos,photoURL=n=>RECURSOS+'fotos/buesa-'+n+'.jpg';
let entorno=null;
const cargaEntorno=()=>entorno||=fetch(RECURSOS+'materia/buesa-entorno.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{entorno=null;throw e});
async function imagen(name,size){
  const blob=await(await fetch(photoURL(name))).blob();let img;
  try{img=await createImageBitmap(blob,{resizeWidth:size,resizeHeight:size,resizeQuality:'high',imageOrientation:'flipY'})}
  catch{img=await new THREE.ImageLoader().loadAsync(photoURL(name))}
  const map=new THREE.Texture(img);map.flipY=!(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap);
  map.encoding=THREE.sRGBEncoding;map.anisotropy=8;map.needsUpdate=true;map.onUpdate=()=>{img.close?.();map.onUpdate=null};
  return map;
}
function hojas(){
  // Una mata de hojas con transparencia, dibujada una sola vez.
  const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),r=semilla(77);
  for(let i=0;i<300;i++){
    const a=r()*TAU,d=Math.pow(r(),.62)*112,l=6+r()*8,k=70+i/300*150;
    g.save();g.translate(128+cos(a)*d,128+sin(a)*d);g.rotate(r()*TAU);
    g.fillStyle='rgb('+[k*.93,k,k*.82].map(v=>v|0)+')';g.beginPath();g.ellipse(0,0,l,l*.46,0,0,TAU);g.fill();
    g.strokeStyle='#0002';g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore();
  }
  const map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;return map;
}
let follaje;
function arbol(){
  if(follaje)return follaje;
  const r=semilla(31),pos=[],nor=[],uv=[],col=[],v=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3(),n=new THREE.Vector3(),o=new THREE.Vector3();
  // Copa unidad, radio 1 y altura 1: siete ramas gruesas de talla desigual, cada una con sus matas.
  const ramas=[[0,.68,0,.5],[.42,.5,.1,.5],[-.36,.55,.3,.46],[-.12,.45,-.46,.5],[.3,.33,-.34,.4],[.1,.36,.5,.42],[-.52,.36,-.12,.4]],por=LIGERO?3:9;
  for(const [cx,cy,cz,rr] of ramas)for(let i=0;i<por;i++){
    const h=1-1.7*(i+.5)/por,a=i*2.39996+cx*9,q=Math.sqrt(Math.max(0,1-h*h)),d=rr*(.72+.34*r());
    n.set(cos(a)*q,h,sin(a)*q);v.set(cx+n.x*d,cy+n.y*d*.62,cz+n.z*d);
    x.set(r()-.5,r()*.8-.4,r()-.5).cross(n).normalize();y.crossVectors(n,x).normalize();
    const s=(LIGERO?.42:.25)+.12*r(),claro=.8+.35*r();
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      const p=v.clone().addScaledVector(x,i*s).addScaledVector(y,j*s*.8);
      pos.push(p.x,p.y,p.z);o.set(p.x,(p.y-.3)*1.4,p.z).normalize().addScaledVector(n,.7).normalize();nor.push(o.x,o.y,o.z);uv.push(i/2+.5,j/2+.5);
      const k=(.42+.7*clamp(p.y,0,1))*claro;col.push(k,k,k);
    }
  }
  const crown=new THREE.BufferGeometry();
  for(const [k,a,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])crown.setAttribute(k,new THREE.Float32BufferAttribute(a,s));
  const mat=new THREE.MeshStandardMaterial({map:hojas(),alphaTest:.42,vertexColors:true,side:THREE.DoubleSide,roughness:.9});
  mat.shadowSide=THREE.DoubleSide;
  // La cara de atrás de cada mata conserva la luz de la copa.
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
  return follaje={crown,mat,trunk:new THREE.CylinderGeometry(.5,.8,1,6,1,true)};
}
// Unos vuelos salieron más claros que otros: se igualan al de 2026.
const CLARO={1989:.62,1991:.8,1995:.62,2001:.66,2007:.56,2011:.5,2012:.48,2019:.72};
function alrededores(m){
  // Se prepara la primera vez que se sale fuera; mientras llega, la explanada ya se ve.
  if(m.around)return m.around;
  const year=m.e.year,north=m.north,keep=o=>{m.assets.add(o);return o};
  const far=keep(new THREE.MeshStandardMaterial({color:0x767a62,roughness:1})),near=keep(new THREE.MeshStandardMaterial({color:0x8a8878,roughness:.95}));
  const plane=(size,x,y,z,mat)=>{const p=new THREE.Mesh(m.plane,mat);p.rotation.x=-Math.PI/2;p.position.set(x,y,z);p.scale.set(size,size,1);p.receiveShadow=true;north.add(p);return p};
  plane(3000,0,-.5,0,far);plane(500,100,-.03,0,near);
  // Alrededor del edificio, el vuelo de 2026 con el doble de detalle.
  const fine=year>=2020&&CALIDAD.suelo>1024?keep(near.clone()):null;if(fine)plane(260,0,-.012,0,fine);
  // El asfalto cercano gana grano y deja de verse borroso a ras de suelo.
  const grano=s=>{
    s.uniforms.grano={value:materia('pavimento').map};s.uniforms.gris={value:[1989,1995].includes(m.e.air)?1:0};
    s.vertexShader='varying vec3 vSuelo;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSuelo=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='uniform sampler2D grano;uniform float gris;varying vec3 vSuelo;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float cerca=smoothstep(190.,20.,length(vViewPosition));
      float g=texture2D(grano,vSuelo.xz/2.6).g*texture2D(grano,vSuelo.zx/17.).g;
      diffuseColor.rgb*=mix(1.,.3+1.3*g,cerca*.8);
      // Los vuelos de 1989 y 1995 son en blanco y negro: se les da un tono de tierra y hierba.
      if(gris>0.)diffuseColor.rgb*=mix(vec3(.92,1.,.68),vec3(1.05,1.,.88),smoothstep(.12,.42,diffuseColor.g));
      `);
  };
  near.onBeforeCompile=grano;if(fine){fine.onBeforeCompile=grano;fine.envMapIntensity=.6}
  const lost=()=>{};near.envMapIntensity=far.envMapIntensity=.6;
  m.around=Promise.all([
    imagen(m.e.air,CALIDAD.suelo).then(map=>{if(m.gone)return map.dispose();keep(map);near.map=map;near.color.setScalar(CLARO[m.e.air]||.87);near.needsUpdate=true;requestDraw()}),
    fine&&imagen('cerca',2048).then(map=>{if(m.gone)return map.dispose();keep(map);fine.map=map;fine.color.setHex(0xf0f0f0);fine.needsUpdate=true;requestDraw()}),
    LIGERO?0:imagen('lejos',CALIDAD.suelo).then(map=>{if(m.gone)return map.dispose();keep(map);far.map=map;far.color.setHex(year<2007?0xb5b49e:0xf0f0f0);far.needsUpdate=true;requestDraw()}),
    cargaEntorno().then(d=>{if(!m.gone)poblar(m,d)})
  ].map(p=>p&&p.catch(lost)));
  return m.around;
}
function poblar(m,data){
  const year=m.e.year,group=m.north;
  /* Edificios vecinos del catastro, los que ya existían ese año. */
  m.target(group,'panel');const rnd=semilla(501),roofs=[];
  for(const [y,h,...p] of data.edificios){
    if(y>year||!y&&year<1995)continue;
    const pts=[];for(let i=0;i<p.length;i+=2)pts.push(new THREE.Vector2(p[i]/10,p[i+1]/10));
    if(pts.length>3&&pts[0].distanceTo(pts.at(-1))<.05)pts.pop();
    const H=h/10,tone=[0xb9b7ae,0xa8a79f,0xc9c4b5,0x9ea5a6,0xb39c87][rnd()*5|0],far=pts[0].length()>520;
    pts.forEach((a,i)=>{
      const b=pts[(i+1)%pts.length],w=a.distanceTo(b);if(w<.3)return;
      const P=(k,y)=>[mix(a.x,b.x,k),y,mix(a.y,b.y,k)];
      m.quad(P(0,-.9),P(1,-.9),P(1,H),P(0,H),tone,1);
      if(far||w<7||H<3.5)return;
      // Una franja de ventanas y algún portón: los huecos reales no se ven desde el aire.
      const nx=(b.y-a.y)/w,nz=-(b.x-a.x)/w,s=THREE.ShapeUtils.isClockWise(pts)?1:-1;
      for(let f=0;f<Math.min(4,Math.max(1,(H/3.6)|0));f++){
        const y0=H<9?H-2.1:1.2+f*3.5,off=v=>[v[0]+nx*s*.06,v[1],v[2]+nz*s*.06];
        if(y0+1.2<H)m.quad(off(P(1.2/w,y0)),off(P(1-1.2/w,y0)),off(P(1-1.2/w,y0+1.15)),off(P(1.2/w,y0+1.15)),0x44525c,1,'cristalera');
      }
    });
    let tris;try{tris=THREE.ShapeUtils.triangulateShape(pts,[])}catch{continue}
    for(const t of tris){const [a,b,c]=t.map(i=>[pts[i].x,H,pts[i].y]);roofs.push(a,b,c)}
  }
  m.flush();
  // Las cubiertas toman el color de la ortofoto lejana.
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(roofs.flat(),3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(roofs.flatMap(()=>[0,1,0]),3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(roofs.flatMap(p=>[p[0]/3000+.5,.5-p[2]/3000]),2));
  const mat=new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide,color:0xcfccc2});m.assets.add(mat);
  if(!LIGERO)imagen('lejos',1024).then(map=>{if(m.gone)return map.dispose();m.assets.add(map);mat.map=map;mat.color.setHex(0xffffff);mat.needsUpdate=true;requestDraw()}).catch(()=>{});
  m.group=group;m.add(g,mat);
  /* Árboles: los de hoy, con su talla de entonces. Antes de 2007 solo se ponen las arboledas alejadas. */
  const {crown,mat:leaf,trunk}=arbol(),size=year>=2026?1:year>=2019?.86:year>=2011?.68:.5,list=[];
  for(let i=0;i<data.arboles.length;i+=5){
    const [x,z,h,r,c]=data.arboles.slice(i,i+5).map((v,k)=>k<4?v/10:v),old=h>9;
    if(year<2007&&!(Math.hypot(x,z)>225&&old))continue;
    if(year<2020&&year>2000&&Math.hypot(x,z)<78&&year<2011)continue;
    const k=old?mix(size,1,.6):size;list.push([x,z,h*k,(r<h*.18?r:Math.max(r,h*.34))*k,c]);
  }
  m.target(group);
  if(list.length){
    const tops=m.instances(crown,leaf,list.length),stems=m.instances(trunk,materia('blanco'),list.length),o=m.tmp,c=new THREE.Color();
    stems.geometry.attributes.color||trunk.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(trunk.attributes.position.count*3).fill(1),3));
    list.forEach(([x,z,h,r,hex],i)=>{
      const base=Math.min(2.1,h*.3);o.rotation.set(0,rnd()*TAU,0);
      o.position.set(x,base,z);o.scale.set(r*(1+.2*rnd()),h-base,r*(1+.2*rnd()));o.updateMatrix();tops.setMatrixAt(i,o.matrix);
      c.setHex(hex);const l=Math.max(.02,(c.r+c.g+c.b)/3),k=clamp(.4/l,1,6);c.setRGB(mix(l,c.r,.5)*.92,mix(l,c.g,.6)*1.04,mix(l,c.b,.6)*.62);tops.setColorAt(i,c.multiplyScalar(k*(.82+.36*rnd())));
      o.position.set(x,(base+h*.35)/2,z);o.scale.set(.09+h*.014,base+h*.35,.09+h*.014);o.updateMatrix();
      stems.setMatrixAt(i,o.matrix);stems.setColorAt(i,c.setHex(0x6b5c4c));
    });o.rotation.set(0,0,0);
    m.trees=tops;
  }
  /* Montes de la Llanada con su perfil real, el mismo que usa el paseo por la ciudad. */
  const alto=data.horizonte,N=alto.length,at=[],tint=[],faces=[],tierra=[[.2,.21,.12],[.13,.17,.1],[.1,.14,.13]];
  for(let j=0;j<3;j++)for(let i=0;i<=N;i++){
    const a=((i%N+.5)/N-.5)*TAU,d=[1420,2500,3900][j],y=[-.8,alto[i%N]/255*.25*2500*.35,alto[i%N]/255*.25*3900][j];
    at.push(sin(a)*d,y,-cos(a)*d);tint.push(...tierra[j]);
    if(j&&i<N){const k=j*(N+1)+i;faces.push(k,k+1,k-N-1,k+1,k-N,k-N-1)}
  }
  const sierra=new THREE.BufferGeometry();sierra.setAttribute('position',new THREE.Float32BufferAttribute(at,3));sierra.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  sierra.setIndex(faces);sierra.computeVertexNormals();
  const monte=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.5,side:THREE.DoubleSide});m.assets.add(sierra);m.assets.add(monte);
  const montes=new THREE.Mesh(sierra,monte);montes.frustumCulled=false;group.add(montes);
  if(year>=2007&&year!==2011)coches(m,year);
  requestDraw();
}
function coches(m,year){
  // Coches y farolas en las calles del aparcamiento: su número y color son de ambiente.
  m.target(m.north,'acero');const rnd=semilla(year*3),tones=[0xe4e6e7,0x24272b,0x7b8288,0x9c1f22,0x27456f,0xc8c9c6,0x45484c],list=[];
  for(let j=0;j<150;j++){
    const row=j%5,a=.35+rnd()*2.05,r=[93,112,131,150,169][row]+(j%2?2.4:-2.4),x=r*sin(a-.62),z=r*cos(a-.62);
    if(Math.hypot(x-213,z-13)<50||rnd()<.35)continue;
    list.push([[x,0,z],a-.62+(rnd()<.5?Math.PI:0)+(rnd()-.5)*.06,tones[rnd()*tones.length|0],.94+rnd()*.12]);
  }
  const {body,glass}=turismo();
  for(const [g,name] of [[body,'coche'],[glass,'coche']]){
    const b=m.instances(g,materia(name),list.length);
    list.forEach(([p,a,c,k],i)=>m.put(b,i,p,[k,k,k],a,g===body?c:0xffffff));
  }
  const lamps=[];
  for(let i=0;i<30;i++){
    const a=i*TAU/30,p=[-81*sin(a),0,81*cos(a)];
    m.rod(p,site(p,0,4.4),.11,0x3c4648);m.panel(p,.46,.3,.46,0,0xe9e4d2,4.55,'blanco');
    lamps.push(site(p,0,4.6));
  }
  m.flush();halos(m,m.north,lamps,1.1,true);
}

/* Puntos de luz con su resplandor. Los de la calle solo se encienden de noche. */
let halo;
function halos(m,group,points,size,calle=false){
  if(!points.length)return;
  if(!halo){
    const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),f=g.createRadialGradient(32,32,0,32,32,32);
    f.addColorStop(0,'#fff');f.addColorStop(.16,'#ffffffa0');f.addColorStop(.45,'#ffffff24');f.addColorStop(1,'#fff0');g.fillStyle=f;g.fillRect(0,0,64,64);halo=new THREE.CanvasTexture(cv);
  }
  const make=(pts,s,color)=>{
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    const mat=new THREE.PointsMaterial({map:halo,size:s,color:new THREE.Color(color),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const p=new THREE.Points(g,mat);m.assets.add(g);m.assets.add(mat);group.add(p);return p;
  };
  const list=[make(points,size,calle?0xffc27a:0xffdca6)];list[0].material.color.multiplyScalar(calle?2.4:.7);
  if(calle){
    const g=new THREE.PlaneGeometry(17,17);g.rotateX(-Math.PI/2);const mat=new THREE.MeshBasicMaterial({map:halo,color:new THREE.Color(0xffb067).multiplyScalar(.34),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const spots=new THREE.InstancedMesh(g,mat,points.length),M=new THREE.Matrix4();points.forEach((p,i)=>spots.setMatrixAt(i,M.makeTranslation(p[0],.07,p[2])));
    spots.frustumCulled=false;m.assets.add(g);m.assets.add(mat);group.add(spots);list.push(spots);
    m.night=list;list.forEach(o=>o.visible=false);
  }
}

let auto;
function turismo(){
  // Carrocería: secciones transversales de delante atrás. Los cristales son otra malla más oscura.
  if(auto)return auto;
  const make=(rows,tone)=>{
    const pos=[],col=[],n=rows[0].length;
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++)for(const [a,b] of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){pos.push(...rows[a][b]);const k=tone(rows[a][b]);col.push(...k)}
    return[pos,col];
  };
  const join=parts=>{const g=new THREE.BufferGeometry();for(const [k,i] of [['position',0],['color',1]])g.setAttribute(k,new THREE.Float32BufferAttribute(parts.flatMap(p=>p[i]),3));g.computeVertexNormals();return g};
  // z, semiancho, cota del capó o la cintura, cota del techo.
  const S=[[2.14,.62,.5,.5],[2.08,.78,.66,.66],[1.75,.86,.78,.78],[.95,.9,.9,.92],[.3,.91,.93,1.4],[-.35,.91,.94,1.47],[-1.15,.9,.96,1.42],[-1.72,.87,.98,1.05],[-2.02,.82,.95,.95],[-2.12,.72,.6,.6]];
  const low=.22,shape=S.map(([z,w,b])=>[[-w*.93,low,z],[-w,.42,z],[-w,b-.08,z],[-w*.94,b,z],[w*.94,b,z],[w,b-.08,z],[w,.42,z],[w*.93,low,z]]);
  const cabin=S.slice(3,8),shell=cabin.map(([z,w,b,r])=>[[-w*.93,b-.02,z],[-w*.76,r-.03,z],[w*.76,r-.03,z],[w*.93,b-.02,z]]),top=cabin.slice(1,4).map(([z,w,b,r])=>[[-w*.78,r-.06,z],[-w*.7,r,z],[w*.7,r,z],[w*.78,r-.06,z]]);
  const paint=()=>[1,1,1],black=()=>[.012,.014,.017],parts=[make(shape,paint),make(top,paint)];
  const extra=[make(shell,black)];
  for(const sx of [-1,1])for(const z of [-1.32,1.36]){
    const ring=[];for(const x of [.72,.93])ring.push(Array.from({length:13},(_,i)=>[sx*x,.32+.32*sin(i*TAU/12),z+.32*cos(i*TAU/12)]));
    extra.push(make(ring,black));extra.push(make([ring[1],ring[1].map(p=>[p[0],.32+(p[1]-.32)*.6,z+(p[2]-z)*.6])],black));extra.push(make([ring[1].map(p=>[p[0]+sx*.004,.32+(p[1]-.32)*.6,z+(p[2]-z)*.6]),ring[1].map(p=>[p[0]+sx*.004,.32,z])],()=>[.42,.43,.45]));
  }
  for(const sx of [-1,1]){
    extra.push(make([[[sx*.42,.6,2.12],[sx*.74,.62,2.09]],[[sx*.42,.72,2.0],[sx*.76,.74,1.93]]],()=>[.9,.9,.86]));
    extra.push(make([[[sx*.5,.66,-2.13],[sx*.78,.66,-2.1]],[[sx*.5,.86,-2.08],[sx*.8,.86,-2.05]]],()=>[.4,.01,.01]));
  }
  return auto={body:join(parts),glass:join(extra)};
}
