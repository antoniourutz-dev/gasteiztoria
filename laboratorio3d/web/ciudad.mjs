// La ciudad en quince épocas sobre un solo motor. La página /3d pone la interfaz; aquí solo hay escena.
import {unzlibSync} from 'fflate'
import {T,aclarar,anotar,arboles,escenario,leer,malla,mallas,materia,movil,soltar,sombraVida,uniformes,zonaCenso} from './nucleo.mjs'
import {aAtlas,aMetros,matriz} from './marco.mjs'
import {anios,ground,preparar} from './epocas.mjs'
import {posiciones} from './suelo.mjs'
import {relieve} from './relieve.mjs'
import {calles} from './calles.mjs'
import {marks} from './sol.mjs'
import {EPOCAS,NIVELES,PRIMERA} from './entorno.mjs'
import {globo} from './globo.mjs'
import {foto3d} from './foto3d.mjs'
import {recuadros,suelos} from './tapiz.mjs'
import {volumen} from './volumen.mjs'
import {realismo} from './realismo.mjs'
import {rotulos} from './rotulos.mjs'
import {campoDe,piel,vestir} from './piel.mjs'
import {color} from './color.mjs'
import {LEJOS as LARGO,trazas} from './traza.mjs'

const NOVENTA=9 // 1888: primera época con edificios del catastro
const LEJOS=2.4 // metros por píxel a partir de los que basta el terreno claro
const CENTRO=[.28,.33,.4,.4] // parte de la imagen aérea con segunda textura
const sat=n=>Math.min(1,Math.max(0,n))
const suave=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const lin=hex=>hex.match(/../g).map(a=>Math.round((parseInt(a,16)/255)**2.2*255)).join()
const HUECOS=new Set(['655f58','947866','50463f'].map(lin))
const TEJAS=new Set(['bc6749','ab523d','ce7250','ad604b','b85741','c17551','ae5037'].map(lin))

