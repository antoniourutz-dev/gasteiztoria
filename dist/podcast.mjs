// On-demand playback for two editorial collections. Tour stops stay in the 3D viewer.
import catalogue, {specials,topics,eras} from './podcast/catalogue.mjs?v=5';

import {keepListening} from './listening.mjs';

const host=window.frameElement?.id==='listening-view' ? parent.gtAudio : null;
const $ = id => document.getElementById(id);
const language=()=>view()?.contentDocument?.documentElement?.lang || document.documentElement.lang;
const tr = (es, eu) => language()==='es' ? es : eu;
const episode = id => catalogue.find(e => e.id === Number(id));
const special = id => specials.find(s => s.id === id);
const byId = id => episode(id) || special(id);
const isSpecial = e => typeof e?.id==='string';
const pending = () => tr('Audio pendiente de publicación','Audioa argitaratu gabe');
const nameOf = e => tr(e.es||e.title,e.eu);
const fromButton = b => b.hasAttribute('data-special')?special(b.dataset.special):episode(b.dataset.episode);
const pad = n => String(n).padStart(2, '0');
const clock = n => Math.floor(n / 60) + ':' + pad(Math.floor(n % 60));
const normalize = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const node = (tag, text, cls) => {
  const el=document.createElement(tag);
  if (text) el.textContent=text;
  if (cls) el.className=cls;
  return el;
};
const button = (text, action, cls) => {
  const b=node('button', text, cls);
  b.type='button';
  b.addEventListener('click',action);
  return b;
};
const library=$('podcast');
const fragment = id => (special(id)?'#relatos/':'#podcast/')+id;
const address = id => (library&&!view()?'':'/?lang='+language())+fragment(id);
const positionKey = e => (isSpecial(e)?'gt.special.':'gt.episode.')+e.id;
const savedKey='gasteiz.relato.1';
const read = key => {
  try {return JSON.parse(localStorage.getItem(key));} catch {return null;}
};
const last=read(savedKey);
const positions = host?.positions || new Map([...catalogue,...specials].map(e => {
  const value=last?.id===e.id ? last.t : read(positionKey(e));
  return [e.id,Number.isFinite(value)&&value>0&&(!e.duration||value<e.duration-1)?value:0];
}));
const previous=episode(last?.id);
let featured=previous?.available&&positions.get(previous.id)?previous:episode(19);
let current, revision=0, busy=false, state='', pendingTime=0, lastSaved=-1, returnFocus;
const audio=host?.audio || new Audio();
if (!host)audio.preload='none';
const player=node('section',null,'sound-player');
const bar=node('div',null,'sound-bar');
const label=node('a',null,'sound-name');
const status=node('span',null,'sound-status');
status.setAttribute('role','status');
const play=button('',()=>toggle(current),'play-round');
const back=button('−15',()=>seek(audio.currentTime-15));
const forward=button('+15',()=>seek(audio.currentTime+15));
const range=node('input');
range.type='range';range.min='0';range.step='1';
// Let the native slider handle touch and keyboard input. While scrubbing,
// show the proposed time without repeatedly seeking the network stream.
let scrubbing=false;
range.oninput=()=>{
  scrubbing=true;
  showPosition(range.valueAsNumber,audio.duration);
};
function finishSeek(){
  if(!scrubbing)return;
  scrubbing=false;
  seek(range.valueAsNumber);
}
range.onchange=range.onblur=finishSeek;
range.onpointercancel=()=>{scrubbing=false;progress();};
const time=node('span',null,'sound-time');
const speed=node('select');
for (const value of [.75,1,1.25,1.5,2]) speed.add(new Option(value+'×',value));
speed.value='1';
speed.onchange=()=>{audio.playbackRate=Number(speed.value);};
const close=button('×',()=>{
  revision++;
  scrubbing=false;
  save();
  current=null;
  busy=false;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  player.hidden=true;
  player.classList.remove('in-scene');
  document.documentElement.classList.remove('listening');
  updateControls();
  if (returnFocus?.isConnected && returnFocus.getClientRects().length) returnFocus.focus({preventScroll:true});
  else (library?.querySelector('.episode-toggle')||$('main')||$('content'))?.focus({preventScroll:true});
});
const track=node('div',null,'sound-track');
track.append(range,time);
bar.append(play,label,back,forward,track,speed,close);
player.append(bar,status);
player.hidden=true;
if(!host)document.body.append(player);
const view=host ? ()=>null : keepListening(player,updateControls);

