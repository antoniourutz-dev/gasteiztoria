// Lo que cambia con la mirada: dos o tres recuadros, uno dentro de otro, que siguen al punto de interés.
// En ellos se pintan las fotografías aéreas del servicio de geoEuskadi a la definición que pide la pantalla.
import * as T from 'three'
import {aAtlas,aMetros,matriz} from './marco.mjs'
import {movil,soltar} from './nucleo.mjs'
import {COLOREAR,color} from './color.mjs'

const {ceil,floor,log2,max,min,PI}=Math
const N=movil?1024:2048
export const TODO=new T.Vector3((.5-.48)*9300,(.5-.53)*9040,5200)

const cenital=(cam,{x,y:z,z:m})=>{
  cam.left=-m;cam.right=m;cam.top=m;cam.bottom=-m;cam.near=1;cam.far=4000;cam.up.set(0,0,-1);cam.position.set(x,2000,z);cam.lookAt(x,0,z);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return cam
}
// Recuadros de una mirada: el cercano abarca lo que se ve y el medio, cuatro veces más.
export function recuadros(x,z,ancho){
  const a=max(60,ancho),b=min(TODO.z,a*4)
  return [new T.Vector3(x,z,a),new T.Vector3(x,z,b),TODO]
}
// Con la cámara en marcha (`andando`) se aprovecha más tiempo el recuadro hecho: por fuera de él responde el siguiente, con menos detalle.
const casa=(a,b,andando)=>{const k=b.z*(andando?.5:.12);return a&&Math.abs(a.x-b.x)<k&&Math.abs(a.y-b.y)<k&&a.z<b.z*(andando?2.6:1.35)&&a.z>b.z*(andando?.4:.8)}

// Tono de cada clase del plano según la época: calle, calzada, camino, vía, carril bici, verde, arbolado, pista, plaza y agua.
const TONOS={
  9:['#a5957a','#968669'],10:['#a89d8a','#90887b'],11:['#aaa294','#7e7c78'],12:['#b0aa9e','#6d6e70'],13:['#b8b2a6','#66686b'],
  14:['#c9c3b6','#75777b','#c3b28e','#8d8375','#a9695a','#8d9a70','#6f7f54','#b98d6a','#d8cdb8','#7fa9b8']}
