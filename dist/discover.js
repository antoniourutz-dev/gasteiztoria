// Installed after the atlas, sharing its geographic projection and active selection.
const districtStories=new Map();
let activeWalk=null;
const districtReady=fetch('neighborhoods.json').then(r=>r.json()).then(data=>{
 for(const item of data)districtStories.set(item.key,item);
}).catch(()=>{});
let dock,pins,slider,showPhotos,tick,photosBtn,gps;
function startDiscovery(){
dock=$('discover');pins=$('photoCards');slider=$('timeRange');
showPhotos=params.has('pins')?params.get('pins')!=='0':params.get('layer')==='photos';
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
 gps.title=t('Comprueba el permiso de ubicación','Egiaztatu kokapen-baimena');
 navigator.geolocation.getCurrentPosition(({coords})=>{
  gpsReset();
  const xy=photoXY(coords.longitude,coords.latitude);
  if(xy.some(v=>v<0||v>1))return gpsError(true);
  locate(xy,t('Mi entorno','Nire ingurua'),t('Precisión aproximada','Gutxi gorabeherako zehaztasuna')+' · '+Math.round(coords.accuracy)+' m');
 },()=>gpsError(),{timeout:10000,maximumAge:30000});
}
function gpsReset(){gps.disabled=false;gps.title='';gps.textContent=t('Cerca de mí','Nire inguruan')}
function gpsError(out=false){
 gpsReset();begin(t('Cerca de mí','Nire inguruan'));
 if(!out)info.append(action(t('Reintentar ubicación','Saiatu berriro kokatzen'),nearMe));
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
 for(const walk of walks){
  const button=action('',()=>walkStop(walk,0),'row walkStart');
  const img=tag('img','');
  img.alt='';img.loading='lazy';Pictures.set(img,'city/photos/'+walk.cover+'.webp','160px');
  const words=tag('span','');
  words.append(tag('small',walk.stops.length+' '+t('paradas','geldialdi')),tag('b',txt(walk.name)));
  button.append(img,words);info.append(button);
 }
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
 stage.classList.add('walking');
 const box=tag('div','','walk');
 const progress=tag('div','','walkProgress');
 progress.setAttribute('role','group');
 progress.setAttribute('aria-label',txt(walk.name));
 walk.stops.forEach(([id],j)=>{
  const visit=action(String(j+1),()=>walkStop(walk,j),'');
  const target=findEntry(id);
  visit.title=(j+1)+' · '+nameOf(target);
  visit.setAttribute('aria-label',visit.title);
  if(i===j)visit.setAttribute('aria-current','step');
  progress.append(visit);
 });
 const back=action(i===0?t('Paseos','Ibilaldiak'):'‹ '+t('Atrás','Atzera'),()=>walkStop(walk,i-1),'');
 const next=action(i===walk.stops.length-1?t('Terminar','Amaitu'):t('Siguiente ›','Hurrengoa ›'),()=>walkStop(walk,i+1),'on');
 const actions=tag('div','','walkActions');actions.append(back,next);
 box.append(tag('b',txt(walk.name)+' · '+(i+1)+'/'+walk.stops.length),progress,tag('p',t(...walk.stops[i].slice(1))),actions);
 info.setAttribute('aria-label',nameOf(e));
 requestAnimationFrame(()=>{if(info.contains(box))info.focus({preventScroll:true})});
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
  if(!activeWalk&&(p.x<38||p.x>w-38||p.y<(w<760?163:134)||p.y>h-(w<760?164:130)))return;
  if(!activeWalk&&(used.length>= (w<700?4:9)||used.some(q=>Math.abs(p.x-q.x)<70&&Math.abs(p.y-q.y)<66)))return;
  used.push(p);
  const b=action('',()=>activeWalk?walkStop(activeWalk,i):openStory(e),activeWalk?'walkPin':'photoPin');
  b.title=nameOf(e);b.setAttribute('aria-label',nameOf(e));
  b.style.left=p.x+'px';b.style.top=p.y+'px';
  if(activeWalk){
   b.textContent=i+1;
   if(e===selected)b.setAttribute('aria-current','step');
  }
  else{
   const img=tag('img','');img.alt='';Pictures.set(img,'city/photos/'+e.raw.id+'.webp','160px');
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
 if(e.name.es==='Casco Medieval'||e.name.es==='Ensanche')info.append(action(t('Escaparates y cafés','Erakusleihoak eta kafetegiak'),()=>change('shops')));
 for(const key of d.entries){
  if(key.startsWith('https://'))link(t('Documento del barrio','Auzoko dokumentua'),key);
  else if(findEntry(key))rows([findEntry(key)]);
 }
}
function eraView(e,year){
 const fig=tag('figure','','era');
 const [x,y]=e.anchor.map(a=>a*5);
 const scale=500;
 const source=arabaLayers[year]?'GeoAraba':'geoEuskadi';
 const kind=year==='1970'?t('Plano topográfico','Plano topografikoa'):t('Vista aérea del entorno','Inguruaren aireko irudia');
 fig.setAttribute('aria-label',kind+' · '+year+' · '+source);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  const left=50+scale*(i-x),top=50+scale*(j-y);
  if(left>=100||top>=100||left+scale<=0||top+scale<=0)continue;
  const img=tag('img','');
  img.src='city/detail/'+year+'/'+i+'-'+j+'.webp';
  img.alt='';img.loading='lazy';
  Object.assign(img.style,{left:left+'%',top:top+'%',width:scale+'%',height:scale+'%'});
  fig.append(img);
 }
 fig.append(tag('span',year+' · '+source));
 return fig;
}
function photoReader(p){
 const dlg=$('viewer');dlg.replaceChildren();
 const close=action('×',()=>dlg.close(),'closeView');
 close.setAttribute('aria-label',t('Cerrar','Itxi'));
 const pair=tag('div','','pair'),image=tag('img','');
 image.src='city/photos/'+p.raw.id+'.webp';image.alt=txt(p.raw.caption);
 const old=tag('figure','');old.append(image,tag('figcaption',txt(p.raw.date)+' · '+creditText(p.raw.author,lang)+' · Photo Araba · '+p.raw.ref));
 const now=eraView(p,'2025');
 pair.append(old,now);
 const a=tag('a',t('Abrir la vista de calle más cercana ↗','Ireki hurbileneko kale ikuspegia ↗'),'on');
 const [lng,lat]=ll(p.anchor);a.href=streetURL({lng,lat});a.target='_blank';a.rel='noopener noreferrer';
 if(p.raw.id.startsWith('dato-'))a.href+='&heading=184&pitch=0';
 dlg.append(close,tag('h2',nameOf(p)),pair,tag('p',txt(p.raw.caption)),tag('p',t('El círculo señala el entorno en la vista aérea de 2025. La fecha y el ángulo de Street View pueden variar.','Zirkuluak ingurua erakusten du 2025eko aireko irudian. Street View-ren data eta angelua bestelakoak izan daitezke.')),a);
 dlg.append(Bookmarks.button('photo/'+p.raw.id,lang,nameOf(p)));
 dlg.showModal();
}

