const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=vm.createContext({setInterval:()=>{}});
for(const f of ['story-index','kaleak-data','ehun-data','ehun'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),run);
const {ordered,daily,questions,press}=vm.runInContext('Ehun',run);
const n=ordered.length;
assert(n>=135);
for(const [id,min] of [['leyendas',8],['personas',8],['calles-val',10]]){
 const rows=ordered.filter(r=>r.group===id);
 assert(rows.length>=min,id);
 assert(rows.every(r=>r.citation&&r.links.length),id);
 if(id==='leyendas')assert(rows.every(r=>r.lead.es.startsWith('Tradición')&&r.body.eu.startsWith('Dokumentatutako')));
 if(id==='calles-val')assert.equal(new Set(rows.map(r=>r.place)).size,rows.length);
}
const ids=new Set(ordered.map(r=>r.id));
assert.equal(ids.size,n);
for(const [id] of [...questions,...press])assert(ids.has(id),id);
for(const lang of ['es','eu']){
 assert.equal(new Set(ordered.map(r=>r.title[lang])).size,n);
 for(const r of ordered){
  assert(r.name[lang]&&r.title[lang]&&r.lead[lang]&&(Number.isFinite(r.year)||r.year===null),r.id);
  if(r.cover)assert(fs.existsSync(__dirname+'/../dist/istorioak/'+r.id+'-'+lang+'.html'));
  assert(fs.existsSync(__dirname+'/../dist/'+(r.cover||r.aerial||'city/photos/'+r.photo+'.webp')),r.id);
 }
}
assert.equal(new Set(Array.from({length:n},(_,i)=>daily(new Date(Date.UTC(2026,11,13+i,10))).id)).size,n);
assert.equal(daily(new Date('2026-12-12T23:00Z')).id,'espetxea');
assert.notEqual(daily(new Date('2026-12-12T22:59Z')).id,'espetxea');
assert.equal(daily(new Date('2027-07-12T22:00Z')).id,daily(new Date('2027-07-13T21:59Z')).id);
console.log(n,'unique stories · 2 languages · Madrid calendar OK');
