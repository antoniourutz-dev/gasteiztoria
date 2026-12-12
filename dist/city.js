const $=id=>document.getElementById(id);
const es={walk:'De La Florida a la estación',over:'ATLAS HISTÓRICO',title:'Vitoria-Gasteiz desde arriba',intro:'Recorre las fechas en Cronología o pon dos épocas una junto a otra en Comparar.',mapName:'Mapa comparativo de la ciudad',left:'IZQUIERDA',right:'DERECHA',reset:'Ciudad entera',hint:'Acércate con la rueda, con + o con dos dedos. Arrastra el mapa para desplazarte.',coverage:'El plano de 1888 no cubre toda la vista. Fuera de sus bordes no hay datos de ese año.',credits:'Fuentes y créditos',aerial:'Imágenes aéreas: geoEuskadi',terms:'Condiciones de uso y autoría',paper:'Plano de Casañal de 1888'};
Object.assign(es,{source98:'Ortofoto de 1998, reedición de GeoAraba (2026):',plan1886Note:'Plano de 1886. Ajuste aproximado al mapa actual; los bordes oscuros no tienen datos.',plan1970Note:'Plano de 1970, trazado a partir del vuelo de 1968. No es una fotografía aérea.',planTitle:'Planos históricos y cartoteca',planLead:'Los planos añaden nombres, calles y edificios que una foto no siempre permite identificar. Puedes compararlos con cualquier ortofoto.',planFactory:'1970 y 2025 · Fábrica de Aranzábal',planStart:'1970 y 2025 · Plaza de los Fueros',planRelief:'1886 y 2025 · Casco histórico',planArchive:'Para consultar en el archivo:',plan1825:'1825 · Plano de Chávarri',plan1864:'1864 · Plano de Hueto',planNotLayer:'Estos documentos se enlazan para consulta; no son capas del comparador.',urbanCoverage:'Vuelo urbano 2008–2009. Las zonas oscuras quedan fuera del área fotografiada.',resolutionNote:'Al acercarte se carga más detalle de la fuente. La nitidez máxima depende del vuelo: ampliar no crea detalle nuevo.',historicNote:'Vuelo histórico. El detalle depende de lo que conserva la imagen original.',modeLabel:'Modo de mapa',compare:'Comparar',timeline:'Cronología',full:'Pantalla completa',shareView:'Compartir',layersBtn:'Capas',timeChoose:'Año de la imagen',searchLabel:'Buscar calle, barrio, hito o foto',find:'Buscar',names:'Nombres de calles',districts:'Sombrear barrios',overlays:'Capas del mapa',overlayNote:'Como referencia: los límites de barrios y los nombres de calles son actuales, aunque la imagen sea histórica.',districtSource:'Límites de los barrios',salburua:'Probar Salburua · 2001 / 2025',licIntro:'Nombres y ubicaciones actuales:',adapt:'Adaptado a puntos de referencia.'});
Object.assign(es,{
 storyPick:'Elegir historia',pickTrain:'El Trenico',pickNew:'Catedral Nueva',pickOld:'Santa María',
 storyOpen:'¿Qué había aquí?',storyPin:'Estación Vitoria-Ciudad',storyTag:'¿QUÉ HABÍA AQUÍ? · LOS HERRÁN',
 storyHeading:'Cuando por Los Herrán pasaba el tren',storyClose:'Cerrar historia',oldCaption:'Las vías y el entorno de la estación Vitoria-Ciudad.',newCaption:'La misma zona, con el trazado actual de las calles.',
 storyIntro:'Aquí se encontraba Vitoria-Ciudad, la estación de Los Herrán del ferrocarril Vasco-Navarro. En Gasteiz se conocía al tren como el «trenico». Hizo su último viaje el 31 de diciembre de 1967.',
 storyLook:'En qué fijarte:',storyClue:'En 1958, busca la franja de vías junto a la estación. Mueve el separador y compara ese tramo con las calles de 2025. La línea de color sigue un tramo aproximado del antiguo trazado.',
 storyCompare:'Comparar en el mapa: 1958 / 2025',storyArchive:'Ver fotos del archivo',storyGeo:'geoEuskadi: mapa del antiguo trazado',storyCity:'Ayuntamiento: la memoria del trenico',storyCredit:'Recortes de ortofotografías: Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi.',
 fotoOld:'Vista aérea del entorno de la estación Vitoria-Ciudad de 1958',fotoNew:'Vista aérea del mismo tramo de Los Herrán en 2025'
});
Object.assign(es,{plan1918Note:'Plano de 1918. Alineación aproximada al mapa actual; los bordes oscuros no tienen datos.',planRail1918:'1918 y 1932 · Plaza Nueva',plan1910:'1910 · Plano de Vitoria (IGN)',plan1927:'1927 · Proyecto de Ensanche (Ayuntamiento)',plan1970Sheets:'1970 · Hojas urbanas 1:2.000 de GeoAraba'});
Object.assign(es,{plan1848Note:'Plano urbano de Coello, 1848 (1:10.000). Cubre el casco y su entorno. Alineación aproximada; las zonas oscuras quedan fuera del plano.',planBeforeRail:'1848 y 1888 · Antes y después del ferrocarril'});
Object.assign(es,{historicStreetToggle:'Nombres por época',historicStreetHeading:'Elegir calle o plaza'});
Object.assign(es,{"pendingTitle": "Documentación para futuras capas", "pendingLead": "Estos documentos son de consulta, no capas del comparador: falta verificar el fichero original, los permisos y la precisión del ajuste.", "p1928": "1928 · Planos de población de Vitoria (CNIG)", "p1928note": "El catálogo del CNIG identifica un ZIP de 54,82 MB (JPG + ECW; ED50 / UTM 30). Archivo sin recuperar; CC BY 4.0 con atribución IGN. Prioridad: estación y calle Dato, frente a 1932.", "p1835": "1835 · Croquis urbano de González Servera", "p1835note": "Archivo General Militar de Madrid, VI-2/3. Escala aproximada 1:2.879. Copia digital CC BY 4.0; escaneo sin recuperar.", "p1813": "1813 · Representación urbana (documento municipal)", "p1813note": "Imagen de la página 46. Autoría y fecha de elaboración sin autentificar; no debe tratarse todavía como testimonio contemporáneo de la ciudad de 1813.", "p1918": "1918 · Plano de Benito Chías y nomenclátor", "p1918note": "La ficha IGN 016716 documenta un nomenclátor de calles y edificios en el reverso; 016582 es otra edición. No se duplica la capa: falta recuperar y contrastar el nomenclátor.", "p1918alt": "1918 · Ficha de la otra edición (IGN)", "projectsTitle": "Ciudad proyectada · Planes urbanísticos", "projectsLead": "Estos planos son propuestas, no registros del estado real de la ciudad. Las reproducciones de la memoria municipal son consultables; los permisos y el ajuste de los originales están pendientes.", "projDoc": "Memoria municipal · gráficos 3 y 5–10", "proj1865": "1865 · Ensanche sur. Comparar con el plano de 1864 en torno al ferrocarril.", "proj1910": "1910 · Idea de Ensanche. Distinta del plano de población IGN del mismo año.", "proj1927": "1927 · Ensanche de Duplang y Apráiz. Comparar en Ciudad Jardín con 1928 y 1932 cuando estén disponibles.", "proj1944": "1944 · Anteproyecto de los Apráiz, 1:5.000. Leg. 48, 46-1.", "proj1947": "1947 · Proyecto de ordenación y alineaciones de la zona oeste (1:2.000). Leg. 48, 46-2.", "proj1956": "1956 · Plan General de Ordenación Urbana. Distinguir lo previsto de lo construido.", "compareResearchTitle": "Comparaciones ya disponibles", "compAjuria": "1932 / 1956–57 · Fábrica Ajuria", "compZara": "1956–57 / 1970 · Zaramaga", "compDato": "1888 / 1932 · Calle Dato"});
Object.assign(es,{plan1928Note:'1928 · Nueve núcleos rurales del municipio (1:5.000), no el casco urbano. Siete recortes alineados aproximadamente con la ortofoto de 1932; los huecos oscuros no tienen datos. Berrosteguieta queda parcialmente fuera del visor. Crispijana y Gomecha se conservan en la hoja original, sin alineación.',plan1928Title:'1928 · Los pueblos de Vitoria',plan1928Desc:'Salta a un núcleo y compara su plano con la fotografía aérea de 1932. El ajuste visual no tiene precisión catastral.',plan1928Original:'Ver hoja original completa (JPG)',plan1928Compare:'Comparar 1928 / 1932'});
Object.assign(es,{mtn1929Note:'Primera edición del MTN50 (1:50.000): hoja 112 Vitoria (1929) y hoja 138 La Puebla de Arganzón (1936), en el sector sur. Mosaico georreferenciado oficial, no plano de calles; las dos hojas no son simultáneas.',minutaNote:'Minutas MTN50, 1:25.000. El catálogo del servicio IGN indica 1929 para Vitoria y 1928 para La Puebla de Arganzón. La extensión urbana difiere de la edición impresa; no se ha verificado si la minuta recibió revisiones posteriores. Se ofrece para comparar y estudiar, no como fecha confirmada de la cronología.',mtnTitle:'Cartografía territorial · MTN histórico',mtnDesc:'El mapa impreso muestra la ciudad, caminos, ferrocarriles, ríos, relieve y pueblos. La minuta ofrece más detalle; su datación exacta requiere contrastar posibles revisiones.',mtnCompare:'1929–1936 / 1932 · Mapa y vuelo',minutaCompare:'MTN50 / minuta · Comparar documentos',mtnOriginal:'Mapa original · ficha IGN',minutaOriginal:'Minutas · servicio oficial IGN'});
Object.assign(es,{osmToggle:'Ciudad actual (OSM)',osmCenter:'Ver el centro',osmExample:'Ver Santa María',osmCurrent:'Lugar actual · OpenStreetMap',osmObject:'Ver en OpenStreetMap'});
Object.assign(es,{flight1972Note:'Julio de 1972: recorte aéreo del Casco y su entorno, alineado de forma aproximada. No es una ortofoto. Las zonas oscuras no tienen imagen de 1972.',flight1972Source:'Fotograma original · 01-7834',flight1972Title:'1972 · El Casco desde el aire',flight1972Lead:'Parte del fotograma 01-7834 del vuelo de julio, ajustada al mapa. Compárala con 1968 o 1977–78; no cubre toda la ciudad.',flight1972Compare:'Comparar 1968 y 1972',flight1972CompareLater:'Comparar 1972 y 1977–78'});
const eu=Object.fromEntries([...document.querySelectorAll('[data-l]')].map(e=>[e.dataset.l,e.textContent]));
Object.assign(eu,{fotoOld:'Vitoria-Ciudad geltokiaren ingurua, 1958ko aireko ikuspegia',fotoNew:'Herrandarren kaleko eremu bera, 2025eko aireko ikuspegia'});
eu.coverage='1888ko planoak ez du eremu osoa hartzen. Planoaren ertzetik kanpo ez dago urte horretako daturik.';
Object.assign(es,{"pnoaTitle": "PNOA histórico · otra mirada a Vitoria", "pnoaLead": "El mosaico OLISTAT añade una vista entre 1995 y 1998. El vuelo Quinquenal recupera una vista parcial de 2003. Conservamos la versión de 1998 de GeoAraba, más nítida.", "pnoaOliNote": "OLISTAT: octubre de 1997 en el centro y norte comprobados, y febrero de 1998 en los sectores comprobados del sur. Resolución original de 1 m.", "pnoa1995": "1995 / 1997–98 · ver la expansión", "pnoa1998": "1997–98 / 1998 · comparar fuentes", "pnoaCatalogue": "Catálogo y descargas del PNOA", "pnoaArchive": "Consultar fotogramas en la Fototeca del CNIG", "pnoaContrast": "El IGN permite contrastar también los vuelos que ya tenemos. Los fotogramas del Interministerial sobre el centro están fechados en junio de 1978; no son una fecha nueva para el comparador.", "pnoa03Note": "31 de julio de 2003: fotogramas del vuelo Quinquenal alineados de forma aproximada. No es una ortofoto; las zonas oscuras no tienen imagen verificada.", "pnoa2003": "2002 / 2003 · vuelo Quinquenal"});
Object.assign(eu,{"pnoaTitle": "PNOA historikoa · Gasteizi beste begirada bat", "pnoaLead": "OLISTAT mosaikoak 1995 eta 1998 arteko ikuspegi bat gehitzen du. Hegaldi Kinkenalak 2003ko ikuspegi partziala berreskuratzen du. GeoArabaren 1998ko bertsioa mantendu dugu, xehetasun gehiago duelako.", "pnoaOliNote": "OLISTAT: 1997ko urria egiaztatutako erdialdean eta iparraldean, eta 1998ko otsaila hegoaldeko egiaztatutako eremuetan. Jatorrizko bereizmena: 1 m.", "pnoa1995": "1995 / 1997–98 · ikusi hiriaren hedapena", "pnoa1998": "1997–98 / 1998 · alderatu iturriak", "pnoaCatalogue": "PNOAren katalogoa eta deskargak", "pnoaArchive": "Kontsultatu fotogramak CNIGen Fototekan", "pnoaContrast": "IGNren bidez, lehendik ditugun hegaldiak ere egiazta daitezke. Ministerioen arteko hegaldiak erdigunean hartutako fotogramak 1978ko ekainekoak dira; ez dira alderagailuko data berri bat.", "pnoa03Note": "2003ko uztailaren 31: Hegaldi Kinkenaleko fotogramak gutxi gorabehera lerrokatu dira. Ez da ortoargazkia; eremu ilunetan ez dago egiaztatutako irudirik.", "pnoa2003": "2002 / 2003 · Hegaldi Kinkenala"});
const labels={eu:{frame:'Gasteizko mapa',separator:'Banalerroa',plus:'Hurbildu',minus:'Urrundu',paper:'planoa',error:'Ezin izan da irudia kargatu'},es:{frame:'Mapa de Vitoria-Gasteiz',separator:'Separador de épocas',plus:'Acercar',minus:'Alejar',paper:'plano',error:'No se pudo cargar la imagen'}};
const dates=["1848","1886","1888","1918","1928","1929-36","1932","1945-46","1956-57","1958","1968","1970","1972","1977-78","1984-85","1989","1991","1995","1997-98","1998","2001","2002","2003","2004","2005","2006","2007","2008","2008-09","2009","2010","2011","2012","2013","2014","2015","2016","2017","2018","2019","2020","2021","2022","2023","2024","2025"];
const inkYears=new Set(['1848','1886','1888','1918','1928','1929-36','minuta-mtn','1970']);
const noDetailTiles=new Set(['1972','2003']);
const compareDates=[...dates.slice(0,6),'minuta-mtn',...dates.slice(6)];
const dateLabel=d=>d==='1997-98'?'1997–98 · OLISTAT':d==='2003'?(lang==='es'?'2003 · foto parcial':'2003 · argazki-zatia'):d==='1972'?(lang==='es'?'1972 · foto parcial':'1972 · argazki-zatia'):d==='1929-36'?(lang==='es'?'1929–1936 · MTN50':'1929–1936 · MTN50'):d==='minuta-mtn'?(lang==='es'?'Minuta MTN · fecha de catálogo 1928–29':'MTN minuta · katalogoko data 1928–29'):d.replace('-','–')+(inkYears.has(d)?' · '+labels[lang].paper:d==='2008-09'?(lang==='es'?' · urbana':' · hirikoa'):'');
const frame=$('frame'), sep=$('separator'), sources={left:'1932',right:'2025'};
let lang='eu';
try{
 const qLang=new URLSearchParams(location.search).get('lang');
 const saved=qLang||localStorage.getItem('gasteizLang')||sessionStorage.getItem('gasteizLang');
 if(saved==='es'||saved==='eu')lang=saved;
}catch{}
let z=1,cx=.5,cy=.5, geometry=null, tileFrame=0,mode='compare', timeYear='1932', savedRight='2025',timeAction,extraTimer;
const drags=new Map();
const atlasCard=document.querySelector('.citycard');
const tl=$('timeSlider');tl.max=dates.length-1;
const canvas=$('timePreview'),context=canvas.getContext('2d',{alpha:false}),flipbook=new Image();
let previewOn=false,flipReady=false,previewYear='',held=false,blendVersion=0,timeOpened=false;
function warmTimeline(){if(!flipbook.getAttribute('src'))flipbook.src='city/timeline-preview-pnoa.webp';}
flipbook.addEventListener('load',()=>{
 flipbook.decode().catch(()=>{}).then(()=>{flipReady=true;if(previewOn)paintTime();});
});
function paintTime(){
 if(!previewOn||!flipReady||!geometry||mode!=='time')return;
 if(previewYear!==timeYear||canvas.hidden){
  const pos=dates.indexOf(timeYear);context.drawImage(flipbook,(pos%7)*350,Math.floor(pos/7)*340,350,340,0,0,420,408);
  previewYear=timeYear;canvas.dataset.year=timeYear;
 }
 const [w,h,iw,ih,x,y]=geometry;canvas.style.width=iw+'px';canvas.style.height=ih+'px';canvas.style.transform='translate('+x+'px,'+y+'px)';canvas.hidden=false;
}
function stopPreview(){
 previewOn=false;canvas.hidden=true;previewYear='';delete canvas.dataset.year;
 ready(updateTiles);renderExtra();scheduleExtra();
}
function beginPreview(){
 previewOn=true;++blendVersion;clearTimeout(timeAction);clearTimeout(extraTimer);warmTimeline();
 ready(updateTiles);renderExtra();paintTime();queueNames();
}
function commitTime(){
 if(mode!=='time'||held)return;
 const target=timeYear,version=++blendVersion,img=$('imageRight');
 const done=()=>{if(version===blendVersion&&mode==='time'&&timeYear===target)stopPreview();};
 applyDate('right',target);
 img.decode().then(done,done);
}
function scheduleTime(){clearTimeout(timeAction);if(!held)timeAction=setTimeout(commitTime,125);}
if(window.requestIdleCallback)requestIdleCallback(warmTimeline,{timeout:1500});else setTimeout(warmTimeline,380);

const fullscreenTrigger=$('fullscreenMap'), leaveFullscreen=$('leaveMapFullscreen');
const mapIsFullscreen=()=>document.fullscreenElement===frame||frame.classList.contains('expandedMap');
const fullControls=$('fullControls'),fullControlsToggle=$('fullControlsToggle'),fullControlsTitle=$('fullControlsTitle');
const fullControlNodes=[
 [document.querySelector('[aria-labelledby="modeLabel"]'),$('fullControlDates')],
 [$('yearsbar'),$('fullControlDates')],[$('timelineBar'),$('fullControlDates')],
 [document.querySelector('.overlays'),$('fullControlLayers')],[$('photoControls'),$('fullControlLayers')],
 [$('osmControls'),$('fullControlLayers')]
].map(([node,slot])=>{
 const position=document.createComment('map controls');
 node.before(position);
 return {node,slot,position};
});
function setFullControls(open,focus){
 if(open===!fullControls.hidden)return;
 if(open){
  for(const {node,slot} of fullControlNodes)slot.append(node);
  fullControls.hidden=false;fullControls.scrollTop=0;revealMapExit();
 }else{
  for(const {node,position} of fullControlNodes)position.after(node);
  fullControls.hidden=true;
 }
 fullControlsToggle.setAttribute('aria-expanded',String(open));
 if(focus)(open?fullControlsTitle:fullControlsToggle).focus({preventScroll:true});
}
fullControlsToggle.addEventListener('click',()=>setFullControls(fullControls.hidden,true));
let fullscreenChanging=false, wasMapFullscreen=false, exitTimer;
function fullText(){
 const active=mapIsFullscreen();
 const exit=lang==='es'?'Salir de pantalla completa':'Irten pantaila osotik';
 fullscreenTrigger.textContent=lang==='es'?'Pantalla completa':'Pantaila osoa';
 fullscreenTrigger.setAttribute('aria-pressed',String(active));
 leaveFullscreen.hidden=!active;
 leaveFullscreen.title=exit;
 leaveFullscreen.setAttribute('aria-label',exit);
 const menu=lang==='es'?'Opciones del mapa':'Maparen aukerak';
 fullControlsToggle.hidden=!active;fullControlsToggle.title=menu;fullControlsToggle.setAttribute('aria-label',menu);
 fullControlsTitle.textContent=menu;$('fullLayerTitle').textContent=lang==='es'?'Capas del mapa':'Mapa-geruzak';
}
function revealMapExit(){
 if(!mapIsFullscreen())return;
 frame.classList.add('showMapExit');
 clearTimeout(exitTimer);
 exitTimer=setTimeout(()=>frame.classList.remove('showMapExit'),2200);
}
function syncMapFullscreen(){
 const active=mapIsFullscreen();
 document.documentElement.classList.toggle('atlasMapOnly',frame.classList.contains('expandedMap'));
 fullText();
 if(active!==wasMapFullscreen){
  wasMapFullscreen=active;
  if(active){frame.focus({preventScroll:true});revealMapExit();}
  else{setFullControls(false,false);clearTimeout(exitTimer);frame.classList.remove('showMapExit');const main=document.querySelector('main');for(const id of ['osmDialog','photoDialog']){const d=$(id);if(d&&d.parentNode===frame&&main)main.append(d);}fullscreenTrigger.focus({preventScroll:true});}
 }
 draw();
}
async function closeMapFullscreen(){
 if(document.fullscreenElement===frame){await document.exitFullscreen();return;}
 if(frame.classList.contains('expandedMap')){frame.classList.remove('expandedMap');syncMapFullscreen();}
}
function chooseYear(d){timeYear=d;tl.value=dates.indexOf(d);$('timeDate').textContent=dateLabel(d);tl.setAttribute('aria-valuetext',dateLabel(d));drawPhotos();}
function actualCoverage(){
 const visible=mode==='time'?[previewOn?timeYear:sources.right]:Object.values(sources);
 $('coverage').hidden=!visible.includes('1888');
 $('plan1886Note').hidden=!visible.includes('1886');
 $('plan1848Note').hidden=!visible.includes('1848');
 $('plan1918Note').hidden=!visible.includes('1918');
 $('plan1928Note').hidden=!visible.includes('1928');
 $('mtn1929Note').hidden=!visible.includes('1929-36');
 $('minutaNote').hidden=!visible.includes('minuta-mtn');
 $('flight1972Note').hidden=!visible.includes('1972');
 $('plan1970Note').hidden=!visible.includes('1970');
 $('urbanCoverage').hidden=!visible.includes('2008-09');
 $('pnoaOliNote').hidden=!visible.includes('1997-98');
 $('pnoa03Note').hidden=!visible.includes('2003');
 $('source98').hidden=!visible.includes('1998');
 $('historicNote').hidden=!visible.some(d=>!inkYears.has(d)&&Number(d.slice(0,4))<1960);
}
function switchMode(next){
 if(mode!==next&&next==='time'){savedRight=sources.right;if(!timeOpened)chooseYear(dates.includes(sources.left)?sources.left:'1929-36');timeOpened=true;mode=next;warmTimeline();applyDate('right',timeYear);}
 else if(mode!==next){clearTimeout(timeAction);held=false;mode=next;++blendVersion;stopPreview();applyDate('right',savedRight);$('rightDate').value=savedRight;}
 $('yearsbar').hidden=mode==='time';$('timelineBar').hidden=mode!=='time';
 document.querySelector('.leftLayer').hidden=mode==='time';$('seam').hidden=mode==='time';sep.hidden=mode==='time';
 $('timeMode').setAttribute('aria-pressed',String(mode==='time'));$('compareMode').setAttribute('aria-pressed',String(mode==='compare'));
 actualCoverage();ready(updateTiles);draw();scheduleExtra();
}
tl.addEventListener('pointerdown',()=>{held=true;warmTimeline();});
tl.addEventListener('input',()=>{chooseYear(dates[Number(tl.value)]);beginPreview();actualCoverage();scheduleTime();});
function releaseTime(){if(!held)return;held=false;if(previewOn)scheduleTime();}
window.addEventListener('pointerup',releaseTime);
window.addEventListener('pointercancel',releaseTime);
tl.addEventListener('change',()=>{if(previewOn)scheduleTime();});
tl.addEventListener('blur',releaseTime);
$('compareMode').addEventListener('click',()=>switchMode('compare'));
$('timeMode').addEventListener('click',()=>switchMode('time'));
fullscreenTrigger.addEventListener('click',async()=>{
 if(fullscreenChanging)return;
 if(mapIsFullscreen()){await closeMapFullscreen();return;}
 fullscreenChanging=true;
 try{
  if(!frame.requestFullscreen)throw Error();
  await frame.requestFullscreen();
 }catch{frame.classList.add('expandedMap');}
 finally{fullscreenChanging=false;syncMapFullscreen();}
});
leaveFullscreen.addEventListener('click',()=>{closeMapFullscreen().catch(revealMapExit);});
document.addEventListener('fullscreenchange',syncMapFullscreen);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!mapIsFullscreen()||document.querySelector('dialog[open]'))return;
 if(!fullControls.hidden){e.preventDefault();setFullControls(false,true);return;}
 if(frame.classList.contains('expandedMap')){e.preventDefault();closeMapFullscreen();}
});
frame.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||!mapIsFullscreen()||e.buttons)return;
 const r=frame.getBoundingClientRect();
 if(e.clientY-r.top<84&&r.right-e.clientX<84)revealMapExit();
});
let tapToReveal;
frame.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||!mapIsFullscreen()||e.target.closest('#fullControls'))return;
 tapToReveal=tapToReveal?null:{id:e.pointerId,x:e.clientX,y:e.clientY};
});
frame.addEventListener('pointerup',e=>{
 if(tapToReveal?.id===e.pointerId){
  if(Math.hypot(e.clientX-tapToReveal.x,e.clientY-tapToReveal.y)<9)revealMapExit();
  tapToReveal=null;
 }
});
frame.addEventListener('pointercancel',()=>{tapToReveal=null;});

