// «Más realismo»: con la ciudad quieta se suman muchas tomas de la misma vista. En cada una el sol ocupa otro punto de su disco,
// el cielo alumbra desde otro lado y la cámara se corre menos de un píxel. El resultado tiene penumbras, rincones en sombra
// y bordes limpios, como una maqueta fotografiada con calma. En movimiento no cuesta nada: solo trabaja al parar.
import {T,movil} from './nucleo.mjs'

export const TOMAS=movil?18:56
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
const CIELO=.78,DISCO=.02 // parte del cielo que da sombra y radio aparente del sol, en radianes

export function realismo(world){
  const {renderer,scene,camera,soles,sky,direction}=world
  const pantalla=new T.Scene(),ojo=new T.OrthographicCamera(-1,1,1,-1,0,1),imagen={value:null},paso={value:new T.Vector2()}
  const vertexShader='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const sumar=new T.ShaderMaterial({uniforms:{imagen},vertexShader,fragmentShader:'uniform sampler2D imagen;varying vec2 q;void main(){gl_FragColor=texture2D(imagen,q);}',
    depthTest:false,depthWrite:false,transparent:true,toneMapped:false,blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor,blendSrcAlpha:T.ConstantAlphaFactor,blendDstAlpha:T.OneMinusConstantAlphaFactor})
  const mostrar=new T.ShaderMaterial({uniforms:{imagen,paso},vertexShader,depthTest:false,depthWrite:false,toneMapped:false,fragmentShader:`uniform sampler2D imagen;uniform vec2 paso;varying vec2 q;
    void main(){
      vec4 c=texture2D(imagen,q);
      vec3 v=.25*(texture2D(imagen,q+vec2(paso.x,0.)).rgb+texture2D(imagen,q-vec2(paso.x,0.)).rgb+texture2D(imagen,q+vec2(0.,paso.y)).rgb+texture2D(imagen,q-vec2(0.,paso.y)).rgb);
      if(c.a>.99)c.rgb=max(vec3(0.),c.rgb+(c.rgb-v)*.42);
      c.rgb*=1.-.10*dot(q-.5,q-.5);
      gl_FragColor=c;
      #include <colorspace_fragment>
    }`})
  const hoja=new T.Mesh(new T.PlaneGeometry(2,2),sumar);hoja.frustumCulled=false;pantalla.add(hoja)
  const size=new T.Vector2(),dir=new T.Vector3(),lado=new T.Vector3(),alto=new T.Vector3();let toma=null,suma=null,n=0,marco=0,antes=null,sucio=false
  const luz=(sun,d,r,centro)=>{
    sun.target.position.copy(centro);sun.position.copy(d).multiplyScalar(3600).add(centro);sun.target.updateMatrixWorld()
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:300,far:7600});sun.shadow.normalBias=Math.min(2.6,r/900);sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true
  }
  function una(){
    const {centro,radio,fase}=antes,i=n+1,a=halton(i,2)*6.2832,b=Math.sqrt(halton(i,3))*DISCO
    lado.set(-direction.z,0,direction.x).normalize();alto.crossVectors(direction,lado)
    dir.copy(direction).addScaledVector(lado,Math.cos(a)*b).addScaledVector(alto,Math.sin(a)*b).normalize()
    if(fase>0)luz(soles[0],dir,radio*(1+.02*halton(i,11)),centro)
    // Bóveda: una dirección distinta en cada toma, repartidas por igual.
    const y=.16+.84*halton(i,5),g=halton(i,7)*6.2832,s=Math.sqrt(1-y*y);dir.set(Math.cos(g)*s,y,Math.sin(g)*s)
    luz(soles[1],dir,radio*1.1,centro);soles[0].visible=soles[1].visible=true
    soles[1].color.copy(sky.color);soles[1].intensity=1.9*CIELO*antes.cielo;sky.intensity=antes.cielo*(1-CIELO)
    sky.groundColor.copy(antes.rebote).multiplyScalar(2.1)
    const v=antes.vista,p=1/renderer.getPixelRatio();camera.setViewOffset(v.fullWidth,v.fullHeight,v.offsetX+(halton(i,2)-.5)*p,v.offsetY+(halton(i,3)-.5)*p,v.width,v.height)
    renderer.setRenderTarget(toma);renderer.clear();renderer.render(scene,camera)
    renderer.setRenderTarget(suma);const auto=renderer.autoClear;renderer.autoClear=false
    hoja.material=sumar;imagen.value=toma.texture;sumar.blendAlpha=1/(n+1);renderer.render(pantalla,ojo)
    renderer.setRenderTarget(null);hoja.material=mostrar;imagen.value=suma.texture;paso.value.set(1/suma.width,1/suma.height);renderer.autoClear=auto;renderer.render(pantalla,ojo)
    n++
  }
  // Deja luces y cámara como estaban.
  function reponer(){
    if(!antes)return
    sky.intensity=antes.cielo;sky.groundColor.copy(antes.rebote);soles[1].visible=false;soles[1].intensity=antes.segundo;soles[1].color.copy(antes.tono)
    renderer.shadowMap.enabled=antes.fase>0
    const v=antes.vista;camera.setViewOffset(v.fullWidth,v.fullHeight,v.offsetX,v.offsetY,v.width,v.height)
    antes=null
  }
  // Verdadero si hubo tomas: las sombras son las de la última y hay que rehacerlas.
  const parar=()=>{cancelAnimationFrame(marco);marco=0;reponer();const s=sucio;sucio=false;return s}
  const yo={
    parar,tope:TOMAS,get tomas(){return n},
    // Empieza con lo que ya está en pantalla y sigue, toma a toma, hasta que algo cambie.
    empezar(centro,radio,fase,listo){
      parar();const {x:w,y:h}=renderer.getDrawingBufferSize(size)
      if(!toma){
        toma=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:0})
        suma=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
      }else if(toma.width!==w||toma.height!==h){toma.setSize(w,h);suma.setSize(w,h)}
      n=0;sucio=true;antes={centro:centro.clone(),radio,fase,cielo:sky.intensity,rebote:sky.groundColor.clone(),segundo:soles[1].intensity,tono:soles[1].color.clone(),vista:{...camera.view}}
      renderer.shadowMap.enabled=true;if(fase<=0)soles[0].intensity=0
      const seguir=()=>{marco=0;una();if(n<yo.tope)marco=requestAnimationFrame(seguir);else{reponer();listo?.()}}
      marco=requestAnimationFrame(seguir)
    },
    liberar(){parar();toma?.dispose();suma?.dispose();toma=suma=null}
  }
  return yo
}
