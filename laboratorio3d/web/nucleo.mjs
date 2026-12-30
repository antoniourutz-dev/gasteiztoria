// Núcleo común de la ciudad y del Casco siglo a siglo: cámara, luz, materiales y teselas.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unzlibSync} from 'fflate'
import {solar} from './sol.mjs'
import {normales} from './suelo.mjs'
import {COLOREAR} from './color.mjs'

export {T}
const sat=n=>Math.min(1,Math.max(0,n))
const mix=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),sat(f))
export const movil=matchMedia('(pointer:coarse),(max-width:760px)').matches

// La marca (canal alfa) lleva el tipo de superficie en los 4 bits bajos y la evidencia en los altos.
// 1 terreno, 2 camino, 3 teja, 6 hueco, 7 madera y piedra menuda, 8 agua, 9 cubierta vegetal. Evidencia: 0 conjetural, 1 interpretada, 2 documentada.
export const uniformes={otono:{value:0},evidencia:{value:0},lamparas:{value:0},elegida:{value:-1},rebaja:{value:0},anio:{value:2026},edad:{value:0},encoge:{value:0},sobrio:{value:0},vuelo:{value:0},plano:{value:new T.Vector4(0,0,0,1e6)},aFoto:{value:new T.Matrix3().set(1/9300,0,.48,0,1/9040,.53,0,0,1)}}
const VERTEX=`
varying vec3 vMundo; varying float vPieza;
#ifdef FOTO
uniform float hundir;
#endif
#if defined(PIEZAS)||defined(FACHADA)
uniform float encoge;
#endif
#ifdef PIEZAS
attribute float pieza; uniform float elegida;
#endif
#ifdef FACHADA
attribute vec4 muro; uniform float elegida; varying vec3 vMuro; varying float vCasa;
#endif
#ifdef VIDA
attribute vec4 vida; attribute vec2 cota; uniform float anio; varying float vTope; varying float vObra; varying float vEdad; varying float vVidrio;
#endif
#ifdef TERRENO
attribute float urbe; varying float vUrbe;
#endif
`
const FRAGMENT=`
uniform float otono;
varying vec3 vMundo; varying float vPieza;
uniform float evidencia, lamparas, rebaja, edad, anio, vuelo, sobrio;
#if defined(PIEZAS)||defined(FACHADA)
uniform float encoge;
#endif
 uniform vec4 plano; uniform mat3 aFoto;
#ifdef FOTO
${COLOREAR}
uniform sampler2D foto, fotoCentro, fina0, fina1; uniform vec4 marcoCentro; uniform vec3 marcoF0, marcoF1; uniform float fotoK, fotoGris, finaK;
#endif
#ifdef VELO
uniform float velo;
#endif
#ifdef VIDA
varying float vTope; varying float vObra; varying float vEdad;
vec3 siglo(float y){
 vec3 c=vec3(.36,.22,.42);
 c=mix(c,vec3(.55,.12,.16),step(1100.,y));c=mix(c,vec3(.80,.27,.10),step(1250.,y));c=mix(c,vec3(.90,.52,.12),step(1430.,y));
 c=mix(c,vec3(.88,.75,.28),step(1600.,y));c=mix(c,vec3(.42,.62,.32),step(1780.,y));c=mix(c,vec3(.12,.50,.52),step(1900.,y));return mix(c,vec3(.20,.34,.62),step(1960.,y));
}
#endif
#ifdef TERRENO
varying float vUrbe;
#endif
float azar(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float grano(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(azar(i),azar(i+vec3(1,0,0)),f.x),mix(azar(i+vec3(0,1,0)),azar(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(azar(i+vec3(0,0,1)),azar(i+vec3(1,0,1)),f.x),mix(azar(i+vec3(0,1,1)),azar(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tipo, hueco=0., luzHueco=0.;
#ifdef FACHADA
varying vec3 vMuro; varying float vCasa;
#endif
`
const COLOR=`
float marca=floor(vColor.a*255.+.5), prueba=floor(marca/16.);
tipo=marca-prueba*16.;
#if defined(PIEZAS)||defined(FACHADA)
if(encoge>0.&&(tipo==2.||tipo==3.))discard;
#endif
vec3 tono=vColor.rgb;
#ifndef LINEAL
tono=pow(tono,vec3(2.2));
#endif
vec3 dx=dFdx(vMundo), dy=dFdy(vMundo);
float fino=max(length(dx),length(dy));
if(tipo==9.){
  // Fibras paralelas al faldón. Se promedian cuando ocupan menos de un píxel.
  vec3 n=normalize(cross(dx,dy));
  float p=dot(vMundo,normalize(cross(n,vec3(0,1,0))+vec3(.00001)));
  tono*=.68+.54*grano(vec3(p*2.,vMundo.y*.75,7.));
  tono*=1.+(.5-azar(vec3(floor(p*16.),0.,9.)))*.57*(1.-smoothstep(.025,.095,fino));
}else if(tipo==8.){
  vec2 q=vMundo.xz;
  float ola=grano(vec3(q*vec2(1.7,.73),4.));
  float reflejo=pow(1.-abs(normalize(cameraPosition-vMundo).y),3.);
  tono=mix(vec3(.032,.104,.113),vec3(.40,.57,.60),.32*ola+.63*reflejo)
      +.22*smoothstep(.72,.9,ola)*(1.-smoothstep(.3,1.3,fino));
}else if(tipo==3.){
  vec3 cara=normalize(cross(dx,dy));
  vec3 filo=normalize(cross(cara,vec3(0.,1.,0.))+vec3(1e-5));
  float u=dot(vMundo,filo)/.34, v=dot(vMundo,cross(cara,filo))/.62;
  float cerca=smoothstep(.34,.09,fino);
  float teja=.80+.30*abs(sin(u*3.14159))+.10*step(.16,fract(v));
  tono*=mix(1.,teja*(.86+.3*azar(vec3(floor(u),floor(v),3.))),cerca);
  tono*=.90+.2*grano(vMundo*.42);
  tono=mix(vec3(dot(tono,vec3(.35,.5,.15))),tono,.80);
}else if(tipo==6.){
  tono*=.8+.4*azar(floor(vMundo*.4));
}else if(tipo==0.||tipo==5.){
  tono*=.93+.13*grano(vMundo*.7);
  // Sillería con juntas, solo en las piezas de piedra y de cerca.
  if(tipo==5.){
    float cerca=smoothstep(.16,.03,fino);
    float hilada=vMundo.y/.42, largo=(vMundo.x*.8+vMundo.z*.6)/.86+.5*mod(floor(hilada),2.);
    float junta=min(smoothstep(0.,.10,fract(hilada)),smoothstep(0.,.06,fract(largo)));
    tono*=mix(1.,(.72+.28*junta)*(.88+.24*azar(vec3(floor(largo),floor(hilada),1.))),cerca);
  }
}else tono*=.92+.16*grano(vMundo*.23);
#if defined(FOTO) || defined(VELO)
if(tipo==1.){
  // Variación de hierba, lindes y rastrojo en coordenadas métricas, sin mosaicos de textura.
  vec2 p=vMundo.xz;
  float bloque=grano(vec3(p*.014,9.)), hierba=grano(vec3(p*.145,4.));
  float finoK=1.-smoothstep(.18,1.22,fino);
  float mota=grano(vec3(p*1.63,2.));
  float verde=smoothstep(-.017,.053,tono.g-tono.r);
  vec3 prado=mix(vec3(.49,.69,.76),vec3(.99,.88,.69),smoothstep(.23,.82,bloque+hierba*.19+otono*.12));
  tono*=mix(vec3(.92,.9,.82),prado,verde)*(.72+.46*hierba+.18*bloque+finoK*(mota-.5)*.49);
  #ifdef VELO
    float linea=dot(p,vec2(.985,.168))*6.15;
    tono*=1.+(.12*sin(linea)+.06*sin(linea*.5))*(1.-smoothstep(.14,.66,fino));
  #endif
}
#endif
#ifdef FOTO
// Desde el globo el campo se ve de cerca y al sesgo: surcos, matas y un verde menos vivo.
if(vuelo>.5){
  float verde=smoothstep(-.02,.06,tono.g-tono.r);
  vec2 finca=floor(vMundo.xz/vec2(74.,58.)+.35*grano(vec3(vMundo.xz*.02,1.)));
  float giro=azar(vec3(finca,4.))*3.14,surco=sin(dot(vMundo.xz,vec2(cos(giro),sin(giro)))*2.1);
  float mata=grano(vec3(vMundo.xz*.55,2.))*.6+grano(vec3(vMundo.xz*1.7,5.))*.4;
  float cerca=smoothstep(1.1,.12,fino);
  tono*=mix(1.,(.80+.42*mata)*(1.+.09*surco*verde*step(.35,azar(vec3(finca,9.)))),cerca);
  tono*=.86+.28*grano(vec3(vMundo.xz*.035,7.));
  tono=mix(vec3(dot(tono,vec3(.3,.58,.12))),tono,mix(1.,.74,verde))*mix(vec3(1.),vec3(1.02,.90,.80),verde);
}
#endif
#ifdef FACHADA
// Ventanas dibujadas por el sombreado: una fila por planta y un hueco cada tres metros. Son de ambiente.
if(tipo==0.&&abs(vMuro.y)>1.){
  bool nave=vMuro.y<0.;
  float largo=floor(abs(vMuro.y)*10.+.5)*.1,n=max(1.,floor(largo/(nave?6.:3.05)));
  vec2 q=vec2(vMuro.x/largo*n,vMuro.z),f=fract(q),w=max(fwidth(q),vec2(1e-4));
  float suerte=azar(vec3(floor(q),floor(vCasa+.5)*.13));
  vec2 medio=nave?vec2(.44,.09):vec2(suerte<.22?.33:.22,.25),centro=nave?vec2(.5,.2):vec2(.5,.52);
  vec2 borde=abs(f-centro);
  vec2 dentro=clamp((medio-borde)/w+.5,0.,1.),marco=clamp((medio+vec2(.035,.045)-borde)/w+.5,0.,1.);
  float valido=step(0.,vMuro.z),detalle=1.-smoothstep(.22,.6,max(w.x,w.y));
  hueco=dentro.x*dentro.y*valido*detalle;
  vec3 vidrio=mix(vec3(.05,.06,.07),vec3(.32,.30,.26),step(.8,suerte)*step(f.y,centro.y+.02));
  tono=mix(tono,tono*1.14,marco.x*marco.y*valido*detalle*(nave?0.:1.));
  tono=mix(tono,vidrio,hueco);
  // De lejos queda el tono medio de la fachada, sin parpadeo.
  tono*=1.-(1.-detalle)*valido*(nave?.10:.20);
  luzHueco=hueco*step(suerte,.42);
}
#endif
#ifdef CORTE
if(tipo==1.){
  // Losas del pavimento, a escuadra con el templo.
  vec2 l=vec2(dot(vMundo.xz,vec2(.946,-.324)),dot(vMundo.xz,vec2(.324,.946)))/vec2(1.15,.78);l.x+=.5*mod(floor(l.y),2.);
  vec2 r=smoothstep(vec2(0.),vec2(.035,.05),fract(l));
  tono*=mix(1.,(.62+.38*r.x*r.y)*(.84+.34*azar(vec3(floor(l),2.))),smoothstep(.14,.03,fino));
}
#endif
#ifdef TERRENO
{
  // El borde de la ciudad se deshace en tramos irregulares, no por la malla del terreno.
  float urbe=vUrbe+(grano(vMundo*.16)-.5)*110.+(grano(vMundo*.6)-.5)*50.;
  float pisado=smoothstep(urbe,urbe+30.,anio);
  vec3 firme=mix(vec3(.47,.36,.22),vec3(.44,.40,.33),smoothstep(1700.,1900.,anio))*(.86+.22*grano(vMundo*.35));
  tono=mix(tono,firme,pisado);
}
#endif
#ifdef VIDA
if(tipo==2.)tono=mix(tono,tono*vec3(.82,.86,.92),smoothstep(1750.,1950.,anio));
if(edad>.5&&tipo!=2.&&tipo!=6.)tono=siglo(vEdad)*(tipo==3.?.86:1.12);
#endif
#ifdef FOTO
if(fotoK>.001||finaK>.5){
  vec2 q=(aFoto*vec3(vMundo.xz,1.)).xy;
  vec2 orilla=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(0.),vec2(.05),1.-q);
  vec3 vista=texture2D(foto,vec2(q.x,1.-q.y)).rgb;
  vec2 c=(q-marcoCentro.xy)/marcoCentro.zw;
  vec2 dentro=smoothstep(vec2(0.),vec2(.04),c)*smoothstep(vec2(0.),vec2(.04),1.-c);
  vista=mix(vista,texture2D(fotoCentro,vec2(c.x,1.-c.y)).rgb,dentro.x*dentro.y);
  if(fotoGris>.5)vista=pow(colorear(pow(vista,vec3(1./2.2)),0.),vec3(2.2));
  float peso=fotoK*orilla.x*orilla.y;
  if(fotoK<.001)vista=tono;
  #ifdef TERRENO
  // A ras de calle la fotografía aérea no tiene detalle: dentro de la ciudad manda el pavimento.
  peso*=mix(1.,.3+.7*smoothstep(.05,.42,fino),smoothstep(vUrbe,vUrbe+30.,anio));
  #endif
  tono=mix(tono,vista,peso);
  if(finaK>.5){
    // Encima, el suelo a la definición de la pantalla: primero el recuadro medio y luego el cercano.
    vec2 r=(vMundo.xz-marcoF1.xy)/marcoF1.z;vec4 f=texture2D(fina1,vec2(r.x,-r.y)*.5+.5);
    float b=f.a*(1.-smoothstep(.94,.99,max(abs(r.x),abs(r.y))));tono=mix(tono,pow(f.rgb/max(f.a,.01),vec3(2.2)),b);
    r=(vMundo.xz-marcoF0.xy)/marcoF0.z;f=texture2D(fina0,vec2(r.x,-r.y)*.5+.5);
    b=f.a*(1.-smoothstep(.94,.99,max(abs(r.x),abs(r.y))));tono=mix(tono,pow(f.rgb/max(f.a,.01),vec3(2.2)),b);
  }
}
#endif
#if defined(PIEZAS)||defined(FACHADA)
prueba=max(0.,prueba-rebaja);
#endif
if(sobrio>0.&&tipo!=1.)tono=mix(tono,vec3(dot(tono,vec3(.42,.5,.08)))*vec3(1.10,1.,.86),sobrio);
if(evidencia>.5&&tipo!=1.){
  float gris=dot(tono,vec3(.3,.6,.1));
  tono=prueba>1.5?tono:prueba>.5?mix(tono,vec3(gris)*vec3(1.02,1.,.94),.86):mix(vec3(gris)*vec3(.80,.86,1.08)+.10,vec3(.42,.47,.60),.42);
}
#ifdef VIDA
tono=mix(tono,vec3(.85,.30,.10),vObra*smoothstep(.55,.0,vTope-vMundo.y));
#endif
diffuseColor.rgb*=tono;
#ifdef VELO
diffuseColor.a=velo;
#else
diffuseColor.a=1.;
#endif
#if defined(PIEZAS)||defined(FACHADA)
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.42,.38),vPieza);
#endif
`
const VIDA_VERTEX=`
#ifdef VIDA
 float a=anio*10.;
 float hecho=vida.y>vida.x?clamp((a-vida.x)/(vida.y-vida.x),0.,1.):step(vida.x,a);
 vTope=mix(cota.x,cota.y,hecho)*.1; vObra=step(.0001,hecho)*step(hecho,.9999); vEdad=vida.y*.1; vVidrio=vida.w;
 if(hecho<=0.||a>=vida.z)transformed=vec3(0.,-9e4,0.);
#endif
#ifdef TERRENO
 vUrbe=urbe;
#endif
`
const HUNDE=`
#ifdef FOTO
 if(hundir>0.){vec2 b=(modelMatrix*vec4(transformed,1.)).xz;transformed.y-=hundir*step(-5300.,b.x)*step(b.x,5300.)*step(-3500.,b.y)*step(b.y,3300.);}
#endif
#if defined(PIEZAS)||defined(FACHADA)
 // La maqueta queda justo por dentro de la malla fotográfica y tapa las medianeras que esta no tiene.
 transformed-=objectNormal*encoge/length(modelMatrix[0].xyz);
#endif
`
function parche(mat,{lineal=false,fachada=false,piezas=false,vida=false,sombra=false,foto=null,velo=null,terreno=false,corte=false}){
  mat.defines={...mat.defines,...(lineal&&{LINEAL:1}),...(piezas&&{PIEZAS:1}),...(fachada&&{FACHADA:1}),...(vida&&{VIDA:1}),...(foto&&{FOTO:1}),...(velo&&{VELO:1}),...(terreno&&{TERRENO:1}),...(corte&&{CORTE:1})}
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniformes,foto,velo)
    s.vertexShader=(VERTEX+s.vertexShader)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+VIDA_VERTEX+HUNDE)
      .replace('#include <project_vertex>','#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;'
        +(sombra?'':'transformedNormal=faceforward(transformedNormal,mvPosition.xyz,transformedNormal);')
        +(piezas?'vPieza=abs(pieza-elegida)<.5?1.:0.;':fachada?'vPieza=abs(muro.w-elegida)<.5?1.:0.;vMuro=muro.xyz*vec3(.1,.1,.01);vCasa=muro.w;':'vPieza=0.;'))
    const corta='#ifdef VIDA\nif(vMundo.y>vTope+.01)discard;\n#endif\n#ifdef CORTE\nif(dot(vMundo,plano.xyz)>plano.w)discard;\n#endif'
    if(sombra){
      s.fragmentShader='varying vec3 vMundo; varying float vPieza;\n#ifdef VIDA\nvarying float vTope; varying float vObra; varying float vVidrio;\n#endif\nuniform vec4 plano;\n'+
        s.fragmentShader.replace('#include <clipping_planes_fragment>',corta+'\n#ifdef VIDA\nif(vVidrio>.5)discard;\n#endif')
    }else s.fragmentShader=(FRAGMENT+s.fragmentShader)
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+corta)
      .replace('#include <color_fragment>',COLOR)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(tipo==6.&&azar(floor(vMundo/vec3(2.6,3.,2.6)))<.42)totalEmissiveRadiance+=vec3(1.,.55,.18)*lamparas;
        totalEmissiveRadiance+=vec3(1.,.55,.18)*lamparas*luzHueco;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #ifdef CORTE
        // Dentro del templo la luz del cielo llega filtrada y se suman las lámparas de la nave.
        vec2 d=vMundo.xz-vec2(23.9,-497.2);
        vec3 q=vec3(dot(d,vec2(.946,-.324)),vMundo.y-27.,dot(d,vec2(.324,.946)));
        float alta=step(abs(q.z),5.2)*step(q.x,13.)+step(abs(q.x),4.95)*step(abs(q.z),22.7);
        float dentro=step(-34.5,q.x)*step(q.x,20.)*step(-6.,q.y)*step(q.y,alta>.5?23.7:12.9)*max(step(.5,alta),step(abs(q.z),10.6));
        if(dentro>.5){
          reflectedLight.indirectDiffuse*=mix(.72,.55,smoothstep(2.,20.,q.y))*(plano.w>1e5?1.25:1.5);
          vec3 suma=vec3(0.),aqui=vec3(q.x,q.y,q.z);
          vec3 cara=inverseTransformDirection(normal,viewMatrix);
          cara=vec3(dot(cara.xz,vec2(.946,-.324)),cara.y,dot(cara.xz,vec2(.324,.946)));
          for(int i=0;i<6;i++){
            vec3 l=vec3(-31.+float(i)*7.8,7.6,0.)-aqui;float r2=dot(l,l);
            suma+=(max(0.,dot(cara,l)/sqrt(r2))*.85+.15)*30./(16.+r2);
          }
          reflectedLight.directDiffuse+=diffuseColor.rgb*suma*vec3(1.,.80,.54)*(.42+lamparas*.5);
          if(tipo==6.)totalEmissiveRadiance+=diffuseColor.rgb*(1.9-lamparas*1.7);
        }else if(anio>1890.&&tipo!=6.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*lamparas*(.16+.62*exp(-max(q.y,0.)*.045)); // iluminación nocturna
        #endif`)
  }
  mat.customProgramCacheKey=()=>'gt'+[lineal,fachada,piezas,vida,sombra,!!foto,!!velo,terreno,corte]
  return mat
}
export const materia=(o={})=>parche(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o.extra}),o)
export const sombraVida=(corte=false)=>parche(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),{vida:true,sombra:true,corte})

