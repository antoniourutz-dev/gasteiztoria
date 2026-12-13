// The hash identifies the story independently of the language.
(()=>{
 const root=document.getElementById('kaleak'),reader=document.getElementById('kReader');
 const items=kaleakData.flatMap(g=>g.items);
 const el=(tag,text='',cls='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
 };
 const button=(text,fn,cls='')=>{
  const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;
 };
 const link=(text,url,cls='')=>{
  const a=el('a',text,cls);a.href=url;
  if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
  return a;
 };
 const thumb=(entry,description)=>{
  const img=el('img');img.src='city/photos/'+entry.photo+'.webp';img.alt=description;return img;
 };
 let language='',active,returnFocus,focusId;
 function render(languageCode){
  if(language===languageCode)return;
  language=languageCode;
  const title=language==='eu'?'Kale hauek hitz egingo balute':'Si estas calles hablaran';
  document.querySelector('#kJump').textContent=title+' ↓';
  const grid=el('div','','kGrid');
  root.replaceChildren(el('p',language==='eu'?'6 BILDUMA  ·  18 KONTAKIZUN':'6 COLECCIONES  ·  18 RELATOS','kEyebrow'),el('h2',title),grid);
  for(const g of kaleakData){
   const card=link('','#kaleak/'+g.items[0].id,'kCover');
   const img=thumb(g.items[0],'');img.loading='lazy';
   card.append(img,el('span',g.title[language]),el('small',g.items.length+(language==='eu'?' istorio →':' historias →')));
   card.onclick=ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();returnFocus=card;focusId=g.id;
    history.pushState({streetReader:true},'',card.hash);sync();
   };
   if(focusId===g.id)returnFocus=card;
   grid.append(card);
  }
  if(active)open(active);
 }
 function searchResults(filter,normalize){
  const list=document.getElementById('kMatches');
  list.replaceChildren();
  if(filter)for(const g of kaleakData)for(const item of g.items){
   if(![g.title,item.name,item.title,item.lead,item.body,item.date].some(pair=>Object.values(pair).some(v=>normalize(v).includes(filter))))continue;
   const hit=link(item.title[language]+' →','#kaleak/'+item.id);
   hit.append(el('small',item.name[language]));
   hit.onclick=ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();returnFocus=hit;
    history.pushState({streetReader:true},'',hit.hash);sync();
   };
   list.append(hit);
  }
  list.hidden=!list.childElementCount;
 }
 window.findKaleak=searchResults;
 function move(item){
  history.replaceState(history.state,'','#kaleak/'+item.id);open(item);
 }
 function close(){
  if(history.state?.streetReader)history.back();
  else{
   history.replaceState(null,'','#kaleak');sync();root.scrollIntoView();
  }
 }
 function open(item){
  active=item;
  const g=kaleakData.find(g=>g.items.includes(item)),i=g.items.indexOf(item);
  const eu=language==='eu',tr=(es,euText)=>eu?euText:es;
  const top=el('div','','kTop');
  const exit=button('×',close);exit.setAttribute('aria-label',tr('Cerrar','Itxi'));
  const toggle=button(eu?'ES':'EU',()=>{
   const next=eu?'es':'eu';
   const state=history.state;
   document.querySelector('[data-lang="'+next+'"]').click();
   history.replaceState(state,'',location.href);
   reader.querySelector('.kLang').focus();
  },'kLang');
  top.append(el('strong',g.title[language]),toggle,exit);
  const main=el('article','','kText'),title=el('h2',item.title[language]);
  title.id='kTitle';
  const figure=el('figure'),photo=thumb(item,item.alt[language]);
  const enlarge=button('',()=>{
   const expanded=figure.classList.toggle('kZoom');
   enlarge.setAttribute('aria-expanded',expanded);
   enlarge.lastChild.textContent=expanded?tr('Reducir','Txikitu'):tr('Ampliar','Handitu');
  },'kPhoto');
  enlarge.setAttribute('aria-expanded','false');
  enlarge.append(photo,el('span',tr('Ampliar','Handitu')));
  const credit=el('figcaption',item.date[language]+' · '+item.credit+' · ');
  credit.append(link('Photo Araba ↗',item.original),' · ',link('CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/'));
  const viewport=el('div','','kViewport');viewport.append(enlarge);figure.append(viewport,credit);
  const clue=el('aside',item.look[language]);
  const map=link(tr('Ver en el mapa','Ikusi mapan')+' ↗','atlas-02?'+new URLSearchParams({lang:language,place:item.place,layer:item.place.startsWith('foto/')?'photos':'heritage'}),'kMap');
  const sources=el('details');sources.append(el('summary',tr('Fuentes y fotografía','Iturriak eta argazkia')),link('Photo Araba ↗',item.original));
  item.links.forEach(url=>sources.append(link(new URL(url).hostname.replace(/^www\./,'')+' ↗',url)));
  const share=button(tr('Copiar enlace','Kopiatu esteka'),async()=>{
   try{await navigator.clipboard.writeText(location.href);share.textContent=tr('Copiado','Kopiatuta')}
   catch{const input=el('input');input.value=location.href;input.readOnly=true;share.replaceWith(input);input.select()}
  });
  const actions=el('div','','kLinks');actions.append(map,share);
  const contents=el('details','','kContents');
  contents.append(el('summary',tr('En esta colección','Bilduma honetan')));
  for(const entry of g.items){
   const b=button(entry.title[language],()=>move(entry));
   b.disabled=entry===item;contents.append(b);
  }
  main.append(el('p',item.name[language],'kEyebrow'),title,figure,el('p',item.lead[language]),el('p',item.body[language]),clue,actions,contents,sources);
  const bottom=el('div','','kBottom');
  const prev=button(tr('‹ Anterior','‹ Aurrekoa'),()=>move(g.items[i-1]));
  prev.disabled=i===0;
  const last=i===g.items.length-1;
  const next=button(last?tr('Colecciones ↑','Bildumak ↑'):tr('Siguiente ›','Hurrengoa ›'),last?close:()=>move(g.items[i+1]));
  bottom.append(prev,el('span',(i+1)+' / '+g.items.length),next);
  reader.replaceChildren(top,main,bottom);
  if(!reader.open)reader.showModal();
  main.scrollTop=0;exit.focus({preventScroll:true});
 }
 function sync(){
  const item=items.find(a=>location.hash==='#kaleak/'+a.id);
  if(item!==active&&item)open(item);
  else if(item)return;
  else if(reader.open){
   active=null;reader.close();returnFocus?.focus({preventScroll:true});returnFocus=null;focusId=null;
   const url=new URL(location.href);
   url.searchParams.set('lang',language);
   history.replaceState(history.state,'',url);
  }
 }
 reader.oncancel=ev=>{ev.preventDefault();close()};
 reader.onclick=ev=>{
  if(ev.target!==reader)return;
  const r=reader.getBoundingClientRect();
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close();
 };
 reader.onkeydown=ev=>{
  if(ev.target.tagName==='INPUT')return;
  if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){
   const nav=reader.querySelector('.kBottom');
   (ev.key==='ArrowRight'?nav.lastChild:nav.firstChild).click();
  }
 };
 window.addEventListener('popstate',sync);
 window.addEventListener('hashchange',sync);
 window.renderKaleak=render;
 window.addEventListener('DOMContentLoaded',()=>{render(document.documentElement.lang);sync()});
})();
