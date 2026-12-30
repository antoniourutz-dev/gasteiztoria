// Profundidad desde el sol para la arquitectura, los árboles y los carros.
// Reutiliza geometría e instancias. La infantería ya proyecta su propia silueta.
import * as T from 'three'
import {uniforms as u,material} from './comun.mjs'
import {altura} from './terreno.mjs'
export function sombras(world){
  const {scene,camera,renderer}=world
  if(world.ligero)return ()=>{}
  const n=1536,rt=new T.WebGLRenderTarget(n,n,{depthTexture:new T.DepthTexture(n,n)})
  const luz=new T.OrthographicCamera(-1,1,1,-1,.1,6000),esc=new T.Scene()
  const objetos=[],centro=new T.Vector3(),direccion=new T.Vector3(),anterior=new T.Vector3(1e6,0,0),sol=new T.Vector3()
  for(const origen of scene.children){
    if(!origen.castShadow)continue
    const m=origen.material,arbol=!!m.uniforms.uC
    const sombra=material({uniforms:m.uniforms,side:T.DoubleSide,
      vertex:m.vertexShader,
      fragment:(arbol?'uniform sampler2D uC;in vec2 vU;':'')+'void main(){'+
        (arbol?'if(texture(uC,vU).a<.45)discard;':'')+'salida=vec4(1.);}'})
    sombra.colorWrite=false
    const copia=new T.Mesh(origen.geometry,sombra);copia.frustumCulled=false
    esc.add(copia);objetos.push([origen,copia])
  }
  // Mapa propio para la tropa de alrededor: se mueve, así que se rehace en cada imagen.
  const nt=world.realismo?2048:1536,rtT=new T.WebGLRenderTarget(nt,nt,{depthTexture:new T.DepthTexture(nt,nt)}),luzT=new T.OrthographicCamera(-1,1,1,-1,.1,400),escT=new T.Scene();escT.add(...world.tropas.proyecta,world.personajes.proyecta)
  const tropa=()=>{
    const hay=(world.cercanos>0||world.personajesCerca>0)&&u.uSol.value.y>.03,c=world.tropas.comunes
    if(!hay){c.uSinSombra.value=0;u.uPasoTropa.value=0;return}
    // En un primer plano el mapa se ciñe al personaje y las sombras salen nítidas.
    const R=c.uCerca.value,r=Math.min(R*.62+3,world.primerPlano?Math.max(5,world.primerPlano*1.5):34);c.uSinSombra.value=Math.min(R,r*1.7);camera.getWorldDirection(direccion);direccion.y=0;direccion.normalize()
    const p=r*2/nt;centro.copy(camera.position).addScaledVector(direccion,r*.8);centro.y=altura(centro.x,centro.z)
    luzT.left=luzT.bottom=-r;luzT.right=luzT.top=r;luzT.position.copy(centro).addScaledVector(u.uSol.value,200);luzT.lookAt(centro);luzT.updateMatrixWorld()
    // Avanza a saltos de un punto entero para que los bordes no tiemblen.
    const q=centro.clone().applyMatrix4(luzT.matrixWorldInverse),o=new T.Vector3(0,0,0).applyMatrix4(luzT.matrixWorldInverse),fx=o.x-Math.round(o.x/p)*p,fy=o.y-Math.round(o.y/p)*p
    luzT.left+=fx;luzT.right+=fx;luzT.top+=fy;luzT.bottom+=fy;luzT.updateProjectionMatrix()
    u.uVistaTropa.value.multiplyMatrices(luzT.projectionMatrix,luzT.matrixWorldInverse);u.uPasoTropa.value=p
    renderer.setRenderTarget(rtT);try{renderer.render(escT,luzT)}finally{renderer.setRenderTarget(null)}
    u.uProfTropa.value=rtT.depthTexture
  }
  let radio=0
  return ()=>{
    tropa()
    if(world.escala<.72||world.alturaCam>1100||u.uSol.value.y<.025){
      u.uPasoSol.value=0;radio=0;return
    }
    const r=world.alturaCam<12?84:world.alturaCam<50?185:world.alturaCam<180?510:1400
    camera.getWorldDirection(direccion)
    centro.copy(camera.position).addScaledVector(direccion,r*.61)
    centro.y=altura(centro.x,centro.z)
    if(r===radio&&anterior.distanceTo(centro)<r*.085&&sol.distanceTo(u.uSol.value)<.009)return
    radio=r;anterior.copy(centro);sol.copy(u.uSol.value)
    luz.left=luz.bottom=-r;luz.right=luz.top=r
    luz.position.copy(centro).addScaledVector(sol,3000)
    luz.lookAt(centro);luz.updateProjectionMatrix();luz.updateMatrixWorld()
    u.uVistaSol.value.multiplyMatrices(luz.projectionMatrix,luz.matrixWorldInverse)
    u.uPasoSol.value=r*2/n
    for(const [a,b] of objetos)b.visible=a.visible
    const ojo=u.uCam.value
    u.uCam.value=luz.position
    renderer.setRenderTarget(rt)
    try{renderer.render(esc,luz)}finally{renderer.setRenderTarget(null);u.uCam.value=ojo}
    u.uProfSol.value=rt.depthTexture
  }
}
