import {strict as assert} from 'node:assert'
import {marks,solar} from './web/sol.mjs'
import {readFileSync as file} from 'node:fs'
import {inflateSync} from 'node:zlib'
const data=JSON.parse(inflateSync(Buffer.from(file(new URL('./ciudad.deflate64',import.meta.url),'utf8'),'base64')))
const groups=JSON.parse(file(new URL('./hitos.json',import.meta.url)))
const keys=new Set()
for(const h of groups){
  assert(h.es&&h.eu&&h.detalle.length===2&&h.doc.startsWith('https://'))
  const hit=data.edificios.filter(([ref])=>h.refs?.includes(ref.slice(4))||h.prefijos?.some(k=>ref.slice(4).startsWith(k)))
  assert(hit.length||h.id==='blanca')
  for(const [ref] of hit){assert(!keys.has(ref));keys.add(ref)}
}
console.log(groups.length,'modelos,',keys.size,'huellas reemplazadas en la vista actual')
for(const d of ['2026-03-20','2026-06-21','2026-09-21','2026-12-21']){
  const t=marks(d),noon=solar(d,t.noon)
  assert(Math.abs(noon.az-180)<1.5)
  assert(solar(d,0).angle<0&&solar(d,t.night).angle<0)
  assert(solar(d,t.dawn).dir[0]>0&&solar(d,t.dusk).dir[0]<0)
  for(const m of [0,90,120,240,600,720,840,1150,1439]){
    const p=solar(d,m)
    assert(Math.abs(Math.hypot(...p.dir)-1)<1e-6)
    assert.equal(p.time,[Math.floor(m/60),m%60].map(k=>String(k).padStart(2,'0')).join(':'))
  }
  console.log(d,t.sunrise,t.sunset,noon.time,noon.angle.toFixed(2),noon.az.toFixed(2))
}
assert(Math.abs(solar('2026-06-21',marks('2026-06-21').noon).angle-70.6)<.5)
assert(Math.abs(solar('2026-12-21',marks('2026-12-21').noon).angle-23.7)<.5)
assert.equal(solar('2026-03-29',155).time,'03:35')
for(const d of ['2026-03-29','2026-10-25']){
 assert.equal(solar(d,35).time,'00:35')
 assert.equal(solar(d,100).time,'01:40')
 assert.equal(solar(d,200).time,'03:20')
}
