(() => {
  'use strict';
  const form=document.getElementById('buscar-ficha');
  if (!form) return;
  const input=form.querySelector('input'), list=document.getElementById('place-hits');
  const status=document.getElementById('place-status'), index=document.getElementById('place-index');
  const localLinks=[...document.querySelectorAll('[data-lang-es-href]')].map(a=>[a,a.dataset.langEuHref || a.getAttribute('href')]);
  const lang = () => document.documentElement.lang === 'es' ? 'es' : 'eu';
  const base = () => lang()==='es' ? '/es/fichas' : '/eu/fitxak';
  const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const labels = {
    es:{hint:'Ej. Virgen Blanca', direct:'Coincidencia directa', related:'Menciones relacionadas', none:'No hay coincidencias. Prueba otro nombre o abre el índice de fichas.',
        busy:'Buscando en las fichas…', fail:'No se pudo cargar la búsqueda. Puedes abrir el índice de fichas.',
        empty:'Escribe el nombre o uso de un lugar.', some:n=>n===1?'1 ficha encontrada':`${n} fichas encontradas`},
    eu:{hint:'Adib. Dato kalea', direct:'Bat datorren lekua', related:'Lotutako aipamenak', none:'Ez dago emaitzarik. Saiatu beste izen batekin, edo ireki fitxen aurkibidea.',
        busy:'Fitxetan bilatzen…', fail:'Ezin izan da bilaketa kargatu. Fitxen aurkibidea ireki dezakezu.',
        empty:'Idatzi lekuaren izena edo erabilera.', some:n=>`Aurkitutako fitxak: ${n}`}
  };
  const panel=document.getElementById('place-results');
  let recordsPromise, streetPromise, sequence=0, searched=false;
  async function search() {
    const ticket=++sequence, l=lang(), messages=labels[l], q=norm(input.value), words=q.split(' ');
    const meaningful=words.filter(x=>!['calle','plaza','kalea','kale','de','del','la','el','los','las','parque','parkea'].includes(x));
    const terms=meaningful.length?meaningful:words;
    panel.hidden=false; panel.scrollTop=0; panel.classList.remove('unavailable');
    list.replaceChildren(); list.hidden=true; status.hidden=false;
    if (!q) { status.textContent=messages.empty; return; }
    status.textContent=messages.busy;
    try {
      recordsPromise ||= fetch('/record-search.json').then(r=>{
        if (!r.ok) throw new Error('Public index unavailable');
        return r.json();
      }).catch(e=>{recordsPromise=null;throw e;});
      streetPromise ||= fetch('/city/places.json').then(r=>{
        if(!r.ok)throw Error('Street index unavailable');
        return r.json();
      }).catch(()=>{streetPromise=null;return [];});
      const [rows,allPlaces]=await Promise.all([recordsPromise,streetPromise]);
      if (ticket!==sequence) return;
      const hits = rows.map(r=>{
        const local=norm(r.name[l]), other=norm(r.name[l==='es'?'eu':'es']), slug=norm(r.id);
        const title=`${local} ${other} ${slug}`, text=norm(Object.values(r.summary).join(' ')+' '+Object.values(r.context).join(' '));
        let score=0;
        if (q===local) score=9; else if (q===other||q===slug) score=8;
        else if (local.startsWith(q)) score=7; else if (title.includes(q)) score=6;
        else if (terms.every(x=>title.includes(x))) score=5;
        else if (terms.every(x=>title.includes(x)||text.includes(x))) score=2;
        return [r,score];
      }).filter(([,score])=>score>0).sort((a,b)=>b[1]-a[1]||a[0].name[l].localeCompare(b[0].name[l],l));
      status.textContent=hits.length?messages.some(hits.length):messages.none;
      const oldNames=GasteizSearch.streets(q).slice(0,4);
      if(oldNames.length){
        status.textContent=l==='es'?'Callejero histórico':'Kale-izendegi historikoa';
        for(const row of oldNames){
          const li=document.createElement('li'),a=document.createElement('a'),period=document.createElement('small');
          a.href=(l==='es'?'/es/callejero-historico':'/eu/kale-izendegi-historikoa')+'#'+row.place;
          a.textContent=row.label[l];period.textContent=row.period[l];
          li.append(a,period);list.append(li);
        }
      }
      let category='';
      for (const [r,score] of hits.slice(0,5)) {
        const li=document.createElement('li'), a=document.createElement('a');
        const group=score>=5?messages.direct:messages.related;
        if(group!==category) {
          category=group;
          const heading=document.createElement('strong');
          heading.textContent=category;
          li.append(heading);
        }
        a.href=base()+'/'+encodeURIComponent(r.id);
        a.textContent=r.name[l]; li.append(a);
        if (r.period[l]) { const small=document.createElement('small');small.textContent=r.period[l];li.append(small); }
        if (!list.childElementCount) {
          const preview=document.createElement('p');
          preview.textContent=r.summary[l];
          li.append(preview);
        }
        const map=document.createElement('a');
        map.className='hit-map';
        map.href='/atlas-02?'+new URLSearchParams({lang:l,place:r.id});
        map.textContent=l==='es'?'Ver en el mapa →':'Ikusi mapan →';
        map.setAttribute('aria-label',map.textContent+' '+r.name[l]);
        li.append(map);
        list.append(li);
      }
      // A street can have historic map coverage even without a dedicated article.
      const streets=GasteizSearch.search({text:q,lang:l,allPlaces,scope:'street',locate:p=>p}).slice(0,3);
      if(streets.length){
        if(!hits.length&&!oldNames.length)status.textContent=l==='es'?'Compara esta zona en diferentes años.':'Alderatu inguru hau hainbat urtetan.';
        const entry=document.createElement('li');
        entry.className='street-comparison';
        const title=document.createElement('b');
        title.textContent=l==='es'?'Antes y ahora · Vistas aéreas':'Lehen eta orain · Aireko irudiak';
        entry.append(title);
        for(const hit of streets){
          const [,,u,v]=hit.pick();
          const a=document.createElement('a');
          a.href='/esquina?'+new URLSearchParams({lang:l,u,v,name:hit.label});
          a.textContent=hit.label+' →';
          entry.append(a);
        }
        if(oldNames.length)list.children[oldNames.length-1].after(entry);
        else if(!hits.length||hits[0][1]<5)list.prepend(entry);
        else list.firstChild.after(entry);
      }
      const matches=Ehun.ordered.map(entry=>{
        const title=norm(Object.values(entry.title).join(' '));
        const meta=norm([entry.searchLabels||'',...Object.values(entry.name),...(entry.aliases||[])].join(' '));
        const body=norm([entry.lead,entry.body,entry.end].filter(Boolean).flatMap(Object.values).join(' '));
        const score=title.includes(q)?3:terms.every(t=>title.includes(t)||meta.includes(t))?2:
          terms.every(t=>title.includes(t)||meta.includes(t)||body.includes(t))?1:0;
        return {entry,score};
      }).filter(m=>m.score).sort((a,b)=>b.score-a.score);
      if(matches.length){
        const li=document.createElement('li'),heading=document.createElement('b');
        li.className='story-matches';
        heading.textContent=(l==='es'?'Historias':'Istorioak')+' · '+matches.length;
        li.append(heading);
        for(const {entry} of matches.slice(0,3)){
          const a=document.createElement('a');
          a.textContent=entry.title[l]+'\u00a0→';
          a.href=entry.cover?'/istorioak/'+entry.id+'-'+l:(l==='es'?'/es/historias/':'/eu/istorioak/')+entry.id;
          li.append(a);
        }
        if(oldNames.length)list.children[oldNames.length-1].after(li);
        else if(!hits.length||hits[0][1]<5)list.prepend(li);else list.firstChild.after(li);
        if(!hits.length&&!oldNames.length)status.textContent=l==='es'?'Historias encontradas':'Aurkitutako istorioak';
      }
      index.href=base()+(list.childElementCount?'?'+new URLSearchParams({q:input.value,kind:'all'}):'');
      list.hidden=!list.childElementCount;
    } catch { if (ticket===sequence) { status.textContent=messages.fail; panel.classList.add('unavailable'); } }
  }
  function applyLanguage(){
    for(const [a,eu] of localLinks) a.href=lang()==='es'?a.dataset.langEsHref:eu;
    const dest=base();
    form.action=dest;index.href=dest;input.placeholder=labels[lang()].hint;
    if(searched) search();
  }
  let timer;
  function dismiss(){ clearTimeout(timer); ++sequence; searched=false; panel.hidden=true; }
  input.addEventListener('input',()=>{
    dismiss();
    if(norm(input.value).length>=3) timer=setTimeout(()=>{searched=true;search();},180);
  });
  document.addEventListener('click',e=>{if(!form.contains(e.target))dismiss();});

  input.addEventListener('focus',()=>{if(panel.hidden&&norm(input.value).length>=3){searched=true;search();}});
  form.addEventListener('keydown',e=>{
    if(!panel.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
      const links=[input,...list.querySelectorAll('a'),index];
      const i=links.indexOf(document.activeElement);
      if(i>=0){e.preventDefault();links[(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();}
    }
    if(e.key==='Escape'&&!panel.hidden){e.preventDefault(); input.focus(); dismiss();}
  });
  form.addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);searched=true;search();});
  new MutationObserver(applyLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  applyLanguage();
})();
