function sunControl(){const el=$('#solar');if(el)el.hidden=!(render.hd&&weather===0);viewer.style.setProperty('--cielo',sunHour<9.5||sunHour>18.6?'saturate(.85) sepia(.28) brightness(.94)':'brightness(1.13) saturate(.78)')}
$('#hourRange').oninput=e=>{sunHour=+e.target.value;$('#hourText').textContent=Math.floor(sunHour)+':'+String(Math.round(sunHour%1*60)).padStart(2,'0');sunControl();requestDraw(true)};
/* Walking routes share geometry, archive and cameras with the chronology. */
let immersed=false,tourStop='',ambience=false;
const soundscape=$('#soundscape');
function itinerary(){
  const y=live().year,old=y<=1930,points=[];
  const point=(id,short,name,detail,eye,photo=0)=>points.push({id,short,name,detail,eye,photo});
  points.push(pathPoint(y));
  if(y===2026){
    point('principal','Principal','Frente a Preferente','Desde lo alto de la Principal puedes comparar la vista con una fotografía del estadio.',[0,14.55,-56.25,PI,.236],3);
    point('banco','Banquillos','Junto al banquillo','Entre el área técnica y el túnel apenas quedan unos pasos. Gira a la derecha para mirar hacia el campo.',[-4.1,1.7,-34.2,.993,-.014],5);
    point('grada','Preferente','Bajo la cubierta','Camina por el pasillo de Preferente. Enfrente, la cubierta de Principal deja la vista libre de columnas.',[-18.7,5.97,45.92,-.22,.028],6);
    point('porteria','Portería','El fondo de Polideportivo','Mira detrás de la red. Las cuatro cifras blancas recuerdan el año de fundación del Deportivo Alavés.',[-39.36,1.68,-7.2,2.025,-.103],4);
  }else if(y!==1922){
    point('grada','Grada',old?'Bajo el alero':'Desde la grada',
      old?'Recorre el pasillo de madera y baja al campo por las escaleras de los extremos.':'Sigue con la mirada el borde de la cubierta y el dibujo de las filas de enfrente.',
      old?[-13,3.98,43.9,-.879,.048]:[...standPos(ix),0,.103],y===1930?3:0);
    point('cesped','Césped','Frente a la tribuna',
      old?'Desde esta banda se ve qué parte del público podía resguardarse de la lluvia.':'Cruza el centro del campo y acércate a la otra banda.',
      [-2,1.67,-28,-2.91,old?-.037:-.092],y===1930?4:y===1924?2:0);
    point('porteria','Portería','La línea de fondo',
      old?'Detrás de la red, los primeros espectadores se apoyan en la valla.':'Camina hasta el área pequeña y gira para ver el campo desde la portería.',
      [-37,1.66,17,.76,-.044],old?1:0)
  }
  const ids=y===1922?['campo','cervantes']:y===1924?['campo','cervantes']:y<1984?['velo','cervantes']:['piscinas','cervantes'];
  if(y===1930)ids.push('villas','campo');
  if(y===2026)ids.unshift('campo');
  for(const id of ids){
    let p=live().places.find(s=>s.id===id);
    point(id,y===2026&&id==='cervantes'?'Paseo':({campo:'Entrada',villas:'Villas',pico:'El Pico',cervantes:'Cervantes',piscinas:'Piscinas',velo:'Velódromo'})[id],
      id==='campo'&&y===2026?'El fondo de Cervantes':id==='campo'?(y===1922?'Al borde de la parcela':'La entrada al campo'):p.name,id==='campo'&&y===1930?'La puerta y el rótulo del antiguo Stadium son una interpretación.':p.text,null)
  }
  return points
}
function startVisit(id){
  pauseShow();immersed=true;comparison=false;showPhotos=false;roof=true;crowd=live().year!==2026;
  finishPath();
  if(live().year===2026&&id==='cesped')id='tribuna';
  $('#when').value=ix;$('#matchDay').hidden=ix===0;
  viewer.classList.add('immersive');$('#tourFull').hidden=$('#full').hidden;
  const list=paradas(),first=list.find(s=>s.id===id)||list[0];ruta=first.grupo;pintarRuta();
  goToStop(first)
}
function goToStop(s){
  if(s.id!=='asiento'){miAsiento=null;asientoActual=null}
  finishPath();if(live().year<1974&&weather===2)weather=0;tourStop=s.id;viewer.classList.toggle('enAsiento',s.id==='asiento');district=!s.eye;stopId=district?s.id:'';
  idle();reset(district?3:tourStop==='asiento'||tourStop==='principal'||tourStop==='grada'&&live().year>1930&&live().year!==2026?1:2);
  $('#lensButton').hidden=tourStop!=='principal';
  if(district)standingAt(areaSpot());
  else{pos=s.eye.slice(0,3);yaw=s.eye[3];pitch=s.eye[4]}
  $('#yearLabel').textContent=live().year;
  $('#locationTitle').textContent=s.name;$('#locationInfo').textContent=s.detail;
  $('#steering').textContent=tourStop==='asiento'?'Arrastra para mirar · Rueda para acercarte':mode===1?'Arrastra para mirar · Zoom con la rueda':matchMedia('(pointer:coarse)').matches?'Arrastra para mirar · Usa el mando para caminar':'Arrastra para mirar · Camina con las flechas o WASD';
  viewer.classList.toggle('sala',dentro());
  for(let b of $$('#route button[data-stop]'))pressed(b,b.dataset.stop===tourStop);
  showPhoto(tourStop==='villas'?1:district?nearestPhoto():s.photo);
  lightButton();matchButton();controlSound();requestDraw();
  if(s.id!=='asiento')guardarVista(null,'','#'+live().year+'/visita/'+s.id);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    $('#panorama').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:420});
    $('#world').animate([{opacity:.42},{opacity:1}],{duration:300})
  }
}
function endVisit(){
  hideTime();
  finishPath();if(proofActive)stopProof();
  immersed=false;showPhotos=true;ambience=false;weather=0;tourStop='';photoYear=null;miAsiento=null;asientoActual=null;viewer.classList.remove('sala','enAsiento');
  controlSound();viewer.classList.remove('immersive','overcast','moving','clearView','floodlit');idle()
}
function leaveTour(){
  endVisit();mapView(false);guardarVista(null,'','#'+live().year);
  $('#enterTour').focus({preventScroll:true})
}
function lightButton(){
  const next=(weather+1)%(live().year>=1974?3:2);
  viewer.classList.toggle('overcast',weather===1);
  viewer.classList.toggle('floodlit',weather===2);
  $('#daylight').innerHTML=icon(['sun','cloud','moon'][weather])+'<span>'+['Sol','Nublado','Noche'][weather]+'</span>';
  pressed($('#daylight'),!!weather);sunControl();
  title('#daylight',['Cambiar a sol de tarde','Cambiar a cielo nublado','Encender los focos de noche'][next])
}
function controlSound(){
  const el=$('#ambient');
  const on=!!(ambience&&immersed);
  title('#ambient',on?'Silenciar el ambiente':'Escuchar el ambiente y los pasos');
  el.innerHTML=icon(on?'speaker':'mute');pressed(el,on);ambienceMix()
}
document.addEventListener('visibilitychange',controlSound);
// El audio editorial y el ambiente comparten la visita, nunca suenan a la vez.
function muteStadium(){
  if(ambience){ambience=false;controlSound()}
}
window.addEventListener('pageshow',()=>window.gtAudio?.audio.addEventListener('play',muteStadium));
window.addEventListener('pagehide',()=>window.gtAudio?.audio.removeEventListener('play',muteStadium));
$('#ambient').onclick=()=>{
  ambience=!ambience;
  if(ambience)window.gtAudio?.audio.pause();
  controlSound()
};
function matchButton(){
  pressed($('#matchDay'),crowd);
  title('#matchDay',crowd?'Ver el estadio vacío':'Añadir público y jugadores');
}
$('#matchDay').onclick=()=>{
  crowd=!crowd;
  matchButton();controlSound();updateLabels();requestDraw();
  guide(crowd?'Día de partido · Público y jugadores recreados':'Estadio vacío',1750)
};
stages.forEach((s,i)=>$('#when').append(new Option(s.year+' · '+s.title,i)));
$('#when').onchange=e=>{
  let id=tourStop,previo=asientoActual;ix=Number(e.target.value);idle();
  if(id==='asiento'&&live().year!==1922&&(live().year===2026||previo)){const Z=directorio(live().year);let best=null,m=1e9;for(const z of Z.values())for(const [f,l] of z.filas)for(const q of l){const d=Math.hypot(q.x-previo.s.x,q.z-previo.s.z,q.y-previo.s.y);if(d<m){m=d;best=[z.id,f,q.n]}}startVisit();if(best)verAsiento(live().year,...best)}
  else startVisit(id);e.target.blur()
};
$('#daylight').onclick=()=>{weather=(weather+1)%(live().year>=1974?3:2);lightButton();requestDraw()};
$('#original').onclick=openPhoto;
$('#allYears').onclick=leaveTour;
$('#enterTour').onclick=()=>startVisit(district?stopId:mode===1?'grada':mode===2?'cesped':'tribuna');
$('#tourFull').onclick=()=>$('#full').click();
document.addEventListener('fullscreenchange',()=>{
  $('#tourFull').innerHTML=icon(document.fullscreenElement?'collapse':'full');
  title('#tourFull',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')
});

// An inferred, connected walking surface. Horizontal and vertical movement are
// resolved separately so the camera slides along a rail instead of crossing it.
function walkWoodenStand(X,Z){
  const canStand=(x,z)=>{
    const lateral=Math.abs(x);
    if(z<=38.57)return lateral<=55.92&&z>=-37.96&&!(lateral>52.12&&lateral<54.83&&Math.abs(z)<3.96);
    return lateral>=18.82&&lateral<=20.05&&z<46.32||lateral<19.97&&z>=43.6&&z<=44.04
  };
  const lastZ=pos[2];
  if(canStand(X,lastZ))pos[0]=X;
  if(canStand(pos[0],Z))pos[2]=Z;
  // Ease a few centimetres across treads to limit discomfort on small screens.
  const height=Math.abs(pos[0])<18.82&&pos[2]>39?2.31:clamp(.19*(pos[2]-38.78)/.43,.12,3.39);
  pos[1]=1.55+height;
  if((lastZ>39)!==(pos[2]>39))controlSound()
}
let footfall=0;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function stepView(distance,moving){
  const walking=distance>.0003;
  viewer.classList.toggle('moving',!!moving||drag.size>0);
  walkSound(walking);
  pace+=distance;
  footfall=walking&&!reduceMotion.matches?.016*Math.sin(pace*7.18):0
}
canvas.addEventListener('dblclick',e=>{
  if(immersed){e.preventDefault();viewer.classList.toggle('clearView')}
});

// Keep the wearer on the paved concourse. The tunnel opens onto the pitch.
// Substeps avoid passing through a post on devices with long frame times.
function walkToday(X,Z){
  const concourse=tourStop==='grada';
  const can=(x,z)=>{
    const ax=Math.abs(x),az=Math.abs(z);
    if(concourse)return ax<49.2&&z>=45.815&&z<=46.16&&![-33.6,-11.2,11.2,33.6].some(a=>Math.abs(x-a)<.176&&z>46.118);
    if(ax>56.34||z>36.99||z< -39.27)return false;
    if(z< -35.21&&ax>1.347&&ax<2.13)return false;
    if(z< -35.62&&ax>=2.12&&ax<28.48)return false;
    if(z< -36.97&&ax>28)return false;
    if(ax>=52.16&&ax<54.89&&az<4.047)return false;
    if(ax>56.01&&az>35.14)return false;
    if(Math.hypot(ax-52.5,az-34)<.317)return false;
    if(Math.hypot(ax-55.01,az-4.09)<.29)return false;
    return true
  };
  const n=Math.max(1,Math.ceil(Math.hypot(X-pos[0],Z-pos[2])/.118)),a=(X-pos[0])/n,b=(Z-pos[2])/n;
  for(let i=0;i<n;i++){
    if(can(pos[0]+a,pos[2]))pos[0]+=a;
    if(can(pos[0],pos[2]+b))pos[2]+=b
  }
  pos[1]=concourse?5.97:1.68+.037*clamp((-pos[2]-35.34)*2,0,1)
}
let proofActive=false;
const wipe=$('#wipe'),testigo=$('#testigo');
function startProof(){
  if(travelling)exitTime();
  finishPath();if(lightbox.open)lightbox.close();
  idle();proofActive=true;testigo.hidden=false;viewer.classList.add('proofMode');
  wipe.value=50;wipe.oninput();wipe.focus();controlSound();requestDraw()
}
function stopProof(){
  proofActive=false;testigo.hidden=true;viewer.classList.remove('proofMode');
  controlSound();requestDraw();if(!$('#lensButton').hidden)$('#lensButton').focus();else $('#original').focus()
}
wipe.oninput=()=>testigo.style.setProperty('--divide',wipe.value+'%');
$('#exitWipe').onclick=stopProof;
$('#photoMatch').onclick=$('#lensButton').onclick=startProof;
