// Copia las teselas propias de la malla fotográfica y anota cuáles son en la tabla que lee la página.
import fs from 'node:fs'
import {join} from 'node:path'
const out=process.argv[2],here=f=>new URL(f,import.meta.url),table=JSON.parse(fs.readFileSync(here('fotogrametria.json')));let bytes=0
table.propias=fs.readdirSync(here('malla/')).filter(f=>f.endsWith('.bin')).map(f=>parseInt(f)).sort((a,b)=>a-b)
for(const i of table.propias){const b=fs.readFileSync(here('malla/'+i+'.bin'));bytes+=b.length;fs.writeFileSync(join(out,'tiles','malla-'+i+'.z'),b)}
fs.writeFileSync(join(out,'fotogrametria.json'),JSON.stringify(table))
console.log(table.propias.length,'teselas propias de la malla fotográfica,',bytes,'bytes')
