// Translate editorial qualifiers without changing archival references or licences.
function creditText(value,language){
 const eu=language==='eu';
 return (value||'')
  .replaceAll('Eusko Jaurlaritza / Gobierno Vasco',eu?'Eusko Jaurlaritza':'Gobierno Vasco')
  .replaceAll('Arabako Foru Aldundia / Diputación Foral de Álava',eu?'Arabako Foru Aldundia':'Diputación Foral de Álava')
  .replace(/autor no indicado(?: \/ egilea zehaztu gabe)?/g,eu?'egilea zehaztu gabe':'autor no indicado');
}
