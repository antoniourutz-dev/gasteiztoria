// Genera cada época fuera del hilo principal. La interfaz sigue respondiendo mientras tanto.
import {conModelos,epoca,ground,preparar} from './epocas.mjs'
import {santaMaria} from './santamaria.mjs'
import {coloresSuelo,nodos,normales} from './suelo.mjs'
let mesh,start
const ready=new Promise(resolve=>start=resolve)
onmessage=async({data})=>{
  if(data.datos){
    preparar(data.datos);mesh=nodos(ground)
    const santa=santaMaria().done();santa.nor=normales(santa.pos)
    postMessage({suelo:mesh,santa},Object.values(santa).map(a=>a.buffer));start();return
  }
  await ready
  const {n,foto,modelos}=data
  conModelos(modelos)
  const {flats,solids,trees}=epoca(n,foto)
  flats.nor=normales(flats.pos);solids.nor=normales(solids.pos)
  const colores=coloresSuelo(mesh.alturas,n)
  postMessage({n,foto,flats,solids,trees,colores},[...[flats,solids].flatMap(l=>[l.pos.buffer,l.col.buffer,l.nor.buffer]),trees.buffer,colores.buffer])
}
