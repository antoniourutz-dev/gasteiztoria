// Installed after the atlas, sharing its geographic projection and active selection.
const districtStories=new Map();
let activeWalk=null;
const districtReady=fetch('neighborhoods.json').then(r=>r.json()).then(data=>{
 for(const item of data)districtStories.set(item.key,item);
}).catch(()=>{});
let dock,pins,slider,showPhotos,tick,photosBtn,gps;
function startDiscovery(){
dock=$('discover');pins=$('photoCards');slider=$('timeRange');
showPhotos=params.get('pins')!=='0';
const quick=(id,es,eu,fn)=>{
 const b=action(t(es,eu),fn,'quick');
 b.id=id;dock.append(b);return b;
};
photosBtn=quick('showPhotos','Fotos','Argazkiak',()=>{
 showPhotos=!showPhotos;
 if(!showPhotos&&theme==='photos'||showPhotos&&theme==='off')theme='heritage';
 toolbar();paintAll();address();refreshPhotos();
});
quick('showDistricts','Barrios','Auzoak',()=>change('district'));
quick('showWalks','Paseos','Ibilaldiak',walkIndex);
gps=quick('nearMe','Cerca de mí','Nire inguruan',nearMe);
gps.title=t('Usar mi ubicación una vez','Erabili nire kokapena behin');
slider.max=dates.length-1;
slider.setAttribute('aria-label',t('Viaja en el tiempo','Bidaiatu denboran'));
syncTime();
slider.oninput=()=>{
 $('timeValue').textContent=dates[slider.value];
 slider.setAttribute('aria-valuetext',dates[slider.value]);
 clearTimeout(tick);
 tick=setTimeout(()=>{right.selectedIndex=Number(slider.value);right.onchange()},120);
};
map.on('movestart',()=>pins.replaceChildren());
map.on('moveend',refreshPhotos);
map.on('resize',refreshPhotos);
}
function nearMe(){
 if(!navigator.geolocation)return gpsError();
 gps.disabled=true;
 gps.textContent=t('Buscando…','Bilatzen…');
 navigator.geolocation.getCurrentPosition(({coords})=>{
  gpsReset();
  const xy=photoXY(coords.longitude,coords.latitude);
  if(xy.some(v=>v<0||v>1))return gpsError(true);
  locate(xy,t('Mi entorno','Nire ingurua'),t('Precisión aproximada','Gutxi gorabeherako zehaztasuna')+' · '+Math.round(coords.accuracy)+' m');
 },()=>gpsError(),{timeout:10000,maximumAge:30000});
}
function gpsReset(){gps.disabled=false;gps.textContent=t('Cerca de mí','Nire inguruan')}
function gpsError(out=false){
 gpsReset();begin(t('Cerca de mí','Nire inguruan'));
 info.append(tag('p',out?t('Estás fuera de la zona del atlas. Busca una calle de Vitoria.','Atlasaren eremutik kanpo zaude. Bilatu Gasteizko kale bat.'):t('No hemos podido localizarte. Puedes buscar una calle o pulsar sobre el mapa.','Ezin izan zaitugu kokatu. Bilatu kale bat edo sakatu mapan.')));
}
function distance(a,b){
 const [x,y]=ll(a),[v,w]=ll(b);
 return Math.round(Math.hypot((x-v)*81600,(y-w)*111100));
}
function nearest(xy,list,limit,max){
 return list.map(e=>({e,d:distance(xy,e.anchor)})).filter(a=>a.d<=max).sort((a,b)=>a.d-b.d).slice(0,limit);
}
function nearby(xy){
 const [lng,lat]=ll(xy);
 streetLink(lng,lat);
 compareButton(xy,'1932',16);
 const district=districts.find(d=>inside(xy,d.ring));
 if(district)rows([district]);
 for(const [label,pool] of [[types.photos,pictures],[types.heritage,entries.filter(e=>e.phase&&e.category!=='barrios')]]){
  const found=nearest(xy,pool,3,1500);
  if(!found.length)continue;
  info.append(tag('h3',label+' · '+t('en línea recta','lerro zuzenean')));
  for(const {e,d} of found)info.append(action(nameOf(e)+' · '+d+' m',()=>openStory(e)));
 }
}
function streetLink(lng,lat){
 const a=tag('a',t('Ver la calle en Google Street View ↗','Ikusi kalea Google Street View-n ↗'),'streetLink');
 a.href=streetURL({lng,lat});a.target='_blank';a.rel='noopener noreferrer';
 info.append(a);
}
function compareButton(xy,year,zoom){
 info.append(action(t('Antes y ahora','Lehen eta orain')+' · '+year+' / 2025',()=>{
  minimize();left.value=year;right.value='2025';mode(true);left.onchange();right.onchange();split(50);
  map.easeTo({center:ll(xy),zoom,pitch:0,bearing:0});
 },'on compareHere'));
}
function walkIndex(){
 activeWalk=null;
 begin(t('Paseos','Ibilaldiak'));
 info.append(tag('h2',t('Elige un paseo','Aukeratu ibilaldia')),tag('p',t('Sigue las paradas en orden. Los números indican lugares, no un recorrido peatonal calculado.','Jarraitu geltokiak ordenan. Zenbakiek lekuak adierazten dituzte, ez kalkulatutako oinezko bidea.')));
 for(const walk of walks)info.append(action(txt(walk.name)+' · '+walk.stops.length+' '+t('paradas','geldialdi'),()=>walkStop(walk,0)));
 refreshPhotos();address();
}
function walkStop(walk,index){
 const stop=walk.stops[index];
 if(!stop)return walkIndex();
 openStory(findEntry(stop[0]),true,walk);
}
function walkNav(e){
 const walk=activeWalk;
 const i=walk.stops.findIndex(s=>s[0]===e.id);
 const box=tag('div','','walk');
 const back=action('‹ '+t('Atrás','Atzera'),()=>walkStop(walk,i-1),'');
 const next=action(i===walk.stops.length-1?t('Terminar','Amaitu'):t('Siguiente ›','Hurrengoa ›'),()=>walkStop(walk,i+1),'on');
 box.append(tag('b',txt(walk.name)+' · '+(i+1)+'/'+walk.stops.length),tag('p',t(...walk.stops[i].slice(1))),back,next);
 info.append(box);
}
function syncTime(){
 slider.value=right.selectedIndex;
 slider.setAttribute('aria-valuetext',right.value);
 $('timeValue').textContent=right.value;
}
function refreshPhotos(){
 photosBtn.setAttribute('aria-pressed',String(showPhotos));
 pins.replaceChildren();
 if((selected&&!activeWalk&&!info.hidden)||!ready||picking||compare||theme==='off'||map.isMoving())return;
 const w=frame.clientWidth,h=frame.clientHeight;
 const used=[];
 const candidates=activeWalk?activeWalk.stops.map(s=>findEntry(s[0])):showPhotos?pictures:[];
 candidates.forEach((e,i)=>{
  const p=map.project(ll(e.anchor));
  if(p.x<30||p.x>w-30||p.y<45||p.y>h-15)return;
  if(!activeWalk&&(used.length>= (w<700?8:16)||used.some(q=>Math.abs(p.x-q.x)<70&&Math.abs(p.y-q.y)<66)))return;
  used.push(p);
  const b=action('',()=>activeWalk?walkStop(activeWalk,i):openStory(e),activeWalk?'walkPin':'photoPin');
  b.title=nameOf(e);b.setAttribute('aria-label',nameOf(e));
  b.style.left=p.x+'px';b.style.top=p.y+'px';
  if(activeWalk)b.textContent=i+1;
  else{
   const img=tag('img','');img.src='city/photos/'+e.raw.id+'.webp';img.alt='';
   const [start,end]=e.raw.years||["≥1956","≥1956"];
   b.append(img,tag('span',start===end?start:start+'–'+String(end).slice(-2)));
  }
  pins.append(b);
 });
}
function districtReading(e){
 const d=districtStories.get(e.name.es);
 if(!d)return;
 info.append(tag('h3',txt(d.title)),tag('p',txt(d.story)));
 compareButton(e.anchor,d.year,14.8);
 for(const key of d.entries){
  if(key.startsWith('https://'))link(t('Documento del barrio','Auzoko dokumentua'),key);
  else if(findEntry(key))rows([findEntry(key)]);
 }
}
function eraView(e,year){
 const fig=tag('figure','','era');
 const [x,y]=e.anchor.map(a=>a*5);
 const scale=500;
 fig.setAttribute('aria-label',t('Vista aérea del entorno','Inguruaren aireko irudia')+' · '+year);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  const left=50+scale*(i-x),top=50+scale*(j-y);
  if(left>=100||top>=100||left+scale<=0||top+scale<=0)continue;
  const img=tag('img','');
  img.src='city/detail/'+year+'/'+i+'-'+j+'.webp';
  img.alt='';img.loading='lazy';
  Object.assign(img.style,{left:left+'%',top:top+'%',width:scale+'%',height:scale+'%'});
  fig.append(img);
 }
 fig.append(tag('span',year+' · geoEuskadi'));
 return fig;
}
function photoReader(p){
 const dlg=$('viewer');dlg.replaceChildren();
 const close=action('×',()=>dlg.close(),'closeView');
 close.setAttribute('aria-label',t('Cerrar','Itxi'));
 const pair=tag('div','','pair'),image=tag('img','');
 image.src='city/photos/'+p.raw.id+'.webp';image.alt=txt(p.raw.caption);
 const old=tag('figure','');old.append(image,tag('figcaption',txt(p.raw.date)+' · '+p.raw.author+' · Photo Araba · '+p.raw.ref));
 const now=eraView(p,'2025');
 pair.append(old,now);
 const a=tag('a',t('Abrir la vista de calle más cercana ↗','Ireki hurbileneko kale ikuspegia ↗'),'on');
 const [lng,lat]=ll(p.anchor);a.href=streetURL({lng,lat});a.target='_blank';a.rel='noopener noreferrer';
 dlg.append(close,tag('h2',nameOf(p)),pair,tag('p',txt(p.raw.caption)),tag('p',t('El círculo señala el entorno en la vista aérea de 2025. La fecha y el ángulo de Street View pueden variar.','Zirkuluak ingurua erakusten du 2025eko aireko irudian. Street View-ren data eta angelua bestelakoak izan daitezke.')),a);
 dlg.showModal();
}

