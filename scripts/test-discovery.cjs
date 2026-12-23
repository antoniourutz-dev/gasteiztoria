const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const districts=require('../dist/neighborhoods.json');
const names=require('../dist/city/barrios.json').map(b=>b[1]);
const history=require('../dist/city/history-layers.json');
const places=new Set(history.phases.filter(p=>p.id!=='desaparecida').flatMap(p=>p.features.map(f=>f.id)));
assert.deepEqual(districts.map(d=>d.key).sort(),names.sort());
for(const d of districts){
 assert(fs.existsSync(__dirname+'/../dist/city/'+d.year+'.webp'),d.year);
 for(const l of ['es','eu'])assert(d.title[l]&&d.story[l],d.key);
 assert(d.entries.length);
 for(const key of d.entries)assert(places.has(key)||key.startsWith('https://'),key);
}
const walks=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/walks.js','utf8')+';walks');
assert(walks.length>=9);
const memory=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/memory.js','utf8')+';memoryPlaces');
const refs=memory.map(m=>m.place||m.atlasId);
assert.equal(refs.length,19);
assert.equal(new Set(refs).size,19);
const photos=require('../dist/city/photos.json').photos;
for(const m of memory){
 if(m.place)assert(places.has(m.place)||photos.some(p=>'foto/'+p.id===m.place));
 else assert(m.atlasId&&m.anchor.length===2&&m.anchor.every(c=>c>0&&c<1));
}
for(const zone of ['zaramaga','ariznabarra','lakua','salburua','zabalgana'])
 assert(photos.filter(p=>p.group===zone).length>=3,zone);
assert(photos.filter(p=>p.years?.[0]>1994).length>=5);
assert.equal(new Set(walks.map(w=>w.id)).size,walks.length);
const pictures=new Set(require('../dist/city/photos.json').photos.map(p=>p.id));
for(const w of walks){
 assert(pictures.has(w.cover),w.cover);
 assert(w.name.es&&w.name.eu&&w.stops.length>1);
 for(const [id,es,eu] of w.stops)assert(places.has(id)&&es&&eu,id);
}
console.log('Districts and walks OK');

// The 1970 sheet is a plan derived from an earlier flight. Check both credits.
const source=fs.readFileSync(__dirname+'/../dist/discover.js','utf8');
const era=source.slice(source.indexOf('function eraView('),source.indexOf('function photoReader('));
for(const eu of [false,true]){
 const view=vm.runInNewContext(era+';eraView',{
  t:(a,b)=>eu?b:a,arabaLayers:require('../editorial/geoaraba.json'),
  tag:(tag,text)=>({tag,text,style:{},children:[],append(x){this.children.push(x)},setAttribute(k,v){this[k]=v}})
 });
 for(const year of ['1970','1998','2025']){
  const fig=view({anchor:[.5,.5]},year);
  assert.equal(fig.children.at(-1).text,year+' · '+(year==='2025'?'geoEuskadi':'GeoAraba'));
  assert.ok(fig['aria-label'].startsWith(year==='1970'?'Plano':eu?'Inguruaren':'Vista aérea'));
 }
}
