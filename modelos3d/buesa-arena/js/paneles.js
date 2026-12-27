/* Interfaz común con Mendizorrotza: textos de las paradas, archivo, historia, plano de asientos y ayuda. */
const $=id=>document.getElementById(id);
const icons={spark:'M12 3l1.9 5.6L19.5 10.5 13.9 12.4 12 18l-1.9-5.6L4.5 10.5l5.6-1.9z M19 16v5 M16.5 18.5h5',seat:'M6 13V5Q6 3 8 3H16Q18 3 18 5V13M4 10V16H20V10M7 16V21M17 16V21M5 12H19',
 compare:'M12 2V22M8 5H3V19H8M16 5H21V19H16',
 photo:'M3 4H21V20H3ZM3 17L9 11L13 15L16 12L21 17M16 8H16.1',
 help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 14 11Q12 12 12 14M12 17H12.1',
 prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',play:'M6 3L20 12L6 21Z',stop:'M5 5H19V19H5Z',
 close:'M5 5L19 19M19 5L5 19',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 reset:'M4 4V10H10M4 10A8.5 8.5 0 1 1 5 17',
 people:'M15 8A3.5 3.5 0 1 1 8 8A3.5 3.5 0 1 1 15 8M5 20V18Q5 14 11 14Q18 14 18 18V20M18 5Q22 8 18 11M20 14Q23 15 22 19',
 sun:'M12 7.5A4.5 4.5 0 1 1 11.9 7.5M12 1V3.5M12 20.5V23M1 12H3.5M20.5 12H23M4.2 4.2L6 6M18 18L19.8 19.8M19.8 4.2L18 6M6 18L4.2 19.8',moon:'M20 14A8.5 8.5 0 1 1 10 4A7 7 0 0 0 20 14',bulb:'M9 18H15M10 21H14M9 15Q6 12.5 6 9A6 6 0 0 1 18 9Q18 12.5 15 15Z',
 audio:'M3 16V12A9 9 0 0 1 21 12V16M3 14H7V21H5Q3 21 3 19ZM21 14H17V21H19Q21 21 21 19Z',
 walk:'M14 4A2 2 0 1 1 13.9 4M6 21L10 15L9 10L13 8L15 12L19 13M11 14L15 17L16 21M9 10L6 13',
 layers:'M12 3L21 8L12 13L3 8ZM3 12L12 17L21 12M3 16L12 21L21 16',time:'M12 7V12L15 14M4 5V10H9M4 10A8.5 8.5 0 1 1 4 14',
 cube:'M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22',map:'M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21',stands:'M3 20H21V5H16V10H11V15H6V20',
 court:'M3 5H21V19H3ZM12 5V19M14.5 12A2.5 2.5 0 1 1 9.5 12A2.5 2.5 0 1 1 14.5 12M3 9H6V15H3M21 9H18V15H21',gate:'M4 21V9Q12 1 20 9V21M9 21V13H15V21M2 21H22',
 dome:'M2 18Q4 6 12 6T22 18ZM12 6V18M7 18Q7 10 12 6Q17 10 17 18',book:'M12 6Q8 3 3 4V19Q8 18 12 21Q16 18 21 19V4Q16 3 12 6V21',frame:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15M9 9H15V15H9Z',
 drone:'M7 7L17 17M17 7L7 17M8 5A3 3 0 1 1 2 5A3 3 0 1 1 8 5M22 5A3 3 0 1 1 16 5A3 3 0 1 1 22 5M8 19A3 3 0 1 1 2 19A3 3 0 1 1 8 19M22 19A3 3 0 1 1 16 19A3 3 0 1 1 22 19'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML=icon(el.dataset.icon)+el.innerHTML;
  if(el.getAttribute('aria-label'))el.title=el.getAttribute('aria-label');
});
const years=epochs.map(e=>e.year);
const options=(items,key)=>items.map(([v,label])=>'<option value="'+v+'" '+(String(v)===String(key)?'selected':'')+'>'+label+'</option>').join('');
const press=(el,on)=>(typeof el==='string'?$(el):el).setAttribute('aria-pressed',String(on));
const cada=(css,run)=>document.querySelectorAll(css).forEach(run);

