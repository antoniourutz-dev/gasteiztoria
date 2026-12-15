// The notebook uses the atlas's existing photographs, descriptions and grid.
const Notebooks = (() => {
  const sectionIds = ['koadernoak','atlasa','jauziak','historia','industria','siglo-xix','guerra','concejos','iturriak'];
  const places = ['zaramaga','ariznabarra','fabrica-michelin'];
  const years = ['1977-78','1984-85'];
  const label = year => year.replace('-', '–');
  const tr = (es, eu) => lang === 'eu' ? eu : es;
  let current = '', selected = 0, date = years[0], records, request;
  // Readers decide when an activity is finished. Opening it never marks it complete.
  const goals={
    'siglo-xix':['Lectura · ~8 min · Ordena tres cambios en la ciudad.','Irakurketa · ~8 min · Ordenatu hiriko hiru aldaketa.'],
    'guerra':['Fuentes · ~12 min · Distingue testimonio, documento e imagen posterior.','Iturriak · ~12 min · Bereizi lekukotasuna, agiria eta ondorengo irudia.'],
    'concejos':['Investigación · ~10 min · Identifica un concejo compartido y dos usos del agua.','Ikerketa · ~10 min · Identifikatu kontzeju partekatu bat eta uraren bi erabilera.'],
    atlasa:['Ruta · ~60 min · Compara el plano y las fotos de las tres paradas.','Ibilbidea · ~60 min · Alderatu plana eta hiru geldialdietako argazkiak.'],
    jauziak:['Índice · ~15 min · Identifica tres cambios en la forma de la ciudad.','Aurkibidea · ~15 min · Identifikatu hiru aldaketa hiriaren forman.'],
    historia:['Lectura · ~5 min · Descubre qué cambió con el fuero de 1181.','Irakurgaia · ~5 min · Ezagutu zer aldatu zen 1181eko foruarekin.'],
    industria:['Comparador · ~10 min · Contrasta las tres vistas aéreas de cada lugar.','Konparatzailea · ~10 min · Alderatu leku bakoitzeko hiru aireko ikuspegiak.']
  };
  const storageKey='gasteiztoria.notebooks.v1';
  let completed=new Set();
  try{
    const ids=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(Array.isArray(ids))completed=new Set(ids.filter(id=>Object.hasOwn(goals,id)));
  }catch{}
  function progress(){
    const count=completed.size+' / '+Object.keys(goals).length;
    $('notebookProgress').textContent=tr('Cuadernos completados · ','Amaitutako koadernoak · ')+count;
    for(const card of $('chaptersList').querySelectorAll('.chapterCard')){
      const id=card.hash.slice(1);
      if(!goals[id])continue;
      card.querySelector('.goal')?.remove();
      const note=el('small',{className:'goal',textContent:tr(...goals[id])});
      if(completed.has(id))note.prepend(tr('✓ Completado · ','✓ Amaituta · '));
      card.append(note);
    }
    const box=$('guideComplete');
    box.hidden=!Object.hasOwn(goals,current);
    if(box.hidden)return;
    const done=completed.has(current);
    const button=el('button',{type:'button','aria-pressed':String(done),
      textContent:done?tr('✓ Completado · Deshacer','✓ Amaituta · Desegin'):tr('Marcar como completado','Markatu amaitutzat')});
    button.onclick=()=>{
      if(done)completed.delete(current);else completed.add(current);
      try{localStorage.setItem(storageKey,JSON.stringify([...completed]))}catch{}
      progress();box.querySelector('button').focus({preventScroll:true});
    };
    box.replaceChildren(el('p',{textContent:tr(...goals[current])+' · '+count}),button);
  }
  const panel = $('industryPanel'), slider = $('industryReveal');
  const choices = (id,values,onSelect) => values.map((value,i) => {
    const button = el('button',{type:'button',onClick:()=>onSelect(value,i)});
    $(id).append(button);
    return button;
  });
  const placeButtons = choices('industryPlaces',places,(_,i)=>{
    selected = i; slider.value = 50; draw();
  });
  const yearButtons = choices('industryYears',years,value=>{
    date = value; draw();
  });
  const place = () => records.places[selected];

  // Same projected bounds and 5 × 5 grid as atlas-02. Keep one scale on both sides.
  function aerial(root,year,[u,v]) {
    const frame = [year,u,v].join('/');
    if (frame === root.dataset.frame) return;
    root.dataset.frame = frame;
    root.replaceChildren();
    const scale = 1.26;
    const x = u*5, y = v*5;
    for (let i=Math.floor(x-.5); i<=Math.floor(x+.5); i++) {
      for (let j=Math.floor(y-.5); j<=Math.floor(y+.5); j++) {
        const img = el('img',{src:'city/detail/'+year+'/'+i+'-'+j+'.webp',alt:''});
        img.style.left = 50+(i-x)*scale*100+'%';
        img.style.top = 50+(j-y)*scale*(12327.838/12690.422)*155+'%';
        img.style.width = 'calc('+scale*100+'% + 1px)';
        img.style.height = 'calc('+scale*(12327.838/12690.422)*155+'% + 1px)';
        img.onerror = () => {
          if (root.contains(img)) $('industryStatus').textContent = tr('Falta una imagen. Puedes abrir esta vista en el atlas.', 'Irudi bat falta da. Ireki ikuspegi hau atlasean.');
        };
        root.append(img);
      }
    }
  }
  function reveal() {
    const [u,v] = place().anchor;
    const lon = (-303568.25139325694+12690.42195043314*u)*180/Math.PI/6378137;
    const lat = Math.atan(Math.sinh((5295561.814012188-12327.838466134*v)/6378137))*180/Math.PI;
    const split = slider.valueAsNumber;
    slider.parentElement.style.setProperty('--split', split+'%');
    slider.setAttribute('aria-valuetext','1958 · '+split+'%, '+label(date)+' · '+(100-split)+'%');
    $('industryMap').href = 'atlas-02?'+new URLSearchParams({lang,compare:1,left:'1958',right:date,
      v:[lon.toFixed(6),lat.toFixed(6),15.45,0,0].join(','),split,layer:'industrial'});
  }
  slider.oninput = reveal;
  function draw() {
    const entry = place();
    placeButtons.forEach((b,i)=>{
      b.textContent = i===2 ? 'Michelin' : tVal(records.places[i].name);
      b.setAttribute('aria-pressed',String(i===selected));
    });
    yearButtons.forEach((b,i)=>{
      b.textContent = label(years[i]);
      b.setAttribute('aria-pressed',String(date===years[i]));
    });
    panel.hidden = false;
    $('industryStatus').textContent = '';
    $('industryYear').textContent = label(date);
    $('industryTitle').textContent = tVal(entry.name).split(' · ')[0];
    $('industryText').textContent = tVal(selected===2 ? entry.desc : entry.context);
    $('industryStory').hidden = selected!==0;
    $('industryStory').href = 'istorioak/zaramaga-'+lang+'.html';
    const sources = [entry.source,entry.source2].map(key=>records.sources[key]).filter(Boolean);
    $('industrySources').replaceChildren(...sources.map(([url,name])=>el('a',{href:url,textContent:tVal(name)+' ↗'})));
    aerial($('industryBefore'),'1958',entry.anchor);
    aerial($('industryAfter'),date,entry.anchor);
    reveal();
  }
  function load() {
    if (records) return draw();
    if (request) return;
    const status = $('industryStatus');
    status.textContent = tr('Cargando fotografías…','Argazkiak kargatzen…');
    request = fetch('city/history-layers.json?v=306',{signal:AbortSignal.timeout(15000)}).then(r=>r.json()).then(d=>{
      const phase = d.phases.find(p=>p.id==='industrial');
      records = {places:places.map(id=>phase.features.find(e=>e.id===id)), sources:d.sources};
      draw();
    }).catch(()=>{
      request = records = null;
      status.replaceChildren(el('button',{className:'actionLink',textContent:tr('Volver a cargar','Kargatu berriro'),onClick:load}));
    });
  }
  function show(dest) {
    const section = dest?.closest('[data-page="guide"] > section, [data-page="guide"] > article');
    current = sectionIds.includes(section?.id) ? section.id : 'koadernoak';
    for (const id of sectionIds) $(id).classList.toggle('openPage',id===current);
    const chapters = data.chapters || [], idx = chapters.findIndex(c=>c.href==='#'+current);
    $('guideBar').hidden = current==='koadernoak';
    $('guidePosition').textContent = idx<0 ? '' : chapters[idx].number+' / '+String(chapters.length).padStart(2,'0');
    const onward = $('guideNext');
    onward.hidden = idx<0;
    if (idx>=0) {
      const next = chapters[idx+1];
      const more = next ? tVal(next.title) : tr('Todos los cuadernos','Koaderno guztiak');
      const action = next ? tr('Siguiente cuaderno','Hurrengo koadernoa') : tr('Volver al índice','Itzuli aurkibidera');
      onward.replaceChildren(el('a',{href:next?.href||'#koadernoak'},[
        el('small',{textContent:action}), el('strong',{textContent:more+' →'})
      ]));
    }
    progress();
    if (current==='industria') load();
    return section;
  }
  function title() {
    return $(current)?.querySelector('h2')?.textContent || tr('Cuadernos','Koadernoak');
  }
  return {show,title};
})();
