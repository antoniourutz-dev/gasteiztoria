// Vitoria en 1812, tomada de la maqueta por épocas de `laboratorio3d`, pasada al encuadre métrico de la batalla.
//   node batalla3d/ciudad.mjs CARPETA_DE_TRABAJO CARPETA_PASEO   (antes que relieve.py y suelo.py)
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import {gzipSync} from 'node:zlib'
import {epoca,ground,preparar} from '../laboratorio3d/web/epocas.mjs'
import {relieve} from '../laboratorio3d/web/relieve.mjs'
import {aAtlas,aMetros} from '../laboratorio3d/web/marco.mjs'
const [trabajo,paseo]=process.argv.slice(2),raiz=path.join(import.meta.dirname,'..')
const crudo=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const caja=vm.createContext({})
vm.runInContext(fs.readFileSync(path.join(raiz,'dist/3d-data-v1.js'),'utf8')+';globalThis.datos=G',caja)
const G=caja.datos,EPOCA=7
preparar({grid:new Uint16Array(crudo(path.join(paseo,'assets/h.bin'))),relief:relieve(crudo(path.join(raiz,'laboratorio3d/relieve.bin'))),
  catastro:{},streetBlocks:JSON.parse(fs.readFileSync(path.join(paseo,'data/atlas.json'))),G})
const {pos,col}=epoca(EPOCA,false).solids,n=pos.length/3
// Decímetros para X y Z, 2 cm para la altura sobre la cota 500, y un índice de color por triángulo.
const xyz=new Int16Array(n*3),tinte=new Uint8Array(n/3),paleta=[],vistos=new Map()
for(let i=0;i<n;i++){
  const [x,z]=aMetros(pos[i*3],pos[i*3+2])
  xyz[i*3]=Math.round(x*20);xyz[i*3+1]=Math.round((pos[i*3+1]+10)*50);xyz[i*3+2]=Math.round(z*20)
}
for(let t=0;t<n/3;t++){
  const k=[...col.subarray(t*12,t*12+3)].join()
  if(!vistos.has(k)){vistos.set(k,paleta.length);paleta.push(k.split(',').map(Number))}
  tinte[t]=vistos.get(k)
}
if(paleta.length>256)throw Error('Demasiados colores')
const cab=Buffer.from(JSON.stringify({triangulos:n/3,paleta}));const largo=Buffer.alloc(4);largo.writeUInt32LE(cab.length)
fs.mkdirSync(path.join(import.meta.dirname,'datos'),{recursive:true})
const por=[0,1,2].map(c=>{const a=new Int16Array(n);let v=0;for(let i=0;i<n;i++){a[i]=xyz[i*3+c]-v;v=xyz[i*3+c]}const b=Buffer.from(a.buffer);return Buffer.concat([b.filter((_,i)=>!(i&1)),b.filter((_,i)=>i&1)])})
fs.writeFileSync(path.join(import.meta.dirname,'datos/ciudad.bin'),gzipSync(Buffer.concat([largo,cab,...por,Buffer.from(tinte)]),{level:9}))
const N=277,h=[]
for(let j=0;j<N;j++)for(let i=0;i<N;i++)h.push(+(ground(...aAtlas(-2208+i*16,-2208+j*16))+510).toFixed(2))
fs.writeFileSync(path.join(trabajo,'colina.json'),JSON.stringify({x0:-2208,paso:16,n:N,h}))
fs.writeFileSync(path.join(trabajo,'ciudad.json'),JSON.stringify({calles:G.R.filter(r=>r[0]<=EPOCA).map(([,w,p])=>[w,p.map(q=>aMetros(...q).map(v=>+v.toFixed(1)))])}))
console.log(n/3,'triángulos',paleta.length,'colores')
