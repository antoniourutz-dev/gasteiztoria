// Shared search domain. No DOM, network or credentials. Coordinates are normalized atlas anchors.
(function(root){
'use strict';
const buildingName=/\b(iglesia|catedral|palacio|casa|torre|torreon|colegio|instituto|centro|teatro|hospital|mercado|ayuntamiento|museo|convento|escuela|universidad|estacion|parlamento|fronton|polideportivo|edificio|fabrica|hospicio|prision|hotel|biblioteca|alhondiga|harinera|capilla|seminario|estadio|sede|archivo|banco|diputacion|delegacion|ikastola|auditorio|ermita|tanatorio|juzgados|cuartel)\b/;
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function match(names,terms){
 let best=99;
 for(const raw of names){
  if(!raw)continue;
  const n=clean(raw);
  if(!terms.every(t=>n.includes(t)))continue;
  const phrase=terms.join(' ');
  best=Math.min(best,n===phrase?0:n.startsWith(phrase)?1:terms.every(t=>n.split(' ').some(w=>w.startsWith(t)))?2:3);
 }
 return best;
}

function search({text,lang,scope,allPlaces,osmData,history,lostIds,locate,onHistory}){
 const query=clean(text);
 const terms=query.split(' ').filter(t=>t&&!['calle','kalea','de','del','la','el','los','las','edificio','eraikina'].includes(t));

 if(!query){return []}
 if(!terms.length)terms.push(query);
 const es=lang==='es',hits=[],seen=new Set();
 const street=es?'Calle':'Kalea',building=es?'Edificio':'Eraikina';
 function add(names,title,kind,pick,priority=0){
  const score=match(names,terms);
  if(score>=4||!title)return;
  const key=kind===street?'s:'+clean(title).replace(/^(calle |kalea )| kalea$/g,''): 'b:'+clean(title);
  if(seen.has(key))return;
  seen.add(key);
  hits.push({score:score*10+priority,label:title,kind,pick});
 }
 if(scope!=='building'){
  for(const p of allPlaces)if(p[4]==='s')add(p.slice(0,2),p[es?1:0],street,()=>locate(p));
  for(const [a,b,,path] of osmData?.roads||[]){
   if(!path.length)continue;
   const point=path[Math.floor(path.length/2)];
   add([a,b],(es?a:b)||a||b,street,()=>locate([b||a,a||b,...point,'s','p']),1);
  }
 }
 if(scope!=='street'){
  const phases=history?.phases||[];
  for(const phase of phases)for(const f of phase.features){
   const lost=phase.id==='desaparecida';
   if(!lost&&(f.id!=='iradier-arena'&&!['iglesias','palacios'].includes(f.category)&&!buildingName.test(clean(f.name.es))||lostIds.some(([id])=>id===f.id)))continue;
   const market=lost&&f.id==='plaza-fueros';
   const title=market?(es?'Antiguo Mercado de Abastos · Plaza de los Fueros':'Hornidura-merkatu zaharra · Foru plaza'):f.name[lang];
   add([f.name.es,f.name.eu,title,...(f.id==='estacion'?['estacion tren','tren geltokia','renfe']:[]),...(market?['antiguo mercado de abastos plaza de los fueros','hornidura merkatu zaharra foru plaza']:[])],title,lost?(es?'Desaparecido':'Desagertua'):(es?'Patrimonio':'Ondarea'),()=>onHistory(phase,f));
  }
  for(const p of osmData?.points||[]){
   const named=buildingName.test(clean(p[0]||p[1]));
   if(!named&&scope==='building')continue;
   add(p.slice(0,2),p[es?0:1]||p[0],named?building:(es?'Lugar':'Lekua'),()=>locate([p[1]||p[0],p[0]||p[1],p[3],p[4],'poi','p']),1);
  }
 }
 hits.sort((a,b)=>a.score-b.score||a.label.localeCompare(b.label,lang));

 return hits;
}
// Search both languages together, retaining the original display names.
function atlasIndex(entries,lang){
 const aliases={
  'estacion':['Estación de tren','estación de ferrocarril','Renfe','tren geltokia','tren-geltokia'],
  'iradier-arena':['Iradier','Iradier Arena'],
  'florida':['Florida','La Florida','Parque de La Florida','Florida parkea'],
  'catedral-vieja':['catedral vieja','katedral zaharra','Catedral Vieja Santa María','Santa Maria katedral zaharra'],
  'catedral-nueva':['Catedral Nueva María Inmaculada','Katedral berria'],
  'virgen-blanca':['virgen blanca','andre maria zuria','Monumento a la Batalla de Vitoria 1813','Gasteizko guduaren monumentua','Plaza Vieja'],
  'plaza-fueros':['antiguo mercado de abastos','plaza de abastos','hornidura merkatu zaharra','foru plaza'],
  'dato':['dato','eduardo dato','calle eduardo dato','Calle de la Estación','Geltoki kalea'],
  'imvg-no-hay-presente-ni-futuro-sin-memoria':['3 de marzo 1976','martxoaren 3a'],
  'machete':['Plaza del Machete','Matxete plaza']
 };
 const categories={sitios:'lugar lugares lekua lekuak',barrios:'barrio barrios auzo auzoak',
  iglesias:'iglesia iglesias eliza elizak',palacios:'palacio palacios jauregi jauregiak',
  plazas:'plaza plazas enparantza',calles:'calle calles kalea kaleak'};
 return entries.map(e=>{
  const names=[e.name.es,e.name.eu,...(aliases[e.id]||[])].map(clean);
  const factory=/(^| )(fabrica|fabrika|lantegi)/.test(clean([e.id,...names].join(' ')))||
   ['memoria-industrial-alavesa','azucarera-alavesa','planta-mercedes-ali','harinera-ancora-abetxuko'].includes(e.id);
  const fields=[...names,categories[e.category],factory?'fabrica fabricas fabrika fabrikak lantegi lantegiak':'',e.street?.es,e.street?.eu,e.zone,e.year,e.raw?.date.es,e.raw?.date.eu,e.raw?.author,
   e.zone?'mural murales horma irudia hormairudia horma irudiak':'',
   e.raw?.id.startsWith('tienda-')?'comercios tiendas dendak':''].filter(Boolean);
  return {e,names,label:e.name[lang],all:clean(fields.join(' '))};
 });
}
function findAtlas(index,text){
 const q=clean(text);
 const tokens=q.split(' ').filter(w=>!['de','del','la','las','los','el','calle','kalea','plaza','monumento','monumentua'].includes(w));
 if(!q)return [];
 if(!tokens.length)tokens.push(q);
 return index.filter(r=>r.names.includes(q)||tokens.every(w=>r.all.includes(w)))
 .map(r=>({...r,score:r.names.includes(q)||r.names.includes(tokens.join(' '))?-5:r.names.some(n=>n.startsWith(q))?(r.e.raw?4:-2):tokens.every(w=>r.all.split(' ').some(v=>v.startsWith(w)))?(r.e.raw?7:3):25})).sort((a,b)=>a.score-b.score);
}
function streets(text,year='2025'){
 const q=clean(text);
 if(q.length<2)return [];
 const words=q.split(' ').filter(x=>!['de','del','la','los','el','las'].includes(x));
 if(!words.length)return [];
 const weight=r=>Math.abs(parseInt(year)-parseInt(r.year));
 return (root.historicalStreets||[]).filter(r=>[...Object.values(r.label),...(r.aliases||[])].some(n=>{
  const name=clean(n);
  return words.every(w=>name.includes(w));
 })).sort((a,b)=>weight(a)-weight(b));
}
const api=Object.freeze({search,clean,atlasIndex,findAtlas,streets});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.GasteizSearch=api;
})(globalThis);
