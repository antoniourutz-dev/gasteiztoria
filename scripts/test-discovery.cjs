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
assert(walks.length>=6);
assert.equal(new Set(walks.map(w=>w.id)).size,walks.length);
const pictures=new Set(require('../dist/city/photos.json').photos.map(p=>p.id));
for(const w of walks){
 assert(pictures.has(w.cover),w.cover);
 assert(w.name.es&&w.name.eu&&w.stops.length>1);
 for(const [id,es,eu] of w.stops)assert(places.has(id)&&es&&eu,id);
}
console.log('Districts and walks OK');
