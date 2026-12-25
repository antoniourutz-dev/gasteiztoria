// Coordinates are percentages of each unmodified archive print.
const Museum = (() => {
  const closeups = {
    'fournier-revisado-5063':[34,78,'La primera mesa','Lehen mahaia','Desde el puesto vacío, sigue las filas de mesas hasta las ventanas del fondo. La sala de revisado se entiende mejor desde el sitio de una trabajadora.','Hutsik dagoen lanpostutik, jarraitu mahai ilarei atzeko leihoetaraino. Langile baten lekutik hobeto ulertzen da kartak berrikusteko aretoa.'],
    'general-loma-1974-99462':[95,46,'Las letras de Kolkay','Kolkayren letrak','Lee de arriba abajo el rótulo de la derecha. Si recortáramos apenas un dedo del borde, perderíamos una juguetería.','Irakurri eskuineko errotulua goitik behera. Ertzari hatz bat kenduta, jostailu denda bat galduko genuke.'],
    'plaza-nueva-mercado-1970':[37,93,'Un nombre en el cesto','Izen bat saskian','Entre dos listones de madera se lee «Francisco». Por encima del nombre asoman los dos platos de la balanza.','Zurezko oholen artean «Francisco» irakur daiteke. Izenaren gainetik balantzaren bi platerak ageri dira.'],
    'santa-maria-mercado-navidad-1985':[44,83,'A los pies de la catedral','Katedralaren oinetan','Empieza por las cajas del suelo. A medida que sube la mirada, las verduras dan paso a la verja y a los arcos de Santa María.','Hasi lurreko kutxetatik. Begirada altxatu ahala, barazkien gainetik Santa Mariako burdin hesia eta arkuak agertzen dira.'],
    'lasarte-anunciacion-montaje-56698':[50,51,'Una costura en la piedra','Jostura bat harrian','La línea del centro une dos fotografías. Sigue las juntas de la pared de una figura a otra para descubrir el montaje.','Erdiko marrak bi argazki elkartzen ditu. Jarraitu hormako junturei irudi batetik bestera, muntaketa aurkitzeko.'],
    'lasarte-portada-tardia-49302':[50,24,'Tres arcos dentro de un arco','Hiru arku, arku baten barruan','Cuenta las curvas que se repiten sobre la puerta. Al acercarte se aprecia cómo cada una deja una línea distinta de sombra.','Zenbatu atearen gainean errepikatzen diren kurbak. Gertutik ikusiko duzu bakoitzak itzal lerro desberdina uzten duela.'],
    'ihurre-retablo-coronacion-67888':[51,93,'La escena lleva título','Eszenak izenburua du','Bajo los pies de las dos figuras hay una cartela. Antes de que el archivo le pusiera título a la fotografía, la talla ya tenía el suyo.','Bi irudien oinetan idazkun bat dago. Artxiboak argazkiari izena jarri aurretik ere, tailuak bazuen berea.'],
    'abetxuko-san-miguel-ventana-70265':[27,26,'Donde arranca el arco','Arkua hasten den tokian','Justo a la altura donde el arco empieza a curvarse, una banda de hojas talladas recorre la piedra.','Arkua okertzen hasten den parean, hosto zizelkatuen zerrenda batek harria zeharkatzen du.'],
    'armentia-monumento-san-prudencio-63377':[46,72,'Un horizonte entre árboles','Zuhaitz arteko zerumuga','Mira más allá del templete. El archivo invita a buscar los campanarios de Vitoria en la estrecha franja del horizonte.','Begiratu tenpletetik harago. Artxiboak Gasteizko kanpandorreak zerumugako zerrenda estuan bilatzera gonbidatzen gaitu.'],
    'armentia-casa-santo-58085':[52,23,'Sobre la puerta','Atearen gainean','Entre las dos columnas, la fachada reserva un hueco al busto de San Prudencio. Búscalo en el eje de la entrada.','Bi zutabeen artean, fatxadak hutsune bat gorde dio San Prudentzioren bustoari. Bilatu sarreraren ardatzean.'],
    'otxanda-museo-1986-05313':[49,53,'El día de la apertura','Irekiera eguna','Detente en los balcones con banderas. Era el 18 de mayo de 1986 y la torre abría sus puertas como Museo de Ciencias Naturales.','Gelditu banderak dituzten balkoietan. 1986ko maiatzaren 18a zen eta dorreak Natura Zientzien Museo gisa ireki zituen ateak.'],
    'augustin-bellas-artes-1951-25385':[38,52,'La entrada entre dos sombras','Sarrera bi itzalen artean','Sigue el borde curvo del jardín hasta las escaleras. En 1951 el camino de una antigua casa particular ya conducía a un museo.','Jarraitu lorategiaren ertz biribilari eskaileretaraino. 1951n etxe partikular bateko bideak museo batera zeraman.']
  };
  const stories=cityStories.filter(s=>s.exhibit);
  const pictures=Object.keys(closeups);
  function mount({by,make,link,icon,tr,atlas,storyURL,photoSrc,photoHash,getPhoto,getFeature,getHistory,swipe}){
    let position=0,zoomed=false,opened=false;
    const frame=by('inspectPrint'),image=by('displayPrint'),bar=by('contactSheet');
    const pad=n=>String(n).padStart(2,'0');
    function inspect(on){
      zoomed=on;
      const label=on?tr('Ver completa','Ikusi osorik'):tr('Ver detalle','Xehetasuna ikusi');
      frame.classList.toggle('zoomed',on);
      by('inspectButton').setAttribute('aria-pressed',String(on));
      by('inspectButton').querySelector('span').textContent=label;
    }
    function select(i,change=true){
      position=(i+pictures.length)%pictures.length;
      const id=pictures[position],p=getPhoto(id);
      if(!p)return;
      if(change)history.replaceState(history.state,'','#erakusketa/'+id);
      const story=stories.find(s=>s.exhibit.includes(id));
      const [x,y,es,eu,note,oharra]=closeups[id];
      image.style.transformOrigin=x+'% '+y+'%';
      image.alt=p.caption[lang];
      if(image.getAttribute('src')!==photoSrc(id))image.src=photoSrc(id);
      inspect(change?false:zoomed);
      const index=story.exhibit.indexOf(id);
      by('openPrint').href=photoHash(id);
      by('printNumber').textContent=pad(position+1)+' / '+pad(pictures.length);
      const metadata=make('p',p.date[lang],'printDate'),credit=make('p','','printCredit');
      credit.append(creditText(p.author,lang)+' · ',link('https://photo.araba.eus/s/photoaraba/item/'+p.archive,'Photo Araba ↗'),' · ',
        link('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0'));
      by('wallLabel').replaceChildren(metadata,make('h3',tr(es,eu)),make('p',tr(note,oharra)),credit);
      const read=link(storyURL(story)+(index?'?photo='+index:''),tr('Leer la historia','Irakurri istorioa')+' →');
      read.className='actionLink';
      by('printLinks').replaceChildren(read,link(atlas({place:'foto/'+id,layer:'photos'}),tr('Ver en el atlas','Ikusi atlasean')),
        Bookmarks.button('photo/'+id,lang,p.title[lang],true));
      [...bar.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===position)));
      const active=bar.children[position];
      if(active)bar.scrollLeft=active.offsetLeft-(bar.clientWidth-active.offsetWidth)/2;
    }
    function show(hash,failed){
      const missing=pictures.some(id=>!getPhoto(id));
      by('showcase').classList.toggle('loading',missing);
      if(missing){
        by('wallLabel').textContent=failed?tr('No se pudieron cargar las fotos.','Ezin izan dira argazkiak kargatu.'):tr('Cargando fotografías…','Argazkiak kargatzen…');
        if(failed||getPhoto(pictures[0])){
          const retry=make('button',tr('Reintentar','Saiatu berriro'));
          retry.onclick=()=>location.reload();by('wallLabel').append(retry);
        }
        return;
      }
      const requested=pictures.indexOf(hash.split('/')[1]);
      if(requested!==position)zoomed=false;
      if(!opened){
        bar.replaceChildren(...pictures.map((id,i)=>{
          const btn=make('button'),img=make('img');
          img.alt='';img.loading='lazy';Pictures.set(img,photoSrc(id),'120px');
          btn.append(img);btn.onclick=()=>select(i);
          return btn;
        }));
        opened=true;
      }
      [...bar.children].forEach((btn,i)=>{
        const title=getPhoto(pictures[i]).title[lang];
        btn.title=title;btn.setAttribute('aria-label',pad(i+1)+' · '+title);
      });
      by('showStories').replaceChildren(...stories.map((s,i)=>{
        const row=link(storyURL(s)),img=make('img'),copy=make('div'),arr=make('i');
        img.alt='';img.loading='lazy';Pictures.set(img,s.cover,'240px');arr.innerHTML=icon('arrow');
        copy.append(make('small',pad(i+1)+' · '+s.name[lang]),make('strong',s.title[lang]));
        row.append(img,copy,arr);return row;
      }));
      select(Math.max(0,requested),false);
    }
    function step(n){select(position+n)}
    by('prevPrint').onclick=()=>step(-1);
    by('nextPrint').onclick=()=>step(1);
    by('inspectButton').onclick=()=>inspect(!zoomed);
    by('erakusketa').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
      if(bar.contains(e.target))bar.children[position].focus({preventScroll:true});
    });
    swipe(frame,step);
    const input=by('recordText'),scope=by('recordScope'),group=by('recordGroup'),list=by('recordList');
    const fresh=accessions.flatMap(s=>s.places);
    let data,entries,selectedGroup='',scopeId='new';
    function recordGroups(){
      if(scopeId==='new')return accessions;
      if(scopeId==='all')return data.phases;
      const labels={rural:['Patrimonio rural y concejos','Landa ondarea eta kontzejuak'],sitios:['Otros lugares','Beste lekuak'],iglesias:['Iglesias','Elizak'],palacios:['Palacios','Jauregiak'],
        plazas:['Plazas','Plazak'],calles:['Calles','Kaleak'],barrios:['Barrios','Auzoak']};
      const categories=new Map();
      for(const item of entries.values()){
        const key=Rural.heritage.has(item.id)?'rural':item.category;
        if(!categories.has(key)){
          const [es,eu]=labels[key]||[key,key];
          categories.set(key,{name:{es,eu},desc:{es:'Todas las etapas',eu:'Garai guztiak'},places:[]});
        }
        categories.get(key).places.push(item.id);
      }
      return [...categories.values()];
    }
    function fill(reset=false){
      const groups=recordGroups();
      scope.replaceChildren(new Option(tr('Nuevas fichas','Fitxa berriak')+' · '+fresh.length,'new'),
        new Option(tr('Colección completa','Bilduma osoa')+' · '+entries.size,'all'),
        new Option(tr('Por temas','Gaika')+' · '+entries.size,'topics'));
      scope.value=scopeId;
      group.replaceChildren(new Option(scopeId!=='all'?tr('Todos los temas','Gai guztiak'):tr('Todas las etapas','Garai guztiak'),''));
      groups.forEach((g,i)=>group.add(new Option(g.name[lang]+' · '+(g.places||g.features).length,String(i))));
      group.value=selectedGroup;
      render(reset);
    }
    function record(item,terms){
      const d=make('details'),summary=make('summary'),text=make('div');
      text.append(make('strong',item.name[lang]),make('small',item.period[lang]));
      if(terms.length&&!terms.every(w=>GasteizSearch.clean(item.name[lang]).includes(w))){
        // Show a short excerpt, including hits found only in the other language.
        const fields=[item.name,item.period,item.desc,item.context,item.look];
        const values=[lang,lang==='eu'?'es':'eu'].flatMap(l=>fields.map(f=>f[l]));
        const term=terms.find(w=>!GasteizSearch.clean(item.name[lang]).includes(w));
        const value=values.find(v=>GasteizSearch.clean(v).includes(term));
        if(value){
          const words=value.split(/(\s+)/);
          const i=words.findIndex(w=>GasteizSearch.clean(w).includes(term));
          if(i>=0){
            const hint=make('small');
            hint.append(i>7?'… ':'',words.slice(Math.max(0,i-7),i).join(''),make('mark',words[i]),
              words.slice(i+1,i+10).join(''),i+10<words.length?'…':'');
            text.append(hint);
          }
        }
      }
      summary.append(text);d.append(summary);d.dataset.record=item.id;
      const build=()=>{
        if(d.children.length>1)return;
        const body=make('div','','recordBody');
        if(item.history){
          item.history[lang].forEach((paragraph,i)=>{
            if(item.chapter&&i===item.history[lang].length-1)body.append(make('h3',item.chapter[lang]));
            body.append(make('p',paragraph,'historyText'));
          });
          body.append(make('small',tr('Mapa y fotografía · ','Mapa eta argazkia · ')+item.note[lang],'mapNote'));
        }else body.append(make('p',item.desc[lang]),make('p',item.context[lang]));
        body.append(make('p',item.look[lang],'tip'));
        if(item.gallery)for(const p of item.gallery)body.append(readingPlate(p,lang));
        else if(getFeature(item.id)){
          const photo=getFeature(item.id),a=link(photoHash(photo.id)),img=make('img');
          img.loading='lazy';Pictures.set(img,photoSrc(photo.id),'(max-width:700px) 92vw, 560px');img.alt=photo.caption[lang];
          a.append(img,make('small',photo.title[lang]+' · '+photo.date[lang]+' · '+creditText(photo.author,lang)+' · Photo Araba · '+photo.ref+' · CC BY-NC-SA 4.0'));
          body.append(a);
        }
        for(const ref of item.visualRefs||[])body.append(link(ref.url,tr('Ver en el archivo de origen','Ikusi jatorrizko artxiboan')+' · '+ref.title[lang]+' ↗'));
        const actions=make('div','','recordActions');
        const map=link(atlas({place:item.id,layer:'heritage'}),tr('Ver en el atlas','Ikusi atlasean')+' →');
        map.className='actionLink';actions.append(map);
        const url=new URL(window.GTRecords?.path(lang,item.id)||'/?lang='+lang+'#bilduma/'+item.id,location.origin);
        const full=link(url.pathname+url.search+url.hash,tr('Abrir ficha completa','Ireki fitxa osoa')+' →');
        full.addEventListener('click',event=>{
          if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
          history.replaceState({...history.state,catalogueReturn:{
            scopeId,selectedGroup,text:input.value,id:item.id
          }},'');
        });
        actions.append(full);
        const copy=make('button',tr('Copiar enlace','Kopiatu esteka'));
        copy.onclick=async()=>{
          try{await navigator.clipboard.writeText(url.href);copy.textContent=tr('Enlace copiado','Esteka kopiatuta')}
          catch{
            const field=make('input');field.value=url.href;field.readOnly=true;
            field.setAttribute('aria-label',copy.textContent);copy.replaceWith(field);field.select();
          }
        };
        actions.append(copy);
        if(navigator.share){
          const share=make('button',tr('Compartir','Partekatu'));
          share.onclick=async()=>{
            try{await navigator.share({url:url.href,title:item.name[lang]})}
            catch(err){if(err.name!=='AbortError')copy.focus()}
          };
          actions.append(share);
        }
        for(const id of ({salburua:['capital-verde'],'anillo-verde':['capital-verde'],'capital-verde':['salburua','anillo-verde']})[item.id]||[]){
          actions.append(link('#bilduma/'+id,entries.get(id).name[lang]+' →'));
        }
        if(item.id==='iglesia-san-cristobal-1935')actions.append(link('#kaleak/vg-guerra-civil',
          tr('Contexto de la ciudad en 1936','Hiria 1936an')+' →'));
        const readings=Ehun.ordered.filter(s=>s.places?.includes(item.id)||s.place===item.id);
        for(const reading of readings)actions.append(link(storyURL(reading),reading.title[lang]+' →'));
        for(const walk of walks.filter(w=>w.stops.some(step=>step[0]===item.id))){
          actions.append(link(atlas({place:item.id,walk:walk.id}),tr('Paseo','Ibilaldia')+' · '+walk.name[lang]+' →'));
        }
        body.append(actions);
        const refs=make('div','','references');
        refs.append(link('?lang='+lang+'&ref='+item.id+'#bibliografia',tr('Consultar fuentes','Kontsultatu iturriak')+' →'));
        body.append(refs);d.append(body);
      };
      d.ontoggle=()=>{if(d.open)build()};
      return d;
    }
    function render(reset=false){
      const q=GasteizSearch.clean(input.value).split(' ').filter(Boolean);
      const groups=recordGroups();
      const open=new Set(reset?[]:[...list.querySelectorAll('details[open]')].map(e=>e.dataset.record));
      const fragment=document.createDocumentFragment();
      let count=0;
      groups.forEach((g,i)=>{
        if(selectedGroup!==''&&String(i)!==selectedGroup)return;
        const rows=(g.places||g.features.map(f=>f.id)).map(id=>entries.get(id)).filter(e=>e&&q.every(w=>e.text.includes(w)));
        if(!rows.length)return;
        count+=rows.length;
        const section=make('section','','recordSection'),aside=make('div','','topicCard'),items=make('div');
        if(g.image){
          const image=make('img');image.alt='';image.loading='lazy';Pictures.set(image,photoSrc(g.image));
          const a=link(photoHash(g.image));a.setAttribute('aria-label',getPhoto(g.image)?.title[lang]||g.name[lang]);a.append(image);aside.append(a);
          const p=getPhoto(g.image);
          if(p)aside.append(make('small',tr('Imagen del tema','Gaiaren irudia')+' · '+creditText(p.author,lang)+' · Photo Araba · '+p.ref+' · CC BY-NC-SA 4.0'));
        }
        aside.append(make('small',pad(i+1)+' / '+pad(groups.length)),make('h3',g.name[lang]),make('p',(g.intro||g.desc)[lang]));
        for(const e of rows){const row=record(e,q);row.open=open.has(e.id);items.append(row)}
        section.append(aside,items);fragment.append(section);
      });
      by('recordCount').textContent=count+tr(count===1?' ficha':' fichas',' fitxa');
      list.replaceChildren(fragment);
      if(!count)list.append(make('p',tr('Sin coincidencias. Prueba con otra palabra o amplía la colección.','Ez dago emaitzarik. Saiatu beste hitz batekin edo zabaldu bilduma.')));
    }
    function clearTarget(){
      if(location.hash.startsWith('#bilduma/'))history.replaceState(history.state,'','#bilduma');
    }
    async function records(target){
      if(!data){
        by('recordCount').textContent=tr('Cargando…','Kargatzen…');
        try{
          data=await getHistory();
          entries=new Map(data.phases.flatMap(g=>g.features).map(e=>[e.id,{...e,
            text:GasteizSearch.clean([e.name,e.desc,e.period,e.context,e.look,e.area,e.chapter].filter(Boolean).flatMap(a=>[a.es,a.eu]).concat(...Object.values(e.history||{}).map(v=>e.chapter?v.slice(0,-1):v)).join(' '))}]));
        }catch{
          const retry=make('button',tr('Reintentar','Saiatu berriro'));retry.onclick=()=>records(target);
          by('recordCount').replaceChildren(tr('Fichas no disponibles. ','Fitxak ez daude eskuragarri. '),retry);
          return;
        }
      }
      if(target&&location.hash==='#bilduma/'+target){
        if(!entries.has(target)){
          fill();by('recordCount').textContent=tr('Ficha no encontrada.','Ez da fitxa aurkitu.');return;
        }
        input.value=selectedGroup='';scopeId='all';fill(true);
        const row=[...list.querySelectorAll('details')].find(d=>d.dataset.record===target);
        row.open=true;
        requestAnimationFrame(()=>{
          if(location.hash!=='#bilduma/'+target)return;
          const active=[...list.querySelectorAll('details')].find(d=>d.dataset.record===target);
          active?.querySelector('summary').focus({preventScroll:true});
          active?.scrollIntoView({block:'start'});
        });
      }else if(location.hash==='#bilduma'&&history.state?.catalogueReturn){
        const {catalogueReturn:saved,...rest}=history.state;
        history.replaceState(rest,'');
        scopeId=saved.scopeId;selectedGroup=saved.selectedGroup;input.value=saved.text;
        fill(true);
        const row=[...list.querySelectorAll('details')].find(d=>d.dataset.record===saved.id);
        if(row){row.open=true;row.querySelector('summary').focus({preventScroll:true});row.scrollIntoView({block:'center'})}
      }else fill();
    }
    scope.onchange=()=>{clearTarget();scopeId=scope.value;selectedGroup='';if(entries)fill(true)};
    group.onchange=()=>{clearTarget();selectedGroup=group.value;if(entries)render(true)};
    input.oninput=()=>{clearTarget();if(entries)render(true)};
    by('resetRecords').onclick=()=>{clearTarget();selectedGroup=input.value='';if(entries)fill(true);input.focus()};
    return {show,records,pictures};
  }
  return {mount,closeups};
})();
