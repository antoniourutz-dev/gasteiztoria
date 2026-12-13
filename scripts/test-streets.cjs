const assert=require('node:assert/strict');
const {search,atlasIndex,findAtlas}=require('../dist/atlas-search.js');
const allPlaces=require('../dist/city/places.json');
const art=require('../dist/murals.json');
const features=require('../dist/city/history-layers.json').phases.flatMap(p=>p.features);
const photos=require('../dist/city/photos.json').photos.map(raw=>({name:raw.title,id:'foto/'+raw.id,raw}));
assert.equal(new Set(art.map(m=>m.id)).size,19);
for(const lang of ['eu','es']){
 const idx=atlasIndex([...art,...features,...photos],lang);
 const find=q=>findAtlas(idx,q).sort((a,b)=>a.score-b.score);
 for(const m of art){
  assert(m.anchor.every(v=>v>0&&v<1)&&m.url.startsWith('https://www.muralismopublico.com/'));
  assert(m.street[lang]&&m.desc[lang]&&m.name[lang]);
  assert.equal(find(m.name[lang])[0].e.id,m.id);
 }
 for(const q of ['katedral zaharra','catedral vieja'])assert.equal(find(q)[0].e.id,'catedral-vieja');
 assert.equal(find('mural zaramaga').length,4);
 assert.equal(find('virgen blanca')[0].e.id,'virgen-blanca');
 for(const p of allPlaces.filter(p=>p[4]==='s')){
  const text=p[lang==='es'?1:0];
  const hits=search({text,lang,scope:'street',allPlaces});
  assert(hits.some(h=>h.label===text),text);
 }
}
console.log('Street names, heritage, murals and aliases OK');
