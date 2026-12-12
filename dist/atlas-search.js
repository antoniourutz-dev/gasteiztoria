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
   if(!lost&&(!['iglesias','palacios'].includes(f.category)&&!buildingName.test(clean(f.name.es))||lostIds.some(([id])=>id===f.id)))continue;
   const market=lost&&f.id==='plaza-fueros';
   const title=market?(es?'Antiguo Mercado de Abastos · Plaza de los Fueros':'Hornidura-merkatu zaharra · Foru plaza'):f.name[lang];
   add([f.name.es,f.name.eu,title,...(market?['antiguo mercado de abastos plaza de los fueros','hornidura merkatu zaharra foru plaza']:[])],title,lost?(es?'Desaparecido':'Desagertua'):(es?'Patrimonio':'Ondarea'),()=>onHistory(phase,f));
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
const api=Object.freeze({search,clean});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.GasteizSearch=api;
})(globalThis);
