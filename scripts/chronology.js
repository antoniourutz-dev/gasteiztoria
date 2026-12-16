(()=>{
 const el=id=>document.getElementById(id)
 const kind=el('kind'), band=el('band'), url=new URL(location.href)
 const groups=[...document.querySelectorAll('[data-band]')]
 const eu=document.documentElement.lang==='eu'
 for(const field of [kind,band]){
   field.value=url.searchParams.get(field.id)||''
   if(field.selectedIndex<0)field.selectedIndex=0
   field.onchange=filter
 }
 function filter(){
   let total=0
   for(const section of groups){
     let count=0
     for(const entry of section.querySelectorAll('li')){
       entry.hidden=!!kind.value&&entry.dataset.kind!==kind.value
       if(!entry.hidden)count++
     }
     section.hidden=!count||!!band.value&&band.value!==section.dataset.band
     if(!section.hidden)total+=count
   }
   el('matches').textContent=total?(eu?total+' emaitza':total+' resultados'):
     eu?'Ez dago emaitzarik. Aldatu aldia edo edukia.':'Sin resultados. Cambia el periodo o el tipo de contenido.'
   const other=document.querySelector('.switch'), alt=new URL(other.href)
   for(const control of [kind,band]){
     for(const path of [alt,url]){
       if(control.value)path.searchParams.set(control.id,control.value)
       else path.searchParams.delete(control.id)
     }
   }
   other.href=alt.href
   history.replaceState(history.state,'',url)
 }
 el('resetTime').onclick=()=>{kind.value=band.value='';filter();kind.focus()}
 filter()
 el('chronoTools').hidden=false
})()
