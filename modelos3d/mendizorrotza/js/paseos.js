/* Each path is a single continuous shot at eye level. Keyframes carry
   time in seconds, two ground coordinates, azimuth and pitch in radians. */
const caminos={
  1922:['Trigal','Antes del primer partido','Sigue el lindero. Entre las espigas asoman los árboles del paseo de Cervantes.',0,[
    [0,-19.2,24,-.17,.133],[6,-19.6,15,-.18,.042],[12,-19.1,5.5,-.62,.023],[19,-18.72,-6.8,-1.34,-.017]]],
  1924:['Estreno','A unos pasos de la cal','Acércate a la tribuna que estrenaron los aficionados en abril de 1924. Bajo el alero se distinguen los tirantes de madera.',0,[
    [0,30,27,2.053,-.064],[8,18.9,30.5,2.21,-.104],[14,11,30,2.74,-.134],[20,1.9,27,3.187,-.149]]],
  1930:['Banda','La tribuna de madera','El Alavés se estrena en Primera. A la derecha de la tribuna hay una escalera por la que puedes subir hasta el pasillo de madera.',0,[
    [0,-29,30,-1.815,-.073],[6,-22,35.6,-2.066,-.205],[9,-19.5,37.5,-2.78,-.24],[11,-19.5,38.85,-3.141,-.243],[16,-19.5,43.88,-2.56,.013],[19,-19.5,43.88,-1.536,.062],[25,-12.1,43.88,-.89,.063]]],
  1955:['Radio','El campo de la radio','La voz de Radio Vitoria salía de aquella cabina redonda. Desde la General, todavía descubierta, se veían sus ventanales.',0,[
    [0,22,-25.5,1.06,-.197],[7,12.6,-29.3,.615,-.24],[15,1,-31,.05,-.322],[20,-6.5,-31,-.49,-.231]]],
  1974:['Tribuna','La nueva Preferente','La madera ha dado paso a una larga cubierta. Al levantar la vista desde la banda se distinguen los focos de las esquinas.',0,[
    [0,-38.5,20.2,-2.245,-.183],[7,-30.8,27.1,-2.014,-.232],[14,-22,31.1,-1.8,-.25],[21,-10.9,32,-1.49,-.135]]],
  1984:['Marcador','Las tablillas de Donato','Busca el marcador entre la General y Polideportivo. Para actualizar el resultado había que cambiar las cifras a mano.',0,[
    [0,-21,-24.3,1.292,-.125],[6,-30,-26.5,1.115,-.14],[13,-40.2,-29.9,.972,-.228],[20,-49.76,-32.6,.736,-.289]]],
  1993:['General','El cielo sobre la General','Mira el centro de la cubierta baja. Cambia a 1984 desde la grada para volver a ver la torre de Radio Vitoria.',0,[
    [0,18,-17,.651,-.089],[7,8,-20,.243,-.153],[13,-.87,-21,-.037,-.116],[20,-11,-24,-.7,-.118]]],
  1998:['Obras','Primera sin techo','Es septiembre. La nueva Principal sigue descubierta y en la esquina se trabaja entre hormigón y andamios.',0,[
    [0,-47,-14,.638,-.2],[7,-43,-23,.156,-.279],[13,-35,-28,-.698,-.203],[21,-23,-29,-1.063,-.176]]],
  2001:['Esquina','Un anillo alrededor del campo','A la izquierda, el fondo de Cervantes se une a la Principal. El Alavés está a punto de jugar la final de Dortmund.',0,[
    [0,29,-18.4,-.934,-.172],[7,39,-23,-.892,-.19],[14,46,-30,-.564,-.281],[20,48,-31.44,.625,-.097]]],
  2026:['Túnel','La salida al campo','Avanza entre los banquillos. Al otro lado del césped, las butacas de Preferente dibujan el nombre del club.',1,[
    [0,0,-38.7,PI,-.039],[3,0,-35.38,PI,-.008],[7,.16,-29.39,3.248,-.057],[13,1.23,-20.4,3.818,-.031],[20,3.49,-10.49,3.217,-.068]]]
};
function pathPoint(year){
  const [short,name,detail,photo,frames]=caminos[year];
  const [_,x,z,a,b]=frames[0];
  return {id:year===1922?'trigal':'tribuna',short,name,detail,photo,eye:[x,year===1922?1.66:year===2026?1.71:1.67,z,a,b]}
}
let stroll=null,pace=0;
const routePlay=$('#autowalk'),exitStroll=$('#stopwalk');
function finishPath(){
  if(!stroll)return;
  stroll=null;footfall=0;
  viewer.classList.remove('strolling','moving');
  pressed(routePlay,false);exitStroll.hidden=true;walkSound(false);
  requestDraw()
}
function runPath(){
  if(stroll){finishPath();return}
  goToStop(itinerary()[0]);
  stroll={year:live().year,time:0,stamp:null};
  pressed(routePlay,true);viewer.classList.add('strolling');exitStroll.hidden=false;
  exitStroll.style.setProperty('--avance','0%');
  exitStroll.focus({preventScroll:true});requestDraw()
}
function traceFrame(ms){
  const s=stroll;if(!s)return;
  const frames=caminos[s.year][4];
  s.time+=s.stamp?clamp((ms-s.stamp)/1000,0,.24):0;s.stamp=ms;
  const end=frames[frames.length-1][0],t=Math.min(end,s.time);
  let i=1;while(i<frames.length-1&&frames[i][0]<t)i++;
  const A=frames[Math.max(0,i-2)],B=frames[i-1],C=frames[i],D=frames[Math.min(frames.length-1,i+1)];
  const dt=C[0]-B[0],k=(t-B[0])/dt;
  const smooth=j=>{
    // Monotone cubic interpolation avoids overshooting the stairway.
    const delta=(C[j]-B[j])/dt,prev=A===B?0:(B[j]-A[j])/(B[0]-A[0]),next=D===C?0:(D[j]-C[j])/(D[0]-C[0]);
    const tangent=v=>delta*v>0?2*delta*v/(delta+v):0;
    return mix(B[j],C[j],k*k*(3-2*k))+dt*k*(1-k)*(tangent(prev)*(1-k)-tangent(next)*k)
  };
  const last=pos.slice();pos[0]=smooth(1);pos[2]=smooth(2);yaw=smooth(3);pitch=smooth(4);
  if(s.year===1930)pos[1]=1.67+clamp((pos[2]-38.78)*.19/.43,0,2.19);
  if(s.year===2026)pos[1]=1.68+.037*clamp((-pos[2]-35.34)*2,0,1);
  const dist=Math.hypot(pos[0]-last[0],pos[2]-last[2]);pace+=dist;
  const moving=dist>.0003;
  footfall=reduceMotion.matches||!moving?0:.014*sin(pace*8.15);
  walkSound(moving);
  exitStroll.style.setProperty('--avance',(t/end*100).toFixed(2)+'%');
  if(t>=end)finishPath()
}
routePlay.onclick=runPath;exitStroll.onclick=finishPath;
canvas.addEventListener('pointerdown',finishPath);
canvas.addEventListener('wheel',finishPath,{passive:true});
joy.addEventListener('pointerdown',finishPath);
window.addEventListener('blur',finishPath);
function loopPlayer(name){const el=new Audio();el.preload='none';el.src=archivoLocal('materia/'+name+'.mp3');el.loop=true;return el}
const breeze=loopPlayer('brisa'),grassStep=loopPlayer('pasos'),woodStep=loopPlayer('pasos-tabla');
function layer(el,volume){
  el.volume=clamp(volume,0,1);
  if(volume<=0||document.hidden){if(!el.paused)el.pause();return}
  if(el.paused)el.play().catch(()=>{})
}
function walkSound(moving){
  const allowed=ambience&&immersed&&!proofActive&&!lightbox.open&&!document.hidden;
  const wood=live().year<=1930&&live().year!==1922&&pos[2]>38.74&&mode===2;
  const sound=allowed&&moving&&mode>=2&&!document.hidden;
  const stride=keys.has('shift')?1.33:stroll?.97:1.073;
  for(let el of [grassStep,woodStep])if(el.playbackRate!==stride)el.playbackRate=stride;
  layer(woodStep,sound&&wood?.43:0);layer(grassStep,sound&&!wood?(district?.34:.53):0);
  if(allowed&&crowd&&live().year!==1922&&!district){
    const range=Math.min(39-Math.abs(pos[2]),58-Math.abs(pos[0]));
    soundscape.volume=clamp(.318+.0086*(39-range),.3,.706);
    if(live().year===2026&&pos[2]< -35.35&&Math.abs(pos[0])<2)soundscape.volume*=.54
  }
}
function ambienceMix(){
  const active=ambience&&immersed&&!proofActive&&!lightbox.open&&!document.hidden;
  const fans=crowd&&live().year!==1922;
  layer(breeze,active?(district||!fans?.74:.127):0);
  layer(soundscape,active&&fans?(district?(tourStop==='cervantes'?.049:.14):.46):0);
  walkSound(false)
}
lightbox.addEventListener('close',ambienceMix);

