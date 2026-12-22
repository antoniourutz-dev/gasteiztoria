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
    es:{hint:'Ej. Nevera Olave', direct:'Coincidencia directa', related:'Menciones relacionadas', none:'No hay coincidencias. Prueba otro nombre o abre el índice de fichas.',
        busy:'Buscando en las fichas…', fail:'No se pudo cargar la búsqueda. Puedes abrir el índice de fichas.',
        empty:'Escribe el nombre o uso de un lugar.', some:n=>n===1?'1 ficha encontrada':`${n} fichas encontradas`},
    eu:{hint:'Olabe elur-zuloa', direct:'Bat datorren lekua', related:'Lotutako aipamenak', none:'Ez dago emaitzarik. Saiatu beste izen batekin, edo ireki fitxen aurkibidea.',
        busy:'Fitxetan bilatzen…', fail:'Ezin izan da bilaketa kargatu. Fitxen aurkibidea ireki dezakezu.',
        empty:'Idatzi lekuaren izena edo erabilera.', some:n=>`Aurkitutako fitxak: ${n}`}
  };
  const panel=document.getElementById('place-results');
  let recordsPromise, sequence=0, searched=false;
  async function search() {
    const ticket=++sequence, l=lang(), messages=labels[l], q=norm(input.value), terms=q.split(' ');
    panel.hidden=false; panel.classList.remove('unavailable');
    list.replaceChildren(); list.hidden=true; status.hidden=false;
    if (!q) { status.textContent=messages.empty; return; }
    status.textContent=messages.busy;
    try {
      recordsPromise ||= fetch('/record-search.json').then(r=>{
        if (!r.ok) throw new Error('Public index unavailable');
        return r.json();
      }).catch(e=>{recordsPromise=null;throw e;});
      const rows=await recordsPromise;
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
      let category='';
      for (const [r,score] of hits.slice(0,8)) {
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
        list.append(li);
      }
      list.hidden=!hits.length;
    } catch { if (ticket===sequence) { status.textContent=messages.fail; panel.classList.add('unavailable'); } }
  }
  function applyLanguage(){
    for(const [a,eu] of localLinks) a.href=lang()==='es'?a.dataset.langEsHref:eu;
    const dest=base();
    form.action=dest;index.href=dest;input.placeholder=labels[lang()].hint;
    if(searched) search();
  }
  function dismiss(){ ++sequence; searched=false; panel.hidden=true; }
  input.addEventListener('input',dismiss);
  form.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){e.preventDefault(); dismiss(); input.focus();}
  });
  form.addEventListener('submit',e=>{e.preventDefault();searched=true;search();});
  new MutationObserver(applyLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  applyLanguage();
})();
