// Restrict the legacy path to published dialog IDs. Static HTML pages take priority.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = vm.createContext({});
for (const file of ['story-index','kaleak-data','ehun-data']) {
  vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),context);
}
const {cityStories,kaleakData,ehunData}=vm.runInContext('({cityStories,kaleakData,ehunData})',context);
const illustrated = new Set(cityStories.map(s=>s.id));
const ids = [...kaleakData,...ehunData].flatMap(group=>group.items.map(s=>s.id))
  .filter(id=>!illustrated.has(id));
assert(ids.every(id=>/^[a-z0-9-]+$/.test(id)));
assert(ids.includes('espetxea'));
const redirects = [
  {source:'/istorioak/:alias(sacamantecas|sakamantekas)-:language(es|eu)', destination:'/?lang=:language&relato=espetxea', permanent:false},
  {source:'/istorioak/:story('+ids.join('|')+')-:language(es|eu)', destination:'/?lang=:language&relato=:story', permanent:false}
];
const file='vercel.json', config=JSON.parse(fs.readFileSync(file));
const others=(config.redirects||[]).filter(r=>!r.source.startsWith('/istorioak/:alias(')&&!r.source.startsWith('/istorioak/:story('));
if (process.argv.includes('--write')) {
  config.redirects=[...others,...redirects];
  fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n');
} else assert.deepEqual(config.redirects,[...others,...redirects],'Run node scripts/story-routes.cjs --write');
for(const id of illustrated)for(const language of ['es','eu'])assert(fs.existsSync('dist/istorioak/'+id+'-'+language+'.html'));
console.log(ids.length,'dialog paths and',illustrated.size,'illustrated stories in ES/EU');
