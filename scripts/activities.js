// Only this page holds the answers. Notebook completion remains a reader choice.
(()=>{
  const root=document.querySelector('details.learning')
  const eu=document.documentElement.lang==='eu'
  const tr=(es,euText)=>eu?euText:es
  const tasks=[...root.querySelectorAll('.task')]
  const other=document.querySelector('.switch')
  const source=other.getAttribute('href')
  const hash='#'+root.id
  const openFromLink=()=>{
    if(location.hash!==hash&&!/^#task-[123]$/.test(location.hash))return
    root.open=true
    document.querySelector(location.hash).scrollIntoView({block:'start'})
  }
  root.addEventListener('toggle',()=>{
    other.href=source+(root.open?hash:'')
    if(!root.open&&location.hash===hash)history.replaceState(history.state,'',location.pathname+location.search)
  })
  window.addEventListener('hashchange',openFromLink)
  openFromLink()

  function progress(){
    const total=tasks.filter(task=>task.dataset.done==='yes').length
    const count=total+' / '+tasks.length
    root.querySelector('output').textContent=total===tasks.length
      ?tr('¡Retos resueltos!','Erronkak gaindituta!')+' · '+count
      :tr('Retos resueltos','Gainditutako erronkak')+' · '+count
  }
  function select(task,choice){
    const correct=choice?.dataset.option==='answer'
    task.dataset.done=correct?'yes':'no'
    for(const button of task.querySelectorAll('[data-option]')){
      button.setAttribute('aria-pressed',String(choice===button))
    }
    const reason=task.querySelector('.reason')
    reason.hidden=!correct
    const note=task.querySelector('[role=status]')
    note.textContent=!choice?'':correct?tr('¡Correcto!','Zuzen!'):
      tr('Prueba otra vez. La pista puede ayudarte.','Saiatu berriro. Pistak lagunduko dizu.')
    progress()
  }
  for(const task of tasks){
    for(const option of task.querySelectorAll('[data-option]')){
      option.onclick=()=>select(task,option)
    }
  }
  root.querySelector('#resetTasks').onclick=()=>{
    for(const task of tasks)select(task,null)
    tasks[0].querySelector('button').focus()
  }
  root.querySelector('#printTasks').onclick=()=>window.print()
  for(const bar of root.querySelectorAll('.taskActions'))bar.hidden=false
  progress()
})()
