// The hash identifies the story independently of the language.
(()=>{
 const root=document.getElementById('kaleak'),reader=document.getElementById('kReader');
 const collections=kaleakData.map(g=>g.id==='aztarnak'
  ? {...g,items:[...g.items,...ehunData.find(a=>a.id==='leyendas').items]} : g);
 const catalog=[...collections,...ehunData.filter(g=>g.id!=='leyendas')];
 const items=catalog.flatMap(g=>g.items);
 // Resolve legacy redirects before the archive reads the initial section.
 const incoming=new URL(location.href);
 const legacy=incoming.searchParams.get('relato');
 if(legacy&&items.some(item=>item.id===legacy)){
  incoming.searchParams.delete('relato');
  incoming.hash='kaleak/'+legacy;
  history.replaceState(history.state,'',incoming);
 }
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
  const img=el('img');img.loading='lazy';img.alt=description;return Pictures.set(img,entry.aerial||'city/photos/'+entry.photo+'.webp','(max-width:700px) 92vw, 600px');
 };
 let language='',active,returnFocus,focusId;
 function render(languageCode){
  if(language===languageCode)return;
  language=languageCode;
  const title=language==='eu'?'Kale hauek hitz egingo balute':'Si estas calles hablaran';
  document.querySelector('#kJump').textContent=title+' ↓';
  const grid=el('div','','kGrid');
  const n=collections.length,total=collections.flatMap(g=>g.items).length;
  root.replaceChildren(el('p',language==='eu'?n+' BILDUMA  ·  '+total+' KONTAKIZUN':n+' COLECCIONES  ·  '+total+' RELATOS','kEyebrow'),el('h2',title),grid);
  for(const g of collections){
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
 function move(item){
  history.replaceState(history.state,'','#kaleak/'+item.id);open(item);
 }
 function close(){
  if(history.state?.streetReader)history.back();
  else{
   const target=active.end?'istorioak':'kaleak';
   history.replaceState(null,'','#'+target);
   window.dispatchEvent(new PopStateEvent('popstate',{state:null}));
  }
 }
 function open(item){
  active=item;
  const g=catalog.find(g=>g.items.includes(item)),i=g.items.indexOf(item);
  const eu=language==='eu',tr=(es,euText)=>eu?euText:es;
  const top=el('div','','kTop');
  const exit=button('×',close);exit.setAttribute('aria-label',tr('Cerrar','Itxi'));
  const toggle=button(eu?'ES':'EU',()=>{
   const pane=reader.querySelector('.kText');
   const position=pane.scrollTop/Math.max(1,pane.scrollHeight-pane.clientHeight);
   const next=eu?'es':'eu';
   const state=history.state;
   document.querySelector('[data-lang="'+next+'"]').click();
   history.replaceState(state,'',location.href);
   reader.querySelector('.kLang').focus({preventScroll:true});
   const translated=reader.querySelector('.kText');
   translated.scrollTop=position*(translated.scrollHeight-translated.clientHeight);
  },'kLang');
  const key = cityStories.some(s=>s.id===item.id) ? 'street/' : 'story/';
  top.append(el('strong',g.title[language]));
  // Native modal dialogs make the background player inert. Mirror its
  // pause/resume action within the dialog for keyboard and touch users.
  if(window.gtAudio?.id && !window.frameElement){
   const play=el('button','','play-round');
   play.type='button';
   play.dataset[typeof window.gtAudio.id==='string'?'special':'episode']=window.gtAudio.id;
   top.append(play);
  }
  top.append(Bookmarks.button(key+item.id,language,item.title[language],true),toggle,exit);
  document.title=item.title[language]+' · Gasteiztoria';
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
  if(item.xy){
   const spot=el('i','','kSpot');
   spot.style.left=item.xy[0]+'%';spot.style.top=item.xy[1]+'%';enlarge.insertBefore(spot,enlarge.lastChild);
   figure.classList.add('kAerial');
  }
  const credit=el('figcaption',(item.aerial?tr('Vista aérea · ','Aireko ikuspegia · '):'')+item.date[language]+' · '+creditText(item.credit,language)+' · ');
  credit.append(item.aerial?'geoEuskadi':'Photo Araba · CC BY-NC-SA 4.0');
  const viewport=el('div','','kViewport');viewport.append(enlarge);figure.append(viewport,credit);
  const clue=el('aside',item.look[language]);
  const map=link(tr('Ver en el mapa','Ikusi mapan')+' ↗','atlas-02?'+new URLSearchParams({lang:language,place:item.place,layer:item.place.startsWith('foto/')?'photos':'heritage'}),'kMap');
  const sources=el('details');sources.append(el('summary',tr('Fuentes y fotografía','Iturriak eta argazkia')),link(item.aerial?'geoEuskadi ↗':'Photo Araba ↗',item.original));
  if(item.citation)sources.append(el('p',item.citation));
  if(!item.aerial)sources.append(link('CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/'));
  sources.append(link(tr('Fuentes del texto','Testuaren iturriak')+' →','?lang='+language+'&ref=s-'+item.id+'#bibliografia'));
  const share=button(tr('Copiar enlace','Kopiatu esteka'),async()=>{
   const address=new URL(location.href);
   address.searchParams.set('lang',language);
   try{await navigator.clipboard.writeText(address.href);share.textContent=tr('Copiado','Kopiatuta')}
   catch{const input=el('input');input.value=address.href;input.readOnly=true;share.replaceWith(input);input.select()}
  });
  const actions=el('div','','kLinks');actions.append(map,share);
  const episode=(/*STORY_AUDIO*/{})[item.id];
  if(episode)actions.prepend(link(tr('Escuchar el pódcast','Entzun podcasta gaztelaniaz')+' →','#podcast/'+episode));
  if(item.id==='vg-magdalena')actions.prepend(link(tr('Ficha de la Magdalena','Magdalenaren fitxa')+' →','#bilduma/convento-magdalena'));
  if(navigator.share)actions.append(button(tr('Compartir','Partekatu'),async()=>{
   const url=new URL(location.href);url.searchParams.set('lang',language);
   try{await navigator.share({title:item.title[language],url:url.href})}
   catch(error){if(error.name!=='AbortError')share.focus()}
  }));
  const contents=el('details','','kContents');
  contents.append(el('summary',tr('En esta colección','Bilduma honetan')));
  for(const entry of g.items){
   const b=button(entry.title[language],()=>move(entry));
   b.disabled=entry===item;contents.append(b);
  }
  main.append(el('p',item.name[language],'kEyebrow'),title,el('p',item.lead[language]),figure,el('p',item.body[language]));
  if(item.end)for(const e of egunezData.filter(e=>e.story===item.id&&e.key!=='estreno')){
   main.append(el('h3',e.title[language]),el('p',e.body[language]));
   if(e.image){
    const pic=el('img');pic.loading='lazy';pic.src=e.image;pic.alt=e.name+' · '+e.printed;
    const full=link('',e.image,'kPaper');full.append(pic,el('span',tr('Ampliar recorte','Handitu irudia')+' ↗'));
    main.append(full);
   }

  }
  if(item.end)main.append(el('p',item.end[language]));
  if(item.sections)item.sections.forEach((s,j)=>{
   const heading=[0,3,6].includes(j);
   main.append(el(heading?'h3':'p',(heading?(j/3+1)+' · ':'')+s[language]));
   if(j===1){
    const paper=el('figure','','kPaper');
    const page=el('img');page.src='cronica-1880.jpg';page.alt='La Crónica Meridional · 17/04/1880';
    paper.append(page,el('span',tr('Lee la portada original. Busca «Los procesos» en la columna de la derecha.','Irakurri jatorrizko azala. Bilatu «Los procesos» eskuineko zutabean.')));
    main.append(paper);
   }
  });
  for(const p of item.gallery||[])main.append(readingPlate(p,language));
  main.append(clue);
  for(const ref of item.visualRefs||[])main.append(link(tr('Ver en el archivo de origen','Ikusi jatorrizko artxiboan')+' · '+ref.title[language]+' ↗',ref.url));
  if(item.reading)main.append(el('h3',item.reading.title[language]),el('p',item.reading.text[language]));
  if(item.further)main.append(link(item.further.name[language]+' →',(language==='es'?'/es/fichas/':'/eu/fitxak/')+item.further.id));
  for(const url of item.links||[])sources.append(link(new URL(url).hostname+' ↗',url));
  main.append(actions,contents,sources);
  const bottom=el('div','','kBottom');
  const prev=button(tr('‹ Anterior','‹ Aurrekoa'),()=>move(g.items[i-1]));
  prev.disabled=i===0;
  const last=i===g.items.length-1;
  const next=button(last?(item.end?tr('Índice ↑','Aurkibidea ↑'):tr('Colecciones ↑','Bildumak ↑')):tr('Siguiente ›','Hurrengoa ›'),last?close:()=>move(g.items[i+1]));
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
 document.addEventListener('click',ev=>{
  const a=ev.target.closest('a[href^="#kaleak/"]');
  if(!a||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey)return;
  ev.preventDefault();openStreetReader(a.hash,a);
 });
 function openStreetReader(hash,source){
  returnFocus=source;
  history.pushState({streetReader:true},'',hash);sync();
 }
 window.openStreetReader=openStreetReader;
 window.addEventListener('popstate',sync);
 window.addEventListener('hashchange',sync);
 window.renderKaleak=render;
 window.addEventListener('DOMContentLoaded',()=>{render(document.documentElement.lang);sync()});
})();
