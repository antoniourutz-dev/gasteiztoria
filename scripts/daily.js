// Data is embedded at build time from the same edition as the linked pages.
(({deck,events,records})=>{
  const quiz=document.getElementById('erronka')
  const calendar=document.getElementById('gaur')
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag)
    if(text)el.textContent=text
    if(cls)el.className=cls
    return el
  }
  const link=(label,path,cls)=>{
    const a=node('a',label,cls)
    a.href=path
    return a
  }
  const button=(label,action)=>{
    const b=node('button',label)
    b.type='button'
    b.onclick=action
    return b
  }
  let language,today,selected,result=''
  let missed=new Set()
  const tr=(es,eu)=>language==='es'?es:eu
  // Some browsers ship without Basque locale data and silently use English.
  const months='urtarrilak otsailak martxoak apirilak maiatzak ekainak uztailak abuztuak irailak urriak azaroak abenduak'.split(' ')
  function date(iso,year=true){
    const [y,m,d]=iso.split('-')
    if(language==='eu')return (year?y+' · ':'')+months[Number(m)-1]+' '+Number(d)
    return new Intl.DateTimeFormat('es-ES',{
      day:'numeric',month:'long',year:year?'numeric':undefined,timeZone:'UTC'
    }).format(new Date(iso+'T12:00:00Z'))
  }

  function showCalendar(){
    const md=today.slice(5)
    const matches=Egunez.entries.filter(e=>e.day.slice(5)===md)
    const item=matches[0] || Egunez.pick(Egunez.entries,md)
    const heading=node('h2',matches.length?tr('Hoy en Gasteiztoria','Gaur Gasteiztorian'):tr('Del archivo','Artxibotik'))
    heading.id='todayHeading'
    calendar.replaceChildren(heading)
    const when=node('time',date(item.day))
    when.dateTime=item.day
    const story=link(item.title[language],events[language]+'/'+item.key,'eventStory')
    const body=item.body[language]
    const intro=body.length>200?body.slice(0,200).replace(/\s+\S*$/,'')+'…':body
    calendar.append(when,story,node('p',intro))
    if(matches.length>1){
      calendar.append(link(tr('Más efemérides de hoy','Gaurko efemeride gehiago')+' →',
        '/?lang='+language+'&dia='+matches[1].key+'#egunez','moreEvents'))
    }
  }

  const shift=(iso,n)=>new Date(Date.parse(iso)+n*86400000).toISOString().slice(0,10)
  function choose(iso){
    if(!iso||iso>today||iso<shift(today,1-deck.length)||selected===iso)return
    selected=iso
    missed.clear()
    result=''
    showQuiz()
    document.getElementById('challengeTitle').focus()
  }
  function showQuiz(){
    const day=Date.parse(selected)/86400000
    const n=deck.length
    const index=(day%n+n)%n
    const card=deck[index], text=card[language]
    const panel=node('div',null,'quizPanel')
    const heading=node('h2',tr('¿Qué lugar es?','Zein leku da?'))
    heading.id='challengeTitle'
    heading.tabIndex=-1
    const tag=node('p',tr('Reto diario','Eguneko erronka')+' · '+date(selected),'quizTag')
    panel.append(tag,heading)
    const figure=node('figure')
    const img=node('img')
    Pictures.set(img,'/'+card.path)
    img.loading='lazy'
    img.alt=result?text.title:tr('Fotografía de archivo','Artxiboko argazkia')+' · '+text.date
    const credit=node('figcaption')
    credit.append(text.date+' · '+creditText(card.credit,language)+' · ',
      link('Photo Araba · '+card.reference,card.source),' · ',
      link(card.license,'https://creativecommons.org/licenses/by-nc-sa/4.0/'))
    figure.append(img,credit)
    if(result){
      const answer=node('h3',(result==='win'?tr('¡Has acertado!','Asmatu duzu!'):tr('Respuesta','Erantzuna'))+' · '+text.place)
      answer.tabIndex=-1
      panel.append(answer,node('p',text.history),
        link(tr('Leer la ficha completa','Irakurri fitxa osoa')+' →',records[language]+'/'+card.id,'answerLink'))
    }else{
      const options=node('div',null,'choices')
      const note=node('p',null,'quizNote')
      note.setAttribute('role','status')
      const hint=tr('Prueba con otro lugar.','Saiatu beste leku batekin.')
      if(missed.size)note.textContent=hint
      // Change distractors and the answer position between cycles.
      const seed=Math.floor(day/n)
      const choices=[(index+1+Math.abs(seed)%15)%n,(index+17+Math.abs(seed)%18)%n]
      choices.splice(Math.abs(day*7+seed)%3,0,index)
      for(const i of choices){
        const b=button(deck[i][language].place,()=>{
          if(i===index){finish('win');return}
          missed.add(i)
          b.disabled=true
          note.textContent=hint
          options.querySelector('button:enabled').focus()
        })
        b.disabled=missed.has(i)
        options.append(b)
      }
      const finish=state=>{
        result=state
        showQuiz()
        quiz.querySelector('h3').focus()
      }
      const reveal=button(tr('Ver respuesta','Ikusi erantzuna'),()=>finish('reveal'))
      reveal.className='giveUp'
      panel.append(options,note,reveal)
    }
    const archive=node('div',null,'quizArchive')
    const previous=button(tr('← Anterior','← Aurrekoa'),()=>choose(shift(selected,-1)))
    const back=button(tr('Hoy','Gaur'),()=>choose(today))
    const next=button(tr('Siguiente →','Hurrengoa →'),()=>choose(shift(selected,1)))
    back.disabled=next.disabled=selected===today
    previous.disabled=selected===shift(today,1-deck.length)
    archive.append(node('span',tr('Archivo de retos · Últimos '+n+' días','Erronken artxiboa · Azken '+n+' egunak')),previous,back,next)
    figure.append(archive)
    quiz.replaceChildren(figure,panel)
    quiz.hidden=false
  }
  // Landscape photographs from the same verified, attributed edition as
  // the quiz. Select independently and never reveal today's quiz answer.
  const postcards=deck.filter(c=>[
    'santa-maria','gamarra-1964','artes-oficios-primera-piedra-1919',
    'florida-quiosco-1909','gobeo-puente-san-pedro-1940-60','plaza-nueva',
    'centro-114973-0','dato-1911','mendizorrotza-grada-1950-59','provincia-1925',
    'fronton-vitoriano-cubierta-1961','virgen-blanca','olarizu-dehesa-nieve-58081',
    'mercado-santa-barbara-1973','judimendi-monolito-1959','augustin-bellas-artes-1951-25385',
    'centro-67193-0','tienda-34815'
  ].includes(c.path.split('/').pop().split('.')[0]))
  function showPostcard(){
    const day=Date.parse(today)/86400000
    let card=postcards[(day+4)%postcards.length]
    if(card===deck[day%deck.length])card=postcards[(day+5)%postcards.length]
    const link=document.getElementById('coverInfo'), image=link.querySelector('img')
    const stamp=document.getElementById('postYear'), credit=document.querySelector('.cover-credit')
    const years=card.es.date.match(/[0-9]{4}/g).join('–')
    const id=card.path.split('/').pop().split('.')[0]
    Pictures.set(image,'/'+card.path,'(max-width:700px) 82vw, 560px')
    link.href='#argazkia/'+id
    document.getElementById('coverCaption').textContent=card[language].place+' · '+years
    stamp.textContent=years
    stamp.style.fontSize=years.length>4?'12px':''
    credit.querySelector('span').textContent=card.credit
    credit.querySelector('a').href=card.source
    credit.querySelector('a').title=card.reference
    link.dataset.day=today
  }
  function refresh(){
    const lang=document.documentElement.lang
    const now=new Date()
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid'}).formatToParts(now)
    const iso=['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-')
    if(today===iso&&language===lang)return
    if(selected===today){
      selected=iso
      if(today!==iso){result='';missed.clear()}
    }
    if(today&&today!==iso)Ehun.render(lang)
    language=lang
    today=iso
    showPostcard()
    showCalendar()
    showQuiz()
  }
  refresh()
  if(location.hash==='#erronka'||location.hash==='#gaur')document.querySelector(location.hash).scrollIntoView()
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  setInterval(()=>{if(!document.hidden)refresh()},60000)
})(/*PUBLIC_EDITION*/)