// Una vez en la tarjeta gráfica, la copia de JavaScript sobra. Se conserva la de lo que se puede señalar con el dedo.
function alSubir(){this.array=null}
export const soltar=(...atributos)=>atributos.forEach(a=>a.onUpload(alSubir))

export function malla({pos,col,nor=normales(pos),vida,cota},mat){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,4,true))
  g.setAttribute('color',new T.BufferAttribute(col,4,true))
  if(vida){
    g.setAttribute('vida',new T.BufferAttribute(vida,4));g.setAttribute('cota',new T.BufferAttribute(cota,2))
  }
  const m=new T.Mesh(g,mat)
  m.castShadow=m.receiveShadow=true
  return m
}
// Malla de una zona del censo: posiciones en decímetros y un solo índice, por nivel de detalle y dentro de él por año.
export function zonaCenso({pos,nor,col,muro,index,x,y,z},mat){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,4))
  g.setAttribute('normal',new T.BufferAttribute(nor,4,true))
  g.setAttribute('color',new T.BufferAttribute(col,4,true))
  g.setAttribute('muro',new T.BufferAttribute(muro,4))
  g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();soltar(g.attributes.color)
  const m=new T.Mesh(g,mat)
  m.position.set(x,y,z);m.scale.setScalar(.1);m.castShadow=m.receiveShadow=true
  return m
}
export async function leer(base,path,type='arrayBuffer'){
  const r=await fetch(base+path)
  if(!r.ok)throw Error(path+' '+r.status)
  return r[type]()
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export async function mallas(base,path){
  let b=await leer(base,path)
  if(path.endsWith('.bin'))b=unzlibSync(new Uint8Array(b)).buffer
  return [...(await loader.parseAsync(b,'')).scene.children]
}
// Separa el color intercalado y anota tipo, evidencia y número de pieza por vértice.
export function anotar(mesh,mark){
  const g=mesh.geometry,p=g.attributes.position,c=g.attributes.color,n=p.count
  const pos=new Float32Array(n*3),col=new Uint8Array(n*4),k=mesh.scale.x
  const loose=c.isInterleavedBufferAttribute,stride=loose?c.data.stride:c.itemSize,off=loose?c.offset:0
  const src=c.array,k255=src instanceof Uint8Array?1:src instanceof Uint16Array?1/257:255
  for(let i=0;i<n;i++){
    pos[i*3]=p.getX(i)*k;pos[i*3+1]=p.getY(i)*k;pos[i*3+2]=p.getZ(i)*k
    const s=stride*i+off
    for(let j=0;j<3;j++)col[i*4+j]=Math.round(src[s+j]*k255)
  }
  mark(col,pos)
  return {pos,col}
}
// Una única geometría instanciada. El envés y el centro de las ramas reciben menos luz.
function copa(){
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
  const colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const ramo=Math.sin(x*6.4+y*4.7)*Math.sin(z*5.3-y*2.9)
    const k=1+.17*ramo+.07*Math.sin(x*11+z*9)
    p.setXYZ(i,x*k*(1-.13*y),y*k,z*k*(1-.13*y))
    const v=.75+.41*y+.21*ramo
    colors.push(v,v,v*.85+.14)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
function follaje(){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.otono=uniformes.otono
    s.vertexShader='varying vec3 rama;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      rama=(instanceMatrix*vec4(position,1.)).xyz;`)
    s.fragmentShader=`varying vec3 rama; uniform float otono;
      float hojas(vec3 p){
        vec3 a=fract(p*.1031);a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=rama+vec3(.31,.03,.18)*rama.y;
      float pix=length(fwidth(p));
      float grumo=hojas(floor(p*2.6))-.5;
      float hoja=hojas(floor(p*11.))-.5;
      float tinte=smoothstep(.14,.46,vColor.r)*otono;
      diffuseColor.rgb*=mix(vec3(.85,.96,.91),vec3(1.95,.68,.41),tinte);
      diffuseColor.rgb*=1.+grumo*.65*(1.-smoothstep(.13,.65,pix))+hoja*.81*(1.-smoothstep(.04,.18,pix));`)
  }
  return mat
}
export function arboles(rows,color=[0x8e9c54,0x5b774a,0xabb05c,0x68805c,0x4d693d]){
  // Cada fila: x, y, z, altura, radio, azar, 1 si es de porte columnar.
  const n=rows.length/7,o=new T.Object3D(),tint=new T.Color()
  const crown=new T.InstancedMesh(copa(),follaje(),n)
  const trunk=new T.InstancedMesh(new T.CylinderGeometry(.6,1,1,4,1,true),new T.MeshLambertMaterial({color:0x735637}),n)
  // El orden reparte cada tramo por toda la ciudad: así, de lejos, basta con dibujar los primeros.
  const orden=Array.from({length:n},(_,i)=>i).sort((a,b)=>a*.618034%1-b*.618034%1)
  for(let i=0;i<n;i++){
    const [x,y,z,h,r,a,slim]=rows.subarray(orden[i]*7,orden[i]*7+7)
    o.rotation.set(0,a*6.3,0)
    o.position.set(x,y+h*.24,z);o.scale.set(h*.022,h*.5,h*.022);o.updateMatrix();trunk.setMatrixAt(i,o.matrix)
    o.position.y=y+h*(slim?.55:.64);o.scale.set(r*1.12,h*(slim?.46:.37),r*1.12);o.updateMatrix();crown.setMatrixAt(i,o.matrix)
    crown.setColorAt(i,tint.set(color[Math.floor(a*997)%color.length]))
  }
  crown.castShadow=crown.receiveShadow=true
  const g=new T.Group();g.add(crown,trunk);g.userData.total=n
  return g
}
// `pixel`: metros por píxel. Los troncos se pierden enseguida y las copas, cuando no llegan a uno.
export function aclarar(g,pixel){
  const [copas,troncos]=g.children
  troncos.visible=pixel<1.3
  copas.count=Math.ceil(g.userData.total*Math.min(1,Math.max(movil?.25:.5,1.5-pixel/(movil?5:9))))
}
export function escenario(canvas,{fov=27,soles:count=1}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:!movil,alpha:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.setClearAlpha(0)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,1,1,30000)
  // Un sol por mitad de la comparación: cada época proyecta sus propias sombras.
  const sky=new T.HemisphereLight(),soles=Array.from({length:count},()=>{
    const sun=new T.DirectionalLight()
    sun.castShadow=true;sun.shadow.mapSize.setScalar(movil?1024:2048);sun.shadow.autoUpdate=false
    sun.shadow.bias=-.0002;sun.shadow.normalBias=.24
    scene.add(sun,sun.target);return sun
  })
  scene.add(sky);scene.fog=new T.Fog(0xece7d8,420,890)
  const direction=new T.Vector3(.5,.7,.5),cielo={alto:new T.Color(),bajo:new T.Color(),papel:new T.Color(),tinte:new T.Color(),dia:1}
  let phase
  function luz(date,minutes){
    phase=solar(date,minutes)
    const mes=Number(String(date).slice(5,7))
    uniformes.otono.value=mes===10||mes===11?1:mes===9?.22:mes===12||mes<3?.52:0
    const day=sat((phase.angle+6)/13),high=sat((phase.angle-2)/27),sunset=day*(1-high)
    direction.fromArray(phase.dir)
    for(const sun of soles){
      sun.color.copy(mix(0xff9549,0xffefd7,high))
      sun.intensity=phase.angle<=0?0:Math.min(3.1,phase.angle*.45)
    }
    renderer.shadowMap.enabled=phase.angle>0
    sky.color.copy(mix(0x91a6dc,0xd3e6ff,day)).lerp(new T.Color(0xffdbcc),sunset*.5)
    sky.groundColor.copy(mix(0x465482,0xc3ac98,day));sky.intensity=.62+day*.40+high*.22
    const top=mix(0x112341,0x9fc3d4,day).lerp(new T.Color(0xc3acbd),sunset)
    const horizon=mix(0x364467,0xe9e6d8,day).lerp(new T.Color(0xffc694),sunset)
    scene.fog.color.copy(horizon)
    cielo.alto.copy(mix(0x0b1836,0x3f82c4,day)).lerp(new T.Color(0x5f76a8),sunset*.6)
    cielo.papel.copy(horizon);cielo.bajo.copy(mix(0x2c3b60,0xc4d6e2,day)).lerp(new T.Color(0xf2bf98),sunset*.8)
    cielo.tinte.copy(mix(0xff8a3c,0xfff0d2,high));cielo.dia=day
    uniformes.lamparas.value=(1-day)*1.1+sunset*.12
    canvas.style.background='linear-gradient(#'+top.getHexString()+',#'+horizon.getHexString()+' 46%)'
    document.body.classList.toggle('oscuro',phase.angle<0)
    return phase
  }
  // La sombra cubre lo encuadrado; se recalcula solo si cambia el encuadre o la escena.
  const shades=[]
  function sombra(center,radius,{sol=0,forzar=false,margen=.06}={}){
    const r=Math.min(3000,Math.max(46,radius)),old=shades[sol],sun=soles[sol]
    soles.forEach((s,i)=>s.visible=i===sol)
    if(!forzar&&old&&old.c.distanceTo(center)<r*margen&&Math.abs(old.r-r)<r*margen*1.5&&old.d.equals(direction))return
    shades[sol]={c:center.clone(),r,d:direction.clone()}
    sun.target.position.copy(center);sun.position.copy(direction).multiplyScalar(3600).add(center)
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:300,far:7600})
    sun.shadow.normalBias=Math.min(2.6,r/900)
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true
  }
  return {renderer,scene,camera,luz,sombra,direction,cielo,get fase(){return phase}}
}
