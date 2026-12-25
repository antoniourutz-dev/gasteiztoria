const Egunez=(()=>{
 const topics={tiendas:['Comercios','Dendak'],vida:['Vida cotidiana','Egunerokoa'],cine:['Cartelera','Karteldegia'],fiestas:['Deporte y fiestas','Kirola eta jaiak'],ciudad:['La ciudad','Hiria'],casos:['Sucesos','Gertaerak']};
 const entries=[...egunezData].sort((a,b)=>a.day.slice(5).localeCompare(b.day.slice(5))||a.day.localeCompare(b.day));
 const pick=(rows,md)=>rows.find(r=>r.day.slice(5)>=md)||rows[0];
 let selected,topic='',lastDay,manual=false;
 function render(lang,today){
  const eu=lang==='eu',tr=(es,euText)=>eu?euText:es;
  const root=document.getElementById('egunez');
  const label=k=>topics[k][+eu];
  function display(d){
   const [n,m,y]=d.split('-').reverse();
   const month=(eu?'urtarrilaren otsailaren martxoaren apirilaren maiatzaren ekainaren uztailaren abuztuaren irailaren urriaren azaroaren abenduaren':'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre').split(' ')[+m-1];
   return eu?(y?y+'ko ':'')+month+' '+Number(n)+'a':Number(n)+' de '+month+(y?' de '+y:'');
  }
  if(lastDay===undefined){
   selected=entries.find(e=>e.key===new URLSearchParams(location.search).get('dia'));
   manual=!!selected;
  }
  if(lastDay!==today&&!manual)selected=pick(entries.filter(e=>!topic||e.topic===topic),today);
  lastDay=today;
  const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
  const link=(text,url)=>{const a=el('a',text);a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}return a};
  const rows=()=>entries.filter(e=>!topic||e.topic===topic);
  const title=el('h2'),summary=el('p'),notice=el('p');
  notice.setAttribute('role','status');
  const years=entries.map(e=>Number(e.day.slice(0,4)));
  summary.textContent=entries.length+tr(' efemérides en el archivo',' efemeride artxiboan')+' · '+Math.min(...years)+'–'+Math.max(...years);
  // Use the same translated month names even on browsers without Basque ICU data.
  const dateLabel=display(today);
  const top=el('div','','egTop'),tools=el('div','','egTools'),bar=el('div','','egBar');
  const filter=el('select'),date=el('select'),now=el('button',tr('Hoy','Gaur'));
  filter.setAttribute('aria-label',tr('Tema','Gaia'));date.setAttribute('aria-label',tr('Elegir efeméride','Aukeratu efemeridea'));
  filter.add(new Option(tr('Todos los temas','Gai guztiak'),''));
  for(const key of Object.keys(topics))filter.add(new Option(label(key),key));
  filter.value=topic;
  const before=el('button','←'),after=el('button','→');
  before.setAttribute('aria-label',tr('Anterior','Aurrekoa'));after.setAttribute('aria-label',tr('Siguiente','Hurrengoa'));
  const panel=el('article');panel.setAttribute('aria-live','polite');
  function show(item,reason=''){
   const same=item.day.slice(5)===today;
   title.textContent=same?tr('Tal día como hoy en Vitoria','Gaurko egunez Gasteizen'):tr('Efemérides de Vitoria','Gasteizko efemerideak');
   const scope=topic?tr(' en este tema',' gai honetan'):'';
   let message='';
   if(!manual&&!same)message=tr('Hoy, '+dateLabel+', no hay efemérides'+scope+'. La próxima es del '+display(item.day)+'.',
     'Gaur ('+dateLabel+') ez dago efemeriderik'+scope+'. Hurrengoa, '+display(item.day)+'.');
   if(reason==='today')message=same?tr('Tal día como hoy · ','Gaurko egunez · ')+display(item.day):'✓ '+message;
   if(reason==='filter')message=tr('El filtro ha cambiado la selección. ','Iragazkiak hautaketa aldatu du. ')+display(item.day);
   notice.textContent=message;notice.hidden=!message;
   selected=item;
   if(location.hash==='#egunez'||location.hash===''&&location.search.includes('dia=')){
    const u=new URL(location.href);
    if(manual)u.searchParams.set('dia',item.key);else u.searchParams.delete('dia');
    history.replaceState(history.state,'',u);
   }
   const list=rows(),i=list.indexOf(item);
   date.replaceChildren(...list.map(r=>new Option((eu?r.day:r.day.split('-').reverse().join('.'))+' · '+r.title[lang],r.key)));
   date.value=item.key;before.disabled=after.disabled=list.length<2;
   const direct=new URL(location.pathname,location.origin);
   direct.search=new URLSearchParams({lang,dia:item.key});direct.hash='egunez';
   const share=el('button',tr('Copiar enlace','Kopiatu esteka'));
   share.onclick=async()=>{
    try{await navigator.clipboard.writeText(direct.href);share.textContent=tr('Copiado','Kopiatuta')}
    catch{const input=el('input');input.value=direct.href;input.readOnly=true;input.setAttribute('aria-label',share.textContent);share.replaceWith(input);input.select()}
   };
   if(item.record&&item.year){
    const fig=el('figure','','egRecord');
    fig.append(el('strong',item.day.slice(0,4)),el('figcaption',item.name),link(tr('Consultar la fuente','Iturria kontsultatu')+' ↗',item.url));
    const text=el('div','','egText'),actions=el('div','','egLinks');
    const stamp=item.day.slice(5)===today?tr('Tal día como hoy','Gaurko egunez'):manual?label(item.topic):tr('Próxima efeméride','Hurrengo efemeridea');
    const query=new URLSearchParams({lang,place:item.record,left:item.year,right:'2025',compare:'1'});
    actions.append(link(item.recordName[lang]+' →',tr('/es/fichas/','/eu/fitxak/')+item.record),
     link(tr('Comparar','Alderatu')+' · '+item.year+' / 2025','/atlas-02?'+query),share);
    text.append(el('small',stamp+' · '+display(item.day)),el('h3',item.title[lang]),el('p',item.body[lang]),actions);
    panel.replaceChildren(fig,text);return;
   }
   const s=Ehun.ordered.find(r=>r.id===item.story);
   const img=el('img');img.loading='lazy';Pictures.set(img,item.image||s.cover||s.aerial||'city/photos/'+s.photo+'.webp');
   img.alt=item.image?item.name+' · '+item.printed:s.alt[lang];
   const photo=link('',img.getAttribute('src'));photo.append(img,el('span',tr('Ampliar','Handitu')));
   const fig=el('figure');fig.append(photo,el('figcaption',item.printed?item.name+' · '+item.printed.split('-').reverse().join('.')+(eu?' · '+item.page+'. or.':' · p. '+item.page):s.date[lang]+' · '+creditText(s.credit,lang)));
   const text=el('div','','egText');
   const stamp=item.day.slice(5)===today?tr('Tal día como hoy','Gaurko egunez'):manual?label(item.topic):tr('Próxima efeméride','Hurrengo efemeridea');
   text.append(el('small',stamp+' · '+display(item.day)),el('h3',item.title[lang]),el('p',item.body[lang]));
   const actions=el('div','','egLinks');
   actions.append(link(s.name[lang]+' →',s.cover?'istorioak/'+s.id+'-'+lang+'.html':'#kaleak/'+s.id),link((item.printed?tr('Ver periódico','Ikusi egunkaria'):item.name)+' ↗',item.url));
   if(item.key==='verde')actions.prepend(link('Green Capital 2012 →','#bilduma/capital-verde'));
   if(item.key.startsWith('dato')||['ajuria','aranza','comer','fiesta'].includes(item.key)){
    const pair={ajuria:'aranza',aranza:'ajuria',dato19:'dato20',dato20:'dato22',dato22:'dato19',comer:'fiesta',fiesta:'comer'};
    const other=entries.find(x=>x.key===pair[item.key]);
    const compare=el('details');compare.append(el('summary',tr('Comparar con otro recorte','Alderatu beste pasarte batekin')));
    const pic=el('img');pic.alt=other.title[lang];pic.loading='lazy';pic.src=other.image;
    const source=link(other.name+' · '+display(other.printed)+' ↗',other.url);
    const expand=link('',other.image);expand.append(pic);
    compare.append(expand,source,el('p',other.body[lang]));text.append(compare);
   }
   if(!item.printed)text.append(el('small',tr('Sin ejemplar de prensa enlazado.','Ez dago egunkari-alerako estekarik.')));
   if(['ajuria','aranza'].includes(item.key))actions.append(link(tr('Ver las fábricas en el plano','Ikusi fabrikak planoan')+' →',tr('/es/memoria-fotografica','/eu/argazki-memoria')+'#arados'));
   actions.append(share);
   text.append(actions);panel.replaceChildren(fig,text);
  }
  filter.onchange=()=>{
   topic=filter.value;manual=true;
   const list=rows();
   if(list.includes(selected))show(selected);
   else show(pick(list,today),'filter');
  };
  date.onchange=()=>{manual=true;show(entries.find(e=>e.key===date.value))};
  now.onclick=()=>{manual=false;show(pick(rows(),today),'today')};
  for(const [b,step] of [[before,-1],[after,1]])b.onclick=()=>{manual=true;const r=rows();show(r[(r.indexOf(selected)+step+r.length)%r.length])};
  const clippings=entries.filter(e=>['ajuria','aranza','dato19','dato20','dato22','comer','fiesta'].includes(e.key));
  const cuts=el('button',tr('Comparar recortes','Alderatu pasarteak'));
  cuts.onclick=()=>{
   const match=clippings.find(e=>e===selected)||clippings.find(e=>!topic||topic===e.topic)||clippings[0];
   if(topic&&topic!==match.topic)topic=filter.value='';
   manual=true;show(match);
   const comparison=panel.querySelector('details');
   comparison.open=true;comparison.querySelector('summary').focus();
   comparison.scrollIntoView({block:'center'});
  };
  tools.append(filter,now);top.append(title,tools);bar.append(before,date,after);root.replaceChildren(top,summary,notice,bar,cuts,panel);show(selected);
 }
 return {render,pick,entries};
})();