function modelView(e){
 const year=String(roofs[e.id][2]);
 const box=tag('div','','model');
 const past=action(t('Volumen','Bolumena')+' · '+year,()=>display(year),'');
 const today=action(t('Huella','Aztarna')+' · 2025',()=>display('2025'),'');
 const exit=action(t('Volver a la ficha','Itzuli fitxara'),()=>openStory(e,true,activeWalk),'');
 box.append(tag('b',nameOf(e)),tag('p',t('Cubierta aproximada sobre la foto aérea. Altura ilustrativa de 10 m.','Gutxi gorabeherako estalkia aireko argazkian. 10 m-ko altuera irudikatu dugu.')+(e.id.startsWith('fabrica')?t(' Solo parte de las naves.',' Nabeen zati bat soilik.'):'')),past,today,exit);
 const label=tag('small',t('La línea amarilla sitúa la cubierta de ','Marra horiak estalkia kokatzen du. Urtea · ')+year+t(' sobre la ciudad de 2025.',' · 2025eko hiriaren gainean.'));
 box.append(label);
 info.querySelector('.model')?.remove();
 info.querySelector('header').after(box);
 info.classList.remove('expanded');info.scrollTop=0;
 info.classList.add('modelOpen');
 mode(false);
 function display(date){
  label.hidden=date!=='2025';right.value=date;right.onchange();
  past.setAttribute('aria-pressed',String(date===year));
  today.setAttribute('aria-pressed',String(date==='2025'));
 }
 display(year);
 map.easeTo({center:ll(e.anchor),zoom:17,pitch:52,bearing:-18,offset:innerWidth<=760?[0,-innerHeight*.11]:[-150,0]});
}

