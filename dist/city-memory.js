(() => {
 'use strict';
 const filter=document.getElementById('streetFilter');
 const other=document.querySelector('header .switch');
 function sync(){
  if(other)other.hash=location.hash;
 }
 sync();window.addEventListener('hashchange',sync);
 if(!filter)return;
 const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const items=Array.from(document.querySelectorAll('[data-street]'),node=>[node,clean(node.dataset.street)]);
 const field=document.getElementById('streetTerm');
 const status=document.getElementById('streetCount');
 function update(){
  const terms=clean(field.value).split(' ').filter(x=>!['el','los','de','la','del'].includes(x));
  let found=0;
  for(const [node,name] of items){
   node.hidden=!terms.every(t=>name.includes(t));
   if(!node.hidden)found++;
  }
  status.textContent=found+' / '+items.length;
 }
 field.addEventListener('input',update);
 window.addEventListener('hashchange',()=>{field.value='';update()});
 update();filter.hidden=false;
})();
