// Reparte la malla base en un archivo por tesela, para pedir solo las que se ven.
import fs from 'node:fs'
import {join} from 'node:path'
const out=process.argv[2],read=f=>fs.readFileSync(new URL(f,import.meta.url)),table=JSON.parse(read('fotogrametria.json')),data=read('fotogrametria.bin')
table.base.forEach((t,i)=>{
  const start=t.pos[0],end=t.foto[0]+t.foto[1]
  fs.writeFileSync(join(out,'tiles','malla-'+i+'.z'),data.subarray(start,end))
  for(const k of['pos','uv','index','foto'])t[k][0]-=start
})
fs.writeFileSync(join(out,'fotogrametria.json'),JSON.stringify(table))
console.log(table.base.length,'teselas de la malla fotográfica',data.length,'bytes')
