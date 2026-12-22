(()=>{
 'use strict';
 const root=document.getElementById('discover');
 if(!root)return;
 const lang=document.documentElement.lang,es=lang==='es',t=(a,b)=>es?a:b;
 const norm=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const el=(name,label='',cls='')=>{const n=document.createElement(name);n.textContent=label;n.className=cls;return n;};
 async function mount(){
  const response=await fetch('/discover.json');
  if(!response.ok)return;
  const {rows,topics,eras}=await response.json();
  if(!rows.length)return;
  const defaults=root.dataset.kind,params=new URLSearchParams(location.search);
  const title=document.querySelector('#content>h1');
  const controls=el('div','','find-controls');
  const search=el('input');search.type='search';search.maxLength=100;search.id='find-query';
  search.placeholder=t('Ej. Errekaleor, aguadores','Adib. Errekaleor, urketariak');
  search.setAttribute('aria-label',t('Buscar en ambos idiomas','Bilatu bi hizkuntzetan'));
  search.value=(params.get('q')||'').slice(0,100);
  const options=(id,label,pairs,placeholder)=>{
   const box=el('label',label),sel=el('select');sel.id='find-'+id;
   if(placeholder)sel.add(new Option(placeholder,''));
   for(const [k,name] of pairs)sel.add(new Option(name,k));
   const initial=params.get(id)||(id==='kind'?defaults:'');
   if([...sel.options].some(o=>o.value===initial))sel.value=initial;
   box.append(sel);controls.append(box);return sel;
  };
  const names=o=>Object.entries(o).map(([v,n])=>[v,n[lang]]);
  const sortNames=(a,b)=>a[1].localeCompare(b[1],lang);
  const areas=new Map(rows.filter(r=>r.area).map(r=>[r.area.es,r.area[lang]]));
  const types=[['all',t('Fichas e historias','Fitxak eta istorioak')],['record',t('Fichas','Fitxak')],['story',t('Historias','Istorioak')]];
  const kind=options('kind',t('Contenido','Edukia'),[['all',t('Todo','Dena')],...types.slice(1)]);
  const area=options('area',t('Barrio o pueblo','Auzoa edo herria'),[...areas].sort(sortNames),t('Todos','Denak'));
  const topic=options('topic',t('Tema','Gaia'),names(topics).sort(sortNames),t('Todos','Denak'));
  const era=options('era',t('Época principal','Garai nagusia'),names(eras),t('Todas','Denak'));
  const photo=el('input');photo.type='checkbox';photo.checked=params.get('photo')==='1';photo.id='find-photo';
  const label=el('label',t('Con fotografía de archivo','Artxiboko argazkiekin'));label.prepend(photo);
  const clear=el('button',t('Limpiar filtros','Garbitu iragazkiak'));
  const bar=el('div','','find-bar');bar.append(label,clear);
  const count=el('p','','find-count');count.setAttribute('role','status');
  const results=el('ul','','find-list');
  const more=el('button',t('Ver más resultados','Ikusi emaitza gehiago'),'find-more');
  const panel=el('div','','find-panel');panel.append(search,controls,bar);
  const tips=el('p',t('Busca en castellano o en euskera. Los lugares se agrupan por su ubicación actual.','Bilatu euskaraz edo gaztelaniaz. Lekuak gaur egungo kokapenaren arabera sailkatu ditugu.'),'find-info');
  root.append(tips,panel,count,results,more);
  for(const row of rows){
   row.head=norm(Object.values(row.title).join(' ')+' '+row.id);
   row.index=row.head+' '+row.labels+' '+row.body;
  }
  let matches=[],shown=0;
  function nextPage(focus=false){
   const start=shown;
   for(const row of matches.slice(start,start+12)){
    const li=el('li'),a=el('a'),caption=el('span'),isPlace=row.kind==='record';
    a.href=row.kind==='album'?'/istorioak/'+row.id+'-'+lang:
     (isPlace?t('/es/fichas/','/eu/fitxak/'):t('/es/historias/','/eu/istorioak/'))+row.id;
    if(row.image){
     const img=el('img');img.src='/'+row.image;img.loading='lazy';img.alt='';img.width=110;img.height=88;a.append(img);
    }
    const meta=[isPlace?t('Ficha','Fitxa'):t('Historia','Istorioa'),row.area?.[lang]].filter(Boolean).join(' · ');
    caption.append(el('small',meta),el('strong',row.title[lang]),el('span',row.period[lang]));
    a.append(caption);li.append(a);results.append(li);shown++;
   }
   more.hidden=shown>=matches.length;
   if(focus)results.children[start]?.firstChild.focus();
  }
  function render(){
   const q=norm(search.value),raw=q.split(' ').filter(Boolean);
   const main=raw.filter(w=>!['el','la','de','del','los','las','calle','kalea','plaza','kale','y','eta'].includes(w));
   const terms=main.length?main:raw;
   const ranking=row=>!q?0:row.head.includes(q)?3:terms.every(w=>row.head.includes(w))?2:terms.every(w=>row.labels.includes(w))?1:0;
   matches=rows.filter(r=>(kind.value==='all'||(kind.value==='record')===(r.kind==='record'))&&
    (!area.value||area.value===r.area?.es)&&(!topic.value||r.topics.includes(topic.value))&&(!era.value||era.value===r.era)&&
    (!photo.checked||r.image)&&terms.every(w=>r.index.includes(w))).sort((a,b)=>ranking(b)-ranking(a));
   count.textContent=matches.length?t(matches.length+(matches.length===1?' resultado':' resultados'),matches.length+' emaitza'):
     t('No hay resultados. Prueba con menos filtros o busca otro nombre.','Ez dago emaitzarik. Kendu iragazkiren bat edo bilatu beste izen bat.');
   shown=0;results.replaceChildren();nextPage();
   title.textContent=types.find(([id])=>id===kind.value)[1]+(kind.value==='record'?t(' históricas',''):'');
   if(kind.value==='record'&&!es)title.textContent='Historia fitxak';
   for(const select of controls.querySelectorAll('select'))select.title=select.selectedOptions[0].text;
   const url=new URL(location.href);
   for(const [name,value] of Object.entries({q:search.value.trim(),area:area.value,topic:topic.value,era:era.value,photo:photo.checked?'1':'',kind:kind.value===defaults?'':kind.value})){
    if(value)url.searchParams.set(name,value);else url.searchParams.delete(name);
   }
   if(location.href!==url.href)history.replaceState(history.state,'',url);
   const other=document.querySelector('.record-actions .switch');
   if(other)other.search=url.search;
  }
  more.onclick=()=>nextPage(true);
  search.oninput=render;controls.onchange=render;photo.onchange=render;
  clear.onclick=()=>{search.value=area.value=topic.value=era.value='';photo.checked=false;kind.value=defaults;render();search.focus();};
  render();
  root.hidden=false;
  root.parentElement.classList.add('discover-ready');
 }
 mount().catch(()=>{root.hidden=true;});
})();