/* Resumen de cada época para la línea del tiempo. */
const RESUMEN={
  1989:t('Una cúpula sin columnas para la feria de ganado. Todavía no hay canastas.','Zutaberik gabeko kupula, abere-azokarako. Oraindik ez dago saskirik.'),
  1990:t('5.012 localidades alrededor de una cancha provisional, montada en cuatro meses.','5.012 eserleku, lau hilabetean muntatutako behin-behineko kantxa baten inguruan.'),
  1996:t('Las mismas 5.012 localidades ven el primer título europeo del club.','5.012 eserleku haietatik ikusi zuten klubaren Europako lehen titulua.'),
  1998:t('La cubierta sube 11,35 metros y ya caben 9.018 espectadores.','Estalkia 11,35 metro igo eta 9.018 ikusle sartzen dira.'),
  2000:t('El Pabellón Araba pasa a llamarse Fernando Buesa. Tiene 9.018 localidades.','Araba pabilioiak Fernando Buesa izena hartu du. 9.018 eserleku ditu.'),
  2007:t('Más sitio en las gradas, hasta 9.700 localidades, sin tocar la cúpula.','Leku gehiago harmailetan, 9.700 eserleku arte, kupula ukitu gabe.'),
  2011:t('Una grúa se lleva la cúpula de 80 metros al aparcamiento.','Garabi batek 80 metroko kupula aparkalekura eraman du.'),
  2012:t('Doce torres, una cubierta de 120 metros y 15.504 localidades.','Hamabi dorre, 120 metroko estalkia eta 15.504 eserleku.'),
  2019:t('La Final Four de la Euroliga llena las 15.504 localidades.','Euroligako Lauko Finala, 15.504 eserlekuko pabilioian.'),
  2020:t('Parqué nuevo, gris y azul, hecho a la medida del pabellón.','Parket berria, grisa eta urdina, pabilioiaren neurrira egina.'),
  2026:t('Hoy, 15.504 localidades rodean una pista de 28 × 15 metros.','Gaur, 15.504 eserlekuk inguratzen dute 28 × 15 metroko kantxa.')
};
/* Qué se ve en cada parada de la visita. */
const TEXTO={
  tribuna:t('Desde las primeras filas, el banquillo queda a un paso y el grito de la grada llega entero.','Lehen ilaretatik, aulkia oso gertu dago eta harmailako oihua oso-osorik iristen da.'),
  fondo:t('Detrás del tablero se entiende la altura del aro: 3,05 metros, y la grada del otro fondo encima.','Taularen atzetik uztaiaren garaiera ulertzen da: 3,05 metro, eta beste muturreko harmaila gainean.'),
  banco:t('La pista a la altura de los ojos de quien espera su turno para salir.','Kantxa, irteteko txandaren zain dagoenaren begien parean.'),
  silla:t('Las sillas de pista están a un metro de la línea. Aquí se oyen las zapatillas.','Kantxako aulkiak marratik metro batera daude. Hemen zapatilak entzuten dira.'),
  aro:t('El aro está a 3,05 metros del suelo. Camina debajo y mira hacia arriba.','Uztaia lurretik 3,05 metrora dago. Ibili azpian eta begiratu gora.'),
  centro:t('El círculo central. Toca el parqué para caminar hasta donde quieras.','Erdiko zirkulua. Ukitu parketa nahi duzun lekuraino ibiltzeko.'),
  marcador:t('Levanta la vista: el marcador cuelga sobre el centro de la pista.','Begiratu gora: markagailua kantxaren erdian zintzilik dago.'),
  cuarto:t('El nivel más alto, abierto con la ampliación de 2012. La pista cabe entera en la mirada.','Mailarik altuena, 2012ko handitzearekin zabaldua. Kantxa osoa begirada batean sartzen da.'),
  vip:t('Barra, sofás y cristal hacia la cancha. La sala mayor ocupa 451 metros cuadrados.','Barra, sofak eta kantxara begirako kristala. Areto handienak 451 metro koadro ditu.'),
  palco:t('Las butacas del palco, por delante del cristal de la sala VIP.','Palkoko besaulkiak, VIP aretoko kristalaren aurrean.'),
  tunel:t('El último tramo antes de la pista. Avanza y la grada se abre delante.','Kantxaren aurreko azken zatia. Egin aurrera eta harmaila parez pare zabalduko da.'),
  pasillo:t('El corredor de servicio une los vestuarios, la sala de prensa y el túnel. En la pared, el palmarés.','Zerbitzu-korridoreak aldagelak, prentsa-aretoa eta tunela lotzen ditu. Horman, palmaresa.'),
  local:t('Taquillas de madera, camisetas colgadas y el escudo en el suelo.','Zurezko armairutxoak, kamisetak zintzilik eta armarria lurrean.'),
  visitante:t('El vestuario del equipo que viene de fuera, más sobrio y con menos espacio.','Kanpotik datorren taldearen aldagela, soilagoa eta txikiagoa.'),
  prensa:t('62 butacas en 143 metros cuadrados, frente a la mesa donde hablan los entrenadores.','62 besaulki 143 metro koadrotan, entrenatzaileek hitz egiten duten mahaiaren aurrean.'),
  vestibulo:t('La entrada principal, con el mostrador y el paso hacia los vestuarios y la zona VIP.','Sarrera nagusia, harrera-mahaiarekin eta aldageletarako eta VIP gunerako pasabidearekin.'),
  planta:t('La pista vista desde el techo, con sus líneas a escala.','Kantxa sabaitik ikusita, marrak eskalan.'),
  feria:t('Suelo liso, luz de lucernario y ni una sola columna que tape la vista.','Zoru laua, sabai-leihoko argia eta ikusmena oztopatzen duen zutaberik ez.'),
  exterior:t('Toca el edificio para elegir una butaca y volar hasta ella.','Ukitu eraikina eserleku bat aukeratu eta haraino hegan joateko.'),
  pie:t('Camina por la explanada. La puerta del acceso principal está abierta.','Ibili zabaldian. Sarrera nagusiko atea zabalik dago.'),
  corte:t('El pabellón sin su techo. Toca cualquier butaca para volar hasta ella.','Pabilioia sabairik gabe. Ukitu edozein eserleku haraino hegan joateko.'),
  cupula:t('La cúpula de los primeros partidos sigue en el aparcamiento, a 213 metros de la nueva.','Lehen partidetako kupulak aparkalekuan jarraitzen du, berritik 213 metrora.'),
  aire:t('El recinto y su aparcamiento sobre la ortofoto de la época.','Esparrua eta aparkalekua, garaiko ortoargazkiaren gainean.')
};
// En las épocas antiguas no se puede entrar por la puerta ni existe todavía la ampliación.
const textoDe=(id,e)=>id==='pie'&&!conSalas(e)?t('Camina alrededor del edificio como era entonces.','Ibili eraikinaren inguruan, orduan zen bezala.'):id==='cupula'&&e.year===2011?t('Mueve el mando y lleva la cúpula desde el pabellón hasta el aparcamiento.','Mugitu agintea eta eraman kupula pabilioitik aparkalekura.'):TEXTO[id];
const GRUPOS=[['pista',t('Pista','Kantxa'),['tribuna','fondo','banco','silla','aro','centro','marcador','cuarto','planta','feria','asiento']],
  ['salas',t('Interiores','Barrualdea'),['vestibulo','pasillo','local','visitante','prensa','tunel','vip','palco']],
  ['fuera',t('Exterior','Kanpoaldea'),['pie','exterior','corte','cupula','aire']]];
