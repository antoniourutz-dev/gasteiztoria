const $=id=>document.getElementById(id);
const icons={seat:'M6 13V5Q6 3 8 3H16Q18 3 18 5V13M4 10V16H20V10M7 16V21M17 16V21M5 12H19',
 compare:'M12 2V22M8 5H3V19H8M16 5H21V19H16M5 12H19M7 10L5 12L7 14M17 10L19 12L17 14',
 photo:'M3 4H21V20H3ZM3 17L9 11L13 15L16 12L21 17M16 8H16.1',
 help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 14 11Q12 12 12 14M12 17H12.1',
 prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',play:'M6 3L20 12L6 21Z',stop:'M5 5H19V19H5Z',
 close:'M5 5L19 19M19 5L5 19',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 reset:'M4 4V10H10M4 10A8.5 8.5 0 1 1 5 17',
 people:'M15 8A3.5 3.5 0 1 1 8 8A3.5 3.5 0 1 1 15 8M5 20V18Q5 14 11 14Q18 14 18 18V20M18 5Q22 8 18 11M20 14Q23 15 22 19M5 5Q1 8 5 11M3 14Q1 15 2 19',
 audio:'M3 16V12A9 9 0 0 1 21 12V16M3 14H7V21H5Q3 21 3 19ZM21 14H17V21H19Q21 21 21 19Z'};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML=icon(el.dataset.icon)+el.innerHTML;
  if(el.getAttribute('aria-label'))el.title=el.getAttribute('aria-label');
});
const canvas=$('scene'),stage=$('stage'),modal=$('modal'),panel=$('panel');
const resource=document.documentElement.dataset.recursos+'fotos/buesa-';
const photoURL=n=>resource+n+'.jpg';
const years=epochs.map(e=>e.year);
const clampYear=y=>epochs.find(e=>e.year===+y)||epochs.at(-1);
const capacity=e=>e.capacity?e.capacity.toLocaleString('de-DE')+t(' localidades',' eserleku'):e.year===1989?t('Recinto ferial','Azoka-esparrua'):t('En obras','Obretan');
const seatLabel=s=>s.row.s.code+' · '+t('Fila ','Ilara ')+(s.row.n+1)+' · '+t('Asiento ','Eserlekua ')+s.number;
const options=(items,key)=>items.map(([v,label])=>'<option value="'+v+'" '+(String(v)===String(key)?'selected':'')+'>'+label+'</option>').join('');
const yearOptions=y=>options(years.map(i=>[i,i]),y);
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
let toastId;
function toast(message){$('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,3300)}
function display(title,html){
  stopTour();$('heading').textContent=title;panel.innerHTML=html;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
$('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal&&(e.clientX<modal.offsetLeft||e.clientX>modal.offsetLeft+modal.offsetWidth||e.clientY<modal.offsetTop||e.clientY>modal.offsetTop+modal.offsetHeight))modal.close()};
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
const camera=new THREE.PerspectiveCamera(54,1,.045,1050);
const worlds=new Map();
function makeWorld(e){
  if(worlds.has(e.year))return worlds.get(e.year);
  const m=new Building(e);m.scene=new THREE.Scene();m.scene.add(m.root);
  m.layout=makeLayout(e);buildCourt(m,e);buildStands(m,e,m.layout);m.flush();
  shell(m,e);roof(m,e);
  if(e.year===2011){
    m.target(m.dome);
    for(let i=0;i<24;i++)m.rod(polar(33,i*TAU/24,3.8),[0,35,0],.09,0x453e32);
    m.flush();
  }
  worlds.set(e.year,m);return m;
}
function aerial(m){
  if(m.ground)return;
  const map=new THREE.TextureLoader().load(photoURL(m.e.air),requestDraw,undefined,()=>{m.ground.visible=false;toast(t('No se pudo cargar el vuelo','Ezin izan da aireko irudia kargatu'))});
  map.anisotropy=6;
  const mat=new THREE.MeshBasicMaterial({map});m.assets.add(mat);m.assets.add(map);
  const ground=new THREE.Mesh(m.plane,mat);
  ground.rotation.x=-Math.PI/2;ground.position.set(107.5,-.102,-14);
  ground.scale.set(500,500,1);m.ground=ground;m.outer.add(ground);
}
let current,alternate,place='tribuna',seat=null,people=false,zoom=1,yaw=0,pitch=0;
let width,height,frame=0,route=0,timer=0,spoken=null,walking=[0,0];
const eq=(a,b)=>a&&a.e.year===+b;
function stops(e){
  return [
    ...(e.capacity?[
      ['tribuna',t('Tribuna','Tribuna'),[7.45,7.49,24.5],[0,6.6,0],65],
      ['fondo',t('Tras el tablero','Taularen atzetik'),[-27.3,5.25,2.4],[2,4,0],51],
      ['banco',t('Banquillo','Aulkia'),[-6.9,1.34,10.05],[-1.2,3.7,-1],70],
      ['aro',t('Bajo el aro','Uztaipean'),[9.2,1.68,1.15],[12.68,3.1,0],68],
      ['centro',t('Círculo central','Erdiko zirkulua'),[0,1.7,0],[-13,4,0],73],
      ...(e.year>=1998?[['marcador',t('Marcador','Markagailua'),[0,1.78,-12],[0,e.year<2012?11.8:15,0],68]]:[]),
      ...(e.year>=2012?[['cuarto',t('Cuarto nivel','Laugarren maila'),[-17,23,41],[0,5,0],55]]:[]),
      ['planta',t('Cenital','Goitik'),[0,38,.001],[0,0,0],55],
    ]:e.year===1989?[['feria',t('Feria','Azoka'),[19,2.2,16],[0,4.6,0],65]]:[]),
    ['exterior',t('Fachada','Fatxada'),[22,9,e.year>=2011?147:113],[0,e.year>=2011?19:10,0],49,true],
    ['corte',t('Sin cubierta','Estalkirik gabe'),[52,76,80],[0,8,0],55,true],
    ...(e.year>=2011?[['cupula',t('Dos cubiertas','Bi estalki'),[110,168,250],[99,4,0],52,true]]:[]),
    ['aire',t('Vista aérea','Aireko ikuspegia'),[0,180,61],[0,4,0],55,true],
    ...(seat&&e.capacity?[['asiento',t('Sector ','Sektorea ')+seat.row.s.code,site(seat.p,0,1.22,.025,seat.angle),[0,1.9,0],64]]:[])
  ];
}
function stop(){return stops(current.e).find(s=>s[0]===place)}
function reset(){
  const s=stop(),a=s[2],b=s[3],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  yaw=atan(dx,-dz);pitch=atan(dy,Math.hypot(dx,dz));zoom=1;walking=[0,0];requestDraw();
}
function requestDraw(){if(!frame)frame=requestAnimationFrame(draw)}
function resize(){
  width=stage.clientWidth;height=stage.clientHeight;if(!width||!height)return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(3000000/(width*height))));
  renderer.setSize(width,height,false);camera.aspect=width/height;
  requestDraw();
}
function draw(){
  frame=0;if(!current||!height)return;
  const [, ,p,q,fov,orbit]=stop(), ratio=width/height;
  const dir=new THREE.Vector3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
  const dist=new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...q));
  if(orbit)camera.position.fromArray(q).addScaledVector(dir,-dist/zoom);
  else camera.position.set(p[0]+walking[0],p[1],p[2]+walking[1]);
  camera.rotation.order='YXZ';camera.rotation.set(pitch,-yaw,0);
  camera.fov=clamp(Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,(place==='cupula'?1.26:1.04)/ratio)/(orbit?1:zoom))*360/Math.PI,19,108);
  camera.updateProjectionMatrix();
  function paint(m){
    const opened=place==='corte'||place==='planta';
    const ext=orbit&&!opened,works=m.e.year===2011;
    m.outer.visible=!opened;m.lid.visible=!opened;
    m.public.visible=people;m.dome.visible=!opened;
    if(ext)aerial(m);
    if(m.ground)m.ground.visible=!!ext;
    if(works){
      const k=+$('travel').value/100;
      m.dome.position.set(211*k,mix(18.98,8.35,k)+30*sin(Math.PI*k),13.5*k);
    }
    renderer.render(m.scene,camera);
  }
  renderer.setScissorTest(false);paint(current);
  if(alternate){
    const x=+$('seam').value/100*width;
    $('split').style.cssText='--view:'+width+'px;--pos:'+x+'px;--shift:'+x+'px';
    renderer.setScissorTest(true);renderer.setScissor(0,0,x,height);paint(alternate);renderer.setScissorTest(false);
  }
  $('wait').hidden=true;document.documentElement.dataset.listo='1';
}
function clean(){
  for(const [year,m] of worlds)if(m!==current&&m!==alternate){worlds.delete(year);m.dispose()}
}
function deepLink(){
  let extra=place==='asiento'?'/'+[seat.row.s.code,seat.row.n+1,seat.number].join('/'):'';
  if(alternate)extra+='/vs/'+alternate.e.year;
  return '#'+current.e.year+'/visita/'+place+extra;
}
function ui(){
  const e=current.e, has=!!e.capacity,comparing=!!alternate;
  $('where').innerHTML=options(stops(e).filter(s=>!comparing||s[0]!=='cupula'&&(s[0]!=='asiento'||place==='asiento')),place);
  $('year').textContent=e.year;$('event').textContent=e.title;$('capacity').textContent=capacity(e);
  $('chair').disabled=$('fans').disabled=!has;
  $('earlier').disabled=e===epochs[0];$('later').disabled=e===epochs.at(-1);
  press('compare',comparing);press('fans',people&&has);
  $('split').hidden=!comparing;$('rightYear').textContent=e.year;
  if(comparing)$('compareYear').innerHTML=options(years.filter(y=>y!==e.year).map(y=>[y,y]),alternate.e.year);
  $('work').hidden=!(place==='cupula'&&e.year===2011);
  $('distance').textContent='≈ '+Math.round(2.11*$('travel').value)+' m';
  $('caption').hidden=comparing||place!=='asiento';
  if(place==='asiento')$('caption').textContent=seatLabel(seat)+' · ≈ '+Math.hypot(seat.p[0],seat.p[2]).toFixed(1)+' m '+t('al centro','erdigunera');
  $('credit').hidden=!stop()[5]||place==='corte';
  $('credit').textContent='Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi '+(comparing?alternate.e.air+' / ':'')+e.air;
  $('readings').hidden=comparing||!['planta','corte','aro'].includes(place);
  const dim=place==='aro'?[t('Aro','Uztaia')+' · 3,05 m']:place==='planta'?['28 × 15 m',t('Triple','Hirukoa')+' · '+(e.year<2010?'6,25':'6,75')+' m']:[t('Cubierta','Estalkia')+' · Ø '+(e.year>=2012?120:e.year===2011?80:e.year>=1998?96:76)+' m',capacity(e)];
  $('readings').innerHTML=dim.map(d=>'<b>'+d+'</b>').join('');
  for(let b of $('timeline').children)b.setAttribute('aria-current',String(+b.value===e.year));
  const active=$('timeline').querySelector('[aria-current=true]');
  $('timeline').scrollLeft=active.offsetLeft+active.offsetWidth/2-$('timeline').clientWidth/2;
  history.replaceState(null,'',deepLink());clean();requestDraw();
}
function comparison(year){
  if(year&&eq(current,year))year=current.e.year===1990?2026:1990;
  alternate=year?makeWorld(clampYear(year)):null;
  if(alternate&&(place==='cupula'||place==='asiento'&&seat.row.s.tier>alternate.layout.levels.length)){
    if(place==='asiento')toast(t('Esa grada no existía. Comparamos desde la tribuna.','Harmaila hori ez zegoen. Tribunatik alderatuko dugu.'));
    place=current.e.capacity?'tribuna':'aire';reset();
  }
  ui();
}
function go(y,p=place,keep=false){
  stopVoice();
  const e=clampYear(y),last=place;
  const former=seat;
  if(!eq(current,y))seat=null;
  current=makeWorld(e);
  if(p==='asiento'&&former&&former.row.s.tier<=current.layout.levels.length){
    seat=findSeat(former.row.s.code,former.row.n+1,former.number);
  }
  if(eq(alternate,e.year))alternate=null;
  place=stops(e).some(s=>s[0]===p)?p:e.capacity?'tribuna':e.year===1989?'feria':'cupula';
  if(e.year===2011&&!alternate&&!keep&&p==='tribuna')place='cupula';
  if(alternate&&place==='cupula')place='aire';
  if(!keep||last!==place)reset();ui();
}
function changeYear(y){stopTour();go(y,+y===2011&&!alternate?'cupula':place,!!alternate||!['feria','cupula'].includes(place)&&+y!==2011&&current.e.year!==2011)}
function movePlace(p){stopTour();place=p;reset();ui()}
function adjacent(delta){
  const list=$('where').options;
  movePlace(list[($('where').selectedIndex+delta+list.length)%list.length].value);
}
$('where').onchange=e=>movePlace(e.target.value);
$('back').onclick=()=>adjacent(-1);$('next').onclick=()=>adjacent(1);
$('timeline').innerHTML=years.map(y=>'<button value="'+y+'">'+y+'</button>').join('');
$('timeline').onclick=e=>{if(e.target.value)changeYear(e.target.value)};
$('earlier').onclick=()=>changeYear(years[epochs.indexOf(current.e)-1]);
$('later').onclick=()=>changeYear(years[epochs.indexOf(current.e)+1]);
$('fans').onclick=()=>{people=!people;ui()};
$('compare').onclick=()=>{stopTour();comparison(alternate?null:current.e.year===1990?2026:1990)};
$('compareYear').onchange=e=>comparison(e.target.value);
$('seam').oninput=requestDraw;$('travel').oninput=ui;
$('reset').onclick=reset;
function magnify(k){zoom=clamp(zoom*k,.48,stop()[5]?2.1:3.3);requestDraw()}
$('zoomIn').onclick=()=>magnify(1.23);$('zoomOut').onclick=()=>magnify(1/1.23);
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else throw Error();
  }catch{
    for(let el of document.querySelectorAll('header,footer'))el.hidden=!el.hidden;
    toast(t('Vuelve a pulsar el icono para salir','Sakatu berriro ikonoa irteteko'));
  }
};
const fingers=new Map();
const span=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
function look(dx,dy){
  yaw+=dx;pitch=clamp(pitch+dy,stop()[5]?-1.57:-1.52,stop()[5]?-.025:1.52);requestDraw();
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointermove=e=>{
  const id=e.pointerId,prev=fingers.get(id);if(!prev)return;
  const before=fingers.size===2?span():0,dist=camera.fov/height*.016;
  fingers.set(id,{x:e.clientX,y:e.clientY});
  if(before)magnify(span()/before);
  else look((prev.x-e.clientX)*dist,(e.clientY-prev.y)*dist);
};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0012))};
canvas.ondblclick=reset;
canvas.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){e.preventDefault();look((e.key==='ArrowRight')*.09-(e.key==='ArrowLeft')*.09,(e.key==='ArrowUp')*.09-(e.key==='ArrowDown')*.09)}
  if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.1:1/1.1);
  if(e.key==='Home')reset();
  if(!['aro','centro','feria','banco'].includes(place))return;
  const n='wdsa'.indexOf(e.key.toLowerCase());if(n<0)return;
  const dir=yaw+n*Math.PI/2,base=stop()[2];
  walking[0]=clamp(base[0]+walking[0]+sin(dir)*.45,-15,15)-base[0];
  walking[1]=clamp(base[2]+walking[1]-cos(dir)*.45,-10.4,10.4)-base[2];requestDraw();
};
function findSeat(code,row,num){
  const sections=current.layout.sections;
  const s=sections.find(v=>v.code===code)||sections.find(v=>v.code==='202')||sections[0];
  const r=s.rows[clamp((+row||Math.ceil(s.rows.length/2))-1,0,s.rows.length-1)];
  return r.places[clamp((+num||Math.ceil(r.places.length/2))-1,0,r.places.length-1)];
}
function sit(s){
  seat=s;alternate=null;place='asiento';reset();ui();
}
function choose(){
  let chosen=seat||findSeat('202');
  display(t('Elige tu asiento','Aukeratu eserlekua'),'<svg class="chart" viewBox="-54 -54 108 108" aria-hidden="true"></svg>'+
    '<div class="row"><label>'+t('Sector','Sektorea')+'<select id="section"></select></label><label>'+t('Fila','Ilara')+'<select id="row"></select></label><label>'+t('Asiento','Eserlekua')+'<select id="number"></select></label></div>'+
    '<button id="sit">'+t('Ver desde aquí','Ikusi hemendik')+' →</button><small>'+t('Toca un sector o usa los selectores. Referencia actual del plano de abonados 2026/27. Filas, asientos y vistas aproximados. Las zonas de épocas anteriores se orientan con los códigos actuales.','Ukitu sektore bat edo erabili hautagailuak. Erreferentzia 2026/27ko abonuen planoa da. Ilarak, eserlekuak eta ikuspegiak gutxi gorabeherakoak dira. Lehengo eremuak oraingo kodeekin adierazi dira.')+'</small>');
  const chart=panel.querySelector('svg');
  function select(s){
    chosen=s;
    const sections=current.layout.sections,colors=['','#b87b22','#9a382f','#215272','#175c51'];
    const point=v=>[v[0],v[2]].map(n=>n.toFixed(2)).join(',');
    let svg='<rect x="-14" y="-7.5" width="28" height="15" rx="1" fill="#16293a"/><text y="1.7" text-anchor="middle">BKN</text>';
    for(let zone of sections){
      const first=zone.rows[0],last=zone.rows.at(-1),center=between(first.a,last.d,.5);
      const points=[first.a,first.b,last.d,last.c].map(point);
      svg+='<path data-code="'+zone.code+'" fill="'+(s.row.s===zone?'#e6842e':colors[zone.tier])+'" d="M'+points.join('L')+'Z"><title>'+zone.code+'</title></path>';
      if(zone===s.row.s||zone.index%6===0&&zone.tier===2)svg+='<text x="'+center[0]+'" y="'+(center[2]+1.2)+'" style="font-size:3.2px" text-anchor="middle">'+zone.code+'</text>';
    }
    chart.innerHTML=svg;
    $('section').innerHTML=options(sections.map(x=>[x.code,x.code]).sort(),s.row.s.code);
    $('row').innerHTML=options(s.row.s.rows.map(r=>[r.n+1,r.n+1]),s.row.n+1);
    $('number').innerHTML=options(s.row.places.map(q=>[q.number,q.number]),s.number);
  }
  select(chosen);chart.onclick=e=>{if(e.target.dataset.code)select(findSeat(e.target.dataset.code))};
  $('section').onchange=()=>select(findSeat($('section').value));
  $('row').onchange=()=>select(findSeat($('section').value,$('row').value,$('number').value));
  $('number').onchange=()=>select(findSeat($('section').value,$('row').value,$('number').value));
  $('sit').onclick=()=>{modal.close();sit(chosen)};
}
$('chair').onclick=choose;
function links(refs){return refs.map(i=>'<a href="'+sources[i][1]+'" rel="noopener" target="_blank">'+sources[i][0]+' ↗</a>').join(' · ')}
function story(){
  const e=current.e;
  display(e.year+' · '+e.title,'<p class="lead">'+e.story+'</p><p><b>'+capacity(e)+'</b></p><div class="row"><button id="showPhoto">'+t('Ver archivo','Ikusi artxiboa')+'</button><button id="compareNow">'+t('Comparar épocas','Alderatu garaiak')+'</button><button id="continue">'+t('Siguiente época','Hurrengo garaia')+' →</button></div><small>'+links(e.refs)+'</small>');
  $('showPhoto').onclick=archive;
  $('compareNow').onclick=()=>{modal.close();comparison(years[Math.max(0,epochs.indexOf(e)-1)])};
  $('continue').onclick=()=>{go(years[(epochs.indexOf(e)+1)%years.length]);story()};
}
$('read').onclick=story;
function archive(){
  const e=current.e,air=[...new Set(epochs.map(o=>o.air))];
  const photosById=Object.fromEntries(photos.map(p=>[p[0],p]));
  const choices=[...air.map(i=>[i,t('Vuelo ','Hegaldia · ')+i]),...photos.map(([id,y,name])=>[id,y+' · '+name])];
  display(t('Archivo fotográfico','Argazki-artxiboa'),'<select style="width:100%" id="imageChoice">'+options(choices,e.year===2019?'final':e.air)+'</select><figure style="margin:14px 0"><a id="zoomPic" target="_blank" rel="noopener"><img id="picture"></a><figcaption id="creditPic"></figcaption></figure><small>'+t('Abre la imagen para verla a tamaño completo. Las fechas son las de las imágenes disponibles.','Ireki irudia tamaina osoan ikusteko. Datak eskuragarri dauden irudienak dira.')+'</small>');
  const pick=$('imageChoice');
  function show(){
    const id=pick.value,row=photosById[id];
    $('picture').src=$('zoomPic').href=photoURL(id);
    $('picture').alt=pick.selectedOptions[0].textContent;
    $('creditPic').innerHTML=row?row[3]+' · <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(row[4])+'">Wikimedia Commons</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/'+row[5]+'/">CC BY-SA '+row[5]+'</a> · '+t('Copia reducida','Kopia txikitua'):
      'Eusko Jaurlaritza / Gobierno Vasco · <a href="https://www.geo.euskadi.eus/" target="_blank" rel="noopener">geoEuskadi</a> · '+id+' · 500 × 500 m';
  }
  pick.onchange=show;show();
}
$('photo').onclick=archive;
$('help').onclick=()=>{
  display(t('Visita y fuentes','Bisita eta iturriak'),
    '<p>'+t('Arrastra para mirar alrededor. Acerca con dos dedos o la rueda. Cambia de punto con las flechas de arriba. En la pista puedes caminar con WASD. Pulsa el título de cada año para leer su historia.','Arrastatu ingurura begiratzeko. Hurbildu bi hatzekin edo gurpilarekin. Aldatu ikuspegia goiko gezien bidez. Kantxan WASD teklekin ibil zaitezke. Sakatu urte bakoitzeko izenburua historia irakurtzeko.')+'</p>'+
    '<p>'+t('En Comparar, arrastra el círculo central para superponer dos reconstrucciones bajo la misma cámara. En 2011 elige Dos cubiertas y mueve la pieza original. La lectura en voz alta utiliza las voces de tu dispositivo.','Alderatzeko, arrastatu erdiko zirkulua bi berreraikuntzak kamera beretik ikusteko. 2011n hautatu Bi estalki eta mugitu jatorrizko pieza. Ozen irakurtzeko gailuko ahotsak erabiltzen dira.')+'</p>'+
    '<h3>'+t('Qué está medido','Zer dago neurtuta')+'</h3><p>'+t('Se usan las dimensiones reglamentarias de la cancha, los diámetros y la elevación publicados, las doce torres y el aforo de cada ampliación. En el modelo reciente se conserva el aforo inaugural de 2012. La asistencia y la capacidad comercial varían por evento.','Jokalekuaren arauzko neurriak, argitaratutako diametroak eta altxatze-neurriak, hamabi dorreak eta handitze bakoitzeko edukiera erabili dira. Azken ereduan 2012ko inaugurazioko edukiera mantendu da. Ikusle kopurua eta salgai dauden lekuak aldatu egiten dira ekitaldiaren arabera.')+'</p>'+
    '<p>'+t('La separación de unos 211 m entre centros se estima sobre la ortofoto de 2025. El recorrido de la grúa es esquemático. Las pendientes, los asientos, las cerchas, los acabados, la feria y la rotulación son interpretaciones. Las imágenes aéreas conservan su propio año y su alineación es aproximada.','Zentroen arteko 211 m inguruko distantzia 2025eko ortoargazkitik kalkulatu da. Garabiaren ibilbidea eskematikoa da. Maldak, eserlekuak, zertxak, akaberak, azoka eta errotuluak interpretazioak dira. Aireko irudiek beren urtea dute eta gutxi gorabehera lerrokatuta daude.')+'</p>'+
    '<small>'+links(sources.map((_,i)=>i))+'</small><div class="row"><button id="copy">'+t('Copiar enlace','Kopiatu esteka')+'</button><a href="'+document.querySelector('.brand').href+'">'+t('Edificios en 3D','Eraikinak 3Dn')+'</a></div>');
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('copy').textContent=t('Copiado','Kopiatuta')}catch{$('copy').replaceWith(location.href)}};
};
function stopVoice(){
  if(spoken){spoken=null;speechSynthesis.cancel()}
  press('listen',false);$('listen').innerHTML=icon('audio')+t('Escuchar','Entzun');
}
$('listen').hidden=!('speechSynthesis' in window&&'SpeechSynthesisUtterance' in window);
function noVoice(){
  story();
  const note=document.createElement('p');
  note.textContent=t('No hay una voz disponible en castellano en este dispositivo.','Gailu honetan ez dago euskarazko ahotsik erabilgarri.');
  panel.prepend(note);
}
$('listen').onclick=()=>{
  stopTour();if(spoken)return stopVoice();
  const e=current.e,utter=new SpeechSynthesisUtterance(e.year+'. '+e.title+'. '+e.story);
  utter.lang=t('es-ES','eu-ES');utter.rate=.96;
  const voices=speechSynthesis.getVoices(),voice=voices.find(v=>v.lang===utter.lang)||voices.find(v=>v.lang.startsWith(document.documentElement.lang));
  if(voices.length&&!voice){noVoice();return}
  if(voice)utter.voice=voice;
  utter.onend=()=>{if(spoken===utter)stopVoice()};
  utter.onerror=()=>{if(spoken===utter){stopVoice();noVoice()}};
  spoken=utter;press('listen',true);$('listen').innerHTML=icon('stop')+t('Parar','Gelditu');
  speechSynthesis.speak(utter);
};
function stopTour(){
  clearTimeout(timer);timer=0;press('guide',false);$('guide').innerHTML=icon('play')+t('Ruta','Ibilbidea');
}
function follow(){
  if(route>=years.length)return stopTour();
  const y=years[route++],view={1989:'feria',1990:'tribuna',1996:'fondo',1998:'exterior',2000:'aire',2007:'planta',2011:'cupula',2012:'cuarto',2019:'centro',2020:'banco',2026:'tribuna'};
  go(y,view[y]);timer=setTimeout(follow,8200);
}
$('guide').onclick=()=>{
  if(timer)return stopTour();
  alternate=null;route=0;press('guide',true);$('guide').innerHTML=icon('stop')+t('Parar','Gelditu');follow();
};
function restore(){
  const parts=location.hash.slice(1).split('/'),[year,,s,code,r,n]=parts,e=clampYear(year);
  alternate=null;go(e.year,s||'tribuna');
  if(s==='asiento'&&e.capacity)sit(findSeat(code,r,n));
  if(parts.includes('vs'))comparison(parts.at(-1));
}
addEventListener('hashchange',restore);
addEventListener('pagehide',()=>{stopVoice();stopTour()});
addEventListener('keydown',e=>{if(e.key==='Escape')stopTour()});
canvas.addEventListener('webglcontextrestored',requestDraw);
new ResizeObserver(resize).observe(stage);resize();restore();
