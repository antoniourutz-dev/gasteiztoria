let showPhotos=true,photoYear=null,photoIndex=0,viewMatch=null,photoStop=null;
function nearestPhoto(){
  if(!district||!stopId)return 0;
  let key=({campo:'facade',cervantes:'walkway',estadio:'fundacion',pabellon:'vuelta',frontones:'vuelta',velo:'ride',pico:'ride'})[stopId];
  if(!key)return 0;
  return Math.max(0,archiveList().findIndex(p=>p.view===key))
}
const lightbox=$('#lightbox'),overlay=$('#overlay'),printArea=$('#print');
const archiveList=()=>(district?atlasFotos:archivo)[live().year],currentPhoto=()=>archiveList()[photoIndex];
// Each view targets the architectural element in its source image.
// x, y, z, azimuth, elevation, distance, visible width and height in metres.
const shots={
  press:[0,1.3,0,PI,.232,57.6,84.5,47.5],
  turn:[-5,4,0,PI-.72,.11,61,97,68],
  bench:[-8,1.63,-37,1.014,.016,4.7,6.52,4.89],
  endview:[-12,3,2,1.04,.082,62,83,56],
  overhead:[0,9,0,1.53,1.12,356,167,196],
  ride:[14,3,-70,PI,.175,420,188,89],
  vuelta:[-42,0,-12,.74,.535,464,409,249],
  walkway:[143,3,-10,-.556,-.023,35,49,32],
  fundacion:[185,2,36,-.57,.62,149,109,66],
  south:[0,5,0,PI,.28,310,218,122],
  wood:[-1,3.6,39.3,-1.94,-.056,34,41,20],
  goal:[-48,1.9,0,PI-.18,-.004,27,42,19],
  tower:[0,9.1,-52.1,0,-.177,37,14,17],
  alfa:[0,4,42,-2.58,-.045,53,60,31],
  diagonal:[23,4,32,-2.74,.043,70,111,53],
  north:[6,6,36,PI,.027,65,123,50],
  aerial84:[0,8,0,-PI+.59,.425,277,204,115],
  board:[-63.9,7.7,-46.5,.78,-.127,35,23,14],
  work:[-5,3,-7,.935,.123,83,153,67],
  preferente:[0,5,-11,0,.108,64,150,62],
  demolition:[8,5,-46,1.14,.11,58,92,42],
  corner:[0,5,0,-2.16,.11,66,123,50],
  facade:[82,10,-35,1.61,-.225,33,68,33],
  aerial26:[0,7,0,.1,.84,313,216,152]
};
// Photo centres measured on a 400 m x 300 m crop. These are visual controls,
// not survey points. The pitch shifts south slightly after redevelopment.
const registers={1955:[187,151,.118],1974:[187,156,.121],1984:[186,156,.125],1993:[186,153,.12],2001:[188,157,.125],2026:[187.28,156.71,.12]};
function matchedCam(w,h,f){
  const narrow=stage.clientWidth<=620,short=stage.clientHeight<=350;
  const top=(short?40:narrow?68:74)*f;
  const bottom=(short?49:narrow&&matchMedia('(max-width:620px)').matches?119:75)*f;
  let avail=Math.max(h-top-bottom,95*f),offset=(top-bottom)*.5;
  let scale,d,target;
  if(viewMatch==='top'||viewMatch==='wide'){
    let wide=viewMatch==='wide';
    let [x,y,a]=registers[live().year]||[187,151,.118];
    // Both WMS crops share a coordinate system. In the neighbourhood view
    // the camera targets a point 95 m behind the pitch, along its rotated axis.
    if(wide){ x+=120-95*sin(a);y+=3+95*cos(a) }
    yaw=PI+a;pitch=PI/2;
    scale=Math.min(w/(wide?633:224),avail/(wide?545:174))*zoom;
    d=8000;target=[0,0,wide?-95:0];
    const im=overlay.firstElementChild;
    Object.assign(im.style,{width:(wide?640:400)*scale/f+'px',height:(wide?540:300)*scale/f+'px',left:(w*.5-x*scale)/f+'px',top:(h*.5+offset-y*scale)/f+'px'});
  }else{
    let [x,y,z,az,el,r,sw,sh]=shots[viewMatch];
    target=[x,y,z];d=r;scale=Math.min(w/sw,avail/sh)*zoom
  }
  let eye=[target[0]+d*sin(yaw)*cos(pitch),target[1]+d*sin(pitch),target[2]+d*cos(yaw)*cos(pitch)];
  return cameraAt(eye,yaw,pitch,2*Math.atan(h*.5/(d*scale)),w,h,offset)
}
function disengage(){
  viewMatch=null;overlay.hidden=true;$('#blend').hidden=true;viewer.classList.remove('matching','ortho')
}
function alignPhoto(){
  pauseShow();
  if(viewMatch){reset(0);return}
  let key=currentPhoto().view;if(!key)return;
  comparison=false;reset(0);roof=true;
  viewMatch=key;
  viewer.classList.add('matching');
  if(key==='top'||key==='wide'){
    viewer.classList.add('ortho');overlay.hidden=false;$('#blend').hidden=false;
    overlay.firstElementChild.src=archivoLocal(currentPhoto().src);
    $('#opacity').value=50;$('#opacity').oninput();
  }else{
    const sh=shots[key];yaw=sh[3];pitch=sh[4]
  }
  updateLabels();requestDraw()
}
$('#opacity').oninput=()=>{overlay.style.opacity=$('#opacity').value/100};
$('#align').onclick=alignPhoto;
$('#photos').onclick=()=>{
  pauseShow();
  if(comparison){comparison=false;showPhotos=true;reset(0)}
  else{showPhotos=!showPhotos;if(viewMatch)reset(0)}
  updateLabels();requestDraw()
};
function syncArchive(){
  let open=showPhotos&&!comparison;
  viewer.classList.toggle('fileOn',open);$('#archive').hidden=!open;pressed($('#photos'),open);
  if(!open)return;
  if(photoYear!==live().year+'/'+district){
    photoYear=live().year+'/'+district;photoIndex=0;
    $('#strip').replaceChildren();
    archiveList().forEach((p,i)=>{
      let el=document.createElement('button'),im=new Image();
      im.src=archivoLocal(p.src,true);im.alt='';el.appendChild(im);
      el.title=p.date+' · '+p.name;el.setAttribute('aria-label',el.title);
      el.onclick=()=>{pauseShow();showPhoto(i);updateLabels()};$('#strip').append(el)
    });
    photoStop=stopId;showPhoto(nearestPhoto())
  }else if(photoStop!==stopId){
    photoStop=stopId;if(!viewMatch)showPhoto(nearestPhoto())
  }
  matchLabel()
}
function matchLabel(){
  const p=currentPhoto(),btn=$('#align');
  btn.hidden=!p.view;
  btn.innerHTML=icon(viewMatch?'reset':['top','wide'].includes(p.view)?'layers':'aim')+(viewMatch?'Volver al 3D':['top','wide'].includes(p.view)?'Superponer':'Encuadrar 3D');
  btn.setAttribute('aria-label',btn.textContent);
  btn.title=viewMatch?'Restablecer la vista general':['top','wide'].includes(p.view)?'Superponer la ortofoto a la planta del estadio':'Ver el mismo motivo desde un ángulo aproximado'
}
function showPhoto(i){
  if(viewMatch)reset(0);
  const items=archiveList();
  photoIndex=(i+items.length)%items.length;
  const p=currentPhoto();
  $('#photo').src=archivoLocal(p.src);$('#photo').alt=p.name+' · '+p.date;
  $('#photoKind').textContent=p.kind;
  $('#photoDate').textContent=p.date;
  $('#caption').dataset.kind=p.kind;
  $('#counter').textContent=(photoIndex+1)+' / '+items.length;
  $('#photoName').textContent=p.name;
  $('#photoTip').textContent=p.tip;
  $('#origin').href=p.url;$('#origin').textContent=p.author;
  $('#origin').insertAdjacentHTML('beforeend',icon('link'));
  $('#origin').title='Abrir la fuente original';
  $$('#strip button').forEach((b,j)=>pressed(b,j===photoIndex));
  const strip=$('#strip'),selected=strip.children[photoIndex];
  if(selected&&strip.scrollWidth>strip.clientWidth)strip.scrollLeft=selected.offsetLeft-strip.offsetLeft-strip.clientWidth/2+selected.offsetWidth/2;
  matchLabel();
  if(lightbox.open)showLight()
}
let factor=1,shiftX=0,shiftY=0,touches=new Map();
const large=$('#large');
function movePrint(k=factor,deltaX=0,deltaY=0){
  factor=clamp(k,1,6);
  let iw=large.naturalWidth||1,ih=large.naturalHeight||1;
  let w=printArea.clientWidth,h=printArea.clientHeight;
  const fit=Math.min(w/iw,h/ih);
  const ax=Math.max(0,(iw*fit*factor-w)/2),ay=Math.max(0,(ih*fit*factor-h)/2);
  shiftX=clamp(shiftX+deltaX,-ax,ax);shiftY=clamp(shiftY+deltaY,-ay,ay);
  large.style.transform='translate('+shiftX+'px,'+shiftY+'px) scale('+factor+')';
  $('#natural').textContent=Math.round(100*factor)+' %';
  printArea.classList.toggle('zoomed',factor>1);$('#grow').disabled=factor>=6;$('#shrink').disabled=factor<=1
}
function showLight(){
  let p=currentPhoto();
  $('#photoMatch').hidden=!(p.view==='press'&&immersed);
  touches.clear();shiftX=0;shiftY=0;large.src=archivoLocal(p.src);large.alt=p.name;
  $('#lightYear').textContent=texto('Maqueta de {year}',{year:live().year});
  $('#sequence').textContent=' · '+(photoIndex+1)+' / '+archiveList().length;
  $('#legend').innerHTML='<small>'+p.kind+' · '+p.date+'</small><h2>'+p.name+'</h2>';
  let credit=p.author;
  if(p.src.includes('220017-15'))credit+=' · Luis Montoya Pérez y Pedro Elorza Rodríguez';
  $('#metadata').innerHTML='<p>'+p.tip+'</p><div>'+credit+' · '+p.ref+'</div><a target="_blank" rel="noopener noreferrer" href="'+p.url+'">Consultar original '+icon('link')+'</a>'+(p.rights?' <a target="_blank" rel="noopener noreferrer" href="'+p.rights[1]+'">'+p.rights[0]+' '+icon('link')+'</a>':'');
  movePrint(1);$('.lbCaption').scrollTop=0
}
function openPhoto(){
  finishPath();idle();pauseShow();updateLabels();lightbox.showModal();ambienceMix();showLight()
}
$('#enlarge').onclick=openPhoto;
$('#exitPhoto').onclick=()=>lightbox.close();
$('#prev').onclick=()=>showPhoto(photoIndex-1);$('#next').onclick=()=>showPhoto(photoIndex+1);
$('#grow').onclick=()=>movePrint(factor*1.45);
$('#shrink').onclick=()=>movePrint(factor/1.45);
$('#natural').onclick=()=>movePrint(1);
large.onload=()=>movePrint();new ResizeObserver(()=>{if(lightbox.open)movePrint()}).observe(printArea);
printArea.ondblclick=()=>movePrint(factor>1?1:2.5);
printArea.onwheel=e=>{e.preventDefault();movePrint(factor*Math.exp(clamp(-e.deltaY*.002,-.5,.5)))};
printArea.onpointerdown=e=>{
  printArea.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])
};
printArea.onpointermove=e=>{
  let p=touches.get(e.pointerId);if(!p)return;
  let q=[...touches.values()].find(x=>x!==p);
  if(q)movePrint(factor*Math.hypot(q[0]-e.clientX,q[1]-e.clientY)/Math.max(1,Math.hypot(q[0]-p[0],q[1]-p[1])));
  else movePrint(factor,e.clientX-p[0],e.clientY-p[1]);
  p[0]=e.clientX;p[1]=e.clientY
};
printArea.onpointerup=printArea.onpointercancel=printArea.onlostpointercapture=e=>touches.delete(e.pointerId);
lightbox.onkeydown=e=>{
  const action={'ArrowLeft':'prev','ArrowRight':'next','+':'grow','=':'grow','-':'shrink','0':'natural'}[e.key];
  if(action){e.preventDefault();$('#'+action).click()}
};