const VISTAS=[['corte','cube',t('Pabellón','Pabilioia')],['aire','map',t('Entorno','Ingurua')],['tribuna','stands',t('Grada','Harmaila')],['feria','stands',t('Feria','Azoka')],['centro','court',t('Pista','Kantxa')],['cupula','dome',t('Cúpula','Kupula')],['exterior','gate',t('Exterior','Kanpoa')]];
/* Puntos azules sobre la maqueta: llevan a la visita. */
const PUNTOS=[['pie',e=>[-4.5,e.year>=2011?6:4,e.year>=2011?74:56]],['centro',()=>[0,1,0],true],['tribuna',()=>[7.5,6.5,24.5],true],['cuarto',()=>[-17,21,41],true],['vip',()=>vip(4,mix(VIP.a0,VIP.a1,.5),VIP.y+2),true],['cupula',()=>{const [x,z]=enNorte(213.1,13.4);return[x,17,z]}]];

/* Archivo fotográfico */
const ENCUADRE={araba:'exterior',cupula:'cupula',fachada:'exterior',final:'cuarto'};
const NOTA={
  araba:t('La cúpula elevada y los apoyos dobles de 1998, antes de que llegaran las doce torres.','1998an altxatutako kupula eta euskarri bikoitzak, hamabi dorreak iritsi aurretik.'),
  cupula:t('La primera cubierta, ya en el suelo, vista desde el lado de Salburua.','Lehen estalkia, lurrean jarrita, Salburua aldetik ikusita.'),
  fachada:t('Compara las torres y los tambores. Las lonas de la Final Four ya no están.','Alderatu dorreak eta danborrak. Lauko Finaleko olanak ez daude jada.'),
  final:t('La cancha durante la Final Four, con el marcador anterior al de 2025.','Kantxa Lauko Finalean, 2025ekoaren aurreko markagailuarekin.')
};
const imagenes=e=>{
  const own=photos.filter(([id])=>id==='araba'?e.year>=1998&&e.year<2011:e.year>=2012),first={id:e.air,air:true},rest=[...new Set([...epochs.map(o=>o.air),2025])].sort().filter(a=>a!==e.air).map(id=>({id,air:true}));
  const list=own.map(([id,date,name,by,file,cc])=>({id,date,name,by,file,cc}));if(e.year===2019)list.reverse();
  return[first,...list,...rest].map(p=>p.air?{...p,date:p.id,name:t('El recinto desde el aire','Esparrua airetik'),kind:t('Ortofoto','Ortoargazkia'),
    tip:p.id===e.air?t('El vuelo que sirve de suelo a esta época. Cubre 500 × 500 metros, con el norte arriba.','Garai honen zorua den hegaldia. 500 × 500 metro hartzen ditu, iparra goian.'):t('Otro vuelo del mismo lugar, para ver cómo cambió el entorno.','Leku beraren beste hegaldi bat, ingurua nola aldatu zen ikusteko.')}:{...p,kind:t('Fotografía','Argazkia'),tip:NOTA[p.id]});
};
let foto=0,album=[];
const credito=p=>p.air?'Eusko Jaurlaritza / Gobierno Vasco · <a href="https://www.geo.euskadi.eus/" target="_blank" rel="noopener">geoEuskadi</a>':
  p.by+' · <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.file)+'">Wikimedia Commons</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/'+p.cc+'/">CC BY-SA '+p.cc+'</a>';
