// Only the public, versioned street build owns the audio resolver and the stops.
export function portal({tr,tag,app,records,get,go,close,hideSun,zones,temporal}){
  const $=id=>document.getElementById(id)
  const base=document.body.dataset.walk
  const modal=$('opciones'),menu=$('menu'),player=$('guia'),seek=$('pista')
  const lang=()=>tr('es','eu')
  const path=k=>tr('/es/fichas/','/eu/fitxak/')+encodeURIComponent(k)
  const destinations={almendra:'La almendra',defensa:'La ciudad que se defendía'}
  const labels=[['anterior','Anterior','Aurrekoa'],['siguiente','Siguiente','Hurrengoa'],
    ['salir','Terminar visita','Amaitu bisita'],['pista','Posición del audio','Audioaren posizioa']]
  const audio=new Audio()
  audio.preload='none'
  let book,loading,route,steps=[],index=0,revision=0,err=false,pending=false
  const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
  const href=extra=>{
    const {id,year}=get()
    return '/3d?'+new URLSearchParams({lang:lang(),from:'ciudad',view:id,year,...extra})
  }
  function sync(){
    const {id,year}=get()
    $('inicio').href='/?lang='+lang()
    $('inicio').setAttribute('aria-label',tr('Volver a Gasteiztoria','Itzuli Gasteiztoriara'))
    $('atlas').href=href({})
    $('pie').href=href({modo:'pie',era:({1932:'1932',1957:'1956',1970:'1977',2026:'2025'})[year]})
    for(const [k,a,b] of labels)$(k).setAttribute('aria-label',tr(a,b))
    const here=new URL(location.href)
    here.searchParams.set('lang',lang())
    here.searchParams.set('view',id)
    here.searchParams.set('year',year)
    here.searchParams.delete('place')
    if(here.href!==location.href)history.replaceState(null,'',here)
    if(route)display()
  }
  async function load(url){
    const res=await fetch(url)
    if(!res.ok)throw Error(String(res.status))
    return res.json()
  }
  function directory(){
    return loading??=load('./lugares.json').then(v=>book=v).catch(e=>{loading=null;throw e})
  }
  function dialog(html){
    menu.innerHTML=html
    if(!modal.open)modal.showModal()
    modal.scrollTop=0
  }
  const link=(k,name)=>'<a href="'+path(k)+'">'+tag(name)+' ↗</a>'
  function extra(record){
    if(!record?.doc)return
    const box=document.createElement('p')
    $('datos').querySelector('h2').after(box)
    directory().then(({models})=>{
      const k=models[record.id]
      if(k)box.innerHTML=link(k,tr('Leer la ficha histórica','Irakurri historia fitxa'))
    }).catch(()=>{})
  }
  function focus(k){
    const loc=book.places[k]
    const hit=records.find(r=>book.models[r.id]===k&&r.desde<=get().year)
    const [x,z]=loc.pos
    go(hit?.id||(!loc.local?'todo':z<-70?'casco':'ensanche'))
    if(!hit&&loc.local)app.jump({centro:[x,app.height(x,z)+7,z],dist:195,giro:-.38,tilt:.72})
  }
  function record(k){
    modal.close()
    focus(k)
    const p=book.places[k],[title,desc,date]=p[lang()]
    $('datos').innerHTML='<div class="kicker">'+tag(date)+'</div><h2>'+tag(title)+'</h2><p>'+tag(desc)+'</p>'+
      (p.local?'':'<p class="small">'+tr('Fuera de los dos barrios modelados.','Bi auzo modelatuetatik kanpo.')+'</p>')+
      '<p>'+link(k,tr('Ficha y fuentes','Fitxa eta iturriak'))+'</p><a href="'+href({place:k,era:'2025'})+'">'+tr('Ver en el atlas histórico','Ikusi atlas historikoan')+' →</a>'
    $('ficha').hidden=false
    $('ficha').scrollTop=0
    $('quit').focus({preventScroll:true})
  }
  function unavailable(){
    dialog('<p>'+tr('No se pudo abrir la visita.','Ezin izan da bisita ireki.')+'</p><a href="'+href({})+'">'+tr('Abrir el atlas','Ireki atlasa')+' →</a>')
  }
  async function directoryMenu(){
    dialog('<p>Gasteiztoria…</p>')
    try{
      const {places}=await directory()
      if(!modal.open)return
      let html='<div class="kicker">Gasteiztoria</div><h2>'+tr('Lugares con historia','Historia duten lekuak')+'</h2><button class="prueba" id="volver">'+tr('Monumentos','Monumentuak')+'</button>'
      for(const local of [true,false]){
        html+='<p class="small">'+(local?tr('En el modelo 3D','3D ereduan'):tr('En el resto de la ciudad','Hiriko gainerako lekuak'))+'</p><div class="hitos">'
        for(const [k,p] of Object.entries(places).filter(([,v])=>v.local===local)){
          html+='<button data-place="'+tag(k)+'"><strong>'+tag(p[lang()][0])+'</strong><span>›</span></button>'
        }
        html+='</div>'
      }
      dialog(html)
      $('volver').onclick=zones
      menu.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>record(b.dataset.place))
    }catch{if(modal.open)unavailable()}
  }
  function joinMenu(){
    const b=document.createElement('button')
    b.className='prueba';b.id='lugares'
    b.textContent=tr('33 fichas históricas','33 historia fitxa')+' →'
    b.onclick=directoryMenu
    menu.querySelector('.hitos').before(b)
  }
  function tours(){
    hideSun();close()
    dialog('<div class="kicker">Gasteiztoria · Audio ES</div><h2>Freetours</h2><p>'+
      tr('Escucha la historia sobre la ciudad actual. En cada parada puedes pasar a la época narrada o continuar a pie.','Entzun historia gaurko hiriaren gainean. Geldialdi bakoitzean, joan kontakizunaren garaira edo jarraitu oinez.')+
      '</p><div class="hitos">'+Object.entries(destinations).map(([k,title],i)=>
        '<button class="ruta" data-tour="'+k+'"><span>0'+(i+1)+'</span><strong><b lang="es">'+title+'</b><small>'+(i?7:10)+tr(' paradas',' geldialdi')+' · '+tr('Audio en castellano','Audioa gaztelaniaz')+'</small></strong><span>▶︎</span></button>').join('')+
      '</div><p class="small"><a href="'+tr('/es/documentos','/eu/dokumentuak')+'">'+tr('Archivo documental','Dokumentu artxiboa')+' ↗</a></p>')
    menu.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>start(b.dataset.tour))
  }
  function chapters(){
    dialog('<div class="kicker">Freetour · ES</div><h2 lang="es">'+destinations[route]+'</h2><div class="hitos">'+steps.map((s,i)=>
      '<button data-stop="'+i+'" aria-current="'+(i===index)+'"><span>'+String(i).padStart(2,'0')+'</span><strong lang="es">'+tag(s.nombre)+'</strong><span>'+tag(s.era||'')+'</span></button>').join('')+'</div>')
    menu.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{modal.close();play(+b.dataset.stop)})
  }
  function progress(){
    const total=Number.isFinite(audio.duration)?audio.duration:steps[index]?.duracion_s||0
    seek.max=total||1;seek.value=audio.currentTime
    $('posicion').textContent=stamp(audio.currentTime)+' / '+stamp(total)
  }
  const glyph=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
  function display(){
    if(!route)return
    const s=steps[index],key=book.routes[route][index-1],place=book.places[key]
    const missing=place&&!place.local
    const label=$('capitulo')
    label.querySelector('small').textContent=(index?index+' / '+(steps.length-1)+' · '+s.era:tr('Introducción','Sarrera'))+' · '+(missing?tr('Fuera del modelo','Eredutik kanpo'):tr('Vista actual','Gaurko ikuspegia'))
    label.querySelector('strong').textContent=index?s.nombre:destinations[route]
    label.title=tr('Elegir parada','Aukeratu geldialdia')
    $('anterior').disabled=!index
    $('siguiente').disabled=index===steps.length-1
    $('play').disabled=pending
    $('play').innerHTML=pending?'…':err?glyph('M20 5v6h-6M20 11a8 8 0 1 0-1 6'):audio.paused?glyph('M6 3l14 9-14 9z'):glyph('M7 4h3v16H7zM14 4h3v16h-3z')
    $('play').setAttribute('aria-label',pending?tr('Cargando','Kargatzen'):err?tr('Reintentar','Saiatu berriz'):audio.paused?tr('Escuchar','Entzun'):tr('Pausa','Pausatu'))
    $('plegar').setAttribute('aria-label',$('extras').hidden?tr('Ampliar','Zabaldu'):tr('Minimizar','Minimizatu'))
    const q={tour:route,parada:index}
    $('epoca').href=href(q)
    $('epoca').textContent=tr('Ver época','Ikusi garaia')+' →'
    $('caminar').href=href({...q,modo:'pie'})
    $('caminar').textContent=tr('A pie','Oinez')+' →'
    $('fuente').textContent=key?tr('Ficha','Fitxa'):tr('Archivo','Artxiboa')
    $('fuente').href=key?path(key):tr('/es/documentos','/eu/dokumentuak')
    progress()
  }
  function fold(value){
    $('extras').hidden=value
    $('plegar').innerHTML=glyph(value?'M5 15l7-7 7 7':'M5 9l7 7 7-7')
    $('plegar').setAttribute('aria-expanded',!value)
    $('plegar').setAttribute('aria-label',value?tr('Ampliar','Zabaldu'):tr('Minimizar','Minimizatu'))
  }
  function clear(){
    revision++
    audio.pause()
    audio.removeAttribute('src');audio.load()
    $('aviso').hidden=true
  }
  function end(){
    route=null;clear()
    player.hidden=true;$('puente').hidden=false
    document.body.classList.remove('en-visita')
    $('visitas').focus({preventScroll:true})
  }
  function problem(e){
    if(!route||e.name==='AbortError')return
    err=e.name!=='NotAllowedError'
    $('aviso').hidden=false
    $('aviso').textContent=err?tr('Audio no disponible. Reintenta o avanza.','Audioa ez dago erabilgarri. Saiatu berriz edo egin aurrera.'):tr('Pulsa ▶ para escuchar.','Sakatu ▶ entzuteko.')
    display()
  }
  async function resume(){
    const token=revision
    $('aviso').hidden=true
    try{await audio.play()}catch(e){if(token===revision)problem(e)}
  }
  async function play(i,force=false){
    if(!route||!steps[i])return
    clear()
    const token=revision
    index=i;pending=true;err=false
    if(i&&!book.places[book.routes[route][i-1]].local)fold(false)
    seek.disabled=true
    if(!force){
      if(get().year!==2026)temporal(2026)
      if(i)focus(book.routes[route][i-1]);else go('casco')
    }
    display()
    try{
      const {voiceURL}=await import(base+'src/voice.mjs')
      if(token!==revision)return
      const url=await voiceURL(route+'/'+steps[i].audio.split('/').pop(),force)
      if(token!==revision)return
      pending=false
      audio.src=url
      if(document.hidden)display();else await resume()
    }catch(e){if(token===revision){pending=false;problem(e)}}
  }
  async function start(k){
    const token=++revision
    menu.querySelectorAll('[data-tour]').forEach(b=>b.disabled=true)
    try{
      const [data]=await Promise.all([load(base+'data/'+k+'.json'),directory()])
      if(!modal.open||token!==revision)return
      steps=[data.presentacion,...data.paradas]
      if(steps.length!==book.routes[k].length+1)throw Error('Ruta')
      index=0;route=k;modal.close();fold(false)
      player.hidden=false;$('puente').hidden=true
      document.body.classList.add('en-visita')
      play(0);$('capitulo').focus({preventScroll:true})
    }catch{if(modal.open)unavailable()}
  }
  for(const name of ['caminar','epoca']){
    $(name).onclick=e=>{
      if(!route||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      const next=new URL($(name).href)
      if(audio.currentTime>0)next.searchParams.set('segundo',audio.currentTime.toFixed(1))
      e.preventDefault()
      audio.pause()
      location.assign(next)
    }
  }
  $('visitas').disabled=false
  $('visitas').onclick=tours
  $('capitulo').onclick=chapters
  $('plegar').onclick=()=>fold(!$('extras').hidden)
  $('salir').onclick=end
  $('siguiente').onclick=()=>play(index+1)
  $('anterior').onclick=()=>play(index-1)
  $('play').onclick=()=>err?play(index,true):audio.paused?resume():audio.pause()
  seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=+seek.value}
  audio.onplay=audio.onpause=display
  audio.onloadedmetadata=()=>{seek.disabled=false;display()}
  audio.ontimeupdate=progress
  audio.onended=()=>{if(index<steps.length-1)play(index+1);else display()}
  audio.onerror=()=>{if(audio.hasAttribute('src')&&audio.error)problem(Error())}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()})
  addEventListener('pagehide',()=>{if(route)end()})
  const first=new URLSearchParams(location.search).get('place')
  if(first)directory().then(({places})=>{if(Object.hasOwn(places,first))record(first)}).catch(()=>{})
  return {sync,extra,joinMenu,end}
}