function modelView(e){
 const year=String(roofs[e.id][2]);
 const box=tag('div','','model');
 const past=action(t('Volumen','Bolumena')+' · '+year,()=>display(year),'');
 const today=action(t('Hoy','Gaur')+' · 2025',()=>display('2025'),'');
 const exit=action(t('Volver a la ficha','Itzuli fitxara'),()=>openStory(e,true,activeWalk),'');
 box.append(tag('b',nameOf(e)),tag('p',t('Cubierta aproximada sobre la foto aérea. Altura ilustrativa de 10 m.','Gutxi gorabeherako estalkia aireko argazkian. 10 m-ko altuera irudikatu dugu.')+(e.id.startsWith('fabrica')?t(' Solo parte de las naves.',' Nabeen zati bat soilik.'):'')),past,today,exit);
 info.querySelector('.model')?.remove();
 info.querySelector('header').after(box);
 info.classList.remove('expanded');info.scrollTop=0;
 info.classList.add('modelOpen');
 mode(false);
 function display(date){
  right.value=date;right.onchange();
  past.setAttribute('aria-pressed',String(date===year));
  today.setAttribute('aria-pressed',String(date==='2025'));
 }
 display(year);
 map.easeTo({center:ll(e.anchor),zoom:17,pitch:52,bearing:-18,offset:innerWidth<=760?[0,-innerHeight*.11]:[-150,0]});
}
