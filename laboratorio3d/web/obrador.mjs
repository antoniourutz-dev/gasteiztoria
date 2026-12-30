// Genera cada época fuera del hilo principal. La interfaz sigue respondiendo mientras tanto.
import {conModelos,epoca,ground,preparar} from './epocas.mjs'
import {santaMaria} from './santamaria.mjs'
import {catedralNueva} from './catedralnueva.mjs'
import {coloresSuelo,nodos,normales,sobreMalla} from './suelo.mjs'
import {leerEntorno,zonas} from './entorno.mjs'
import {triangular} from './plano.mjs'
let mesh,start
const ready=new Promise(resolve=>start=resolve)
onmessage=async({data})=>{
  if(data.datos){
    preparar(data.datos);mesh=nodos(ground)
    const obras={santa:santaMaria().done(),nueva:catedralNueva().done()}
    for(const o of Object.values(obras))o.nor=normales(o.pos)
    postMessage({suelo:mesh,obras},Object.values(obras).flatMap(o=>Object.values(o).map(a=>a.buffer)));start();return
  }
  if(data.plano){const plano=triangular(data.plano);postMessage({plano},[plano.pos.buffer,plano.index.buffer]);return}
  await ready
  if(data.entorno){
    const e=leerEntorno(data.entorno),{refs,anio,plantas,alto,base,modo}=e
    postMessage({censo:{refs,anio,plantas,alto,base,modo}})
    const singular=ref=>data.singulares.includes(ref)
    let last=performance.now()
    for(const zona of zonas(e,sobreMalla(mesh.alturas),singular)){
      postMessage({zona},[zona.pos,zona.nor,zona.col,zona.muro,zona.index].map(a=>a.buffer))
      // Deja pasar las épocas que se hayan pedido mientras tanto.
      if(performance.now()-last>60){await new Promise(r=>setTimeout(r));last=performance.now()}
    }
    postMessage({censado:true});return
  }
  const {n,foto,modelos}=data
  conModelos(modelos)
  const {flats,solids,trees,traza,monte,marco}=epoca(n,foto)
  flats.nor=normales(flats.pos);solids.nor=normales(solids.pos)
  const colores=coloresSuelo(mesh.alturas,n)
  postMessage({n,foto,flats,solids,trees,colores,traza,monte,marco},[...[flats,solids].flatMap(l=>[l.pos.buffer,l.col.buffer,l.nor.buffer,l.cara.buffer]),trees.buffer,colores.buffer,traza.planta.buffer,traza.clase.buffer,monte.buffer])
}
