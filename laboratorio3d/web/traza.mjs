// La planta de cada época dibujada, pintada desde arriba: calle, solar, huerta y agua en un canal cada una,
// y en otra imagen lo que ocupan los edificios, que oscurece el pie de los muros. Se pinta una vez por época.
import * as T from 'three'
const cam=new T.OrthographicCamera()
const cenital=({x,y,z:m})=>{cam.left=-m;cam.right=m;cam.top=m;cam.bottom=-m;cam.near=1;cam.far=4000;cam.up.set(0,0,-1);cam.position.set(x,2000,y);cam.lookAt(x,0,y);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return cam}
export const LEJOS=new T.Vector3(-14,40,2700)
export function trazas(renderer,movil){
  const N=movil?1024:2048,lados=[],mesa=new T.Scene()
  const tinta=new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:'attribute vec2 planta; attribute vec4 clase; varying vec4 c; void main(){c=clase;gl_Position=projectionMatrix*viewMatrix*vec4(planta.x,0.,planta.y,1.);}',
    fragmentShader:'varying vec4 c; void main(){gl_FragColor=c;}'})
  const bulto=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false})
  const nueva=(n,o={})=>new T.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,colorSpace:T.NoColorSpace,...o})
  return {
    // `mallas`: lo levantado en la época. `sello` cambia cuando llega algo más que dibujar.
    pintar(sol,geo,marco,scene,mallas,sello){
      const l=lados[sol]??={cerca:nueva(N,{anisotropy:4}),lejos:nueva(N,{anisotropy:4}),sombra:nueva(1024),geo:null,sello:''}
      if(l.geo===geo&&l.sello===sello)return l
      const antes=renderer.getRenderTarget(),color=new T.Color(),alfa=renderer.getClearAlpha(),tijera=renderer.getScissorTest(),sombra=renderer.shadowMap.enabled
      renderer.getClearColor(color);renderer.setScissorTest(false);renderer.setClearColor(0,0);renderer.shadowMap.enabled=false
      if(l.geo!==geo){
        const m=new T.Mesh(geo,tinta);m.frustumCulled=false;mesa.clear();mesa.add(m)
        for(const [rt,q]of[[l.cerca,marco],[l.lejos,LEJOS]]){renderer.setRenderTarget(rt);renderer.clear();renderer.render(mesa,cenital(q))}
        mesa.clear()
      }
      const ocultas=[],previo=[scene.overrideMaterial,scene.background]
      scene.traverse(o=>{if(o.isMesh&&o.visible&&!mallas.has(o)){o.visible=false;ocultas.push(o)}})
      scene.overrideMaterial=bulto;scene.background=null;renderer.setRenderTarget(l.sombra);renderer.clear();renderer.render(scene,cenital(marco))
      ;[scene.overrideMaterial,scene.background]=previo;for(const o of ocultas)o.visible=true
      l.geo=geo;l.sello=sello
      renderer.setRenderTarget(antes);renderer.setClearColor(color,alfa);renderer.setScissorTest(tijera);renderer.shadowMap.enabled=sombra
      return l
    },
    vaciar(){for(const l of lados)if(l){l.cerca.dispose();l.lejos.dispose();l.sombra.dispose();l.geo=null}}
  }
}
