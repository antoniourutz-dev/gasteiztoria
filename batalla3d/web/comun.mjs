// Lo que comparten todos los materiales: relieve, sol, niebla, sombra del terreno y revelado final.
import * as T from 'three'
export const X0=-16384,Z0=-9216,PASO=16,W=1537,H=1281,BASE=500
export const uniforms={
  uVistaSol:{value:new T.Matrix4()},uPasoSol:{value:0},uProfSol:{value:null},
  uVistaTropa:{value:new T.Matrix4()},uPasoTropa:{value:0},uProfTropa:{value:null},
  uAlt:{value:null},uNor:{value:null},uSombra:{value:null},
  uSol:{value:new T.Vector3(0,1,0)},uLuz:{value:new T.Vector3(1,1,1)},uCielo:{value:new T.Vector3(.5,.6,.8)},uSuelo:{value:new T.Vector3(.3,.28,.2)},
  uBruma:{value:new T.Vector3(.7,.75,.8)},uHalo:{value:new T.Vector3(1,.8,.5)},
  uNiebla:{value:new T.Vector4(.00004,.0009,.012,12)}, // aire, densidad de la niebla baja, caída con la altura, cota
  uClaro:{value:new T.Vector4(0,0,0,0)}, // sujeto del plano: x, z, metros sin árboles y metros de hierba baja
  uDiafano:{value:0}, // metros sin humo delante de la cámara en un primer plano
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
uniform sampler2D uSombra,uProfSol,uProfTropa;
uniform mat4 uVistaSol,uVistaTropa;uniform float uPasoSol,uPasoTropa;
// Sombra que se dan los hombres y los caballos junto a la cámara, rehecha en cada imagen.
float sombraTropa(vec3 p){
  if(uPasoTropa<=0.)return 1.;
  vec3 q=(uVistaTropa*vec4(p,1.)).xyz;float borde=max(abs(q.x),abs(q.y));if(borde>=1.)return 1.;
  q=q*.5+.5;float z=q.z-(.03+uPasoTropa*1.1)/400.,v=0.;
  // Nueve muestras con pesos continuos: borde suave y sin grano.
  vec2 n=vec2(textureSize(uProfTropa,0)),t=q.xy*n-.5,f=fract(t);ivec2 i=ivec2(floor(t));
  for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){float w=(x==-1?1.-f.x:x==2?f.x:1.)*(y==-1?1.-f.y:y==2?f.y:1.);v+=w*step(z,texelFetch(uProfTropa,i+ivec2(x,y),0).r);}
  v/=9.;
  return mix(v,1.,smoothstep(.86,1.,borde));
}
float sombraFija(vec3 p){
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
float sombraLocal(vec3 p){return sombraFija(p)*mix(.12,1.,sombraTropa(p));}
float sombraTerreno(vec2 p){
  vec2 u=(p-vec2(${X0}.,${Z0}.))/vec2(${(W-1)*PASO}.,${(H-1)*PASO}.);
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 1.;
  return texture(uSombra,u).r;
}
vec3 iluminar(vec3 color,vec3 n,float sombra){
  float difusa=clamp(dot(n,uSol)*.85+.15,0.,1.);
  return color*(uLuz*difusa*sombra+mix(uSuelo,uCielo,.52+.48*n.y)*1.16);
}
// Paño, piel y metal de una figura: luz del sol con sombra propia, cielo, rebote del suelo y brillo.
vec3 figura(vec3 c,vec3 n,vec3 v,vec3 p,float oc,float brillo,float metal,float piel){
  float s=sombraTerreno(p.xz)*sombraFija(p)*sombraTropa(p+n*(.03+.09*(1.-clamp(dot(n,uSol),0.,1.)))),nl=dot(n,uSol);
  vec3 dif=mix(vec3(clamp(nl*.93+.07,0.,1.)),clamp((nl+vec3(.42,.16,.08))/vec3(1.42,1.16,1.08),0.,1.),piel);
  float a=oc*oc*.55+oc*.45;
  vec3 ci=mix(uCielo,vec3(dot(uCielo,vec3(.3,.55,.15))),.5);
  vec3 amb=mix(uSuelo*1.25,ci,.5+.5*n.y)*1.38*a+uLuz*.05*a*(1.-n.y);
  vec3 h=normalize(uSol+v);float nv=clamp(dot(n,v),0.,1.),e=mix(9.,190.,brillo*brillo);
  vec3 f0=mix(vec3(.045),c*1.5+.08,metal);float fr=pow(1.-nv,5.);
  vec3 esp=(f0+(1.-f0)*fr*.35*brillo)*uLuz*s*pow(max(dot(n,h),0.),e)*(e+8.)*.026*step(0.,nl);
  vec3 rf=reflect(-v,n);vec3 env=mix(uSuelo*.7,mix(uBruma,ci,clamp(rf.y*1.6,0.,1.)),smoothstep(-.15,.2,rf.y));
  vec3 o=c*(1.-metal*.85)*(uLuz*dif*s+amb);
  o+=env*(f0*(brillo*.55+metal*.75)+fr*.10*(.4+brillo))*a;
  return o+esp*mix(.35,1.,oc);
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

// Fotografía como textura, con sus reducciones. `rep` la repite como suelo.
// En el móvil, los materiales van a la mitad de tamaño y se suelta la copia en cuanto está en la tarjeta gráfica.
export const ajuste={ligero:false}
export async function foto(url,{rep=false,nitida=4,alfa=false,avance}={}){
  const trae=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const o={premultiplyAlpha:'none',colorSpaceConversion:'none'},q=await createImageBitmap(await r.blob(),o);if(!ajuste.ligero||nitida===1||q.width<1024)return q;const m=await createImageBitmap(q,{...o,resizeWidth:q.width>>1,resizeHeight:q.height>>1,resizeQuality:'medium'});q.close();return m}
  let t
  if(alfa){
    // El recorte va en un archivo aparte: Safari borra el color de lo transparente y dejaría bordes negros a lo lejos.
    const [c,a]=await Promise.all([trae(url),trae(url.replace('.webp','-t.webp'))]),w=c.width,h=c.height,x=Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d',{willReadFrequently:true})
    x.drawImage(a,0,0);const m=x.getImageData(0,0,w,h).data;x.drawImage(c,0,0);const d=x.getImageData(0,0,w,h).data;for(let i=0;i<d.length;i+=4)d[i+3]=m[i]
    c.close();a.close();x.canvas.width=0;t=new T.DataTexture(new Uint8Array(d.buffer),w,h);t.magFilter=T.LinearFilter
  }else t=new T.Texture(await trae(url))
  const suelta=t.image;t.onUpdate=()=>{t.onUpdate=null;suelta.close?.();t.source.data={width:suelta.width||t.image.width,height:suelta.height||t.image.height,data:null}}
  avance?.()
  t.flipY=false;t.premultiplyAlpha=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=nitida;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t
}
