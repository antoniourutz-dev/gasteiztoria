// The six existing place layers share one dated background. Animate only the camera.
((edition)=>{
 const title=t('Evolución urbana','Hiriaren bilakaera')
 function anchor(label,url){
   const a=tag('a',label)
   a.href=url
   return a
 }
 const route=(id,l=lang)=>'/atlas-02?lang='+l+'&evolution='+id
 const directory=anchor(t('Línea de tiempo','Denbora-lerroa'),edition.timeline[lang])
 $('layerTitle').after(anchor(title+' →',route(edition.ids[0])),directory)
 if(!evolution)return

 function start(){
   if(!ready||!map.readyForAtlas)return
   const sequence=edition.ids.map(id=>phases.find(p=>p.id===id))
   const reduced=matchMedia('(prefers-reduced-motion: reduce)')
   const root=tag('section','')
   root.id='evolution'
   root.setAttribute('aria-label',title)
   const heading=tag('h1',title)
   const alternate=anchor(t('EU','ES'),'')
   alternate.lang=t('eu','es')
   alternate.setAttribute('aria-label',t('Euskara','Castellano'))
   const explore=anchor(t('Explorar esta etapa →','Arakatu aldia →'),'')
   const text=tag('div','','stageText')
   text.setAttribute('aria-live','polite')
   text.setAttribute('aria-atomic','true')
   const name=tag('h2',''),period=tag('strong',''),copy=tag('p','')
   text.append(period,name,copy)
   const controls=tag('div','','playback')
   const slider=tag('input','')
   slider.type='range'
   slider.min=1
   slider.max=sequence.length
   slider.step=1
   slider.setAttribute('aria-label',t('Etapa urbana','Hiriaren aldia'))
   const previous=action('←',()=>seek(position-1),'')
   const next=action('→',()=>seek(position+1),'')
   previous.setAttribute('aria-label',t('Etapa anterior','Aurreko aldia'))
   next.setAttribute('aria-label',t('Etapa siguiente','Hurrengo aldia'))
   const play=action('',toggle,'')
   play.id='playStages'
   const links=tag('div','','stageLinks')
   links.append(directory,explore)
   const top=tag('div','','stageTop')
   top.append(heading,alternate)
   const source=tag('div','','baseNote')
   source.append(t('Referencia de 2025 · Los puntos indican lugares, no límites históricos.',
     '2025eko erreferentzia · Puntuek lekuak adierazten dituzte, ez muga historikoak.'),
     anchor(creditText(edition.credit,lang)+' · '+edition.license+' ↗',edition.source))
   controls.append(previous,play,next)
   root.append(top,slider,controls,text,links,source)
   stage.append(root)
   stage.classList.add('playingStages')
   frame.inert=true
   const last=sequence.length-1
   let position=Math.max(0,edition.ids.indexOf(evolution)),timer=null
   const end=()=>position===last
   function state(){
     play.textContent=timer?t('Pausar','Pausatu'):end()?t('Repetir','Errepikatu'):t('Reproducir','Erreproduzitu')
     play.setAttribute('aria-pressed',String(!!timer))
   }
   function pause(){
     clearInterval(timer)
     timer=null
     map.stop()
     state()
   }
   function show(animate){
     const phase=sequence[position]
     theme=phase.id
     showPhotos=false
     toolbar()
     paintAll()
     address()
     name.textContent=txt(phase.name)
     period.textContent=(position+1)+' / '+sequence.length+' · '+txt(phase.date)
     copy.textContent=txt(phase.desc)
     explore.href='/atlas-02?lang='+lang+'&right=2025&pins=0&layer='+theme
     alternate.href=route(theme,alternate.lang)
     previous.disabled=position===0
     next.disabled=end()
     slider.value=position+1
     slider.setAttribute('aria-valuetext',period.textContent+' · '+name.textContent)
     const options={center:ll(phase.center),zoom:[15.7,15.1,15.3,14.6,12.9,12.3][position]}
     if(animate&&!reduced.matches)map.easeTo({...options,duration:950})
     else map.jumpTo(options)
     state()
   }
   function seek(i){
     pause()
     position=i
     show(false)
   }
   function toggle(){
     if(timer){pause();return}
     if(end())seek(0)
     timer=setInterval(()=>{
       position++
       if(end())pause()
       show(!end())
     },6500)
     state()
   }
   slider.oninput=()=>seek(+slider.value-1)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
   window.addEventListener('pagehide',pause)
   reduced.addEventListener('change',pause)
   document.addEventListener('keydown',e=>{if(e.key==='Escape')pause()})
   document.title=title+' · Gasteiztoria'
   map.resize()
   show(false)
 }
 // MapLibre and the catalogue finish independently.
 Promise.all([historyReady,placeReady,districtReady]).then(()=>{
   if(ready&&map.readyForAtlas){start();return}
   const watcher=new MutationObserver(()=>{
     if(ready&&map.readyForAtlas){watcher.disconnect();start()}
   })
   watcher.observe(guide,{childList:true})
   watcher.observe($('issue'),{attributes:true,attributeFilter:['hidden']})
 })
})(/*EDITION*/)
