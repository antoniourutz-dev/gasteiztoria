// Malla fotogramétrica de Vitoria-Gasteiz (vuelo de 2026, geoEuskadi). El nivel que cubre toda la ciudad (L6), el siguiente en la
// parte edificada (L4) y el del centro (L3) viajan con la web, comprimidos. Lo más fino, y las afueras, se piden al servicio
// público del Gobierno Vasco. Si no responde, queda lo propio.
// En las épocas anteriores solo se dibuja lo que cae sobre un edificio que ya existía: lo decide la huella del catastro.
import * as T from 'three'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unzlibSync} from 'fflate'
import {aAtlas,matriz} from './marco.mjs'
import {leer,movil,soltar,uniformes} from './nucleo.mjs'
import {HUELLA} from './tapiz.mjs'

const {abs,hypot,max,min,tan,PI}=Math
const ERROR={6:22,4:7.1,3:3.55,2:1.77,1:.89,0:.44}
const LEJOS=6 // metros por píxel desde los que basta el índice claro
const MEMORIA=(movil?72:420)*2**20
// El servicio público responde de seis en seis; la web propia, todo a la vez por la misma conexión.
const A_LA_VEZ=movil?4:7,PROPIAS=movil?6:14

function material(map,huella){
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,flatShading:true})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{lamparas:uniformes.lamparas},huella)
    s.vertexShader='varying vec3 vMundo;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader='varying vec3 vMundo; uniform float lamparas;\n'+HUELLA+s.fragmentShader
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        // Al recortar, el tejado llega al alero y la fachada admite más holgura que el suelo.
        float llano=abs(normalize(cross(dFdx(vMundo),dFdy(vMundo))).y);
        vec3 casa=huella(vMundo.xz,mix(1.3,.35,smoothstep(.45,.8,llano)));
        // Lo que sobresale por encima es la medianera de un edificio posterior.
        if(recorte>.5&&(casa.x<.5||vMundo.y>casa.z*140.-17.5))discard;`)
      .replace('#include <opaque_fragment>',`
        // La foto ya trae su propia luz: el sol del reloj la modula sin borrarla.
        vec3 l=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.004));
        float noche=clamp(lamparas,0.,1.),tono=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        vec3 base=mix(diffuseColor.rgb,vec3(tono),vieja);
        outgoingLight=base*mix(mix(vec3(1.),vec3(.2,.24,.4),noche),l,.62);
        // De noche se encienden parte de los huecos oscuros de las fachadas.
        vec3 cara=inverseTransformDirection(normal,viewMatrix);
        float hueco=smoothstep(.035,.012,tono)*step(abs(cara.y),.35);
        vec3 c=floor(vMundo/vec3(3.1,3.,3.1));
        outgoingLight+=vec3(1.,.58,.22)*hueco*noche*step(fract(sin(dot(c,vec3(12.99,78.23,37.72)))*43758.5),.45)*.9;
        outgoingLight=mix(outgoingLight,vec3(.03,.42,.38),casa.y*.55);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'gt-foto3d'
  return mat
}

