// Oclusión de contacto para la maqueta. No modifica las capas de fotografía
// o de análisis. El radio sigue la escala de la ciudad y se limita en pantalla.
import {T} from './nucleo.mjs'
export function volumen(renderer){
  let target
  const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={imagen:{value:null},zeta:{value:null},datos:{value:new T.Vector3()}}
  const shader=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 q;
    void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D imagen,zeta;
    uniform vec3 datos; varying vec2 q;
    float distancia(vec2 p){
      float z=texture2D(zeta,p).x;
      return datos.x*datos.y/(datos.y-z*(datos.y-datos.x));
    }
    void main(){
      vec4 c=texture2D(imagen,q);
      if(c.a>.001){
        vec2 px=1./vec2(textureSize(zeta,0));
        float d=distancia(q), metro=max(.008,datos.z*d);
        float radio=clamp(7./metro,2.4,15.);
        // Diferencias simétricas. Una calle inclinada conserva su iluminación.
        vec2 v=vec2(1.,0.);
        float sombra=0.;
        for(int i=0;i<6;i++){
          float r=radio*(.22+.15*float(i));
          float a=(d-distancia(q+px*v*r))/(r*metro);
          float b=(d-distancia(q-px*v*r))/(r*metro);
          float h=a*inversesqrt(a*a+1.)+b*inversesqrt(b*b+1.);
          sombra+=max(0.,h-.09)*(1.-smoothstep(8.,30.,max(abs(a),abs(b))));
          v=mat2(-.73737,.67549,-.67549,-.73737)*v;
        }
        c.rgb*=exp(-sombra*vec3(.132,.12,.098));
        float gris=dot(c.rgb,vec3(.2126,.7152,.0722));
        c.rgb=mix(vec3(gris),c.rgb,.93);
        c.rgb*=1.-.065*dot(q-.5,q-.5);
      }
      gl_FragColor=c;
      #include <colorspace_fragment>
    }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader)
  quad.frustumCulled=false;screen.add(quad)
  const size=new T.Vector2()
  function render(scene,eye){
    const {x:w,y:h}=renderer.getDrawingBufferSize(size)
    if(!target){
      target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:Math.min(2,renderer.capabilities.maxSamples)})
      target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
    }else if(target.width!==w||target.height!==h)target.setSize(w,h)
    uniforms.imagen.value=target.texture;uniforms.zeta.value=target.depthTexture
    uniforms.datos.value.set(eye.near,eye.far,2*Math.tan(eye.fov*Math.PI/360)/h)
    renderer.setRenderTarget(target);renderer.render(scene,eye)
    renderer.setRenderTarget(null);renderer.render(screen,camera)
  }
  return {render,liberar(){target?.dispose();target=null;uniforms.imagen.value=uniforms.zeta.value=null}}
}
