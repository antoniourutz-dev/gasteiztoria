const assert=require('node:assert/strict');
const {search}=require('../dist/atlas-search.js');
const allPlaces=require('../dist/city/places.json');
const osmData=require('../dist/city/osm-centro.json');
const history=require('../dist/city/history-layers.json');
const market=history.phases.flatMap(p=>p.features).find(f=>f.id==='plaza-fueros');
assert(market);
history.phases.push({id:'desaparecida',features:[market]});
let selected;
function lookup(text,scope='building',lang='es'){
 return search({text,scope,lang,allPlaces,osmData,history,lostIds:[[market.id]],onHistory:(p,f)=>selected=f.id,locate:p=>selected=p});
}
assert.equal(lookup('Calle Dato','street').length,1);
assert.equal(lookup('Eduardo Dato Kalea','street','eu')[0].label,'Eduardo Dato Kalea');
assert.equal(lookup('catedral santa maria').length,1);
assert.match(lookup('udaletxea')[0].label,/Ayuntamiento/);
const markets=lookup('mercado de abastos');
assert.equal(markets.length,2);
markets.find(h=>h.kind==='Desaparecido').pick();
assert.equal(selected,'plaza-fueros');
markets.find(h=>h.kind==='Edificio').pick();
assert.equal(selected[4],'poi');
assert.equal(lookup('    ').length,0);
assert.equal(lookup('abcxyz').length,0);
console.log('Atlas search OK');