export async function foto3d({scene,renderer,base,aviso}){
  await MeshoptDecoder.ready
  const grupo=new T.Group();grupo.matrixAutoUpdate=false;grupo.matrix.fromArray(matriz);scene.add(grupo)
  const tabla=await leer(base,'fotogrametria.json','json')
  const ktx=new KTX2Loader().setTranscoderPath(base).setWorkerLimit(movil?1:3).detectSupport(renderer)
  const huella={huella0:{value:null},huella1:{value:null},huella2:{value:null},marcoH:{value:[new T.Vector3(),new T.Vector3(),new T.Vector3()]},recorte:{value:0},vieja:{value:0}}
  const raices=[],nodos=tabla.rutas.map((ruta,i)=>{
    const o=tabla.origen.slice(i*3,i*3+3).map(v=>v/10),[x,y,z,a,b,c]=tabla.caja.slice(i*6,i*6+6).map(v=>v/10)
    return nodo(ruta,o,[x,y,z],[a,b,c])
  })
  nodos.forEach((n,i)=>{const p=tabla.padre[i];if(p<0)raices.push(n);else nodos[p].hijos.push(n)})
  function nodo(ruta,o,centro,medio){
    const nivel=+ruta[1],[x,z]=aAtlas(centro[0],centro[2])
    const caja=new T.Box3(new T.Vector3(x-medio[0]-2,centro[1]-medio[1],z-medio[2]-2),new T.Vector3(x+medio[0]+2,centro[1]+medio[1],z+medio[2]+2))
    return {ruta,nivel,o,caja,error:ERROR[nivel],hijos:[],mesh:null,bytes:0,visto:0,estado:0,hondo:nivel===2?0:2}
  }
  // Teselas propias: geometría con meshopt e imagen KTX2, que la tarjeta gráfica guarda comprimida.
  for(const i of tabla.propias)nodos[i].propia='tiles/malla-'+i+'.bin'
  async function descomprimir(n){
    const b=await leer(base,n.propia),v=new DataView(b),paso=v.getFloat32(0,true),[vertices,indices,lp,lu,li,lg,lc]=[1,2,3,4,5,6,7].map(k=>v.getUint32(k*4,true))
    const geo=unzlibSync(new Uint8Array(b,32,lg)),pos=new Uint8Array(vertices*8),uv=new Uint8Array(vertices*4),ids=new Uint8Array(indices*4)
    MeshoptDecoder.decodeVertexBuffer(pos,vertices,8,geo.subarray(0,lp));MeshoptDecoder.decodeVertexBuffer(uv,vertices,4,geo.subarray(lp,lp+lu));MeshoptDecoder.decodeIndexBuffer(ids,indices,4,geo.subarray(lp+lu,lp+lu+li))
    // Las coordenadas de la imagen llegan en 4096 pasos.
    const tex=new Uint16Array(uv.buffer);for(let i=0;i<tex.length;i++)tex[i]=tex[i]*65535/4095+.5
    const g=new T.BufferGeometry(),largos=new Uint32Array(ids.buffer)
    g.setAttribute('position',new T.BufferAttribute(new Int16Array(pos.buffer),4));g.setAttribute('uv',new T.BufferAttribute(tex,2,true))
    g.setIndex(new T.BufferAttribute(vertices<65536?Uint16Array.from(largos):largos,1))
    if(lc){
      const cuenta=v.getUint32(32+lg,true),claro=new Uint8Array(cuenta*4)
      MeshoptDecoder.decodeIndexBuffer(claro,cuenta,4,new Uint8Array(b,36+lg,lc-4))
      const l=new Uint32Array(claro.buffer);n.fino=g.index;n.claro=new T.BufferAttribute(vertices<65536?Uint16Array.from(l):l,1);soltar(n.claro)
    }
    const t=await new Promise((si,no)=>ktx.parse(b.slice(32+lg+lc),si,no))
    const peso=t.mipmaps.reduce((a,m)=>a+m.data.byteLength,0)
    t.onUpdate=()=>{for(const m of t.mipmaps)m.data=null;t.onUpdate=null}
    colgar(n,g,t,paso,peso);n.fija=n.nivel===6&&!movil
  }
  // A la mitad con un lienzo: `createImageBitmap` con `resizeWidth` gasta más memoria en Safari.
  async function reducir(im){
    const c=document.createElement('canvas'),x=c.getContext('2d',{alpha:false});c.width=im.width/2;c.height=im.height/2
    x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);im.close()
    const chica=await createImageBitmap(c);c.width=c.height=0;return chica
  }
  async function montar(n,g,blob,escala){
    let im=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
    if(movil)im=await reducir(im)
    const t=new T.Texture(im),peso=im.width*im.height*5.4;t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
    t.onUpdate=()=>{im.close();t.onUpdate=null}
    colgar(n,g,t,escala,peso)
  }
  function colgar(n,g,t,escala,peso){
    t.anisotropy=min(movil?2:8,renderer.capabilities.getMaxAnisotropy());g.computeBoundingSphere()
    const m=new T.Mesh(g,material(t,huella));m.position.fromArray(n.o);m.scale.setScalar(escala);m.visible=false;m.castShadow=m.receiveShadow=true
    m.matrixAutoUpdate=false;m.updateMatrix();grupo.add(m);m.updateMatrixWorld(true)
    n.mesh=m;n.bytes=peso+g.attributes.position.array.byteLength+g.attributes.uv.array.byteLength+g.index.array.byteLength
    memoria+=n.bytes
    soltar(...Object.values(g.attributes),g.index)
  }
  let memoria=0,cuadro=0,activas=0,propias=0,fallos=0,caido=false
  const cola=new Map()
  // Las teselas del servicio son GLB sencillos: una malla, sus coordenadas y una imagen JPEG.
  async function pedir(n){
    n.estado=1
    if(n.propia){
      propias++
      try{await descomprimir(n);n.estado=2}catch(e){console.error(e);n.propia=null;n.estado=n.nivel===6?3:0}
      propias--;aviso(true);return
    }
    activas++
    try{
      const r=await fetch(tabla.servicio+n.ruta+'.glb',{signal:n.corte=(new AbortController()).signal,credentials:'omit'})
      if(!r.ok)throw Error(n.ruta+' '+r.status)
      const b=await r.arrayBuffer(),v=new DataView(b),size=v.getUint32(12,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,size))),at=28+size
      const p=m.meshes[0].primitives[0],lee=(i,K,k)=>{const a=m.accessors[i],w=m.bufferViews[a.bufferView];return new K(b.slice(at+(w.byteOffset||0)+(a.byteOffset||0),at+(w.byteOffset||0)+(a.byteOffset||0)+a.count*k*K.BYTES_PER_ELEMENT))}
      const xyz=lee(p.attributes.POSITION,Float32Array,3),uv=lee(p.attributes.TEXCOORD_0,Float32Array,2),ids=lee(p.indices,m.accessors[p.indices].componentType===5123?Uint16Array:Uint32Array,1)
      const c=xyz.length/3,pos=new Int16Array(c*4),tex=new Uint16Array(c*2)
      let lejos=1;for(const q of xyz)lejos=max(lejos,abs(q))
      const paso=lejos/32000
      for(let i=0;i<c;i++){pos[i*4]=xyz[i*3]/paso;pos[i*4+1]=xyz[i*3+2]/paso;pos[i*4+2]=-xyz[i*3+1]/paso;tex[i*2]=min(1,max(0,uv[i*2]))*65535;tex[i*2+1]=min(1,max(0,uv[i*2+1]))*65535}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,4));g.setAttribute('uv',new T.BufferAttribute(tex,2,true))
      g.setIndex(new T.BufferAttribute(c<65536?Uint16Array.from(ids):ids,1))
      const w=m.bufferViews[m.images[0].bufferView]
      await montar(n,g,new Blob([new Uint8Array(b,at+(w.byteOffset||0),w.byteLength)],{type:m.images[0].mimeType}),paso)
      n.estado=2;fallos=0
    }catch(e){
      n.estado=3;if(++fallos>5&&!caido){caido=true;console.warn('geoEuskadi no responde; se mantiene la malla base',e.message);setTimeout(()=>{caido=false;fallos=0;for(const q of nodos)if(q.estado===3)q.estado=0},60000)}
    }
    activas--;aviso(true)
  }
  // Por debajo de L2 cada tesela tiene su índice en el servidor.
  async function abrir(n){
    n.hondo=1
    try{
      const url=tabla.servicio+n.ruta+'.json',r=await fetch(url,{credentials:'omit'});if(!r.ok)throw Error(r.status)
      const baja=(j,o,padre)=>{
        const e=j.extensions?.ESRI_crs,t=e?.transform;if(t)o=[o[0]+t[12],o[1]+t[14],o[2]-t[13]]
        const u=j.content?.uri
        if(u&&/glb$/.test(u)){
          const b=e.boundingVolume.box,h=i=>abs(b[3+i])+abs(b[6+i])+abs(b[9+i])
          const k=nodo(new URL(u,url).href.slice(tabla.servicio.length,-4),o,[o[0]+b[0],o[1]+b[2],o[2]-b[1]],[h(0),h(2),h(1)])
          if(k.nivel>=2)return
          padre.hijos.push(k);nodos.push(k);padre=k
        }
        for(const c of j.children||[])baja(c,o,padre)
      }
      baja((await r.json()).root,n.o,n);n.hondo=2
    }catch{n.hondo=3}
    aviso(true)
  }
  const plano=new T.Frustum(),vp=new T.Matrix4(),ojo=new T.Vector3()
  let lista=[],K=1,limite=1,freno=1
  function mirar(n){
    if(!plano.intersectsBox(n.caja))return true
    n.visto=cuadro
    const d=max(1,n.caja.distanceToPoint(ojo)),px=n.error*K/d
    // Sin el servicio, la base vista muy de cerca parece derretida: ahí es mejor la maqueta del catastro.
    if(caido&&px>70)return false
    if(px>limite&&(!caido||n.hijos.some(h=>h.propia))){
      if(n.hondo===0&&!caido)abrir(n)
      if(n.hijos.length){
        const antes=lista.length;let todo=true
        for(const h of n.hijos)todo=mirar(h)&&todo
        if(todo)return true
        if(n.mesh){lista.length=antes;lista.push(n);return true}
        if(n.nivel===6&&n.estado===0)cola.set(n,1e6-d)
        return false
      }
    }
    if(n.mesh){lista.push(n);return true}
    if(n.estado===0)cola.set(n,n.nivel===6?1e6-d:px/(1+d/2000))
    if(n.hijos.length&&n.hijos.every(h=>h.mesh)){lista.push(...n.hijos);return true}
    return false
  }
  function retirar(n){
    // El índice que no está puesto se libera también, colgado como un atributo más.
    if(n.claro)n.mesh.geometry.setAttribute('otro',n.mesh.geometry.index===n.claro?n.fino:n.claro)
    n.mesh.removeFromParent();n.mesh.geometry.dispose();n.mesh.material.map.dispose();n.mesh.material.dispose();memoria-=n.bytes;n.mesh=n.fino=n.claro=null;n.estado=0
  }
  function limpiar(){
    if(memoria<=MEMORIA)return
    for(const n of nodos.filter(n=>n.mesh&&!n.fija&&n.visto<cuadro-1&&!n.mesh.visible).sort((a,b)=>a.visto-b.visto)){
      if(memoria<=MEMORIA*.8)break
      retirar(n)
    }
  }
  return {
    grupo,huella,
    get pendiente(){return activas+propias+cola.size},
    get caido(){return caido},
    // Elige las teselas de esta mirada. Devuelve falso si aún no cubren lo que se ve.
    ver(camera,h,{fino=1,recorte=false,vieja=0}={}){
      cuadro++;lista=[];cola.clear();K=h/(2*tan(camera.fov*PI/360));// Si no cabe, afina menos, y tarda en volver a intentarlo para no cargar y soltar lo mismo.
      freno=memoria>MEMORIA?min(4,freno*1.3):max(1,freno*.99);limite=21/fino*freno
      huella.recorte.value=+recorte;huella.vieja.value=vieja
      ojo.setFromMatrixPosition(camera.matrixWorld);plano.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      let cubre=true;for(const r of raices)cubre=mirar(r)&&cubre
      const puestas=new Set(lista);for(const n of nodos)if(n.mesh)n.mesh.visible=puestas.has(n)
      for(const n of lista)if(n.claro){const i=max(1,n.caja.distanceToPoint(ojo))/K>LEJOS?n.claro:n.fino;if(n.mesh.geometry.index!==i)n.mesh.geometry.setIndex(i)}
      grupo.visible=true
      const orden=[...cola].sort((a,b)=>b[1]-a[1])
      for(const [n]of orden)if(n.propia?propias<PROPIAS:!caido&&activas<A_LA_VEZ)pedir(n)
      limpiar()
      return cubre&&lista.length>0
    },
    quitar(){grupo.visible=false},
    vaciar(){lista=[];for(const n of nodos)if(n.mesh)retirar(n)},
    firma(){return lista.map(n=>n.ruta).join()},
    stats:()=>({teselas:lista.length,memoria:Math.round(memoria/2**20),activas:activas+propias,cola:cola.size,niveles:lista.reduce((a,n)=>(a[n.nivel]=(a[n.nivel]||0)+1,a),{})})
  }
}
