import {ground,preparar,river} from './epocas.mjs'
import {aAtlas,muralla} from './marco.mjs'
import {coloresSuelo,nodos,normales,lado,posiciones} from './suelo.mjs'
import {santaMaria,SUELO,medir} from './santamaria.mjs'
import {casco} from './casas.mjs'
onmessage=({data:{grid,relief,datos,west,east}})=>{
  preparar({grid,relief,catastro:{},streetBlocks:{},G:{B:[],R:[]}})
  const altura=(x,z)=>ground(...aAtlas(x,z)),templo=santaMaria()
  const c=casco(datos,altura,{west,east,rio:river})
  // Terreno: bajo la catedral se allana a la cota de la obra.
  const mesh=nodos(altura),{pos,fino:index}=posiciones(mesh.alturas),urbe=new Float32Array(pos.length/3)
  for(let i=0;i<urbe.length;i++){
    const [x,y,z]=[pos[i*3],pos[i*3+1],pos[i*3+2]],[u,v]=medir(x,z)
    if(u>-37&&u<17&&Math.abs(v)<13||Math.abs(u)<7&&Math.abs(v)<24||u>-9&&u<13&&v>25&&v<40)pos[i*3+1]=Math.min(y,SUELO-4.6)
    const zona=Math.hypot(x,z)<900&&c.zonaDe(x,z)
    urbe[i]={suso:930,oeste:1200,este:1254}[zona]||(z>-115&&z<650&&Math.abs(x)<330?1845:Math.hypot(x,z+300)<420?1890:5000)
  }
  const lots={santa:templo.done()}
  for(const k of ['antes','medido','lejos','defensa','suelo'])lots[k]=c[k].done()
  for(const k in lots)lots[k].nor=normales(lots[k].pos)
  const colores=coloresSuelo(mesh.alturas,0),trees=[]
  let s=7;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<1500;i++){
    const a=r()*6.283,d=260+r()**1.6*1500,x=30+Math.cos(a)*d*.8,z=-320+Math.sin(a)*d
    if(c.zonaDe(x,z)||Math.hypot(x-18,z+18)<78)continue // ni en la villa ni en la futura Plaza Nueva
    const h=6+r()*8;trees.push(x,altura(x,z)-.3,z,h,h*(.2+r()*.13),r(),0)
  }
  const plantado=Float32Array.from(datos.arboles.flatMap(([x,z,y,h,d],i)=>[x/10,altura(x/10,z/10)-.2,z/10,h/10*1.05,d/20,(i*.618)%1,0]))
  const campo=new Float32Array(trees)
  postMessage({lots,fichas:c.fichas,rangos:c.rangos,suelo:{pos,index,urbe,colores},campo,plantado},[...Object.values(lots).flatMap(l=>Object.values(l).map(a=>a.buffer)),pos.buffer,index.buffer,urbe.buffer,colores.buffer])
}