function archivo(e){
  if(album.year===e.year)return;album=imagenes(e);album.year=e.year;foto=e.year===2019?1:0;
  $('strip').innerHTML=album.map((p,i)=>'<button value="'+i+'" aria-label="'+p.date+' · '+p.name+'" title="'+p.date+' · '+p.name+'"><img loading="lazy" alt="" src="'+photoURL(p.id+'-s')+'"></button>').join('');ficha();
}
function ficha(){
  const p=album[foto];
  $('photoKind').textContent=p.kind;$('counter').textContent=foto+1+' / '+album.length;$('photoDate').textContent=p.date;$('photoName').textContent=p.name;$('photoTip').textContent=p.tip;$('photoCredit').innerHTML=credito(p);
  $('picture').src=photoURL(p.id+(p.air?'-m':''));$('picture').alt=p.name+' · '+p.date;
  [...$('strip').children].forEach((b,i)=>press(b,i===foto));
  if($('lightbox').open)ampliar();
}
function ampliar(){
  const p=album[foto];$('print').classList.remove('real');$('large').src=photoURL(p.id);$('large').alt=p.name;$('lightDate').textContent=p.date;$('lightName').textContent=p.name;
  $('lightCredit').innerHTML=credito(p)+(p.air?' · 500 × 500 m':' · '+t('Copia reducida','Kopia txikitua'));if(!$('lightbox').open)$('lightbox').showModal();
}
$('strip').onclick=e=>{const b=e.target.closest('button');if(b){foto=+b.value;ficha()}};
$('enlarge').onclick=ampliar;
$('natural').onclick=$('large').onclick=()=>$('print').classList.toggle('real');
const pasarFoto=k=>{foto=(foto+k+album.length)%album.length;ficha()};
$('photoPrev').onclick=()=>pasarFoto(-1);$('photoNext').onclick=()=>pasarFoto(1);
$('align').onclick=()=>{
  // Las fotos posteriores a la reforma se comparan con su época; los vuelos, con la vista desde arriba.
  const p=album[foto],e=p.air?epochs.find(e=>e.air===p.id):null;stopTour();
  if(e&&e!==current.e&&!alternate)go(e.year,'aire');else movePlace(p.air?'aire':ENCUADRE[p.id]);
  if(p.air){pitch=-1.5;yaw=0;zoom=1;requestDraw()}
};

