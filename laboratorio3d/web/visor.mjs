import {motor} from './motor.mjs'
const $=s=>document.getElementById(s)
const query=new URLSearchParams(location.search)
let eu=query.get('lang')==='eu'||query.get('lang')===null&&navigator.language.startsWith('eu')
let year=2026,id='2_2',ev=false,active=null,mouse=null,app,catalog,busy=false
const tr=(a,b)=>eu?b:a
const tag=(s='')=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const url=(label,link)=>'<a target="_blank" rel="noopener noreferrer" href="'+link+'">'+tag(label)+'</a>'
const g='https://geo.araba.eus/atom/BU/Buildings.atom'
const q='https://www.geo.euskadi.eus/lidar/DatosDescarga/LIDAR/LIDAR_2017_ETRS89/112/'
const town='https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=app_j34_0'
const original='https://gasteiztoria.vercel.app/'
const flight=()=>({1932:1932,1957:1957,1970:1968,2026:2025})[year]
const tile=()=>catalog.teselas[year][id]
let library
const refs=()=>'<details class="small"><summary>'+tr('Fuentes históricas del atlas','Atlasaren iturri historikoak')+' ('+library.length+')</summary><p>'+tr('Contexto general de la ciudad. Cada ficha identifica por separado los datos utilizados.','Hiriaren testuingurua. Erabilitako datuak fitxa bakoitzean azaltzen dira.')+'</p>'+library.map(([link,es,e])=>url(tr(es,e),link)).join('<br>')+'</details>'
const atl=()=>url(tr('Documentos del atlas','Atlasaren dokumentuak'),original+(eu?'eu/dokumentuak':'es/documentos'))
const notes=()=>tr('Solo se muestran huellas actuales con año catastral anterior o igual a la fecha. Los huecos pueden corresponder a edificios sustituidos.','Hautatutako urtera arteko katastro-data duten gaurko oinplanoak soilik ageri dira. Hutsuneetan beste eraikin batzuk egon zitezkeen.')
function zone(k){
  const [i,j]=k.split('_').map(Number)
  return [null,tr('Casco norte','Alde Zaharra · Iparra'),tr('Casco Medieval','Alde Zaharra'),tr('Centro','Erdialdea'),tr('Ensanche','Zabalgunea'),tr('Ensanche sur','Hego Zabalgunea')][j]+(i===2?'':i===1?tr(' · O',' · M'):' · E')
}
async function read(path){
  const pack=window.GASTEIZ_OFFLINE
  const json=path.endsWith('.json')
  if(pack){
    const bytes=Uint8Array.from(atob(pack[path]),c=>c.charCodeAt(0))
    return json?JSON.parse(new TextDecoder().decode(bytes)):bytes.buffer
  }
  const r=await fetch('./tiles/'+path)
  if(!r.ok)throw Error(path+' '+r.status)
  return json?r.json():r.arrayBuffer()
}
function ui(){
  document.documentElement.lang=eu?'eu':'es'
  document.querySelectorAll('[data-es]').forEach(n=>n.textContent=eu?n.dataset.eu:n.dataset.es)
  $('lang').textContent=tr('EU','ES')
  for(const [k,a,b]of [['ev','Modo evidencia','Ebidentzia modua'],['plus','Acercar','Hurbildu'],['minus','Alejar','Urrundu'],['norte','Orientar al norte','Iparrera begira'],['home','Restablecer vista','Hasierako ikuspegia'],['info','Fuentes y controles','Iturriak eta kontrolak'],['plano','Explorar zonas','Eremuak arakatu'],['lang','Euskaraz','Castellano']]){
    $(k).title=tr(a,b);$(k).setAttribute('aria-label',tr(a,b))
  }
  document.querySelectorAll('.cerrar').forEach(n=>n.setAttribute('aria-label',tr('Cerrar','Itxi')))
  $('zona').firstChild.textContent=zone(id)
  $('leyenda').hidden=!ev
  $('ev').setAttribute('aria-pressed',ev)
  $('fecha').textContent=year===2026?tr('Modelo actual · Catastro 2026','Gaurko eredua · 2026ko katastroa'):tr('Hipótesis por antigüedad · Vuelo de ','Hipotesia · Aireko argazkia ')+flight()
  document.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.y)===year))
  if(catalog){
    $('detalle').textContent=tile().emitidos+tr(' edificios · ',' eraikin · ')+tr('sector ','sektorea ')+id.replace('_','.')+'  /  350 m'
    if(!tile().emitidos)$('detalle').textContent=tr('Sin edificios datados en este sector','Ez dago garaiko eraikin dataturik')
  }
  if(active)show(active,mouse)
}
function show(p,point){
  active=p;mouse=point;$('ficha').hidden=!p
  if(!p)return
  const heightSource={lidar:'LiDAR 2017',plantas:tr('Por plantas','Solairuen arabera'),rasante:tr('Rasante supuesta','Ustezko sestra'),envolvente:'LiDAR · '+tr('envolvente','inguratzailea')}
  const marks={documentado:tr('Altura documentada','Altuera dokumentatua'),interpretado:tr('Altura interpretada','Altuera interpretatua'),conjetural:tr('Hipótesis','Hipotesia')}
  const roof=[tr('Plana','Laua'),tr('Inclinada','Maldaduna'),tr('Compleja simplificada','Konplexua, sinplifikatua')][p.clase]
  const number=v=>v.toFixed(1).replace('.',',')+' m'
  const fields=[
    [tr('Año catastral','Katastro urtea'),p.anio||'—'],
    [tr('Altura total','Altuera osoa'),number(p.altura)],
    [tr('Procedencia','Jatorria'),heightSource[p.altura_fuente]],
    [tr('Plantas','Solairuak'),p.plantas||'—'],
    [tr('Cota del suelo','Lurraren kota'),number(p.cota)],
    [tr('Cubierta','Estalkia'),p.altura?roof:'—'],
    [tr('Alzado','Altxaera'),p.peri?'PERI · '+p.peri[0]:tr('Tipología','Tipologia')]
  ].map(([k,v])=>'<dt>'+tag(k)+'</dt><dd>'+tag(v)+'</dd>').join('')
  $('datos').innerHTML='<div class="kicker">'+marks[p.evidencia]+'</div><h2>'+tag(p.peri?.[1]||(p.ensanche?tr('Ensanche','Zabalgunea'):tr('Casco Medieval','Alde Zaharra')))+'</h2><small>GeoAraba · '+tag(p.ref)+'</small><dl>'+fields+'</dl><p class="small">'+
    (p.altura?tr('La forma del tejado y los huecos de fachada son interpretaciones.','Teilatuaren forma eta fatxadako baoak interpretazioak dira.'):tr('Superficie sin cubierta acreditada.','Estalkirik egiaztatu gabe.'))+
    (p.proyeccion?' '+notes():'')+'</p><button class="orto" id="foto">'+tr('Comparar con el vuelo de ','Aireko argazkia ikusi · ')+flight()+' ↗</button><p class="small">'+url('GeoAraba',g)+' · '+url('geoEuskadi',q)+' · '+atl()+'</p>'+refs()
  $('ficha').scrollTop=0
  $('foto').onclick=()=>{
    const x=Math.round(526750+point.x),y=Math.round(4743800-point.z)
    const layer={1932:174,1957:1,1968:104,2025:191}[flight()]
    const src='https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export?bbox='+[x-72,y-45,x+72,y+45].join(',')+'&bboxSR=25830&imageSR=25830&size=576,360&format=jpg&f=image&layers=show:'+layer
    const a=document.createElement('a'),img=new Image()
    a.className='orto';a.href=src;a.target='_blank';a.rel='noopener noreferrer'
    img.alt='geoEuskadi · '+flight();img.width=576;img.height=360;img.style.height='auto';img.src=src;img.onerror=()=>a.textContent=tr('Abrir el vuelo en geoEuskadi ↗','Ireki geoEuskadin ↗')
    a.append(img);$('foto').replaceWith(a)
    const label=document.createElement('small');label.textContent='Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi · '+flight()+' · 144 × 90 m'
    a.after(label);a.scrollIntoView({block:'nearest'})
  }
}
function close(){show(null);app?.close()}
async function go(y,k){
  if(busy)return
  busy=true
  $('estado').hidden=false;$('estado').textContent=tr('Preparando la vista…','Ikuspegia prestatzen…')
  const move=k!==id||!app.stats().distance||!document.body.dataset.ready
  try{
    await app.change(y,k,catalog.teselas[y][k],move)
    year=y;id=k;active=null;$('ficha').hidden=true
    ui();$('estado').hidden=true;document.body.dataset.ready=y+'-'+k
  }catch(e){fail(e)}finally{busy=false}
}
function fail(e){
  console.error(e);$('estado').hidden=false
  $('estado').innerHTML=tr('No se pudo cargar la escena. Comprueba WebGL 2 y vuelve a intentarlo.','Ezin izan da eszena kargatu. Egiaztatu WebGL 2 eta saiatu berriz.')+' <button id="retry">↻</button>'
  $('retry').onclick=()=>location.reload()
}
function zones(){
  const rows=catalog.teselas[year]
  let buttons=''
  for(let j=1;j<=5;j++)for(let i=1;i<=3;i++){
    const key=i+'_'+j,r=rows[key]
    buttons+=r?'<button data-k="'+key+'" aria-pressed="'+(key===id)+'"><strong>'+zone(key)+'</strong><span>'+r.emitidos+tr(' edificios',' eraikin')+'</span></button>':'<div></div>'
  }
  $('menu').innerHTML='<div class="kicker">Vitoria-Gasteiz · '+year+'</div><h2>'+tr('Explorar zonas','Eremuak arakatu')+'</h2><p>'+tr('Cada sector abre una vista de 350 m de lado. El norte está arriba.','Sektore bakoitzak 350 m-ko aldea du. Iparra goian dago.')+'</p><div class="zonas">'+buttons+'</div><p class="small">'+(year===2026?tr('Límites oficiales del Casco Viejo y el Ensanche.','Alde Zaharreko eta Zabalguneko muga ofizialak.'):notes())+'</p>'
  $('menu').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{$('opciones').close();go(year,b.dataset.k)})
  $('opciones').showModal()
}
function about(){
  const stats=app.stats()
  $('menu').innerHTML='<div class="kicker">Gasteiztoria · 3D</div><h2>'+tr('Cómo leer la ciudad','Hiria nola irakurri')+'</h2><p>'+tr('Arrastra para girar, usa la rueda para acercarte y el botón derecho o dos dedos para desplazar la vista. Pulsa un edificio para consultar sus fuentes.','Arrastatu biratzeko, erabili gurpila hurbiltzeko eta eskuineko botoia edo bi hatz mugitzeko. Ukitu eraikin bat iturriak ikusteko.')+'</p><p>'+tr('El ojo muestra las alturas documentadas en color, las estimaciones y cubiertas en tonos apagados y las hipótesis con transparencia.','Begiak dokumentatutako altuerak kolorez, kalkuluak eta teilatuak tonu apaletan eta hipotesiak garden erakusten ditu.')+'</p><p>'+notes()+' '+tr('Para 1970 se consulta el vuelo de 1968.','1970erako 1968ko hegaldia erabiltzen da.')+'</p><p class="small">'+url('DFA · GeoAraba',g)+' · '+url('Ayuntamiento de Vitoria-Gasteiz',town+'187')+' · '+url(tr('Arbolado','Zuhaitzak'),town+'244')+' · CC BY 4.0<br>'+url('Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi',q)+' · LiDAR / MDT 2017<br>PERI 2006 · '+atl()+'</p><p class="small">WebGL 2 · '+stats.calls+tr(' llamadas',' dei')+' · '+stats.triangles+tr(' triángulos',' triangelu')+' · DPR '+stats.dpr+' · '+stats.shadow+'²</p>'+refs()
  $('opciones').showModal()
}
async function start(){
  ui()
  ;[catalog,library,app]=await Promise.all([read('index.json'),read('referencias.json'),motor($('vista'),read,show)])
  const requested=Number(query.get('year')),k=query.get('tile')
  await go(catalog.teselas[requested]?requested:year,catalog.teselas[year][k]?k:id)
  $('plano').onclick=$('zona').onclick=zones
  $('ev').onclick=()=>{ev=!ev;app.evidence(ev);ui()}
  $('lang').onclick=()=>{eu=!eu;ui()}
  $('info').onclick=about
  $('quit').onclick=close
  $('plus').onclick=()=>app.zoom(.77);$('minus').onclick=()=>app.zoom(1.3)
  $('norte').onclick=app.north;$('home').onclick=()=>{close();app.reset()}
  document.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{if(+b.dataset.y!==year)go(+b.dataset.y,id)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('opciones').open)close()})
  $('vista').addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL'))})
}
start().catch(fail)
