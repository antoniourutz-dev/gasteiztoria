// Native disclosures still work on the static pages with scripts disabled.
(()=>{
 const nav=document.getElementById('navigation');
 if (!nav) return;
 const bar=nav.closest('.record-bar');
 if(bar){
   const menu=document.createElement('button');
   menu.className='edition-menu';
   menu.type='button';
   menu.setAttribute('aria-controls',nav.id);
   menu.setAttribute('aria-label',document.documentElement.lang==='es'?'Menú':'Menua');
   const show=open=>{
     menu.setAttribute('aria-expanded',String(open));
     nav.classList.toggle('visible',open);
   };
   menu.onclick=()=>show(!nav.classList.contains('visible'));
   bar.querySelector('.record-actions').append(menu);
   bar.classList.add('collapsible');
   show(false);
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&nav.classList.contains('visible')){show(false);menu.focus();}
   });
   document.addEventListener('click',e=>{
     if(!bar.contains(e.target)||e.target.closest('a'))show(false);
   });
   bar.addEventListener('focusout',e=>{if(e.relatedTarget&&!bar.contains(e.relatedTarget))show(false)});
   addEventListener('pageshow',()=>show(false));
 }
 const groups=[...nav.querySelectorAll('details')];
 function close(except){for(const group of groups)if(group!==except)group.open=false}
 const stacked=()=>nav.classList.contains('visible')&&matchMedia('(max-width:980px)').matches;
 for(const group of groups)group.addEventListener('toggle',()=>{
   if(group.open&&!stacked())close(group);
 });
 document.addEventListener('click',e=>{
   if(!nav.contains(e.target)||e.target.closest('a'))close();
 },true);
 document.addEventListener('focusin',e=>{
   if(!stacked())close(e.target.closest('#navigation details'));
 });
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||stacked())return;
   const active=groups.find(g=>g.open);
   if(active){close();active.querySelector('summary').focus()}
 });
 window.addEventListener('pageshow',()=>close());
})();