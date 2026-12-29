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
        (arbol?'if(texture(uC,vU).a<.32)discard;':'')+'salida=vec4(1.);}'})
    sombra.colorWrite=false
    const copia=new T.Mesh(origen.geometry,sombra);copia.frustumCulled=false
    esc.add(copia);objetos.push([origen,copia])
  }
  let radio=0
  return ()=>{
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