/* Ventanas */
const modal=$('modal'),panel=$('panel');
function display(kicker,title,html){stopTour();$('kicker').textContent=kicker;$('heading').textContent=title;panel.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
$('close').onclick=()=>modal.close();
cada('dialog',d=>{
  const shut=d.querySelector('.shut');if(shut)shut.onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
});
const links=refs=>'<div class="links">'+refs.map(i=>'<a href="'+sources[i][1]+'" rel="noopener" target="_blank">'+sources[i][0]+'<span>↗</span></a>').join('')+'</div>';
function story(){
  const e=current.e,next=years[(epochs.indexOf(e)+1)%years.length];
  display(e.year+' · '+capacity(e),e.title,'<p class="lead">'+e.story+'</p><div class="acts"><button id="continue" class="primary">'+t('Seguir en ','Jarraitu: ')+next+' →</button><button id="compareNow">'+t('Comparar épocas','Alderatu garaiak')+'</button></div><h3>'+t('Fuentes','Iturriak')+'</h3>'+links(e.refs));
  $('compareNow').onclick=()=>{modal.close();maqueta();comparison(years[Math.max(0,epochs.indexOf(e)-1)])};
  $('continue').onclick=()=>{changeYear(next);story()};
}
$('read').onclick=story;
$('help').onclick=()=>{
  const p=s=>'<p>'+s+'</p>',h=s=>'<h3>'+s+'</h3>';
  display('1989–2026',t('Cómo hacer la visita','Nola egin bisita'),
    p(t('Arrastra para mirar alrededor y acércate con la rueda o con dos dedos. En la visita inmersiva toca el suelo para caminar hasta ese punto, o usa el mando redondo o las teclas WASD. Con Mayúsculas vas más deprisa.','Arrastatu ingurura begiratzeko eta hurbildu gurpilarekin edo bi hatzekin. Bisita murgiltzailean ukitu lurra puntu horretaraino ibiltzeko, edo erabili aginte biribila edo WASD teklak. Maiuskularekin azkarrago zoaz.'))+
    p(t('El modelo se abre en modo rápido. El botón de la estrella, «Más realismo», añade detalle, aunque el movimiento puede ir más lento.','Eredua modu azkarrean irekitzen da. Izarraren botoiak, «Errealismo gehiago», xehetasuna gehitzen du, baina mugimendua motelagoa izan daiteke.'))+
    p(t('En Asiento, toca una butaca sobre el propio edificio o elígela en el plano: un vuelo de dron te lleva hasta ella. En Comparar, arrastra el círculo para ver dos épocas con la misma cámara. En 2011, en Cúpula, mueves tú la pieza original.','Eserlekua atalean, ukitu eserleku bat eraikinean bertan edo aukeratu planoan: dron-hegaldi batek haraino eramango zaitu. Alderatu atalean, arrastatu zirkulua bi garai kamera berarekin ikusteko. 2011n, Kupula ikuspegian, zuk mugitzen duzu jatorrizko pieza.'))+
    h(t('Qué está medido','Zer dago neurtuta'))+
    p(t('Las dimensiones de la cancha, los diámetros y la elevación publicados de las cubiertas, las doce torres y el aforo de cada ampliación. La altura y la posición de torres, tambores y cubierta se han medido sobre la malla 3D de Vitoria-Gasteiz de geoEuskadi (2026). Los edificios vecinos son del Catastro de Álava y los árboles salen de la misma malla. Desde 2012, el color de las butacas por sectores sigue el visor de asientos del club.','Kantxaren neurriak, estalkien diametro eta altxatze argitaratuak, hamabi dorreak eta handitze bakoitzeko edukiera. Dorreen, danborren eta estalkiaren garaiera eta kokapena geoEuskadiren Gasteizko 2026ko 3D sarean neurtu dira. Inguruko eraikinak Arabako Katastrokoak dira, eta zuhaitzak sare beretik atera dira. 2012tik aurrera, sektoreen besaulkien koloreak klubaren eserleku-bisorearen araberakoak dira.'))+
    p(t('De las salas se conocen el uso y algunas superficies: 143 metros cuadrados y 62 butacas en la de prensa, 451 en la VIP mayor (venuesplace.com). La entrada, el pasillo, los vestuarios, el túnel y la sala VIP están colocados en el hueco real que dejan las gradas.','Aretoen erabilera eta azalera batzuk ezagutzen dira: prentsakoak 143 metro koadro eta 62 besaulki ditu, eta VIP handienak 451 (venuesplace.com). Sarrera, korridorea, aldagelak, tunela eta VIP aretoa harmailek uzten duten benetako tartean kokatu dira.'))+
    h(t('Qué está recreado','Zer dago birsortuta'))+
    p(t('La distribución y el mobiliario de esas salas, porque no hay planos públicos. También las pendientes exactas de las gradas, los acabados, los anuncios, los coches y la feria. El público y los jugadores son figuras inventadas y no representan a nadie. El recorrido de la grúa es esquemático.','Areto horien banaketa eta altzariak, ez baitago plano publikorik. Baita harmailen malda zehatzak, akaberak, iragarkiak, autoak eta azoka ere. Ikusleak eta jokalariak asmatutako irudiak dira eta ez dute inor irudikatzen. Garabiaren ibilbidea eskematikoa da.'))+
    p(t('El aforo es el de la inauguración de 2012; el de cada partido puede variar. Cada vuelo conserva su propio año y su encaje es aproximado.','Edukiera 2012ko inauguraziokoa da; partida bakoitzekoa alda daiteke. Hegaldi bakoitzak bere urtea du eta gutxi gorabehera lerrokatuta dago.'))+
    h(t('Fuentes','Iturriak'))+links(sources.map((_,i)=>i))+'<div class="acts"><button id="copy">'+t('Copiar enlace a esta vista','Kopiatu ikuspegi honen esteka')+'</button></div><div class="links"><a href="'+document.querySelector('.brand').href+'">'+t('Más edificios en 3D','Eraikin gehiago 3Dn')+'<span>→</span></a></div>');
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('copy').textContent=t('Copiado','Kopiatuta')}catch{$('copy').replaceWith(location.href)}};
};

