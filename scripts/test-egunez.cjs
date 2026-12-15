const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=vm.createContext({setInterval:()=>{}});
for(const f of ['story-index','kaleak-data','ehun-data','ehun','egunez-data','egunez'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),run);
const {entries,pick}=vm.runInContext('Egunez',run);
const stories=vm.runInContext('Ehun.ordered',run);
assert(entries.length>30);
assert.equal(new Set(entries.map(e=>e.day.slice(5,7))).size,12);
assert.equal(new Set(entries.map(e=>e.topic)).size,6);
assert.equal(pick(entries,'12-13').key,'lakua');
assert.equal(pick(entries,'12-14').key,'estreno');
assert.equal(pick(entries,'12-31').key,'arbulo');
for(const row of entries){
 const s=stories.find(r=>r.id===row.story);
 assert(s&&row.url.startsWith('https://'),row.key);
 for(const l of ['es','eu']){
  assert(row.title[l]&&row.body[l].length>100);
  if(!row.image)assert(s.alt[l]&&s.date[l]);
 }
 if(row.image)assert(fs.existsSync(__dirname+'/../dist/'+row.image)&&row.day<=row.printed);
}
console.log(entries.length,'events',new Set(entries.filter(e=>e.printed).map(e=>e.url)).size,'issues');
