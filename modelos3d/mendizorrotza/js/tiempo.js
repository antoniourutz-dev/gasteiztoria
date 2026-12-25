/* One reference camera per motif. The field moved over time, so these
   compare the architecture on a common pitch-based frame, not survey marks. */
const timeLens=$('#timeLens'),oldFrame=$('#echo'),openLens=$('#timeJump');
const vantage={
  tribuna:[-18.55,1.67,20.1,-2.438,-.163],
  general:[12.4,1.67,-12.1,.386,-.168],
  cervantes:[153,1.81,-26,-.556,-.036]
};
const motifs={
  tribuna:['El trigo ocupa la parcela antes de que se levante la tribuna.','La cubierta de madera apenas protege una parte de la banda.','Las escaleras de los extremos llevan al pasillo de la tribuna.','Bajo la cubierta central se distinguen los bancos de la tribuna.','La cubierta de Preferente se extiende a lo largo de la banda.','La cubierta alta de Preferente contrasta con la baja de la General.','En Preferente se mantienen los apoyos bajo la cubierta.','La reforma transforma las gradas y aún deja las esquinas abiertas.','Las esquinas enlazan Preferente y los dos fondos.','Las letras blancas de las butacas dibujan el nombre del club.'],
  general:['El campo aún no existe. Mira el espacio que ocupará la General.','En esta banda se sigue el encuentro al aire libre.','La General queda frente a la pequeña tribuna cubierta.','En el centro sobresale la cabina de Radio Vitoria.','La torre de la radio domina la grada. Busca los focos de las esquinas.','La cubierta baja permite ver la cabina de la radio.','La torre ha desaparecido. Vuelve a 1984 para ver su silueta.','La futura Principal sigue en obras y está sin cubrir.','La Principal ocupa el lado de la antigua General.','El túnel desemboca entre los banquillos de la Principal.']
};
let travelling='',timeFov=1,fadePending=false,echoAnimation=null;
function rememberScene(){
  if(reduceMotion.matches||!canvas.width||document.documentElement.classList.contains('opening'))return;
  echoAnimation?.cancel();
  oldFrame.width=canvas.width;oldFrame.height=canvas.height;
  oldFrame.getContext('2d').drawImage(canvas,0,0);
  oldFrame.hidden=false;fadePending=true
}
function revealScene(){
  if(!fadePending)return;
  fadePending=false;
  echoAnimation=oldFrame.animate([{opacity:1},{opacity:0}],{duration:880,easing:'ease-in-out',fill:'both'});
  echoAnimation.onfinish=()=>{oldFrame.hidden=true;oldFrame.width=oldFrame.height=1}
}
function setTimeAddress(){
  guardarVista(null,'','#'+live().year+'/tiempo/'+travelling)
}
function updateTimeCaption(){
  $('#timeLabel').textContent=live().year;
  $('#timeTitle').textContent=live().title;
  $('#timeDescription').textContent=travelling==='cervantes'?(ix<3?'El arbolado y el firme se han interpretado a partir de imágenes posteriores.':'En el paseo, fíjate en las parcelas y los edificios que asoman entre los árboles.'):motifs[travelling][ix];
  $$('#timeDates button').forEach((el,i)=>pressed(el,ix===i));
  $$('#vantage button').forEach(el=>pressed(el,el.dataset.place===travelling));
  $('#matchDay').hidden=ix===0;
  if(!district){
    const focusPhoto=travelling==='tribuna'?{1955:1,1993:1}:{1955:0};
    showPhoto(focusPhoto[live().year]??pathPoint(live().year).photo)
  }
  setTimeAddress()
}
function placeTime(id){
  if(!(Object.hasOwn(vantage,id)))id='tribuna';
  if(travelling===id)return;
  const previous=!!travelling;
  if(previous)rememberScene();
  finishPath();idle();
  travelling=id;
  viewer.classList.remove('clearView','moving');
  viewer.classList.add('inTime');timeLens.hidden=false;
  district=id==='cervantes';stopId=district?id:'';
  tourStop=district?id:!ix?'trigal':'tribuna';
  reset(district?3:2);
  const c=vantage[id];pos=c.slice(0,3);yaw=c[3];pitch=c[4];
  timeFov=district?1.13:.997;
  if(weather===2)weather=0;
  lightButton();controlSound();if(district)showPhoto(nearestPhoto());
  updateTimeCaption();requestDraw()
}
function travelTo(j){
  if(j===ix||j<0||j>=stages.length)return;
  rememberScene();idle();ix=j;
  tourStop=district?'cervantes':!ix?'trigal':'tribuna';
  if(live().year<1974&&weather===2)weather=0;
  crowd=ix>0&&(oldFrame.dataset.fans?oldFrame.dataset.fans==='1':live().year!==2026);
  $('#when').value=j;
  if(district)showPhoto(nearestPhoto());
  lightButton();matchButton();controlSound();updateLabels();updateTimeCaption();
  requestDraw()
}
function hideTime(){
  if(!travelling)return;
  travelling='';timeLens.hidden=true;viewer.classList.remove('inTime');
  fadePending=false;echoAnimation?.cancel();oldFrame.hidden=true;
  oldFrame.width=oldFrame.height=1;delete oldFrame.dataset.fans
}
function exitTime(){
  if(!travelling)return;
  const s=travelling,match=crowd,prior=weather;
  const shape=clamp((1.63-stage.clientWidth/stage.clientHeight)/1.17,0,1);
  const oldFov=timeFov+clamp((1.68-stage.clientWidth/stage.clientHeight)/1.24,0,1)*.52;
  const newFov=district?1.13+shape*.39:live().year===2026?.823+shape*.813:(live().year<=1930?.855:1.04)+shape*.57;
  const keep=[...pos,yaw+(s!=='cervantes'&&ix&&live().year!==2026?shape*.024:0),pitch-(s!=='cervantes'&&live().year===2026?shape*.011:0),zoom*newFov/oldFov];
  hideTime();
  startVisit(s==='cervantes'?'cervantes':ix?'tribuna':'trigal');
  const [x,y,z,a,b,k]=keep;
  pos=[x,y,z];yaw=a;pitch=b;zoom=k;crowd=match;weather=prior;lightButton();matchButton();controlSound();
  if(s!=='cervantes'){
    $('#locationTitle').textContent=live().title;
    $('#locationInfo').textContent=live().short;
    $('#route button').setAttribute('aria-pressed','false');
    guide('Camina desde aquí o elige una parada',1800)
  }
  openLens.focus({preventScroll:true});requestDraw()
}
openLens.onclick=()=>{
  placeTime(tourStop==='cervantes'?'cervantes':tourStop==='grada'?'general':'tribuna');
  $('#timeDates button[aria-pressed=true]').focus({preventScroll:true})
};
$('#matchDay').addEventListener('click',()=>{if(travelling)oldFrame.dataset.fans=crowd?'1':'0'});
$('#leaveTime').onclick=exitTime;
for(let b of $$('#vantage button'))b.onclick=()=>placeTime(b.dataset.place);
stages.forEach((s,j)=>{
  const b=document.createElement('button');b.textContent=s.year;b.type='button';
  b.title=s.title;b.onclick=()=>travelTo(j);$('#timeDates').append(b)
});