// Fotografías aéreas. Cada época usa el vuelo del atlas; `grano` es la definición del original, en metros por píxel.
const WMS='https://www.geo.euskadi.eus/WMS_ORTOARGAZKIAK?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:25830&FORMAT=image/jpeg&LAYERS='
const REST='https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export?bboxSR=25830&imageSR=25830&format=jpg&f=image&layers=show:'
const VUELOS={10:{rest:174,grano:.5},11:{wms:'ORTO_1956_57_AMERICANO',grano:.5},12:{wms:'ORTO_INTERMINISTERIAL_1977_78',grano:.5},13:{wms:'ORTO_1991',grano:1},14:{wms:'ORTO_VERDADERA_2025',grano:.125}}
const LADO=768,X=526750,Y=4743800,PROPIA=2.3 // la fotografía que viaja con la web tiene 2,3 m por píxel
function direccion(v,x,z,t){
  const a=[X+x,Y-z-t,X+x+t,Y-z]
  return v.wms?`${WMS}${v.wms}&BBOX=${a}&WIDTH=${LADO}&HEIGHT=${LADO}`:`${REST}${v.rest}&bbox=${a}&size=${LADO},${LADO}`
}
export function suelos(renderer,base,aviso){
  let plano=null
  const calma={value:0},cam=new T.OrthographicCamera(),mesa=new T.Scene(),hojas=new Map(),lados=[],espera=[];let activas=0
  mesa.matrixWorldAutoUpdate=true
  function hoja(n,k,i,j){
    const id=[n,k,i,j].join('_');let h=hojas.get(id)
    if(!h){h={id,n,k,i,j,estado:0,tex:null,uso:0};hojas.set(id,h);espera.push(h)}
    h.uso=performance.now();return h
  }
  async function traer(h){
    activas++;h.estado=1
    const t=h.lado=LADO*.125*2**h.k,x=h.i*t,z=h.j*t
    try{
      const corte=new AbortController(),reloj=setTimeout(()=>corte.abort(),25000)
      const r=await fetch(direccion(VUELOS[h.n],x,z,t),{signal:corte.signal,credentials:'omit'});if(!r.ok||!/image/.test(r.headers.get('content-type')))throw Error(r.status)
      const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});clearTimeout(reloj)
      const tex=new T.Texture(im);tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;tex.onUpdate=()=>{im.close();tex.onUpdate=null}
      const g=new T.BufferGeometry(),e=[[x,z],[x+t,z],[x+t,z+t],[x,z+t]].map(p=>aAtlas(...p))
      g.setAttribute('position',new T.Float32BufferAttribute(e.flatMap(([a,b])=>[a,0,b]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,3,2,0,2,1])
      h.tex=tex;h.mesh=new T.Mesh(g,foto(tex,h.n,x,z,t));h.mesh.renderOrder=100-h.k;h.mesh.frustumCulled=false;h.estado=2
    }catch{h.estado=3;setTimeout(()=>{if(h.estado===3)hojas.delete(h.id)},45000)}
    activas--;aviso(true)
  }
  const foto=(map,n,x,z,t)=>new T.ShaderMaterial({uniforms:{map:{value:map},calma,...color(n,base,aviso),marco:{value:new T.Vector3(x,z,t)}},side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 q,m;void main(){q=uv;m=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;uniform float calma;uniform vec3 marco;varying vec2 q,m;'+COLOREAR+`
      float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
      float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azar(i),azar(i+vec2(1.,0.)),f.x),mix(azar(i+vec2(0.,1.)),azar(i+1.),f.x),f.y);}
      void main(){vec3 f=texture2D(map,q).rgb;f=colorear(f,marco.xy+q*marco.z,calma);
      // Grano de tierra donde la fotografía ya no tiene más detalle.
      f*=1.+calma*.30*(.5*ruido(m*1.7)+.3*ruido(m*5.1)+.2*ruido(m*13.)-.5);gl_FragColor=vec4(f,1.);}`})
  function retirar(h){h.tex.dispose();h.mesh.geometry.dispose();h.mesh.material.dispose();hojas.delete(h.id)}
  function atender(){
    while(activas<(movil?3:6)&&espera.length){const h=espera.pop();if(h.estado===0&&performance.now()-h.uso<1500)traer(h);else if(h.estado===0)hojas.delete(h.id)}
    if(hojas.size>(movil?50:130))for(const h of [...hojas.values()].filter(h=>h.tex&&performance.now()-h.uso>4000).sort((a,b)=>a.uso-b.uso).slice(0,30))retirar(h)
  }
  return {
    // El plano llega triangulado del obrador: una malla por clase, y la época alarga lo que se dibuja.
    dibujar({pos,index,tramos,epocas}){
      const p=new Float32Array(pos.length/2*3);for(let i=0;i<pos.length/2;i++){p[i*3]=pos[i*2];p[i*3+2]=pos[i*2+1]}
      const posicion=new T.BufferAttribute(p,3),indice=new T.BufferAttribute(index,1);soltar(posicion,indice)
      // El orden es el del dibujo: primero el verde y el agua, encima la calle y la calzada.
      plano={epocas,clases:[6,7,8,10,3,1,9,2,5,4].map((c,o)=>{
        const g=new T.BufferGeometry();g.setAttribute('position',posicion);g.setIndex(indice);g.boundingSphere=new T.Sphere(new T.Vector3(),1e4)
        const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}))
        m.frustumCulled=false;m.renderOrder=200+o;m.matrixAutoUpdate=false;m.matrix.fromArray(matriz);return {c,m,...tramos[c]}
      })}
      aviso(true)
    },
    hay:n=>n>=9,
    vaciar(){for(const h of [...hojas.values()])if(h.tex)retirar(h)},
    get pendiente(){return activas},
    // Compone los dos recuadros cercanos: la foto fina, si la hay, y encima las calles del plano.
    pintar(sol,n,marcos,conFoto,andando){
      const v=conFoto&&VUELOS[n]
      const l=lados[sol]??={rt:[0,1].map(()=>new T.WebGLRenderTarget(N,N,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:min(8,renderer.capabilities.getMaxAnisotropy())})),marcos:[],sello:['','']}
      for(const q of[1,0]){
        const m=marcos[q],lleva=l.marcos[q]&&casa(l.marcos[q],m,andando)?l.marcos[q]:m.clone(),paso=2*lleva.z/N
        const puestas=[]
        if(v&&paso<PROPIA*.8){
          const k=max(ceil(log2(v.grano/.125)),Math.round(log2(paso/.125)),0),grueso=k+2
          for(const kk of [grueso,k]){
            if(kk===grueso&&LADO*.125*2**kk>9000)continue
            const t=LADO*.125*2**kk,e=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>aMetros(lleva.x+a*lleva.z,lleva.y+b*lleva.z)),xs=e.map(p=>p[0]),zs=e.map(p=>p[1])
            for(let i=floor(min(...xs)/t);i*t<max(...xs);i++)for(let j=floor(min(...zs)/t);j*t<max(...zs);j++){
              if(kk===grueso&&q===0)continue
              const h=hoja(n,kk,i,j);if(h.tex)puestas.push(h)
            }
          }
        }
        const sello=n+'|'+!!plano+conFoto+'|'+lleva.toArray().map(a=>a.toFixed(1))+'|'+puestas.map(h=>h.id).join()
        if(l.sello[q]===sello)continue
        l.sello[q]=sello;l.marcos[q]=lleva
        const antes=renderer.getRenderTarget(),color=new T.Color(),alfa=renderer.getClearAlpha(),tijera=renderer.getScissorTest(),sombra=renderer.shadowMap.enabled
        renderer.getClearColor(color);mesa.clear();for(const h of puestas)mesa.add(h.mesh)
        // Hoy la foto ya lo enseña todo; en las demás épocas el plano solo repasa la calle.
        if(plano&&!(v&&n===14)){
          const anio=[0,0,0,0,0,0,0,0,0,1888,1932,1956,1977,1991,2026][n],e=plano.epocas.indexOf(anio),tonos=TONOS[n]
          for(const {c,m,desde,fines}of plano.clases){
            // Antes de hoy solo se conoce la calle; del resto del suelo habla la foto.
            if(!tonos[c-1]||desde<0||fines[e]<=desde)continue
            m.geometry.setDrawRange(desde,fines[e]-desde);m.material.color.set(tonos[c-1]).convertLinearToSRGB()
            m.material.opacity=!conFoto||n===9?1:.3;mesa.add(m)
          }
        }
        // Cuántos píxeles de pantalla ocupa cada uno de la fotografía.
        calma.value=v&&n<14?min(1,max(0,log2(v.grano/paso)/2.6))*.85:0
        renderer.shadowMap.enabled=false;renderer.setScissorTest(false);renderer.setClearColor(0,0);renderer.setRenderTarget(l.rt[q]);renderer.clear()
        renderer.render(mesa,cenital(cam,lleva));renderer.setRenderTarget(antes);renderer.setClearColor(color,alfa);renderer.setScissorTest(tijera);renderer.shadowMap.enabled=sombra
      }
      atender()
      return l
    }
  }
}
