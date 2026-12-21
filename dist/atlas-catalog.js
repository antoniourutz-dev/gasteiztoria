// Browser client. The publishable key grants no access to the private schema.
function mountCatalog({stage,panel,clean,projection}) {
 const endpoint='https://gmwgwttwzkgyljevddul.supabase.co/rest/v1/rpc/';
 const apiKey='sb_publishable_-K_tjkVMyqf12uuXkUxcRA_Mqx-ij-A';
 const t=(es,eu)=>lang==='es'?es:eu;
 const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cls;return n};
 const btn=(name,fn)=>{const b=el('button',name);b.type='button';b.onclick=fn;return b};
 const card=el('aside','','glass');card.id='catalogPanel';card.hidden=true;
 const status=el('p');status.role='status';
 const heading=el('strong'),head=el('div','','cHead'),content=el('div');
 const hide=()=>{card.hidden=true;stage.classList.remove('reviewOpen');aim.hidden=true;markers.hidden=true};
 const toggle=btn('',()=>card.hidden?show():hide());
 toggle.id='catalogToggle';$('options').prepend(toggle);
 const close=btn('×',hide);head.append(heading,close);card.append(head,status,content);stage.append(card);
 const markers=el('div'),aim=el('div','⊕');markers.id='catalogMarks';aim.id='catalogAim';aim.hidden=true;frame.append(markers,aim);
 let pass='',items=[],published=[],ticket=0,expiry,filter='all',term='',active=null,points=[];
 function labels(){
  toggle.textContent=t('Fichas','Fitxak')+(pass?' · '+items.length:'');
  heading.textContent=pass?t('Revisión privada','Berrikuspen pribatua'):t('Catálogo','Katalogoa');
  close.setAttribute('aria-label',t('Cerrar','Itxi'));
 }
 let catalogLoaded=false;
 function loadPublicCatalog(){
  if(catalogLoaded)return;
  catalogLoaded=true;
  rpc('gasteiz_catalog',{}).then(data=>{published=data;if(!pass&&!active&&!term&&!card.hidden&&ticket<=1)list()}).catch(e=>{catalogLoaded=false;if(!pass&&!active)fail(e)});
 }
 function show(){panel(false);card.hidden=false;markers.hidden=false;stage.classList.add('reviewOpen');loadPublicCatalog();if(!content.childElementCount)list();else if(active)detail(active)}

 // The original layers handler captures the click; observe its state too.
 new MutationObserver(()=>{if(!$('drawer').hidden)hide()}).observe($('drawer'),{attributes:true,attributeFilter:['hidden']});
 async function rpc(name,params){
  const res=await fetch(endpoint+name,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify(params),signal:AbortSignal.timeout(18000)});
  if(!res.ok)throw Error(String(res.status));return res.json();
 }
 function reset(){
  ticket++;active=null;points=[];markers.replaceChildren();aim.hidden=true;content.replaceChildren();card.scrollTop=0;status.textContent='';
 }
 function logout(){
  if(pass&&projection)document.querySelectorAll('.linkedDraft').forEach(node=>node.remove());
  clearTimeout(expiry);pass='';items=[];filter='all';term='';placeResults.replaceChildren();placeResults.hidden=true;placeQuery.value='';labels();list();
 }
 function fail(e){
  if(['401','403'].includes(e.message)){logout();status.textContent=t('Acceso inválido o caducado.','Sarbidea baliogabea edo iraungita.')}
  else status.textContent=t('Sin conexión al catálogo. El mapa local sigue disponible.','Ezin da katalogora konektatu. Tokiko mapa erabilgarri dago.');
 }
 function available(){
  if(pass)return items;
  return published.filter(r=>r.lang===lang||!published.some(x=>x.id===r.id&&x.lang===lang));
 }
 const options=()=>[['all',t('Todas','Guztiak')],['conflict',t('Discrepancias','Desadostasunak')],['gap',t('Más de 75 m','75 m baino gehiago')],['hold',t('Bloqueadas','Blokeatuak')],['new',t('Sin enlace','Loturarik gabe')],['proposed',t('Con propuesta','Proposamenarekin')]];
 function matches(r,q){
  const names=clean([r.title,r.id,r.kind,r.atlas].filter(Boolean).join(' '));
  return clean(q).split(' ').every(w=>names.includes(w));
 }
 function list(){
  reset();labels();
  if(!pass){
   const file=el('input');file.type='file';file.accept='.txt';file.hidden=true;
   const enter=btn(t('Abrir revisión con archivo de acceso','Ireki berrikuspena sarbide-fitxategiarekin'),()=>file.click());
   enter.className='accent';
   content.append(enter,file,el('small',t('Selecciona el archivo de acceso de Gasteiztoria. Solo se conserva durante esta sesión.','Hautatu Gasteiztoriako sarbide-fitxategia. Saio honetarako soilik.')));
   file.onchange=async()=>{
    const f=file.files[0];file.value='';if(!f)return;
    const seq=++ticket;
    if(f.size>150){status.textContent=t('Archivo incorrecto','Fitxategi okerra');return}
    const secret=(await f.text()).trim();
    if(!/^gt1_[a-f0-9]{64}$/.test(secret)){status.textContent=t('Archivo incorrecto','Fitxategi okerra');return}
    status.textContent=t('Consultando…','Kontsultatzen…');
    try{
     const data=await rpc('gasteiz_review',{p_pass:secret});
     if(seq!==ticket)return;
     pass=secret;items=data.items;filter='conflict';term='';
     expiry=setTimeout(logout,Math.max(1,Math.min(3600000,Date.parse(data.expires)-Date.now())));
     list();
    }catch(e){if(seq===ticket)fail(e)}
   };
   if(!published.length)content.append(el('p',t('Aún no hay fichas públicas en este catálogo.','Oraindik ez dago fitxa publikorik katalogo honetan.')));
  }else content.append(btn(t('Cerrar sesión','Amaitu saioa'),logout));
  const query=el('input');query.type='search';query.value=term;query.placeholder=t('Título, lugar o código','Izenburua, lekua edo kodea');query.setAttribute('aria-label',query.placeholder);
  const scope=el('select');scope.setAttribute('aria-label',t('Filtrar fichas','Iragazi fitxak'));scope.hidden=!pass;
  for(const [v,label] of options())scope.add(new Option(label,v));
  scope.value=filter;
  const rows=el('div','','cRows'),count=el('small');
  function paint(){
   const data=available().filter(r=>matches(r,term)&&(filter==='all'||(filter==='gap'?r.gap>75:filter==='proposed'?r.proposed:r.decision===filter||r.link===filter)));
   count.textContent=data.length+' / '+available().length;
   rows.replaceChildren(...data.map(r=>{
    const b=btn(r.title,()=>detail(r));b.append(el('small',[r.id,r.kind,r.gap!=null?r.gap+' m':''].filter(Boolean).join(' · ')));return b;
   }));
  }
  query.oninput=()=>{term=query.value;paint()};scope.onchange=()=>{filter=scope.value;paint()};
  if(available().length)content.append(query,scope,count,rows);paint();
 }
 function paintMap(){
  if(projection){for(const p of points){const {x,y}=projection.project(p.xy);p.mark.style.left=x+'px';p.mark.style.top=y+'px'}return}
  if(!geometry)return;
  const [,,iw,ih,dx,dy]=geometry;
  for(const p of points){p.mark.style.left=(dx+iw*p.xy[0])+'px';p.mark.style.top=(dy+ih*p.xy[1])+'px'}
 }
 if(projection)projection.onMove(paintMap);else new MutationObserver(paintMap).observe($('imageRight'),{attributes:true,attributeFilter:['style']});
 function fit(ps){
  if(!ps.length)return;
  if(projection){projection.fit(ps.map(p=>p.xy));paintMap();return}
  const xx=ps.map(p=>p.xy[0]),yy=ps.map(p=>p.xy[1]);
  const w=frame.clientWidth,h=frame.clientHeight,s=viewportScale(w,h);
  const right=!card.hidden&&w>760?Math.min(390,w*.45):0,bottom=!card.hidden&&w<=760?h*.49:0;
  z=clamp(Math.min(14,(w-right)*.65/(700*s*(Math.max(...xx)-Math.min(...xx))),(h-bottom)*.55/(680*s*(Math.max(...yy)-Math.min(...yy)))),1,maxZoom());
  cx=(Math.min(...xx)+Math.max(...xx))/2+right/(2*700*s*z);
  cy=(Math.min(...yy)+Math.max(...yy))/2+bottom/(2*680*s*z);
  draw();paintMap();
 }
 function center(){
  if(projection)return projection.center();
  const [x0,y0,x1,y1]=b3857;
  return [(x0+cx*(x1-x0))*180/Math.PI/6378137,Math.atan(Math.sinh((y1-cy*(y1-y0))/6378137))*180/Math.PI].map(x=>+x.toFixed(7));
 }
 async function detail(r){
  reset();panel(false);card.hidden=false;markers.hidden=false;stage.classList.add('reviewOpen');active=r;
  const seq=ticket;
  content.append(btn(t('‹ Fichas','‹ Fitxak'),list),el('h3',r.title),el('small',r.id+' · '+r.lang.toUpperCase()+(pass?t(' · Borrador',' · Zirriborroa'):'')));
  try{
   const [data,h]=await Promise.all([pass?rpc('gasteiz_review',{p_pass:pass,p_id:r.id,p_action:'detail'}):r,r.atlas?ensureHistory():null]);
   if(seq!==ticket)return;
   if(!data)throw Error('missing');
   const anchor=h?.phases.flatMap(p=>p.features).find(f=>f.id===r.atlas)?.anchor||allPlaces.find(p=>p[4]==='b'&&'barrio/'+p[1]===r.atlas)?.slice(2,4);
   if(data.note)content.append(el('p',data.note));
   const legend=el('div','','legend');
   function pin(key,label,xy,color){
    if(!xy)return;
    const mark=el('span',key);mark.style.background=color;markers.append(mark);
    const p={xy,mark,key};points.push(p);
    const b=btn(key+' · '+label,()=>{for(const other of points)other.mark.style.zIndex=other===p?1:0;mark.hidden=false;markers.append(mark);fit([p])});
    b.style.borderLeft='5px solid '+color;legend.append(b);
   }
   pin('D',pass?'Drive':t('Ubicación','Kokapena'),data.point&&photoXY(...data.point),'#a44911');
   pin('A','Atlas',anchor,'#1751a2');
   pin('C',t('Contraste','Kontrastea'),data.contrast&&photoXY(...data.contrast),'#087059');
   pin('P',t('Propuesta','Proposamena'),data.proposal&&photoXY(...data.proposal.xy),'#753d99');
   if(points.length){
    content.append(legend,btn(t('Ver todos los puntos','Ikusi puntu guztiak'),()=>fit(points)));
    if(r.gap!=null)content.append(el('small',t('Drive ↔ Atlas · ','Drive ↔ Atlas · ')+r.gap+' m'));
    const preferred=points.find(p=>p.key==='C');
    if(preferred){
     markers.append(preferred.mark);
     preferred.mark.style.zIndex='1';
     content.append(el('small',t('C · Referencia inicial de contraste. Sin certificar.','C · Hasierako kontraste-erreferentzia. Egiaztatu gabe.')));
     fit([preferred]);
    }else fit(points);
   }else content.append(el('p',t('Sin posición disponible','Kokapenik gabe')));
   if(pass&&r.decision&&r.decision!=='theme'){
    if(data.proposal)content.append(el('p',data.proposal.note));
    const box=el('div');box.hidden=true;
    const note=el('textarea');note.placeholder=t('Justificación y fuente','Arrazoia eta iturria');note.maxLength=500;
    const propose=btn(t('Proponer ubicación','Proposatu kokapena'),()=>{aim.hidden=box.hidden=!box.hidden; if(!box.hidden)box.scrollIntoView({block:'nearest'})});
    const save=btn(t('Guardar propuesta','Gorde proposamena'),async()=>{
     if(note.value.trim().length<4){note.focus();return}
     const [x,y]=center();save.disabled=true;
     try{
      await rpc('gasteiz_review',{p_pass:pass,p_id:r.id,p_action:'propose',p_lon:x,p_lat:y,p_note:note.value.trim()});
      r.proposed=true;if(seq!==ticket)return;await detail(r);if(active===r)status.textContent=t('Propuesta guardada. Original intacto.','Proposamena gordeta. Jatorrizkoa bere horretan.');
     }catch(e){if(seq===ticket){save.disabled=false;fail(e)}}
    });
    save.className='accent';
    box.append(el('p',t('Mueve el mapa hasta colocar la cruz sobre el lugar.','Mugitu mapa gurutzea lekuan kokatu arte.')),note,save);
    content.append(propose,box);
   }
   for(const id of data.related||[]){const to=items.find(a=>a.id===id);if(to)content.append(btn('↗ '+to.title,()=>detail(to)))}
   const text=el('details');text.open=!pass;
   text.append(el('summary',t('Leer ficha','Irakurri fitxa')),el('div',data.body,'copy'));
   content.append(text,el('small',[data.credit,data.section].filter(Boolean).join(' · ')));
   for(const url of data.evidence||[])if(url.startsWith('https://')){
    const a=el('a',new URL(url).hostname+' ↗');a.href=url;a.rel='noopener noreferrer';a.target='_blank';content.append(a);
   }
  }catch(e){if(seq===ticket)fail(e)}
 }
 labels();
 document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{labels();if(active&&pass)detail(active);else list()}));
 window.addEventListener('pagehide',logout);
 if(new URLSearchParams(location.search).has('revision'))show();
 const lookup=q=>available().filter(r=>matches(r,q)).slice(0,5).map(r=>({label:r.title,kind:pass?t('Borrador','Zirriborroa'):t('Ficha','Fitxa'),pick:()=>detail(r)}));
 lookup.linked=id=>available().filter(r=>r.atlas===id).map(r=>({label:r.title,pick:()=>detail(r)}));
 return lookup;
}
