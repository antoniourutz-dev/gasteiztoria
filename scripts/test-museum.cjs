// Check referential integrity in both directions, including the borrowed records.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=vm.createContext({});
for(const file of ['accessions','story-index','museum','walks']){
  vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8'),run);
}
const {groups,details,stories,walks}=vm.runInContext('({groups:accessions,details:Museum.closeups,stories:cityStories.filter(s=>s.exhibit),walks})',run);
const places=new Set(require('../dist/city/history-layers.json').phases.flatMap(p=>p.features.map(f=>f.id)));
const photos=require('../dist/city/photos.json').photos;
const images=new Set(photos.map(p=>p.id));
const section=groups.flatMap(g=>g.places);
assert.equal(section.length,109);
assert.equal(new Set(section).size,section.length);
for(const id of section)assert(places.has(id),id);
for(const g of groups){
  assert(images.has(g.image));
  for(const l of ['es','eu'])assert(g.name[l] && g.intro[l]);
}
const plates=stories.flatMap(s=>s.exhibit);
assert.equal(stories.length,15);
assert.equal(plates.length,36);
assert.equal(new Set(plates).size,plates.length);
assert.deepEqual(new Set(plates),new Set(Object.keys(details)));
for(const id of plates){
  assert(images.has(id),id);
  const [x,y,...labels]=details[id];
  assert(x>0 && x<100 && y>0 && y<100 && labels.length===4 && labels.every(Boolean));
  assert(stories.find(s=>s.exhibit.includes(id)).places.includes('foto/'+id));
}
const docs=stories.flatMap(s=>s.documents.map(d=>d.archive));
assert.equal(docs.length,13);
assert.equal(new Set(docs).size,docs.length);
assert(!docs.some(id=>photos.some(p=>Number(p.archive)===id)));
for(const walk of walks)assert.equal(new Set(walk.stops.map(s=>s[0])).size,walk.stops.length);
console.log(plates.length,'photographs,',docs.length,'companion records,',section.length,'accessions in',groups.length,'groups');
