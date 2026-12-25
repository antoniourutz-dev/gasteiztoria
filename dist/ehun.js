const Ehun=(()=>{
 const byId=id=>document.getElementById(id);
 const node=(type,label='',cls='')=>{
  const n=document.createElement(type);n.className=cls;n.textContent=label;return n;
 };
 const link=(text,url)=>{
  const el=node('a',text);el.href=url;
  if(url.startsWith('https:')){el.target='_blank';el.rel='noopener noreferrer'}
  return el;
 };
 const duplicate=new Set(['judimendi','pilota','vesa','geltokia','abastos','autobusa','casino']);
 const groups=[{id:'original',title:{es:'Historias ilustradas',eu:'Istorio irudidunak'},items:cityStories},
  {id:'calle',title:{es:'Vida en la calle',eu:'Kaleko bizitza'},items:kaleakData.flatMap(g=>g.items).filter(x=>!duplicate.has(x.id))},...ehunData];

 const catalog=groups.flatMap(g=>g.items.map(s=>({...s,group:g.id,
  year:s.start??(s.end?s.sortYear:s.id==='espetxea'?1879:Number(s.date.es.match(/\d{4}/)?.[0]||0))})));
 const find=id=>catalog.find(s=>s.id===id);
 const featured=['espetxea','vg-magdalena','naiperas','lasarte','vg-estadio-mendizorrotza','azoka','loma','museos','san-prudentzio','ihurre','vg-teatro-principal','ochoa','vg-virgen-blanca','zaramaga','vg-portalon','vg-florida','vg-cine-samaniego-1959','vg-casa-dehesa-olarizu-1727','vg-muralla','vg-florida-wynton-marsalis-jazz-2006'];
 const recent=['errekaleor-mundo-mejor','agua-a-domicilio','castilla-bajo-el-agua','fantasma-villasuso','dos-mensajeros','angel-santa-isabel','modistas-1917','luces-principal'].filter(find);
 featured.splice(1,0,...recent);
 const ordered=[...featured.map(find),...catalog.filter(s=>!featured.includes(s.id))];
 const href=(s,l)=>s.cover?'istorioak/'+s.id+'-'+l+'.html':'#kaleak/'+s.id;
 const image=s=>s.cover||s.aerial||'city/photos/'+s.photo+'.webp';
 const questions=[
 ['azoka','¿Qué nombre se lee en un cesto de la Plaza Nueva?','Zein izen irakur daiteke Plaza Berriko saski batean?','Francisco. La foto conserva el nombre, pero deja abierta la identidad del dueño del cesto.','Francisco. Argazkiak izena gorde du, baina ez dakigu nor zen saskiaren jabea.'],
 ['lasarte','¿Por qué hay una línea entre las dos figuras de Lasarte?','Zergatik dago marra bat Lasarteko bi irudien artean?','Es la unión de dos tomas. López de Guereñu reunió las figuras de la Anunciación en un montaje.','Bi hartualdien arteko lotura da. López de Guereñuk Deikundeko irudiak muntaketa batean elkartu zituen.'],
 ['museos','¿Qué compartían los cuadros y las barajas de Álava?','Zer zuten elkarrekin Arabako margolanek eta karta sortek?','El techo del palacio Augustin Zulueta. La Casa de Álava acogió las dos colecciones.','Augustin Zulueta jauregiko teilatua. Arabako Etxeak bi bildumak hartu zituen.'],
 ['vg-estadio-mendizorrotza','¿Cuándo se estrenó Mendizorrotza?','Noiz estreinatu zen Mendizorrotza?','El 27 de abril de 1924, la víspera de San Prudencio. Las gradas han cambiado varias veces de forma en el mismo emplazamiento.','1924ko apirilaren 27an, San Prudentzio bezperan. Toki berean harmailak hainbat aldiz aldatu dira.'],
 ['vg-teatro-principal','¿Cómo se llamaba el Principal en 1918?','Zein izen zuen Principalek 1918an?','Teatro Nuevo. Los vecinos ayudaron a financiarlo y el nombre de Principal volvió en 1951.','Teatro Nuevo. Auzotarrek diruz lagundu zuten eta Principal izena 1951n itzuli zen.'],
 ['vg-catedral-nueva','¿Cuánto duró la pausa en las obras de la Catedral Nueva?','Zenbat iraun zuen Katedral Berriko lanen etenak?','32 años, de 1914 a 1946. La consagración llegó en 1969.','32 urte, 1914tik 1946ra. 1969an sagaratu zuten.'],
 ['vg-virgen-blanca','¿Cuántos años separan la batalla de su monumento?','Zenbat urte igaro ziren gudutik monumentua inauguratu arte?','104 años. La batalla fue en 1813 y el monumento se inauguró en 1917.','104 urte. Gudua 1813an izan zen eta monumentua 1917an inauguratu zuten.'],
 ['vg-otxanda','¿En qué año se reconstruyeron las almenas de Doña Otxanda?','Zein urtetan berreraiki zituzten Otxanda Andrearen almenak?','En 1970. La defensa de ese lugar era mucho más antigua.','1970ean. Toki hartako defentsa askoz zaharragoa zen.'],
 ['vg-iparralde-antiguo-matadero','¿Qué había en Iparralde antes del centro cívico?','Zer zegoen Iparralden gizarte etxearen aurretik?','El matadero municipal. La rehabilitación permitió abrir en 1989 el primer centro cívico integrado.','Udal hiltegia. Eraikina berrituta lehen gizarte etxe integratua ireki zuten 1989an.'],
 ['vg-harinera-ancora-abetxuko','¿Por qué hay dos fechas de cierre para El Áncora?','Zergatik daude bi itxiera data El Áncorarentzat?','La harina dejó de fabricarse en 1991, pero se hizo pan hasta 2003.','Irina egiteari 1991n utzi zioten, baina ogia 2003ra arte egin zuten.'],
 ['vg-cine-samaniego-1959','¿Qué película inauguró el Samaniego?','Zer filmekin inauguratu zuten Samaniego?','Helena de Troya, la Nochebuena de 1959. Después de la reforma de 1983 se podía escoger entre cuatro salas.','Helena de Troya, 1959ko Gabon gauean. 1983ko berrikuntzaren ondoren lau aretoren artean aukera zitekeen.']
 ];
 const press=[
 ['espetxea','17.04.1880','La Crónica Meridional','El caso del Sacamantecas','Sakamantekas auzia',[]],
 ['vg-virgen-blanca','04.08.1917','La Libertad','El monumento de la plaza','Plazako monumentua',[[8815,89809],[8817,89815]]],
 ['vg-teatro-principal','18.12.1918','La Libertad','El estreno del Teatro Nuevo','Teatro Nuevoren estreinaldia',[[9225,97321],[9226,97326]]],
 ['vg-estadio-mendizorrotza','28.04.1924','La Libertad','El día después de estrenar el campo','Zelaia estreinatu ondorengo eguna',[[10818,103674]]]
 ];
 function day(now){
  const {year:y,month:m,day:d}=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid'}).formatToParts(now).map(x=>[x.type,Number(x.value)]));
  return Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,11,13))/86400000);
 }
 // Pick a coprime stride so every story gets a turn as the collection grows.
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 let stride=37;
 while(gcd(stride,ordered.length)!==1)stride++;
 function daily(now){
  const n=ordered.length;
  return ordered[((day(now)*stride)%n+n)%n];
 }
 let current,previousDay,question=0,edition=0;
 function render(l){
  const now=new Date(),date=day(now);
  if(current===l&&previousDay===date)return;
  if(previousDay!==date){
   question=((date%questions.length)+questions.length)%questions.length;
   try{
    const saved=JSON.parse(sessionStorage.getItem('gasteiz.fact'));
    if(saved?.date===date&&questions[saved.index])question=saved.index;
   }catch{}
  }
  previousDay=date;current=l;
  const eu=l==='eu',tr=(a,b)=>eu?b:a;
  const item=daily(now);
  const local=new Date(Date.UTC(2026,11,13+date));
  Egunez.render(l,local.toISOString().slice(5,10));
  const month='urtarrilak otsailak martxoak apirilak maiatzak ekainak uztailak abuztuak irailak urriak azaroak abenduak'.split(' ')[local.getUTCMonth()];
  byId('dailyDate').textContent=tr('Historia del día','Eguneko istorioa')+'  ·  '+(eu?month+' '+local.getUTCDate():new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',day:'numeric',month:'long'}).format(now));
  byId('dailyTitle').textContent=item.title[l];
  byId('dailyLead').textContent=item.lead[l];
  byId('featuredStory').href=href(item,l);
  const img=document.querySelector('.heroImage img');
  Pictures.set(img,image(item),'(max-width:700px) 92vw, 640px');img.alt=item.alt?.[l]||item.name[l];
  img.style.objectPosition=item.xy?item.xy.join('% ')+'%':'50% 50%';
  const cap=document.querySelector('.heroImage figcaption');
  cap.replaceChildren(item.date?item.date[l]+' · ':'',creditText(item.credit,l));
  if(item.original)cap.append(' · ',link(item.aerial?'geoEuskadi':'Photo Araba',item.original));
  if(item.photo)cap.append(' · ',link('CC BY-NC-SA','https://creativecommons.org/licenses/by-nc-sa/4.0/'));
  byId('allJump').textContent=tr('Las '+ordered.length+' historias',ordered.length+' istorioak')+' ↓';
  byId('factJump').textContent=tr('Curiosidades','Bitxikeriak');
  byId('pressJump').textContent=tr('Prensa','Prentsa');
  byId('hundred').textContent=tr(ordered.length+' historias de Vitoria','Gasteizko '+ordered.length+' istorio');
  const illustrated=cityStories.length,rest=ordered.length-illustrated;
  byId('bookBreakdown').textContent=tr(illustrated+' historias ilustradas y '+rest+' relatos temáticos. Las colecciones pueden compartir títulos. Cada historia cuenta una vez.',illustrated+' istorio irudidun eta '+rest+' gai kontakizun. Izenburu bat hainbat bildumatan ager daiteke. Istorio bakoitza behin zenbatzen da.');
  const select=byId('bookGroup'),selected=select.value;
  select.replaceChildren(new Option(tr('Todos los temas','Gai guztiak'),''));
  for(const g of groups)select.add(new Option(g.title[l]+' · '+g.items.length,g.id));
  select.value=selected;select.setAttribute('aria-label',tr('Filtrar por tema','Iragazi gaiaren arabera'));
  const box=byId('ba-al');
  const head=node('h2',tr('¿Sabías que…?','Ba al zenekien…?'));
  const counter=node('small'),questionText=node('h3'),answer=node('p'),read=link(tr('Leer la historia','Irakurri istorioa')+' →','#');
  const advance=node('button',tr('Otra curiosidad','Beste bitxikeria bat')+' ↻');
  const row=node('div','','factRow');row.append(read,advance);
  function flip(){
   const q=questions[question];counter.textContent=String(question+1).padStart(2,'0')+' / '+questions.length;
   questionText.textContent=q[eu?2:1];answer.textContent=q[eu?4:3];read.href=href(find(q[0]),l);
  }
  questionText.setAttribute('aria-live','polite');
  advance.onclick=()=>{question=(question+1)%questions.length;try{sessionStorage.setItem('gasteiz.fact',JSON.stringify({date,index:question}))}catch{}flip()};
  box.replaceChildren(counter,head,questionText,answer,row);flip();
  const archive=byId('prentsa'),tabs=node('div','','paperTabs'),panel=node('div','','issue');
  function selectPaper(n){
   edition=n;
   [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
   const [id,date,paper,es,basque,numbers]=press[n],s=find(id);
   const detail=node('div'),facsimile=node('div');
   const pic=node('img');pic.alt=n?s.alt[l]:paper+' · '+date;pic.loading='lazy';Pictures.set(pic,n?image(s):'cronica-1880.jpg');
   facsimile.append(pic);
   detail.append(node('small',date+' · '+paper),node('h3',eu?basque:es),link(tr('Leer el relato','Irakurri kontakizuna')+' →',href(s,l)));
   const links=node('div','','paperLinks');
   if(n){
    for(const [number,issue] of numbers)links.append(link((eu?number+'. zk.':'N.º '+number)+' ↗','https://www.euskariana.euskadi.eus/euskadibib/es/serials/issue.do?publicationIssueId='+issue));
   }else links.append(link(tr('Portada original · PDF','Jatorrizko azala · PDF')+' ↗',s.links[0]));
   detail.append(links,node('small',n?tr('Ejemplares de esas fechas · Euskariana','Garai hartako aleak · Euskariana')+' · '+creditText(s.credit,l)+' / Photo Araba':tr('Archivo de la Diputación de Almería','Almeriako Diputazioaren artxiboa')));
   panel.replaceChildren(facsimile,detail);
  }
  press.forEach((s,i)=>{const b=node('button',s[1].slice(-4));b.onclick=()=>selectPaper(i);tabs.append(b)});
  const shelf=node('details','','pressShelf');
  shelf.append(node('summary',tr('Más ejemplares por década · Euskariana','Ale gehiago hamarkadaka · Euskariana')));
  for(const [year,date,name,number,id] of [
   [1895,"05.10","La Libertad",1661,35705],
   [1905,"30.11","La Libertad",5346,47354],
   [1935,"31.12","La Libertad",14033,108771],
   [1946,"02.01","Pensamiento alavés",3927,93386],
   [1959,"10.10","Pensamiento alavés",13066,99373],
   [1967,"01.03","Norte exprés",1,117614],
   [1976,"26.03","Norte exprés",2774,120883],
   [1980,"11.10","Norte exprés",4095,122240]
  ]){
   shelf.append(link(date+'.'+year+' · '+name+' · '+number+' ↗','https://www.euskariana.euskadi.eus/euskadibib/'+l+'/serials/issue.do?publicationIssueId='+id));
  }
  archive.replaceChildren(node('h2',tr('Prensa histórica','Prentsa historikoa')),tabs,panel,shelf);selectPaper(edition);
 }
 function list(l,q,n,normalize){
  const eu=l==='eu',group=byId('bookGroup').value;
  const matches=ordered.filter(s=>(!group||group===s.group)&&(!q||[s.name,s.title,s.lead,s.body,s.end,s.reading?.text,...(s.documents||[]).flatMap(d=>[d.title,d.note]),...egunezData.filter(e=>e.story===s.id).flatMap(e=>[e.title,e.body]),...(s.sections||[])].filter(Boolean).some(v=>Object.values(v).some(x=>normalize(x).includes(q)))||normalize([s.period?.[l]||s.period,s.start,s.searchLabels,...(s.aliases||[])].join(' ')).includes(q)));
  if(byId('storyOrder').value==='years')matches.sort((a,b)=>(a.year??Infinity)-(b.year??Infinity));
  if(byId('storyOrder').value==='recent')matches.sort((a,b)=>b.year-a.year);
  if(byId('storyOrder').value==='az')matches.sort((a,b)=>a.title[l].localeCompare(b.title[l],l));
  byId('storyFilter').placeholder=eu?'Bilatu…':'Buscar…';
  const grid=byId('storyCards');grid.replaceChildren();
  for(const s of matches.slice(0,n)){
   const card=node('article','','tile'),a=link('',href(s,l));
   const frame=node('div','','tileImage'),img=node('img');
   img.loading='lazy';img.alt='';Pictures.set(img,image(s));
   if(s.xy)img.style.objectPosition=s.xy.join('% ')+'%';
   frame.append(img);
   const type=s.aerial?(eu?' · Aireko ikuspegia':' · Vista aérea'):s.cover?(eu?' · Istorio irudiduna':' · Historia ilustrada'):'';
   a.append(frame,node('small',s.name[l]+type),node('h3',s.title[l]));
   card.append(a,Bookmarks.button('story/'+s.id,l,s.title[l],true));grid.append(card);
  }
  byId('legendHint').hidden=group!=='leyendas'&&!/leyenda|kondaira/.test(q);
  const count=matches.length;
  byId('bookCount').textContent=Math.min(count,n)+' / '+count;
  byId('moreStories').hidden=count<=n;
  byId('moreStories').textContent=eu?'Erakutsi gehiago ↓':'Ver más historias ↓';
  byId('moreStories').setAttribute('aria-expanded',String(n>8));
  byId('noStories').hidden=count>0;
  byId('memory').hidden=!!group||byId('memory').hidden;
 }
 setInterval(()=>{if(current&&previousDay!==day(new Date()))render(current)},60000);
 return {render,list,ordered,daily,day,questions,press};
})();
