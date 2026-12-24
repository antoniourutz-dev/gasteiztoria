import {portal} from './portal.mjs'
import {clock,marks,solar} from './sol.mjs'
import {motor} from './motor.mjs'
let bridge,failed=false
const live=!!document.body.dataset.walk
const $=s=>document.getElementById(s)
const query=new URLSearchParams(location.search)
let eu=query.get('lang')==='eu'||query.get('lang')===null&&navigator.language.startsWith('eu')
let year=2026,id='casco',ev=false,active=null,mouse=null,app,catalog,records=[],cycle,loaded=0,tram=false,loadedAt=0
const tr=(a,b)=>eu?b:a
const tag=(s='')=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const url=(label,link)=>'<a target="_blank" rel="noopener noreferrer" href="'+link+'">'+tag(label)+'</a>'
const g='https://geo.araba.eus/atom/BU/Buildings.atom'
const q='https://www.geo.euskadi.eus/lidar/DatosDescarga/LIDAR/LIDAR_2017_ETRS89/112/'
const town='https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=app_j34_0'
const original=live?'/':'https://gasteiztoria.vercel.app/'
const flight=()=>({1932:1932,1957:1957,1970:1968,2026:2025})[year]
const views=[
 {id:'casco',es:'Casco Medieval',eu:'Alde Zaharra',centro:[-12,31,-283],dist:690,giro:-.18,tilt:.66},
 {id:'ensanche',es:'Ensanche',eu:'Zabalgunea',centro:[0,18,202],dist:734,giro:.2,tilt:.74},
 {id:'todo',es:'Vitoria-Gasteiz',eu:'Vitoria-Gasteiz',centro:[0,22,115],dist:2070,giro:-.23,tilt:.88}
]
const view=()=>[...views,...records].find(v=>v.id===id)||views[0]
let library
const refs=()=>'<details class="small"><summary>'+tr('Fuentes históricas del atlas','Atlasaren iturri historikoak')+' ('+library.length+')</summary><p>'+tr('Contexto general de la ciudad. Cada ficha identifica por separado los datos utilizados.','Hiriaren testuingurua. Erabilitako datuak fitxa bakoitzean azaltzen dira.')+'</p>'+library.map(([link,es,e])=>url(tr(es,e),link)).join('<br>')+'</details>'
const atl=()=>url(tr('Documentos del atlas','Atlasaren dokumentuak'),original+(eu?'eu/dokumentuak':'es/documentos'))
const notes=()=>tr('Las vistas antiguas filtran las huellas actuales por año catastral. Los monumentos siguen su propia cronología. Los huecos pueden corresponder a edificios sustituidos.','Iraganeko ikuspegietan egungo oinplanoak katastro urtearen arabera iragazten dira. Monumentuek beren kronologia dute. Hutsuneetan beste eraikin batzuk egon zitezkeen.')
async function read(path){
  const pack=window.GASTEIZ_OFFLINE
  const json=path.endsWith('.json')
  if(pack){
    const bytes=Uint8Array.from(atob(pack[path]),c=>c.charCodeAt(0))
    return json?JSON.parse(new TextDecoder().decode(bytes)):bytes.buffer
  }
  const r=await fetch('./tiles/'+(live?path.replace(/\.z$/,'.bin'):path))
  if(!r.ok)throw Error(path+' '+r.status)
  return json?r.json():r.arrayBuffer()
}
function ui(){
  document.documentElement.lang=eu?'eu':'es'
  document.querySelectorAll('[data-es]').forEach(n=>n.textContent=eu?n.dataset.eu:n.dataset.es)
  $('lang').textContent=tr('EU','ES')
  for(const [k,a,b]of [['sol','Iluminación solar','Eguzki argia'],['ev','Modo evidencia','Ebidentzia modua'],['plus','Acercar','Hurbildu'],['minus','Alejar','Urrundu'],['norte','Orientar al norte','Iparrera begira'],['home','Restablecer vista','Hasierako ikuspegia'],['info','Fuentes y controles','Iturriak eta kontrolak'],['plano','Explorar zonas','Eremuak arakatu'],['lang','Euskaraz','Castellano']]){
    $(k).title=tr(a,b);$(k).setAttribute('aria-label',tr(a,b))
  }
  document.querySelectorAll('.cerrar').forEach(n=>n.setAttribute('aria-label',tr('Cerrar','Itxi')))
  $('zona').firstChild.textContent=tr(view().es,view().eu)
  document.querySelectorAll('[data-v]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.v===id))
  $('reloj').setAttribute('aria-label',tr('Hora local','Tokiko ordua'))
  $('leyenda').hidden=!ev
  $('ev').setAttribute('aria-pressed',ev)
  $('fecha').textContent=year===2026?tr('Modelo actual · Catastro 2026','Gaurko eredua · 2026ko katastroa'):tr('Hipótesis por antigüedad · Vuelo de ','Hipotesia · Aireko argazkia ')+flight()
  document.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.y)===year))
  if(catalog){
    const count=catalog.barrios[year][id]??catalog.barrios[year].todo
    $('detalle').textContent=loaded<13?tr('Cargando ciudad · ','Hiria kargatzen · ')+loaded+' / 13':
       view().doc?tr('Modelo interpretado · Ver ficha','Eredu interpretatua · Ikusi fitxa'):
       count.toLocaleString(eu?'eu':'es-ES')+tr(' huellas · ',' oinplano · ')+records.filter(h=>h.desde<=year&&(id==='todo'||h.barrio===id)).length+tr(' monumentos',' monumentu')
  }
  if(app)lighting()
  $('detalle').tabIndex=view().doc?0:-1
  $('detalle').setAttribute('role',view().doc?'button':'status')
  $('detalle').classList.toggle('openable',Boolean(view().doc))
  if(active)show(active,mouse)
  bridge?.sync()
}
function show(p,point){
  active=p;mouse=point;$('ficha').hidden=!p
  if(!p)return
  const heightSource={lidar:'LiDAR 2017',plantas:tr('Por plantas','Solairuen arabera'),rasante:tr('Rasante supuesta','Ustezko sestra'),envolvente:'LiDAR · '+tr('envolvente','inguratzailea')}
  const marks={documentado:tr('Altura documentada','Altuera dokumentatua'),interpretado:tr('Altura interpretada','Altuera interpretatua'),conjetural:tr('Hipótesis','Hipotesia')}
  const roof=[tr('Plana','Laua'),tr('Inclinada','Maldaduna'),tr('Compleja simplificada','Konplexua, sinplifikatua')][p.clase]
  const number=v=>v.toFixed(1).replace('.',',')+' m'
  const fields=p.doc?'':[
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
  if(p.doc){
    const foot=$('datos').querySelector('#foto').outerHTML
    $('datos').innerHTML='<div class="kicker">'+(year===2026?tr('Modelo interpretado','Eredu interpretatua'):tr('Hipótesis histórica','Hipotesi historikoa'))+'</div><h2>'+tag(tr(p.es,p.eu))+'</h2><p>'+tag(p.detalle[+eu])+'</p><p class="small">'+tr('Huella y cotas de referencia de GeoAraba y geoEuskadi. Alzado, altura final y cubiertas interpretados.','GeoAraba eta geoEuskadiren oinplanoa eta kotak. Altxaera, azken altuera eta teilatuak interpretatuak.')+(year===2026?'':' '+notes())+'</p>'+foot+'<p class="small">'+url(tr('Documento de referencia','Erreferentzia'),p.doc)+' · '+url('GeoAraba',g)+' · '+url('geoEuskadi',q)+'</p>'+refs()
  }
  bridge?.extra(p)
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
function fail(e){
  failed=true
  document.body.dataset.failed='true'
  delete document.body.dataset.ready
  if(bridge)bridge.end()
  $('visitas')?.setAttribute('disabled','')
  if(live)for(const b of document.querySelectorAll('button:not(#retry)'))b.disabled=true
  if($('opciones').open)$('opciones').close()
  close();clearInterval(cycle);$('cielo').hidden=true
  console.error(e);$('estado').hidden=false
  $('estado').innerHTML=tr('No se pudo cargar la escena. Comprueba WebGL 2 y vuelve a intentarlo.','Ezin izan da eszena kargatu. Egiaztatu WebGL 2 eta saiatu berriz.')+' <button id="retry">↻</button>'
  if(live)$('estado').innerHTML+='<a href="/3d?lang='+tr('es','eu')+'">'+tr('Usar el atlas','Erabili atlasa')+' →</a>'
  $('retry').onclick=()=>location.reload()
  $('retry').setAttribute('aria-label',tr('Recargar','Birkargatu'))
}
function ready(){
 if(!failed&&loaded===13)document.body.dataset.ready=year+'-'+id
}
function go(k,animate=true){
 close();hideSun();id=k
 if(view().desde>year)id='ensanche'
 app.jump(view(),animate)
 ui();ready()
}
function temporal(y){
 year=y;close()
 if(view().desde>year)id='ensanche'
 app.change(year);ui();ready()
}
function zones(){
 hideSun()
 const buttons=records.map((r,i)=>'<button data-k="'+r.id+'" '+(year<r.desde?'disabled':'')+'><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+tag(tr(r.es,r.eu))+'</strong><span>'+(year<r.desde?r.desde:'›')+'</span></button>').join('')
 $('menu').innerHTML='<div class="kicker">Vitoria-Gasteiz · '+year+'</div><h2>'+tr('Monumentos','Monumentuak')+'</h2><p class="small">'+tr('Vuela hasta un lugar. Pulsa el modelo para ver su ficha.','Egin hegan toki batera. Sakatu eredua fitxa ikusteko.')+'</p><div class="hitos">'+buttons+'</div>'
 bridge?.joinMenu()
 $('menu').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{$('opciones').close();go(b.dataset.k)})
 $('opciones').showModal()
}
function lightTime(){
 const input=$('dia')
 if(!input.value||!input.validity.valid)return
 const p=app.light(input.value,+$('reloj').value)
 $('hora').textContent=$('hlocal').textContent=p.time
 $('altura').textContent=tr('Altura ','Altuera ')+Math.round(p.angle)+'° · '+Math.round(p.az)+'° az.'
}
function lighting(){
 const input=$('dia')
 if(!input.value||!input.validity.valid)return
 const t=marks(input.value)
 $('salida').textContent=tr('Salida ','Egunsentia ')+t.sunrise+tr('   ·   Puesta ','   ·   Ilunabarra ')+t.sunset
 $('ciclo').textContent=cycle?tr('Pausar','Pausatu'):tr('Ciclo solar','Eguzki zikloa')
 lightTime()
}
function pause(){
 clearInterval(cycle);cycle=null
 if(app)lighting()
}
function hideSun(){$('cielo').hidden=true;$('sol').setAttribute('aria-expanded',false);pause()}
function sunPanel(){
 $('sol').onclick=()=>{
   if(!$('cielo').hidden)return hideSun()
   close();$('cielo').hidden=false;$('sol').setAttribute('aria-expanded',true)
 }
 $('cerrarSol').onclick=hideSun
 $('reloj').oninput=pause
 $('dia').onchange=()=>{if(!$('dia').value||!$('dia').validity.valid)$('dia').value='2026-09-21';pause()}
 $('ahora').onclick=()=>{
   const date=new Date(),[h,m]=clock(date).split(':').map(Number)
   $('dia').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)
   $('reloj').value=h*60+m;pause()
 }
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{
   $('reloj').value=marks($('dia').value)[b.dataset.s];pause()
 })
 $('ciclo').onclick=()=>{
   if(cycle)return pause()
   cycle=setInterval(()=>{if(!document.hidden){$('reloj').value=(+$('reloj').value+6)%1440;lightTime()}},170)
   lighting()
 }
}
function about(){
 const s=app.stats()
 hideSun()
 $('menu').innerHTML='<div class="kicker">Gasteiztoria · 3D</div><h2>'+tr('Cómo explorar','Nola arakatu')+'</h2><p>'+tr('Arrastra para girar. Con la rueda o un pellizco puedes acercarte. Desplázate con dos dedos o con el botón derecho. Pulsa cualquier edificio para ver sus fuentes.','Arrastatu biratzeko. Gurpilarekin edo bi hatzekin hurbildu. Mugitu bi hatzez edo eskuineko botoiarekin. Sakatu eraikin bat iturriak ikusteko.')+'</p><p>'+tr('El ojo distingue las alturas documentadas en color, las estimaciones en tonos apagados y las hipótesis con transparencia.','Begiak dokumentatutako altuerak kolorez, kalkuluak tonu apaletan eta hipotesiak garden erakusten ditu.')+'</p><p class="small">'+notes()+' '+tr('Para 1970 se consulta el vuelo de 1968. Las vías y el tranvía corresponden a la vista actual.','1970erako 1968ko hegaldia erabiltzen da. Bideak eta tranbia egungo ikuspegian agertzen dira.')+'</p><button id="tram" class="prueba" '+(year!==2026?'disabled':'')+'>'+tr(tram?'Detener tranvía':'Mover tranvía',tram?'Tranbia gelditu':'Tranbia mugitu')+'</button><p class="small">WebGL 2 · '+s.tiles+' / 13 · '+s.calls+tr(' llamadas',' dei')+' · '+s.triangles+tr(' triángulos',' triangelu')+' · DPR '+s.dpr+' · '+s.shadow+'²</p><button class="prueba" id="rend" '+(loaded<13?'disabled':'')+'>'+tr('Medir rendimiento · 10 s','Errendimendua neurtu · 10 s')+'</button><p id="resultado" role="status"></p><p class="small">'+url('DFA · GeoAraba',g)+' · '+url('Ayuntamiento de Vitoria-Gasteiz',town+'187')+' · '+url(tr('Arbolado','Zuhaitzak'),town+'244')+' · CC BY 4.0<br>'+url('Eusko Jaurlaritza / Gobierno Vasco · geoEuskadi',q)+' · LiDAR / MDT 2017<br>PERI 2006 · '+atl()+'<br>'+url('© OpenStreetMap contributors · ODbL 1.0','https://www.openstreetmap.org/copyright')+' · '+url('GeoJSON / JSON','https://github.com/antoniourutz-dev/gasteiztoria/blob/main/laboratorio3d/calles.json')+'<br>Three.js · Meshoptimizer · SunCalc · fflate</p>'+refs()
 $('tram').onclick=()=>{
   tram=!tram;app.run(tram);$('opciones').close()
   if(tram){go('ensanche');app.jump({centro:[125,18,160],dist:294,giro:-.41,tilt:.68})}
 }
 $('rend').onclick=async()=>{
   $('opciones').close()
   $('estado').hidden=false;$('estado').textContent=tr('Midiendo una órbita · 10 s','Orbita neurtzen · 10 s')
   document.body.inert=true
   try{
    const r=await app.test()
    if(!r)return
    const text=r.fps+' fps · P95 '+r.p95+' ms · '+r.peak+tr(' llamadas',' dei')+' · '+r.tri+tr(' triángulos',' triangelu')+' · '+innerWidth+' × '+innerHeight+' · DPR '+r.dpr+' · '+tr('Carga ','Karga ')+loadedAt+' ms'
    $('resultado').textContent=r.interrupted?tr('Prueba interrumpida. Mantén esta ventana visible.','Proba eten da. Mantendu leihoa ikusgai.'):text
    if(!r.interrupted){
      const link=document.createElement('a')
      const report={...r,year,view:id,width:innerWidth,height:innerHeight,loadMs:loadedAt,language:document.documentElement.lang}
      link.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(report,null,2))
      link.download='Gasteiztoria-rendimiento.json'
      link.textContent=tr('Guardar medición','Gorde neurketa')
      $('resultado').append(document.createElement('br'),link)
    }
    $('opciones').showModal();$('resultado').scrollIntoView({block:'center'})
   }finally{document.body.inert=false;$('estado').hidden=true}
 }
 $('opciones').showModal()
}
async function start(){
 ui()
 if(live){
   for(const id of ['inicio','atlas','pie']){
     const u=new URL($(id).href)
     u.searchParams.set('lang',tr('es','eu'))
     $(id).href=u.href
   }
   $('estado').innerHTML=tr('Preparando la ciudad','Hiria prestatzen')+'<progress></progress>'
   if(!window.WebGL2RenderingContext)throw Error('WebGL 2')
 }
 ;[catalog,library,records]=await Promise.all([read('index.json'),read('referencias.json'),read('hitos.json')])
 const k=query.get('view')||(query.get('tile')==='2_4'?'ensanche':'casco')
 if([...views,...records].some(r=>r.id===k))id=k
 if(['1932','1957','1970','2026'].includes(query.get('year')))year=Number(query.get('year'))
 app=await motor($('vista'),read,(p,pt)=>{if(p)hideSun();show(p,pt)},catalog,records,n=>{
   if(!failed){loaded=n;ui();$('estado').hidden=true}
 })
 sunPanel()
 if(live)bridge=portal({tr,tag,app,records,get:()=>({id,year}),go,close,hideSun,zones,temporal})
 go(id,false);app.change(year)
 $('plano').onclick=$('zona').onclick=zones
 $('ev').onclick=()=>{ev=!ev;app.evidence(ev);ui()}
 $('lang').onclick=()=>{if(!active)close();eu=!eu;ui()}
 $('detalle').onclick=()=>{const v=view();if(v.doc){hideSun();show({...v,proyeccion:year!==2026},{x:v.centro[0],z:v.centro[2]})}}
 $('detalle').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('detalle').click()}}
 $('info').onclick=about
 $('quit').onclick=close
 $('plus').onclick=()=>app.zoom(.77);$('minus').onclick=()=>app.zoom(1.3)
 $('norte').onclick=app.north;$('home').onclick=()=>go(id)
 document.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>temporal(Number(b.dataset.y)))
 document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v))
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('opciones').open){close();hideSun()}})
 $('vista').addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL'))})
 await app.fill()
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 loadedAt=Math.round(performance.now());ready()
 if(!failed&&query.get('medir')==='1'&&!$('opciones').open){about();$('rend').scrollIntoView({block:'center'})}
}
start().catch(fail)