/* Plano de asientos */
function choose(){
  let chosen=candidata||seat||findSeat('202');const sheet=$('seatDialog'),map=$('seatMap'),grid=$('seatGrid');
  $('seatYear').textContent=current.e.year;$('onModel').hidden=eligiendo;
  function select(s){
    chosen=s;const zone=s.row.s,sections=current.layout.sections,colors=['','#3f7fe0','#0b55c4','#17469a','#0d2f6e'],point=v=>v[0].toFixed(2)+','+v[2].toFixed(2);
    let svg='<rect x="-14" y="-7.5" width="28" height="15" rx=".6" fill="#d8a871"/><path d="M0 -7.5V7.5M-14 -2.45H-8.2V2.45H-14M14 -2.45H8.2V2.45H14" style="fill:none;pointer-events:none;stroke-width:.25"/><circle r="1.8" fill="none" stroke="#fff" stroke-width=".25"/>';
    for(const z of sections){
      const first=z.rows.find(r=>!r.hueco),last=z.rows.at(-1),c=between(first.a,last.d,.5);
      svg+='<path tabindex="0" role="button" aria-label="'+z.code+'" data-code="'+z.code+'" '+(z===zone?'class="on" ':'')+'fill="'+colors[z.tier]+'" d="M'+[first.a,first.b,last.d,last.c].map(point).join('L')+'Z"/>';
      if(z.tier<4||z===zone)svg+='<text x="'+c[0].toFixed(1)+'" y="'+c[2].toFixed(1)+'" style="font-size:'+Math.min(2.6,Math.hypot(last.c[0]-first.a[0],last.c[2]-first.a[2])*.3,Math.hypot(first.b[0]-first.a[0],first.b[2]-first.a[2])*.42).toFixed(2)+'px'+(z===zone?';fill:#14283f':'')+'">'+z.code+'</text>';
    }
    map.innerHTML=svg;
    // Butacas del sector vistas de frente, con la fila más cercana a la pista abajo.
    const rows=zone.rows.filter(r=>!r.hueco),mid=zone.rows.at(-1).places,a=mid[mid.length>>1].angle,x=p=>p[0]*cos(a)-p[2]*sin(a);let min=1e9,max=-1e9,dots='';
    rows.forEach((r,j)=>{const y=(rows.length-1-j)*.8;let left=1e9;r.places.forEach(q=>{const u=x(q.p);min=Math.min(min,u);max=Math.max(max,u);left=Math.min(left,u);dots+='<circle cx="'+u.toFixed(2)+'" cy="'+y.toFixed(2)+'" r=".2" data-row="'+(r.n+1)+'" data-n="'+q.number+'"'+(q===s?' class="on"':'')+'/>'});dots+='<text x="'+(left-.75).toFixed(2)+'" y="'+(y+.17).toFixed(2)+'">'+(r.n+1)+'</text>'});
    grid.setAttribute('viewBox',[min-1.4,-.7,max-min+2.2,rows.length*.8+1.4].map(v=>v.toFixed(2)).join(' '));
    grid.innerHTML=dots+'<text x="'+((min+max)/2).toFixed(2)+'" y="'+(rows.length*.8+.35).toFixed(2)+'">'+t('PISTA','KANTXA')+'</text>';
    $('section').innerHTML=options(sections.map(x=>[x.code,x.code]).sort(),zone.code);
    $('row').innerHTML=options(rows.map(r=>[r.n+1,r.n+1]),s.row.n+1);
    $('number').innerHTML=options(s.row.places.map(q=>[q.number,q.number]),s.number);
    $('seatFacts').innerHTML='<b>'+seatLabel(s)+'</b>'+distancia(s);
  }
  select(chosen);
  map.onclick=e=>{if(e.target.dataset.code)select(findSeat(e.target.dataset.code))};map.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.code){e.preventDefault();const c=e.target.dataset.code;select(findSeat(c));map.querySelector('.on').focus()}};
  grid.onclick=e=>{if(e.target.dataset.n)select(findSeat(chosen.row.s.code,e.target.dataset.row,e.target.dataset.n))};
  $('section').onchange=()=>select(findSeat($('section').value));
  $('row').onchange=$('number').onchange=()=>select(findSeat($('section').value,$('row').value,$('number').value));
  $('sit').onclick=()=>{sheet.close();visitar();sit(chosen)};$('fly').onclick=()=>{sheet.close();volar(chosen)};$('onModel').onclick=()=>{sheet.close();elegir()};
  stopTour();if(!sheet.open)sheet.showModal();
}
const distancia=s=>t('A ','Kantxaren erdigunetik ')+Math.round(Math.hypot(s.p[0],s.p[2]))+t(' metros del centro de la pista y ',' metrora eta ')+s.p[1].toFixed(1).replace('.',',')+t(' de altura.',' metroko garaieran.');
