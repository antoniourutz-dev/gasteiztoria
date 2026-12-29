// Positivo de cámara. El motor entrega color ya revelado en sRGB.
// La profundidad se lee en metros, nunca de la luminancia del fotograma.
import * as T from 'three'
import {material} from './comun.mjs'
export function optica(world){
  const {renderer,scene,camera,ligero}=world
  const plano=new T.Scene(),pantalla=new T.Camera()
  const u={foto:{value:null},zeta:{value:null},pixel:{value:new T.Vector2()},limites:{value:new T.Vector2()},
    rapido:{value:false},foco:{value:0},calido:{value:0},grano:{value:0},apertura:{value:0}}
  const shader=material({uniforms:u,depthWrite:false,depthTest:false,
    defines:{MUESTRAS:ligero?5:10},
    vertex:`out vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragment:`
in vec2 st;
uniform sampler2D foto,zeta;
uniform vec2 pixel,limites;
uniform float foco,calido,grano,apertura;
uniform bool rapido;
float metros(vec2 q){
  float n=limites.x,f=limites.y;
  return n*f/(f-texture(zeta,q).r*(f-n));
}
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
void main(){
  vec3 original=texture(foto,st).rgb;
  float z=metros(st);
  // Círculo de confusión acotado. Mantener nítida la franja del sujeto.
  float coc=apertura*smoothstep(.26,1.09,abs(1.-foco/z));
  float radio=clamp(.0042/pixel.y,1.6,6.);
  vec2 dir=vec2(1.,0.);
  vec3 suma=original,luz=vec3(0.);
  float peso=1.,contacto=0.;
  float escala=max(.10,z*pixel.y*5.);
  if(!rapido)for(int i=0;i<MUESTRAS;i++){
    float r=sqrt((float(i)+.5)/float(MUESTRAS));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 q=st+pixel*dir*(r*mix(2.4,radio,coc));
    float zz=metros(q),dif=z-zz;
    vec3 a=texture(foto,q).rgb;
    // Evitar que un primer término oscuro se derrame sobre el fondo.
    float w=1.-smoothstep(.06,.22,dif/z);
    suma+=a*w;peso+=w;
    contacto+=smoothstep(.06,.56,dif/escala)*(1.-smoothstep(.65,3.,dif/escala));
    luz+=max(a-.73,vec3(0.));
  }
  vec3 media=suma/peso;
  vec3 c=mix(original+clamp((original-media)*.11,-.022,.028),media,coc);
  c*=1.-.38*contacto/float(MUESTRAS)*(1.-smoothstep(.42,.66,min(original.r,min(original.g,original.b))));
  c+=luz*(.21/float(MUESTRAS));
  // Sombras frías, medios de tierra y luz de tarde. Hombro suave para el cielo.
  float y=luma(c);
  c=mix(vec3(y),c,.81);
  c=(c-.45)*1.035+.426;
  c+=vec3(-.005,.014,.024)*(1.-smoothstep(.14,.66,y));
  c+=vec3(.034,.009,-.030)*smoothstep(.41,.9,y)*(.56+calido);
  c-=max(c-.86,vec3(0.))*.28;
  vec2 p=st*2.-1.;
  c*=1.-.145*smoothstep(.22,1.85,dot(p,p));
  float ruido=fract(52.982*fract(dot(gl_FragCoord.xy+grano,vec2(.06711056,.00583715))));
  c+=vec3(.024,.028,.029)+(ruido-.5)*.014;
  salida=vec4(clamp(c,0.,1.),1.);
}`})
  const m=new T.Mesh(new T.PlaneGeometry(2,2),shader)
  m.frustumCulled=false;plano.add(m)
  let rt
  const size=new T.Vector2()
  return ()=>{
    if(world.sinOptica){renderer.render(scene,camera);return}
    renderer.getDrawingBufferSize(size)
    const {x:w,y:h}=size
    // Conservar la gradación de color incluso cuando baja la resolución.
    u.rapido.value=world.escala<=.6
    const samples=ligero||u.rapido.value?0:Math.min(4,renderer.capabilities.maxSamples)
    if(!rt||rt.samples!==samples){
      rt?.dispose()
      rt=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),samples})
      u.foto.value=rt.texture;u.zeta.value=rt.depthTexture
    }
    const cambia=rt.width!==w||rt.height!==h||!rt.userDataListo
    rt.setSize(w,h)
    u.pixel.value.set(1/w,1/h);u.limites.value.set(camera.near,camera.far)
    u.foco.value=camera.userData.foco||0
    u.apertura.value=u.foco.value>0?.88:0
    u.calido.value=1-Math.min(1,Math.max(0,world.clima.e/30))
    u.grano.value=Math.floor(world.segundos*24)%113
    renderer.setRenderTarget(rt)
    try{
      const gl=renderer.getContext()
      if(cambia&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)world.sinOptica=true
      else {rt.userDataListo=true;renderer.render(scene,camera)}
    }finally{renderer.setRenderTarget(null)}
    if(world.sinOptica){rt.dispose();renderer.render(scene,camera)}
    else renderer.render(plano,pantalla)
  }
}
