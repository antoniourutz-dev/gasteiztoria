const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const icons={
 seat:'M7 3h8v9H7z M5 12h12a2 2 0 0 1 2 2v3H5z M7 17v4 M17 17v4',
 hand:'M12 2v20M2 12h20M12 2 9 5m3-3 3 3M12 22l-3-3m3 3 3-3M2 12l3-3m-3 3 3 3M22 12l-3-3m3 3-3 3',
 spark:'M12 3l1.9 5.6L19.5 10.5 13.9 12.4 12 18l-1.9-5.6L4.5 10.5l5.6-1.9z M19 16v5 M16.5 18.5h5',
 time:'M3 11a9 9 0 1 1 2.64 7.36M3 4v7h6m3-4v5l3 2',
 moon:'M20 14.1A8.8 8.8 0 0 1 9.9 4a8.6 8.6 0 1 0 10.1 10.1 M17 3v5m-2.5-2.5h5',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4.3 4.3l1.5 1.5m12.4 12.4 1.5 1.5M4.3 19.7l1.5-1.5m12.4-12.4 1.5-1.5',
 cloud:'M6 19a4.8 4.8 0 0 1-1-9.5 7 7 0 0 1 13.7 1.1A4.2 4.2 0 0 1 18 19Z',
 speaker:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8M18.8 5a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17 M16 5v17',
 people:'M9 10a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7 M2 20v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2 M16 4a3 3 0 0 1 0 6 M18 14a5 5 0 0 1 4 5v1',
 photos:'M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M15.7 8.6a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7', aim:'M4 9V4h5 M15 4h5v5M20 15v5h-5M9 20H4v-5M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 link:'M14 4h6v6M20 4L9 15M10 5H4v15h15v-6',
 compare:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5 M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5 M12 2v20',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M9.3 8.8a2.8 2.8 0 1 1 4.1 2.5c-1.2.6-1.4 1.1-1.4 2.4 M12 17h.01',
 full:'M3 9V4a1 1 0 0 1 1-1h5M15 3h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5 M15 21h5a1 1 0 0 0 1-1v-5',
 collapse:'M3 9h6V3 M15 3v6h6 M9 21v-6H3 M15 21v-6h6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 reset:'M4 10a8.4 8.4 0 1 1 .8 7 M4 4v6h6',
 pin:'M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5M12 12v10',
 stands:'M2 20v-5h6v-5h6V5h7v15z M3 20h18 M4 9l8-6',
 walk:'M16.5 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0 M5 13l1.5-4 5-1.8L15 12l4 1.5 M11.5 7.2 10 14l4.7 2.5L16 22 M10 14l-2 4-4 3',
 gate:'M3 21V8L12 3l9 5v13z M8 21V11h8v10 M12 12v9',
 book:'M12 6C9 4 6 3.5 2.5 4.5v14c3.5-1 6.5-.5 9.5 1.5 3-2 6-2.5 9.5-1.5v-14C18 3.5 15 4 12 6v14',
 play:'M7 4.3v15.4L20 12z',pause:'M6 4h4v16H6z M14 4h4v16h-4z',
 close:'M5 5l14 14M19 5 5 19',download:'M4 15v5h16v-5 M12 3v13 M7 11l5 5 5-5',
 source:'M10 14l4-4M7.5 12.5l-2 2a4 4 0 0 0 5.7 5.7l3-3 M16.5 11.5l2-2a4 4 0 0 0-5.7-5.7l-3 3'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="'+(['pause','play'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'}
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const stage=$('#world'),viewer=$('#viewer'),dialog=$('#article'),marks=$('#marks'),rail=$('#rail');let canvas=$('#scene');
let render;
function abrirMotor(){
  const flat=makeGL(canvas),real=flat&&makeHD(canvas.getContext('webgl2'));
  return real?{hd:true,ritmo:real.ritmo,free(m){real.free(m);flat.free(m)},render(c,p){real.render(c,p,basePhoto)}}:flat
}
try{render=abrirMotor()}catch(err){console.warn('Controlador WebGL incompatible',err)}
if(!render){
  const fresh=canvas.cloneNode(true);
  canvas.replaceWith(fresh);canvas=fresh;render=makeCPU(canvas)
}
let ix=stages.length-1,district=false,stopId="",crowd=false,left=1,roof=true,comparison=false,fraction=.5,mode=0,playTimer,guideTimer,frame=0,still=0,quality=false,ready=false;
let ciclo=false;
// Each step saves a little more while something moves; the still picture is always complete.
const ritmo=calidad3d.ritmo(4),PASOS=[1,.88,.76,.64,.54];
let pos=[0,0,0],yaw=.57,pitch=.625,zoom=1,focus=null,drag=new Map(),dx=0,dz=0,keys=new Set(),then=0;
const years=$('#years'),cache=new Map();
const live=()=>stages[ix],getYear=j=>stages[j].year;
function getModel(j){
  const key=getYear(j)+'/'+roof+'/'+crowd;
  if(cache.has(key)){
    let m=cache.get(key);cache.delete(key);cache.set(key,m);return m
  }
  while(cache.size>=(comparison?2:1)){
    const [key,m]=cache.entries().next().value;
    render.free(m);cache.delete(key)
  }
  let m=createModel(getYear(j),roof,crowd);cache.set(key,m);return m
}
function title(id,t){const o=$(id);o.title=t;o.setAttribute('aria-label',t)}
function pressed(el,b){el.setAttribute('aria-pressed',String(b))}
function guide(msg,duration=2700){
  clearTimeout(guideTimer);let el=$('#guidance');el.hidden=!msg;el.textContent=msg;
  if(msg)guideTimer=setTimeout(()=>el.hidden=true,duration)
}
function mapView(on){
  district=on;stopId='';reset(0)
}
function areaSpot(){return live().places.find(s=>s.id===stopId)}
function standingAt(site){
  let [x,z,a]=site.walk;
  pos=[x,1.81+groundRise(x,z,live().year),z];yaw=a;
  pitch=site.id==='villas'?-.167:site.id==='campo'?-.18:site.id==='pico'?.073:site.id==='aqua'?.043:site.id==='velo'?.044:-.036;
  if(site.id==='pico')zoom=2.28
}
function visitPoint(id,walk=false){
  pauseShow();district=true;stopId=id;
  let p=areaSpot();
  if(!p){stopId='';reset(0);return}
  if(walk){
    reset(3);standingAt(p)
  }else{
    reset(0);yaw=p.id==='velo'?PI+.43:p.id==='campo'?.52:PI+.41;pitch=p.id==='velo'?.5:.757
  }
  updateLabels();requestDraw()
}
$('#where').onchange=e=>visitPoint(e.target.value,mode===3);
$('#onFoot').onclick=()=>visitPoint(stopId||'cervantes',mode!==3);
$('#people').onclick=()=>{
  crowd=!crowd;pauseShow();updateLabels();requestDraw();guide(crowd?'Ambiente de partido · Escena ilustrativa':'Estadio sin partido',1850)
};
function activePoints(){return district?live().places.map(p=>[p.x,p.h,p.z,p.name,p.text,p.id]):live().pins}
function updateLabels(){
  let s=live();syncArchive();
  const spot=areaSpot(),scope=district&&!comparison;
  $('#date').textContent=s.year;
  $('#storyTitle').textContent=scope&&spot?spot.name:s.title;
  $('#subtitle').textContent=scope?(spot?spot.text:locality[s.year]):s.short;
  $('#stops').hidden=!scope||!!viewMatch;
  $('#onFoot').lastChild.textContent=mode===3?'Vista aérea':'A pie';
  $('#where').replaceChildren(new Option('Todo el entorno',''));
  s.places.forEach(p=>$('#where').append(new Option(p.name,p.id)));
  $('#where').value=stopId;
  viewer.classList.toggle('district',district);
  $('#people').disabled=ix===0&&(!comparison||left===0);
  pressed($('#people'),crowd&&(!$('#people').disabled));
  title('#people',crowd?'Quitar público y jugadores':'Mostrar público y jugadores');
  years.style.setProperty('--t',(ix/(stages.length-1)*100)+'%');
  $$('#years button').forEach((el,j)=>{pressed(el,j===ix);el.classList.toggle('visited',j<ix)});
  $('#leftYear').value=left;$('#rightYear').value=ix;$('#split').hidden=!comparison;pressed($('#compare'),comparison);
  $('#compare span').textContent=comparison?'Salir de comparar':'Comparar';
  title('#compare',comparison?'Salir de comparar':'Comparar épocas');
  $('#roof').disabled=ix===0&&(!comparison||left===0);
  pressed($('#roof'),!roof);title('#roof',roof?'Ocultar cubiertas':'Mostrar cubiertas');
  $$('.views button').forEach((el,j)=>{pressed(el,(district&&!mode?4:mode)===j);el.disabled=j===1&&(!ix||comparison&&!left)});
  $$('.views button')[2].lastChild.textContent=ix===0?'Trigal':'Césped';
  viewer.classList.toggle('inside',mode!==0);
  $('.walk').hidden=mode<2;
  canvas.setAttribute('aria-label',texto(mode?'{escena}. Arrastra para mirar a tu alrededor.':'{escena}. Arrastra para girar la maqueta.',{escena:s.year+' · '+s.title}));
  marks.replaceChildren();
  if(!comparison&&!mode&&!playTimer&&!focus&&!viewMatch){
    activePoints().forEach((p,j)=>{
      let el=document.createElement('button');el.className='point';el.innerHTML=icon('plus');el.setAttribute('aria-label',p[3]);if(district){
        if(p[5]===stopId)return;
        el.className='areaPin';el.innerHTML=icon('pin')+'<span>'+p[3]+'</span>';el.onclick=()=>visitPoint(p[5])
      }else el.onclick=()=>story(j);
      marks.append(el)
    })
  }
}
function reset(modeTo=mode){
  mode=modeTo;if(mode===1&&(!ix||comparison&&!left))mode=0;
  disengage();zoom=1;focus=null;if(typeof encuadre!=='undefined')encuadre=[0,0];dx=0;dz=0;keys.clear();guide('');
  if(!mode){yaw=district?PI+.24:.53;pitch=district?1.06:.645}
  if(mode===1){yaw=.028;pitch=.103}
  if(mode===2){pos=[18,1.79,11];yaw=.76;pitch=-.042}
  if(mode===3){pos=[102,1.8,1];yaw=PI*.5-.044;pitch=-.31}
  updateLabels();requestDraw()
}
function standPos(j){
  let y=getYear(j);
  return y<=1930?[0,4.38,44.1]:y===1955?[2.8,5.32,45.21]:[0,8.65,50.48]
}
function buildCamera(j,w,h,f){
  if(proofActive){
    const scale=Math.max(w/1200,h/674);
    return cameraAt([0,14.55,-56.25],PI-.008,.239,2*Math.atan(Math.tan(.396)*h/(674*scale)),w,h,0)
  }
  if(travelling){
    const shift=clamp((1.68-w/h)/1.24,0,1)*.52;
    return cameraAt(pos,yaw,pitch,clamp((timeFov+shift)/zoom,.46,1.85),w,h,0)
  }
  if(viewMatch)return matchedCam(w,h,f);
  let a=yaw,b=pitch;
  if(mode!==0){
    let eye=mode===1&&!immersed?standPos(j):pos;
    if(immersed){
      const shape=clamp((1.63-w/h)/1.17,0,1);
      const present=live().year===2026&&mode!==3;
      const base=present?({tribuna:.823,principal:.782,grada:.895,banco:.985,porteria:.911,asiento:.98,palco:1.12,honor:1.08}[tourStop]||(dentro()?1.13:.871)):mode===3?1.13:live().year<=1930?.855:1.04;
      const fov=base+shape*(present?.813:mode===3?.39:.57);
      if(present&&tourStop==='tribuna'){
        b+=shape*.011
      }
      if(tourStop==='tribuna'&&!present)a-=shape*.024;
      if(tourStop==='villas')a+=shape*.313;
      return cameraAt([eye[0],eye[1]+footfall,eye[2]],a,b,clamp(fov/zoom,.09,1.76),w,h,0)
    }
    return cameraAt(eye,a,b,clamp((w/h<1?1.52:mode===3?1.22:1.021)/zoom,.09,1.76),w,h,mode===1?-.038*h:0)
  }
  const short=stage.clientHeight<=445,phone=stage.clientWidth<=620;
  const top=(phone?71:short?27:50)*f,bot=(phone?(viewer.classList.contains('fileOn')&&stage.clientHeight<355?87:119):short?46:68)*f;
  const fit=Math.max(140*f,h-top-bot);
  if(district){
    let s=areaSpot(),t=s?[s.x,s.h*.42,s.z]:[0,2,-95];
    const d=s?Math.max(165,s.w*1.65):800;
    const field=s?s.w:730;
    const pixels=Math.min(w*.96/field,(fit-(short?5:21)*f)/(s?field*.68:531))*zoom;
    t=[t[0]+encuadre[0],t[1],t[2]+encuadre[1]];
    return cameraAt([t[0]+d*sin(a)*cos(b),t[1]+d*sin(b),t[2]+d*cos(a)*cos(b)],a,b,2*Math.atan(h*.5/(d*pixels)),w,h,(top-bot)*.5+(phone?8:16)*f)
  }
  const target=(focus?focus:[0,6,0]).map((v,i)=>v+(i===0?encuadre[0]:i===2?encuadre[1]:0)),d=focus?98:391,scale=Math.min(w*(phone?.956:.90)/268,fit/166)*d*zoom;
  let cam=cameraAt([target[0]+d*sin(a)*cos(b),target[1]+d*sin(b),target[2]+d*cos(a)*cos(b)],a,b,2*Math.atan(h*.5/scale),w,h,(top-bot)*.5-(!focus?scale/d*(phone?12:short?17:19):0));
  return cam
}
function draw(){
  if(!ready)return;
  let W=stage.clientWidth,H=stage.clientHeight;
  const {realismo}=calidad3d;
  // Moving scenes redraw all the time: touch devices keep a lighter picture meanwhile.
  if(LIGERO)quality=false;
  const moving=!quality||ciclo&&!render.soft;
  const [most,area]=render.soft?quality?[2.45,2650000]:[.72,332000]:realismo?moving?[1.5,ciclo?2100000:1470000]:[TACTIL?2:2.5,TACTIL?3650000:5200000]:moving?[1.25,1470000]:[1.6,TACTIL?2100000:2600000];
  const f=(render.hd&&moving?PASOS[ritmo.nivel]*(TACTIL&&ciclo?.75:1):1)*Math.min(most,Math.sqrt(area/(W*H)));
  const w=Math.round(W*f),h=Math.round(H*f),cut=comparison?Math.round(fraction*w):0;
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  const camera=buildCamera(ix,w,h,f);camera.near=!!mode;
  viewer.classList.toggle('focused',!!focus);
  const sala=dentro()&&render.hd,m=sala?interiorModel():getModel(ix),parts=[[m,cut,w]];
  if(sala){sceneTime=performance.now()*.001;clearTimeout(motionTimer);if(tourStop==='duchas'&&!document.hidden&&!reduceMotion.matches)motionTimer=setTimeout(()=>{if(!frame&&immersed)frame=requestAnimationFrame(animate)},70)}else animateScene(m);
  if(comparison)parts.unshift([getModel(left),0,cut]);
  if(comparison&&mode===1){
    const l=standPos(left),r=standPos(ix);camera.y=Math.max(l[1],r[1]);camera.z=Math.min(l[2],r[2])
  }
  render.render(camera,parts);if(!quality)ritmo.dibujada();revealScene();floodlightFlare(camera,W,H);$('#loading').hidden=true;document.documentElement.classList.remove('opening');if(TACTIL&&!('listo' in document.documentElement.dataset))setTimeout(()=>document.hidden||apertura.poner(1),6000);document.documentElement.dataset.listo='';
  if(mode===0){
    if(marks.children.length){
      const menu=$('#stops'),compact=matchMedia('(max-width:620px), (max-height:540px)').matches;
      const menuX=menu.offsetLeft+menu.offsetWidth,menuY=menu.offsetTop+menu.offsetHeight;
      let used=[],points=activePoints().filter(p=>!district||p[5]!==stopId);
      points.forEach((p,i)=>{
        let [x,y,d]=camera.project(p),o=marks.children[i];
        x/=f;y/=f;const drop=W<620?10:14;
        o.style.left=x+'px';o.style.top=y-drop+'px';
        o.hidden=d<0||y<50||y>H-56||x<15||x>W-45;
        if(district&&!o.hidden){
          let tw=compact?15:p[3].length*3.66+23;
          o.hidden=y<((x<menuX+tw)?menuY+33:70)||y>H-(compact?119:75)||x<tw||x>W-tw-8||(!compact&&y>H*.29&&y<H*.74&&x+tw>W-79)||used.some(([u,v,r])=>Math.abs(u-x)<tw+r+5&&Math.abs(v-y)<34);
          if(!o.hidden)used.push([x,y,tw])
        }
      })
    }
  }else{
    sky(camera,W,H)
  }
  /* cenital */if(!mode)stage.style.background=live().year===2026&&render.hd?(weather===2?'linear-gradient(#070b18,#1b2740)':'linear-gradient(#a9c6df,#dfe8ec 60%,#c9d3cf)'):''
}
function animate(t){
  frame=0;const ox=pos[0],oz=pos[2];let move=mode>=2&&(keys.size>Number(keys.has('shift'))||dx||dz);
  if(move){
    let dt=clamp((t-then)/1000,.003,.085);then=t;
    let x=dx+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),
        z=dz+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    let rate=dt*(dentro()||tourStop==='palco'||tourStop==='honor'?(keys.has('shift')?3.6:1.7):immersed?(keys.has('shift')?7:2.9):(keys.has('shift')?14:7.6))/Math.max(1,Math.hypot(x,z));
    if(immersed&&mode===2&&pos[2]>38.25&&!dentro())rate*=.55;
    if(immersed&&mode===3&&tourStop==='cervantes')rate*=.67;
    let X=pos[0]+(x*cos(yaw)+z*sin(yaw))*rate,Z=pos[2]+(z*cos(yaw)-x*sin(yaw))*rate;
    if(mode===2){
      // Slide along the outside of each player's personal space.
      if(immersed&&crowd&&!dentro()&&Math.abs(Z)<32){
        for(const a of getModel(ix).actors){
          if(a.ball||Math.abs(X-a.x)>.77||Math.abs(Z-a.z)>.77)continue;
          const vx=X-a.x,vz=Z-a.z,d=Math.hypot(vx,vz);
          if(d>.00001&&d<.76){X=a.x+.76*vx/d;Z=a.z+.76*vz/d}
        }
      }
      if(immersed&&[1924,1930].includes(live().year))walkWoodenStand(X,Z);
      else if(dentro())walkInside(X,Z);
      else if(immersed&&(tourStop==='palco'||tourStop==='honor'))walkPalco(X,Z);
      else if(immersed&&live().year===2026)walkToday(X,Z);
      else{pos[0]=clamp(X,-52,52);pos[2]=clamp(Z,-34.9,34.9)}
    }
    else {
      X=clamp(X,-276,276);Z=clamp(Z,-341,151);
      let k=getYear(comparison?Math.max(ix,left):ix),bx=k>=1984?84.8:k>=1955?81.8:68,bz=k>=1974?65:k>=1955?61:49;
      if(Math.abs(X)<bx&&Math.abs(Z)<bz){
        if(Math.abs(pos[0])>=bx)X=Math.sign(pos[0])*bx;else Z=Math.sign(pos[2])*bz
      }
      const blocked=(xx,zz)=>getModel(ix).solids.some(([a,b,w,h,c,s])=>Math.abs((xx-a)*c-(zz-b)*s)<w&&Math.abs((zz-b)*c+(xx-a)*s)<h);
      if(!blocked(X,pos[2]))pos[0]=X;
      if(!blocked(pos[0],Z))pos[2]=Z;
      pos[1]=1.81+groundRise(pos[0],pos[2],getYear(ix))
    }
  }
  if(stroll)traceFrame(t);else if(immersed)stepView(Math.hypot(ox-pos[0],oz-pos[2]),move);
  draw();
  if(move||stroll)requestDraw(true)
}
function requestDraw(active=false){
  if(!ready)return;clearTimeout(still);clearTimeout(motionTimer);
  quality=!active;
  // The finer picture waits until the hand lets go: drawing it between two gestures would make the next one stutter.
  if(active)still=setTimeout(function rest(){if(drag.size&&!calidad3d.realismo)still=setTimeout(rest,140);else requestDraw()},calidad3d.realismo?145:240);
  if(!frame)frame=requestAnimationFrame(animate)
}
function selectYear(j,manual=true){
  if(manual)pauseShow();
  if(focus||viewMatch)reset(0);
  const oldYear=getYear(ix);ix=(j+stages.length)%stages.length;focus=null;
  if(oldYear!==getYear(ix)&&(oldYear===2026||getYear(ix)===2026))crowd=getYear(ix)!==2026;
  if(stopId){
    let s=areaSpot();
    if(!s){stopId='';reset(0)}
    else if(mode===3)standingAt(s)
  }
  if(comparison&&left===ix)left=ix===1?stages.length-1:1;
  if(mode===1&&(!ix||comparison&&!left))reset(0);
  if(mode===3&&!stopId){
    if(Math.abs(pos[0])<85&&Math.abs(pos[2])<66||getModel(ix).solids.some(([a,b,w,h,c,s])=>Math.abs((pos[0]-a)*c-(pos[2]-b)*s)<w&&Math.abs((pos[2]-b)*c+(pos[0]-a)*s)<h))reset(3);
    pos[1]=1.81+groundRise(pos[0],pos[2],getYear(ix))
  }
  updateLabels();requestDraw()
}
function pauseShow(){
  clearInterval(playTimer);playTimer=null;$('#play').innerHTML=icon('play');title('#play','Reproducir la evolución')
}
$('#play').onclick=()=>{
  if(playTimer){pauseShow();updateLabels();return}
  comparison=false;stopId='';reset(0);ix=0;
  playTimer=setInterval(()=>{
    if(ix===stages.length-1){pauseShow();updateLabels();return}
    selectYear(ix+1,false)
  },6500);
  $('#play').innerHTML=icon('pause');title('#play','Pausar la evolución');selectYear(0,false)
};
stages.forEach((s,j)=>{
  let el=document.createElement('button');el.textContent=s.year;el.title=s.title;el.onclick=()=>selectYear(j);years.append(el);
  for(let id of ['#leftYear','#rightYear'])$(id).append(new Option(s.year,j))
});
$$('.views button').forEach((el,j)=>el.onclick=()=>{
  pauseShow();if(j===4||j===0){mapView(j===4);return}
  if(j===3&&!comparison){visitPoint('campo',true)}else{district=j===3;stopId='';reset(j)}if(j>=2)guide(matchMedia('(pointer:coarse)').matches?'Arrastra para mirar y usa el mando para caminar.':'Arrastra para mirar. Muévete con WASD o con el mando.',3400)
});
$('#leftYear').onchange=e=>{
  let j=+e.target.value;if(j===ix)ix=left;left=j;selectYear(ix)
};
$('#rightYear').onchange=e=>{let j=+e.target.value;if(j===left)left=ix;selectYear(j)};
function setSplit(t){
  fraction=clamp(t,.04,.96);rail.style.left=100*fraction+'%';rail.setAttribute('aria-valuenow',Math.round(fraction*100));requestDraw(true)
}
rail.onpointerdown=e=>{rail.setPointerCapture(e.pointerId);setSplit(e.clientX/stage.clientWidth)};
rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId))setSplit(e.clientX/stage.clientWidth)};
rail.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();setSplit(fraction+(e.key==='ArrowRight'?.05:-.05))}};
$('#compare').onclick=()=>{
  pauseShow();if(focus||viewMatch)reset(0);comparison=!comparison;focus=null;
  if(comparison){
    if(left===ix)left=ix===1?stages.length-1:1;
    setSplit(.5);if(mode===1||mode===3)reset(0)
  }
  updateLabels();requestDraw()
};
$('#roof').onclick=()=>{roof=!roof;updateLabels();guide(roof?'Cubiertas visibles':'Cubiertas ocultas',1250);requestDraw()};
$('#reset').onclick=()=>mapView(district);
$('#full').hidden=!document.documentElement.requestFullscreen||!document.fullscreenEnabled;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{guide('Pantalla completa no disponible en esta ventana.')}};
document.onfullscreenchange=()=>{$('#full').innerHTML=icon(document.fullscreenElement?'collapse':'full');title('#full',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')};
function magnify(k){zoom=clamp(zoom*k,mode?.72:.5,mode?9:16);requestDraw(true)}
$('#plus').onclick=()=>magnify(1.23);$('#minus').onclick=()=>magnify(.81);
canvas.addEventListener('wheel',e=>{e.preventDefault();const k=Math.exp(clamp(-e.deltaY*.0015,-.35,.35));if(e.shiftKey&&mode===0||Math.abs(e.deltaX)>Math.abs(e.deltaY)&&mode===0)desplazar(-(e.deltaX||e.deltaY)*.6,0);else acercarEn(k,e.clientX,e.clientY)},{passive:false});
canvas.onpointerdown=e=>{if(viewMatch==='top'||viewMatch==='wide')return;canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY,e.button||0]);if(!eligiendo)guide('')};
canvas.onpointermove=e=>{
  const p=drag.get(e.pointerId);if(!p)return;
  if(drag.size===2){
    let q=[...drag.values()].find(x=>x!==p);
    const dist=Math.max(1,Math.hypot(q[0]-p[0],q[1]-p[1]));
    acercarEn(Math.hypot(q[0]-e.clientX,q[1]-e.clientY)/dist,(q[0]+e.clientX)/2,(q[1]+e.clientY)/2);if(mode===0)desplazar((e.clientX-p[0])/2,(e.clientY-p[1])/2)
  }else if(mode===0&&(mano||p[2]===2||p[2]===1||e.shiftKey)){
    desplazar(e.clientX-p[0],e.clientY-p[1])
  }else{
    let speed=mode?.0042/zoom:.0062;
    yaw+=(e.clientX-p[0])*speed*(mode?1:-1);
    pitch=mode?clamp(pitch-(e.clientY-p[1])*speed,-1.34,1.35):clamp(pitch+(e.clientY-p[1])*speed,viewMatch?-.4:.065,1.54)
  }
  p[0]=e.clientX;p[1]=e.clientY;requestDraw(true)
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{drag.delete(e.pointerId);requestDraw()};
const joy=$('#joy');
function joystick(e){
  let b=joy.getBoundingClientRect(),r=b.width*.3;
  dx=(e.clientX-b.x-b.width*.5)/r;dz=(e.clientY-b.y-b.height*.5)/r;let l=Math.max(1,Math.hypot(dx,dz));dx/=l;dz/=l;
  joy.firstChild.style.transform='translate('+dx*r+'px,'+dz*r+'px)';requestDraw(true)
}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joystick(e);guide('')};
joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))joystick(e)};
function idle(){dx=dz=0;keys.clear();joy.firstChild.style.transform='none';requestDraw()}
joy.onlostpointercapture=joy.onpointerup=joy.onpointercancel=idle;
window.addEventListener('blur',idle);
window.onkeydown=e=>{
  if(e.target.closest?.('.sound-player,.glorioso'))return;
  const flecha={arrowleft:[1,0],arrowright:[-1,0],arrowup:[0,1],arrowdown:[0,-1]}[e.key.toLowerCase()];
  if(flecha&&!stroll&&!document.querySelector('dialog[open]')&&!e.target.closest?.('input,select,textarea,[role=slider],#years,#vantage,#timeDates')){
    if(mode===0&&!viewMatch){e.preventDefault();desplazar(flecha[0]*60,flecha[1]*60);return}
  }
  if(stroll&&['w','a','s','d','escape','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){finishPath();if(e.key==='Escape')return}
  if(proofActive){if(e.key==='Escape')stopProof();return}
  if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
  let k=e.key.toLowerCase();
  if(travelling){
    if(k==='escape'){e.preventDefault();exitTime();return}
    if(k==='arrowleft'||k==='arrowright'){
      e.preventDefault();travelTo(ix+(k==='arrowright'?1:-1));
      $('#timeDates button[aria-pressed=true]').focus({preventScroll:true});return
    }
    if(['w','a','s','d','arrowdown','arrowup'].includes(k))exitTime()
  }
  if(immersed&&k==='escape'){
    if(viewer.classList.contains('clearView'))viewer.classList.remove('clearView');else leaveTour();
    return
  }
  if(immersed&&mode===1&&k.startsWith('arrow')){
    e.preventDefault();yaw+=k==='arrowright'?-.104:k==='arrowleft'?.104:0;
    pitch=clamp(pitch+(k==='arrowdown'?.08:k==='arrowup'?-.08:0),-1.34,1.35);requestDraw(true);return
  }
  if(k==='escape'){if(comparison)$('#compare').click();else mapView(district)}
  if(k==='+'||k==='=')magnify(1.16);if(k==='-')magnify(.86);
  if(mode>=2&&['w','a','s','d','arrowright','arrowleft','arrowup','arrowdown','shift'].includes(k)){
    e.preventDefault();keys.add(k);requestDraw(true);return;
  }
  if(['arrowright','arrowleft'].includes(k)){e.preventDefault();selectYear(ix+(k==='arrowright'?1:-1))}
};
window.onkeyup=e=>keys.delete(e.key.toLowerCase());
function sheet(html){
  idle();pauseShow();updateLabels();$('#copy').innerHTML=html;dialog.showModal();dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
function story(which=-1){
  const s=live(),p=s.pins[which];
  sheet('<div class="kicker">'+s.year+' · Mendizorrotza</div><h2>'+(p?p[3]:s.title)+'</h2>'+
    (p?'<p>'+p[4]+'</p><button id="look" class="primary">'+icon('cube')+'Acercar la maqueta</button><h3>'+s.title+'</h3>':'')+
    '<p>'+s.first+'</p><p>'+s.second+'</p>'+
    (!p?'<h3>Detalles en la maqueta</h3>'+s.pins.map((q,i)=>'<button data-spot="'+i+'" class="spot">'+icon('pin')+q[3]+'</button>').join(''):'')+
    '<h3>Recorrer el entorno</h3>'+s.places.map(q=>'<button data-trip="'+q.id+'" class="spot">'+icon('map')+q.name+'</button>').join('')+
    (district&&areaSpot()?'<p>'+areaSpot().text+'</p>':'')+
    '<h3>Sobre la reconstrucción</h3><p class="note">'+s.note+'</p><p class="note">La parcela se ha interpretado a escala a partir de vuelos de geoEuskadi. En los primeros años se han usado referencias posteriores. El arbolado, los materiales, las alturas, las fachadas y los usos entre vuelos son aproximados. Los paseos, los pases del balón y el paisaje sonoro son recreaciones. La opción de noche se ofrece a partir de la escena de 1974. El público y los jugadores ilustran una jornada de fútbol.</p><h3>Fuentes y fotografías</h3>'+
    archiveList().map((item,i)=>'<button class="spot smallShot" data-record="'+i+'"><img src="'+archivoLocal(item.src,true)+'" alt="">'+item.date+' · '+item.name+'</button>').join('')+
    s.sources.map(k=>'<a href="'+refs[k][1]+'" target="_blank" rel="noopener noreferrer">'+icon('source')+refs[k][0]+'</a>').join('')+
    '<button id="export" class="extract">'+icon('download')+texto('Descargar modelo de {year} · GLB',{year:s.year})+'</button>'+$('#enlaces').innerHTML);
  $$('[data-spot]').forEach(b=>b.onclick=()=>{dialog.close();story(+b.dataset.spot)});
  $$('[data-trip]').forEach(el=>el.onclick=()=>{dialog.close();comparison=false;visitPoint(el.dataset.trip)});
  $$('[data-record]').forEach(el=>el.onclick=()=>{
    dialog.close();comparison=false;showPhotos=true;reset(0);showPhoto(+el.dataset.record);openPhoto()
  });
  if(p)$('#look').onclick=()=>{
    dialog.close();comparison=false;mapView(false);
    focus=p.slice(0,3);pitch=.41;
    yaw=p[2]<-22?.22:p[0]>59?1.18:p[0]<-50?-.6:p[2]>24?2.92:.49;
    if(p[5]==='marcador')yaw=.58;
    zoom=p[5]?3.7:2.22;updateLabels();requestDraw();guide('Pulsa Estadio para volver a la vista general.')
  };
  $('#export').onclick=async e=>{
    let b=e.currentTarget;b.disabled=true;b.textContent='Preparando el modelo…';
    try{await exportGLB(getModel(ix));b.textContent='Descargar de nuevo · GLB'}
    catch(err){console.error(err);b.textContent='Reintentar descarga'}
    b.disabled=false
  }
}
$('#read').onclick=()=>story();
$('#help').onclick=()=>sheet('<div class="kicker">Guía de la visita</div><h2>Mendizorrotza en el tiempo</h2><h3>Elige una fecha</h3><p>Pulsa un año para cambiar de época. El botón de reproducción inicia el recorrido completo en 1922. Abre «Ver historia» para consultar los relatos, las fuentes y el modelo 3D descargable de cada año.</p><h3>Mover y ampliar la imagen</h3><p>Arrastra para girar. Para desplazar la maqueta, usa el botón de la cruz de flechas, el botón derecho del ratón, Mayús mientras arrastras, las flechas del teclado o dos dedos en el móvil. La rueda amplía hacia donde apunta el cursor. El modelo se abre en modo rápido. El botón de la estrella, «Más realismo», añade detalle, aunque el movimiento puede ir más lento.</p><h3>Tu asiento y los interiores</h3><p>Pulsa Asiento para elegir sector, fila y butaca, o elígela en la propia maqueta. En 2026, el selector Interiores abre los vestuarios, la zona mixta, la sala de prensa, la Sala VIP, los palcos y Presidencia.</p><h3>Del campo al barrio</h3><p>En Entorno, toca un nombre o elige un lugar en el desplegable. Pulsa A pie para situarte a la altura de una persona. Puedes cambiar de año sin abandonar el lugar. Cuando deja de existir la instalación, se recupera la vista general.</p><p>El icono de dos personas activa o desactiva el ambiente de partido. La afición y las alineaciones son ilustrativas. La descarga incluye el barrio y lo que hayas decidido mostrar.</p><h3>Consulta el archivo</h3><p>El año grande corresponde a la maqueta. Cada imagen conserva la fecha o el intervalo que ofrece su fuente. Pulsa una miniatura para cambiar de foto y la imagen grande para ampliar, ver los créditos y consultar el original.</p><p>«Encuadrar 3D» acerca la cámara al mismo motivo. Con una ortofoto, «Superponer» permite fundir la vista en planta con la foto aérea. La alineación se estima a partir del campo y su orientación. Las diferencias de escala y posición no son una medida de los cambios reales.</p><h3>Explora la maqueta</h3><p>Arrastra para girar o inclinar. Acerca la imagen con la rueda, con dos dedos o con los botones + y −. Los puntos azules explican los detalles. El botón de capas oculta o muestra las cubiertas.</p><h3>Entra en el campo</h3><p>Elige Grada, Césped o Exterior. Arrastra para mirar a tu alrededor. En el campo y el paseo, utiliza el mando circular, las flechas o las teclas W, A, S y D para caminar. Pulsa Estadio para volver.</p><h3>Compara dos momentos</h3><p>Selecciona un año para cada lado y arrastra el separador. Ambos modelos comparten el encuadre. La línea de tiempo controla el lado derecho.</p><h3>Viajar en el tiempo</h3><p>El reloj abre tres vistas. Elige Tribuna, General o Cervantes y pulsa los años para comparar sin cambiar el encuadre. Arrastra para mirar, usa las flechas izquierda y derecha para cambiar de año y pulsa «Caminar desde aquí» para seguir a pie. El encuadre se refiere al terreno de juego de cada etapa. Su centro y su altura han cambiado con las obras.</p><h3>La visita inmersiva</h3><p>Elige una parada en la franja inferior. Pulsa el año para viajar en el tiempo desde allí. En la primera parada de cada época puedes iniciar un paseo automático. Toca la imagen o pulsa Esc para pararlo y seguir desde ese punto. Para caminar por la banda o por el barrio, usa el mando, las flechas o WASD. Mantén Mayús para ir más rápido. En el banco de la grada puedes girar la vista y acercarte. En 1924 y 1930 también puedes caminar por el pasillo y bajar por las escaleras laterales hasta la banda. Haz doble clic sobre el paisaje para ocultar o recuperar los controles. Pulsa Esc o Todas las épocas para volver a la maqueta.</p><p class="note">El altavoz activa el ambiente y los pasos. El botón del sol alterna entre tarde y cielo cubierto. A partir de la escena de 1974 también puedes encender los focos de noche. En 2026, pulsa Principal y luego «Comparar con la foto» para deslizar la imagen original sobre el campo. La perspectiva es aproximada.</p><p class="note">Parte de las texturas y los dos cielos son muestras fotográficas contemporáneas de <a href="https://polyhaven.com/" target="_blank" rel="noopener noreferrer">Poly Haven · CC0</a>. La luz, los colores, los pases y el ambiente sonoro son recreaciones. Las fotografías históricas indican la procedencia y, cuando se conoce, la fecha.</p>'+materialSources()+'<h3>Cómo se hizo</h3><p class="note">Recreación independiente del estadio de Vitoria-Gasteiz. Se han usado descripciones, fotografías y medidas publicadas para interpretar sus volúmenes. Sin levantamiento topográfico de las distintas épocas, el entorno y muchos detalles se han simplificado. El archivo GLB conserva las cubiertas tal como las tengas en pantalla.</p><button class="primary" id="start">'+icon('play')+'Recorrer las diez épocas</button>');
$('#copy').addEventListener('click',e=>{if(e.target.closest('#start')){dialog.close();$('#play').click()}});
new ResizeObserver(()=>requestDraw()).observe(stage);
/* Phones and tablets take the graphics memory back when the page goes to the
   background. Everything is rebuilt on return; if the browser does not give it
   back, the page reloads at the same place, once a minute at most. */
let rescate=0;
function recargar(){
  if(document.hidden||!render.hd||!canvas.getContext('webgl2').isContextLost())return;
  let antes=0;try{antes=+sessionStorage.getItem('mendi-rescate')||0;if(Date.now()-antes>60000)sessionStorage.setItem('mendi-rescate',Date.now())}catch{return}
  if(Date.now()-antes>60000)location.reload();else guide('La imagen 3D se ha detenido. Vuelve a cargar la página.',60000)
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();if(!render.hd)return;ready=false;cancelAnimationFrame(frame);frame=0;clearTimeout(motionTimer);clearTimeout(still);
  guide('Recuperando la imagen…',60000);clearTimeout(rescate);rescate=setTimeout(recargar,3500)
});
canvas.addEventListener('webglcontextrestored',()=>{
  clearTimeout(rescate);
  for(const [k,m] of [...cache]){if(m.base)cache.delete(k);else{delete m.gpu;delete m.hd}}
  if(modeloInterior){delete modeloInterior.gpu;delete modeloInterior.hd}
  Promise.resolve(films.vacias&&loadFinishes()).then(()=>{render=abrirMotor();guide('');ready=true;requestDraw()}).catch(err=>{console.warn('Sin recuperación',err);location.reload()})
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&render.hd&&canvas.getContext('webgl2').isContextLost()){clearTimeout(rescate);rescate=setTimeout(recargar,1500)}});
document.addEventListener('DOMContentLoaded',()=>Promise.allSettled([cargarFotosSala(),document.fonts.load('800 60px Barlow'),document.fonts.ready,loadFinishes()]).then(()=>{ready=true;openChapter()}));
function openChapter(){
  if(immersed)endVisit();
  const fragment=location.hash.slice(1).split('/')[0];
  const target=stages.findIndex(s=>String(s.year)===fragment);
  if(location.hash.split('/')[1]==='tiempo'){
    ix=target>=0?target:stages.length-1;
    const id=location.hash.split('/')[2];
    startVisit(id==='cervantes'?'cervantes':undefined);placeTime(id);return
  }
  if(location.hash.split('/')[1]==='asiento'){
    const [,,a,b,c]=location.hash.split('/');ix=target>=0?target:stages.length-1;startVisit();verAsiento(live().year,decodeURIComponent(a||''),b,c);return
  }
  if(!fragment||location.hash.split('/')[1]==='visita'){
    ix=target>=0?target:stages.length-1;startVisit(location.hash.split('/')[2]);return
  }
  pauseShow();comparison=false;ix=target>=0?target:stages.length-1;crowd=getYear(ix)!==2026;district=false;stopId='';reset(0);
  if(target>=0){
    showPhotos=true;syncArchive();
    const [_,n,which]=location.hash.split('/');
    if(n==='entorno'){visitPoint(which||'');return}
    if(n==='grada'){reset(1);return}
    if(n==='paseo'){visitPoint(which||'cervantes',true);return}
    if(n&&archiveList()[Number(n)-1])showPhoto(Number(n)-1);
    if(which==='vista'&&currentPhoto().view)alignPhoto()
  }
  if(fragment==='recorrido')$('#play').click()
}
window.addEventListener('hashchange',()=>{if(ready)openChapter()});

