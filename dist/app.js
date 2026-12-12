const es={menu:'Navegación',years:'Selección de año',navAtlas:'Atlas',navStory:'Historia',navSources:'Fuentes',tag:'ENCICLOPEDIA HISTÓRICA DE VITORIA-GASTEIZ',hero:'La misma ciudad.<br><em>Otra época.</em>',intro:'Descubre cómo cambió Vitoria-Gasteiz a través de mapas, fotografías aéreas y documentos originales.',explore:'Abrir el atlas',read:'Leer la historia',heroPlace:'El Ensanche y el ferrocarril · 1958',atlasTag:'ATLAS HISTÓRICO',atlasTitle:'Gasteiz a través del tiempo',atlasIntro:'La estación, La Florida y el Ensanche en el mismo encuadre. Elige un año y compáralo con la vista actual.',range:'Mueve la línea divisoria',period:'ELIGE UN AÑO',geoNote:'Las imágenes muestran la misma zona a la misma escala. El plano de 1888 puede presentar leves desajustes.',storyTag:'ENCICLOPEDIA · EDAD MEDIA',storyTitle:'¿Qué ocurrió en 1181?',storyDek:'El fuero nos da una fecha. La arqueología, en cambio, muestra las huellas de una población anterior.',more:'Ver los demás temas del primer prototipo',e1:'DOCUMENTADO',proof1:'En 1181, Sancho VI el Sabio otorgó el fuero a la villa, que aparece con el nombre de Nova Victoria en el documento.',city:'Ficha del Ayuntamiento',e2:'¿QUÉ ACLARA LA ARQUEOLOGÍA?',proof2:'Las excavaciones han sacado a la luz restos de una población anterior a 1181. El fuero no marca la llegada de los primeros habitantes.',research:'Investigación de la UPV/EHU',creditsTag:'PROCEDENCIA DE LAS IMÁGENES',creditsTitle:'Fuentes y créditos',source1888:'Plano de Dionisio Casañal',geo:'Georreferenciación: geoEuskadi',source1958:'Ortofoto histórica de Álava',source2024:'Ortofoto de Álava',edition:'Atlas histórico de la ciudad'};
Object.assign(es,{modes:'Modo de visualización',explore:'Abrir el mapa de la ciudad',routeEntry:'Hacer la ruta',routeMode:'Ruta guiada',freeMode:'Atlas libre',walkTag:'PASEO POR LA HISTORIA',walkTitle:'De La Florida a la estación',then:'Ver antes',zoom:'Acercar a la parada',noticeThis:'Fíjate en el mapa: ',prev:'Anterior',next:'Siguiente',photoCredit:'Fotografía del parque de La Florida (1890–1900)',photoChange:'Imagen redimensionada.'});
const initial=Object.fromEntries([...document.querySelectorAll('[data-t]')].map(e=>[e.dataset.t,e.innerHTML]));
const copy={
 eu:{1888:['Hiria plano batean','Jarraitu trenbidearen marra. Casañalen planoak hiriaren eta inguruko lur irekien arteko kontrastea erakusten du.'],1958:['Hiria airetik','Bilatu trenbidea irudiaren behealdean. Mugitu banalerroa eta begiratu nola aldatu diren inguruko etxadiak.'],2024:['Gaur egungo Gasteiz','Aztertu gaurko hiria. Itzuli 1888ra edo 1958ra, kaleei eta trenbideari berriro begiratzeko.']},
 es:{1888:['La ciudad en un plano','Sigue el trazado del ferrocarril. El plano de Casañal muestra el contraste entre la ciudad y los terrenos abiertos de su entorno.'],1958:['La ciudad desde el aire','Localiza la vía en la parte inferior. Mueve la separación y fíjate en cómo han cambiado las manzanas de alrededor.'],2024:['La ciudad actual','Explora la vista de hoy. Vuelve a 1888 o 1958 para comparar el trazado de las calles y del ferrocarril.']}
};
let lang='eu',year='1888';
try{
 const qLang=new URLSearchParams(location.search).get('lang');
 const saved=qLang||localStorage.getItem('gasteizLang')||sessionStorage.getItem('gasteizLang');
 if(saved==='es'||saved==='eu')lang=saved;
}catch{}
const $=id=>document.getElementById(id);
function render(){
 document.documentElement.lang=lang;
 document.title=lang==='es'?'Gasteiztoria · Vitoria-Gasteiz en el tiempo':'Gasteiztoria · Gasteiz denboran';
 document.querySelectorAll('[data-t]').forEach(e=>{const v=(lang==='es'?es:initial)[e.dataset.t];if(v!==undefined)e.innerHTML=v;});
 document.querySelectorAll('[data-label]').forEach(e=>e.setAttribute('aria-label',(lang==='es'?es:{menu:'Nabigazioa',years:'Urtea aukeratu',modes:'Ikusteko modua'})[e.dataset.label]));
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
 document.querySelectorAll('[data-year]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===year)));
 const single=year==='2024'; $('past').hidden=single;$('divider').hidden=single;$('pastYear').hidden=single;document.querySelector('.slider').hidden=single;
 if(!single&&$('past').getAttribute('src')!==year+'.webp')$('past').src=year+'.webp';
 $('past').alt=(lang==='es'?'Vitoria-Gasteiz, ':'Gasteiz, ')+year;
 $('today').alt=lang==='es'?'Vitoria-Gasteiz, 2024':'Gasteiz, 2024';
 $('pastYear').textContent=year;
 const [heading,body]=copy[lang][year];$('yearTitle').textContent=heading;$('yearText').textContent=body;
 $('yearSource').textContent=lang==='eu'?'Ikusi iturria':'Ver la fuente';$('yearSource').href='#source'+year;
}
function slide(){const v=$('ratio').value;$('map').style.setProperty('--cut',v+'%');$('pct').textContent=v+'%'; if(year!=='2024'){ $('pastYear').hidden=+v<9;$('todayYear').hidden=+v>91; } else $('todayYear').hidden=false;}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{lang=b.dataset.lang;try{localStorage.setItem('gasteizLang',lang);sessionStorage.setItem('gasteizLang',lang);}catch{}render();slide();drawRoute()}));
document.querySelectorAll('[data-year]').forEach(b=>b.addEventListener('click',()=>{year=b.dataset.year;if(+($('ratio').value)<10||+($('ratio').value)>90){$('ratio').value='55';slide()}render();slide();drawRoute()}));
$('ratio').addEventListener('input',()=>{slide();drawRoute()});
const route=[
 {pos:[31.36,48.13], year:'1888', img:'florida-archivo.webp', src:'https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/92/00/89200.pdf#page=1',
 eu:['Florida','Hiriaren ertzeko lorategia','Florida parkea 1820an sortu zen. 1855ean handitu zuten, Santa Klara komentuaren baratzeak baliatuta. Ordura arte baratze izandako lurrak paseatzeko eta elkartzeko toki bihurtu ziren.','Bilatu parkearen berdegunea 2024ko irudian, eta alderatu 1888ko planoan ageri den lorategiarekin.','Udalaren parkearen historia','Florida parkea, 1890–1900. Lorenzo Elorza · Photo Araba · CC BY 4.0.'],
 es:['La Florida','Un jardín en el borde de la ciudad','La Florida nació en 1820 y se amplió en 1855 sobre las huertas del convento de Santa Clara. Un terreno de huertas pasó a ser un lugar de paseo y encuentro.','Localiza la mancha verde de 2024 y compárala con el jardín que dibujó Casañal en 1888.','Historia del parque, Ayuntamiento','Parque de La Florida, 1890–1900. Lorenzo Elorza · Photo Araba · CC BY 4.0.']},
 {pos:[50.05,52.15], year:'1888', img:'ensan-crop.webp', src:'https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/04/63/80463.pdf#page=14',
 eu:['Zabalgunea','Erdigunea hegoaldera zabaldu zen','1865ean onartu zen zabalgune-plana. Dato kaleak, garai hartan Geltoki kalea izenekoak, gaurko Espainia plaza eta geltokia lotzen ditu.','Jarraitu kale zuzenari geltokiraino. Planoan ikusten da hirigune zaharraren eta zabalgunearen arteko aldea.','XIX. mendeko Zabalgunea, Udala','Dato kalearen ingurua, 1888ko planoaren zatia. Biblioteca del Instituto Geográfico Nacional CC-BY 4.0 ign.es.'],
 es:['El Ensanche','El centro se abrió hacia el sur','El plan de ensanche se aprobó en 1865. La calle Dato, entonces calle de la Estación, une la actual plaza de España con el ferrocarril.','Sigue esa calle recta hasta la estación. En el plano puedes distinguir el trazado del casco antiguo del de las nuevas manzanas.','El Ensanche del siglo XIX, Ayuntamiento','Entorno de la calle Dato, recorte del plano de 1888. Obra derivada de Biblioteca del Instituto Geográfico Nacional CC-BY 4.0 ign.es.']},
 {pos:[49.47,70.59], year:'1958', img:'station-crop.webp', src:'https://www.adif.es/w/vitoria-gasteiz',
 eu:['Geltokia','Hiria trenbidearen bi aldeetan','Trenbidea XIX. mendean iritsi zen; gaur egungo geltokiaren eraikina, ordea, 1934koa da. Ez dira gauza bera trenaren etorrera eta gaur ikusten dugun eraikinaren historia.','Alderatu trenbidearen bi aldeak 1958ko eta 2024ko irudietan. Zer aldatu da gehien?','Geltokiaren fitxa, Adif','Geltokia eta trenbidea, 1958ko ortoargazkiaren zatia. Eusko Jaurlaritza / Gobierno Vasco.'] ,
 es:['La estación','La ciudad a ambos lados de la vía','El ferrocarril llegó en el siglo XIX, pero el edificio actual de la estación es de 1934. La llegada del tren y la historia del edificio que vemos hoy son dos cosas distintas.','Compara ambos lados de la vía en las vistas de 1958 y 2024. ¿Qué ha cambiado más?','Ficha de la estación, Adif','Estación y vías, recorte de la ortofoto de 1958. Eusko Jaurlaritza / Gobierno Vasco.']}
];
let stop=0,mode='route',zoom=false;
function drawRoute(){
 const live=mode==='route', item=route[stop], [name,title,story,look,source,caption]=item[lang];
 ['routeTop','routeDetail','pins','zoomStop'].forEach(x=>$(x).hidden=!live);
 $('thenNow').hidden=year==='2024';
 $('zoomStop').textContent=lang==='es'?(zoom?'Ver mapa completo':'Acercar a la parada'):(zoom?'Ikusi mapa osoa':'Hurbildu geldialdira');
 $('zoomStop').setAttribute('aria-pressed',String(zoom));
 const focus=live&&zoom;
 $('mapPlane').style.setProperty('--magnification',focus?'1.45':'1');
 $('mapPlane').style.setProperty('--fx',item.pos[0]+'%');$('mapPlane').style.setProperty('--fy',item.pos[1]+'%');
 const showingPast=+$('ratio').value===100;
 $('thenNow').textContent=lang==='es'?(showingPast?'Ver ahora':'Ver antes'):(showingPast?'Ikusi orain':'Ikusi lehen');
 $('thenNow').setAttribute('aria-pressed',String(showingPast));
 document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));
 document.querySelectorAll('[data-stop]').forEach(x=>{
   const i=+x.dataset.stop, label=route[i][lang][0];
   if(i===stop)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current');
   if(x.classList.contains('pin'))x.setAttribute('aria-label',label);else x.textContent=(i+1)+' · '+label;
 });
 $('stopProgress').textContent=(lang==='es'?'PARADA ':'GELDIALDIA ')+(stop+1)+' / 3 · '+name.toUpperCase();
 $('stopTitle').textContent=title;$('stopStory').textContent=story;$('stopLook').textContent=look;
 $('stopSource').textContent=source;$('stopSource').href=item.src;
 if($('stopImage').getAttribute('src')!==item.img)$('stopImage').src=item.img;
 $('stopImage').alt=name+' · '+(stop===0?'1890–1900':item.year);
 $('stopCaption').textContent=caption;
 if(stop===0){const a=document.createElement('a');a.textContent=lang==='es'?'Ficha y licencia':'Fitxa eta lizentzia';a.href='#sourceFlorida';$('stopCaption').append(' ',a);}
 $('prev').disabled=stop===0;
 $('next').textContent=stop===2?(lang==='es'?'Volver al inicio':'Hasierara itzuli'):(lang==='es'?'Siguiente':'Hurrengoa');
}
function pickStop(i,fromMap=false){stop=i;year=route[i].year;mode='route';$('ratio').value='55';render();slide();drawRoute();}
document.querySelectorAll('[data-stop]').forEach(x=>x.addEventListener('click',()=>pickStop(+x.dataset.stop)));
document.querySelectorAll('[data-mode]').forEach(x=>x.addEventListener('click',()=>{mode=x.dataset.mode;zoom=false;drawRoute()}));
$('thenNow').addEventListener('click',()=>{$('ratio').value=+$('ratio').value===100?'0':'100';slide();drawRoute();});
$('zoomStop').addEventListener('click',()=>{zoom=!zoom;drawRoute()});
$('prev').addEventListener('click',()=>{if(stop>0)pickStop(stop-1)});
$('next').addEventListener('click',()=>pickStop((stop+1)%route.length));
render();slide();drawRoute();