export async function ciudad(canvas,{base,paseo,G,fotos,capas,aviso}){
  const world=escenario(canvas,{soles:2}),{renderer,scene,camera}=world
  // Si el navegador retira la tarjeta gráfica, casi todo vive solo allí: al volver al atlas se carga de nuevo la página, en el mismo sitio.
  const contacto=volumen(renderer),calma=realismo(world);let realista=false
  let perdido=false;canvas.addEventListener('webglcontextrestored',()=>{perdido=true;aviso(true)})
  vestir(renderer,base,movil,()=>aviso(true))
  const [grid,relief,catastro,streetBlocks,index,records,campo]=await Promise.all([
    leer(paseo,'assets/h.bin').then(b=>new Uint16Array(b)),leer(base,'relieve.bin').then(relieve),
    leer(base,'catastro.json','json'),leer(paseo,'data/atlas.json','json'),
    leer(base,'tiles/index.json','json'),leer(base,'tiles/hitos.json','json'),leer(base,'campo.bin').then(b=>unzlibSync(new Uint8Array(b)).slice().buffer)])
  preparar({grid,relief,catastro,streetBlocks,G})
  const worker=new Worker(base+'obrador.js')
  worker.postMessage({datos:{grid,relief,catastro,streetBlocks,campo,G:{B:G.B,R:G.R,core:G.core,west:G.west,east:G.east}}})
  const metros=new T.Group();metros.matrixAutoUpdate=false;metros.matrix.fromArray(matriz);scene.add(metros)

  // Terreno: una malla de posiciones, un juego de colores por época.
  const base3=new T.BufferGeometry(),suelo3={};let obras
  const ready=new Promise((resolve,reject)=>{
    worker.onerror=e=>reject(Error(e.message||'obrador'))
    worker.addEventListener('message',function first({data}){
      if(!data.suelo)return
      worker.removeEventListener('message',first)
      const {pos,uv,fino,claro}=posiciones(data.suelo.alturas)
      base3.setAttribute('position',new T.BufferAttribute(pos,3))
      obras=data.obras
      suelo3.fino=new T.BufferAttribute(fino,1);suelo3.claro=new T.BufferAttribute(claro,1)
      base3.setIndex(suelo3.fino);base3.computeVertexNormals();base3.computeBoundingSphere()
      resolve()
    })
  })

  // Fotografías aéreas y planos sobre el terreno.
  const blank=new T.DataTexture(new Uint8Array([150,150,130,255]),1,1);blank.needsUpdate=true
  const nada=new T.DataTexture(new Uint8Array(4),1,1);nada.needsUpdate=true
  const pictures=new Map()
  function pintar(layers,rect){
    const c=document.createElement('canvas');c.width=c.height=movil?1024:2048
    const x=c.getContext('2d'),[u,v,w,h]=rect,k=c.width
    x.setTransform(k/w,0,0,k/h,-u*k/w,-v*k/h)
    for(const [im,a,b,p,q]of layers)x.drawImage(im,a,b,p,q)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    renderer.initTexture(t);c.width=c.height=1
    return t
  }
  function imagen(n){
    if(!pictures.has(n)){
      pictures.set(n,null)
      fotos(n).then(layers=>{
        if(!layers.length){pictures.delete(n);return}
        for(const [k,v]of pictures)if(v&&pictures.size>3&&k!==state.year&&k!==state.left){v.forEach(t=>t.dispose());pictures.delete(k)}
        pictures.set(n,[pintar(layers,[0,0,1,1]),pintar(layers,CENTRO)]);aviso()
      }).catch(()=>pictures.delete(n))
    }
    return pictures.get(n)
  }

  // Épocas generadas, con las vecinas ya preparadas para que la línea de tiempo no espere.
  const eras=new Map(),asked=new Set()
  const state={year:5,left:2,split:false}
  const key=n=>n+(capas(n)?'f':'')
  const modelos=n=>records.filter(r=>r.nace<=anios[n]).map(r=>r.id)
  function pedir(n){
    const k=key(n)
    if(n<0||n>14||eras.has(k)||asked.has(k))return
    if(n>9&&n<14)pedirVuelos()
    asked.add(k);worker.postMessage({n,foto:capas(n),modelos:modelos(n)})
  }
  const solido=materia({casas:true}),planta=trazas(renderer,movil)
  // De la cuadrícula del atlas a los metros del levantamiento, para leer el campo.
  {const o=aMetros(0,0),i=aMetros(1,0),k=aMetros(0,1);uniformes.aMetro.value.set(i[0]-o[0],k[0]-o[0],o[0],i[1]-o[1],k[1]-o[1],o[1],0,0,1)}
  worker.addEventListener('message',({data})=>{
    if(data.censo||data.zona||data.censado||data.perdidos||data.falta){censar(data);return}
    if(data.suelo)return
    if(data.plano){finas.dibujar(data.plano);return}
    const k=data.n+(data.foto?'f':''),group=new T.Group()
    const vista={foto:{value:blank},fotoCentro:{value:blank},marcoCentro:{value:new T.Vector4(...CENTRO)},fotoK:{value:0},fina0:{value:blank},fina1:{value:blank},marcoF0:{value:new T.Vector3(0,0,1)},marcoF1:{value:new T.Vector3(0,0,1)},finaK:{value:0},hundir:{value:0},...color(data.n,base,aviso)}
    const velo={velo:{value:1}}
    const g=new T.BufferGeometry()
    g.setAttribute('position',base3.attributes.position);g.setAttribute('normal',base3.attributes.normal);g.setIndex(base3.index)
    g.setAttribute('color',new T.BufferAttribute(data.colores,4,true));g.boundingSphere=base3.boundingSphere
    const monte=new T.DataTexture(data.monte,256,256,T.RGFormat);monte.minFilter=monte.magFilter=T.LinearFilter;monte.needsUpdate=true
    const campo={trazaC:{value:nada},trazaL:{value:nada},sombraC:{value:nada},monte:{value:monte},marcoC:{value:new T.Vector3(...data.marco)},marcoL:{value:LARGO},siglo_:{value:new T.Vector4(data.n<11?1:.5,data.n<4?0:data.n<6?.35:data.n<7?.7:1,+(data.n>11),0)}}
    const trazo=new T.BufferGeometry();trazo.setAttribute('position',new T.BufferAttribute(new Float32Array(data.traza.planta.length/2*3),3));trazo.setAttribute('planta',new T.BufferAttribute(data.traza.planta,2));trazo.setAttribute('clase',new T.BufferAttribute(data.traza.clase,4,true))
    const floor=new T.Mesh(g,materia({foto:vista,campo}));floor.receiveShadow=true;floor.renderOrder=1 // después de las casas: lo que tapan no se calcula
    const flats=malla(data.flats,materia({velo,extra:{transparent:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}}))
    flats.castShadow=false;soltar(g.attributes.color,...Object.values(flats.geometry.attributes))
    const solids=malla(data.solids,solido),trees=arboles(data.trees)
    group.add(floor,flats,solids,trees);group.visible=false;scene.add(group)
    asked.delete(k)
    eras.set(k,{n:data.n,foto:data.foto,group,floor,flats,solids,trees,vista,velo,campo,trazo,used:performance.now()})
    const keep=movil?3:5
    while(eras.size>keep){
      // `shown` es un vector, incluso con las dos mitades ocultas. Proteger
      // también los años pedidos que aún no han llegado a la pantalla.
      const [old,e]=[...eras].filter(([q,e])=>q!==key(state.year)&&(!state.split||q!==key(state.left))
        &&!e.shown?.[0]&&!(state.split&&e.shown?.[1])).sort((a,b)=>a[1].used-b[1].used)[0]||[]
      if(!e)break
      e.group.removeFromParent();e.floor.geometry.deleteAttribute('position');e.floor.geometry.deleteAttribute('normal');e.floor.geometry.setIndex(null)
      for(const o of [e.floor,e.flats,e.solids]){o.geometry.dispose();if(o!==e.solids)o.material.dispose()}
      e.trees.geometry.dispose();e.trees.material.dispose();e.trees.customDepthMaterial.dispose();e.trazo.dispose();e.campo.monte.value.dispose()
      eras.delete(old)
    }
    aviso()
  })

  // Edificios medidos: un solo juego de vértices y un índice por época.
  // La ciudad real en 3D y las fotografías aéreas finas llegan después, sin frenar la maqueta.
  const finas=suelos(renderer,base,aviso);let real=null,pedida=0
  const tapado=[]
  function pedirReal(){if(!pedida){pedida=performance.now();foto3d({scene,renderer,base,aviso}).then(m=>{real=m;aviso(true)}).catch(e=>console.error(e))}}
  const tiles=[],partes=[],monuments=[],medido=materia({lineal:true,piezas:true})
  const refs=records.flatMap(r=>(r.refs||[]).map(k=>[k,r])),prefijos=records.flatMap(r=>(r.prefijos||[]).map(k=>[k,r]))
  const singular=ref=>refs.find(([k])=>k===ref)?.[1]||prefijos.find(([k])=>ref.startsWith(k))?.[1]
  function tesela(mesh,id){
    const rows=mesh.userData.partes,first=partes.length,ids=new Uint16Array(mesh.geometry.attributes.position.count),win=new Uint8Array(ids.length/3)
    rows.forEach((p,i)=>{p.singular=singular(p.ref.slice(4));ids.fill(first+i,p.inicio*3,p.fin*3);partes.push(p)})
    const data=anotar(mesh,col=>{
      for(const p of rows){
        const grade={documentado:2,interpretado:1,conjetural:0}[p.evidencia]
        for(let j=p.inicio;j<p.fin;j++){
          const roof=j>=p.cubierta,hole=!roof&&HUECOS.has(col[j*12]+','+col[j*12+1]+','+col[j*12+2])
          win[j]=+hole
          const mark=(roof?(p.subida?3:2):hole?6:0)|(roof?Math.min(1,grade):grade)<<4
          for(let k=0;k<12;k+=4)col[j*12+k+3]=mark
        }
      }
    })
    const m=malla(data,medido);m.geometry.setAttribute('pieza',new T.BufferAttribute(ids,1))
    m.geometry.computeBoundingSphere();soltar(m.geometry.attributes.color)
    const [i,j]=id.split('_').map(Number)
    metros.add(m);tiles.push({mesh:m,rows,win,geos:new Map(),x:(i-2)*350,z:(j-3)*350,base:m.geometry})
  }
  // Primero los muros y cubiertas; los huecos, al final: de lejos basta con recortar el rango.
  function indice(tile,n){
    if(tile.geos.has(n))return tile.geos.get(n)
    const year=anios[n]===2025?2026:anios[n],body=[],holes=[]
    for(const p of tile.rows){
      if(p.singular&&p.singular.nace<=year||(p.anio||(year===2026?0:9999))>year)continue
      for(let i=p.inicio;i<p.fin;i++)(tile.win[i]?holes:body).push(i*3,i*3+1,i*3+2)
    }
    const g=new T.BufferGeometry()
    for(const k in tile.base.attributes)g.setAttribute(k,tile.base.attributes[k])
    g.setIndex(new T.BufferAttribute(new Uint32Array(body.concat(holes)),1));g.boundingSphere=tile.base.boundingSphere
    g.userData={cuerpo:body.length,todo:body.length+holes.length}
    tile.geos.set(n,g)
    if(tile.geos.size>4){const [k,old]=tile.geos.entries().next().value;for(const a in old.attributes)old.deleteAttribute(a);old.dispose();tile.geos.delete(k)}
    return g
  }
  // El resto de la ciudad se pide una vez, al llegar a la primera época con catastro.
  const zonas=[],fachadas=materia({fachada:true});let censo=null,pedido=false,completo=false
  function pedirCenso(){
    if(pedido)return
    pedido=true
    leer(base,'entorno.bin').then(b=>worker.postMessage({entorno:b,singulares:records.flatMap(r=>r.censo||[])},[b])).catch(e=>{console.error(e);completo=true})
  }
  // Lo que se ve en los vuelos de 1932 a 1991 y ya no está: edificios y arbolado.
  const faltas=[];let ausentes=null,vuelos=false
  function pedirVuelos(){
    if(vuelos)return
    vuelos=true
    const abrir=b=>unzlibSync(new Uint8Array(b)).slice().buffer
    leer(base,'arbolado.bin').then(b=>{const a=abrir(b);worker.postMessage({arbolado:a},[a])}).catch(e=>{console.error(e);worker.postMessage({arbolado:null})})
  }
  let calles_=false
  function pedirPlano(){if(!calles_){calles_=true;leer(base,'plano.bin').then(b=>worker.postMessage({plano:b},[b])).catch(console.error)}}
  let avisada=0
  function censar(data){
    if(data.censo){censo=data.censo;return}
    if(data.perdidos){ausentes=data.perdidos;return}
    if(data.falta){
      const mesh=zonaCenso(data.falta,fachadas);mesh.visible=false;metros.add(mesh);mesh.updateWorldMatrix(true,false)
      const {center,radius}=mesh.geometry.boundingSphere
      faltas.push({mesh,tramos:data.falta.tramos,centro:center.clone().applyMatrix4(mesh.matrixWorld),radio:radius*mesh.matrixWorld.getMaxScaleOnAxis()});aviso(true);return
    }
    if(data.censado){completo=true;leer(base,'perdidos.bin').then(b=>worker.postMessage({perdidos:b,primera:PRIMERA+censo.anio.length},[b])).catch(console.error);aviso(true);return}
    const mesh=zonaCenso(data.zona,fachadas);mesh.visible=false
    metros.add(mesh);mesh.updateWorldMatrix(true,false)
    const {center,radius}=mesh.geometry.boundingSphere,escala=mesh.matrixWorld.getMaxScaleOnAxis()
    zonas.push({mesh,anios:data.zona.anios,fines:data.zona.fines,inicios:data.zona.inicios,centro:center.clone().applyMatrix4(mesh.matrixWorld),radio:radius*escala})
    if(performance.now()-avisada>250){avisada=performance.now();aviso(true)}
  }
  function fichaCenso(i){
    if(i>=censo.anio.length){
      i-=censo.anio.length
      return {perdido:true,desde:anios[ausentes.desde[i]],hasta:anios[ausentes.hasta[i]],plantas:ausentes.plantas[i],nave:ausentes.uso[i]===3,altura:ausentes.alto[i]/10,evidencia:'interpretado',altura_fuente:'vuelo'}
    }
    const h=censo.alto[i]/10,base=censo.base[i]
    return {ref:censo.refs[i],anio:censo.anio[i],plantas:censo.plantas[i],altura:h,cota:base>-32768?510+base/10:null,
      evidencia:censo.modo[i]?'documentado':censo.plantas[i]?'interpretado':'conjetural',altura_fuente:censo.modo[i]===2?'malla2026':censo.modo[i]?'lidar2012':censo.plantas[i]?'plantas':'supuesta'}
  }
  let hoy=null,cargado=false
  async function medir(){
    const ids=Object.keys(index.teselas['2026']).sort((a,b)=>Math.abs(a[0]-2)+Math.abs(a[2]-3)-Math.abs(b[0]-2)-Math.abs(b[2]-3))
    const [hits,rows,network]=await Promise.all([mallas(base,'tiles/hitos.bin'),leer(base,'tiles/arboles.json','json'),leer(base,'tiles/calles.json','json')])
    for(const m of hits){
      if(m.name==='santa')continue
      const ficha=records.find(r=>r.id===m.name)
      if(m.geometry.index)m.geometry=m.geometry.toNonIndexed()
      const data=anotar(m,(col,pos)=>{
        for(let j=0;j<col.length;j+=12){
          const c=col[j]+','+col[j+1]+','+col[j+2],k=j/4*3,n=(pos[k+5]-pos[k+2])*(pos[k+6]-pos[k])-(pos[k+3]-pos[k])*(pos[k+8]-pos[k+2]),plano=Math.abs(n)>.2*Math.hypot((pos[k+4]-pos[k+1])*(pos[k+8]-pos[k+2])-(pos[k+5]-pos[k+2])*(pos[k+7]-pos[k+1]),n,(pos[k+3]-pos[k])*(pos[k+7]-pos[k+1])-(pos[k+4]-pos[k+1])*(pos[k+6]-pos[k]))
          // Rojo y en pendiente, teja; con hueco, sombra; lo demás, piedra labrada.
          const t=HUECOS.has(c)?6:TEJAS.has(c)||plano&&col[j]>col[j+1]*2.1&&col[j]>40?3:5
          for(let q=3;q<12;q+=4)col[j+q]=t|16
        }
      })
      const mesh=malla(data,materia({lineal:true}));mesh.userData.ficha=ficha
      metros.add(mesh);monuments.push(mesh)
    }
    aviso(true)
    for(let i=0;i<ids.length;i+=3){
      const set=await Promise.all(ids.slice(i,i+3).map(id=>mallas(base,'tiles/'+id+'.bin')))
      set.forEach(([m],j)=>tesela(m,ids[i+j]))
      aviso(true)
      await new Promise(requestAnimationFrame)
    }
    const altura=(x,z)=>ground(...aAtlas(x,z))
    hoy=calles(metros,network,altura)
    const list=Object.values(rows).flat()
    const trees=arboles(Float32Array.from(list.flatMap(([x,z,y,h,d],i)=>[x/10,altura(x/10,z/10)-.2,z/10,h/10*1.05,d/20,(i*.618)%1,0])))
    hoy.parent.add(trees);hoy.arboles=trees;cargado=true;aviso(true)
  }

  const target=new T.Vector3(),eye=new T.Vector3(),v=new T.Vector3()
  let framed=''
  // Mirada desde el globo: posición y orientación propias, sin punto de giro sobre el suelo.
  function volar(v,w,h){
    framed='';if(camera.view)camera.clearViewOffset()
    camera.fov=v.fov;camera.aspect=w/h;camera.near=v.fuera?1:3;camera.far=42000
    camera.up.set(0,1,0);camera.position.set(v.ojo[0],v.ojo[1],v.ojo[2]);camera.rotation.set(v.alza,-v.giro,0,'YXZ')
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    target.set(v.mira[0],ground(...v.mira),v.mira[1])
    scene.fog.near=500;scene.fog.far=13200;piel.bruma.value.set(300,1/9000,0)
    return camera.userData.d=v.radio
  }
  function encuadrar(cam,w,h){
    piel.solDir.value.copy(world.direction)
    if(cam.vuelo)return volar(cam.vuelo,w,h)
    const {x,z,span,tilt,angle,px=.5,py=.5}=cam,id=[x,z,span,tilt,angle,px,py,w,h].join()
    if(id===framed)return camera.userData.d
    framed=id
    camera.fov=w<h?36:24;camera.aspect=w/h
    const d=span/(2*Math.tan(camera.fov*Math.PI/360)*camera.aspect)
    target.set(x,ground(x,z),z)
    eye.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(d).add(target)
    eye.y=Math.max(eye.y,ground(eye.x,eye.z)+3)
    camera.up.set(-Math.sin(angle)*Math.sin(tilt),Math.cos(tilt)+1e-6,-Math.cos(angle)*Math.sin(tilt))
    camera.position.copy(eye);camera.lookAt(target)
    camera.near=Math.max(1,d*.03);camera.far=d+42000
    camera.setViewOffset(w,h,(.5-px)*w,(.5-py)*h,w,h);camera.updateMatrixWorld()
    scene.fog.near=d*1.02+28;scene.fog.far=d*1.94+710
    piel.bruma.value.set(d*1.02,1/(d*1.5+10500),0)
    return camera.userData.d=d
  }
  // El norte del encuadre del atlas coincide con el de la cuadrícula a la escala de la maqueta.
  const fecha={dia:'2026-09-21',min:690}
  world.luz(fecha.dia,fecha.min)
  let dirty=true,noche=0
  const luzFija=[]
  const hoyMismo=n=>n===14,o3d={h:1}
  function lado(n,sol,cam,d,quick){
    pedir(n)
    const e=eras.get(key(n))||[...eras.values()].find(e=>e.shown?.[sol])||null
    for(const o of eras.values()){o.group.visible=o===e;o.shown??=[];o.shown[sol]=o===e}
    if(!e)return -1
    e.used=performance.now()
    piel.pelicula.value=1;campoDe(e.n,renderer,base,movil,aviso)
    const cubre=capas(e.n),im=cubre&&imagen(e.n),k=im?.62+.35*suave(240,640,cam.span)*(e.n<10?.7:1):0
    e.vista.fotoK.value=k;if(im){e.vista.foto.value=im[0];e.vista.fotoCentro.value=im[1]}
    const year=anios[e.n]===2025?2026:anios[e.n]
    uniformes.anio.value=year;uniformes.rebaja.value=year===2026?0:1
    // Metros de ciudad que caben en un píxel, por cada metro de distancia y en el punto de mira.
    const porPixel=2*Math.tan(camera.fov*Math.PI/360)/o3d.h,lejos=(cam.vuelo?target.distanceTo(camera.position):d)*porPixel
    const cat=e.n>=NOVENTA,near=cam.span<1500,[mx,mz]=aMetros(cam.x,cam.z)
    // Recuadros que siguen a la mirada, para la fotografía aérea y el plano.
    const marcos=recuadros(cam.vuelo?target.x:cam.x,cam.vuelo?target.z:cam.z,(cam.vuelo?d*.9:cam.span*.66)*1.06)
    // Hoy la malla real tapa el suelo entero: la fotografía aérea solo se pide si la malla tarda o no llega.
    const espera=hoyMismo(e.n)&&cubre&&(tapado[sol]||!real?.caido&&performance.now()-(pedida||performance.now())<20000)
    // Si la malla real lo tapa todo, el suelo no se compone.
    const andando=quick&&!cam.vuelo,oculto=tapado[sol]&&hoyMismo(e.n)&&cubre
    const fina=finas.hay(e.n)&&!oculto&&!espera?finas.pintar(sol,e.n,marcos,cubre,andando):null
    e.vista.finaK.value=+!!fina
    if(fina)for(const q of[0,1]){e.vista['fina'+q].value=fina.rt[q].texture;e.vista['marcoF'+q].value.copy(fina.marcos[q])}
    if(im&&e.n>9)e.vista.fotoK.value=1
    for(const t of tiles){
      t.activa=t.mesh.visible=cat
      if(!cat)continue
      const g=t.mesh.geometry=indice(t,e.n),full=near&&Math.hypot(t.x-mx,t.z-mz)<cam.span*(movil?.45:.6)+(movil?200:330)
      g.setDrawRange(0,full?g.userData.todo:g.userData.cuerpo)
    }
    if(cat){pedirCenso();pedirPlano()}
    for(const t of zonas){
      let k=0;while(k<t.anios.length&&t.anios[k]<=(year===2026?9999:year))k++
      t.activa=t.mesh.visible=cat&&k>0
      if(!t.mesh.visible)continue
      // El detalle que no llega a un píxel no se dibuja.
      const pixel=Math.max(0,camera.position.distanceTo(t.centro)-t.radio)*porPixel
      let nivel=0;while(nivel<NIVELES.length-1&&pixel>NIVELES[nivel+1])nivel++
      t.mesh.geometry.setDrawRange(t.inicios[nivel],t.fines[k-1][nivel])
    }
    for(const t of faltas){
      const q=year===2026?-1:EPOCAS.indexOf(e.n)
      t.activa=t.mesh.visible=q>=0&&t.tramos[q*NIVELES.length][1]>0
      if(!t.activa)continue
      const pixel=Math.max(0,camera.position.distanceTo(t.centro)-t.radio)*porPixel
      let nivel=0;while(nivel<NIVELES.length-1&&pixel>NIVELES[nivel+1])nivel++
      t.mesh.geometry.setDrawRange(...t.tramos[q*NIVELES.length+nivel])
    }
    for(const m of monuments)m.userData.activa=m.visible=m.userData.ficha.nace<=year
    // Imagen real: la malla fotográfica es de 2026 y solo vale para hoy. Las épocas anteriores se dibujan.
    const quiere=cat&&cubre&&hoyMismo(e.n);if(quiere)pedirReal()
    let pleno=false
    if(real){if(quiere)pleno=real.ver(camera,o3d.h);else real.quitar()}
    tapado[sol]=pleno
    e.vista.hundir.value=pleno?14:0
    e.solids.visible=e.trees.visible=!pleno
    const relieve_=lejos>LEJOS&&!cam.vuelo?suelo3.claro:suelo3.fino;if(e.floor.geometry.index!==relieve_)e.floor.geometry.setIndex(relieve_)
    if(!e.foto){
      // La planta se pinta con lo que ya está en la escena; si llegan más edificios, se repite.
      const puestas=new Set([e.solids,...tiles.filter(t=>t.activa).map(t=>t.mesh),...[...zonas,...faltas].filter(t=>t.activa).map(t=>t.mesh),...monuments.filter(m=>m.userData.activa)])
      const l=planta.pintar(sol,e.trazo,e.campo.marcoC.value,scene,puestas,[e.n,tiles.length,zonas.length,faltas.length,monuments.length].join())
      e.campo.trazaC.value=l.cerca.texture;e.campo.trazaL.value=l.lejos.texture;e.campo.sombraC.value=l.sombra.texture
    }
    aclarar(e.trees,lejos,realista);if(hoy)aclarar(hoy.arboles,lejos,realista)
    if(pleno)for(const m of [...tiles.map(t=>t.mesh),...zonas.map(t=>t.mesh),...faltas.map(t=>t.mesh),...monuments])m.visible=false
    const via=pleno||hoyMismo(e.n)&&cubre?0:im&&e.n>9?1-suave(300,800,cam.span):im?0:1
    e.velo.velo.value=via*.8+.2*+!im;e.flats.visible=via>.02&&!fina
    if(hoy){
      hoy.parent.visible=e.n===14&&!pleno;hoy.tram.visible=cam.span<1500
      hoy.poolsMesh.visible=noche>.03;hoy.poolsMesh.material.opacity=noche*.64
    }
    const stamp=e.n+'|'+tiles.length+'|'+zonas.length+'|'+faltas.length+'|'+monuments.length+'|'+!!hoy+'|'+cubre+(pleno?real.firma():'')
    // Al moverse valen las sombras que ya hay, aunque cambien las teselas: rehacerlas costaba más que la propia imagen.
    const otra=luzFija[sol]!==stamp,espera_=quick&&!cam.vuelo&&luzFija[sol]!==undefined
    world.sombra(target,cam.vuelo?d:Math.min(d*.8,cam.span*.86),{sol,forzar:dirty||otra&&!espera_,margen:cam.vuelo?.2:quick?.7:.06})
    if(!espera_)luzFija[sol]=stamp
    return e.n
  }
  let last=null
  function draw(o){
    if(perdido){location.reload();return {year:-1}}
    last=o;if(calma.parar())dirty=true
    // `pixeles`: lo que esta tarjeta gráfica mueve con soltura. Si alcanza casi para la imagen quieta, se usa la misma y no hay salto.
    const {w,h,cam,year,left,split,cut=50,high,pixeles=1500000}=o
    Object.assign(state,{year,left,split})
    const quieto=Math.min(devicePixelRatio,movil?1.7:2,Math.sqrt(5200000/(w*h))),rapido=Math.min(quieto,Math.sqrt(pixeles/(w*h)))
    const dpr=cam.vuelo?Math.min(devicePixelRatio,2,Math.sqrt(cam.vuelo.pixeles/(w*h))):high||rapido>quieto*.88?quieto:rapido
    if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr)
    renderer.getSize(size);if(size.x!==w||size.y!==h)renderer.setSize(w,h,false)
    const d=encuadrar(cam,w,h),shown={};o3d.h=h;piel.prisa.value=high||cam.vuelo?0:.56
    nave.ver(cam.vuelo,camera)
    renderer.info.autoReset=false;renderer.info.reset()
    if(split){
      const at=Math.round(w*cut/100)
      renderer.setScissorTest(true)
      shown.left=lado(left,1,cam,d,!high);renderer.setScissor(0,0,at,h);renderer.render(scene,camera)
      shown.year=lado(year,0,cam,d,!high);renderer.setScissor(at,0,w-at,h);renderer.render(scene,camera)
      renderer.setScissorTest(false)
    }else{
      shown.year=lado(year,0,cam,d,!high)
      const detalle=!movil&&!cam.vuelo&&high&&!capas(year)&&!uniformes.evidencia.value&&!uniformes.edad.value&&w*h*dpr*dpr<=3300000
      const reposo=realista&&high&&!cam.vuelo&&shown.year===year&&!uniformes.evidencia.value&&!uniformes.edad.value
      if(detalle&&!reposo)contacto.render(scene,camera)
      else renderer.render(scene,camera)
      nave.barquilla(cam.vuelo,camera)
      if(high&&eras.has(key(year))){pedir(year+1);pedir(year-1)}
      if(reposo)calma.empezar(target,Math.min(3000,Math.max(46,Math.min(d*.8,cam.span*.86))),world.fase.angle)
    }
    dirty=false
    return shown
  }
  const nave=globo(world,ground),size=new T.Vector2(),ray=new T.Raycaster()
  await ready
  // Las dos catedrales, con cada fase en su fecha. Santa María es la misma malla que en la página del Casco Viejo.
  for(const id in obras){
    const m=malla(obras[id],materia({vida:true}));m.customDepthMaterial=sombraVida();m.userData.propia=true
    m.userData.ficha=records.find(r=>r.id===id);metros.add(m);monuments.push(m)
  }
  let nombres=null
  leer(base,'rotulos.json','json').then(d=>{nombres=rotulos(d,ground);aviso(true)}).catch(console.error)
  medir().catch(e=>{console.error(e);aviso(true)})
  return {
    height:ground,draw,
    // Con el paseo o el globo abiertos, su memoria hace más falta allí.
    dormir(){contacto.liberar();calma.liberar();renderer.setPixelRatio(1);renderer.setSize(2,2,false);real?.vaciar();finas.vaciar();planta.vaciar()},
    project(cam,w,h,x,z,dh=0){
      encuadrar(cam,w,h);v.set(x,ground(x,z)+dh,z).project(camera)
      return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]
    },
    // Nombres de calle de la última vista dibujada.
    rotular(lienzo,{lang,evitar,omitir}){
      if(!last||!nombres)return 0
      const {w,h,cam,year}=last,d=encuadrar(cam,w,h)
      return nombres(lienzo,camera,{w,h,lang,evitar,omitir,dpr:Math.min(devicePixelRatio,2),anio:anios[year]===2025?2026:anios[year],
        span:cam.vuelo?d*1.5:cam.span,x:cam.vuelo?target.x:cam.x,z:cam.vuelo?target.z:cam.z})
    },
    // El búfer de WebGL no se conserva entre fotogramas: se repinta justo antes de copiarlo.
    copia(to){
      if(!last)return
      draw(last);to.width=canvas.width;to.height=canvas.height;to.style.background=canvas.style.background
      to.getContext('2d').drawImage(canvas,0,0)
    },
    listo:n=>eras.has(key(n)),
    pick(px,py){
      if(!last)return null
      const {w,h,cam,year,left,split,cut}=last,isLeft=split&&px<w*cut/100
      encuadrar(cam,w,h);lado(isLeft?left:year,isLeft?1:0,cam,camera.userData.d,true)
      ray.setFromCamera({x:2*px/w-1,y:1-2*py/h},camera)
      const e=[...eras.values()].find(e=>e.group.visible)
      if(!e)return null
      const hit=ray.intersectObjects([e.floor,e.solids,...[...tiles,...zonas,...faltas].filter(t=>t.activa).map(t=>t.mesh),...monuments.filter(m=>m.userData.activa)].filter(m=>m.visible||m!==e.solids),false)[0]
      if(!hit||hit.object===e.floor)return null
      const place={era:e.n,x:hit.point.x,z:hit.point.z,metros:aMetros(hit.point.x,hit.point.z)}
      if(hit.object===e.solids)return {tipo:'maqueta',...place,evidencia:hit.object.geometry.attributes.color.array[hit.face.a*4+3]>>4}
      if(hit.object.userData.ficha)return {tipo:'hito',ficha:hit.object.userData.ficha,...place}
      const muro=hit.object.geometry.attributes.muro
      if(muro){const n=muro.getW(hit.face.a)&65535;return {tipo:'edificio',ficha:fichaCenso(n-PRIMERA),pieza:n,...place}}
      const n=hit.object.geometry.attributes.pieza.getX(hit.face.a)
      return {tipo:'edificio',ficha:partes[n],pieza:n,...place}
    },
    elegir(n=-1){uniformes.elegida.value=n>32767?n-65536:n;aviso()},
    luz(dia,min){calma.parar();Object.assign(fecha,{dia,min});const p=world.luz(dia,min);noche=1-sat((p.angle+6)/13);dirty=true;aviso();return p},
    marcas:marks,
    // Más realismo: se nota al parar la cámara; en movimiento la ciudad va igual de ligera.
    realismo(on,tope){realista=on;if(tope)calma.tope=tope;calma.parar();if(!on)calma.liberar();dirty=true;aviso()},get tomas(){return calma.tomas},
    evidencia(on){uniformes.evidencia.value=+on;aviso()},
    refrescar(){dirty=true;aviso()},
    tranvia(s){if(hoy){hoy.update(s);dirty=true;aviso()}},
    get cargado(){return cargado&&(!pedido||completo)},
    get real(){return real?.stats()||null},get pendiente(){return (real?.pendiente||0)+finas.pendiente},
    stats:()=>({...renderer.info.render,geometrias:renderer.info.memory.geometries,texturas:renderer.info.memory.textures,dpr:renderer.getPixelRatio()})
  }
}
