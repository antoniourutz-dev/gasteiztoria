const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=vm.createContext({setInterval:()=>{}});
for(const f of ['story-index','kaleak-data','ehun-data','ehun'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),run);
const {ordered,daily,questions,press}=vm.runInContext('Ehun',run);
assert.equal(ordered.length,100);
const ids=new Set(ordered.map(r=>r.id));
assert.equal(ids.size,100);
for(const [id] of [...questions,...press])assert(ids.has(id),id);
for(const lang of ['es','eu']){
 assert.equal(new Set(ordered.map(r=>r.title[lang])).size,100);
 for(const r of ordered){
  assert(r.name[lang]&&r.title[lang]&&r.lead[lang]&&(Number.isFinite(r.year)||r.year===null),r.id);
  if(r.cover)assert(fs.existsSync(__dirname+'/../dist/istorioak/'+r.id+'-'+lang+'.html'));
  assert(fs.existsSync(__dirname+'/../dist/'+(r.cover||r.aerial||'city/photos/'+r.photo+'.webp')),r.id);
 }
}
assert.equal(new Set(Array.from({length:100},(_,i)=>daily(new Date(Date.UTC(2026,11,13+i,10))).id)).size,100);
assert.equal(daily(new Date('2026-12-12T23:00Z')).id,'espetxea');
assert.notEqual(daily(new Date('2026-12-12T22:59Z')).id,'espetxea');
assert.equal(daily(new Date('2027-07-12T22:00Z')).id,daily(new Date('2027-07-13T21:59Z')).id);
console.log('100 unique stories · 2 languages · Madrid calendar OK');
