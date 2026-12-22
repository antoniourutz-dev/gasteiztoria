// The same editorial catalogue and private Storage allowlist as the 3D walk.
// Audio is opened only on demand. Only the episode number and time are saved.
import catalogue from './podcast/catalogue.mjs';

const $ = id => document.getElementById(id);
const tr = (es, eu) => document.documentElement.lang === 'es' ? es : eu;
const byId = id => catalogue.find(e => e.id === Number(id));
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
const title = (tag, text) => {
  const el=node(tag,text);
  el.lang='es';
  return el;
};
const library=$('podcast');
const address = id => (library?'':'/?lang='+document.documentElement.lang)+'#podcast/'+id;
const savedKey='gasteiz.relato.1';
const read = key => {
  try {return JSON.parse(localStorage.getItem(key));} catch {return null;}
};
const last=read(savedKey);
const positions = new Map(catalogue.map(e => {
  const value=last?.id===e.id ? last.t : read('gt.episode.'+e.id);
  return [e.id,Number.isFinite(value)&&value>0&&value<e.duration-1?value:0];
}));
let featured=positions.get(last?.id)?byId(last.id):byId(19);
let current, revision=0, busy=false, state='', pendingTime=0, lastSaved=-1, returnFocus;
const audio=new Audio();
audio.preload='none';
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
range.oninput=()=>seek(+range.value);
const time=node('span',null,'sound-time');
const speed=node('select');
for (const value of [.75,1,1.25,1.5,2]) speed.add(new Option(value+'×',value));
speed.value='1';
speed.onchange=()=>{audio.playbackRate=Number(speed.value);};
const close=button('×',()=>{
  revision++;
  save();
  current=null;
  busy=false;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  player.hidden=true;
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
document.body.append(player);

function save(ended=false) {
  if(!current || busy || !audio.getAttribute('src') || audio.error)return;
  const t=ended || audio.ended ? 0 : audio.currentTime;
  positions.set(current.id,t);
  lastSaved=t;
  try {
    localStorage.setItem('gt.episode.'+current.id,JSON.stringify(t));
    localStorage.setItem(savedKey,JSON.stringify({id:current.id,t}));
  } catch { /* Playback is independent of storage availability. */ }
}
function seek(t) {
  if (!current || busy || !Number.isFinite(audio.duration)) return;
  audio.currentTime=Math.max(0,Math.min(audio.duration,t));
  progress();
  save();
}
function progress(){
  if(!current)return;
  const t=busy?pendingTime:audio.currentTime;
  const end=Number.isFinite(audio.duration)?audio.duration:current.duration;
  time.textContent=clock(t)+' / '+clock(end);
  range.max=Math.ceil(end);
  range.value=Math.floor(t);
  range.setAttribute('aria-valuetext',time.textContent);
  for(const chapter of document.querySelectorAll('.script-chapter')){
    const active=+chapter.dataset.episode===current.id && t>=+chapter.dataset.start && t<+chapter.dataset.end;
    if(active)chapter.setAttribute('aria-current','true');
    else chapter.removeAttribute('aria-current');
  }
  if(!audio.paused && Math.abs(lastSaved-t)>4)save();
}
function setIcon(b,playing,description){
  b.setAttribute('aria-label',description);
  b.title=description;
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+
    (playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M7 4v16l13-8z')+'"/></svg>';
}
function updateControls(){
  const playing=current && !audio.paused;
  const action=e=>playing&&current===e?tr('Pausar','Gelditu'):
    positions.get(e.id)?tr('Continuar','Jarraitu'):tr('Escuchar','Entzun');
  for(const b of document.querySelectorAll('button[data-episode]')){
    const e=byId(b.dataset.episode);
    if(!e)continue;
    b.disabled=busy&&e===current;
    const desc=action(e)+' · '+e.title;
    if(b.classList.contains('play-round'))setIcon(b,playing&&current===e,desc);
    else{
      b.textContent=action(e)+' · '+clock(positions.get(e.id)||e.duration);
      b.setAttribute('aria-label',desc);
    }
  }
  if(library) {
    $('featured-play').dataset.episode=featured.id;
    $('featured-title').textContent=featured.title;
    $('featured-meta').textContent=tr('Pódcast · En castellano','Podcasta · Gaztelaniaz')+' · '+clock(featured.duration);
    setIcon($('featured-play'),playing&&current===featured,action(featured)+' · '+featured.title);
    $('featured-play').disabled=busy&&current===featured;
  }
  const restart=$('restart-episode');
  if(restart)restart.hidden=!positions.get(displayed.id) && current!==displayed;
  if(!current)return;
  player.setAttribute('aria-label',tr('Reproductor de pódcast','Podcast erreproduzitzailea'));
  label.href=address(current.id);
  label.lang='es';
  label.textContent=pad(current.id)+' · '+current.title;
  setIcon(play,playing,action(current)+' · '+current.title);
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
    state==='ended'?tr('Episodio terminado','Atala amaitu da'):'';
  progress();
}
async function toggle(e,at) {
  if(!e)return;
  if(!player.contains(document.activeElement))returnFocus=document.activeElement;
  const ticket=++revision;
  const change=current!==e || !audio.getAttribute('src') || audio.error || state==='error' || busy;
  if(!change && at===undefined && !audio.paused){
    audio.pause();
    return;
  }
  if(change){
    save();
    audio.pause();
    pendingTime=at??positions.get(e.id)??0;
    audio.removeAttribute('src');
    audio.load();
    lastSaved=-1;
    current=e;
    featured=e;
    busy=true;
    player.hidden=false;
    document.documentElement.classList.add('listening');
    updateControls();
  }
  state='';
  try{
    if(change){
      const {voiceURL}=await import('./podcast/voice.mjs');
      const url=await voiceURL('episodes/'+pad(e.id)+'.mp3',true);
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
document.addEventListener('click',event=>{
  const b=event.target.closest('button[data-episode]');
  if(b) toggle(byId(b.dataset.episode));
});

function readChapters(details,episode){
  const area=node('div');
  details.append(area);
  async function load(){
    area.replaceChildren(node('p',tr('Cargando guion…','Gidoia kargatzen…')));
    try{
      const response=await fetch('/podcast/'+episode.id+'.json');
      if(!response.ok)throw Error();
      const parts=await response.json();
      area.replaceChildren();
      parts.forEach(([heading,body,start],i)=>{
        const chapter=node('section',null,'script-chapter');
        chapter.lang='es';
        Object.assign(chapter.dataset,{episode:episode.id,start,end:parts[i+1]?.[2]??Infinity});
        const jump=button(clock(start)+'  ·  '+heading,()=>toggle(episode,start));
        chapter.append(jump,node('p',body));
        area.append(chapter);
      });
      progress();
    }catch{
      area.replaceChildren(button(tr('Volver a cargar el guion','Kargatu berriro gidoia'),load));
    }
  }
  details.ontoggle=()=>{
    if(details.open&&!area.childElementCount) load();
  };
}
function renderList(){
  const q=normalize($('episode-query').value);
  const items=catalogue.filter(e=>q.split(/\s+/).every(t=>
    normalize([pad(e.id),e.title,...e.places].join(' ')).includes(t)));
  const list=$('episode-list');
  const minutes=Math.round(items.reduce((sum,e)=>sum+e.duration,0)/60);
  $('episode-summary').textContent=items.length?
    items.length+tr(items.length===1?' episodio':' episodios',' atal')+' · '+
      (minutes>=60?Math.floor(minutes/60)+' h ':'')+(minutes%60)+' min':
    tr('Sin episodios para esta búsqueda. Prueba otro nombre.','Ez dago emaitzarik. Saiatu beste izen batekin.');
  list.replaceChildren();
  for(const e of items){
    const row=node('li');
    const a=node('a');
    a.href=address(e.id);
    a.append(node('small',pad(e.id)),title('span',e.title),node('small',clock(e.duration)));
    const b=node('button',null,'play-round');
    b.type='button';
    b.dataset.episode=e.id;
    row.append(a,b);
    list.append(row);
  }
  updateControls();
}
let displayed,locale;
function renderLibrary(){
  const match=location.hash.match(/^#podcast(?:\/(\d+))?$/);
  if(!match)return;
  const e=byId(match[1]) || current || featured;
  if(match[1]&&!byId(match[1])) history.replaceState(history.state,'','#podcast');
  const lang=document.documentElement.lang;
  if(displayed===e&&locale===lang)return;
  const hero=$('episode-feature');
  const opened=displayed===e&&hero.querySelector('details')?.open;
  displayed=e;
  locale=lang;
  const info=node('div',null,'episode-info');
  const heading=title('h3',e.title);
  const b=node('button',null,'episode-toggle');
  b.type='button'; b.dataset.episode=e.id;
  const controls=node('div',null,'sound-actions');
  const restart=button(tr('Desde el inicio','Hasieratik'),()=>toggle(e,0));
  restart.id='restart-episode';
  controls.append(b,restart);
  const share=button(tr('Copiar enlace','Kopiatu esteka'),async()=>{
    const url=new URL('/?lang='+lang+address(e.id),location.origin).href;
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
  info.append(node('small',tr('Episodio ','Atala · ')+pad(e.id)+' / '+catalogue.length+' · '+clock(e.duration)),heading,controls);
  const details=node('details');
  details.append(node('summary',tr('Capítulos y guion','Kapituluak eta gidoia')));
  readChapters(details,e);
  details.open=!!opened;
  hero.replaceChildren(info,details);
  if(e.places.length){
    const link=node('a',tr('Leer la ficha del lugar →','Irakurri lekuaren fitxa →'),'place-from-episode');
    link.href=tr('/es/fichas/','/eu/fitxak/')+e.places[0];
    hero.append(link);
  }
  renderList();
}
if(library){
  $('episode-query').oninput=renderList;
  window.addEventListener('hashchange',renderLibrary);
  new MutationObserver(()=>{renderLibrary();updateControls();})
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  renderLibrary();
}
updateControls();