function save(ended=false) {
  if(!current || busy || !audio.getAttribute('src') || audio.error)return;
  const t=ended || audio.ended ? 0 : audio.currentTime;
  positions.set(current.id,t);
  lastSaved=t;
  try {
    localStorage.setItem(positionKey(current),JSON.stringify(t));
    if(!isSpecial(current))localStorage.setItem(savedKey,JSON.stringify({id:current.id,t}));
  } catch { /* Playback is independent of storage availability. */ }
}
function seek(t) {
  if (!current || busy || !Number.isFinite(audio.duration)) return;
  audio.currentTime=Math.max(0,Math.min(audio.duration,t));
  progress();
  save();
}
function showPosition(t,end){
  time.textContent=clock(t)+(end?' / '+clock(end):'');
  range.style.setProperty('--played',(100*t/Number(range.max))+'%');
  range.setAttribute('aria-valuetext',time.textContent);
}
function progress(){
  if(!current || scrubbing)return;
  const t=busy?pendingTime:audio.currentTime;
  const end=Number.isFinite(audio.duration)?audio.duration:current.duration;
  range.max=Math.ceil(end||t||1);
  range.value=Math.floor(t);
  showPosition(t,end);
  if(!audio.paused && Math.abs(lastSaved-t)>4)save();
}
function setIcon(b,playing,description){
  b.setAttribute('aria-label',description);
  b.title=description;
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+
    (playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M7 4v16l13-8z')+'"/></svg>';
}
function updateControls(){
  if(host){
    current=byId(host.id);
    busy=host.busy;
    if(current?.available&&!isSpecial(current))featured=current;
  }else{
    view()?.contentWindow?.dispatchEvent(new Event('gt-player'));
  }
  const playing=current && !audio.paused;
  const action=e=>playing&&current===e?tr('Pausar','Gelditu'):
    positions.get(e.id)?tr('Continuar','Jarraitu'):tr('Escuchar','Entzun');
  for(const b of document.querySelectorAll('button[data-episode],button[data-special]')){
    const e=fromButton(b);
    if(!e)continue;
    b.disabled=busy&&e===current;
    const desc=action(e)+' · '+nameOf(e);
    const caption=b.querySelector('[data-audio-action]');
    if(caption){
      b.hidden=!e.available;
      caption.textContent=busy&&current===e?tr('Cargando…','Kargatzen…'):action(e);
      b.setAttribute('aria-label',desc+tr(' · Pódcast en castellano',' · Podcasta gaztelaniaz'));
      b.classList.toggle('is-playing',!!playing&&current===e);
    }else if(b.classList.contains('play-round'))setIcon(b,playing&&current===e,desc);
    else{
      const t=positions.get(e.id)||e.duration;
      b.textContent=action(e)+(t?' · '+clock(t):'');
      b.setAttribute('aria-label',desc);
    }
  }
  if(library) {
    $('featured-play').dataset.episode=featured.id;
    $('featured-title').textContent=nameOf(featured);
    $('featured-title').lang=language();
    $('featured-meta').textContent=tr('Pódcast · En castellano','Podcasta · Gaztelaniaz')+' · '+clock(featured.duration);
    setIcon($('featured-play'),playing&&current===featured,action(featured)+' · '+nameOf(featured));
    $('featured-play').disabled=busy&&current===featured;
  }
  const restart=$('restart-episode');
  if(restart)restart.hidden=!positions.get(displayed.id) && current!==displayed;
  for(const b of document.querySelectorAll('[data-restart]')){
    b.hidden=!positions.get(b.dataset.restart)&&current?.id!==b.dataset.restart;
  }
  if(host || !current)return;
  player.setAttribute('aria-label',tr('Reproductor de audio','Audio erreproduzigailua'));
  label.href=address(current.id);
  label.lang=language();
  label.textContent=(isSpecial(current)?tr('Especial','Berezia'):pad(current.id))+' · '+nameOf(current);
  setIcon(play,playing,action(current)+' · '+nameOf(current));
  back.setAttribute('aria-label',tr('Retroceder 15 segundos','15 segundo atzera'));
  forward.setAttribute('aria-label',tr('Avanzar 15 segundos','15 segundo aurrera'));
  range.setAttribute('aria-label',tr('Posición del audio','Audioaren kokapena'));
  close.setAttribute('aria-label',tr('Cerrar reproductor','Itxi erreproduzitzailea'));
  speed.setAttribute('aria-label',tr('Velocidad','Abiadura'));
  play.disabled=busy;
  back.disabled=forward.disabled=range.disabled=busy||!Number.isFinite(audio.duration);
  status.textContent=busy?tr('Preparando el audio…','Audioa prestatzen…'):
    state==='error'?tr('No se pudo cargar el audio. Pulsa reproducir para volver a intentarlo.','Ezin izan da audioa kargatu. Sakatu berriro entzuteko.'):
    state==='blocked'?tr('Pulsa reproducir para empezar.','Sakatu erreproduzitzeko.'):
    state==='ended'?tr('Audio terminado','Audioa amaitu da'):'';
  progress();
}
async function toggle(e,at) {
  if(!e?.available)return;
  if(host)return host.toggle(e.id,at);
  if(!player.contains(document.activeElement))returnFocus=document.activeElement;
  const ticket=++revision;
  const change=current!==e || !audio.getAttribute('src') || audio.error || state==='error' || busy;
  if(!change && at===undefined && !audio.paused){
    audio.pause();
    return;
  }
  if(change){
    scrubbing=false;
    save();
    audio.pause();
    pendingTime=at??positions.get(e.id)??0;
    audio.removeAttribute('src');
    audio.load();
    lastSaved=-1;
    current=e;
    if(!isSpecial(e))featured=e;
    busy=true;
    player.hidden=false;
    document.documentElement.classList.add('listening');
    updateControls();
  }
  state='';
  try{
    if(change){
      const {voiceURL}=isSpecial(e)?await import('./podcast/special-voice.mjs?v=3'):await import('./podcast/voice.mjs?v=5');
      if(ticket!==revision)return;
      const url=await voiceURL(isSpecial(e)?e.id:'episodes/'+pad(e.id)+'.mp3',true);
      if(ticket!==revision)return;
      audio.src=url;
      audio.currentTime=pendingTime;
      audio.playbackRate=Number(speed.value);
    }else if(at!==undefined) seek(at);
    else if(audio.ended) audio.currentTime=0;
    busy=false;
    await audio.play();
  } catch(err){
    if(ticket!==revision || err.name==='AbortError')return;
    busy=false;
    state=err.name==='NotAllowedError'?'blocked':'error';
  }
  if(ticket===revision)updateControls();
}
window.gtAudio=host || {
  audio,positions,initFilters,findEpisodes,
  episodeTitle:(id,lang)=>lang==='eu'?episode(id).eu:episode(id).title,
  scene:on=>player.classList.toggle('in-scene',on),
  get id(){return current?.id},
  get busy(){return busy},
  toggle:(id,at)=>toggle(byId(id),at),
  close:()=>close.click()
};
if(host) {
  window.addEventListener('gt-player',updateControls);
} else {
  audio.onratechange=()=>{
    const rate=String(audio.playbackRate);
    if(!Array.from(speed.options).some(o=>o.value===rate))speed.add(new Option(rate+'×',rate));
    speed.value=rate;
  };
  audio.onloadedmetadata=updateControls;
  audio.onplaying=()=>{state='';updateControls();};
  audio.ontimeupdate=progress;
  audio.onpause=()=>{save();updateControls();};
  audio.onended=()=>{save(true);state='ended';updateControls();};
  audio.onerror=()=>{
    if(current && audio.getAttribute('src') && audio.error){
      state='error';busy=false;updateControls();
    }
  };
  window.addEventListener('pagehide',()=>save());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button[data-episode],button[data-special]');
  if(b) toggle(fromButton(b));
});

