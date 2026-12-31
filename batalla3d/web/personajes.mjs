// Los personajes con nombre: malla, rostro y ropa propios. Se cargan cuando el relato o la cámara se acercan y se sueltan después.
import * as T from 'three'
import {GLSL,foto,material} from './comun.mjs'
import {POSAR,TIPO,VESTIR,indiceTipo} from './figuras.mjs'
import {leer} from './terreno.mjs'
import {Ruta} from './tropas.mjs'
// Con quién van, a cuántos metros por delante y a la derecha, qué montan y qué hacen cuando están parados.
// «capa» elige el pelaje: castaño, oscuro, bayo, negro o tordo.
const BASE={
  wellington:{u:'wellington',ade:5.6,lat:0,monta:'mayorBrit',capa:.2,gesto:'catalejo',talla:.985},
  alava:{u:'wellington',ade:5.0,lat:2.5,monta:'mayorBrit',capa:.9,gesto:'mando',talla:.985},
  jose:{u:'jose',ade:5.6,lat:0,monta:'mayorFra',capa:.96,gesto:'mando',talla:.97},
  jourdan:{u:'jose',ade:5.0,lat:-2.5,monta:'mayorFra',capa:.5,gesto:'senala',talla:.985},
  picton:{u:'picton',ade:5.6,lat:0,monta:'mayorBrit',capa:.7,gesto:'senala',talla:1.03},
  morillo:{u:'morillo',b:0,ade:5,lat:1.5,gesto:'suelto',talla:.985},
  cadogan:{u:'cadogan',b:0,ade:5,lat:-1.5,gesto:'suelto',talla:1.01},
  zarate:{u:'zarate',gesto:'cuenta',talla:.96}
}
export const IDS=Object.keys(BASE)
const SABLE=['guia','arenga','cae','jinete','jinetePaso','jineteGalope'],ANTEOJO=['catalejo','senala'],MAXIMO=4,ALCANCE=260
const SITUA=`
uniform vec4 uSitio,uClip;uniform vec3 uDesde;uniform vec2 uRumbo;uniform float uCuadro;
// Q: lo mismo respecto a la cámara. A diez kilómetros del origen, un decimal menos ya cruza las capas de ropa.
void situar(out vec3 P,out vec3 Q,out mat3 G){
  vec3 p;mat3 g;doblar(uClip,uCuadro,p,g);vec3 zz=vec3(uRumbo.x,0.,uRumbo.y),xx=vec3(zz.z,0.,-zz.x);mat3 M=mat3(xx,vec3(0.,1.,0.),zz);G=M*g;p=M*p*uSitio.w;P=uSitio.xyz+p;Q=uDesde+p;
}`
// Cuatro huesos por punto, para que las capas de ropa no se crucen al moverse.
const POSAR4=`
in vec4 pos,nor,peso;in vec2 mapa;in uvec4 hueso;uniform highp sampler2D uHuesos;uniform highp int uLleva;
int marca(){return int(pos.w*32767.+.5);}int ranura(){return marca()&7;}
bool puesta(){int z=marca()>>3;return z<17||(uLleva&(1<<z))!=0;}
void doblar(vec4 clip,float cuadro,out vec3 p,out mat3 giro){
  float q=clip.w>.5?mod(cuadro,clip.y):clamp(cuadro,0.,clip.y-1.);float k0=floor(q),f=q-k0,k1=clip.w>.5?mod(k0+1.,clip.y):min(k0+1.,clip.y-1.);
  int a=int(clip.x+k0+.5),b=int(clip.x+k1+.5);vec4 r[3];r[0]=r[1]=r[2]=vec4(0.);
  for(int j=0;j<4;j++){float w=peso[j];if(w<=0.)continue;int h=int(hueso[j])*3;for(int i=0;i<3;i++)r[i]+=w*mix(texelFetch(uHuesos,ivec2(h+i,a),0),texelFetch(uHuesos,ivec2(h+i,b),0),f);}
  vec4 o=vec4(pos.xyz*3.2767,1.);p=vec3(dot(r[0],o),dot(r[1],o),dot(r[2],o));giro=transpose(mat3(r[0].xyz,r[1].xyz,r[2].xyz));
}`
const PUESTO=POSAR4+SITUA,PUESTOC=TIPO+POSAR+SITUA
// Una luz suave desde la cámara, como el reflector de un rodaje, para que se lean los rostros a contraluz.
const RELLENO=`uniform float uRelleno;vec3 rellena(vec3 c,vec3 n,vec3 v,float oc){return c*(uLuz*.75+uCielo*.5)*uRelleno*pow(max(dot(n,normalize(v+vec3(0.,.3,0.))),0.),1.4)*oc*(1.-.85*clamp(dot(n,uSol)*2.,0.,1.)*smoothstep(-.02,.05,uSol.y));}`
export function personajes(world,base,figuras){
  const {scene}=world,{tropas}=world,carpeta=base+'personajes/',todos={},proyecta=new T.Group(),caballos={}
  proyecta.matrixAutoUpdate=false
  let pelo,uso=0
  const vias={},relleno={value:.10}
  function atributos(buf,o,v){
    const g=new T.BufferGeometry(),h=new T.BufferAttribute(new Uint8Array(buf,o+v.h,v.n*4),4);h.gpuType=T.IntType
    g.setAttribute('pos',new T.BufferAttribute(new Int16Array(buf,o+v.p,v.n*4),4,true));g.setAttribute('nor',new T.BufferAttribute(new Int8Array(buf,o+v.q,v.n*4),4,true))
    g.setAttribute('mapa',new T.BufferAttribute(new Uint16Array(buf,o+v.u,v.n*2),2,true));g.setAttribute('hueso',h);g.setAttribute('peso',new T.BufferAttribute(new Uint8Array(buf,o+v.w,v.n*4),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(buf,o+v.i,v.t*3),1));return g
  }
  const malla=(g,m)=>{const q=new T.Mesh(g,m);q.frustumCulled=false;q.visible=false;return q}
  async function cargar(id){
    const e=todos[id]={id,uso:++uso,lista:false},x=n=>foto(carpeta+id+'-'+n+'.webp',{nitida:8})
    try{
      pelo??=Promise.all([foto(carpeta+'pelo.webp',{nitida:4}),foto(carpeta+'pelo-t.webp',{nitida:4})])
      const [raw,c,n,r,cara,caran,[pc,pt]]=await Promise.all([leer(carpeta+id+'.bin'),x('c'),x('n'),x('r'),x('cara'),x('caran'),pelo])
      const buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),L=new DataView(buf).getUint32(0,true),ind=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L)))
      const B=BASE[id],u=e.u={uSitio:{value:new T.Vector4()},uDesde:{value:new T.Vector3()},uRumbo:{value:new T.Vector2(0,1)},uClip:{value:new T.Vector4()},uCuadro:{value:0},uLleva:{value:0},uHuesos:{value:figuras.huesos.sol}}
      const m=material({side:T.DoubleSide,alphaToCoverage:!world.ligero,uniforms:{...u,uRelleno:relleno,uC:{value:c},uN:{value:n},uR:{value:r},uCara:{value:cara},uCaraN:{value:caran},uPeloC:{value:pc},uPeloT:{value:pt},uTinte:{value:new T.Vector3(...ind.pelo)}},
        vertex:PUESTO+`
out vec3 vP,vN;out mat3 vG;flat out int vM;out vec2 vU;out float vOc;out vec3 vQ;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);if(!puesta())return;vec3 Q;situar(vP,Q,vG);vN=vG*nor.xyz;vM=ranura();vU=mapa;vOc=nor.w;vQ=pos.xyz*3.2767;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*Q,1.);
}`,fragment:GLSL.luz+GLSL.azar+RELLENO+`
uniform sampler2D uC,uN,uR,uCara,uCaraN,uPeloC,uPeloT;uniform vec3 uTinte;
in vec3 vP,vN;in mat3 vG;flat in int vM;in vec2 vU;in float vOc;in vec3 vQ;
void main(){
  vec3 v=normalize(uCam-vP),n=normalize(vN),c;float br=.3,me=0.,piel=0.,a=1.,lana=0.;
  if(vM>=2&&vM<5){
    a=texture(uPeloT,vU,-.8).r;if(a<.18)discard;
    c=texture(uPeloC,vU).r*uTinte*(vM==2?2.4:vM==3?1.9:.8);br=vM==2?.42:.2;if(dot(n,v)<0.)n=-n;
    // El pelo refleja a lo largo de la mecha: normal inclinada hacia la luz del cielo.
    n=normalize(n+vec3(0.,.25,0.));
  }else if(vM==5){
    c=lineal(texture(uC,vU).rgb);vec3 r=texture(uR,vU).rgb;br=r.r;me=r.g;lana=r.b;
    vec3 q=vG*(texture(uN,vU).xyz*2.-1.);if(!gl_FrontFacing&&dot(vN,v)<0.)q=-q;n=normalize(q);
    float w=1.-smoothstep(.25,1.2,max(fwidth(vU.x),fwidth(vU.y))*3400.);
    if(w>0.)c*=1.+w*lana*((azar2(floor(vU*3400.))-.5)*.22+(ruido(vU*vec2(240.,1300.))-.5)*.12);
  }else{
    c=lineal(texture(uCara,vU).rgb);
    if(vM==0){n=normalize(vG*(texture(uCaraN,vU).xyz*2.-1.));piel=1.;br=.40;}
    else br=.97;
  }
  float nv=clamp(dot(n,v),0.,1.);
  vec3 o=figura(c,n,v,vP,vOc,br,me,piel)+rellena(c,n,v,vOc);
  if(vM==1)o+=uLuz*.35*pow(max(dot(reflect(-v,n),normalize(uSol*vec3(1.,.4,1.)+v*.9)),0.),60.);
  o+=c*lana*(uLuz*.35+uCielo)*.35*pow(1.-nv,2.5)*vOc;
  salida=vec4(revelar(aire(o,vP)),${world.ligero?'1.':'vM>=2&&vM<5?clamp((a-.18)*1.8,0.,1.):1.'});
}`})
      const o=4+L,niveles=ind.mallas.map(q=>atributos(buf,o,q));e.niveles=niveles
      e.texturas=[c,n,r,cara,caran];e.cuerpo=malla(niveles[0],m);e.sombra=malla(niveles[1],material({side:T.DoubleSide,uniforms:{...u},vertex:PUESTO+'void main(){gl_Position=vec4(2.,2.,2.,1.);int m=ranura();if(!puesta()||m>2)return;vec3 P,Q;mat3 G;situar(P,Q,G);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragment:'void main(){salida=vec4(1.);}'}));e.sombra.material.colorWrite=false
      scene.add(e.cuerpo);proyecta.add(e.sombra)
      if(B.monta){
        const uc=e.uc={...u,uClip:{value:new T.Vector4()},uCuadro:{value:0},uHuesos:{value:figuras.huesos.cab}},q=material({side:T.DoubleSide,uniforms:{...tropas.comunes,...figuras.uniforms,...uc,uRelleno:relleno,uCapa:{value:new T.Vector4(B.capa,.55,.4,.35)}},
          vertex:PUESTOC+`uniform vec4 uCapa;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;out vec3 vP,vN;
void main(){mat3 G;vec3 Q;situar(vP,Q,G);vN=G*nor.xyz;vQue=ivec2(${indiceTipo(B.monta)},ranura());vAzar=uCapa;vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*Q,1.);}`,
          fragment:VESTIR+GLSL.luz+RELLENO+`in vec3 vP,vN;void main(){vec3 c;float br,me;vestir(c,br,me);vec3 v=normalize(uCam-vP),n=normalize(vN);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;salida=vec4(revelar(aire(figura(c,n,v,vP,vCuerpo.w,br,me,0.)+rellena(c,n,v,vCuerpo.w)*.6,vP)),1.);}`})
        caballos.g??=figuras.mallas[world.ligero?'cab1':'cab0']();caballos.g.instanceCount=1
        e.caballo=malla(caballos.g,q);e.sombraC=malla(caballos.g,material({side:T.DoubleSide,uniforms:{...tropas.comunes,...uc},vertex:PUESTOC+'void main(){vec3 P,Q;mat3 G;situar(P,Q,G);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragment:'void main(){salida=vec4(1.);}'}));e.sombraC.material.colorWrite=false
        scene.add(e.caballo);proyecta.add(e.sombraC)
      }
      if(e.fuera)return soltar(e)
      e.lista=true;world.pedir?.()
    }catch(error){console.warn('Personaje',id,error);e.error=true}
  }
  function soltar(e){
    e.fuera=true;if(!e.cuerpo)return
    scene.remove(e.cuerpo);proyecta.remove(e.sombra);if(e.caballo){scene.remove(e.caballo);proyecta.remove(e.sombraC)}
    for(const m of [e.cuerpo,e.sombra,e.caballo,e.sombraC])m?.material.dispose();for(const g of e.niveles)g.dispose();for(const t of e.texturas)t.dispose()
    if(todos[e.id]===e)delete todos[e.id]
  }
  const pedir=id=>{const e=todos[id];if(e)e.uso=++uso;else cargar(id)}
  // Dónde está y hacia dónde mira a una hora dada. Con «via» va por un camino; con «x», en un sitio fijo.
  function donde(id,h,o=world.reparto?.[id],calcula=true){
    const d={...BASE[id],...o};let x,z,D,e={modo:0,visible:true}
    if(d.via){const q=(vias[d.via]??=new Ruta(world.mapa.caminos[d.via])).en(d.s+(d.paso??0)*(world.segundo??0));x=q[0];z=q[1];D=d.vuelta?[-q[2],-q[3]]:[q[2],q[3]];if(d.paso)e={modo:d.paso>4?3:1,visible:true}}
    else if(d.x!==undefined){x=d.x;z=d.z;const m=[d.mira[0]-x,d.mira[1]-z],l=Math.hypot(...m)||1;D=[m[0]/l,m[1]/l]}
    else{
      if(calcula)tropas.calcular(h);const u=tropas.porId[d.u];e=u.e;D=[...u.d]
      // En marcha, el rumbo se toma sobre unos metros de camino para que no dé tirones en cada quiebro.
      if(e.mueve&&!e.mira){const a=u.ruta.en(Math.max(0,e.s-4)),b=u.ruta.en(e.s+4),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>1)D=[(b[0]-a[0])/l,(b[1]-a[1])/l]}
      if(d.u==='zarate'){const q=tropas.enSitio(u.bns[0],0);x=q[0];z=q[1];D=[q[2],q[3]]}
      else if(d.b===undefined){x=u.x;z=u.z}else{const b=tropas.bns[u.bns[d.b]];x=b.fx;z=b.fz}
    }
    const a=d.ade??0,l=d.lat??0;x+=D[0]*a-D[1]*l;z+=D[1]*a+D[0]*l
    if(d.giro){const g=d.giro*Math.PI/180,c=Math.cos(g),s=Math.sin(g);D=[D[0]*c-D[1]*s,D[0]*s+D[1]*c]}
    return {x,z,y:tropas.piso(x,z),d:D,e,def:d}
  }
  const L=figuras.clips
  function mueve(e,hora,reloj){
    const q=donde(e.id,hora,undefined,false),{def,e:E}=q,cam=world.camera.position,D=Math.hypot(q.x-cam.x,q.y+1.6-cam.y,q.z-cam.z)
    e.ver=E.visible&&!def.fuera&&D<900;const u=e.u
    if(e.ver){
      const m=E.modo;let g=def.fijo??(def.monta?(m===1?'mandoPaso':m===3||m===4?def.alza?'jineteGalope':'mandoGalope':def.gesto):m===1||m===3?def.andar??(e.id==='zarate'?'anda':'guia'):m===2?def.gesto==='suelto'?'arenga':def.gesto:def.gesto)
      let c,k
      if(def.cae!==undefined&&(world.enToma??0)>=def.cae){g='cae';c=L.sol.cae;k=((world.enToma??0)-def.cae)*c[2]}
      else{c=L.sol[g];const pa=/Paso$/.test(g),ga=/Galope$/.test(g);k=pa?reloj*.93*c[1]:ga?reloj*1.55*c[1]:g==='guia'||g==='anda'?reloj*.95*c[1]:reloj*c[2]+(def.fase??0)}
      e.gesto=g;u.uClip.value.set(...c);u.uCuadro.value=k;u.uSitio.value.set(q.x,q.y,q.z,def.talla);u.uDesde.value.set(q.x-cam.x,q.y-cam.y,q.z-cam.z);u.uRumbo.value.set(...q.d)
      u.uLleva.value=(SABLE.includes(g)?1<<17:1<<18)|(ANTEOJO.includes(g)?1<<19:0)
      if(e.caballo){const a=L.cab[/Paso$/.test(g)?'paso':/Galope$/.test(g)?'galope':'quieto'];e.uc.uClip.value.set(...a);e.uc.uCuadro.value=k}
      e.cuerpo.geometry=e.niveles[D>(world.ligero?7:15)?1:0]
    }
    e.cuerpo.visible=e.ver;if(e.caballo)e.caballo.visible=e.ver;e.sombra.visible=e.ver&&D<45;if(e.sombraC)e.sombraC.visible=e.sombra.visible
    e.D=e.ver?D:1e9;return e.sombra.visible
  }
  world.cadaCuadro.push((hora,reloj)=>{
    const cam=world.camera.position;let cerca=0
    // Sin guion que mande, se cargan los que estén junto a la cámara.
    if(!world.reparto)for(const id of IDS){const q=donde(id,hora,undefined,false);if(q.e.visible&&Math.hypot(q.x-cam.x,q.z-cam.z)<ALCANCE&&(world.alturaCam??0)<200)pedir(id)}
    for(const e of Object.values(todos)){if(e.lista)cerca+=mueve(e,hora,reloj)}
    world.personajesCerca=cerca
    tropas.porId.zarate.heroe=!!todos.zarate?.lista
    const sobra=Object.values(todos).filter(e=>e.lista).sort((a,b)=>b.uso-a.uso).slice(world.ligero?2:MAXIMO+1);for(const e of sobra)if(!world.reparto?.[e.id])soltar(e)
  })
  return {donde,proyecta,relleno,todos,preparar:ids=>ids.forEach(pedir),listos:ids=>ids.every(id=>todos[id]?.lista||todos[id]?.error),pendientes:()=>Object.values(todos).some(e=>!e.lista&&!e.error)}
}