function muralCard(e){
 const barrio=findEntry('barrio/'+e.zone);
 const idx=entries.filter(a=>a.zone===e.zone);
 info.append(tag('strong',txt(e.street)+' · '+e.year),tag('p',txt(e.desc)));
 if(lang==='eu'&&e.name.es!==e.name.eu)info.append(tag('small','IMVG · '+e.name.es));
 link(t('Ver fotografías del taller y la obra · IMVG','Ikusi tailerraren eta lanaren argazkiak · IMVG'),e.url);
 if(e.id==='imvg-somos-agua-somos-arte')info.append(tag('small',t('La panorámica muestra el exterior del centro.','Kaleko irudian eraikinaren kanpoaldea ikusiko duzu.')));
 if(barrio)rows([barrio]);
 info.append(tag('h3',t('Continúa a pie','Jarraitu oinez')));
 for(const {e:item,d} of nearest(e.anchor,idx.filter(a=>a!==e),3,1800))
  info.append(action(nameOf(item)+' · '+d+' m',()=>openStory(item)));
 info.append(tag('small',t('Distancias en línea recta','Distantziak lerro zuzenean')),action(t('Todos los murales','Horma irudi guztiak'),()=>change('murals')));
 streetLink(...ll(e.anchor));
}
function extraReading(e){
 const more={
 'basilica-san-prudencio-san-andres-armentia':['La leyenda de la mula','Mandoaren kondaira',
 '¿Por qué se recuerda en Armentia a un santo al que la tradición sitúa enterrado en La Rioja? Cuenta la leyenda que Prudencio murió en Osma. Como nadie sabía dónde enterrarlo, cargaron el cuerpo en una mula. Dos días después se detuvo junto a una cueva del monte Laturce. Allí se levantó un monasterio.',
 'Zergatik gogoratzen dugu Armentian, tradizioaren arabera, Errioxan lurperatutako santua? Kondairak dio Prudentzio Osman hil zela. Non lurperatu erabaki ezinik, gorpua mando baten gainean jarri zuten. Bi egunen buruan Laturce mendiko kobazulo baten ondoan gelditu zen. Han monasterio bat eraiki zuten.',
 'https://diocesisvitoria.org/salvemos-el-monasterio-de-san-prudencio/'],
 'san-miguel':['Cuando las fiestas cambiaron de mes','Jaiak hilabetez aldatu zirenean',
 'Hoy cuesta imaginar un 4 de agosto sin mirar hacia la torre. Pero las fiestas pasaron a agosto en 1884, para coincidir con la celebración de la Virgen Blanca. El muñeco tardó otros 73 años en llegar. En 1957 un grupo de amigos quiso dar a la ciudad una forma propia de empezar la fiesta.',
 'Gaur nekez irudika dezakegu abuztuaren 4a dorrera begiratu gabe. 1884an aldatu zituzten jaiak abuztura, Andre Maria Zuriaren egunarekin bat egiteko. Panpina beste 73 urte geroago iritsi zen. 1957an lagun talde batek jaiei hasiera emateko modu berezi bat asmatu zuen.',
 'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&lang=es&locale=es&uid=u3a27921f_126da61747f__7fdd'],
 'correria':['Una esquina de chocolate','Txokolatezko izkina',
 'Baja hasta el cantón de la Soledad. El 3 de octubre de 1955, quien doblara esta esquina se encontraba con personajes de papel que parecían bailar entre tabletas de chocolate. Mira la foto de Ultramarinos Ochoa. ¿Qué pondrías hoy en ese escaparate?',
 'Jaitsi Bakardade kantoiraino. 1955eko urriaren 3an izkina honetan bira egiten zuenak paperezko pertsonaiak aurkitzen zituen, txokolate tableten artean dantzan bezala. Begiratu Ochoa dendako argazkiari. Zer jarriko zenuke gaur erakusleiho horretan?','foto/tienda-34816'],
 'zapateria':['El pan de Nochevieja','Urtezaharreko ogia',
 'El nombre recuerda a los zapateros, pero en 1956 también se venía aquí a por pan. El último día del año Schommer retrató a una mujer junto a la entrada de Ultramarinos Izquierdo. Amplía el rótulo diagonal. En tres palabras te cuenta otro oficio de esta calle.',
 'Izenak zapatariak dakartza gogora, baina 1956an ogi bila ere etortzen zen jendea hona. Urteko azken egunean Schommerrek emakume bat erretratatu zuen Izquierdo dendaren sarreran. Handitu zeharkako kartela. Hiru hitzetan kaleko beste ogibide baten berri ematen du.','foto/tienda-34815'],
 'nevera-olave':['Dos necesidades junto al mismo muro','Bi behar horma beraren ondoan',
 'Imagina el encargo de guardar hielo hasta los días de calor sin poder enchufar una nevera. En el siglo XIX la ciudad contaba con este depósito. Cuando pases por detrás de Villa Suso, intenta separar las dos épocas. ¿Qué parte del paisaje estaba ya aquí cuando la villa necesitaba defenderse?',
 'Imajinatu izotza egun beroetarako gorde behar duzula hozkailua entxufatu gabe. XIX. mendean hiriak biltegi hau zuen. Goiuri atzetik igarotzean, saiatu bi garaiak bereizten. Zer zegoen hemen hiribilduak bere burua babestu behar zuenean?'],
 'casa-cordon':['Una torre dentro de casa','Dorrea etxe barruan',
 'Si quisieras esconder una torre en plena Cuchillería, ¿por dónde empezarías? El mercader que levantó esta casa en el siglo XV aprovechó la torre que ya ocupaba el solar. Desde la calle ves la casa más reciente. Dentro sigue en pie parte de la ciudad anterior.',
 'Aiztogile kalean dorre bat ezkutatu nahi bazenu, nondik hasiko zinateke? XV. mendean etxe hau eraiki zuen merkatariak orubean zegoen dorrea baliatu zuen. Kaletik etxe berriagoa ikusten duzu. Barruan, aurreko hiriaren zati batek zutik dirau.']
 };
 const item=more[e.id];
 if(item){
  info.append(tag('h3',t(item[0],item[1])),tag('p',t(item[2],item[3])));
  if(item[4]?.startsWith('https'))link(t('Fuente del relato','Kontakizunaren iturria'),item[4]);
  else if(item[4])rows([findEntry(item[4])]);
 }
 const related=entries.filter(a=>a.zone&&e.id==='barrio/'+a.zone);
 if(related.length){
  info.append(tag('h3',t('Lo que cuentan las paredes','Hormek kontatzen dutena')),tag('p',txt(related[0].desc)));
  rows(related);
 }
}
function photoPairButton(){
 info.append(action(t('Compara dos miradas por Dato · 1911 y 1958','Alderatu Dato kaleko bi ikuspegi · 1911 eta 1958'),()=>{
  const dlg=$('viewer'),box=tag('div','','rephoto');
  const close=action('×',()=>dlg.close(),'closeView');
  close.setAttribute('aria-label',t('Cerrar','Itxi'));
  dlg.replaceChildren(close,tag('h2',t('Camino de la estación','Geltokirako bidean')),box);
  for(const id of ['dato-1958','dato-1911']){
   const p=findEntry('foto/'+id).raw,img=tag('img','');
   img.src='city/photos/'+id+'.webp';img.alt=txt(p.caption);box.append(img);
  }
  const divider=tag('div','','dividerLine');box.append(divider);
  const control=tag('input','');control.type='range';control.value=50;
  control.setAttribute('aria-label',t('Desliza para comparar','Mugitu alderatzeko'));
  const move=value=>{box.style.setProperty('--pos',value+'%');control.value=value};
  control.oninput=()=>move(control.value);
  box.onpointerdown=ev=>{box.setPointerCapture(ev.pointerId);box.onpointermove(ev)};
  box.onpointermove=ev=>{if(box.hasPointerCapture(ev.pointerId))move(Math.min(100,Math.max(0,100*(ev.clientX-box.getBoundingClientRect().left)/box.clientWidth)))};
  const bar=tag('div','','compareYears');
  bar.append(action('1911',()=>move(100),''),control,action('1958',()=>move(0),''));
  dlg.append(bar,tag('p',t('Arrastra la línea. Sigue los balcones hacia la estación y busca el espacio que ganaron los coches. Las dos cámaras miran en la misma dirección desde posiciones distintas.','Arrastatu lerroa. Jarraitu balkoiei geltokirantz eta bilatu autoek irabazitako tokia. Bi kamerek norabide berean begiratzen dute, toki desberdinetatik.')));
  for(const id of ['dato-1911','dato-1958']){
   const p=findEntry('foto/'+id).raw,a=tag('a',txt(p.date)+' · '+creditText(p.author,lang)+' · Photo Araba ↗');
   a.href='https://photo.araba.eus/s/photoaraba/item/'+p.archive;a.target='_blank';a.rel='noopener noreferrer';dlg.append(a);
  }
  dlg.showModal();
 },'on'));
}
