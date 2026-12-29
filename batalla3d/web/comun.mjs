// Lo que comparten todos los materiales: relieve, sol, niebla, sombra del terreno y revelado final.
import * as T from 'three'
export const X0=-16384,Z0=-9216,PASO=16,W=1537,H=1281,BASE=500
export const uniforms={
  uVistaSol:{value:new T.Matrix4()},uPasoSol:{value:0},uProfSol:{value:null},
  uAlt:{value:null},uNor:{value:null},uSombra:{value:null},
  uSol:{value:new T.Vector3(0,1,0)},uLuz:{value:new T.Vector3(1,1,1)},uCielo:{value:new T.Vector3(.5,.6,.8)},uSuelo:{value:new T.Vector3(.3,.28,.2)},
  uBruma:{value:new T.Vector3(.7,.75,.8)},uHalo:{value:new T.Vector3(1,.8,.5)},
  uNiebla:{value:new T.Vector4(.00004,.0009,.012,12)}, // aire, densidad de la niebla baja, caída con la altura, cota
  uReloj:{value:0},uCam:{value:new T.Vector3()},uExp:{value:1},uViento:{value:new T.Vector2(2.2,-1.1)}
}
export const GLSL={
  alt:`
uniform highp sampler2D uAlt;
const vec2 ORI=vec2(${X0}.,${Z0}.);
float cota(ivec2 c){return texelFetch(uAlt,clamp(c,ivec2(0),ivec2(${W-1},${H-1})),0).r;}
float alt(vec2 p){
  vec2 g=(p-ORI)/${PASO}.;ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);
  return mix(mix(cota(i),cota(i+ivec2(1,0)),f.x),mix(cota(i+ivec2(0,1)),cota(i+ivec2(1,1)),f.x),f.y);
}`,
  luz:`
uniform vec3 uSol,uLuz,uCielo,uSuelo,uBruma,uHalo,uCam;uniform vec4 uNiebla;uniform float uExp,uReloj;
uniform sampler2D uSombra,uProfSol;
uniform mat4 uVistaSol;uniform float uPasoSol;
float sombraLocal(vec3 p){
  if(uPasoSol<=0.)return 1.;
  vec3 q=(uVistaSol*vec4(p,1.)).xyz;
  float borde=max(abs(q.x),abs(q.y));if(borde>=1.)return 1.;
  q=q*.5+.5;
  float z=q.z-(.08+uPasoSol*1.35)/6000.;
  vec2 t=vec2(.55,-.55)/vec2(textureSize(uProfSol,0));
  float v=step(z,texture(uProfSol,q.xy+t.xx).r)+step(z,texture(uProfSol,q.xy+t.xy).r)
         +step(z,texture(uProfSol,q.xy+t.yx).r)+step(z,texture(uProfSol,q.xy+t.yy).r);
  return mix(.16+.21*v,1.,smoothstep(.76,1.,borde));
}
float sombraTerreno(vec2 p){
  vec2 u=(p-vec2(${X0}.,${Z0}.))/vec2(${(W-1)*PASO}.,${(H-1)*PASO}.);
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 1.;
  return texture(uSombra,u).r;
}
vec3 iluminar(vec3 color,vec3 n,float sombra){
  float difusa=clamp(dot(n,uSol)*.85+.15,0.,1.);
  return color*(uLuz*difusa*sombra+mix(uSuelo,uCielo,.52+.48*n.y)*1.16);
}
// Niebla con densidad que baja con la altura, integrada a lo largo del rayo.
float opacidadAire(vec3 p){
  vec3 v=p-uCam;float L=length(v),b=uNiebla.z,dy=v.y;
  float baja=min(uCam.y,p.y),t=abs(dy)*b;
  float f=t<1e-3?1.:(1.-exp(-t))/t;
  float a=exp(-b*max(baja-uNiebla.w,-40.));
  return 1.-exp(-L*(uNiebla.x+uNiebla.y*a*f));
}
vec3 aire(vec3 color,vec3 p){
  vec3 v=normalize(p-uCam);
  float s=pow(max(dot(v,uSol),0.),6.);
  float velo=opacidadAire(p);
  vec3 horizonte=uBruma+uHalo*s;
  return mix(color,horizonte,velo);
}
// Curva fílmica (ACES aproximada) y paso a sRGB.
vec3 revelar(vec3 c){
  c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=clamp(c,0.,1.);
  return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThan(c,vec3(.0031308))));
}
vec3 lineal(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}`,
  azar:`
float azar(float n){return fract(sin(n*12.9898)*43758.5453);}
float azar2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(azar2(i),azar2(i+vec2(1,0)),f.x),mix(azar2(i+vec2(0,1)),azar2(i+vec2(1,1)),f.x),f.y);}`
}
export function material(o){
  const usa=Object.assign({},uniforms,o.uniforms)
  return new T.ShaderMaterial({glslVersion:T.GLSL3,side:o.side??T.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,
    depthTest:o.depthTest??true,blending:o.blending??T.NormalBlending,uniforms:usa,defines:o.defines??{},extensions:{derivatives:true},alphaToCoverage:!!o.alphaToCoverage,
    vertexShader:'precision highp float;precision highp int;precision highp sampler2D;\n'+o.vertex,
    fragmentShader:'precision highp float;precision highp int;precision highp sampler2D;\nlayout(location=0) out vec4 salida;\n'+o.fragment})
}
export const sat=v=>Math.min(1,Math.max(0,v)),mix=(a,b,t)=>a+(b-a)*t,suave=t=>{t=sat(t);return t*t*(3-2*t)}
export const paso=(a,b,v)=>suave((v-a)/(b-a))
