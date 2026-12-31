import {strict as assert} from 'node:assert'
import {marks,solar} from './web/sol.mjs'
import {readFileSync as file,readdirSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
const data=JSON.parse(inflateSync(Buffer.from(file(new URL('./ciudad.deflate64',import.meta.url),'utf8'),'base64')))
const groups=JSON.parse(file(new URL('./hitos.json',import.meta.url)))
const keys=new Set()
for(const h of groups){
  assert(h.es&&h.eu&&h.detalle.length===2&&h.doc.startsWith('https://'))
  const hit=data.edificios.filter(([ref])=>h.refs?.includes(ref.slice(4))||h.prefijos?.some(k=>ref.slice(4).startsWith(k)))
  assert(hit.length||h.id==='blanca'||h.propio)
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
// Resto de la ciudad: censo legible, sin repetir el levantamiento, y zonas ordenadas por año.
{
  const {leerEntorno,recinto,zonas,PRIMERA}=await import('./web/entorno.mjs')
  const e=leerEntorno(file(new URL('./entorno.bin',import.meta.url))),centro=new Set(data.edificios.map(([ref])=>ref))
  assert(e.n>21000&&PRIMERA+e.n<32768&&new Set(e.refs).size>e.n*.95&&!e.refs.some(k=>centro.has(k)))
  const medidas=e.modo.filter(Boolean).length,nueva=e.refs.filter(k=>k==='59590747000001').length
  assert(medidas/e.n>.7&&nueva===1)
  e.anio.forEach((y,i)=>assert((y===0||y>1000&&y<2027)&&e.alto[i]>=20&&e.alto[i]<1100,e.refs[i]))
  let casas=0;const niveles=[0,0,0,0]
  for(const z of zonas(e,()=>0,k=>k==='59590747000001')){
    assert(z.anios.every((y,i)=>!i||y>z.anios[i-1])&&z.fines.at(-1).reduce((a,b)=>a+b)===z.index.length)
    assert(z.fines.every((f,i)=>f[0]>(z.fines[i-1]?.[0]||0)&&f.every((n,k)=>!k||n<=f[k-1])&&f.every((n,k)=>n>=(z.fines[i-1]?.[k]||0))))
    z.fines.at(-1).forEach((n,k)=>niveles[k]+=n/3)
    assert(z.index.every(i=>i<z.pos.length/4)&&z.pos.every(v=>Math.abs(v)<32000))
    const ids=new Set();for(let i=3;i<z.muro.length;i+=4)ids.add(z.muro[i])
    casas+=ids.size
  }
  const recintos=e.refs.filter((_,i)=>recinto(e,i)).length;assert(recintos>5&&recintos<15);assert.equal(casas,e.n-1-recintos);assert(niveles[2]<niveles[0]*.55,'detalle lejano')
  console.log(e.n,'edificios fuera del centro,',medidas,'con altura medida,',niveles.join(' / '),'triángulos, de cerca a lejos')
}
// Edificios desaparecidos: cada uno, en las épocas en que se ve, y ninguno hoy.
{
  const {EPOCAS,leerEntorno,NIVELES,perdidas}=await import('./web/entorno.mjs'),e=leerEntorno(file(new URL('./perdidos.bin',import.meta.url)))
  assert(e.n>1000&&e.desde.length===e.n&&e.desde.every((d,i)=>EPOCAS.includes(d)&&EPOCAS.includes(e.hasta[i])&&d<=e.hasta[i]))
  assert(e.altos.every(h=>h>=20&&h<400)&&e.anillos.every(([r,patio])=>r.length===(patio?32:4)&&r.every(p=>p.every(v=>Math.abs(v)<3100))))
  const vistos=EPOCAS.map(()=>new Set()),PRIMERA=32000
  for(const z of perdidas(e,()=>0,PRIMERA)){
    assert(z.tramos.length===EPOCAS.length*NIVELES.length&&z.index.every(i=>i<z.pos.length/4))
    EPOCAS.forEach((n,k)=>{const [a,m]=z.tramos[k*NIVELES.length];for(let i=a;i<a+m;i++)vistos[k].add((z.muro[z.index[i]*4+3]&65535)-PRIMERA)})
  }
  EPOCAS.forEach((n,k)=>assert.deepEqual([...vistos[k]].sort((a,b)=>a-b),[...e.desde.keys()].filter(i=>e.desde[i]<=n&&n<=e.hasta[i])))
  const b=inflateSync(file(new URL('./arbolado.bin',import.meta.url))),h=b.readUInt32LE(0),{n}=JSON.parse(b.subarray(4,4+h)),arboles=Object.values(n).reduce((a,b)=>a+b)
  assert.deepEqual(Object.keys(n).map(Number),EPOCAS);assert.equal(b.length,4+h+arboles*6)
  console.log(e.n,'edificios desaparecidos,',vistos.map(s=>s.size).join(' / '),'en 1932, 1956, 1977 y 1991, y',Object.values(n).join(' / '),'árboles')
}
// Terreno: los dos detalles cubren lo mismo, sin grietas ni caras vueltas.
{
  const {lado,posiciones}=await import('./web/suelo.mjs'),{pos,fino,claro}=posiciones(new Float32Array(lado*lado)),borde=pos.at(-1)
  for(const lista of [fino,claro]){
    const aristas=new Set();let area=0
    for(let t=0;t<lista.length;t+=3){
      const [a,b,c]=lista.subarray(t,t+3),s=(pos[b*3]-pos[a*3])*(pos[c*3+2]-pos[a*3+2])-(pos[c*3]-pos[a*3])*(pos[b*3+2]-pos[a*3+2])
      assert(s<0);area-=s/2;for(const [p,q]of[[a,b],[b,c],[c,a]])aristas.add(p*1e6+q)
    }
    assert(Math.abs(area/(4*borde*borde)-1)<1e-6)
    const fuera=i=>Math.max(Math.abs(pos[i*3]),Math.abs(pos[i*3+2]))>borde-1
    for(const k of aristas){const a=Math.floor(k/1e6),b=k%1e6;assert(aristas.has(b*1e6+a)||fuera(a)&&fuera(b),'grieta')}
  }
  console.log('terreno de cerca y de lejos:',fino.length/3,'y',claro.length/3,'triángulos')
}
// Calles, nombres y malla fotográfica.
{
  const {triangular}=await import('./web/plano.mjs'),here=f=>new URL(f,import.meta.url)
  const plano=triangular(file(here('./plano.bin')))
  assert(plano.index.length>300000&&plano.index.every(i=>i<plano.pos.length/2),'plano')
  const {calles,barrios}=JSON.parse(file(here('./rotulos.json')))
  assert(calles.length>800&&calles.some(([es,eu])=>/Cuchillería/.test(es)&&/Aiztogile/.test(eu)))
  assert(calles.every(([es,,rango,anio,ejes])=>es&&rango>=0&&rango<5&&anio>=0&&anio<2027&&ejes.length&&ejes.every(e=>e.length>3&&e.length%2===0)))
  assert(barrios.length>70&&barrios.every(([es,,x,z,anio])=>es&&Math.abs(x)<7000&&Math.abs(z)<7000&&anio<2027))
  const malla=JSON.parse(file(here('./fotogrametria.json'))),n=malla.rutas.length
  assert(n>9000&&malla.padre.length===n&&malla.origen.length===n*3&&malla.caja.length===n*6)
  assert(malla.padre.every((p,i)=>p<n&&p!==i))
  // Toda la ciudad tiene su tesela propia más gruesa, y cada archivo cuadra con su cabecera.
  const propias=new Set(readdirSync(here('./malla/')).map(f=>parseInt(f)))
  assert(malla.rutas.every((r,i)=>!r.startsWith('L6/')||propias.has(i))&&[...propias].every(i=>/^L[643]/.test(malla.rutas[i])))
  for(const i of [...propias].slice(0,40)){
    const b=file(here('./malla/'+i+'.bin')),[vertices,indices,,,,geo]=[4,8,12,16,20,24].map(k=>b.readUInt32LE(k))
    assert(b.readFloatLE(0)>0&&vertices>3&&indices%3===0&&b.subarray(32+geo+1,32+geo+7).toString()==='KTX 20',malla.rutas[i])
  }
  console.log(calles.length,'calles con nombre,',barrios.length,'barrios,',n,'teselas de la malla de 2026')
}