const tiles={left:new Map(),right:new Map()}, grid=5;
const ready=(fn)=>{if(tileFrame)return;tileFrame=requestAnimationFrame(()=>{tileFrame=0;fn()});};
function updateTiles(){
 if(!geometry)return;
 const [w,h,iw,ih,x,y]=geometry, split=w*Number(sep.value)/100;
 for(const side of ['left','right']){
  const plane=$(side==='left'?'detailLeft':'detailRight'), loaded=tiles[side], wanted=new Set();
  plane.style.width=iw+'px';plane.style.height=ih+'px';plane.style.transform='translate('+x+'px,'+y+'px)';
  if((z>1||iw>1200)&&!previewOn&&!(mode==='time'&&side==='left')&&!noDetailTiles.has(sources[side])){
   const minX=side==='left'||mode==='time'?0:split,maxX=side==='left'?split:w;
   for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
    if(maxX<=minX||x+(i+1)*iw/grid<=minX||x+i*iw/grid>=maxX||y+(j+1)*ih/grid<=0||y+j*ih/grid>=h)continue;
    const k=sources[side]+'/'+i+'-'+j;wanted.add(k);
    if(loaded.has(k))continue;
    const tile=new Image();tile.alt='';tile.decoding='async';tile.draggable=false;
    tile.style.left=(i*100/grid)+'%';tile.style.top=(j*100/grid)+'%';
    tile.addEventListener('load',()=>{tile.style.visibility='visible';},{once:true});
    tile.src='city/detail/'+k+'.webp';loaded.set(k,tile);plane.appendChild(tile);
   }
  }
  for(const [k,im] of loaded){if(!wanted.has(k)){im.remove();loaded.delete(k);}}
 }
}

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const maxZoom=()=>64;
const focusZoom=2.2;
function language(){
 document.documentElement.lang=lang;
 document.title=lang==='es'?'Gasteiztoria · Evolución de la ciudad':'Gasteiztoria · Hiriaren bilakaera';
 $('placeQuery').placeholder=(lang==='es'?es:eu).searchLabel;
 document.querySelectorAll('[data-l]').forEach(e=>{const v=(lang==='es'?es:eu)[e.dataset.l];if(v!==undefined)e.textContent=v;});
 document.querySelectorAll('[data-alt]').forEach(e=>{const v=(lang==='es'?es:eu)[e.dataset.alt];if(v!==undefined)e.alt=v;});
 $('storyGeo').href=lang==='es'?'https://www.geo.euskadi.eus/cartografia/DatosDescarga/Documentacion/Geocuriosidades/Castellano/01-01%20Ferrocarril%20Vasco-Navarro.pdf#page=2':'https://www.geo.euskadi.eus/cartografia/DatosDescarga/Documentacion/Geocuriosidades/Euskera/01-01%20Euskal%20Herriko%20trena.pdf#page=2';
 document.querySelectorAll('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.lang===lang)));
 fullText();chooseYear(timeYear);if(stories)renderStory();historyWords();
 for(const k of ['frame','separator','plus','minus'])$(k).setAttribute('aria-label',labels[lang][k]);
 const dateGroups=[
  {es:'1848–1936 · Planos y primeros vuelos',eu:'1848–1936 · Planoak eta lehen hegaldiak',list:compareDates.slice(0,8)},
  {es:'1945–1998 · Vuelos históricos',eu:'1945–1998 · Hegaldi historikoak',list:compareDates.slice(8,21)},
  {es:'2001–2025 · Ortofotos modernas',eu:'2001–2025 · Ortoargazki modernoak',list:compareDates.slice(21)}
 ];
 for(const side of ['left','right']){
  const pick=$(side+'Date');
  pick.replaceChildren(...dateGroups.map(g=>{
   const og=document.createElement('optgroup');og.label=g[lang];
   og.append(...g.list.map(d=>new Option(dateLabel(d),d)));
   return og;
  }));
  pick.value=sources[side];
 }
 if(typeof updateLayersBadge==='function')updateLayersBadge();
}
function viewportScale(w,h){if(mapIsFullscreen())return Math.max(w/700,h/680);return w>820?Math.min(w/700,h/(680*.66)):Math.min(w/700,h/680);}
function draw(){
 const w=frame.clientWidth,h=frame.clientHeight,base=viewportScale(w,h),iw=700*base*z,ih=680*base*z;
 const offset=(v,s,mid)=>v<=s?(s-v)/2:clamp(s/2-mid*v,s-v,0);
 const x=offset(iw,w,cx),y=offset(ih,h,cy);
 cx=(w/2-x)/iw;cy=(h/2-y)/ih;
 geometry=[w,h,iw,ih,x,y];
 frame.querySelectorAll('.layer > img').forEach(im=>{im.style.width=iw+'px';im.style.height=ih+'px';im.style.transform='translate('+x+'px,'+y+'px)';});
 frame.classList.toggle('isZoom',canPan());
 $('zoomRead').textContent=String(+z.toFixed(1))+'×';
 $('plus').disabled=z>=maxZoom();$('minus').disabled=z===1;$('reset').disabled=z===1;
 ready(updateTiles);
 queueNames();paintTime();renderExtra();scheduleExtra();drawStory();drawHistory();drawPhotos();
}
function applyDate(side,d){
 if(sources[side]!==d){for(const im of tiles[side].values())im.remove();tiles[side].clear();geoArabaTiles[side].clear();}
 sources[side]=d;const img=$(side==='left'?'imageLeft':'imageRight');
 img.src='city/'+d+'.webp';img.alt=(lang==='es'?'Vitoria-Gasteiz, ':'Gasteiz, ')+dateLabel(d);
 actualCoverage();ready(updateTiles);renderExtra();scheduleExtra();historyLink();queueNames();drawPhotos();
}
function zoomTo(value,anchor=null,target=anchor){
 const old=geometry;z=Math.round(clamp(value,1,maxZoom())*100)/100;
 if(anchor&&old){const [w,h,iw,ih,x,y]=old,b=viewportScale(w,h);
  cx=(anchor.x-x)/iw+(w/2-target.x)/(700*b*z);
  cy=(anchor.y-y)/ih+(h/2-target.y)/(680*b*z);
 }
 if(z===1){cx=.5;cy=.5;}draw();
}
function zoom(f){zoomTo(z*f);}
function pan(dx,dy){
 const base=viewportScale(frame.clientWidth,frame.clientHeight);
 cx-=dx/(700*base*z);cy-=dy/(680*base*z);draw();
}
function compare(){frame.style.setProperty('--split',sep.value+'%');ready(updateTiles);scheduleExtra();queueNames();}
document.querySelectorAll('[data-lang]').forEach(e=>e.addEventListener('click',()=>{lang=e.dataset.lang;try{localStorage.setItem('gasteizLang',lang);sessionStorage.setItem('gasteizLang',lang);}catch{}language();for(const [side,d] of Object.entries(sources))applyDate(side,d);queueNames();if(!$('placeResults').hidden)results();}));
for(const side of ['left','right']){
 $(side+'Date').addEventListener('change',e=>applyDate(side,e.target.value));
 $(side==='left'?'imageLeft':'imageRight').addEventListener('error',()=>{$('loadState').textContent=labels[lang].error+' · '+dateLabel(sources[side]);});
}
sep.addEventListener('input',compare);
const splitHandle=$('seam');
let splitDrag=null;
function moveSplit(e){
 if(splitDrag?.id!==e.pointerId)return;
 const rect=frame.getBoundingClientRect();
 if(!rect.width)return;
 const next=Math.round(clamp((e.clientX-rect.left-splitDrag.offset)*100/rect.width,0,100));
 if(next!==+sep.value){sep.value=next;compare();}
}
splitHandle.addEventListener('pointerdown',e=>{
 if(e.button!==0||splitDrag||mode!=='compare')return;
 e.preventDefault();e.stopPropagation();
 const rect=frame.getBoundingClientRect();
 splitDrag={id:e.pointerId,offset:e.clientX-(rect.left+rect.width*(+sep.value/100))};
 splitHandle.setPointerCapture(e.pointerId);
 frame.classList.add('splitDragging');
 sep.focus({preventScroll:true});
});
splitHandle.addEventListener('pointermove',moveSplit);
splitHandle.addEventListener('pointerup',e=>{moveSplit(e);endSplit(e);});
splitHandle.addEventListener('pointercancel',endSplit);
splitHandle.addEventListener('lostpointercapture',endSplit);
function endSplit(e){
 if(splitDrag?.id!==e.pointerId)return;
 splitDrag=null;frame.classList.remove('splitDragging');
}
$('plus').addEventListener('click',()=>zoom(1.42));
$('minus').addEventListener('click',()=>zoom(1/1.42));
$('reset').addEventListener('click',()=>{z=1;cx=.5;cy=.5;chosen=null;draw();});
function canPan(){return z>1||(mapIsFullscreen()&&!!geometry&&(geometry[2]>geometry[0]+1||geometry[3]>geometry[1]+1));}
function localXY(e){const r=frame.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
function pinch(p,q){return {middle:{x:(p.x+q.x)/2,y:(p.y+q.y)/2},span:Math.hypot(p.x-q.x,p.y-q.y)};}
frame.addEventListener('wheel',e=>{
 if(e.target.closest('button,input,#fullControls,dialog')||e.ctrlKey&&!e.cancelable)return;
 e.preventDefault();zoomTo(z*Math.exp(-clamp(e.deltaY,-180,180)*.0025),localXY(e));
},{passive:false});
frame.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('button,input,#fullControls,.seam,dialog')||splitDrag||drags.size>=2)return;
 drags.set(e.pointerId,localXY(e));frame.setPointerCapture(e.pointerId);
 if(canPan())frame.classList.add('moving');
});
frame.addEventListener('pointermove',e=>{
 if(!drags.has(e.pointerId))return;const old=drags.get(e.pointerId),pos=localXY(e);
 if(drags.size===2){
  const other=[...drags.entries()].find(([id])=>id!==e.pointerId)[1];
  const a=pinch(old,other),b=pinch(pos,other);
  if(a.span>10)zoomTo(z*b.span/a.span,a.middle,b.middle);
 }else if(canPan())pan(pos.x-old.x,pos.y-old.y);
 drags.set(e.pointerId,pos);
});
function release(e){drags.delete(e.pointerId);if(!drags.size)frame.classList.remove('moving');}
frame.addEventListener('pointerup',release);frame.addEventListener('pointercancel',release);frame.addEventListener('lostpointercapture',release);
frame.addEventListener('keydown',e=>{if(e.target!==frame)return;const m={ArrowLeft:[38,0],ArrowRight:[-38,0],ArrowUp:[0,38],ArrowDown:[0,-38]};if(m[e.key]&&canPan()){e.preventDefault();pan(...m[e.key]);}else if(mapIsFullscreen()&&['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/1.42:1.42);}});
let allPlaces=[],chosen=null,nameFrame=0,districtPaths=[];
const colors=['#ffc86b','#5ce1c3','#a8bdf5','#f8a5ae','#aee182','#dab5f3','#6bd7f8'];
function paintDistricts(){
 const svg=$('districtMap'),enabled=$('showDistricts').checked;
 svg.toggleAttribute('hidden',!enabled||!districtPaths.length);
 const note=$('overlayNote');note.hidden=!(enabled||$('showNames').checked||chosen);
 note.textContent=(lang==='es'?es:eu).overlayNote+($('showNames').checked&&z<2.6?(lang==='es'?' Acércate para ver las calles.':' Hurbildu kaleak ikusteko.'):'');
 if(!enabled||!geometry)return;
 const [w,h,iw,ih,dx,dy]=geometry;
 svg.style.width=iw+'px';svg.style.height=ih+'px';svg.style.transform='translate('+dx+'px,'+dy+'px)';
 const id=chosen?.[4]==='b'?chosen[1]:'';
 let selected=null;
 for(const [name,path] of districtPaths){const matches=name===id;path.classList.toggle('selected',matches);if(matches)selected=path;}
 const old=svg.querySelector('.selectedOutline');if(old)old.remove();
 if(selected){const outline=selected.cloneNode();outline.classList.add('selectedOutline');svg.append(outline,selected);}
}
fetch('city/barrios.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(rows=>{
 const ns='http://www.w3.org/2000/svg';
 for(const [euName,esName,shape,id] of rows){
  const p=document.createElementNS(ns,'path');p.setAttribute('d',shape);p.setAttribute('class','districtShape');
  p.style.setProperty('--district-color',colors[(id-1)%colors.length]);
  $('districtMap').appendChild(p);districtPaths.push([esName,p]);
 }
 queueNames();
}).catch(()=>{$('showDistricts').disabled=true;});

const placeQuery=$('placeQuery'),placeResults=$('placeResults');
const placeName=row=>row[lang==='es'?1:0];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function queueNames(){if(!nameFrame)nameFrame=requestAnimationFrame(()=>{nameFrame=0;paintNames();});}
function labelSize(half,angle,point=false){
 const r=angle*Math.PI/180;
 return [Math.abs(Math.cos(r))*half+Math.abs(Math.sin(r))*13,Math.abs(Math.sin(r))*half+Math.abs(Math.cos(r))*(point?15:13)];
}
const crowded=(boxes,x,y,rx,ry)=>boxes.some(([a,b,c,d])=>Math.abs(x-a)<rx+c+4&&Math.abs(y-b)<ry+d+4);
function paintNames(){
 paintDistricts();
 const g=$('mapNames');g.replaceChildren();const historicalBoxes=paintHistoricNames();
 const streetsOn=$('showNames').checked,districtsOn=$('showDistricts').checked;
 if(!geometry)return;
 const [w,h,iw,ih,dx,dy]=geometry;
 const occupied=[...historicalBoxes];let streetCount=0;
 const drawOne=(row,active=false)=>{
  const X=dx+iw*row[2],Y=dy+ih*row[3];
  const n=placeName(row),half=Math.min(116,n.length*(w<580?3.6:4.1)+9);
  const point=row[5]==='p',oriented=typeof row[5]==='number';
  if(row[4]==='s'&&!point&&!oriented&&!active)return;
  const angle=oriented?row[5]:0;
  const [rx,ry]=labelSize(half,angle,point), centerY=Y-(point?19:0);
  if(X<rx||X>w-rx||centerY<ry||centerY+ry>h-46)return;
  if(!active&&crowded(occupied,X,centerY,rx,ry))return;
  occupied.push([X,centerY,rx,ry]);
  const tag=document.createElement('span');tag.className='mapLabel'+(row[4]==='s'?' street':'')+(active?' active':'')+(point?' placePoint':oriented?' roadLabel':'');
  tag.textContent=n;tag.style.left=X+'px';tag.style.top=Y+'px';tag.style.setProperty('--bearing',angle+'deg');g.appendChild(tag);
  if(row[4]==='s')streetCount++;
 };
 if(chosen&&(!historicNameToggle.checked||!historicStreet?.anchor.every((v,i)=>Math.abs(v-chosen[2+i])<.001)))drawOne(chosen,true);
 const dist=row=>(row[2]-cx)**2+(row[3]-cy)**2;
 if(districtsOn)for(const n of allPlaces.filter(r=>r[4]==='b').sort((a,b)=>dist(a)-dist(b)))if(n!==chosen)drawOne(n);
 if(streetsOn&&z>=2.6)for(const r of allPlaces.filter(r=>r[4]==='s'&&r!==chosen).sort((a,b)=>dist(a)-dist(b))){if(streetCount>=11)break;drawOne(r);}
 if(osmReady)drawOsm(occupied,streetsOn);
}
const historicNameLayer=$('mapHistoricNames'),historicNameToggle=$('showHistoricNames'),historicStreetChooser=$('historicStreetChoice');
let historicStreet=null,streetNamesData=[],streetNamesRequest=null,streetNamesError=false;
const historicWords={
 es:{pick:'Selecciona una calle o plaza',wide:'Acércate para mostrar los nombres documentados. Pulsa una etiqueta o elige una calle para ver su historia.',zoom:'Pulsa un nombre en el mapa para compararlo. El texto sigue el eje de referencia actual; el punto sitúa la plaza. No son trazados históricos reconstruidos.',loading:'Cargando los nombres documentados…',fail:'No se han podido cargar los nombres históricos.',unknown:'Nombre de ese año no documentado',current:'Hoy',sheet:'Rótulo del plano'},
 eu:{pick:'Aukeratu kale edo plaza bat',wide:'Hurbildu dokumentatutako izenak ikusteko. Sakatu etiketa bat edo aukeratu kale bat haren historia ikusteko.',zoom:'Sakatu mapako izen bat alderatzeko. Testuak gaurko erreferentzia-ardatzari jarraitzen dio; puntuak plaza kokatzen du. Ez dira antzinako trazaduren berreraikuntzak.',loading:'Dokumentatutako izenak kargatzen…',fail:'Ezin izan dira izen historikoak kargatu.',unknown:'Urte horretako izena ez dago dokumentatuta',current:'Gaur',sheet:'Planoan ageri den izena'}
};
function periodName(row,date){
 const years=date.split('-').map(Number),start=years[0],end=years.length===1?start:Math.floor(start/100)*100+years[1];
 return row.names.find(([lo,hi])=>start>=lo&&end<=hi);
}
function getStreetNames(){
 if(streetNamesRequest)return streetNamesRequest;
 streetNamesError=false;
 return streetNamesRequest=fetch('city/street-history.json?v=ejes2').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(rows=>{streetNamesData=rows;queueNames();return rows;}).catch(()=>{streetNamesRequest=null;streetNamesError=true;queueNames();return [];});
}
function focusStreetName(row,center){
 historicStreet=row;historicStreetChooser.value=row?.id||'';
 if(row&&center){chosen=null;[cx,cy]=row.anchor;z=frame.clientWidth<600?12:8;draw();}
 else queueNames();
}
function renderStreetNamesPanel(){
 const on=historicNameToggle.checked,words=historicWords[lang];
 $('streetHistoryTools').hidden=!on;
 if(!on)return;
 const key=lang+':'+streetNamesData.length;
 if(historicStreetChooser.dataset.rendered!==key){
  historicStreetChooser.replaceChildren(new Option(words.pick,''),...streetNamesData.map(row=>new Option(row.now[lang],row.id)));
  historicStreetChooser.dataset.rendered=key;
 }
 historicStreetChooser.value=historicStreet?.id||'';
 $('historicStreetHint').textContent=streetNamesError?words.fail:!streetNamesData.length?words.loading:z<3?words.wide:words.zoom;
 $('streetHistoryDetail').hidden=!historicStreet;
 if(!historicStreet)return;
 const row=historicStreet, years=mode==='time'?[timeYear]:[sources.left,sources.right];
 const key2=[lang,row.id,...years].join(':');
 const list=$('historicStreetNames');
 if(list.dataset.rendered===key2)return;
 list.dataset.rendered=key2;list.replaceChildren();
 for(const d of new Set(years.concat('today'))){
  const name=d==='today'?null:periodName(row,d);
  const c=document.createElement('span'),tag=document.createElement('small');
  tag.textContent=d==='today'?words.current:d.replace('-', '–')+(name?.[3]?' · '+words.sheet:'');
  c.append(tag,document.createTextNode(d==='today'?row.now[lang]:name?.[2]||words.unknown));list.append(c);
 }
 $('historicStreetContext').textContent=row.caption[lang];
 const refs=$('historicStreetSources');refs.replaceChildren();
 for(const [caption,url] of row.refs){
  const a=document.createElement('a');a.textContent=caption;a.href=url;a.target='_blank';a.rel='noopener';refs.append(a);
 }
}
function paintHistoricNames(){
 renderStreetNamesPanel();
 const on=historicNameToggle.checked&&!previewOn&&geometry&&z>=3;
 const boxes=[],visible=new Set();
 if(on){
  const [w,h,iw,ih,dx,dy]=geometry;
  const split=w*Number(sep.value)/100;
  const ordered=[...streetNamesData].sort((a,b)=>a===historicStreet?-1:b===historicStreet?1:0);
  for(const row of ordered){
   const X=dx+iw*row.anchor[0],Y=dy+ih*row.anchor[1];
   const side=mode==='time'?'right':X<split?'left':'right';
   const d=mode==='time'?timeYear:sources[side],name=periodName(row,d);
   if(!name)continue; // do not put a current name on an undocumented date
   const point=row.kind==='point',angle=point?0:row.angle||0;
   const half=Math.min(121,name[2].length*(w<580?3.25:3.75)+10);
   const [rx,ry]=labelSize(half,angle,point),centerY=Y-(point?22:0);
   if(X<rx+4||X>w-rx-4||centerY<ry+4||centerY+ry>h-49)continue;
   if(crowded(boxes,X,centerY,rx,ry))continue;
   // The dot must remain at its recorded position. For a street, only
   // rotate around its geographic anchor; never slide the label off-axis.
   visible.add(row.id);boxes.push([X,centerY,rx,ry]);
   let tag=historicNameLayer.querySelector('[data-street="'+row.id+'"]');
   if(!tag){tag=document.createElement('button');tag.type='button';tag.className='historicName '+(point?'placePoint':'roadLabel');tag.dataset.street=row.id;
    tag.addEventListener('click',()=>{focusStreetName(row,false);historicStreetChooser.focus({preventScroll:true});$('streetHistoryTools').scrollIntoView({block:'nearest'});});historicNameLayer.append(tag);}
   tag.style.left=X+'px';tag.style.top=Y+'px';tag.style.setProperty('--bearing',angle+'deg');
   if(tag.textContent!==name[2])tag.textContent=name[2];
   tag.setAttribute('aria-label',name[2]+' · '+d);
   tag.setAttribute('aria-pressed',String(row===historicStreet));
   tag.dataset.side=side;
  }
 }
 for(const el of historicNameLayer.children)if(!visible.has(el.dataset.street))el.hidden=true;else el.hidden=false;
 return boxes;
}
historicStreetChooser.addEventListener('change',()=>focusStreetName(streetNamesData.find(row=>row.id===historicStreetChooser.value)||null,true));
historicNameToggle.addEventListener('change',()=>{
 if(historicNameToggle.checked)getStreetNames();
 queueNames();
});
const streetRequest=new URLSearchParams(location.search);
if(streetRequest.has('calle')){
 historicNameToggle.checked=true;
 getStreetNames().then(rows=>{
  const selected=rows.find(row=>row.id===streetRequest.get('calle'));if(!selected)return;
  for(const [side,key] of [['left','izq'],['right','der']]){
   const d=streetRequest.get(key);
   if(compareDates.includes(d)){$(side+'Date').value=d;applyDate(side,d);}
  }
  sep.value=58;compare();focusStreetName(selected,true);
 });
}
function scoreTexts(texts,q){
 let best=4;
 for(const raw of texts){
  if(!raw)continue;
  const n=normalize(raw);
  if(n===q)return 0;
  if(n.startsWith(q))best=Math.min(best,1);
  else if(n.split(/[\s·\-–/,()]+/).some(w=>w.startsWith(q)))best=Math.min(best,2);
  else if(n.includes(q))best=Math.min(best,3);
 }
 return best;
}
function results(force=false){
 const q=normalize(placeQuery.value);placeResults.replaceChildren();
 if(!q){placeResults.hidden=true;return [];}
 const hits=[];
 const kindText=lang==='es'?{story:'Historia',b:'Barrio',history:'Hito histórico',photo:'Foto de época',s:'Calle'}:{story:'Historia',b:'Auzoa',history:'Mugarria',photo:'Garaiko argazkia',s:'Kalea'};
 const kindOrder={story:0,b:1,history:2,photo:3,s:4};
 if(stories){
  for(const [key,st] of Object.entries(stories)){
   const s=scoreTexts([key,st.es.storyPin,st.eu.storyPin,st.es.storyHeading,st.eu.storyHeading,st.es.storyTag,st.eu.storyTag],q);
   if(s<4)hits.push({score:s,order:kindOrder.story,label:st[lang].storyPin,kind:kindText.story,cls:'kind-story',pick:()=>{placeQuery.value=st[lang].storyPin;placeResults.hidden=true;openStory(key,true);}});
  }
 }
 if(historyState.data){
  for(const phase of historyState.data.phases){
   if(phase.id==='desaparecida')continue;
   for(const feat of phase.features){
    const s=scoreTexts([feat.name.es,feat.name.eu,feat.period?.es,feat.period?.eu],q);
    if(s<4)hits.push({score:s,order:kindOrder.history,label:feat.name[lang],kind:kindText.history,cls:'kind-history',pick:()=>{
     placeQuery.value=feat.name[lang];placeResults.hidden=true;
     if(historyState.phase?.id!==phase.id)selectHistoryPhase(phase);
     historyState.category='all';showHistory(true,false);selectHistoryFeature(feat,true);
     $('placeState').textContent=(lang==='es'?'Hito seleccionado: ':'Mugarri hautatua: ')+feat.name[lang];
     frame.scrollIntoView({block:'nearest'});
    }});
   }
  }
 }
 if(typeof photoData!=='undefined'){
  for(const photo of photoData){
   const s=scoreTexts([photo.title.es,photo.title.eu,photo.group,photo.date?.es,photo.date?.eu],q);
   if(s<4)hits.push({score:s,order:kindOrder.photo,label:photo.title[lang],kind:kindText.photo,cls:'kind-photo',pick:()=>{
    placeQuery.value=photo.title[lang];placeResults.hidden=true;
    focusPhotoPlace(photo);openPhoto(photo,photoEra(photo));
   }});
  }
 }
 for(const row of allPlaces){
  const s=scoreTexts([row[0],row[1]],q);
  if(s<4)hits.push({score:s,order:kindOrder[row[4]]??4,label:placeName(row),kind:kindText[row[4]],cls:'',pick:()=>selectPlace(row)});
 }
 hits.sort((a,b)=>a.score-b.score||a.order-b.order||a.label.localeCompare(b.label,lang));
 const top=hits.slice(0,10);
 if(!top.length){const li=document.createElement('li');li.className='empty';li.textContent=lang==='es'?'No hay resultados en el mapa.':'Ez dago emaitzarik mapan.';placeResults.appendChild(li);}
 for(const item of top){
  const li=document.createElement('li'),b=document.createElement('button'),kind=document.createElement('small');
  b.type='button';b.textContent=item.label;kind.textContent=item.kind;if(item.cls)kind.className=item.cls;
  b.appendChild(kind);b.addEventListener('click',item.pick);li.appendChild(b);placeResults.appendChild(li);
 }
 placeResults.hidden=false;return top;
}
function selectPlace(row){
 chosen=row;cx=row[2];cy=row[3];z=row[4]==='b'?3.2:3.6;
 if(row[4]==='b')$('showDistricts').checked=true;placeQuery.value=placeName(row);placeResults.hidden=true;
 $('placeState').textContent=(lang==='es'?'Mapa centrado en ':'Mapa hemen zentratuta: ')+placeName(row);
 updateLayersBadge();draw();frame.focus({preventScroll:true});
}
function updateLayersBadge(){
 const btn=$('layersToggle');if(!btn)return;
 const count=['showDistricts','showNames','showHistoricNames','photoToggle','osmToggle'].filter(id=>$(id)?.checked).length;
 const base=(lang==='es'?es:eu).layersBtn;
 btn.textContent=count?base+' ('+count+')':base;
}
$('layersToggle')?.addEventListener('click',()=>{
 const panel=$('mapOverlays'),open=!panel.classList.contains('mobileOpen');
 panel.classList.toggle('mobileOpen',open);
 $('layersToggle').setAttribute('aria-expanded',String(open));
});
for(const id of ['showDistricts','showNames','showHistoricNames','photoToggle','osmToggle'])$(id)?.addEventListener('change',updateLayersBadge);
$('findPlace').addEventListener('submit',e=>{e.preventDefault();const hits=results(true);if(hits.length)hits[0].pick();});
placeQuery.addEventListener('input',()=>results());placeQuery.addEventListener('keydown',e=>{
 if(e.key==='Escape'){placeResults.hidden=true;}
 if(e.key==='ArrowDown'&&!placeResults.hidden){e.preventDefault();placeResults.querySelector('button')?.focus();}
});
placeResults.addEventListener('keydown',e=>{
 if(e.key==='Escape'){placeResults.hidden=true;placeQuery.focus();}
 const step=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;if(!step)return;
 e.preventDefault();const buttons=[...placeResults.querySelectorAll('button')],i=buttons.indexOf(document.activeElement)+step;
 if(i<0){placeQuery.focus();return;}buttons[i]?.focus();
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#findPlace'))placeResults.hidden=true;});
$('showNames').addEventListener('change',queueNames);
$('showDistricts').addEventListener('change',queueNames);
$('salburua').addEventListener('click',()=>{
 const row=allPlaces.find(r=>r[4]==='b'&&[r[0],r[1]].some(n=>normalize(n)==='salburua'));
 if(!row)return;
 switchMode('compare');timeOpened=false;for(const [side,d] of Object.entries({left:'2001',right:'2025'})){$(side+'Date').value=d;applyDate(side,d);}
 sep.value=51;compare();selectPlace(row);frame.scrollIntoView({block:'nearest'});
});
$('salburua').disabled=true;
fetch('city/places.json?v=ejes2').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(rows=>{allPlaces=rows;$('salburua').disabled=false;if(placeQuery.value)results();queueNames();}).catch(()=>{ $('salburua').hidden=true;$('showNames').disabled=true;});
// A second detail level from the official service, only for the visible area.
const liveLayers={"1932":174,"1945-46":0,"1956-57":1,"1958":181,"1968":104,"1977-78":3,"1984-85":5,"1989":182,"1991":8,"1995":184,"1998":10,"2001":11,"2002":12,"2004":13,"2005":14,"2006":16,"2007":17,"2008":18,"2009":50,"2010":52,"2011":54,"2012":56,"2013":58,"2014":60,"2015":62,"2016":64,"2017":79,"2018":82,"2019":110,"2020":118,"2021":121,"2022":135,"2023":178,"2024":186,"2025":189,"2008-09":90};
const urbanFocus={"2005":{"id":128,"cells":["00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000011111111111111100000000","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00011111111111111111111111111111111111111111111110","00000000000000000000000000000000000000000000011110","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000","00000000000000000000000000000000000000000000000000"]},"2008-09":{"id":90,"cells":["11110000000000000000000000000000011111111111000000","11110000011111000000000000000000011111111100000000","11110000011111000000000000000000011111111100000000","11110000011111100000000000000000011111111100000000","11100000011111111000000000000000011111100000000000","10000000011111111111111111111111111111100000111111","00000000011111111111111111111111111111100000111111","00000000000011111111111111111111111111100000111111","00000000000011111111111111111111111111100000111111","00000000000111111111111111111111111111100000111111","00001111111111111111111111111111111111100000111111","00011111111111111111111111111111111111100000111111","00011111111111111111111111111111111111110000111111","00011111111111111111111111111111111111100000111111","00011111111111111111111111111111111111100000111111","00011111111111111111111111111111111111100000111111","11111111111111111111111111111111111111100000000000","11111111111111111111111111111111111111110000000000","11111111111111111111111111111111111111110000000000","11111111111111111111111111111111111111110000111111","11111111111111111111111111111111111111110100111111","11111111111111111111111111111111111111111100111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111110","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","11111111111111111111111111111111111111001111111111","00000000000000000000000000000000000000000000000000","11111111111111111111111111111111111110001111111111","11111111111111111111111111111111111100001111111111","11111111111111111111111111111111111100001111111111","11111111111111111111111111111111111000001111111111","11111111111111111111111111111111111000001111111111","11100111111111111111111111111111111000000000111111","00000111111111111111111111111111111000000000111111","00000111111111111111111111111111111000000000111111","00000111111111111111111111111111111000000000000000","00001111111111111111111111111111111000000000000000","00001111111111111111111111111111111000000000000000","00001111111111111111111111111111110000000000000000","00001111111111111111111111111111110000000000000000"]},"2017":{"id":74,"cells":["11111100000000000000000000000000000011111100000000","11111100001111111000011111111111000011111100000000","11111100001111111000011111111111000011111100000000","11111100001111111111111111111111111111111100000000","11111100001111111111111111111111111111111100000000","11000000000000000011111111111111111111100000000000","11000000000000000011111111111111111111100001111111","11000000000000000011111111111111111111100001110000","11000001111110000011111100000111111111100000000000","11000001111110000011111100000111111111100000000000","00000001111110000011111100000111111111100000000000","00011111111111111111111111111111111111100000000111","00011111111111111111111111111111111111100000000111","00000001111111111111111111111111111111111111111111","00000001111111111111111111111111111111111111111111","00000001111111111111111111111111111111111100000000","11111111111111111111111111111111111111111100000000","11111111111111111111111111111111111111111100000000","11111111111111111111111111111111111111100000000000","11111111111111111111111111111111111111100000000111","11111111111111111111111111111111111000000000000111","11111111111111111111111111111111111000000001111111","11111111111111111111111111111111111000000001111111","11111111111111111111111111111111111000000001110000","11111111111111111111111111111111111111111111110000","11111111111111111111111111111111111111111100000000","11111111111111111111111111111111111111111100000000","11111111111111111111111111111111111111111100000000","11000001111111111111111111111111111111111100000000","11000001111111111111111111111111111111111111111111","11000001111111111111111111111111111111111111111111","11111111111111111111111111111111111111111111111111","01111111111111111111111111111111111111111111111111","11111111111111111111111111111111111000000001111111","11111111111111111111111111111111111000000001111111","11111111111111111111111111111111111000000001111111","00000000000000000000000000000000000000000000000000","11111111111111111111111111111111111000001111111111","00000001110000000000011100000111111000000000000000","00000001110000000000011100000111111111100000000000","00000001110000000000011100000111111111100000000000","00000000000000000000011100000000111111100000000000","00000000001111111111111100000000111111100000000000","00000000001111111111100000000000111000000000000000","00000000001111111111100000000111111000000001111111","00000000001111111111100000000111111000000001111111","00000000001111111111100000000000111000000000000000","00000001111111111111100000000000111000000000000000","00000001111111111111100000000000111000000000000000","00000001110000000000000000000000000000000000000111"]}};
const b3857=[-303568.25139325694,5283233.975546054,-290877.8294428238,5295561.814012188];
const extra={left:{},right:{}};
// GeoAraba 1998 (2026 reedition). EPSG:3857 WMTS tiles, heights from the same
// projected canvas as the other aerial layers. The local mosaic stays underneath.
const geoArabaTiles={left:new Map(),right:new Map()};
const wmtsAtlas={'1998':'ortofoto_1998','1970':'topografikoa5000_1970'};
const historicalPlanDetail={"2003":{"bounds": [0.0021875, 0.03859762, 0.98875, 0.99067224], "asset": "city/plans/2003-quinquenal-detail.webp"},"1972":{"bounds":[0.37258425, 0.46900469, 0.49377802, 0.56683206],"asset":"city/plans/1972-casco-detail.webp"},"1886":{"bounds":[0.282343229757722,0.34221403330340666,0.6481681415469864,0.7746673047514945],"asset":"city/plans/1886-detail.webp"},"1918":{"bounds":[0.37515960733908715,0.39327161351380885,0.5615525224666355,0.6579562864096593],"asset":"city/plans/1918-detail.webp"},"1848":{"bounds":[0.39085217710165543,0.442990583263256,0.5547142908438624,0.6254145030213516],"asset":"city/plans/1848-detail.webp"}};
const wmtsOrigin=20037508.342787;
function drawAraba(side,layer,[w,h,iw,ih,x,y]){
 const deck=geoArabaTiles[side];
 for(const item of deck.values()){
  if(item.failed)continue;
  const [u,v,u2,v2]=item.bounds;
  Object.assign(item.im.style,{left:(x+u*iw)+'px',top:(y+v*ih)+'px',width:((u2-u)*iw+.25)+'px',height:((v2-v)*ih+.25)+'px'});
  if(item.im.parentNode!==layer)layer.appendChild(item.im);
 }
}
function loadAraba(side,bbox,visiblePx,year){
 const deck=geoArabaTiles[side],density=clamp(window.devicePixelRatio||1,1.35,2);
 const cell=(bbox[2]-bbox[0])/Math.max(1,visiblePx*density);
 let level=clamp(Math.ceil(Math.log2(wmtsOrigin/128/cell)),15,19),span,i0,i1,j0,j1;
 for(;;){
  span=2*wmtsOrigin/(2**level);
  i0=Math.floor((bbox[0]+wmtsOrigin)/span);i1=Math.ceil((bbox[2]+wmtsOrigin)/span);
  j0=Math.floor((wmtsOrigin-bbox[3])/span);j1=Math.ceil((wmtsOrigin-bbox[1])/span);
  if(level<=15||(i1-i0)*(j1-j0)<=48)break;
  level--;
 }
 const [a,b,c,d]=b3857,keep=new Set();
 for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
  const key=level+'/'+j+'/'+i;keep.add(key);
  if(deck.has(key))continue;
  const left=i*span-wmtsOrigin,top=wmtsOrigin-j*span;
  const bounds=[(left-a)/(c-a),(d-top)/(d-b),(left+span-a)/(c-a),(d-top+span)/(d-b)];
  const im=new Image();im.alt='';im.decoding='async';im.referrerPolicy='no-referrer';im.style.visibility='hidden';
  im.onload=()=>{im.style.visibility='visible';};
  const entry={im,bounds,failed:false};
  im.onerror=()=>{entry.failed=true;im.remove();};
  im.src='https://geo.araba.eus/wmts/'+wmtsAtlas[year]+'/default/epsg3857/'+key+'.jpeg';
  deck.set(key,entry);
 }
 for(const [key,item] of deck)if(!keep.has(key)){item.im.remove();deck.delete(key);}
 renderExtra();
}
function urbanCovers(data,u,v,u2,v2){
 if(!data)return false;
 for(let j=Math.floor(v*50);j<Math.ceil(v2*50);j++)
  for(let i=Math.floor(u*50);i<Math.ceil(u2*50);i++)
   if(data.cells[j]?.[i]!=='1')return false;
 return true;
}
const forSide=(side,prefix)=>$(prefix+(side==='left'?'Left':'Right'));
function renderExtra(){
 if(!geometry)return;
 const [w,h,iw,ih,x,y]=geometry;
 for(const side of ['left','right']){
  const box=extra[side],frame=forSide(side,'focus');
  if(previewOn||z<focusZoom||mode==='time'&&side==='left'){frame.replaceChildren();continue;}
  if(Object.hasOwn(wmtsAtlas,sources[side])){
   if(frame.firstChild&&!frame.firstChild.src?.startsWith('https://geo.araba.eus/'))frame.replaceChildren();
   drawAraba(side,frame,geometry);continue;
  }
  if(box.year!==sources[side]){frame.replaceChildren();continue;}
  if(box.image&&box.bounds){
   if(!frame.contains(box.image))frame.replaceChildren(box.image);
   const [u,v,u2,v2]=box.bounds;
   Object.assign(box.image.style,{left:(x+u*iw)+'px',top:(y+v*ih)+'px',width:((u2-u)*iw)+'px',height:((v2-v)*ih)+'px'});
  }
 }
}
function scheduleExtra(){
 clearTimeout(extraTimer);
 if(!previewOn&&z>=focusZoom)extraTimer=setTimeout(loadExtra,300);
}
function loadExtra(){
 if(!geometry||previewOn||z<focusZoom)return;
 const [w,h,iw,ih,x,y]=geometry;
 const split=w*Number(sep.value)/100;
 for(const side of ['left','right']){
  const year=sources[side],defaultId=liveLayers[year];
  const localPlan=historicalPlanDetail[year];
  if((defaultId===undefined&&!Object.hasOwn(wmtsAtlas,year)&&!localPlan)||mode==='time'&&side==='left')continue;
  if(localPlan){
   const box=extra[side],key=year+'/detail';
   if(box.key!==key){
    box.key=key;
    const im=new Image();im.alt='';im.decoding='async';
    im.onload=()=>{
     if(box.key!==key||sources[side]!==year)return;
     box.year=year;box.image=im;box.bounds=localPlan.bounds;renderExtra();
    };
    im.onerror=()=>{if(box.key===key)box.key='';};
    im.src=localPlan.asset;
   }
   continue;
  }
  const min=mode==='time'||side==='left'?0:split,max=mode==='time'||side==='right'?w:split;
  const u=clamp((min-x)/iw,0,1),v=clamp(-y/ih,0,1),u2=clamp((max-x)/iw,0,1),v2=clamp((h-y)/ih,0,1);
  if((u2-u)*iw<36||(v2-v)*ih<36)continue;
  const [a,b,c,d]=b3857;
  const bbox=[a+(c-a)*u,d-(d-b)*v2,a+(c-a)*u2,d-(d-b)*v];
  if(Object.hasOwn(wmtsAtlas,year)){loadAraba(side,bbox,(u2-u)*iw,year);continue;}
  const urban=urbanFocus[year], covered=urbanCovers(urban,u,v,u2,v2);
  if(year==='2008-09'&&!covered){extra[side]={};renderExtra();continue;}
  const id=covered?urban.id:defaultId;
  const box=extra[side];
  const key=[year,id,u.toFixed(5),v.toFixed(5),u2.toFixed(5),v2.toFixed(5)].join('/');
  if(box.key===key)continue;
  box.key=key;
  const density=clamp(window.devicePixelRatio||1,1.65,2.4);
  const limit=frame.clientWidth<700?1850:2560;
  const width=Math.round(clamp((u2-u)*iw*density,120,limit));
  const height=Math.round(width*(bbox[3]-bbox[1])/(bbox[2]-bbox[0]));
  const shrink=Math.min(1,limit/height);
  const qs=new URLSearchParams({bbox:bbox.join(','),bboxSR:'3857',imageSR:'3857',size:Math.round(width*shrink)+','+Math.round(height*shrink),format:'jpg',compressionQuality:'94',f:'image',layers:'show:'+id});
  const im=new Image();im.alt='';im.decoding='async';im.referrerPolicy='no-referrer';
  im.onerror=()=>{if(box.key===key)box.key='';};
  im.onload=()=>{
   if(box.key!==key||sources[side]!==year||z<focusZoom)return;
   box.year=year;box.image=im;box.bounds=[u,v,u2,v2];renderExtra();
  };
  im.src='https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export?'+qs.toString();
 }
}
let stories=null,storyIsOpen=false,storyKey='catedral-nueva';
const storyKeys=['storyPin','storyTag','storyHeading','oldCaption','newCaption','storyIntro','storyClue','storyCompare','storyArchive','storyGeo','storyCity','storyCredit','fotoOld','fotoNew'];
const storyNodes=[...document.querySelectorAll('#storyPanel [data-l]')];
const storyPhotos=[...document.querySelectorAll('.storyPair img')];
const storyMarkers=[...document.querySelectorAll('.storyMarker')];
const storyPicks=[...document.querySelectorAll('[data-story-pick]')];
function renderStory(){
 const data=stories?.[storyKey];if(!data)return;
 const t=data[lang];
 for(const el of storyNodes){const k=el.dataset.l;if(t[k]!==undefined)el.textContent=t[k];}
 for(const [i,img] of storyPhotos.entries()){
  const file='city/'+data.assets[i];if(img.getAttribute('src')!==file)img.src=file;
  img.alt=t[i?'fotoNew':'fotoOld'];img.width=storyKey==='trenico'?381:840;img.height=storyKey==='trenico'?297:620;
 }
 $('storyYearOld').textContent=data.years[0];$('storyYearNew').textContent=data.years[1];
 $('storyArchive').href=data.links[0];$('storyGeo').href=Array.isArray(data.links[1])?data.links[1][lang==='es'?0:1]:data.links[1];$('storyCity').href=data.links[2];
 for(const pin of storyMarkers){const name=stories[pin.dataset.placeStory][lang].storyPin;pin.textContent=name;pin.setAttribute('aria-label',name);}
 for(const b of storyPicks)b.setAttribute('aria-pressed',String(b.dataset.storyPick===storyKey));
}
function drawStory(){
 const trace=$('storyTrace');
 if(!geometry||!stories||!storyIsOpen){trace.toggleAttribute('hidden',true);storyMarkers.forEach(pin=>pin.hidden=true);return;}
 const [w,h,iw,ih,x,y]=geometry;
 trace.toggleAttribute('hidden',storyKey!=='trenico');
 trace.style.width=iw+'px';trace.style.height=ih+'px';trace.style.transform='translate('+x+'px,'+y+'px)';
 for(const pin of storyMarkers){
  const k=pin.dataset.placeStory,item=stories[k],selected=k===storyKey;
  const px=x+item.anchor[0]*iw,py=y+item.anchor[1]*ih;
  pin.hidden=px<(selected?65:15)||px>w-(selected?65:15)||py<(selected?72:15)||py>h-15;
  pin.style.left=px+'px';pin.style.top=py+'px';
  if(selected)pin.setAttribute('aria-current','true');else pin.removeAttribute('aria-current');
 }
}
function showPanel(scroll){
 $('storyPanel').hidden=false;
 $('storyOpen').setAttribute('aria-expanded','true');
 if(scroll){
  const show=()=>{$('storyPanel').scrollIntoView({block:'start'});$('storyHeading').focus({preventScroll:true});};
  if(mapIsFullscreen())closeMapFullscreen().then(show).catch(show);
  else show();
 }
}
function compareStory(scroll){
 const data=stories?.[storyKey];if(!data)return;
 storyIsOpen=true;chosen=null;switchMode('compare');
 for(const [side,d] of Object.entries({left:data.years[0],right:data.years[1]})){$(side+'Date').value=d;applyDate(side,d);}
 sep.value=55;compare();cx=data.anchor[0];cy=data.anchor[1];z=4.3;draw();
 if(scroll){frame.focus({preventScroll:true});atlasCard.scrollIntoView({block:'start'});}
}
function openStory(key,scroll){
 if(!stories?.[key])return;
 if(historyState.open)showHistory(false);storyKey=key;renderStory();compareStory(false);showPanel(scroll);
}
$('storyOpen').disabled=true;
$('storyOpen').addEventListener('click',()=>openStory(storyKey,true));
for(const marker of storyMarkers)marker.addEventListener('click',()=>openStory(marker.dataset.placeStory,true));
for(const choice of storyPicks)choice.addEventListener('click',()=>openStory(choice.dataset.storyPick,false));
$('storyCompare').addEventListener('click',()=>compareStory(true));
$('storyClose').addEventListener('click',()=>{
 storyIsOpen=false;$('storyPanel').hidden=true;$('storyOpen').setAttribute('aria-expanded','false');
 drawStory();$('storyOpen').focus({preventScroll:true});atlasCard.scrollIntoView({block:'start'});
});
const readStoryFile=url=>fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
const histWords={
 es:{lostToggle:'Gasteiz desaparecida',lostCompare:'Comparar',toggle:'Capas de historia',phase:'Fase histórica',center:'Centrar fase',items:'Lugares y calles',goto:'Ver en el mapa',source:'Consultar fuente',street:'Eje del callejero actual',point:'Lugar de referencia',approx:'Ubicación aproximada',area:'Área orientativa, no es un límite histórico',legend:'La capa no cambia el año de la foto. Las líneas siguen calles actuales vinculadas a la fase; no reconstruyen su anchura ni su trazado exacto.',unavailable:'La capa histórica no se pudo cargar.',geometry:'Ejes de calles actuales adaptados del Callejero de Euskadi. Eusko Jaurlaritza / Gobierno Vasco.',categoryLabel:'Tipo de lugar',read:'Leer ficha',look:'En qué fijarte:',link:'Enlace a esta ficha',poiCredit:'Puntos patrimoniales adaptados de los datos turísticos. Eusko Jaurlaritza / Gobierno Vasco.',count:'lugares',cats:{all:'Todos',iglesias:'Iglesias',plazas:'Plazas',calles:'Calles',palacios:'Casas y palacios',barrios:'Barrios',sitios:'Otros hitos'}},
 eu:{lostToggle:'Gasteiz desagertua',lostCompare:'Alderatu',toggle:'Historia-geruzak',phase:'Garai historikoa',center:'Garaia erdiratu',items:'Lekuak eta kaleak',goto:'Mapan ikusi',source:'Iturria kontsultatu',street:'Gaur egungo kale-ardatza',point:'Erreferentzia-lekua',approx:'Gutxi gorabeherako kokapena',area:'Eremu orientagarria, ez muga historikoa',legend:'Geruzak ez du argazkiaren urtea aldatzen. Marrek garai horri lotutako gaurko kaleak erakusten dituzte; ez dute haien zabalera edo trazadura historiko zehatza berreraikitzen.',unavailable:'Ezin izan da historia-geruza kargatu.',geometry:'Gaur egungo kale-ardatzak Euskadiko kale-izendegitik egokitu dira. Eusko Jaurlaritza / Gobierno Vasco.',categoryLabel:'Leku mota',read:'Irakurri fitxa',look:'Zeri begiratu:',link:'Fitxaren esteka',poiCredit:'Ondare-puntuak turismo-datuetatik egokituta. Eusko Jaurlaritza / Gobierno Vasco.',count:'leku',cats:{all:'Guztiak',iglesias:'Elizak',plazas:'Plazak',calles:'Kaleak',palacios:'Etxeak eta jauregiak',barrios:'Auzoak',sitios:'Beste mugarri batzuk'}}
};
const historyState={data:null,open:false,phase:null,feature:null,category:"all",markers:[],shapes:[]};
const histSvg=$('historyGeometry'),histPins=$('historyMarkers'),histPick=$('historyPhase'),histFeatures=$('historyFeatures'),histCategory=$('historyCategory');
const nsSvg='http://www.w3.org/2000/svg';
function histButton(text,fn){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b;
}
function historyWords(){
 const words=histWords[lang];
 for(const elem of document.querySelectorAll('[data-hist-label]'))elem.textContent=words[elem.dataset.histLabel];
 if(historyState.data)renderHistoryUI();
}
function showHistoricFeature(f){return historyState.category==='all'||historyState.category===f.category;}
function historyLink(){
 const item=historyState.feature,phase=historyState.phase;
 if(!item||!phase)return;
 const q=new URLSearchParams({fase:phase.id,lugar:item.id});
 if(mode==='time')q.set('base',timeYear);else{q.set('izq',sources.left);q.set('der',sources.right);}
 $('historyLink').href='mapa.html?'+q;
}
function renderHistoryUI(){
 if(!historyState.data)return;
 const phase=historyState.phase, item=historyState.feature, words=histWords[lang];
 if(histPick.options.length!==historyState.data.phases.length||histPick.dataset.language!==lang){
  histPick.replaceChildren(...historyState.data.phases.map(p=>new Option(p.name[lang],p.id)));
  histPick.dataset.language=lang;
 }
 histPick.value=phase.id;
 const optionsKey=phase.id+'-'+lang;
 if(histCategory.dataset.optionsKey!==optionsKey){
  const count=group=>phase.features.filter(f=>f.category===group).length;
  histCategory.replaceChildren(...Object.entries(words.cats).filter(([k])=>k==='all'||count(k)).map(([k,label])=>new Option(label+' · '+(k==='all'?phase.features.length:count(k)),k)));
  histCategory.dataset.optionsKey=optionsKey;
 }
 histCategory.value=historyState.category;
 $('historyCount').textContent=phase.features.filter(showHistoricFeature).length+' '+words.count;
 historyLink();
 const pilot=phase.id==='desaparecida';
 $('lostBuildings').setAttribute('aria-expanded',String(pilot&&historyState.open));
 $('lostCompare').hidden=!pilot;
 if(pilot)$('lostCompare').textContent=words.lostCompare+' · '+item.compare.map(dateLabel).join(' / ');
 $('historyDate').textContent=phase.date[lang];
 $('historyHeading').textContent=phase.name[lang];
 $('historyIntro').textContent=phase.desc[lang];
 $('historyFeatureName').textContent=item.name[lang];
 $('historyFeatureDesc').textContent=item.desc[lang];
 $('historyKind').textContent=item.period[lang]+' · '+words[item.kind];
 $('historyFeatureContext').textContent=item.context[lang];
 $('historyFeatureLook').textContent=item.look[lang];
 const [url,title]=historyState.data.sources[item.source];
 $('historySource').href=url;$('historySource').textContent=title[lang];
 const extra=$('historySource2');
 extra.hidden=!item.source2;
 if(item.source2){const [x,v]=historyState.data.sources[item.source2];extra.href=x;extra.textContent=v[lang];}
 else{extra.removeAttribute('href');extra.textContent='';}
 const hp=$('historyPhotos');
 if(hp){
  const linked=(featurePhotos[item.id]||[]).map(id=>typeof photoData!=='undefined'&&photoData.find(p=>p.id===id)).filter(Boolean);
  hp.hidden=!linked.length;
  hp.replaceChildren();
  if(linked.length){
   const lbl=document.createElement('span');lbl.className='historyPhotosLabel';
   lbl.textContent=lang==='es'?(linked.length>1?'Fotos de época:':'Foto de época:'):(linked.length>1?'Garaiko argazkiak:':'Garaiko argazkia:');
   hp.append(lbl);
   for(const ph of linked){
    const btn=document.createElement('button');btn.type='button';btn.className='historyPhotoBtn';
    btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h4l2-2h4l2 2h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>';
    const txt=document.createElement('span');txt.textContent=ph.title[lang]+(ph.years?' ('+(ph.years[0]===ph.years[1]?ph.years[0]:ph.years[0]+'–'+ph.years[1])+')':'');
    btn.append(txt);
    btn.addEventListener('click',()=>openPhoto(ph,photoEra(ph)));
    hp.append(btn);
   }
  }
 }
 for(const b of histFeatures.querySelectorAll('button')){
  const f=phase.features.find(x=>x.id===b.dataset.feature);
  b.hidden=!showHistoricFeature(f);b.textContent=f.name[lang];b.setAttribute('aria-pressed',String(f.id===item.id));
 }
 for(const [f,b] of historyState.markers){
  const name=f.name[lang];b.setAttribute('aria-label',name);b.title=name;
  b.setAttribute('aria-pressed',String(f.id===item.id));b.firstElementChild.textContent=name;
 }
 for(const [f,group] of historyState.shapes){group.toggleAttribute('hidden',!showHistoricFeature(f));group.classList.toggle('historySelected',f.id===item.id);}
 drawHistory();
}
const featurePhotos={
 'plaza-santa-maria':['santa-maria'],'catedral-vieja':['santa-maria'],
 'provincia':['provincia-1925'],'portalon':['portalon-1955'],
 'correria':['correria-14','portalon-1955'],'florida':['florida-quiosco-1909','florida-quiosco'],
 'plaza-nueva':['plaza-nueva'],'virgen-blanca':['virgen-blanca','prado'],
 'dato':['dato-1911','dato-1958','florida-dato'],'estacion':['estacion','andenes-estacion-norte-1951-59'],
 'playa-y-piscinas-gamarra':['gamarra-1964'],'abetxuko':['abetxuko-panorama'],
 'plaza-fueros':['abastos-fachada-1963','abastos-lateral-1963','correos-abastos'],
 'general-alava-prolongacion-1959':['general-alava-antes','general-alava-fuente'],
 'zaramaga':['zaramaga-primera-piedra'],'iglesia-san-cristobal-1935':['san-cristobal-jardines'],
 'judimendi-parque-memoria':['judimendi-monolito-1959','judimendi-campa-1959','judimendi-polvorin-1972'],
 'fronton-vitoriano-san-prudencio':['fronton-vitoriano-cubierta-1961','fronton-vitoriano-renovado-1962'],
 'santa-barbara':['mercado-santa-barbara-1973'],'vitoria-ciudad':['arana-trenico-barreras-1960','arana-trenico-calle-1960'],
 'antigua-prision-provincial-paz-postas':['calle-mercado-carcel-1909'],
 'puente-ferroviario-portal-castilla':['castilla-inundacion-acceso-1960','castilla-inundacion-bajo-puente-1960'],
 'escuela-artes-actual':['artes-oficios-primera-piedra-1919'],
 'estadio-mendizorrotza':['mendizorrotza-grada-1950-59','mendizorrotza-torreta-radio-1962'],
 'estacion-autobuses-calle-francia':['verastegui-estacion-nieve-1960'],
 'fuente-parque-el-mineral':['el-mineral-fuente-1970'],
 'parque-el-prado':['prado-capilla-arboles-1940-60','prado-capilla-casa-1940-60'],
 'capilla-prado-sagrada-familia':['prado-capilla-arboles-1940-60','prado-capilla-casa-1940-60'],
 'capilla-cristo-san-ildefonso-1845':['san-vicente-paul-capilla-1940-60'],
 'hospicio-san-prudencio':['san-vicente-paul-capilla-1940-60'],
 'puente-historico-gobeo':['gobeo-puente-san-pedro-1940-60'],
 'iglesia-san-pedro-gobeo':['gobeo-san-pedro-inmaculada-1940-60','gobeo-puente-san-pedro-1940-60'],
 'iglesia-purificacion-lopidana':['lopidana-iglesia-exterior-1940-60','lopidana-portada-1940-60'],
 'iglesia-natividad-arkaia':['arkaia-portada-romanica-1940-60','arkaia-capitel-romanico-1940-60'],
 'palacio-diaz-arcaya-ajuria-arkaia':['arkaia-palacio-escudo-1940-60'],
 'iglesia-san-martin-otazu':['otazu-vista-pueblo-1978','otazu-portada-san-martin-1940-60'],
 'crucero-otazu-1636':['otazu-crucero-1940-60']
};
function drawHistory(){
 const open=historyState.open&&geometry;
 histSvg.hidden=!open;histSvg.toggleAttribute('hidden',!open);histPins.hidden=!open;
 if(!open)return;
 const [w,h,iw,ih,x,y]=geometry;
 Object.assign(histSvg.style,{width:iw+'px',height:ih+'px',transform:'translate('+x+'px,'+y+'px)'});
 const active=historyState.feature;
 for(const [f,b] of historyState.markers){
  const px=x+iw*f.anchor[0],py=y+ih*f.anchor[1], picked=active.id===f.id;
  b.hidden=!showHistoricFeature(f)||px<14||px>w-14||py<30||py>h-15;
  b.classList.toggle('historySelected',picked);
  b.classList.toggle('historyLabelLeft',px>w*.63);
  b.style.transform='translate('+px+'px,'+py+'px)';
 }
}
function selectHistoryFeature(f,center=false){
 historyState.feature=f;
 renderHistoryUI();
 if(center)centerHistory(f);
}
function centerHistory(feature=null){
 const phase=historyState.phase;
 [cx,cy]=feature?feature.anchor:phase.center;
 const rural=feature&&Math.hypot(feature.anchor[0]-.475,feature.anchor[1]-.545)>.12;
 const baseZoom=rural?clamp(phase.zoom,5.5,8.5):phase.zoom;
 const factor=frame.clientWidth<560&&baseZoom>5?1.15:1;
 z=clamp(baseZoom*factor,1,maxZoom());
 draw();
}
function selectHistoryPhase(phase){
 const hs=historyState;
 hs.phase=phase;hs.feature=phase.features[0];hs.category='all';hs.markers=[];hs.shapes=[];
 histPins.replaceChildren();histSvg.replaceChildren();histFeatures.replaceChildren();
 const choices=document.createDocumentFragment();
 for(const f of phase.features){
  const b=histButton(f.name[lang],()=>selectHistoryFeature(f,true));
  b.dataset.feature=f.id;choices.appendChild(b);
  const marker=histButton('',()=>selectHistoryFeature(f));marker.className='historyMarker history-'+f.kind+' hist-cat-'+f.category;
  marker.appendChild(document.createElement('span'));marker.setAttribute('aria-controls','historyDetail');histPins.appendChild(marker);hs.markers.push([f,marker]);
  if(f.path||f.kind==='area'){
   const g=document.createElementNS(nsSvg,'g');g.classList.add('historyShape','history-'+f.kind);
   if(f.path){
    for(const cl of ['historyHalo','historyLine']){
     const p=document.createElementNS(nsSvg,'path');p.setAttribute('d',f.path);p.setAttribute('class',cl);g.appendChild(p);
    }
   }else{
    const circle=document.createElementNS(nsSvg,'ellipse');circle.setAttribute('cx',f.anchor[0]*1000);circle.setAttribute('cy',f.anchor[1]*1000);
    circle.setAttribute('rx','6.6');circle.setAttribute('ry','6.8');g.appendChild(circle);
   }
   histSvg.appendChild(g);hs.shapes.push([f,g]);
  }
 }
 histFeatures.appendChild(choices);renderHistoryUI();
}
function showHistory(open,go=false){
 historyState.open=open;
 $('lostBuildings').setAttribute('aria-expanded',String(open&&historyState.phase?.id==='desaparecida'));
 $('historyToolbar').hidden=!open;$('historyDetail').hidden=!open;
 $('historyToggle').setAttribute('aria-expanded',String(open));
 if(open){
  if(storyIsOpen){storyIsOpen=false;$('storyPanel').hidden=true;$('storyOpen').setAttribute('aria-expanded','false');drawStory();}
  if(go)centerHistory();
 }
 drawHistory();
}
const lostIds=[
 ['convento-san-francisco-restos','1888'],
 ['plaza-fueros','1958'],
 ['alhondiga-municipal-1904','1956-57'],
 ['fabrica-ajuria','1970'],
 ['fabrica-aranzabal','1970']
];
function lostPhase(data){
 const all=data.phases.flatMap(p=>p.features);
 return {id:'desaparecida',name:{es:'Gasteiz desaparecida · piloto',eu:'Gasteiz desagertua · pilotua'},
 date:{es:'5 ejemplos · siglos XIX–XX',eu:'5 adibide · XIX–XX. mendeak'},
 desc:{es:'Cinco emplazamientos para explorar la ciudad que ya no existe. Selecciona una marca y compara el antes y el después. Las marcas son referencias, no perímetros históricos; inventario piloto pendiente de revisión documental completa.',eu:'Jada existitzen ez den hiria aztertzeko bost kokaleku. Aukeratu marka bat eta alderatu lehen eta orain. Markak erreferentziak dira, ez perimetro historikoak; inbentario pilotuaren dokumentazioa osorik berrikusteko dago.'},
 center:[.445,.572],zoom:5.5,
 features:lostIds.map(([id,year])=>{const f=all.find(f=>f.id===id);return f&&{...f,compare:[year,'2025'],...(id==='plaza-fueros'?{name:{es:'Antigua Plaza de Abastos',eu:'Hornidura-merkatu zaharra'},kind:'approx'}:{})};}).filter(Boolean)};
}
function compareLost(){
 const f=historyState.feature;
 if(!f?.compare)return;
 switchMode('compare');
 for(const [side,y] of Object.entries({left:f.compare[0],right:f.compare[1]})){$(side+'Date').value=y;applyDate(side,y);}
 sep.value=50;compare();centerHistory(f);
 z=clamp(frame.clientWidth<600?16:12,1,maxZoom());draw();
}
$('lostBuildings').addEventListener('click',()=>{
 if(historyState.open&&historyState.phase.id==='desaparecida'){showHistory(false);return;}
 const p=historyState.data.phases.find(p=>p.id==='desaparecida');
 if(p){selectHistoryPhase(p);showHistory(true,true);}
});
$('lostCompare').addEventListener('click',compareLost);
$('historyToggle').disabled=true;
$('historyToggle').addEventListener('click',()=>showHistory(!historyState.open,!historyState.open&&z<=3));
histPick.addEventListener('change',()=>{const p=historyState.data.phases.find(f=>f.id===histPick.value);if(p)selectHistoryPhase(p);});
histCategory.addEventListener('change',()=>{
 historyState.category=histCategory.value;
 if(!showHistoricFeature(historyState.feature))historyState.feature=historyState.phase.features.find(showHistoricFeature);
 renderHistoryUI();
});
$('historyRead').addEventListener('click',()=>{
 $('historyFeatureName').scrollIntoView({block:'nearest'});
 $('historyFeatureName').focus({preventScroll:true});
});
$('historyCenter').addEventListener('click',()=>centerHistory());
$('historyGo').addEventListener('click',()=>{centerHistory(historyState.feature);frame.focus({preventScroll:true});});
readStoryFile('city/history-layers.json').then(data=>{
 data.phases.push(lostPhase(data));
 historyState.data=data;
 $('lostBuildings').disabled=false;
 const params=new URLSearchParams(location.search),requested=params.get('fase');
 const phase=data.phases.find(p=>p.id===requested);
 selectHistoryPhase(phase||data.phases[0]);$('historyToggle').disabled=false;
 if(phase){
  const comparison=compareDates.includes(params.get('izq'))&&compareDates.includes(params.get('der'));
  if(comparison){
   for(const [side,y] of Object.entries({left:params.get('izq'),right:params.get('der')})){$(side+'Date').value=y;applyDate(side,y);}
   sep.value=55;compare();
  }else if(dates.includes(params.get('base'))){
   switchMode('time');chooseYear(params.get('base'));applyDate('right',timeYear);actualCoverage();
  }
  showHistory(true,true);
  const item=phase.features.find(f=>f.id===params.get('lugar'));if(item)selectHistoryFeature(item,true);
  if(comparison&&phase.id==='industrial'&&[sources.left,sources.right].includes('1970')&&item){z=item.id==='fabrica-aranzabal'?(frame.clientWidth<600?16:11):7;draw();}
  const qx=Number(params.get('x')),qy=Number(params.get('y')),qz=Number(params.get('z')),cut=Number(params.get('corte'));
  if(Number.isFinite(cut)&&params.has('corte')){sep.value=clamp(Math.round(cut),0,100);compare();}
  if(Number.isFinite(qx)&&params.has('x')&&Number.isFinite(qy)&&params.has('y')){cx=clamp(qx,0,1);cy=clamp(qy,0,1);if(Number.isFinite(qz)&&params.has('z'))z=clamp(qz,1,maxZoom());draw();}
 }
}).catch(()=>{$('historyToggle').title=histWords[lang].unavailable;});

Promise.all([readStoryFile('city/trenico.json'),readStoryFile('city/cathedral-stories.json')]).then(([rail,cats])=>{
 stories={trenico:{anchor:rail.anchor,years:['1958','2025'],assets:['trenico-1958.webp','trenico-2025.webp'],
  links:['https://artxiboa.sanchoelsabio.eus/index.php/fss-se460',['https://www.geo.euskadi.eus/cartografia/DatosDescarga/Documentacion/Geocuriosidades/Castellano/01-01%20Ferrocarril%20Vasco-Navarro.pdf#page=2','https://www.geo.euskadi.eus/cartografia/DatosDescarga/Documentacion/Geocuriosidades/Euskera/01-01%20Euskal%20Herriko%20trena.pdf#page=2'],'https://blogs.vitoria-gasteiz.org/medios/2025/05/22/los-herran-se-convierte-en-punto-de-memoria-del-trenico-mas-de-50-anos-despues-de-su-ultimo-viaje/'],
  es:Object.fromEntries(storyKeys.map(k=>[k,es[k]])),eu:Object.fromEntries(storyKeys.map(k=>[k,eu[k]]))},...cats};
 document.querySelectorAll('#storyTrace path').forEach(path=>path.setAttribute('d',rail.path));$('storyOpen').disabled=false;
 const requested=new URLSearchParams(location.search).get('historia');
 if(requested&&Object.hasOwn(stories,requested))openStory(requested,true);
}).catch(()=>{$('storyOpen').hidden=true;});
new ResizeObserver(draw).observe(frame);
language();for(const [side,d] of Object.entries(sources))applyDate(side,d);compare();draw();

const rural1928=[{"name": "Gobeu / Gobeo", "center": [0.09533333333333333, 0.346975546975547]}, {"name": "Arriaga", "center": [0.4365833333333333, 0.322007722007722]}, {"name": "Gamarra Nagusia / Gamarra Mayor", "center": [0.6055, 0.17794937794937796]}, {"name": "Ehari / Ali", "center": [0.20958333333333334, 0.48725868725868726]}, {"name": "Armentia", "center": [0.2285, 0.7415701415701416]}, {"name": "Lasarte", "center": [0.3205, 0.8974688974688975]}, {"name": "Berroztegieta / Berrosteguieta", "center": [0.1545, 0.9794079794079794]}];
for(const button of document.querySelectorAll('[data-rural1928]'))button.addEventListener('click',()=>{
 const point=rural1928[Number(button.dataset.rural1928)];
 if(historyState.open)showHistory(false);
 switchMode('compare');
 for(const [side,year] of Object.entries({left:'1928',right:'1932'})){ $(side+'Date').value=year;applyDate(side,year); }
 [cx,cy]=point.center;z=10;sep.value=51;compare();draw();frame.scrollIntoView({block:'nearest'});
});

for(const button of document.querySelectorAll('[data-mtncompare]'))button.addEventListener('click',()=>{
 if(historyState.open)showHistory(false);
 switchMode('compare');
 const years=button.dataset.mtncompare==='minuta'?['1929-36','minuta-mtn']:['1929-36','1932'];
 for(const [i,side] of ['left','right'].entries()){ $(side+'Date').value=years[i];applyDate(side,years[i]); }
 cx=.48;cy=.53;z=2.8;sep.value=51;compare();draw();frame.scrollIntoView({block:'nearest'});
});

/* Each archive record keeps the catalogued date separate from its map match. */
const photoWords={
 es:{toggle:'Fotos de época',all:'Incluir otras fechas',close:'Cerrar foto',archive:'Ficha original en Photo Araba',zoom:'Acércate para ver las fotos localizadas.',none:'No hay fotos de los años elegidos en esta zona.',onMap:'Fotos en esta vista',near:'Fecha próxima, no del mismo año',other:'Otra época',unknown:'Año no confirmado',match:'Coincide con un año seleccionado',credit:'Archivo del Territorio Histórico de Álava / Photo Araba'},
 eu:{toggle:'Garaiko argazkiak',all:'Beste datak ere erakutsi',close:'Itxi argazkia',archive:'Jatorrizko fitxa Photo Araban',zoom:'Hurbildu kokatutako argazkiak ikusteko.',none:'Eremu honetan ez dago hautatutako urteetako argazkirik.',onMap:'Argazkiak ikuspegi honetan',near:'Inguruko data, ez urte berekoa',other:'Beste garai bat',unknown:'Urtea baieztatu gabe',match:'Hautatutako urte batekin bat dator',credit:'Arabako Lurralde Historikoaren Artxiboa / Photo Araba'}
};
function photoXY(lon,lat){
 const x=6378137*lon*Math.PI/180,y=6378137*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
 return [(x+303568.25139325694)/(303568.25139325694-290877.8294428238),(5295561.814012188-y)/(5295561.814012188-5283233.975546054)];
}
const photoData=[
 {id:'santa-maria',anchor:[.4765,.5145],years:[1940,1960],date:{es:'1940–1960 (aprox.)',eu:'1940–1960 (gutxi gorabehera)'},title:{es:'Plaza de Santa María y Catedral Vieja',eu:'Santa Maria plaza eta Katedral Zaharra'},caption:{es:'El pórtico de la catedral se ve a la derecha y el antiguo seminario de Aguirre al fondo.',eu:'Katedralaren ataria eskuinean ikusten da, eta Agirreren seminario zaharra, atzean.'},precision:{es:'Punto orientativo dentro de la plaza, identificado por las fachadas. La posición exacta no consta.',eu:'Puntu orientagarria plazaren barruan, fatxaden arabera. Ez da kokapen zehatza ezagutzen.'},archive:66283,author:'López de Guereñu',ref:'ES.01059.ATHA.GUE.CD.15981'},
 {id:'provincia-1925',anchor:[.4543,.5547],years:[1925,1925],date:{es:'8 de marzo de 1925',eu:'1925eko martxoaren 8a'},title:{es:'La plaza de la Provincia llena de gente',eu:'Probintzia plaza jendez beteta'},caption:{es:'La plaza se llenó durante la visita de Alfonso XIII. Se ven la fachada de la Diputación y la estatua de Mateo Benigno de Moraza.',eu:'Alfontso XIII.aren bisitan plaza jendez bete zen. Aldundiaren fatxada eta Mateo Benigno Morazaren estatua ikusten dira.'},precision:{es:'Vista desde la plaza hacia el palacio. El marcador no indica el punto exacto de la cámara.',eu:'Plazatik jauregiranzko ikuspegia. Markak ez du kameraren puntu zehatza adierazten.'},archive:25548,author:'Gonzalo Busto',ref:'ES.01059.ATHA.GON.CD.0446'},
 {id:'portalon-1955',anchor:[.4734,.5030],years:[1955,1955],date:{es:'9 de julio de 1955',eu:'1955eko uztailaren 9a'},title:{es:'Correría junto al Portalón',eu:'Hedegile kalea Portaloia alboan'},caption:{es:'Schommer retrató el extremo norte de Correría junto al Portalón, el mismo día que fotografió San Prudencio y Prado.',eu:'Schommerrek Hedegile kalearen ipar muturra fotografiatu zuen Portaloia alboan, San Prudentzio eta Prado kaleen argazkiak egin zituen egun berean.'},precision:{es:'El archivo identifica el Portalón; la posición en la calle es aproximada.',eu:'Artxiboak Portaloia identifikatzen du; kaleko kokapena gutxi gorabeherakoa da.'},archive:99164,author:'Schommer Koch',ref:'ES.01059.ATHA.SCH.PC.23323'},
 {id:'florida-quiosco',anchor:photoXY(-2.676912,42.843391),years:null,date:{es:'A partir de 1956, sin año exacto',eu:'1956tik aurrera, urte zehatzik gabe'},title:{es:'El quiosco de La Florida desde el Canciller Ayala',eu:'Floridako kioskoa Canciller Ayala hoteletik'},caption:{es:'El quiosco y su paseo circular, vistos desde lo alto. La ficha sitúa la cámara en el hotel Canciller Ayala.',eu:'Kioskoa eta haren inguruko pasealeku biribila goitik ikusita. Fitxak kamera Canciller Ayala hotelean kokatzen du.'},precision:{es:'El marcador indica el hotel, desde donde se tomó la foto; no el centro del parque ni una ventana concreta.',eu:'Markak argazkia egin zuten hotela adierazten du, ez parkearen erdigunea edo leiho zehatz bat.'},archive:99331,author:'Schommer Koch',ref:'ES.01059.ATHA.SCH.PC.23715',locationSource:'https://www.euskadi.eus/gobierno-vasco/-/es/alojamientos/hotel-canciller-ayala/',related:"florida-quiosco-1909"},
 {id:'correria-14',anchor:photoXY(-2.673346,42.847383),years:[1959,1959],date:{es:'28 de marzo de 1959',eu:'1959ko martxoaren 28a'},title:{es:'Casa de los Corcuera, Correría 14',eu:'Corcuera etxea, Hedegile kaleko 14an'},caption:{es:'La fotografía documenta la fachada de la casa y el desnivel de la escalera contigua, cerca de San Miguel.',eu:'Argazkian etxearen fatxada eta alboko eskaileraren desnibela ageri dira, San Migel elizatik gertu.'},precision:{es:'Punto junto al número que identifica el archivo. No se conoce el punto exacto desde el que se hizo la toma.',eu:'Artxiboak identifikatutako atariaren ondoko puntua. Ez da ezagutzen argazkia nondik egin zuten zehazki.'},archive:99167,author:'Schommer Koch',ref:'ES.01059.ATHA.SCH.PC.23326'},
 {id:'plaza-nueva',anchor:[.4800,.5650],years:[1905,1905],date:{es:'1905 (catálogo)',eu:'1905 (katalogoa)'},title:{es:'Plaza Nueva con su quiosco',eu:'Plaza Berria, kioskoarekin'},caption:{es:'La postal muestra el quiosco en el centro, con los soportales y la fachada del Ayuntamiento al fondo.',eu:'Postalean erdiko kioskoa ageri da; atzean, arkupeak eta udaletxearen fatxada.'},precision:{es:'Punto orientativo en el interior de la plaza según las fachadas; no se conoce el punto exacto de la cámara.',eu:'Puntu orientagarria plazaren barruan, fatxaden arabera; kameraren puntu zehatza ez da ezagutzen.'},archive:117643,author:'Pío Luis Larrañaga',ref:'ES.01059.AHPA.POS.02756',collection:'ahpa',locationSource:'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u4c4f3353_166382a955d__7d89'},
 {id:'virgen-blanca',anchor:[.4704,.5680],years:[1920,1920],date:{es:'1920 (catálogo)',eu:'1920 (katalogoa)'},title:{es:'La Virgen Blanca en una postal de 1920',eu:'Andre Maria Zuriaren plaza 1920ko postal batean'},caption:{es:'Desde la parte baja se ven el monumento a la Batalla de Vitoria y San Miguel al fondo.',eu:'Behealdetik Gasteizko Batailaren monumentua eta, atzean, San Migel eliza ikusten dira.'},precision:{es:'El monumento y las fachadas orientan la toma. El marcador indica la parte baja de la plaza, no una posición medida.',eu:'Monumentuak eta fatxadek ikuspegiaren norabidea ematen dute. Markak plazaren behealdea adierazten du, ez neurketa bidezko kokapena.'},archive:117687,author:'Librería General (Vitoria)',ref:'ES.01059.AHPA.POS.02800',collection:'ahpa',locationSource:'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=a810c37_125fceffe0c__7fc7'},
 {id:'dato-1911',anchor:[.4795,.5681],years:[1911,1911],date:{es:'1911 (catálogo)',eu:'1911 (katalogoa)'},title:{es:'Dato cuando aún era la calle de la Estación',eu:'Dato, Geltoki kalea zenean'},caption:{es:'La postal conserva el nombre «Calle de la Estación». A la izquierda se lee el rótulo del Café Universal, que estuvo en el número 1.',eu:'Postalak «Calle de la Estación» izena du. Ezkerrean, 1. zenbakian zegoen Café Universaleko errotulua irakur daiteke.'},precision:{es:'El café sitúa la toma cerca del arranque de Dato, en Postas. No se conoce el balcón ni el punto exacto.',eu:'Kafetegiak argazkia Dato kalearen hasieran kokatzen laguntzen du, Posta kalean. Balkoia edo puntu zehatza ez da ezagutzen.'},archive:117655,author:'Pío Luis Larrañaga',ref:'ES.01059.AHPA.POS.02768',collection:'ahpa',locationSource:'https://www.euskalmemoriadigitala.eus/bitstream/10357/47896/1/ZRV%207257%20parte%201.pdf#page=37'},
 {id:'dato-1958',anchor:photoXY(-2.67259,42.84385),years:[1958,1958],date:{es:'18 de septiembre de 1958',eu:'1958ko irailaren 18a'},title:{es:'Dato hacia la estación en 1958',eu:'Dato kalea geltokirantz, 1958an'},caption:{es:'Al fondo, la estación y un anuncio de Philips. En primer término se distingue el rótulo de la farmacia Zulueta.',eu:'Atzean, geltokia eta Philipsen iragarki bat. Aurrealdean Zulueta botikaren errotulua bereizten da.'},precision:{es:'Punto aproximado junto a Dato 24, a partir de la farmacia. No es el mismo encuadre que la postal de 1911.',eu:'Gutxi gorabeherako puntua Dato kaleko 24aren ondoan, botika erreferentziatzat hartuta. Ez du 1911ko postalaren enkoadraketa bera.'},archive:99248,author:'Schommer Koch',ref:'ES.01059.ATHA.SCH.PC.23479',locationSource:'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u6ecf2cc4_17a3714a0ee__7f6f'},
 {id:'estacion',anchor:photoXY(-2.67260,42.84163),years:[1940,1960],date:{es:'1940–1960 (aprox.)',eu:'1940–1960 (gutxi gorabehera)'},title:{es:'Dato desde la estación',eu:'Dato kalea geltokitik'},caption:{es:'La cámara mira hacia la calle Dato desde el interior de la estación.',eu:'Kamerak Dato kalerantz begiratzen du geltoki barrutik.'},precision:{es:'Punto aproximado en el edificio, no la posición exacta de la cámara.',eu:'Gutxi gorabeherako puntua eraikinean, ez kameraren kokapen zehatza.'},archive:53698,author:'López de Guereñu',ref:'ES.01059.ATHA.GUE.CD.04229'},
 {id:'arca',anchor:[.480043,.592741],years:[1955,1955],date:{es:'9 de julio de 1955',eu:'1955eko uztailaren 9a'},title:{es:'San Prudencio desde la plaza del Arca',eu:'San Prudentzio kalea Arka plazatik'},caption:{es:'Vista desde la plaza del Arca hacia San Prudencio, con comercios a ambos lados.',eu:'Arka plazatik San Prudentziorantz begirako bista, bi aldeetan dendak daudela.'},precision:{es:'La ficha identifica la plaza; el punto dentro de ella es orientativo.',eu:'Fitxak plaza identifikatzen du; plazako puntua orientagarria da.'},archive:99321,author:'Schommer Koch',ref:'ATHA-SCH-PC-23681'},
 {id:'prado',anchor:[.461403,.568077],years:[1955,1955],date:{es:'9 de julio de 1955',eu:'1955eko uztailaren 9a'},title:{es:'Prado hacia la Virgen Blanca',eu:'Prado kalea Andre Maria Zuriaren plazarantz'},caption:{es:'La fotografía mira por Prado desde el lado de la Catedral Nueva, hacia la Virgen Blanca.',eu:'Argazkia Katedral Berriaren aldetik egina da, Prado kalean barrena Andre Maria Zuriaren plazarantz.'},precision:{es:'Señala el tramo de Prado junto a la catedral, no la posición exacta de la cámara.',eu:'Katedral ondoko Prado kalearen zatia markatzen du, ez kameraren kokapen zehatza.'},archive:99312,author:'Schommer Koch',ref:'ATHA-SCH-PC-23665'},
 {id:'florida-dato',anchor:photoXY(-2.67253,42.84320),years:[1959,1960],date:{es:'1959–1960 (fecha de catálogo)',eu:'1959–1960 (katalogoko data)'},title:{es:'Florida desde Dato',eu:'Florida kalea Dato kaletik'},caption:{es:'La vista sigue la calle Florida hacia la antigua plaza de toros.',eu:'Bistak Florida kalea jarraitzen du zezen-plaza zaharrerantz.'},precision:{es:'Ubicación aproximada en el cruce de Dato y Florida.',eu:'Gutxi gorabeherako kokapena Dato eta Florida kaleen bidegurutzean.'},archive:99297,author:'Schommer Koch',ref:'ATHA-SCH-PC-23623'},
 {"id":"gamarra-1964","anchor":[0.6775325,0.203127],"archive":160210,"years":[1964,1964],"date":{"es":"Julio–diciembre de 1964 (catálogo)","eu":"1964ko uztaila–abendua (katalogoa)"},"title":{"es":"La Playa de Gamarra en 1964","eu":"Gamarrako hondartza 1964an"},"caption":{"es":"Bañistas y público rodean una de las piscinas al aire libre de Gamarra.","eu":"Bainulariak eta ikusleak Gamarrako aire zabaleko igerileku baten inguruan."},"precision":{"es":"Punto de referencia del recinto deportivo. No indica el borde de la piscina ni el lugar de la cámara.","eu":"Kirol-esparruko erreferentzia-puntua; ez du igerilekuaren ertza edo kameraren kokapena adierazten."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.25748","locationSource":"https://www.euskadi.eus/equipamiento/piscinas-parque-gamarra/piscinas-parque-gamarra-vaso-deportivo/131478501/web01-a2kijoko/eu/","group":"gamarra"},
 {"id":"abetxuko-panorama","anchor":[0.3684825,0.1527778],"archive":71421,"years":[1940,1960],"date":{"es":"1940–1960 (aprox.)","eu":"1940–1960 (gutxi gorabehera)"},"title":{"es":"El antiguo núcleo de Abetxuko","eu":"Abetxukoko herrigune zaharra"},"caption":{"es":"La torre de San Miguel destaca sobre las casas y al fondo se ve el Gorbea nevado. La cámara estaba en el cerro donde se asentó el nuevo barrio.","eu":"San Migelen dorrea etxeen gainetik nabarmentzen da eta, atzean, Gorbeia elurtua ikusten da. Argazkia auzo berria kokatu zen muinotik hartu zen."},"precision":{"es":"La marca sitúa la ermita como referencia visible. El punto exacto de la cámara no consta.","eu":"Markak ermita kokatzen du, ikusizko erreferentzia gisa. Kameraren puntu zehatza ez da ezagutzen."},"author":"López de Guereñu","ref":"ES.01059.ATHA.GUE.CD.12927","locationSource":"https://www.urbipedia.org/hoja/Ermita_del_Santo_Cristo_%28Abetxuko%29","group":"abetxuko"},
 {"id":"correos-abastos","group":"centro","anchor":[0.48891,0.56758],"archive":66258,"years":[1940,1960],"date":{"es":"1940–1960 (aprox.)","eu":"1940–1960 (gutxi gorabehera)"},"title":{"es":"La antigua Plaza de Abastos vista desde Correos","eu":"Hornidura-merkatu zaharra, Postetxetik ikusita"},"caption":{"es":"Desde una escalera de Correos se ven los quioscos de prensa. Al fondo aparece el antiguo mercado, en el entorno de la actual Plaza de los Fueros.","eu":"Postetxeko eskailera batetik prentsa-kioskoak ikusten dira. Atzean, merkatu zaharra ageri da, gaur egungo Foru plazaren inguruan."},"precision":{"es":"Punto orientativo en la plaza de Correos, hoy plaza de los Celedones de Oro; el mercado está al fondo, no en la marca.","eu":"Gutxi gorabeherako puntua Postetxeko plazan, gaur Urrezko Zeledonen plaza denean. Merkatua atzealdean dago, ez markan."},"author":"López de Guereñu","ref":"ES.01059.ATHA.GUE.CD.16249","locationSource":"https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/38/70/73870.pdf#page=16"},
 {"id":"errekaleor-1962","group":"errekaleor","anchor":[0.664298,0.697089],"archive":99560,"years":[1962,1962],"date":{"es":"1962 (catálogo)","eu":"1962 (katalogoa)"},"title":{"es":"Errekaleor desde el aire en 1962","eu":"Errekaleor airetik 1962an"},"caption":{"es":"Los bloques del barrio contrastan con los terrenos abiertos de alrededor. Schommer documentó el conjunto pocos años después de las primeras entregas de viviendas.","eu":"Auzoko bizitegi-blokeak inguruko lur irekien artean nabarmentzen dira. Lehen etxebizitzak entregatu eta urte gutxira dokumentatu zuen Schommerrek multzoa."},"precision":{"es":"La marca indica el barrio fotografiado, no la cámara ni el eje del vuelo. Es una foto de época, no una capa aérea a escala.","eu":"Markak argazkiko auzoa adierazten du, ez kameraren kokapena edo hegaldiaren ardatza. Garaiko argazkia da, ez eskalako aire-geruza."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.24213","locationSource":"https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/84/86/68486.pdf#page=1"},
 {"id":"adurtza-1962","group":"adurtza","anchor":[0.578674,0.730271],"archive":99537,"years":[1962,1962],"date":{"es":"1962 (catálogo)","eu":"1962 (katalogoa)"},"title":{"es":"Adurtza en 1962 · parque y Centro Social","eu":"Adurtza 1962an · parkea eta gizarte-zentroa"},"caption":{"es":"El catálogo identifica la trasera del Centro Social y el parque en este reportaje de Schommer sobre Adurtza.","eu":"Katalogoak gizarte-zentroaren atzealdea eta parkea identifikatzen ditu Schommerrek Adurtzari buruz egindako erreportaje honetan."},"precision":{"es":"El punto marca el barrio actual como referencia; no se ha verificado el lugar exacto desde el que se hizo la foto.","eu":"Puntuak gaurko auzoa adierazten du erreferentzia gisa; ez da egiaztatu argazkia zehazki nondik atera zen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.24141","locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u3c25680f_161dadcf5a0__7e7c"},
 {"id":"general-alava-antes","group":"centro","anchor":[0.4744,0.5804],"archive":160269,"years":[1957,1957],"date":{"es":"Hacia 1957 (datación del archivo)","eu":"1957 inguruan (artxiboaren data)"},"title":{"es":"General Álava antes de llegar a Fueros","eu":"Alaba Jenerala Foru kaleraino iritsi aurretik"},"caption":{"es":"Al fondo se ve la casa de Dato que cerraba la calle. A la derecha, el catálogo identifica el rótulo de Almacenes Pelegrín.","eu":"Atzean, kalea ixten zuen Dato kaleko etxea ageri da. Eskuinean, katalogoak Almacenes Pelegrínen errotulua identifikatzen du."},"precision":{"es":"Marca orientativa en el tramo antiguo, al oeste de Dato. No es el punto exacto de la cámara.","eu":"Gutxi gorabeherako marka kale-tarte zaharrean, Dato kalearen mendebaldean. Ez da kameraren kokapen zehatza."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.25963","locationSource":"https://www.araba.eus/publicar/photoaraba/photoaraba.pdf#page=23","related":"general-alava-fuente"},
 {"id":"general-alava-fuente","group":"centro","anchor":[0.5025,0.581258],"archive":32653,"years":[1959,1959],"date":{"es":"26 de agosto de 1959","eu":"1959ko abuztuaren 26a"},"title":{"es":"La fuente luminosa tras la apertura de General Álava","eu":"Iturri argiduna, Alaba Jeneralaren kalea ireki ondoren"},"caption":{"es":"La foto muestra la fuente en el cruce de Fueros, Independencia y General Álava, al final del tramo abierto en 1959.","eu":"Argazkian iturria ageri da, Foru, Independentzia eta Alaba Jeneralaren kaleen bidegurutzean, 1959an irekitako tartearen amaieran."},"precision":{"es":"La marca señala el cruce documentado; no fija la posición exacta del surtidor ni de la cámara.","eu":"Markak dokumentatutako bidegurutzea adierazten du; ez du ur-zorrotadaren edo kameraren kokapen zehatza finkatzen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.07573","locationSource":"https://www.araba.eus/publicar/photoaraba/photoaraba.pdf#page=23","related":"general-alava-antes"},
 {"id":"zaramaga-primera-piedra","group":"zaramaga","anchor":[0.552527,0.421742],"archive":99724,"years":[1959,1959],"date":{"es":"Mayo de 1959","eu":"1959ko maiatza"},"title":{"es":"Los inicios de Zaramaga","eu":"Zaramagaren hastapenak"},"caption":{"es":"El reportaje documenta la ceremonia de la primera piedra de 138 viviendas. En esta toma se ve el público reunido en un terreno aún sin urbanizar.","eu":"Erreportajeak 138 etxebizitzen lehen harria jartzeko ekitaldia dokumentatzen du. Irudian jendea ikusten da, artean urbanizatu gabe zegoen lur batean bilduta."},"precision":{"es":"El Ayuntamiento sitúa aquellas viviendas en la actual plaza de Zaramaga. La marca señala su entorno, no el lugar exacto del acto o la cámara. Las fuentes discrepan en el día.","eu":"Udalak gaur egungo Zaramaga plazan kokatzen ditu etxebizitza haiek. Markak ingurua adierazten du, ez ekitaldiaren edo kameraren kokapen zehatza. Iturriak ez datoz bat egunari buruz."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.24633","locationSource":"https://blogs.vitoria-gasteiz.org/medios/2025/07/23/una-nueva-iniciativa-publica-activara-el-trabajo-comunitario-para-recuperar-la-memoria-de-zaramaga-plasmar-el-presente-y-disenar-el-futuro/"},
 {"id":"san-cristobal-jardines","group":"san-cristobal","anchor":[0.517489,0.644761],"archive":99547,"years":[1964,1964],"date":{"es":"Junio de 1964","eu":"1964ko ekaina"},"title":{"es":"Los jardines de San Cristóbal","eu":"San Kristobaleko lorategiak"},"caption":{"es":"Un sendero y pequeños parterres ocupan el primer plano. Al fondo destaca la fachada de la iglesia de San Cristóbal.","eu":"Bide bat eta lore-sail txikiak ageri dira lehen planoan. Atzean, San Kristobal elizaren fatxada nabarmentzen da."},"precision":{"es":"La marca identifica la plaza que Euskaltzaindia sitúa delante de la iglesia. El punto de cámara es orientativo.","eu":"Markak Euskaltzaindiak elizaren aurrean kokatzen duen plaza adierazten du. Kameraren kokapena gutxi gorabeherakoa da."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.24166","locationSource":"https://www.euskaltzaindia.eus/dok/iker_jagon_tegiak/72671-01.pdf#page=529"},
 {"id":"judimendi-polvorin-1972","group":"judimendi","anchor":[0.579981,0.593171],"archive":99530,"years":[1972,1972],"date":{"es":"14 de marzo de 1972","eu":"1972ko martxoaren 14a"},"title":{"es":"El Polvorín de Judimendi en 1972","eu":"Judimendiko bolborategiaren ingurua 1972an"},"caption":{"es":"Schommer fotografió este espacio arbolado, con caminos de tierra, bajo el nombre de Parque del Polvorín. La imagen no permite fechar la inauguración del parque actual.","eu":"Schommerrek zuhaiztia eta lurrezko bideak fotografiatu zituen, Bolborategiko parkea izenarekin. Irudiak ez du gaurko parkearen inaugurazio-data zehazten."},"precision":{"es":"La marca remite al entorno del parque de Judimendi. No identifica el encuadre exacto de 1972.","eu":"Markak Judimendiko parkearen ingurua adierazten du. Ez du 1972ko enkoadraketa zehatza identifikatzen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.24130","locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=entuo_6_1_14"},
 {"id":"fronton-vitoriano-cubierta-1961","group":"centro","anchor":[0.4691228,0.5890881],"archive":160203,"years":[1961,1961],"date":{"es":"1 de junio de 1961","eu":"1961eko ekainaren 1a"},"title":{"es":"La cubierta del Frontón Vitoriano en obras","eu":"Gasteizko frontoiaren estalkia obretan"},"caption":{"es":"La estructura metálica deja ver el interior del frontón durante la reforma.","eu":"Metalezko egiturak frontoiaren barrualdea erakusten du eraberritze-lanetan."},"precision":{"es":"El punto señala el solar documentado desde San Prudencio 7; no indica la posición de la cámara.","eu":"Puntuak San Prudentzio kaleko 7. zenbakitik adierazten du dokumentatutako orubea; ez du kameraren kokapena markatzen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.25732","locationSource":"https://www.vitoria-gasteiz.org/wb004/docs/es/Acta-2966.pdf#page=13","related":"fronton-vitoriano-renovado-1962"},
 {"id":"fronton-vitoriano-renovado-1962","group":"centro","anchor":[0.4691228,0.5890881],"archive":160204,"years":[1962,1962],"date":{"es":"1962","eu":"1962"},"title":{"es":"El Frontón Vitoriano tras la reforma","eu":"Gasteizko frontoia eraberritu ondoren"},"caption":{"es":"La vista interior muestra la cancha y el graderío tras la reforma. Compárala con la estructura fotografiada en 1961.","eu":"Barruko ikuspegian, kantxa eta harmailak ikusten dira eraberritu ondoren. Alderatu 1961ean fotografiatutako egiturarekin."},"precision":{"es":"El punto señala el solar documentado desde San Prudencio 7; no indica la posición de la cámara.","eu":"Puntuak San Prudentzio kaleko 7. zenbakitik adierazten du dokumentatutako orubea; ez du kameraren kokapena markatzen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.25733","locationSource":"https://www.vitoria-gasteiz.org/wb004/docs/es/Acta-2966.pdf#page=13","related":"fronton-vitoriano-cubierta-1961"},
 {"id":"mercado-santa-barbara-1973","group":"centro","anchor":[0.5258772,0.588226],"archive":160252,"years":[1973,1973],"date":{"es":"28 de noviembre de 1973","eu":"1973ko azaroaren 28a"},"title":{"es":"El nuevo mercado de Santa Bárbara en 1973","eu":"Santa Barbara plazako azoka berria 1973an"},"caption":{"es":"El edificio del futuro mercado ya se alza junto al solar todavía en obras. La actividad comercial se trasladó allí en 1975.","eu":"Etorkizuneko azokaren eraikina ikus daiteke oraindik obretan den orubearen ondoan. Merkataritza-jarduera 1975ean eraman zuten hara."},"precision":{"es":"Marca el edificio fotografiado; no es la ubicación de la cámara.","eu":"Argazkiko eraikina markatzen du, ez kameraren kokapena."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.25922","locationSource":"https://blogs.vitoria-gasteiz.org/medios/2020/02/04/?lang=eu"},
 {"id":"casino-artista-1909","group":"centro","anchor":[0.462961,0.577854],"archive":114936,"years":[1909,1909],"date":{"es":"1909 (catálogo)","eu":"1909 (katalogoa)"},"title":{"es":"El Casino Artista Vitoriano desde General Loma","eu":"Casino Artista Vitoriano, Loma Jeneralaren plazatik"},"caption":{"es":"La postal muestra el local del Casino en el edificio que da a General Loma y San Antonio.","eu":"Postalak Casinoaren lokala erakusten du, Loma Jeneralaren plazara eta San Antonio kalera ematen duen eraikinean."},"precision":{"es":"Marca orientativa de la esquina de General Loma y San Antonio; no señala la cámara.","eu":"Gutxi gorabeherako marka Loma Jeneralaren plazaren eta San Antonio kalearen arteko izkinan; ez du kamera kokatzen."},"collection":"ahpa","author":"Pío Luis Larrañaga · Thomas-Barcelona","ref":"ES.01059.AHPA.POS.00018","locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/41/28/4128.pdf#page=22","related":"casino-artista-derribo-1968"},
 {"id":"casino-artista-derribo-1968","group":"centro","anchor":[0.462961,0.577854],"archive":160677,"years":[1968,1968],"date":{"es":"Abril–diciembre de 1968 (catálogo)","eu":"1968ko apiriletik abendura (katalogoa)"},"title":{"es":"El derribo del Casino Artista Vitoriano","eu":"Casino Artista Vitorianoren eraispena"},"caption":{"es":"Schommer Koch retrató los escombros del antiguo Casino. La postal de 1909 permite reconocer el lugar antes del derribo, desde otro ángulo.","eu":"Schommer Kochek Casino zaharreko hondakinak fotografiatu zituen. 1909ko postalak eraitsi aurreko ingurua erakusten du, beste angelu batetik."},"precision":{"es":"Marca orientativa de la esquina de General Loma y San Antonio; no señala la cámara.","eu":"Gutxi gorabeherako marka Loma Jeneralaren plazaren eta San Antonio kalearen arteko izkinan; ez du kamera kokatzen."},"author":"Schommer Koch","ref":"ES.01059.ATHA.SCH.PC.28123","locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/41/28/4128.pdf#page=22","related":"casino-artista-1909"},
 {"id":"florida-quiosco-1909","group":"centro","anchor":[0.445289,0.586673],"archive":114938,"years":[1909,1909],"date":{"es":"1909 (catálogo)","eu":"1909 (katalogoa)"},"title":{"es":"El quiosco de música de La Florida en 1909","eu":"Floridako musika-kioskoa 1909an"},"caption":{"es":"El quiosco se ve a pie de paseo. La toma posterior desde el Canciller Ayala muestra el mismo elemento desde arriba.","eu":"Kioskoa pasealekutik ikusten da. Geroago Canciller Ayala hoteletik hartutako irudiak elementu bera goitik erakusten du."},"precision":{"es":"Punto orientativo del parque; no indica el lugar exacto de la cámara.","eu":"Parkeko gutxi gorabeherako puntua; ez du kameraren kokapen zehatza adierazten."},"collection":"ahpa","author":"Thomas-Barcelona","ref":"ES.01059.AHPA.POS.00020","locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=app_a24_021702645156940080450262797164","related":"florida-quiosco"},
 {"id":"arana-trenico-barreras-1960","group":"centro","anchor":[0.5356,0.51384],"archive":99495,"years":[1959,1960],"date":{"es":"1959–1960 (catálogo)","eu":"1959–1960 (katalogoa)"},"title":{"es":"El paso a nivel de Arana bajo la nieve","eu":"Aranako trenbide-pasagunea elurpean"},"caption":{"es":"Las barreras levantadas enmarcan el antiguo paso del Vasco-Navarro. La nieve no oculta el cruce entre la calle y la vía.","eu":"Hesi altxatuek Vasco-Navarro trenaren pasagune zaharra markatzen dute. Elurrak ez du ezkutatzen kalearen eta trenbidearen arteko gurutzagunea."},"precision":{"es":"Entorno del antiguo paso a nivel, en el cruce actual de Arana con Los Herrán. No indica el lugar exacto de la cámara.","eu":"Antzinako trenbide-pasagunearen ingurua, Arana eta Herrandarren kaleen gaur egungo bidegurutzean. Ez du kamera zehazki kokatzen."},"author":"Fondo Schommer Koch","ref":"ATHA-SCH-PC-24065","locationSource":"https://boe.es/boe/dias/1974/07/04/pdfs/A13915-13916.pdf#page=2","related":"arana-trenico-calle-1960"},
 {"id":"arana-trenico-calle-1960","group":"centro","anchor":[0.5356,0.51384],"archive":99495,"years":[1959,1960],"date":{"es":"1959–1960 (catálogo)","eu":"1959–1960 (katalogoa)"},"title":{"es":"La calle Arana junto a la vía","eu":"Arana kalea trenbidearen ondoan"},"caption":{"es":"Otra toma del reportaje muestra la calle nevada, sus viviendas y un autobús en el entorno del paso ferroviario.","eu":"Erreportajeko beste argazki batek kale elurtua, etxebizitzak eta autobus bat erakusten ditu, trenbide-pasagunearen inguruan."},"precision":{"es":"Entorno del antiguo paso a nivel, en el cruce actual de Arana con Los Herrán. No indica el lugar exacto de la cámara.","eu":"Antzinako trenbide-pasagunearen ingurua, Arana eta Herrandarren kaleen gaur egungo bidegurutzean. Ez du kamera zehazki kokatzen."},"author":"Fondo Schommer Koch","ref":"ATHA-SCH-PC-24062","locationSource":"https://boe.es/boe/dias/1974/07/04/pdfs/A13915-13916.pdf#page=2","related":"arana-trenico-barreras-1960"},
 {"id":"calle-mercado-carcel-1909","group":"centro","anchor":[0.516753,0.573187],"archive":114953,"years":[1909,1909],"date":{"es":"1909 (catálogo)","eu":"1909 (katalogoa)"},"title":{"es":"Calle del Mercado y antigua cárcel","eu":"Mercado kalea eta kartzela zaharra"},"caption":{"es":"La postal muestra la cárcel y un carro en la entonces calle del Mercado. Hoy ese tramo de la vía forma parte de La Paz.","eu":"Postalak kartzela eta gurdi bat erakusten ditu orduko Mercado kalean. Gaur egun, zati hori Bake kalearen barruan dago."},"precision":{"es":"Punto orientativo del cruce de La Paz y Postas, junto al antiguo solar. No sitúa la cámara.","eu":"Bake kalearen eta Posta kalearen arteko bidegurutzearen gutxi gorabeherako kokapena, antzinako orubearen ondoan. Ez du kamera kokatzen."},"collection":"ahpa","author":"Pío Luis Larrañaga · Thomas-Barcelona","ref":"ES.01059.AHPA.POS.00036","locationSource":"https://www.vitoria-gasteiz.org/wb004/docs/es/Acta-6327.pdf#page=62"},
 {"id":"castilla-inundacion-acceso-1960","group":"centro","anchor":[0.38513,0.61134],"archive":99636,"years":[1960,1960],"date":{"es":"11 de enero de 1960","eu":"1960ko urtarrilaren 11"},"title":{"es":"Portal de Castilla inundado junto al puente","eu":"Gaztelako atea urez beteta, zubiaren ondoan"},"caption":{"es":"Vista elevada de la calzada inundada junto al paso ferroviario. A un lado se ve una alineación de árboles y al otro, edificios.","eu":"Trenbideko pasabidearen ondoan urez betetako galtzada, goitik ikusita. Alde batean zuhaitz-ilara bat ageri da; beste aldean, eraikinak."},"precision":{"es":"Punto orientativo del antiguo paso ferroviario junto al Prado. No sitúa la cámara.","eu":"Prado ondoko trenbide-pasabide zaharraren gutxi gorabeherako kokapena. Ez du kamera kokatzen."},"author":"Fondo Schommer Koch","ref":"ATHA-SCH-PC-24409","locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenedorAction.do?clave=5&idioma=es","related":"castilla-inundacion-bajo-puente-1960"},
 {"id":"castilla-inundacion-bajo-puente-1960","group":"centro","anchor":[0.38513,0.61134],"archive":99636,"years":[1960,1960],"date":{"es":"11 de enero de 1960","eu":"1960ko urtarrilaren 11"},"title":{"es":"El paso bajo el puente de Castilla inundado","eu":"Gaztelako zubiaren azpiko pasabidea urez beteta"},"caption":{"es":"A ras de calle se ven el muro de piedra, el agua y el paso bajo el puente. Es otra vista de la misma inundación.","eu":"Kale mailatik harrizko horma, ura eta zubiaren azpiko pasabidea ikusten dira. Uholde beraren beste ikuspegi bat da."},"precision":{"es":"Punto orientativo del antiguo paso ferroviario junto al Prado. No sitúa la cámara.","eu":"Prado ondoko trenbide-pasabide zaharraren gutxi gorabeherako kokapena. Ez du kamera kokatzen."},"author":"Fondo Schommer Koch","ref":"ATHA-SCH-PC-24412","locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenedorAction.do?clave=5&idioma=es","related":"castilla-inundacion-acceso-1960"},
 {"id":"artes-oficios-primera-piedra-1919","author":"Gonzalo Busto","anchor":[0.438246,0.545957],"group":"centro","years":[1919,1919],"date":{"es":"1919 (año atribuido por el archivo)","eu":"1919 (artxiboak esleitutako urtea)"},"title":{"es":"La primera piedra de la Escuela de Artes y Oficios","eu":"Arte eta Lanbide Eskolaren lehen harria"},"caption":{"es":"Se ve el altar levantado para la ceremonia y, a su izquierda, la tribuna adornada. El archivo vincula el acto con la colocación de la primera piedra de la futura sede.","eu":"Ekitaldirako prestatutako aldarea ikus daiteke eta, haren ezkerraldean, apaindutako tribuna. Artxiboak geroko egoitzaren lehen harria jartzeko ekitaldiarekin lotzen du argazkia."},"precision":{"es":"Solar de la sede de Peñaflorida. El punto indica el emplazamiento, no dónde se situó la cámara.","eu":"Peñafloridako egoitzaren orubea. Puntuak kokalekua adierazten du, ez kamera non zegoen."},"locationSource":"https://blogs.vitoria-gasteiz.org/medios/2024/07/19/","archive":26118,"ref":"ATHA-GON-CD-0356"},
 {"id":"mendizorrotza-torreta-radio-1962","group":"mendizorrotza","author":"Alberto Schommer Koch","anchor":[0.3417193,0.6773742],"years":[1962,1962],"date":{"es":"1962 (catálogo)","eu":"1962 (katalogoa)"},"title":{"es":"La torreta de Radio Vitoria en Mendizorrotza","eu":"Gasteiz Irratiaren dorretxoa Mendizorrotzan"},"caption":{"es":"Sobre el graderío descubierto sobresale la cabina redonda de Radio Vitoria. El archivo fecha la foto en 1962 y sitúa la inauguración de la torreta en 1951.","eu":"Estali gabeko harmailen gainetik Gasteiz Irratiaren kabina biribila nabarmentzen da. Artxiboaren arabera, argazkia 1962koa da eta dorretxoa 1951n inauguratu zuten."},"precision":{"es":"Punto de referencia del estadio. No señala la posición exacta de la torre ni la de la cámara.","eu":"Estadioaren erreferentzia-puntua. Ez du dorretxoaren edo kameraren kokapen zehatza adierazten."},"locationSource":"https://deportivoalaves.com/eu/kluba/instalazioak","related":"mendizorrotza-grada-1950-59","archive":160192,"ref":"ATHA-SCH-PC-25661"},
 {"id":"mendizorrotza-grada-1950-59","group":"mendizorrotza","author":"Vicente Martín López Martínez","anchor":[0.3417193,0.6773742],"years":[1950,1959],"date":{"es":"1950–1959 (catálogo)","eu":"1950–1959 (katalogoa)"},"title":{"es":"Un partido bajo la grada cubierta de Mendizorrotza","eu":"Partida bat Mendizorrotzako harmaila estaliaren aurrean"},"caption":{"es":"El portero salta junto al larguero y al fondo se ve la antigua cubierta de la grada. El archivo identifica al Deportivo Alavés, pero no al otro equipo ni el día exacto.","eu":"Atezaina langaren ondoan jauzi egiten ari da, eta atzean harmailaren antzinako estalkia ikusten da. Artxiboak Deportivo Alavés identifikatzen du, baina ez beste taldea edo egun zehatza."},"precision":{"es":"Punto de referencia del estadio, sin situar la portería ni el ángulo exacto de la cámara.","eu":"Estadioaren erreferentzia-puntua, atearen edo kameraren angeluaren kokapen zehatza adierazi gabe."},"locationSource":"https://deportivoalaves.com/eu/kluba/instalazioak","related":"mendizorrotza-torreta-radio-1962","archive":100900,"ref":"ATHA-VIC-A01-H58-F04-N5"},
 {"ref":"ATHA-SCH-PC-24071","id":"verastegui-estacion-nieve-1960","group":"centro","author":"Alberto Schommer Koch","anchor":[0.5238,0.5309],"years":[1959,1960],"date":{"es":"1959–1960 (catálogo; título fechado en 1960)","eu":"1959–1960 (katalogoa; izenburuan 1960)"},"title":{"es":"Los muros de la estación bajo la nieve","eu":"Geltokiko hormak, elur artean"},"caption":{"es":"La nieve cubre la calle Prudencio María de Verástegui. A la derecha se ve el muro lateral de la antigua estación de autobuses de la calle Francia.","eu":"Elurrak Prudencio Maria Berastegi kalea estaltzen du. Eskuinean, Frantzia kaleko autobus-geltoki zaharraren alboko horma ageri da."},"precision":{"es":"Marca el tramo de calle junto al solar histórico, no el punto de toma.","eu":"Geltoki zaharraren oruboko kale-zatia markatzen du, ez kamera non zegoen."},"locationSource":"https://www.vitoria-gasteiz.org/wb004/docs/es/Acta-2571.pdf#page=46","archive":99498},
 {"ref":"ATHA-SCH-PC-23275","id":"lovaina-desde-canciller-1962","group":"centro","author":"Alberto Schommer Koch","anchor":[0.439929,0.601222],"years":[1962,1962],"date":{"es":"1962 (catálogo)","eu":"1962 (katalogoa)"},"title":{"es":"Marianistas y el oeste desde el Canciller Ayala","eu":"Marianistak eta mendebaldea, Canciller Ayala hoteletik"},"caption":{"es":"Desde el hotel, el colegio de los Marianistas aparece a la izquierda. La vista recorre el entorno de la plaza de Lovaina y el eje de Sancho el Sabio.","eu":"Hoteletik, Marianisten ikastetxea ezkerrean ageri da. Ikuspegiak Lovaina plazaren ingurua eta Antso Jakitunaren kaleko ardatza hartzen ditu."},"precision":{"es":"El punto señala el hotel desde el que se hizo la foto, no el lugar exacto de la cámara dentro del edificio.","eu":"Puntuak argazkia egiteko erabilitako hotela adierazten du, ez kamera eraikinaren barruan non zegoen."},"locationSource":"https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/28/71/52871.pdf#page=1","archive":35216},
 {"ref":"ATHA-VIC-A01-H57-F05-N3","id":"andenes-estacion-norte-1951-59","group":"centro","author":"Vicente Martín López Martínez","anchor":[0.4781,0.6233],"years":[1951,1959],"date":{"es":"1951–1959 (catálogo)","eu":"1951–1959 (katalogoa)"},"title":{"es":"Trenes y viajeros en los andenes de la Estación del Norte","eu":"Trenak eta bidaiariak Iparraldeko Geltokiko nasetan"},"caption":{"es":"Varios trenes, viajeros y el edificio de la estación aparecen en una vista tomada hacia los andenes. El archivo no precisa el día.","eu":"Trenak, bidaiariak eta geltokiko eraikina ageri dira nasetara begira hartutako irudian. Artxiboak ez du eguna zehazten."},"precision":{"es":"Marca el área de los andenes; no identifica la vía concreta ni el punto de toma.","eu":"Nasetako eremua markatzen du, ez trenbide zehatza edo argazkia nondik atera zen."},"locationSource":"https://www.adif.es/w/11208-vitoria-gasteiz","archive":100890},
 {"id":"el-mineral-fuente-1970","group":"mendizorrotza","ref":"ATHA-SCH-PC-24308","archive":99590,"author":"Alberto Schommer Koch","anchor":[0.315201,0.707222],"years":[1960,1970],"date":{"es":"1960–1970 (catálogo; título fechado en 1970)","eu":"1960–1970 (katalogoa; izenburuan 1970)"},"title":{"es":"La fuente de El Mineral entre los árboles","eu":"Mineraleko iturria zuhaitz artean"},"caption":{"es":"La foto del archivo muestra la construcción de la fuente entre troncos y senderos, antes de la configuración actual del parque.","eu":"Artxiboko argazkian iturriaren eraikina ageri da zuhaitzen eta bideen artean, parkeak gaurko itxura hartu baino lehen."},"precision":{"es":"Marca el entorno del parque, no el caño ni la posición de la cámara.","eu":"Parkearen ingurua markatzen du, ez ur-irteera edo kameraren kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=entuo_6_1_2"},
 {"id":"abastos-fachada-1963","group":"centro","ref":"ATHA-SCH-PC-25919","archive":160251,"author":"Alberto Schommer Koch","anchor":[0.496292,0.572855],"years":[1963,1963],"date":{"es":"22 de septiembre de 1963 (catálogo)","eu":"1963ko irailaren 22a (katalogoa)"},"title":{"es":"El antiguo mercado, visto de frente","eu":"Merkatu zaharra, aurrez aurre"},"caption":{"es":"El reportaje de Schommer muestra el cuerpo central del mercado, con sus ventanas arqueadas. Hoy el solar forma parte de la plaza de los Fueros.","eu":"Schommerren erreportajean merkatuaren erdiko ataleko arku-leihoak ageri dira. Gaur egun, oruboa Foru plazaren parte da."},"precision":{"es":"Punto en el solar del mercado, hoy plaza de los Fueros; no indica la cámara.","eu":"Puntua merkatuaren orubean dago, gaurko Foru plazan; ez du kamera non zegoen adierazten."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/71/4071.pdf#page=42","related":"abastos-lateral-1963"},
 {"id":"abastos-lateral-1963","group":"centro","ref":"ATHA-SCH-PC-25917","archive":160251,"author":"Alberto Schommer Koch","anchor":[0.496292,0.572855],"years":[1963,1963],"date":{"es":"22 de septiembre de 1963 (catálogo)","eu":"1963ko irailaren 22a (katalogoa)"},"title":{"es":"La fachada lateral del antiguo mercado","eu":"Merkatu zaharraren alboko fatxada"},"caption":{"es":"Desde la esquina se aprecia la longitud del edificio. Compara esta vista con la fachada frontal del mismo reportaje.","eu":"Izkinatik eraikinaren luzera antzematen da. Alderatu ikuspegi hau erreportaje bereko aurrealdearekin."},"precision":{"es":"Punto en el solar del mercado, hoy plaza de los Fueros; no indica la cámara.","eu":"Puntua merkatuaren orubean dago, gaurko Foru plazan; ez du kamera non zegoen adierazten."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/71/4071.pdf#page=42","related":"abastos-fachada-1963"},
 {"group":"judimendi","anchor":[0.579981,0.593171],"archive":99529,"years":[1959,1959],"date":{"es":"30 de septiembre de 1959","eu":"1959ko irailaren 30a"},"author":"Alberto Schommer Koch","precision":{"es":"Marca el entorno del antiguo cementerio, no el lugar exacto de la cámara ni el emplazamiento actual del monumento.","eu":"Antzinako hilerriaren ingurua markatzen du, ez kameraren puntu zehatza edo monumentuaren egungo kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/68/4068.pdf#page=39","id":"judimendi-monolito-1959","ref":"ES.01059.ATHA.SCH.PC.24125","title":{"es":"El monolito de Judimendi en 1959","eu":"Judimendiko monolitoa 1959an"},"caption":{"es":"La estela de piedra documenta cómo se recordaba entonces el antiguo cementerio judío. El mismo reportaje muestra también el terreno abierto que lo rodeaba.","eu":"Harrizko hilarriak erakusten du nola gogoratzen zuten orduan antzinako juduen hilerria. Erreportaje berean inguruko zabalgunea ere ageri da."},"related":"judimendi-campa-1959"},
 {"group":"judimendi","anchor":[0.579981,0.593171],"archive":99529,"years":[1959,1959],"date":{"es":"30 de septiembre de 1959","eu":"1959ko irailaren 30a"},"author":"Alberto Schommer Koch","precision":{"es":"Marca el entorno del antiguo cementerio, no el lugar exacto de la cámara ni el emplazamiento actual del monumento.","eu":"Antzinako hilerriaren ingurua markatzen du, ez kameraren puntu zehatza edo monumentuaren egungo kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/68/4068.pdf#page=39","id":"judimendi-campa-1959","ref":"ES.01059.ATHA.SCH.PC.24128","title":{"es":"La campa de Judimendi en 1959","eu":"Judimendiko zelaia 1959an"},"caption":{"es":"En esta vista se abre la campa entre arbolado y edificios. Permite distinguir el espacio abierto previo a la configuración del parque actual.","eu":"Irudi honetan zelaia zuhaitzen eta eraikinen artean ageri da. Gaur egungo parkea eratu aurreko zabalgunea bereiz daiteke."},"related":"judimendi-monolito-1959"},
 {"id":"prado-capilla-arboles-1940-60","group":"centro","archive":65730,"ref":"ES.01059.ATHA.GUE.CD.19493","author":"Gerardo López de Guereñu Galarraga","anchor":[0.366915,0.630396],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"La capilla de El Prado entre árboles","eu":"Pradoko kapera zuhaitz artean"},"caption":{"es":"Por detrás de las ramas desnudas sobresale la silueta de la capilla. El archivo fecha la vista entre 1940 y 1960, sin precisar el año.","eu":"Adar biluzien atzean kaperaren silueta nabarmentzen da. Artxiboak 1940 eta 1960 artean kokatzen du argazkia, urtea zehaztu gabe."},"precision":{"es":"Marca el parque desde el que se tomó la foto; no indica la posición exacta del fotógrafo.","eu":"Argazkia egin zuten parkea markatzen du, ez argazkilariaren puntu zehatza."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=51","related":"prado-capilla-casa-1940-60"},
 {"id":"prado-capilla-casa-1940-60","group":"centro","archive":65731,"ref":"ES.01059.ATHA.GUE.CD.19548","author":"Gerardo López de Guereñu Galarraga","anchor":[0.366915,0.630396],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"La capilla y una casa al borde de El Prado","eu":"Kapera eta etxe bat Pradoko parke-ertzean"},"caption":{"es":"En la vista horizontal, las sombras cruzan el césped y, al fondo, aparecen la capilla y una casa. Es otro encuadre del borde edificado del parque.","eu":"Irudi horizontalean itzalek belardia zeharkatzen dute eta, atzean, kapera eta etxe bat ageri dira. Parkearen ertz eraikiaren beste ikuspegi bat da."},"precision":{"es":"Marca el parque desde el que se tomó la foto; no indica la posición exacta del fotógrafo.","eu":"Argazkia egin zuten parkea markatzen du, ez argazkilariaren puntu zehatza."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=51","related":"prado-capilla-arboles-1940-60"},
 {"id":"san-vicente-paul-capilla-1940-60","group":"centro","archive":57384,"ref":"ES.01059.ATHA.GUE.CD.20792","author":"Gerardo López de Guereñu Galarraga","anchor":[0.498427,0.515071],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"San Vicente de Paúl junto a la capilla y el Hospicio","eu":"San Vicente de Paul kalea, kapera eta babes-etxea alboan"},"caption":{"es":"A la izquierda se distinguen la cruz de la capilla y el ala del Hospicio; enfrente, las fachadas de la calle. El catálogo no da un año exacto.","eu":"Ezkerrean kaperaren gurutzea eta babes-etxearen hegal bat antzematen dira; aurrean, kaleko fatxadak. Katalogoak ez du urte zehatzik ematen."},"precision":{"es":"El punto indica la capilla retratada, no la terraza desde la que se hizo la toma.","eu":"Puntuak irudiko kapera adierazten du, ez argazkia egin zuten terraza."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=50"},
 {"id":"gobeo-puente-san-pedro-1940-60","group":"gobeo","archive":68635,"ref":"ES.01059.ATHA.GUE.CD.14077","author":"Gerardo López de Guereñu Galarraga","anchor":[0.0935,0.3377],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"El puente de Gobeo y la torre de San Pedro","eu":"Gobeuko zubia eta San Pedro elizako dorrea"},"caption":{"es":"El puente de piedra cruza el Zadorra ante la torre campanario. La toma lateral permite ver los arcos y la barandilla sin confundir el puente con la presa del molino.","eu":"Harrizko zubiak Zadorra zeharkatzen du kanpandorrearen aurrean. Alboko ikuspegiak arkuak eta baranda bereizten ditu, zubia errotako presarekin nahasi gabe."},"precision":{"es":"El marcador señala el puente retratado; no el punto de toma en la ribera.","eu":"Markak argazkiko zubia adierazten du, ez argazkia ibaiertzeko zein puntutatik egin zuten."},"locationSource":"https://www.araba.eus/botha/Boletines/2017/114/2017_114_03544_C.pdf#page=24"},
 {"id":"lopidana-iglesia-exterior-1940-60","group":"lopidana","archive":49515,"ref":"ES.01059.ATHA.GUE.CD.02126","author":"Gerardo López de Guereñu Galarraga","anchor":[0.129769,0.239298],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"La parroquia de Lopidana desde el exterior","eu":"Lopidanako parrokia kanpotik"},"caption":{"es":"La vista reúne el pórtico, la nave de mampostería y la cabecera. La torre se distingue tras el árbol, sobre el tejado.","eu":"Irudian elizpea, harlangaitzezko nabea eta burualdea ageri dira. Dorrea zuhaitzaren atzean nabarmentzen da, teilatuaren gainetik."},"precision":{"es":"El marcador señala la iglesia retratada, no dónde se situó la cámara.","eu":"Markak argazkiko eliza adierazten du, ez kameraren kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=98","related":"lopidana-portada-1940-60"},
 {"id":"lopidana-portada-1940-60","group":"lopidana","archive":49516,"ref":"ES.01059.ATHA.GUE.CD.02127","author":"Gerardo López de Guereñu Galarraga","anchor":[0.129769,0.239298],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"La portada medieval de Lopidana","eu":"Lopidanako Erdi Aroko ataria"},"caption":{"es":"El primer plano deja ver las tres arquivoltas apuntadas. La central lleva hojas de acanto y a ambos lados se distinguen los capiteles de las columnas.","eu":"Hurbileko irudian hiru arkibolta zorrotzak ikus daitezke. Erdikoa akanto-hostoz apaindua dago, eta albo banatan zutabeen kapitelak bereizten dira."},"precision":{"es":"El marcador señala la iglesia retratada, no dónde se situó la cámara.","eu":"Markak argazkiko eliza adierazten du, ez kameraren kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=98","related":"lopidana-iglesia-exterior-1940-60"},
 {"id":"gobeo-san-pedro-inmaculada-1940-60","group":"gobeo","archive":62277,"ref":"ES.01059.ATHA.GUE.CD.22242","author":"Gerardo López de Guereñu Galarraga","anchor":[0.090246,0.343651],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"Una talla de San Pedro de Gobeo","eu":"Gobeuko San Petri elizako tailu bat"},"caption":{"es":"El archivo identifica la talla como una Inmaculada Concepción de la parroquia. La imagen de época no indica dónde se hizo la fotografía ni dónde se conserva hoy la pieza.","eu":"Artxiboaren arabera, parrokiako Sortzez Garbiaren tailu bat da. Garaiko argazkiak ez du zehazten ez non egin zuten, ez gaur egun pieza non dagoen."},"precision":{"es":"El marcador señala la parroquia asociada a la obra en el catálogo, no la ubicación actual de la talla.","eu":"Markak katalogoan obrari lotutako parrokia adierazten du, ez tailuaren egungo kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/wb021/http/contenidosEstaticos/especial/32837.pdf#page=91"},
 {"id":"arkaia-portada-romanica-1940-60","group":"arkaia","archive":62253,"ref":"ES.01059.ATHA.GUE.CD.06301","author":"Gerardo López de Guereñu Galarraga","anchor":[0.816285,0.620634],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"Arco románico de la iglesia de Arkaia","eu":"Arkaiako elizako arku erromanikoa"},"caption":{"es":"La vista muestra el arco moldurado y su talla, conservados como parte de una portada más antigua dentro del edificio.","eu":"Irudiak arku molduratua eta haren zizel-lana erakusten ditu, eraikinaren barruan gordetako atari zaharraren zati gisa."},"precision":{"es":"El marcador señala el edificio retratado, no la posición exacta de la cámara.","eu":"Markak argazkiko eraikina adierazten du, ez kameraren kokaleku zehatza."},"locationSource":"https://www.euskadi.eus/conjunto-de-arkaia/arkaia-vitoria/web01-a4donjak/es/","related":"arkaia-capitel-romanico-1940-60"},
 {"id":"arkaia-capitel-romanico-1940-60","group":"arkaia","archive":62254,"ref":"ES.01059.ATHA.GUE.CD.06302","author":"Gerardo López de Guereñu Galarraga","anchor":[0.816285,0.620634],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"Detalle de la antigua portada de Arkaia","eu":"Arkaiako atari zaharraren xehetasuna"},"caption":{"es":"Un primer plano muestra una pieza tallada y su unión con el muro posterior. Complementa la vista más abierta del arco.","eu":"Lehen planoan harri landuzko pieza bat eta geroko hormarekiko lotura ikus daitezke. Arkuaren ikuspegi zabalagoa osatzen du."},"precision":{"es":"El marcador señala el edificio retratado, no la posición exacta de la cámara.","eu":"Markak argazkiko eraikina adierazten du, ez kameraren kokaleku zehatza."},"locationSource":"https://www.euskadi.eus/conjunto-de-arkaia/arkaia-vitoria/web01-a4donjak/es/","related":"arkaia-portada-romanica-1940-60"},
 {"id":"arkaia-palacio-escudo-1940-60","group":"arkaia","archive":67517,"ref":"ES.01059.ATHA.GUE.CD.09111","author":"Gerardo López de Guereñu Galarraga","anchor":[0.819479,0.618185],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"Escudo del palacio Díaz de Arcaya","eu":"Diaz de Arkaia jauregiko armarria"},"caption":{"es":"Sobre el escudo barroco se distingue un yelmo. El archivo identifica las armas como las de los Vélez de Guevara.","eu":"Armarri barrokoaren gainean kaskoa ikusten da. Artxiboaren arabera, Velez de Guevaratarren armak dira."},"precision":{"es":"El marcador señala el edificio retratado, no la posición exacta de la cámara.","eu":"Markak argazkiko eraikina adierazten du, ez kameraren kokaleku zehatza."},"locationSource":"https://www.araba.eus/publicar/PatrimonioHistorico/Definicion-de-entornos-de-proteccion-de-elementos-patrimoniales-Tomo-1.pdf#page=97"},
 {"id":"otazu-vista-pueblo-1978","group":"otazu","archive":23411,"ref":"ES.01059.ATHA.DIP.PP.14312","author":"Fondo Diputación (autor no indicado)","anchor":[0.858456,0.740288],"years":[1978,1978],"date":{"es":"Diciembre de 1978","eu":"1978ko abendua"},"title":{"es":"Otazu en diciembre de 1978","eu":"Otazu 1978ko abenduan"},"caption":{"es":"Las casas se agrupan alrededor de San Martín. La torre se distingue hacia la derecha del caserío.","eu":"Etxeak San Martinen inguruan biltzen dira. Dorrea herrigunearen eskuinaldean nabarmentzen da."},"precision":{"es":"El marcador se coloca en la iglesia visible como referencia del pueblo; no señala desde dónde se hizo la foto.","eu":"Markak argazkiko eliza hartzen du herrigunearen erreferentzia gisa; ez du kamera non zegoen adierazten."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/especial/32837.pdf#page=107","related":"otazu-portada-san-martin-1940-60"},
 {"id":"otazu-portada-san-martin-1940-60","group":"otazu","archive":51122,"ref":"ES.01059.ATHA.GUE.CD.02933","author":"Gerardo López de Guereñu Galarraga","anchor":[0.858456,0.740288],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"Portada de San Martín de Otazu","eu":"Otazuko San Martin elizaren ataria"},"caption":{"es":"Los arcos apuntados se apoyan a ambos lados en columnas con capiteles tallados.","eu":"Arku zorrotzak bi alboetako zutabeen gainean daude, kapitel landuak dituztela."},"precision":{"es":"El marcador identifica la iglesia retratada, no dónde se situó la cámara.","eu":"Markak argazkiko eliza adierazten du, ez kameraren kokalekua."},"locationSource":"https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/especial/32837.pdf#page=107","related":"otazu-vista-pueblo-1978"},
 {"id":"otazu-crucero-1940-60","group":"otazu","archive":51124,"ref":"ES.01059.ATHA.GUE.CD.02935","author":"Gerardo López de Guereñu Galarraga","anchor":[0.882093,0.740601],"years":[1940,1960],"date":{"es":"1940–1960 (aprox., según catálogo)","eu":"1940–1960 (gutxi gorabehera, katalogoaren arabera)"},"title":{"es":"El crucero de Otazu y sus gradas","eu":"Otazuko gurutzadura eta haren harmailak"},"caption":{"es":"La cruz y sus tres gradas se alzan en terreno sin pavimentar. Detrás se distingue la torre de San Martín.","eu":"Gurutzea eta hiru harmailak zolatu gabeko lurrean ageri dira. Atzean San Martingo dorrea ikusten da."},"precision":{"es":"El marcador indica el crucero del inventario foral; la posición de la cámara no está verificada.","eu":"Markak foru-inbentarioko gurutzadura adierazten du; kameraren kokalekua ez da egiaztatu."},"locationSource":"https://www.araba.eus/publicar/PatrimonioHistorico/Cuadrilla-de-Vitoria-Gasteiz.pdf#page=66"}
];
const photoAreas={"abetxuko":{"es":"Abetxuko","eu":"Abetxuku"},"adurtza":{"es":"Adurtza","eu":"Adurtza"},"arkaia":{"es":"Arkaia","eu":"Arkaia"},"errekaleor":{"es":"Errekaleor","eu":"Errekaleor"},"gamarra":{"es":"Gamarra","eu":"Gamarra"},"gobeo":{"es":"Gobeo","eu":"Gobeu"},"judimendi":{"es":"Judimendi","eu":"Judimendi"},"lopidana":{"es":"Lopidana","eu":"Lopidana"},"mendizorrotza":{"es":"Mendizorrotza","eu":"Mendizorrotza"},"otazu":{"es":"Otazu","eu":"Otazu"},"san-cristobal":{"es":"San Cristóbal","eu":"San Kristobal"},"zaramaga":{"es":"Zaramaga","eu":"Zaramaga"}};
function photoRelation(photo,date){
 if(!photo.years)return Infinity;
 const m=/^(\d{4})(?:[-–](\d{2})(?!\d))?/.exec(date);
 if(!m)return Infinity;
 const first=Number(m[1]),last=m[2]?Math.floor(first/100)*100+Number(m[2]):first;
 return Math.max(photo.years[0]-last,first-photo.years[1],0);
}
function photoEra(photo){
 if(!photo.years)return 'unknown';
 const visible=mode==='time'?[timeYear]:Object.values(sources);
 const gap=Math.min(...visible.map(d=>photoRelation(photo,d)));
 return gap===0?'match':gap<=3?'near':'other';
}
function openPhoto(photo,era){
 const t=photoWords[lang];$('photoTitle').textContent=photo.title[lang];
 $('photoDate').textContent=photo.date[lang]+' · '+t[era];
 $('photoCaption').textContent=photo.caption[lang];$('photoPrecision').textContent=photo.precision[lang];
 const archiveName=photo.collection==='ahpa'?(lang==='es'?'Archivo Histórico Provincial de Álava / Photo Araba':'Arabako Artxibo Historiko Probintziala / Photo Araba'):t.credit;
 $('photoCredit').textContent=photo.author+' · '+archiveName+' · '+photo.ref;
 const related=photoData.find(p=>p.id===photo.related),other=$('photoRelated');
 other.hidden=!related;
 if(related)other.textContent=(lang==='es'?'Ver también: ':'Ikusi ere: ')+related.title[lang];
 other.onclick=related?()=>{
  openPhoto(related,photoEra(related));
  other.focus();
 }:null;
 const loc=$('photoLocationSource');loc.hidden=!photo.locationSource;
 if(photo.locationSource){loc.href=photo.locationSource;loc.textContent=lang==='es'?'Referencia de ubicación':'Kokapenaren erreferentzia';}
 else{loc.removeAttribute('href');loc.textContent='';}
 $('photoArchive').href='https://photo.araba.eus/s/photoaraba/item/'+photo.archive;
 $('photoArchive').textContent=t.archive;
 $('photoClose').setAttribute('aria-label',t.close);
 $('photoImage').alt=photo.caption[lang];$('photoImage').src='city/photos/'+photo.id+'.jpg';
 const dialog=$('photoDialog');
 if(document.fullscreenElement && document.fullscreenElement.contains(frame))document.fullscreenElement.append(dialog);
 if(!dialog.open)dialog.showModal();
}
function drawPhotos(){
 if(!photoMarkerButtons)return;
 const t=photoWords[lang], on=$('photoToggle').checked;
 $('photoToggleText').textContent=t.toggle;$('photoAllText').textContent=t.all;
 $('photoCenterAll').textContent=lang==='es'?'Fotos del centro':'Erdiguneko argazkiak';
 const areas=$('photoArea');
 if(areas.dataset.lang!==lang){
  const keep=areas.value,title=lang==='es'?'Ir a un barrio o pueblo':'Aukeratu auzoa edo herria';
  areas.replaceChildren(new Option(title,''),...Object.entries(photoAreas).map(([id,name])=>new Option(name[lang],id)));
  areas.setAttribute('aria-label',title);areas.value=keep||'';areas.dataset.lang=lang;
 }
 $('photoControls').hidden=!on;$('photoPins').hidden=!on||!geometry||z<3.6;
 if(!on||!geometry)return;
 if(z<3.6){$('photoHint').textContent=t.zoom;return;}
 const allPhotos=$('photoAll').checked, [w,h,iw,ih,x,y]=geometry;
 const visible=mode==='time'?[timeYear]:Object.values(sources);
 let shown=0;const anchorPositions=[];
 for(const [photo,button] of photoMarkerButtons){
  const gap=Math.min(...visible.map(d=>photoRelation(photo,d))), era=!photo.years?'unknown':gap===0?'match':gap<=3?'near':'other';
  const px=x+iw*photo.anchor[0],py=y+ih*photo.anchor[1];
  button.hidden=(!allPhotos&&(era==='other'||era==='unknown'))||px<18||px>w-18||py<18||py>h-18;
  button.dataset.era=era;button.style.left=px+'px';button.style.top=py+'px';
  button.title=photo.title[lang]+' · '+photo.date[lang]+' · '+t[era];button.setAttribute('aria-label',button.title);
  if(!button.hidden){
   let dx=0,dy=0;
   for(const [sx,sy] of [[0,0],[34,0],[-34,0],[0,34],[0,-34],[34,34],[-34,34]]){
    if(px+sx<18||px+sx>w-18||py+sy<18||py+sy>h-18)continue;
    if(anchorPositions.every(p=>Math.hypot(p[0]-px-sx,p[1]-py-sy)>=34)){dx=sx;dy=sy;break;}
   }
   if(dx||dy){button.style.left=(px+dx)+'px';button.style.top=(py+dy)+'px';}
   anchorPositions.push([px+dx,py+dy]);shown++;
  }
 }
 const hint=shown?t.onMap+': '+shown:t.none;
 if($('photoHint').textContent!==hint)$('photoHint').textContent=hint;
}
var photoMarkerButtons=photoData.map(photo=>{
 const b=document.createElement('button');b.type='button';b.className='photoPin';b.dataset.photo=photo.id;b.hidden=true;
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h4l2-2h4l2 2h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>';
 b.addEventListener('click',()=>openPhoto(photo,b.dataset.era));$('photoPins').append(b);return [photo,b];
});
$('photoToggle').addEventListener('change',()=>{if($('photoToggle').checked&&z<3.6)focusPhotoArea(true);else drawPhotos();});
$('photoAll').addEventListener('change',drawPhotos);
function focusPhotoArea(all=false){
 const w=frame.clientWidth,h=frame.clientHeight,base=viewportScale(w,h);
 if(all){
  const center=photoData.filter(p=>!p.group||p.group==='centro');
  const xs=center.map(p=>p.anchor[0]),ys=center.map(p=>p.anchor[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  cx=(x0+x1)/2;cy=(y0+y1)/2;
  z=clamp(Math.min((w-96)/(700*base*(x1-x0)),(h-96)/(680*base*(y1-y0))),3.6,8);
 }else{
  z=clamp(Math.max(5.5,h/(680*base*.083)*.62),5.5,8);cx=.475;cy=.598;
 }
 draw();
}
function focusPhotoPlace(photo){
 $('photoToggle').checked=true;$('photoAll').checked=true;
 drawPhotos();$('photoArea').value=photoAreas[photo.group]?photo.group:'';
 [cx,cy]=photo.anchor;z=frame.clientWidth<620?7.4:5.6;draw();
}
function focusPhotoGroup(group){
 const items=photoData.filter(p=>p.group===group);
 if(!items.length)return;
 if(items.length===1){focusPhotoPlace(items[0]);return;}
 $('photoToggle').checked=true;$('photoAll').checked=true;
 drawPhotos();$('photoArea').value=photoAreas[group]?group:'';
 const w=frame.clientWidth,h=frame.clientHeight,base=viewportScale(w,h);
 const xs=items.map(p=>p.anchor[0]),ys=items.map(p=>p.anchor[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 cx=(x0+x1)/2;cy=(y0+y1)/2;
 const spanX=Math.max(x1-x0,.025),spanY=Math.max(y1-y0,.025);
 z=clamp(Math.min((w-110)/(700*base*spanX),(h-110)/(680*base*spanY)),4.8,frame.clientWidth<620?9:8);
 draw();
}
$('photoArea').addEventListener('change',e=>{
 if(e.target.value)focusPhotoGroup(e.target.value);
});
$('photoCenterAll').addEventListener('click',()=>{$('photoAll').checked=true;$('photoArea').value='';focusPhotoArea(true);});
$('photoExample').addEventListener('click',()=>{
 switchMode('compare');
 for(const [side,d] of Object.entries({left:'1956-57',right:'2025'})){$(side+'Date').value=d;applyDate(side,d);}
 focusPhotoArea();
});
if(new URLSearchParams(location.search).get('fotos')==='1'){
 $('photoToggle').checked=true;
 if(!new URLSearchParams(location.search).has('izq'))$('photoExample').click();else focusPhotoArea();
}else drawPhotos();

/* Current OSM data lives apart from the official street gazetteer and archival layers. */
var osmReady=true;
const osmStrings={
 es:{area:'Datos actuales del centro y su entorno, no del año elegido.',zoom:'Acércate para ver calles y edificios actuales del centro.',away:'Fuera del área cubierta. Puedes volver al centro.',wait:'Cargando datos actuales…',error:'No se pudo cargar la capa. Desactívala y actívala para reintentar.',close:'Cerrar lugar'},
 eu:{area:'Erdiguneko eta inguruko gaurko datuak dira, ez hautatutako urtekoak.',zoom:'Hurbildu erdiguneko gaurko kaleak eta eraikinak ikusteko.',away:'Estalitako eremutik kanpo. Erdigunera itzul zaitezke.',wait:'Gaurko datuak kargatzen…',error:'Ezin izan da geruza kargatu. Desaktibatu eta aktibatu berriro.',close:'Lekua itxi'}
};
const osmToggle=$('osmToggle'), osmLayer=$('osmPlaces'), osmCanvas=$('osmBuildings'), osmPen=osmCanvas.getContext('2d');
const osmPins=new Map(), osmSvg=$('osmStreetText'), osmNS='http://www.w3.org/2000/svg';
let osmData=null,osmRequest=null,osmFailed=false;
function openOsm(p){
 const d=$('osmDialog');if(document.fullscreenElement===frame)frame.append(d);$('osmTitle').textContent=p[lang==='es'?0:1];
 $('osmObject').href='https://www.openstreetmap.org/'+p[5]+'/'+p[6];
 $('osmClose').setAttribute('aria-label',osmStrings[lang].close);
 d.showModal();
}
function loadOsm(){
 if(osmData||osmRequest)return;
 osmFailed=false;
 osmRequest=fetch('city/osm-centro.json?v=20261211b').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(data=>{osmData=data;}).catch(()=>{osmFailed=true;}).finally(()=>{osmRequest=null;queueNames();});
}
function drawOsm(boxes,official){
 const on=osmToggle.checked, t=osmStrings[lang];
 $('osmControls').hidden=!on;
 const hint=$('osmHint'), set=text=>{if(hint.textContent!==text)hint.textContent=text;};
 const [w,h,iw,ih,dx,dy]=geometry;
 const X=x=>dx+iw*x,Y=y=>dy+ih*y;
 const coverage=osmData?.coverage, wide=z<6;
 const visible=coverage?.some(b=>X(b[2])>0&&X(b[0])<w&&Y(b[3])>0&&Y(b[1])<h);
 osmCanvas.hidden=osmLayer.hidden=!on||!visible||wide;
 osmSvg.toggleAttribute('hidden',osmCanvas.hidden);
 if(!on)return;
 set(osmFailed?t.error:!coverage?t.wait:wide?t.zoom:!visible?t.away:t.area);
 if(osmCanvas.hidden)return;
 const ratio=Math.min(devicePixelRatio||1,2);
 const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
 if(osmCanvas.width!==pw||osmCanvas.height!==ph){osmCanvas.width=pw;osmCanvas.height=ph;}
 osmPen.setTransform(ratio,0,0,ratio,0,0);osmPen.clearRect(0,0,w,h);
 osmPen.save();
 osmPen.beginPath();for(const b of coverage)osmPen.rect(X(b[0]),Y(b[1]),iw*(b[2]-b[0]),ih*(b[3]-b[1]));osmPen.clip();
 osmPen.beginPath();
 const near=(x,y)=>x>-220&&x<w+220&&y>-220&&y<h+220;
 for(const path of osmData.buildings){
  if(!path.some(p=>near(X(p[0]),Y(p[1]))))continue;
  osmPen.moveTo(X(path[0][0]),Y(path[0][1]));for(const p of path.slice(1))osmPen.lineTo(X(p[0]),Y(p[1]));osmPen.closePath();
 }
 osmPen.lineWidth=.75;osmPen.strokeStyle='#cbbfaedb';osmPen.fillStyle='#d5cec344';osmPen.fill();osmPen.stroke();
 const streetPaths=osmData.roads.map(row=>[row,row[3].map(p=>[X(p[0]),Y(p[1])])]).filter(([,p])=>p.some(v=>near(...v)));
 if(z>=7){
  osmPen.lineJoin='round';osmPen.lineCap='round';
  for(const [row,path] of streetPaths){
   const lane=row[4],ped=['footway','steps','path','pedestrian'].includes(lane);
   const width=Math.min(ped?11:19,(ped?.45:row[2]===0?.85:.62)*z);
   osmPen.beginPath();osmPen.moveTo(...path[0]);for(const p of path.slice(1))osmPen.lineTo(...p);
   osmPen.lineWidth=width+1.4;osmPen.strokeStyle='#b8ad9eb0';osmPen.stroke();
   osmPen.lineWidth=width;osmPen.strokeStyle=ped?'#edeaf2bb':'#fffdf2bf';osmPen.stroke();
  }
 }
 osmPen.restore();
 osmSvg.replaceChildren();
 for(const e of osmPins.values())e.hidden=true;
 const ci=lang==='es'?0:1;
 const visibleName=(x,y,rx,ry)=>x>=rx+5&&x<=w-rx-5&&y>=ry+8&&y<=h-ry-54&&!crowded(boxes,x,y,rx,ry);
 const rank=z>=19?3:z>=10?2:1,cap=w<580?6:11;
 let count=0;
 for(const p of osmData.points.filter(p=>p[2]<=rank).sort((a,b)=>a[2]-b[2]||Math.hypot(X(a[3])-w/2,Y(a[4])-h/2)-Math.hypot(X(b[3])-w/2,Y(b[4])-h/2))){
  if(count>=cap)break;
  const x=X(p[3]),y=Y(p[4]),name=p[ci], half=Math.min(w<580?82:106,Math.max(28,name.length*3.35+9));
  if(!visibleName(x,y-20,half,16))continue;
  const key=p[5]+p[6];let b=osmPins.get(key);
  if(!b){b=document.createElement('button');b.type='button';b.className='osmPlace';b.addEventListener('click',()=>openOsm(p));osmPins.set(key,b);osmLayer.append(b);}
  b.textContent=name;b.title=name;b.setAttribute('aria-label',name);b.style.left=x+'px';b.style.top=y+'px';b.hidden=false;
  boxes.push([x,y-13,half,26]);count++;
 }
 if(official||z<8)return;
 osmPen.font=(w<580?'11px':'12px')+' system-ui,sans-serif';
 const candidates=[];
 for(const [row,p] of streetPaths){
  const name=row[ci];
  if(!name||z<11&&['steps','path','footway'].includes(row[4]))continue;
  const needs=osmPen.measureText(name).width+14;
  if(needs>w*.57)continue;
  const steps=[0];
  for(let i=1;i<p.length;i++)steps.push(steps[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const total=steps.at(-1), radius=needs/2;
  if(total<needs+2)continue;
  const at=d=>{
   let low=1,high=steps.length-1;
   while(low<high){const mid=(low+high)>>1;if(steps[mid]<d)low=mid+1;else high=mid;}
   const l=steps[low]-steps[low-1], t=l?(d-steps[low-1])/l:0,a=p[low-1],b=p[low];
   return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  };
  // Sample label windows across the visible street, not just the midpoint of the whole road.
  const interval=Math.max(16,Math.min(50,(total-needs)/4));
  for(let center=radius+(total-needs)%interval/2;center<=total-radius;center+=interval){
   const [x,y]=at(center);
   if(x<12||x>w-12||y<12||y>h-50)continue;
   const pts=Array.from({length:9},(_,i)=>at(center-radius+needs*i/8));
   if(pts.some(([a,b])=>a<10||a>w-10||b<11||b>h-46))continue;
   const start=pts[0],end=pts.at(-1),u=end[0]-start[0],v=end[1]-start[1],direct=Math.hypot(u,v);
   if(direct/needs<.87)continue;
   let kink=false;
   for(let i=1;i<pts.length-1;i++){
    const [a,b,c]=pts.slice(i-1,i+2), ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1];
    if(ux*vx+uy*vy<.69*Math.hypot(ux,uy)*Math.hypot(vx,vy)){kink=true;break;}
   }
   if(kink)continue;
   if(u<-.001||(Math.abs(u)<.001&&v<0))pts.reverse();
   const rx=Math.max(...pts.map(p=>Math.abs(p[0]-x)))+5,ry=Math.max(...pts.map(p=>Math.abs(p[1]-y)))+6;
   if(crowded(boxes,x,y,rx,ry))continue;
   candidates.push({name,x,y,rx,ry,pts,score:row[2]*55+Math.hypot(x-w/2,y-h/2)/2+(needs-direct)*2});
  }
 }
 const labels=new Map();
 candidates.sort((a,b)=>a.score-b.score);
 const max=w<580?10:17;
 let num=0;
 for(const q of candidates){
  const {name,x,y,rx,ry,pts}=q;
  if(num>=max)break;
  if(crowded(boxes,x,y,rx,ry)||(labels.get(name)||[]).some(p=>Math.hypot(p[0]-x,p[1]-y)<(w<580?370:440)))continue;
  labels.set(name,[...(labels.get(name)||[]),[x,y]]);
  const id='osm-street-'+num++;
  const path=document.createElementNS(osmNS,'path');
  path.id=id;path.setAttribute('d',pts.map(([a,b],i)=>(i?'L':'M')+a.toFixed(1)+' '+b.toFixed(1)).join(' '));
  path.setAttribute('fill','none');path.setAttribute('stroke','none');osmSvg.append(path);
  const el=document.createElementNS(osmNS,'text'), along=document.createElementNS(osmNS,'textPath');
  el.setAttribute('class','osmRoadText');el.setAttribute('dy','.34em');
  along.setAttribute('href','#'+id);along.setAttribute('startOffset','50%');along.setAttribute('text-anchor','middle');along.textContent=name;el.append(along);osmSvg.append(el);
  boxes.push([x,y,rx,ry]);
 }
}
osmToggle.addEventListener('change',()=>{if(osmToggle.checked)loadOsm();queueNames();});
$('osmCenter').addEventListener('click',()=>{[cx,cy]=photoXY(-2.6738,42.8472);z=frame.clientWidth<620?15:11;draw();});

$('osmExample').addEventListener('click',()=>{[cx,cy]=photoXY(-2.6729,42.84935);z=frame.clientWidth<620?22:19;draw();});

const initQuery=new URLSearchParams(location.search);
if(initQuery.get('hegaldi')==='1972'){
 for(const [side,key,backup] of [['left','izq','1968'],['right','der','1972']]){
  const d=initQuery.get(key);
  const target=['1968','1972','1977-78'].includes(d)?d:backup;
  $(side+'Date').value=target;applyDate(side,target);
 }
 [cx,cy]=photoXY(-2.6774,42.8498);z=frame.clientWidth<620?8.5:6.7;sep.value=48;compare();draw();
}else if(initQuery.get('pnoa')==='1'){
 for(const [side,key,backup] of [['left','izq','1997-98'],['right','der','1998']]){
  const wanted=initQuery.get(key),target=compareDates.includes(wanted)?wanted:backup;
  $(side+'Date').value=target;applyDate(side,target);
 }
 [cx,cy]=photoXY(-2.6465,42.8498);z=frame.clientWidth<620?6.8:5.2;sep.value=49;compare();draw();
}else{
 const archivePhoto=photoData.find(p=>p.id===initQuery.get('foto'));
 if(archivePhoto){
  for(const [side,key] of [['left','izq'],['right','der']]){
   const target=initQuery.get(key);
   if(compareDates.includes(target)){$(side+'Date').value=target;applyDate(side,target);}
  }
  focusPhotoPlace(archivePhoto);
 }else if(!initQuery.has('fase')&&!initQuery.has('calle')&&!initQuery.has('historia')){
  let touched=false;
  if(initQuery.get('modo')==='cronologia'||(initQuery.has('base')&&!initQuery.has('izq'))){
   const b=initQuery.get('base');
   switchMode('time');
   if(dates.includes(b)){chooseYear(b);applyDate('right',b);}
   touched=true;
  }else{
   for(const [side,key] of [['left','izq'],['right','der']]){
    const target=initQuery.get(key);
    if(compareDates.includes(target)){$(side+'Date').value=target;applyDate(side,target);touched=true;}
   }
  }
  const cut=Number(initQuery.get('corte'));
  if(Number.isFinite(cut)&&initQuery.has('corte')){sep.value=clamp(Math.round(cut),0,100);compare();touched=true;}
  const qx=Number(initQuery.get('x')),qy=Number(initQuery.get('y')),qz=Number(initQuery.get('z'));
  if(Number.isFinite(qx)&&initQuery.has('x')&&Number.isFinite(qy)&&initQuery.has('y')){cx=clamp(qx,0,1);cy=clamp(qy,0,1);touched=true;}
  if(Number.isFinite(qz)&&initQuery.has('z')){z=clamp(qz,1,maxZoom());touched=true;}
  if(initQuery.get('auzoak')==='1'){$('showDistricts').checked=true;touched=true;}
  if(initQuery.get('kaleak')==='1'){$('showNames').checked=true;touched=true;}
  if(initQuery.get('osm')==='1'){osmToggle.checked=true;loadOsm();touched=true;}
  if(touched){updateLayersBadge();draw();}
 }
}
function buildShareUrl(){
 const q=new URLSearchParams();
 q.set('lang',lang);
 if(mode==='time'){q.set('modo','cronologia');q.set('base',timeYear);}
 else{q.set('izq',sources.left);q.set('der',sources.right);if(+sep.value!==51)q.set('corte',String(sep.value));}
 if(z>1.01){q.set('x',cx.toFixed(4));q.set('y',cy.toFixed(4));q.set('z',z.toFixed(2));}
 if($('showDistricts').checked)q.set('auzoak','1');
 if($('showNames').checked)q.set('kaleak','1');
 if($('photoToggle').checked)q.set('fotos','1');
 if(osmToggle.checked)q.set('osm','1');
 if(historyState.open&&historyState.phase&&historyState.feature){q.set('fase',historyState.phase.id);q.set('lugar',historyState.feature.id);}
 else if(storyIsOpen)q.set('historia',storyKey);
 return new URL('?'+q.toString(),location.href).href;
}
let shareTimer=0;
$('shareView')?.addEventListener('click',async()=>{
 const btn=$('shareView'),url=buildShareUrl();
 try{history.replaceState(null,'',url);}catch{}
 let ok=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);ok=true;}}catch{}
 const msg=ok?(lang==='es'?'Enlace copiado':'Esteka kopiatuta'):(lang==='es'?'Enlace actualizado':'Esteka eguneratuta');
 btn.textContent=msg;btn.classList.add('copied');
 $('placeState').textContent=msg;
 clearTimeout(shareTimer);
 shareTimer=setTimeout(()=>{btn.textContent=(lang==='es'?es:eu).shareView;btn.classList.remove('copied');},2400);
});
updateLayersBadge();
