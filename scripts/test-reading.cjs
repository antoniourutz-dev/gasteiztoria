const assert=require('node:assert/strict');
const {phases}=require('../dist/city/history-layers.json');
const {photos}=require('../dist/city/photos.json');
const {atlasIndex,findAtlas}=require('../dist/atlas-search.js');
const items=phases.flatMap(g=>g.features);
const palace=items.find(f=>f.id==='montehermoso');
const [x,y]=palace.anchor;
const lat=Math.atan(Math.sinh((5295561.814012188-y*12327.838466134)/6378137))*180/Math.PI;
const lon=(x*12690.421950433-303568.25139325694)/6378137*180/Math.PI;
for(const [a,b] of [[42.8485799,-2.6727898],[42.84859883,-2.67261911]]){
 assert(Math.hypot(111195*(a-lat),81540*(b-lon))<25);
}
assert.deepEqual(photos.find(p=>p.archive===114973).anchor,palace.anchor);
for(const lang of ['es','eu']){
 const index=atlasIndex(items,lang);
 for(const q of ['Estación de tren','Tren geltokia','Renfe'])assert.equal(findAtlas(index,q)[0].e.id,'estacion');
 assert.equal(findAtlas(index,'Iradier Arena')[0].e.id,'iradier-arena');
 for(const id of ["montehermoso","torre-anda","hallazgos","muralla","atxa-poblado-yacimiento","termas-romanas-arkaia","mutatio-mariturri-armentum","convento-magdalena","zaramaga","capital-verde"]){
  const f=items.find(item=>item.id===id);
  assert(f.note[lang]&&f.history[lang].join(' ').split(/\s+/).length>=150,id);
 }
}
console.log('Atlas coordinates, searches and reading sample OK');
