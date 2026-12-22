/* Image credits, original records and map targets stay available in the inline readers. */
window.readingPlate=(plate,lang)=>{
 const make=(tag,label='')=>{const el=document.createElement(tag);el.textContent=label;return el;};
 const link=(url,label)=>{const a=make('a',label);a.href=url;return a;};
 const figure=make('figure'),date=plate.date[lang];
 figure.className='reading-plate';
 const a=link('/'+plate.path,''),img=make('img');
 if(plate.xy){
  a.className='air-plate';
  a.style.setProperty('--x',plate.xy[0]+'%');a.style.setProperty('--y',plate.xy[1]+'%');
  a.href='/atlas-02?'+new URLSearchParams({lang,place:plate.place,left:date,right:2025});
 }else if(plate.id)a.href='/?lang='+lang+'#argazkia/'+plate.id;
 img.src='/'+plate.path;img.alt=plate.caption[lang];img.loading='lazy';
 const cap=make('figcaption');
 cap.append(make('strong',date),' '+img.alt+' · '+creditText(plate.credit,lang)+' · ',
   link(plate.source,(plate.rights?'Photo Araba · ':'')+plate.reference));
 if(plate.rights)cap.append(' · ',link(plate.rights,plate.license));
 a.append(img);figure.append(a,cap);return figure;
};
