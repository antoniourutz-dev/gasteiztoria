// Un árbol es un cuadrado que mira a la cámara y elige su foto según desde dónde se ve (arboleda.py).
import * as T from 'three'
import {AIRE_PARS,NIEBLA,REVELADO,conPrisa,piel} from './piel.mjs'
// Quejigo, haya, encina, chopo, aliso, frutal, mata y castaño. Radio de la copa respecto a la altura.
export const ESPECIE={quejigo:0,haya:1,encina:2,chopo:3,aliso:4,frutal:5,mata:6,castano:7}
const RADIO=[.47,.36,.45,.115,.30,.47,.54,.45]
const VERTICE=`
attribute vec4 sitio; attribute vec3 porte; uniform vec3 solDir;
varying vec2 vHoja; varying vec2 vHoja2; varying float vPaso; varying vec3 vDer; varying vec3 vArr; varying vec3 vVe; varying vec3 vMundo; varying vec2 vSuerte; varying float vAlto;
vec2 hoja_(float e,float fila,float col,vec2 q){return (vec2(mod(e,4.)*4.+col,floor(e/4.)*4.+fila)+clamp(q,.004,.996))/vec2(16.,8.);}
`
const PONER=`
  vec3 pie=(modelMatrix*vec4(sitio.xyz,1.)).xyz;
  #ifdef SOMBRA
  vec3 ve=solDir;
  #else
  vec3 ve=normalize(cameraPosition-pie-vec3(0.,sitio.w*.5,0.));
  #endif
  float alza=clamp((degrees(asin(clamp(ve.y,-1.,1.)))-6.)/26.,0.,3.);
  float giro=atan(ve.x,ve.z)/1.5707963+porte.y*4.,col=mod(floor(giro+.5),4.),fila=min(floor(alza),2.);
  vec3 der=normalize(vec3(ve.z,0.,-ve.x)+vec3(1e-5,0.,0.)),arr=cross(ve,der);
  float espejo=fract(porte.y*37.)>.5?-1.:1.;
  vec2 q=vec2(position.x*espejo+.5,.5-position.y);
  vHoja=hoja_(porte.x,fila,col,q);vHoja2=hoja_(porte.x,fila+1.,col,q);vPaso=smoothstep(.25,.75,alza-fila);
  vDer=der*espejo;vArr=arr;vVe=ve;vSuerte=vec2(porte.y,porte.x);vAlto=sitio.w;
  // La anchura propia se aplica en planta: visto desde arriba se ensancha en los dos sentidos.
  vec2 talla=vec2(porte.z,mix(1.,porte.z,ve.y*ve.y))*sitio.w*1.2;
  transformed=sitio.xyz+vec3(0.,sitio.w*.5,0.)+der*position.x*talla.x+arr*position.y*talla.y;
`
const LEER=`
uniform sampler2D arbolCorte; varying vec2 vHoja; varying vec2 vHoja2; varying float vPaso;
float recorte_(){
  float a=mix(texture2D(arbolCorte,vHoja).g,texture2D(arbolCorte,vHoja2).g,vPaso);
  // Al alejarse, la media del recorte adelgaza la copa: se compensa con el nivel de detalle.
  vec2 t=vec2(textureSize(arbolCorte,0)),dx=dFdx(vHoja)*t,dy=dFdy(vHoja)*t;float lod=clamp(.5*log2(max(dot(dx,dx),dot(dy,dy))),0.,6.);
  return a*(1.+lod*.22);
}
`
const cuadro=()=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
  g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);return g
}
function follaje(otono,suave){
  // Bordes suaves con las muestras de la pantalla. El alfa del lienzo no se toca: detrás está el cielo de la página.
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,...(suave&&{alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,piel,{otono})
    s.vertexShader=VERTICE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed;'+PONER)
      .replace('#include <project_vertex>','#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;')
      // La copa no se da sombra a sí misma por el plano en que está dibujada: se consulta desde su lado soleado.
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\nworldPosition.xyz+=solDir*sitio.w*.16;\n#endif')
    s.fragmentShader=LEER+`uniform sampler2D arbolColor,arbolNormal; uniform float otono; varying vec3 vDer,vArr,vVe,vMundo; varying vec2 vSuerte; varying float vAlto; vec3 hojaN; float bulto_;
`+AIRE_PARS+conPrisa(s.fragmentShader)
      .replace('#include <color_fragment>',`
        float corte=recorte_();${suave?'corte=clamp((corte-.42)/max(fwidth(corte),.08)+.5,0.,1.);if(corte<.12)discard;':'if(corte<.40)discard;'}
        vec3 k=mix(texture2D(arbolColor,vHoja).rgb,texture2D(arbolColor,vHoja2).rgb,vPaso);k=pow(k,vec3(2.2))*.44;k=mix(vec3(gris_(k)),k,.84)*vec3(1.04,.97,.96);
        vec3 n_=mix(texture2D(arbolNormal,vHoja).rgb,texture2D(arbolNormal,vHoja2).rgb,vPaso)*2.-1.;
        hojaN=normalize(vDer*n_.x+vArr*n_.y+vVe*max(.12,n_.z));
        // Relieve de la copa hacia la cámara: curva el borde de las sombras que recibe. La luz abarca 7.300 m de fondo.
        bulto_=(max(0.,dot(vVe,solDir))*n_.z*.62+n_.x*.16*dot(vDer,solDir)+n_.y*.2*dot(vArr,solDir)+.10)*vAlto/7300.;
        float s1=fract(vSuerte.x*57.3),s2=fract(vSuerte.x*91.7),hoja=smoothstep(-.02,.02,k.g-k.r*.96);
        k*=mix(.74,1.22,s1)*mix(vec3(1.),mix(vec3(1.16,1.,.80),vec3(.84,1.,1.06),s2),hoja);
        // En otoño cambian los de hoja caduca, cada uno a su paso.
        float cambia=otono*hoja*(vSuerte.y>1.5&&vSuerte.y<2.5?0.:1.)*smoothstep(.05,.75,s2+otono*.35-.2);
        k=mix(k,gris_(k)*mix(vec3(2.1,1.25,.30),vec3(2.2,.85,.32),s1),cambia*.82);
        diffuseColor.rgb=k;`)
      .replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*hojaN);')
      .replace('#include <emissivemap_fragment>',`
        // La luz atraviesa la hoja cuando el sol queda detrás.
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.5)*aireSol*(.10+.55*pow(max(0.,-dot(vVe,solDir)),3.))*hoja;`)
      .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replaceAll('vDirectionalShadowCoord[ i ]','(vDirectionalShadowCoord[ i ]-vec4(0.,0.,bulto_,0.))'))
      .replace('#include <tonemapping_fragment>',REVELADO).replace('#include <fog_fragment>',NIEBLA)
      .replace('void main() {','float gris_(vec3 c){return dot(c,vec3(.3,.59,.11));}\nvoid main() {')
  }
  mat.customProgramCacheKey=()=>'arbolado'+suave
  return mat
}
function sombra(){
  const mat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,piel)
    s.vertexShader='#define SOMBRA\n'+VERTICE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed;'+PONER)
    s.fragmentShader=LEER+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(texture2D(arbolCorte,vPaso>.5?vHoja2:vHoja).g<.36)discard;')
  }
  mat.customProgramCacheKey=()=>'arbolado-sombra'
  return mat
}
// Cada fila: x, y, z, altura, radio, azar y clase (0 a repartir, 1 columnar, 10 o más la especie). Con radio 0, el de su especie.
export function arboles(rows,otono,suave=false){
  const n=rows.length/7,sitio=new Float32Array(n*4),porte=new Float32Array(n*3)
  // El orden reparte cada tramo por toda la ciudad: así, de lejos, basta con dibujar los primeros.
  const orden=Array.from({length:n},(_,i)=>i).sort((a,b)=>a*.618034%1-b*.618034%1)
  for(let i=0;i<n;i++){
    const [x,y,z,h,r,a,clase]=rows.subarray(orden[i]*7,orden[i]*7+7)
    const e=clase>=10?clase-10:clase?3:[0,1,7,4,1,5][Math.floor(a*997)%6]
    sitio.set([x,y,z,h],i*4);porte.set([e,a,r?Math.min(2.2,Math.max(.5,r/(h*RADIO[e]))):.88+.24*(a*7%1)],i*3)
  }
  const g=cuadro();g.setAttribute('sitio',new T.InstancedBufferAttribute(sitio,4));g.setAttribute('porte',new T.InstancedBufferAttribute(porte,3));g.instanceCount=n
  const m=new T.Mesh(g,follaje(otono,suave));m.renderOrder=2;m.customDepthMaterial=sombra();m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.total=n
  return m
}