function setOptions(select,options,label,lang){
  const value=select.value;
  select.replaceChildren(new Option(label,''));
  for(const [key,pair] of Object.entries(options))select.add(new Option(pair[lang],key));
  if(Object.hasOwn(options,value))select.value=value;
}
function initFilters(topic,era,lang){
  setOptions(topic,topics,lang==='es'?'Todos los temas':'Gai guztiak',lang);
  setOptions(era,eras,lang==='es'?'Todas las épocas':'Garai guztiak',lang);
}
const searchable=new Map(catalogue.map(e=>[e.id,normalize([
  pad(e.id),e.title,e.eu,e.tags,...e.places,...Object.values(topics[e.topic]),
  ...e.eras.flatMap(key=>Object.values(eras[key]))
].join(' ').replaceAll('-',' '))]));
function findEpisodes(query,topic,era){
  const terms=normalize(query).split(/[\s-]+/);
  return catalogue.filter(e=>(!topic||e.topic===topic) && (!era||e.eras.includes(era)) &&
    terms.every(t=>searchable.get(e.id).includes(t)));
}
function category(e,era){
  const lang=language();
  const period=era&&e.eras.includes(era)?era:e.eras[0];
  return topics[e.topic][lang]+' · '+eras[period][lang];
}
function renderList(){
  const q=$('episode-query').value;
  const topic=$('episode-topic').value,era=$('episode-era').value;
  const items=findEpisodes(q,topic,era);
  $('episode-reset').hidden=!(q||topic||era);
  for(const id of ['episode-topic','episode-era']){
    $(id).classList.toggle('filtered',!!$(id).value);
  }
  const list=$('episode-list');
  const ready=items.filter(e=>e.available);
  const minutes=Math.round(ready.reduce((sum,e)=>sum+e.duration,0)/60);
  const summary=[items.length+tr(items.length===1?' episodio':' episodios',' atal')];
  if(ready.length!==items.length)summary.push(ready.length+tr(ready.length===1?' disponible':' disponibles',' entzungai'));
  if(minutes)summary.push((minutes>=60?Math.floor(minutes/60)+' h ':'')+(minutes%60)+' min');
  $('episode-summary').textContent=items.length?summary.join(' · '):
    tr('Sin resultados. Prueba otro tema o quita los filtros.','Ez dago emaitzarik. Aukeratu beste gai bat edo kendu iragazkiak.');
  list.replaceChildren();
  for(const e of items){
    const row=node('li');
    const a=node('a');
    a.href=address(e.id);
    const details=node('span',nameOf(e));
    details.append(node('small',category(e,era),'episode-type'));
    a.append(node('small',pad(e.id),'episode-number'),details,node('small',clock(e.duration)));
    const b=node('button',null,'play-round');
    b.type='button';
    b.dataset.episode=e.id;
    if(e.available)row.append(a,b);
    else{
      a.lastChild.textContent=tr('Sin publicar','Argitaratu gabe');
      row.append(a);
    }
    list.append(row);
  }
  updateControls();
}
function playControls(e){
  const b=node('button',null,'episode-toggle');
  b.type='button'; b.dataset[isSpecial(e)?'special':'episode']=e.id;
  const controls=node('div',null,'sound-actions');
  const restart=button(tr('Desde el inicio','Hasieratik'),()=>toggle(e,0));
  if(isSpecial(e))restart.dataset.restart=e.id;
  else restart.id='restart-episode';
  if(e.available)controls.append(b,restart);
  else controls.append(node('span',pending(),'sound-pending'));
  const share=button(tr('Copiar enlace','Kopiatu esteka'),async()=>{
    const url=new URL('/?lang='+language()+fragment(e.id),location.origin).href;
    try{
      await navigator.clipboard.writeText(url);
      share.textContent=tr('Enlace copiado','Esteka kopiatuta');
    }catch{
      const input=node('input');input.readOnly=true;input.value=url;
      input.setAttribute('aria-label',tr('Enlace','Esteka'));
      share.replaceWith(input);input.select();
    }
  });
  controls.append(share);
  return controls;
}
function renderSpecials(){
  const match=location.hash.match(/^#relatos(?:\/([^/]+))?$/);
  if(!match)return;
  const chosen=special(match[1]);
  if(match[1]&&!chosen)history.replaceState(history.state,'','#relatos');
  const list=$('special-list');
  list.replaceChildren();
  const order=chosen?[chosen,...specials.filter(s=>s!==chosen)]:specials;
  for(const s of order){
    const card=node('article',null,'special-card');
    const info=node('div',null,'episode-info');
    const heading=node('h3');
    const a=node('a',nameOf(s));
    a.href=address(s.id);
    heading.append(a);
    info.append(node('small',category(s)+' · '+clock(s.duration)),heading,node('p',tr(s.introEs,s.introEu)),playControls(s));
    const place=node('a',tr('Leer la ficha del lugar →','Irakurri lekuaren fitxa →'),'place-from-episode');
    place.href=tr('/es/fichas/','/eu/fitxak/')+s.place;
    card.append(info,place);
    if(s.id==='sacamantecas'){
      const related=node('a',tr('Escuchar el pódcast 21 · Otra grabación →','Entzun 21. podcasta · Beste grabazio bat →'),'place-from-episode');
      related.href=address(21);
      card.append(related);
    }else if(s.id==='santa-isabel'){
      const related=node('a',tr('Leer la leyenda del ángel de Santa Isabel →','Irakurri Santa Isabelgo aingeruaren kondaira →'),'place-from-episode');
      related.href=tr('/es/historias/','/eu/istorioak/')+'angel-santa-isabel';
      card.append(related);
    }
    list.append(card);
  }
  updateControls();
}
let displayed,locale;
function renderLibrary(){
  if(location.hash.startsWith('#relatos'))return renderSpecials();
  const match=location.hash.match(/^#podcast(?:\/(\d+))?$/);
  if(!match)return;
  const e=episode(match[1]) || episode(current?.id) || featured;
  if(match[1]&&!episode(match[1])) history.replaceState(history.state,'','#podcast');
  const lang=document.documentElement.lang;
  if(displayed===e&&locale===lang)return;
  const hero=$('episode-feature');
  displayed=e;
  locale=lang;
  const info=node('div',null,'episode-info');
  const heading=node('h3',nameOf(e));
  const controls=playControls(e);
  info.append(node('small',tr('Episodio ','Atala · ')+pad(e.id)+' / '+catalogue.length+' · '+clock(e.duration)),heading,controls);
  hero.replaceChildren(info);
  if(e.id===32){
    const model=node('a',tr('Recorrer el Buesa Arena en 3D →','Buesa Arena 3Dn bisitatu →'),'place-from-episode');
    model.href=tr('/es/modelos-3d/','/eu/3d-ereduak/')+'buesa-arena#2026/visita/tribuna';
    hero.append(model);
  }
  if(e.places.includes('estadio-mendizorrotza')){
    const model=node('a',tr('Viajar por las diez épocas de Mendizorrotza en 3D →','Ikusi Mendizorrotzako hamar garaiak 3Dn →'),'place-from-episode');
    model.href=tr('/es/modelos-3d/','/eu/3d-ereduak/')+'mendizorrotza#2026/tiempo/tribuna';
    hero.append(model);
  }
  if(e.places.length){
    const link=node('a',tr('Leer la ficha del lugar →','Irakurri lekuaren fitxa →'),'place-from-episode');
    link.href=tr('/es/fichas/','/eu/fitxak/')+e.places[0];
    hero.append(link);
  }
  initFilters($('episode-topic'),$('episode-era'),lang);
  renderList();
}
if(library){
  new MutationObserver(updateControls).observe($('kReader'),{childList:true});
  $('episode-query').oninput=renderList;
  $('episode-topic').onchange=$('episode-era').onchange=renderList;
  $('episode-reset').onclick=()=>{
    for(const id of ['episode-query','episode-topic','episode-era'])$(id).value='';
    renderList();
    $('episode-query').focus({preventScroll:true});
  };
  const setPlaceholder=()=>{$('episode-query').placeholder=tr('Título, lugar o año','Izenburua, lekua edo urtea');};
  setPlaceholder();
  window.addEventListener('hashchange',renderLibrary);
  new MutationObserver(()=>{setPlaceholder();renderLibrary();updateControls();})
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  updateControls();
  renderLibrary();
}
updateControls();
