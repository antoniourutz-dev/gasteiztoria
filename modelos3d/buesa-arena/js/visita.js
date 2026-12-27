const canvas=$('scene'),stage=$('world'),viewer=$('viewer');
const clampYear=y=>epochs.find(e=>e.year===+y)||epochs.at(-1);
const capacity=e=>e.capacity?e.capacity.toLocaleString('de-DE')+t(' localidades',' eserleku'):e.year===1989?t('Recinto ferial','Azoka-esparrua'):t('En obras','Obretan');
const seatLabel=s=>t('Sector\u00a0','Sektorea\u00a0')+s.row.s.code+' · '+t('Fila\u00a0','Ilara\u00a0')+(s.row.n+1)+' · '+t('Asiento\u00a0','Eserlekua\u00a0')+s.number;
let toastId;
function toast(message){$('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,3300)}
memoria.poner('abriendo','1');
const renderer=new THREE.WebGLRenderer({canvas,antialias:LIGERO,powerPreference:'high-performance'});
renderer.setClearColor(0x07090d,1);renderer.info.autoReset=false;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const camera=new THREE.PerspectiveCamera(54,1,.08,1050),revelado=new Revelado(renderer),luz=new Iluminacion(renderer);
cargarCielo(luz,()=>{sello='';requestDraw()});
const worlds=new Map();
function makeWorld(e){
  if(worlds.has(e.year))return worlds.get(e.year);
  const m=new Building(e);
  m.layout=makeLayout(e);buildCourt(m,e);m.target(m.inner);buildStands(m,e,m.layout);m.flush();
  if(conSalas(e)){tunel(m);salaVip(m);sillasDePista(m);if(e.year>=2025)titulos(m)}
  shell(m,e);roof(m,e);
  halos(m,m.inner,m.glow,.85);
  if(e.year===2011){
    m.target(m.dome,'acero');
    for(let i=0;i<24;i++)m.rod(polar(36,i*TAU/24,4.6),[0,40,0],.09,0x33302a);
    m.rod([0,40,0],[0,74,0],.3,0x33302a);m.panel([0,40.6,0],1.4,2.2,1.4,0,0xc7962a);
    m.flush();
  }
  worlds.set(e.year,m);return m;
}
let current,alternate,place='tribuna',seat=null,people=false,zoom=1,yaw=0,pitch=0;
let inmersiva=false,enTiempo=false,techo=false,mirador='tribuna',mando=[0,0],andar=0;
let dron=null,eligiendo=false,candidata=null,paseo=null,lugar='tribuna',reloj=0;const teclas=new Set();
let width,height,frame=0,toma=0,sello='',vuelo=null,luzDentro='partido',luzFuera='dia',route=0,timer=0,walking=[0,0];
const eq=(a,b)=>a&&a.e.year===+b;
function stops(e){
  return [
    ...(e.capacity?[
      ['tribuna',t('Tribuna','Tribuna'),[7.45,8.05,24.5],[0,6.3,0],65],
      ['fondo',t('Tras el tablero','Taularen atzetik'),[-27.3,5.25,2.4],[2,4,0],51],
      ['banco',t('Banquillo','Aulkia'),[-6.9,1.34,10.05],[-1.2,3.7,-1],70],
      ...(conSalas(e)?[['silla',t('Silla de pista','Kantxako aulkia'),[3.2,1.25,-11.15],[-.6,2.3,3],72]]:[]),
      ['aro',t('Bajo el aro','Uztaipean'),[14.6,1.7,5.1],[10.2,2.7,-.6],70],
      ['centro',t('En la pista','Kantxan'),[0,1.7,0],[-13,4,0],73],
      ...(e.year>=1998?[['marcador',t('Marcador','Markagailua'),[0,1.78,-12],[0,e.year<2012?11.8:15,0],68]]:[]),
      ...(e.year>=2012?[['cuarto',t('Cuarto nivel','Laugarren maila'),[-17,21.9,41],[0,6,0],58]]:[]),
      ...(conSalas(e)?[
        ['vip',t('Sala VIP','VIP aretoa'),vip(5,mix(VIP.a0,VIP.a1,.115),VIP.y+1.68),vip(3.4,mix(VIP.a0,VIP.a1,.6),VIP.y+1.1),72],
        ['palco',t('Palco VIP','VIP palkoa'),vip(-.05,mix(VIP.a0,VIP.a1,.32),VIP.y+1.42),[0,2.4,0],66],
        ['tunel',t('Túnel de jugadores','Jokalarien tunela'),enTunel(.3,1.72,11),enTunel(-.2,1.9,-9),70],
        ['pasillo',t('Pasillo de vestuarios','Aldageletako korridorea'),polar(45.7,23.5*GRADO,1.7),polar(45.9,37*GRADO,1.55),72],
        ['local',t('Vestuario del Baskonia','Baskoniaren aldagela'),enSala(SALAS.local,3.5,1.68,SALAS.local.r1-1.1),enSala(SALAS.local,-1.5,1.2,SALAS.local.r0),78],
        ['visitante',t('Vestuario visitante','Kanpokoen aldagela'),enSala(SALAS.visitante,-3,1.68,SALAS.visitante.r1-1),enSala(SALAS.visitante,1.4,1.2,SALAS.visitante.r0),78],
        ['prensa',t('Sala de prensa','Prentsa-aretoa'),enSala(SALAS.prensa,5.05,1.72,SALAS.prensa.r1-1),enSala(SALAS.prensa,-.4,1.35,SALAS.prensa.r0),74],
        ['vestibulo',t('Vestíbulo','Ataria'),polar(55.2,5*GRADO,1.7),polar(48,-2.2*GRADO,1.5),76]
      ]:[]),
      ['planta',t('Cenital','Goitik'),[0,38,.001],[0,0,0],55],
    ]:e.year===1989?[['feria',t('Feria','Azoka'),[19,2.2,16],[0,4.6,0],65]]:[]),
    ['exterior',t('Fachada','Fatxada'),e.year>=2011?[46,9,132]:[34,8,108],[0,e.year>=2011?21:e.year>=1998?12:8,0],49,true],
    ['pie',t('A pie de calle','Kale mailan'),e.year>=2011?[25,1.7,91]:e.year>=1998?[19,1.7,80]:[16,1.7,66],e.year>=2011?[2,19.5,40]:[0,e.year>=1998?12:7,30],66,false,true],
    ['corte',t('El pabellón','Pabilioia'),e.year>=2011?[64,92,98]:[50,72,76],[0,8,0],55,true],
    ...(e.year>=2011?[['cupula',t('La antigua cúpula','Kupula zaharra'),[110,168,250],[99,4,0],52,true]]:[]),
    ['aire',t('Vista aérea','Aireko ikuspegia'),[0,180,61],[0,4,0],55,true],
    ...(seat&&e.capacity?[['asiento',t('Tu asiento','Zure eserlekua'),site(seat.p,0,1.3,-.06,seat.angle),[seat.p[0]*.3,.2,seat.p[2]*.3],70]]:[])
  ];
}
function stop(){return stops(current.e).find(s=>s[0]===place)}
const fuera=(s=stop())=>!!s[5]||!!s[6];
const suelo=()=>['vip','palco'].includes(place)?VIP.y:0;
const andable=()=>!stop()[5]&&['pie','feria','centro','aro','banco','silla','marcador','vip','palco','tunel',...CERRADAS].includes(place);
const mezclada=(l,x,z)=>l==='vestibulo'||l==='pie'&&conSalas(current.e)&&z<104&&Math.abs(x+4.5)<16;
// Dirección de la mirada desde un punto a otro.
const aim=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];return[atan(dx,-dz),atan(dy,Math.hypot(dx,dz))]};
function reset(){
  const s=stop();[yaw,pitch]=aim(s[2],s[3]);zoom=1;walking=[0,0];paseo=null;requestDraw();
}
let fino=false,reposo=0;
function requestDraw(){toma=0;fino=false;clearTimeout(reposo);schedule()}
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function resolucion(){return Math.min(window.devicePixelRatio||1,2,Math.sqrt(CALIDAD.pixeles/(width*height)))*(fino||!CALIDAD.rapido?1:ESCALAS[ritmo.nivel])}
function lienzo(){
  renderer.setPixelRatio(resolucion());renderer.setSize(width,height,false);
  const v=renderer.getDrawingBufferSize(new THREE.Vector2());revelado.size(v.x,v.y);
}
function modo(on){
  realismo=on;calidad3d.elegir(on);Object.assign(CALIDAD,MODOS[on?'realista':'rapido']);ritmo.cero();
  luz.ajustar();sello='';revelado.free();resize();ui();
  toast(on?t('Más realismo: la imagen se afina al parar. El movimiento puede ir más lento.','Errealismo gehiago: irudia gelditzean fintzen da. Mugimendua motelagoa izan daiteke.'):t('Modo rápido: movimiento fluido.','Modu azkarra: mugimendu arina.'));
}
function resize(){
  width=stage.clientWidth;height=stage.clientHeight;if(!width||!height)return;
  lienzo();camera.aspect=width/height;
  requestDraw();
}
// Encuadre que pide la visita: posición, giro y campo de visión.
function pose(){
  const [, ,p,q,fov,orbit]=stop(),ratio=width/height;
  const dir=new THREE.Vector3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)),at=new THREE.Vector3();
  if(orbit)at.fromArray(q).addScaledVector(dir,-new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...q))/zoom);
  else at.set(p[0]+walking[0],p[1],p[2]+walking[1]);
  if(orbit)at.y=Math.max(1.4,at.y);
  if(!orbit&&walking[2])at.y=walking[2]+1.68;
  return{at,yaw,pitch,fov:clamp(Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,(place==='cupula'?1.26:1.04)/ratio)/(orbit?1:zoom))*360/Math.PI,19,108)};
}
const quieto=matchMedia('(prefers-reduced-motion:reduce)');
let ultima=null;
// Entre dos puntos del mismo espacio la cámara se desplaza en lugar de saltar.
function travelTo(was){
  if(!ultima||quieto.matches||alternate||!current.e.capacity||was!==fuera())return;
  vuelo={from:ultima,start:performance.now(),time:clamp(500+ultima.at.distanceTo(pose().at)*16,700,1900)};
}
const frustum=new THREE.Frustum(),ball=new THREE.Sphere(new THREE.Vector3(),8.5),halton=(i,b)=>{let f=1,r=0;for(i++;i;i=Math.floor(i/b))r+=(f/=b)*(i%b);return r-.5};
function detail(m,all,near=CALIDAD.cerca){
  // Más detalle en las filas cercanas; las zonas fuera del encuadre no se dibujan.
  frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const l of m.lods){
    ball.center.copy(l.at);l.mesh.visible=all||frustum.intersectsSphere(ball);
    const d=l.at.distanceTo(camera.position);l.mesh.geometry=l.ultra&&near&&d<CALIDAD.detalle?l.ultra:d<(l.gente?near*.5:near)?l.high:l.lejos&&(!near||d>45)?l.lejos:l.low;
  }
}
// Barandillas, sillas y herrajes sueltos: en el reflejo borroso no se distinguen y en modo rápido se ahorran.
function menudos(m){
  if(!CALIDAD.rapido)return[];
  if(!m.menudos){const filas=new Set(m.lods.map(l=>l.mesh));m.menudos=[];m.scene.traverse(o=>{if(o.isInstancedMesh&&!filas.has(o)&&o.material.isMeshStandardMaterial&&(o.geometry.index||o.geometry.attributes.position).count*o.count>9000)m.menudos.push(o)})}
  return m.menudos;
}
function draw(){
  frame=0;if(!current||!height)return;
  const hora=performance.now();if(Math.abs(renderer.getPixelRatio()-resolucion())>.001)lienzo();
  const dt=Math.min(.1,(hora-reloj)/1000||.016);reloj=hora;mover(dt);
  const s=stop(),orbit=s[5]&&!dron,goal=pose();let now=goal,opened=!dron&&(place==='corte'&&!techo||place==='planta');lugar=place;
  if(dron){
    const k=dron.fijo??(hora-dron.inicio)/1000,q=dron.ruta.at(k);now={at:q.at,yaw:q.yaw,pitch:q.pitch,fov:mix(mix(70,62,q.w),goal.fov,clamp((k-dron.ruta.total+2)/2,0,1))};toma=0;
    const {x,y,z}=q.at,r=Math.hypot(x,z);
    if(conSalas(current.e)){if(y>4||r>67)dron.lugar=r>60?(y<5&&r<120?'pie':'exterior'):'centro';else dron.lugar=zonaLibre({...current,muebles:[]},x,z)||(r<40?'centro':dron.lugar)}
    else{opened=y>(current.e.year>=1998?17:9);dron.lugar=opened?'corte':'centro'}
    lugar=dron.lugar;if(k>=dron.ruta.total){dron=null;lugar=place;marcar(current,null);setTimeout(ui)}
  }
  if(vuelo){
    const k=clamp((performance.now()-vuelo.start)/vuelo.time,0,1),e=k*k*(3-2*k),f=vuelo.from;
    let turn=(goal.yaw-f.yaw)%TAU;if(turn>Math.PI)turn-=TAU;if(turn<-Math.PI)turn+=TAU;
    now={at:f.at.clone().lerp(goal.at,e),yaw:goal.yaw-turn*(1-e),pitch:mix(f.pitch,goal.pitch,e),fov:mix(f.fov,goal.fov,e)};
    if(k===1)vuelo=null;toma=0;
  }
  ultima=now;
  const libre=!!dron,outside=libre?['pie','exterior','corte'].includes(lugar):fuera(s)&&place!=='planta'||!current.e.capacity,wide=libre?lugar!=='pie'&&outside:orbit&&place!=='planta';
  const mezcla=!alternate&&mezclada(lugar,now.at.x,now.at.z),cerrada=CERRADAS.includes(lugar);let luces='',encendida=false;
  if(cerrada||mezcla)interiores(current);
  camera.position.copy(now.at);camera.rotation.order='YXZ';camera.rotation.set(now.pitch,-now.yaw,0);camera.fov=now.fov;
  camera.near=mezcla?.14:outside?(wide?1.5:.25):.09;camera.far=outside||mezcla?9000:260;
  const size=renderer.getDrawingBufferSize(new THREE.Vector2()),j=toma?[halton(toma,2),halton(toma,3)]:[0,0];
  camera.setViewOffset(size.x,size.y,j[0],j[1],size.x,size.y);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  let look;
  for(const m of [current,alternate])if(m){m.scene.fog||(m.scene.fog=new THREE.FogExp2(0));m.scene.fog.density=outside?.00023:0;m.scene.fog.color.setHex(MOMENTOS[luzFuera].bajo).multiplyScalar(MOMENTOS[luzFuera].noche>.7?.6:.8)}
  if(outside){const e=luz.exterior(luzFuera);luz.aim(place==='cupula'||place==='aire'?40:0,0,j);if(mezcla)luces=luz.salas(current,now.at,true,j);look={exposicion:e.exposicion,brillo:.06+.1*e.noche,radio:wide?3.2:1.6,viveza:1.2-(luzFuera==='tarde'?.2:.1*e.noche)};encendida=e.noche>.7&&opened&&!!current.e.capacity;if(encendida){luz.interior('partido',26.6,j);luz.fill.intensity=.12}}
  else look={...luz.interior(luzDentro,current.e.year>=2012?26.6:current.e.year>=1998?18:10,j),radio:[1.15,.45,2.8][toma%3]};
  if(!outside&&conSalas(current.e)&&(cerrada||['tunel','vip','palco'].includes(lugar))&&(cerrada||luzDentro!=='show')){
    luces=luz.salas(current,now.at,cerrada,j);if(cerrada){look.exposicion=1.12;look.brillo=.1}
    if(mezcla){const e=luz.exterior(luzFuera);luz.aim(0,0,j);look.exposicion=mix(.74,1.15,e.noche)}
  }
  if(place==='feria')look.exposicion*=1.5;
  const night=outside||mezcla?MOMENTOS[luzFuera].noche:0;
  const shine=materia('cristalera');shine.emissive.setHex(0xffc587);shine.emissiveIntensity=night*.62;
  materia('corten').emissive.setHex(0x7a2c14);materia('corten').emissiveIntensity=night*.2;
  function paint(m,target,left){
    const show=!outside&&luzDentro==='show',works=m.e.year===2011;
    for(const [g,on] of [[luz.out,outside||mezcla],[luz.inn,!outside||mezcla||encendida]])on?m.scene.add(g):g.removeFromParent();
    if(outside||mezcla)m.scene.add(cielo);else if(cielo.parent===m.scene)m.scene.remove(cielo);
    m.inner.visible=opened||!outside||m.e.year<1998||works;m.outer.visible=outside||mezcla||m.e.year<2012;m.north.visible=outside||mezcla;m.salas.visible=mezcla||cerrada||lugar==='tunel'||lugar==='centro';
    if(conSalas(m.e)&&(cerrada||mezcla))m.inner.visible=lugar==='pasillo'&&now.at.distanceTo(new THREE.Vector3(...enTunel(0,1.7,TUNEL.l)))<17;
    m.lid.visible=m.dome.visible=!opened;m.rig.visible=!opened&&(!outside||m.e.year<1998);
    if(m.e.year>=2012)m.dome.visible=(outside||mezcla)&&!opened;
    m.public.visible=people;if(m.cube)m.cube.visible=place!=='planta';if(m.match)m.match.visible=people;
    if(m.beams)m.beams.visible=show;if(m.lens)m.lens.color.setScalar(m.lens.userData.fuerza*(show?.04:luzDentro==='calma'?.4:1)*(outside?.1:1));
    if(m.night)m.night.forEach(o=>o.visible=night>.2);
    if(outside||mezcla)alrededores(m);
    if(works){
      const k=+$('travel').value/100,[x,z]=enNorte(213.1*k,13.4*k);
      m.dome.position.set(x,mix(18.5,13.9,k)+34*sin(Math.PI*k),z);m.dome.rotation.y=GIRO*k;
    }else if(m.e.year>=2012){const [x,z]=enNorte(213.1,13.4);m.dome.position.set(x,13.9,z);m.dome.rotation.y=GIRO}
    m.scene.environment=null;
    // Las sombras solo se recalculan cuando cambia la escena, la luz o la toma en reposo.
    const mark=[m.e.year,outside,mezcla,cerrada,luces,outside?luzFuera:luzDentro,people,opened,works&&$('travel').value,m.trees?1:0,CALIDAD.tomas>8?toma:0].join();
    const fresh=!!alternate||mark!==sello;
    if(fresh){sello=mark;renderer.shadowMap.needsUpdate=true}
    m.scene.environment=outside?luz.env.get(luzFuera):cerrada?luz.room(m,'sala-'+(dron?'pasillo':lugar),dron?polar(45.5,.1,1.6):stops(m.e).find(q=>q[0]===lugar)[2]):luz.room(m,luzDentro+people);
    detail(m,true,0);
    if(m.floor&&!outside&&!cerrada&&!left&&revelado.ok&&(fino||!CALIDAD.rapido||!ritmo.nivel))espejo.draw(renderer,m.scene,camera,size.x,size.y,[m.floor,...menudos(m)]);else espejo.on.value=0;
    detail(m,renderer.shadowMap.needsUpdate);
    if(target){target.scissorTest=!!left;if(left)target.scissor.set(0,0,left,target.height)}
    else{renderer.setScissorTest(!!left);if(left)renderer.setScissor(0,0,left/renderer.getPixelRatio(),height)}
    renderer.setRenderTarget(target);renderer.render(m.scene,camera);
    if(!target)renderer.setScissorTest(false);
  }
  const x=alternate?+$('seam').value/100*width:0;
  if(alternate)$('split').style.cssText='--view:'+width+'px;--pos:'+x+'px;--shift:'+x+'px';
  renderer.info.reset();
  revelado.show(target=>{paint(current,target,0);if(alternate)paint(alternate,target,Math.round(x*renderer.getPixelRatio()))},camera,{...look,toma,contacto:fino||!CALIDAD.rapido||ritmo.nivel<2});
  puntos();
  if($('wait').hidden===false){$('wait').hidden=true;setTimeout(()=>memoria.poner('abriendo',null),2500)}
  document.documentElement.dataset.listo='1';
  // En reposo se suman varias tomas con la cámara y las luces movidas un pelo: bordes limpios y sombras suaves.
  document.documentElement.dataset.toma=toma;
  if(CALIDAD.rapido&&!fino)ritmo.dibujada();
  if(vuelo||dron||paseo||teclas.size||mando[0]||mando[1])schedule();
  else if(CALIDAD.rapido&&!fino){
    // En modo rápido la imagen solo se afina cuando la vista lleva un momento quieta: así nunca estorba al siguiente gesto.
    clearTimeout(reposo);if(CALIDAD.tomas>1&&revelado.ok&&!fingers.size)reposo=setTimeout(()=>{fino=true;toma=ritmo.nivel>1?0:1;schedule()},220);
  }else if(++toma<CALIDAD.tomas&&revelado.ok&&!fingers.size)schedule();
}
function clean(){
  for(const [year,m] of worlds)if(m!==current&&m!==alternate){worlds.delete(year);m.gone=true;sello='';for(const l of [luz.inn,luz.out,cielo])if(l.parent===m.scene)m.scene.remove(l);m.dispose()}
}
function deepLink(){
  let extra=place==='asiento'?'/'+[seat.row.s.code,seat.row.n+1,seat.number].join('/'):'';
  if(alternate)extra+='/vs/'+alternate.e.year;
  return '#'+current.e.year+(inmersiva?'/visita/'+place:place==='corte'?'':'/maqueta/'+place)+extra;
}
/* Dos formas de ver el modelo: la maqueta con su archivo y la visita a pantalla completa. */
function visitar(){inmersiva=true;eligiendo=false;alternate=null}
function maqueta(){inmersiva=enTiempo=false;pararPaseo()}
function clases(){
  const c=viewer.classList;
  c.toggle('immersive',inmersiva);c.toggle('inTime',enTiempo);c.toggle('picking',eligiendo);c.toggle('flying',!!dron);c.toggle('strolling',!!andar);c.toggle('enAsiento',place==='asiento');
}
function puntos(){
  // Los puntos siguen al modelo mientras se gira.
  if(inmersiva)return;const v=new THREE.Vector3();
  for(const b of $('marks').children){
    const p=PUNTOS[b.value];v.fromArray(p[1](current.e)).project(camera);const on=v.z<1&&Math.abs(v.x)<.93&&Math.abs(v.y)<.9;
    b.hidden=!on;if(on)b.style.transform='translate('+((v.x+1)*width/2).toFixed(1)+'px,'+((1-v.y)*height/2).toFixed(1)+'px)';
  }
}
function ui(){
  const e=current.e,has=!!e.capacity,comparing=!!alternate,list=stops(e),s=stop(),ids=list.map(q=>q[0]);
  if(comparing||place!=='corte')eligiendo=false;
  clases();
  // Línea del tiempo
  $('year').textContent=e.year;$('event').textContent=e.title;$('subtitle').textContent=RESUMEN[e.year];
  const n=epochs.indexOf(e);$('timeline').style.setProperty('--t',n/(years.length-1)*100+'%');
  [...$('timeline').children].forEach((b,i)=>{b.setAttribute('aria-current',String(i===n));b.classList.toggle('visited',i<n)});
  // Mandos
  $('chair').disabled=$('chair2').disabled=!has;cada('.fans',b=>{b.disabled=!has;press(b,people&&has)});cada('.realismo',b=>{b.hidden=LIGERO;press(b,realismo)});viewer.classList.toggle('rapido',!realismo);
  press('compare',comparing);press('photo',viewer.classList.contains('fileOn'));press('roof',place==='corte'&&techo);$('roof').disabled=place!=='corte'||!has;
  $('roof').title=techo?t('Quitar la cubierta','Kendu estalkia'):t('Poner la cubierta','Jarri estalkia');$('roof').setAttribute('aria-label',$('roof').title);
  const afuera=fuera(s)&&place!=='planta'||!has,nombre=afuera?NOMBRES[luzFuera]:NOMBRES[luzDentro],cerrada=CERRADAS.includes(place);
  cada('.light',b=>{b.innerHTML=icon(afuera?(luzFuera==='noche'?'moon':'sun'):'bulb')+(b.classList.contains('icon')?'':'<span>'+nombre+'</span>');b.title=t('Luz: ','Argia: ')+nombre;b.setAttribute('aria-label',b.title);b.disabled=cerrada});
  $('split').hidden=!comparing;
  if(comparing){$('compareYear').innerHTML=options(years.filter(y=>y!==e.year).map(y=>[y,y]),alternate.e.year);$('rightYear').innerHTML=options(years.filter(y=>y!==alternate.e.year).map(y=>[y,y]),e.year)}
  $('work').hidden=!(place==='cupula'&&e.year===2011&&!comparing);$('distance').textContent='≈ '+Math.round(2.11*$('travel').value)+' m';
  // Maqueta
  document.querySelector('.views').innerHTML=VISTAS.filter(v=>ids.includes(v[0])&&!(v[0]==='cupula'&&e.year!==2011)).map(([id,k,name])=>'<button value="'+id+'" aria-pressed="'+(id===place)+'">'+icon(k)+name+'</button>').join('');
  $('marks').innerHTML=inmersiva||comparing||!s[5]?'':PUNTOS.map(([id,,abierto],i)=>ids.includes(id)&&!(abierto&&(place!=='corte'||techo))&&!(id==='cupula'&&e.year===2011)?'<button class="point" value="'+i+'" aria-label="'+list.find(q=>q[0]===id)[1]+'">'+icon('plus')+'</button>':'').join('');
  $('credit').textContent=fuera(s)&&place!=='planta'?'Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi '+(comparing?alternate.e.air+' / ':'')+e.air:'';
  archivo(e);
  // Visita
  const grupos=GRUPOS.map(([id,name,all])=>[id,name,all.filter(k=>ids.includes(k))]).filter(g=>g[2].length),mine=grupos.find(g=>g[2].includes(place));
  $('yearLabel').textContent=e.year;$('when').innerHTML=options(years.map(y=>[y,y+' · '+epochs.find(o=>o.year===y).title]),e.year);
  $('locationTitle').textContent=place==='asiento'?seatLabel(seat):s[1];
  const nota=[...CERRADAS,'tunel','vip','palco'].includes(place)?' '+t('Distribución recreada, sin planos públicos.','Banaketa birsortua, plano publikorik gabe.'):fuera(s)&&place!=='planta'?' © geoEuskadi '+e.air+'.':'';
  const medida=place==='planta'?' '+t('Mide 28 × 15 metros y el triple está a ','28 × 15 metro ditu eta hirukoa ')+(e.year<2010?'6,25':'6,75')+t(' metros.',' metrora dago.'):'';
  $('locationInfo').textContent=(place==='asiento'?distancia(seat):textoDe(place,e))+medida+nota;
  $('seatNav').hidden=place!=='asiento';
  $('group').innerHTML=grupos.map(g=>'<button data-group="'+g[2][0]+'" aria-pressed="'+(g===mine)+'">'+g[1]+'</button>').join('');$('route').innerHTML=mine[2].map((id,i)=>'<button data-stop="'+id+'" aria-pressed="'+(id===place)+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+list.find(q=>q[0]===id)[1]+'</button>').join('');
  const on=$('route').querySelector('[data-stop][aria-pressed=true]');if(on)$('route').scrollLeft=on.offsetLeft-$('route').clientWidth*.45;
  $('steering').textContent=andable()?t('Arrastra para mirar · Toca el suelo o usa WASD para caminar','Arrastatu begiratzeko · Ukitu lurra edo erabili WASD ibiltzeko'):t('Arrastra para mirar','Arrastatu begiratzeko');
  document.querySelector('.walk').hidden=!andable()||enTiempo;$('stopwalk').hidden=!andar;$('autowalk').hidden=!has;
  $('timeLens').hidden=!enTiempo;
  if(enTiempo){
    $('timeLabel').textContent=e.year;$('timeTitle').textContent=e.title;$('timeText').textContent=RESUMEN[e.year];
    $('vantage').innerHTML=[['tribuna',t('Tribuna','Tribuna')],['centro',t('Pista','Kantxa')],['exterior',t('Fachada','Fatxada')]].map(([id,name])=>'<button value="'+id+'" aria-pressed="'+(id===mirador)+'">'+name+'</button>').join('');
    [...$('timeDates').children].forEach(b=>press(b,+b.value===e.year));
  }
  barra();history.replaceState(null,'',deepLink());clean();requestDraw();
}
function comparison(year){
  if(year&&eq(current,year))year=current.e.year===1990?2026:1990;
  alternate=year?makeWorld(clampYear(year)):null;
  if(alternate&&(['cupula','feria'].includes(place)||place==='asiento'&&seat.row.s.tier>alternate.layout.levels.length)){
    if(place==='asiento')toast(t('Esa grada no existía. Comparamos desde la tribuna.','Harmaila hori ez zegoen. Tribunatik alderatuko dugu.'));
    place=current.e.capacity&&alternate.e.capacity?'tribuna':'exterior';reset();
  }
  // Sin gradas en una de las dos épocas, la comparación se hace desde fuera.
  if(alternate&&!(current.e.capacity&&alternate.e.capacity)&&!fuera()){place='exterior';reset()}
  ui();
}
function go(y,p=place,keep=false){
  dron=null;if(!eq(current,y))candidata=null;
  const e=clampYear(y),last=place;
  const former=seat;
  if(!eq(current,y))seat=null;
  current=makeWorld(e);
  if(p==='asiento'&&former&&former.row.s.tier<=current.layout.levels.length){
    seat=findSeat(former.row.s.code,former.row.n+1,former.number);
  }
  if(eq(alternate,e.year))alternate=null;
  place=stops(e).some(s=>s[0]===p)?p:!inmersiva?'corte':e.capacity?'tribuna':e.year===1989?'feria':'cupula';
  if(alternate&&!(e.capacity&&alternate.e.capacity)&&(place==='cupula'||place==='feria'))place='exterior';
  sello='';if(!keep||last!==place)reset();ui();
}
function changeYear(y){stopTour();if(enTiempo)return go(y,mirador,true);go(y,+y===2011&&!alternate&&!inmersiva?'cupula':place==='cupula'&&current.e.year===2011?'corte':place,!!alternate||!['feria','cupula'].includes(place)&&+y!==2011&&current.e.year!==2011)}
function movePlace(p){stopTour();dron=null;const was=fuera();place=p;reset();travelTo(was);ui()}
document.querySelector('.views').onclick=e=>{const b=e.target.closest('button');if(b)movePlace(b.value)};
$('marks').onclick=e=>{const b=e.target.closest('button');if(b){visitar();movePlace(PUNTOS[b.value][0])}};
$('route').onclick=$('group').onclick=e=>{const b=e.target.closest('button');if(b)movePlace(b.dataset.stop||b.dataset.group)};
$('timeline').innerHTML=$('timeDates').innerHTML=years.map(y=>'<button value="'+y+'">'+y+'</button>').join('');
$('timeline').onclick=$('timeDates').onclick=e=>{if(e.target.value)changeYear(e.target.value)};
$('when').onchange=e=>changeYear(e.target.value);
$('enterTour').onclick=()=>{visitar();movePlace(stop()[5]||place==='planta'?current.e.capacity?'tribuna':current.e.year===1989?'feria':'pie':place)};
$('allYears').onclick=()=>{maqueta();movePlace('corte')};
$('photo').onclick=()=>{viewer.classList.toggle('fileOn');ui()};
$('roof').onclick=()=>{techo=!techo;eligiendo=false;sello='';ui()};
$('timeJump').onclick=()=>{stopTour();enTiempo=true;mirador=fuera()?'exterior':place==='centro'?'centro':'tribuna';go(current.e.year,mirador)};
$('vantage').onclick=e=>{const b=e.target.closest('button');if(b){mirador=b.value;go(current.e.year,mirador)}};
$('leaveTime').onclick=()=>{enTiempo=false;if(place==='exterior')movePlace('pie');else if(place==='tribuna'&&current.e.capacity)movePlace('centro');else ui()};
cada('.fans',b=>b.onclick=()=>{people=!people;ui()});
cada('.realismo',b=>b.onclick=()=>modo(!realismo));
const NOMBRES={partido:t('Focos','Fokuak'),calma:t('Luz suave','Argi leuna'),show:t('Presentación','Aurkezpena'),dia:t('Día','Eguna'),tarde:t('Atardecer','Ilunabarra'),noche:t('Noche','Gaua')};
cada('.light',b=>b.onclick=()=>{
  const turn=(list,v)=>list[(list.indexOf(v)+1)%list.length];
  if(fuera()&&place!=='planta'||!current.e.capacity)luzFuera=turn(['dia','tarde','noche'],luzFuera);
  else luzDentro=turn(['partido','show','calma'],luzDentro);
  ui();
});
$('compare').onclick=()=>{stopTour();comparison(alternate?null:current.e.year===1990?2026:1990)};
$('compareYear').onchange=e=>comparison(e.target.value);$('rightYear').onchange=e=>go(e.target.value,place,true);
$('seam').oninput=requestDraw;$('travel').oninput=ui;
$('reset').onclick=reset;
function magnify(k){if(dron)return;zoom=clamp(zoom*k,.48,stop()[5]?eligiendo?4.5:2.6:3.3);requestDraw()}
$('zoomIn').onclick=()=>magnify(1.23);$('zoomOut').onclick=()=>magnify(1/1.23);
cada('.full',b=>b.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else throw Error();
  }catch{
    // En el iPhone no hay pantalla completa: se esconden los mandos y un toque los devuelve.
    if(!inmersiva)visitar();viewer.classList.add('clearView');ui();toast(t('Toca la imagen para recuperar los mandos','Ukitu irudia aginteak berreskuratzeko'));
  }
});
const fingers=new Map();
const span=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
function look(dx,dy){
  if(dron)return;
  if(fingers.size)viewer.classList.add('moving');
  yaw+=dx;pitch=clamp(pitch+dy,stop()[5]?-1.57:-1.52,stop()[5]?-.025:1.52);requestDraw();
}
let toque=null;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);toque=fingers.size?null:{x:e.clientX,y:e.clientY,t:performance.now()};fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointermove=e=>{
  const id=e.pointerId,prev=fingers.get(id);if(!prev)return;
  const before=fingers.size===2?span():0,dist=camera.fov/height*.016;
  fingers.set(id,{x:e.clientX,y:e.clientY});
  if(before)magnify(span()/before);
  else look((prev.x-e.clientX)*dist,(e.clientY-prev.y)*dist);
};
canvas.onclick=e=>{
  // Un toque sin arrastrar elige butaca o camina hasta ese punto.
  if(!toque||performance.now()-toque.t>600||Math.hypot(e.clientX-toque.x,e.clientY-toque.y)>8)return;
  const box=canvas.getBoundingClientRect();tocar(e.clientX-box.left,e.clientY-box.top);
};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(fingers.delete(e.pointerId)&&!fingers.size){viewer.classList.remove('moving');requestDraw()}};
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0012))};
addEventListener('keyup',e=>teclas.delete(e.key.toLowerCase()));addEventListener('blur',()=>teclas.clear());
canvas.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){e.preventDefault();look((e.key==='ArrowRight')*.09-(e.key==='ArrowLeft')*.09,(e.key==='ArrowUp')*.09-(e.key==='ArrowDown')*.09)}
  if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.1:1/1.1);
  if(e.key==='Home')reset();
  const k=e.key.toLowerCase();if('wasd'.includes(k)||k==='shift'){if(!andable()||e.ctrlKey||e.metaKey)return;teclas.add(k);if(k!=='shift')requestDraw()}
};
function findSeat(code,row,num){
  const sections=current.layout.sections;
  const s=sections.find(v=>v.code===code)||sections.find(v=>v.code==='202')||sections[0];
  const n=clamp((+row||Math.ceil(s.rows.length/2))-1,0,s.rows.length-1),r=s.rows[n].hueco?s.rows.find(r=>!r.hueco):s.rows[n];
  return r.places[clamp((+num||Math.ceil(r.places.length/2))-1,0,r.places.length-1)];
}
function sit(s){
  const was=fuera();if(dron){dron=null;marcar(current,null)}seat=s;alternate=null;place='asiento';reset();travelTo(was);ui();
}
$('chair').onclick=$('chair2').onclick=elegir;$('changeSeat').onclick=choose;
const otra=(row,num)=>{const rows=seat.row.s.rows.filter(r=>!r.hueco),i=clamp(rows.indexOf(seat.row)+row,0,rows.length-1),r=rows[i];sit(r.places[clamp(Math.round((seat.number-1)*(row?r.places.length/seat.row.places.length:1))+num,0,r.places.length-1)])};
$('seatLeft').onclick=()=>otra(0,-1);$('seatRight').onclick=()=>otra(0,1);$('seatDown').onclick=()=>otra(-1,0);$('seatUp').onclick=()=>otra(1,0);
/* Elegir butaca desde fuera: se levanta la cubierta y se toca el asiento en el propio modelo. */
function elegir(){
  if(eligiendo)return choose();
  stopTour();maqueta();dron=null;alternate=null;techo=false;const was=fuera();place='corte';eligiendo=true;reset();zoom=1.12;travelTo(was);ui();
}
function barra(){
  const box=$('pick');box.hidden=!eligiendo&&!dron;if(box.hidden)return;
  if(dron){box.innerHTML='<span>'+t('Volando al sector ','Sektorera hegan: ')+seat.row.s.code+'…</span><button id="skip">'+t('Saltar vuelo','Hegaldia saltatu')+'</button>';$('skip').onclick=()=>sit(seat);return}
  box.innerHTML='<span>'+(candidata?'<b>'+seatLabel(candidata)+'</b>':t('Toca una butaca. Gira y acerca el modelo para afinar.','Ukitu eserleku bat. Biratu eta hurbildu eredua zehazteko.'))+'</span>'+(candidata?'<button id="fly2" class="primary">'+t('Volar hasta aquí','Hegan joan hona')+' →</button>':'')+'<button id="byList" class="soft">'+t('Ver el plano','Ikusi planoa')+'</button><button id="noPick" class="soft">'+t('Salir','Irten')+'</button>';
  $('byList').onclick=choose;$('noPick').onclick=()=>{eligiendo=false;candidata=null;marcar(current,null);reset();ui()};if(candidata)$('fly2').onclick=()=>volar(candidata);
}
function volar(s,fijo){
  stopTour();
  if(quieto.matches&&fijo===undefined)return sit(s);
  visitar();enTiempo=false;const out=ultima&&fuera();if(!out){place='exterior';reset()}
  const c=out?ultima:pose(),dir=new THREE.Vector3(sin(c.yaw)*cos(c.pitch),sin(c.pitch),-cos(c.yaw)*cos(c.pitch));
  alternate=null;vuelo=null;eligiendo=false;interiores(current);candidata=seat=s;place='asiento';reset();marcar(current,s);
  dron={ruta:trayecto(current,c.at.clone(),dir,s),inicio:performance.now()+60,lugar:'exterior',fijo};ui();
}
function tocar(x,y){
  if(viewer.classList.contains('clearView')){viewer.classList.remove('clearView');return}
  if(dron||alternate||!current)return;
  if(eligiendo||place==='corte'&&!techo||['tribuna','fondo','cuarto','asiento','palco'].includes(place)&&current.e.capacity){
    const s=butacaEn(current,x,y,camera,width,height);
    if(s){if(eligiendo||place==='corte'){if(!eligiendo)eligiendo=true;candidata=s;marcar(current,s);ui()}else sit(s);return}
    requestDraw();if(place!=='palco')return;
  }
  if(place==='exterior'||place==='aire'||place==='cupula'||place==='corte'){
    // Tocar el edificio abre la elección de asiento.
    const p=new THREE.Vector3();if(current.e.capacity&&apuntar(x,y,camera,width,height).ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(0,16,0),52),p))elegir();requestDraw();return;
  }
  if(!andable())return;
  const h=suelo(),hit=apuntar(x,y,camera,width,height).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-h),new THREE.Vector3());requestDraw();
  if(!hit)return;const [px,pz]=aqui();if(Math.hypot(hit.x-px,hit.z-pz)>70)return;
  const from=despejar(px,pz,h),path=from&&camino(current,from,[hit.x,hit.z],h);
  if(!path||!path.length)return;const end=path.at(-1);if(Math.hypot(end[0]-hit.x,end[1]-hit.z)>3.5)return;
  paseo={pts:[from,...path]};diana(end,h);requestDraw();
}
const aqui=()=>{const p=stop()[2];return[p[0]+walking[0],p[2]+walking[1]]};
// El punto libre más cercano, por si se empieza sentado o junto a un mueble.
function despejar(x,z,h){
  if(zonaLibre(current,x,z,h))return[x,z];
  for(let r=.3;r<4.5;r+=.3)for(let i=0;i<16;i++){const p=[x+r*cos(i*TAU/16),z+r*sin(i*TAU/16)];if(zonaLibre(current,...p,h))return p}
  return null;
}
let aro;
function diana([x,z],h){
  if(!aro){aro=new THREE.Mesh(new THREE.RingGeometry(.2,.27,36),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffc36b).multiplyScalar(1.6),transparent:true,depthWrite:false}));aro.rotation.x=-Math.PI/2}
  aro.position.set(x,h+.03,z);current.scene.add(aro);
}
function mover(dt){
  const palo=mando[0]||mando[1];
  if(!teclas.size&&!palo&&!paseo){aro?.removeFromParent();return}
  if(dron||!andable()){paseo=null;teclas.clear();mando=[0,0];return}
  const h=suelo();let [x,z]=aqui(),left=dt*(place==='pie'?7.5:3.3)*(teclas.has('shift')?1.8:1);
  if(teclas.size||palo){
    paseo=null;aro?.removeFromParent();
    const f=palo?mando[1]:(teclas.has('w')?1:0)-(teclas.has('s')?1:0),r=palo?mando[0]:(teclas.has('d')?1:0)-(teclas.has('a')?1:0),l=palo?1:Math.hypot(f,r);if(!l)return;
    if(!zonaLibre(current,x,z,h)){const p=despejar(x,z,h);if(!p)return;[x,z]=p}
    for(;left>0;left-=.15){
      const d=Math.min(left,.15)/l,dx=(sin(yaw)*f+cos(yaw)*r)*d,dz=(-cos(yaw)*f+sin(yaw)*r)*d;
      // Al tocar una pared se resbala a lo largo de ella.
      for(const [a,b] of [[dx,dz],[dx,0],[0,dz]])if(zonaLibre(current,x+a,z+b,h)){x+=a;z+=b;break}
    }
  }else{
    const total=paseo.pts.reduce((s,p,i)=>{const q=i?paseo.pts[i-1]:[x,z];return s+Math.hypot(p[0]-q[0],p[1]-q[1])},0);left*=total>25?1.9:total>10?1.35:1;
    let face=null;
    while(left>0&&paseo.pts.length){
      const p=paseo.pts[0],d=Math.hypot(p[0]-x,p[1]-z);if(d>.05&&total>1.6)face=atan(p[0]-x,-(p[1]-z));
      if(d<=left){[x,z]=p;left-=d;paseo.pts.shift()}else{x+=(p[0]-x)*left/d;z+=(p[1]-z)*left/d;left=0}
    }
    if(face!==null){let k=(face-yaw)%TAU;if(k>Math.PI)k-=TAU;if(k<-Math.PI)k+=TAU;yaw+=k*Math.min(1,dt*2.6);pitch*=1-Math.min(1,dt*1.2)}
    if(!paseo.pts.length)paseo=null;
  }
  toma=0;situar(x,z,h);
}
function situar(x,z,h){
  const zone=zonaLibre(current,x,z,h),door=current.portales.find(p=>Math.abs(p.p[1]-h)<1&&Math.hypot(p.p[0]-x,p.p[2]-z)<p.r);
  if(door&&!andar){paseo=null;teclas.clear();setTimeout(()=>movePlace(door.a));return}
  if(zone&&zone!==place&&!(zone==='centro'&&['aro','banco','marcador','silla'].includes(place)&&Math.hypot(walking[0],walking[1])<.4)&&!(zone==='vip'&&place==='palco')){place=zone;setTimeout(ui)}
  const p=stop()[2];walking=[x-p[0],z-p[2],h||1e-6];
}
function stopTour(){
  clearTimeout(timer);timer=0;press('guide',false);$('guide').innerHTML=icon('play');pararPaseo();
}
function follow(){
  if(route>=years.length)return stopTour();
  const y=years[route++],view={1989:'corte',1990:'corte',1996:'tribuna',1998:'exterior',2000:'corte',2007:'tribuna',2011:'cupula',2012:'corte',2019:'tribuna',2020:'centro',2026:'corte'};
  go(y,view[y]);timer=setTimeout(follow,7200);
}
$('guide').onclick=()=>{
  if(timer)return stopTour();
  alternate=null;route=0;press('guide',true);$('guide').innerHTML=icon('stop');follow();
};
/* Paseo automático: en el edificio actual se entra andando desde la calle hasta la pista. */
let turno=0;
function pararPaseo(){if(!andar)return;andar=0;clearTimeout(turno);paseo=null;aro?.removeFromParent();if(current)ui()}
$('stopwalk').onclick=pararPaseo;
$('autowalk').onclick=()=>{
  stopTour();const modern=conSalas(current.e),dentro=id=>{const p=stops(current.e).find(s=>s[0]===id)[2];return[p[0],p[2]]};
  const plan=modern?[['pie',[-4.5,58]],['vestibulo',polar(49,.5*GRADO)],['anda',dentro('pasillo')],['anda',dentro('local')],['anda',polar(45.5,40*GRADO)],['anda',enTunel(0,0,3)],['anda',[2.5,3]],['vip'],['palco'],['cuarto']]:
    [['pie'],['tribuna'],['fondo'],['banco'],['centro',[9,2]],['aro']];
  andar=1;let i=0;
  const paso=()=>{
    if(!andar)return;if(i>=plan.length)return pararPaseo();
    const [id,to]=plan[i++];
    if(id!=='anda'){const was=fuera();place=id;reset();travelTo(was)}
    ui();
    const wait=to?900:4200;
    turno=setTimeout(()=>{
      if(!andar)return;
      if(to){const h=suelo(),end=to.length===3?[to[0],to[2]]:to,from=despejar(...aqui(),h),path=from&&camino(current,from,end,h);if(path&&path.length)paseo={pts:[from,...path]};requestDraw()}
      const mira=()=>{if(!andar)return;turno=paseo?setTimeout(mira,250):setTimeout(paso,to?700:10)};mira();
    },wait);
  };
  paso();
};
function restore(){
  const parts=location.hash.slice(1).split('/'),[year,modo,s,code,r,n]=parts,e=clampYear(year),vs=parts.includes('vs');
  alternate=null;enTiempo=eligiendo=false;inmersiva=!vs&&(!year||modo==='visita');
  go(e.year,vs&&modo==='vs'?'corte':s||(inmersiva?'tribuna':e.year===2011?'cupula':'corte'));
  if(s==='asiento'&&e.capacity)sit(findSeat(code,r,n));
  if(vs)comparison(parts.at(-1));
}
/* Mando para caminar con el dedo. */
const joy=$('joy');
const palanca=e=>{const b=joy.getBoundingClientRect(),r=b.width*.32;let x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}mando=l<.12?[0,0]:[x,-y];joy.firstChild.style.transform='translate('+x*r+'px,'+y*r+'px)';requestDraw()};
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);palanca(e)};joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))palanca(e)};
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=()=>{mando=[0,0];joy.firstChild.style.transform='';requestDraw()};
addEventListener('hashchange',restore);
addEventListener('pagehide',()=>{stopTour();memoria.poner('abriendo',null)});
addEventListener('keydown',e=>{if(e.key==='Escape'){stopTour();viewer.classList.remove('clearView')}});
canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
canvas.addEventListener('webglcontextrestored',()=>location.reload());
new ResizeObserver(resize).observe(stage);resize();restore();
