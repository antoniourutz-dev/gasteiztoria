// Los ejércitos. Cada batallón tiene una ruta y una formación; cada soldado calcula su sitio en la tarjeta gráfica.
import * as T from 'three'
import {GLSL,material,mix,sat,suave,uniforms} from './comun.mjs'
import {CLIP,GIROS,PITCH,POSAR,TIPO,VESTIR,esJinete,estampas,indiceTipo,listaClips,mascaras,paleta} from './figuras.mjs'
import {altura} from './terreno.mjs'

const COLS=8,MUESTRAS=2048
// Medidas de las formaciones, en metros: hombres por fila, separación lateral, entre filas y desorden.
const FORMAS={
  C:n=>({f:5,fs:.8,rs:1.25,sc:.35,sigue:1}),                         // columna de camino
  M:n=>({f:Math.max(24,Math.round(Math.sqrt(n)*1.9)),fs:.62,rs:1.5,sc:.12}), // masa o columna de ataque
  L:n=>({f:Math.ceil(n/2),fs:.58,rs:1.3,sc:.10}),                    // línea de dos filas
  F:n=>({f:Math.ceil(n/3),fs:.60,rs:1.3,sc:.10}),                    // línea francesa de tres
  T:n=>({f:Math.ceil(n/3.2),fs:2.6,rs:11,sc:5}),                     // guerrillas y tiradores
  R:n=>({f:24,fs:2.2,rs:3.4,sc:9,sigue:.999}),                       // huida
  J:n=>({f:Math.max(10,Math.ceil(n/3)),fs:1.15,rs:3.4,sc:.3}),       // caballería en línea
  K:n=>({f:4,fs:1.4,rs:3.6,sc:.5,sigue:1}),                          // caballería en columna
  B:n=>({f:n,fs:15,rs:15,sc:1}),                                     // batería desplegada
  E:n=>({f:1,fs:3,rs:17,sc:.6,sigue:1}),                             // artillería enganchada
  P:n=>({f:6,fs:.62,rs:1.15,sc:.14}),                                // apretados sobre un puente
  S:n=>({f:Math.ceil(Math.sqrt(n)),fs:3.2,rs:4,sc:2.2})              // estado mayor
}
export const TRAMO=`
uniform highp sampler2D uEst,uRutas;
vec4 est(int b,int c){return texelFetch(uEst,ivec2(c,b),0);}
vec2 ruta(int r,float u){u=clamp(u,0.,${MUESTRAS-1}.);float i=min(floor(u),${MUESTRAS-2}.);return mix(texelFetch(uRutas,ivec2(int(i),r),0).xy,texelFetch(uRutas,ivec2(int(i)+1,r),0).xy,u-i);}
float hz(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
// Turno de cada sección y de cada pieza: sale igual aquí y en la tarjeta gráfica, para que el sonido coincida con el fogonazo.
float fase(float a,float b){return fract(a*.618034+b*.754878+.37);}
uniform vec4 uTableros[39];
struct Sitio{vec2 p;vec2 d;float ver;float fila;};
// fr: (hombres por fila, separación, entre filas, desorden); pos: (lateral, fondo, sigue la ruta, —)
void puesto(int r,float s,float m,vec4 fr,vec4 pos,vec3 mira,float idx,out vec2 p,out vec2 d){
  float f=mod(idx,fr.x),q=floor(idx/fr.x);
  float lat=pos.x+(f-(fr.x-1.)*.5)*fr.y+(hz(idx*1.7)-.5)*fr.w,fon=pos.y-q*fr.z+(hz(idx*2.3+9.)-.5)*fr.w;
  // Sirvientes: a los dos lados de su pieza y, el del medio, detrás de la cureña.
  if(pos.w>.5){float m=mod(f,3.)-1.;lat=pos.x+(floor(f/3.)-(fr.x/3.-1.)*.5)*15.+m*(1.45+.35*hz(idx*1.7));if(m==0.)fon-=3.3;}
  float t=pos.z>.5?s+fon:s;
  vec2 a=ruta(r,t/m-.35),b=ruta(r,t/m+.35),c=ruta(r,t/m);d=b-a;d=length(d)>1e-3?normalize(d):vec2(0.,1.);
  if(t<0.)c+=d*t;
  if(pos.z<.5){if(mira.z>0.){vec2 e=mix(d,mira.xy,mira.z);d=length(e)>.05?normalize(e):mira.xy;}p=c+d*fon+vec2(-d.y,d.x)*lat;}
  else {
    // Una columna se ciñe al eje del tablero, incluso en los codos del acceso.
    for(int j=0;j<13;j++){
      vec4 puente=uTableros[j*3];vec2 rel=c-puente.xy;
      if(dot(rel,rel)>5000.)continue;
      vec2 tab=uTableros[j*3+1].xy;
      float u=dot(rel,puente.zw)-tab.x;
      float v=dot(rel,vec2(-puente.w,puente.z));
      if(abs(v)>9.||u< -5.||u>tab.y+5.)continue;
      float k=smoothstep(-5.,0.,min(u,tab.y-u));
      vec2 eje=puente.zw*(dot(d,puente.zw)<0.?-1.:1.);
      c-=vec2(-puente.w,puente.z)*v*k;
      d=normalize(mix(d,eje,k));lat=mix(lat,clamp(lat,-1.85,1.85),k);
      break;
    }
    p=c+vec2(-d.y,d.x)*lat;
  }
}
Sitio sitio(int b,float idx){
  vec4 e0=est(b,0),e5=est(b,5),e7=est(b,7);Sitio o;vec2 p,d,p2,d2;
  float k=e0.z;k=smoothstep(0.,1.,clamp(k*1.6-hz(idx*.77)*.6,0.,1.));
  puesto(int(e0.x),e0.y,e7.x,est(b,1),est(b,2),e5.xyz,idx,p,d);
  if(k>0.){puesto(int(e0.x),e0.y,e7.x,est(b,3),est(b,4),e5.xyz,idx,p2,d2);p=mix(p,p2,k);d=normalize(mix(d,d2,k)+1e-4);}
  o.p=p;o.d=d;o.ver=idx<e5.w?1.:0.;o.fila=floor(idx/max(1.,est(b,1).x));return o;
}
// Cota que se pisa: el terreno o, encima del río, el tablero del puente.
float piso(vec2 p){
  float y=alt(p);
  for(int i=0;i<13;i++){vec4 a=uTableros[i*3];vec2 q=p-a.xy;if(dot(q,q)>4900.)continue;
    vec4 b=uTableros[i*3+1];float t=(dot(q,a.zw)-b.x)/b.y,v=abs(q.y*a.z-q.x*a.w);if(v>2.5||t<0.||t>1.)continue;
    float r=mix(b.z,b.w,t);y=max(y,r+max(0.,uTableros[i*3+2].x-r)*pow(max(sin(3.14159*t),0.),.7));}
  return y;
}
`
// Las descargas: cada sección de veinte hileras repite su ciclo de 16 segundos, encara, dispara y vuelve a cargar.
export const DESCARGA=`
float ciclo(int b,float idx,float reloj){float f=mod(idx,max(1.,est(b,3).x));return fract(reloj/16.+fase(floor(f/20.),float(b))+hz(idx*3.1)*.022);}`
// Qué movimiento hace cada uno, en qué fotograma y qué estampa le toca de lejos.
export const GESTO=DESCARGA+`
uniform vec4 uClips[16],uAires[3];
void gesto(int b,float idx,float reloj,out int clip,out float cuadro,out int post){
  int a=int(est(b,0).w+.5),tipo=int(est(b,6).x);float h=hz(idx*3.1),v=est(b,6).w,fu=est(b,7).z,f=0.;
  bool monta=es(tipo,MONTA),sin=es(tipo,DESARMADO);vec4 fr=est(b,3);
  post=0;
  if(monta){
    clip=${CLIP.jinete};f=h+reloj*.28;
    if(a==1){clip=${CLIP.jinetePaso};f=reloj*v*.93+h;post=fract(f)<.5?1:2;}
    else if(a>=3){clip=${CLIP.jineteGalope};f=reloj*1.55+h;post=3+int(fract(f)*3.);}
  }else if(a==4){clip=sin||h<.45?${CLIP.huida}:${CLIP.marcha2};f=reloj*(clip==${CLIP.huida}?1.35:1.25)+h;post=fract(f)<.5?1:2;}
  else if(a==3&&!sin){clip=${CLIP.carga};f=reloj*1.2+h*.4;post=4;}
  else if(a==1||a==3){
    bool libre=fr.x<=6.;float compas=reloj*v+hz(float(b)*3.7);
    clip=sin?${CLIP.anda}:libre?(h<.5?${CLIP.marcha2}:${CLIP.marcha}):fu>.05||a==3?${CLIP.avance}:${CLIP.marcha};
    f=compas+(libre||sin?h*7.:h*.05);post=clip==${CLIP.avance}?4:fract(f)<.5?1:2;
  }else if(a==2&&sin){clip=${CLIP.ataca};f=reloj*.35+h;post=3+int(fract(f)*3.);}
  else if(a==2&&fract(floor(mod(idx,fr.x)/20.)*.3819+float(b)*.5698+.11)<fu+.35){
    float c=ciclo(b,idx,reloj);c+=(h-.5)*.17*smoothstep(.12,.45,c)*smoothstep(.97,.72,c);clip=(fr.x>20.&&idx<fr.x&&hz(float(b)*1.9)<.45||fr.y>2.&&h<.45)?${CLIP.rodilla}:${CLIP.fuego};f=c;post=c<.14||c>.93?3:5;
  }else{clip=sin?${CLIP.suelto}:hz(float(b)*5.3)<.5&&a!=2?${CLIP.descanso}:${CLIP.hombro};f=reloj*.4+h*9.;}
  cuadro=fract(f)*uClips[clip].y;
}`

export const fase=(a,b)=>{const v=a*.618034+b*.754878+.37;return v-Math.floor(v)}
export class Ruta{
  constructor(p){
    this.p=p;this.s=[0];for(let i=1;i<p.length;i++)this.s.push(this.s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));this.largo=Math.max(1,this.s.at(-1))
  }
  en(s){
    const S=this.s,p=this.p;if(p.length<2)return [...p[0],0,1]
    let i=1;while(i<S.length-1&&S[i]<s)i++
    const L=S[i]-S[i-1]||1,t=(s-S[i-1])/L,a=p[i-1],b=p[i],u=sat(t),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L
    return [mix(a[0],b[0],u),mix(a[1],b[1],u),dx||0,dz||(dx?0:1)]
  }
}
// Une los puntos de una brigada; «por» toma el camino real entre dos puntos en lugar de la recta.
function trazar(claves,caminos,tableros){
  const p=[],marcas=[]
  const mete=(q,cruza)=>{
    // Un puente se cruza de punta a punta, no solo por su centro.
    if(cruza)for(let i=0;i<tableros.length;i+=12){
      const [x,z,c,s,ini,L]=tableros.slice(i,i+6),u=p.at(-1);if(!u||Math.hypot(q[0]-x,q[1]-z)>12)continue
      const a=ini-4,b=ini+L+4,va=(u[0]-x)*c+(u[1]-z)*s<0;p.push(...(va?[a,b]:[b,a]).map(t=>[x+c*t,z+s*t]));return
    }
    const u=p.at(-1);if(!u||Math.hypot(u[0]-q[0],u[1]-q[1])>.5)p.push([q[0],q[1]])}
  claves.forEach((k,i)=>{
    if(i&&k.por){
      const c=caminos[k.por];if(!c)throw Error('Camino '+k.por)
      const cerca=q=>{let m=1e18,j=0;c.forEach((v,n)=>{const d=(v[0]-q[0])**2+(v[1]-q[1])**2;if(d<m){m=d;j=n}});return j}
      const a=cerca(claves[i-1].p),b=cerca(k.p),d=a<b?1:-1
      if(a!==b)for(let j=a+d;j!==b;j+=d)mete(c[j])
    }
    for(const v of k.via??[])mete(v,true)
    mete(k.p);marcas.push(p.length-1)
  })
  if(p.length<2)p.push([p[0][0]+.01,p[0][1]+1])
  const r=new Ruta(p);claves.forEach((k,i)=>k.s=r.s[marcas[i]]);return r
}
const COLOR={aliados:[.62,.13,.10],franceses:[.12,.22,.52]}
export function tropas(world,ordenes,figuras){
  const {scene,renderer}=world,caminos=world.mapa.caminos,pal=paleta()
  const at=estampas(renderer,figuras,pal,world.ligero?40:64)
  // ---- Reparto en batallones ----
  const unidades=[],bns=[]
  for(const o of ordenes){
    const claves=o.k.map(k=>({t:k[0],p:[k[1],k[2]],f:k[3],...(k[4]??{})}))
    const u={...o,claves,ruta:trazar(claves,caminos,world.tableros),bns:[],i:unidades.length};unidades.push(u)
    const monta=o.tipo&&esJinete(o.tipo),tam=o.pieza?6:monta?420:o.bat??620,n=Math.max(1,Math.round(o.n/tam)),fondo=o.fondo??(n>4?2:1)
    for(let i=0;i<n;i++){
      const hombres=Math.round(o.n/n),tipo=Array.isArray(o.mezcla)?o.mezcla[i%o.mezcla.length]:o.tipo
      u.bns.push(bns.length);bns.push({u,i,n,hombres,tipo,fondo,cañon:!!o.pieza})
      if(o.pieza)bns.push({u,i,n,hombres:hombres*9,tipo:o.tipo,fondo,sirve:hombres}),u.bns.push(bns.length-1)
    }
  }
  const N=bns.length
  const estado=new Float32Array(N*COLS*4),tE=new T.DataTexture(estado,COLS,N,T.RGBAFormat,T.FloatType);tE.minFilter=tE.magFilter=T.NearestFilter
  const rutas=new Float32Array(unidades.length*MUESTRAS*2)
  for(const u of unidades)for(let i=0;i<MUESTRAS;i++){const q=u.ruta.en(i/(MUESTRAS-1)*u.ruta.largo);rutas.set([q[0],q[1]],(u.i*MUESTRAS+i)*2)}
  const tR=new T.DataTexture(rutas,MUESTRAS,unidades.length,T.RGFormat,T.FloatType);tR.minFilter=tR.magFilter=T.NearestFilter;tR.needsUpdate=true
  const comunes={uEst:{value:tE},uRutas:{value:tR},uPaleta:{value:pal},uCerca:{value:60},uAlto:{value:1},uMapaV:{value:0},uTableros:{value:world.tableros},uMasc:{value:mascaras},uSinSombra:{value:0},uYo:{value:new T.Vector2(-1,-1)},...listaClips(figuras)}
  // ---- Colocación de los batallones dentro de su brigada ----
  const lugar=(b,forma)=>{
    const m=b.cañon?b.hombres:b.sirve?b.sirve:b.hombres,F=FORMAS[forma](m),col=Math.ceil(b.n/b.fondo),ancho=F.f*F.fs,filas=Math.ceil(m/F.f)
    if(F.sigue){const largo=filas*F.rs+(b.cañon||b.sirve?10:26);return {F,u:0,v:-b.i*largo,filas}}
    const c=b.i%col,r=Math.floor(b.i/col),hueco=forma==='T'?0:forma==='J'?16:forma==='B'?26:forma==='M'?34:14
    const enFila=Math.min(col,b.n-r*col)
    return {F,u:(c-(enFila-1)/2)*(ancho+hueco),v:-r*(forma==='M'?90:forma==='T'?60:130),filas}
  }
  for(const b of bns)b.sitios={}
  const sitioDe=(b,f)=>b.sitios[f]??=(()=>{
    const s=lugar(b,f)
    if(!b.sirve)return s
    // Los sirvientes se reparten detrás y a los lados de cada pieza.
    const x=FORMAS[f](b.sirve),k=f==='E'
    return k?{...s,F:{f:3,fs:1.1,rs:17/3,sc:1.6,sigue:1},v:s.v-4}:{...s,F:{f:b.sirve*3,fs:5,rs:1.7,sc:.7,pieza:1},v:s.v+1.1}
  })()
  const DT=.075
  function evaluar(u,t){
    const c=u.claves;let i=0;while(i<c.length-1&&c[i+1].t<=t)i++
    const a=c[i],b=c[i+1]??a,D=b.t-a.t||1,q=sat((t-a.t)/D),s=b===a?a.s:mix(a.s,b.s,q)
    const mueve=b!==a&&Math.abs(b.s-a.s)>4&&t>=a.t
    // Cambio de formación al llegar a cada clave
    const previa=c[Math.max(0,i-1)],entra=sat((t-a.t)/Math.min(DT,D*.6))
    const fa=i&&entra<1?previa.f:a.f
    const vivos=mix(a.v??1,b.v??a.v??1,q)
    let mira=null,w=0;const ang=k=>k.mira&&[k.mira[0]-k.p[0],k.mira[1]-k.p[1]]
    const A=ang(a),B=ang(b);if(A&&(B||!mueve)){const m=B?[mix(A[0],B[0],q),mix(A[1],B[1],q)]:A,l=Math.hypot(...m)||1;mira=[m[0]/l,m[1]/l];w=1}
    else if(A){const l=Math.hypot(...A)||1;mira=[A[0]/l,A[1]/l];w=1-sat((t-a.t)/.08)}
    else if(B){const l=Math.hypot(...B)||1;mira=[B[0]/l,B[1]/l];w=sat((t-b.t)/.08+1)}
    const fuego=a.fuego??0,lento=mueve&&fuego>0&&!a.carga&&Math.abs(b.s-a.s)<D*3600*.75,modo=a.f==='R'?4:mueve&&!lento?(a.carga?3:1):fuego?2:0
    return {s,fa,fb:a.f,k:entra,vivos,mira,w,modo,fuego,mueve,visible:t>=(u.desde??-1)&&t<=(u.hasta??99)}
  }
  function calcular(t){
    for(const u of unidades){
      const e=u.e=evaluar(u,t),q=u.ruta.en(e.s),d=e.mira&&e.w>.5?e.mira:[q[2],q[3]];u.x=q[0];u.z=q[1];u.d=d
      for(const j of u.bns){
        const b=bns[j],A=sitioDe(b,e.fa),B=sitioDe(b,e.fb),o=j*COLS*4
        estado[o]=u.i;estado[o+1]=e.s;estado[o+2]=e.k;estado[o+3]=b.sirve&&e.modo===2?0:e.modo
        estado.set([A.F.f,A.F.fs,A.F.rs,A.F.sc,A.u,A.v,A.F.sigue??0,A.F.pieza??0,B.F.f,B.F.fs,B.F.rs,B.F.sc,B.u,B.v,B.F.sigue??0,B.F.pieza??0],o+4)
        estado[o+20]=e.mira?e.mira[0]:0;estado[o+21]=e.mira?e.mira[1]:1;estado[o+22]=e.w;estado[o+23]=e.visible?b.cañon?b.hombres:Math.round(b.hombres*e.vivos):0
        estado[o+24]=b.tipoI;estado[o+25]=b.hombres;estado[o+26]=e.fb==='E'?1:0;estado[o+27]=esJinete(b.tipo)?1.0:.95
        estado[o+28]=u.ruta.largo/(MUESTRAS-1);estado[o+30]=e.fuego
        // Centro y tamaño, para etiquetas, humo y recorte
        const n=[-d[1],d[0]],prof=B.filas*B.F.rs
        if(B.F.sigue){const m=u.ruta.en(e.s+B.v-prof/2);b.x=m[0];b.z=m[1]}else{b.x=q[0]+n[0]*B.u+d[0]*(B.v-prof/2);b.z=q[1]+n[1]*B.u+d[1]*(B.v-prof/2)}
        // Centro de la primera fila
        if(B.F.sigue){const m=u.ruta.en(e.s+B.v);b.fx=m[0];b.fz=m[1]}else{b.fx=q[0]+n[0]*B.u+d[0]*B.v;b.fz=q[1]+n[1]*B.u+d[1]*B.v}
        b.radio=Math.hypot(B.F.f*B.F.fs,prof)/2+B.F.sc;b.frente=B.F.f*B.F.fs;b.d=d
      }
    }
    tE.needsUpdate=true
  }
  for(const b of bns)b.tipoI=indiceTipo(b.tipo)
  // ---- Estampas: un cuadro por soldado ----
  const parte=world.ligero?3:1 // en el móvil, un soldado de cada tres
  const inst=[],total={hombres:0}
  bns.forEach((b,j)=>{b.ini=inst.length/2;if(b.cañon)return;total.hombres+=b.hombres;for(let i=0;i<b.hombres;i+=parte)inst.push(j,i);b.num=inst.length/2-b.ini})
  const datos=Uint16Array.from(inst),nInst=inst.length/2
  const cuadro=new T.InstancedBufferGeometry();cuadro.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));cuadro.setIndex([0,1,2,0,2,3])
  const orden=new T.InstancedBufferAttribute(new Uint16Array(datos.length),2);orden.gpuType=T.IntType;orden.setUsage(T.DynamicDrawUsage);cuadro.setAttribute('quien',orden)
  const atlas={uAtlas:{value:at.color},uAtlasN:{value:at.normal}}
  const VISTA=`
const float COLSA=${at.cols}.,FILASA=${at.filas}.;
uniform float uCerca,uAlto,uSinSombra;uniform vec3 uCam;in uvec2 quien;
vec2 celda(int tipo,int post,int v,int g,vec2 q){int k=post*${PITCH.length*GIROS}+v*${GIROS}+g;
  vec2 c=vec2(float(k%${at.cols}),float(tipo*2+k/${at.cols}));return (c+q*vec2(.96)+.02)/vec2(COLSA,FILASA);}`
  const mEst=sombra=>material({uniforms:{...comunes,...atlas},side:T.DoubleSide,transparent:sombra,depthWrite:!sombra,alphaToCoverage:!sombra&&!world.ligero,
    vertex:GLSL.alt+TRAMO+TIPO+GESTO+VISTA+`
uniform vec3 uSol;uniform float uReloj;
out vec2 vU;out vec3 vP;flat out mat3 vB;flat out vec2 vT;
void main(){
  int b=int(quien.x);float idx=float(quien.y);Sitio s=sitio(b,idx);
  float y=piso(s.p);vec3 pie=vec3(s.p.x,y,s.p.y),v=uCam-pie;float d=length(v);
  gl_Position=vec4(2.,2.,2.,1.);
  if(s.ver<.5||d<${sombra?'uSinSombra':'uCerca'})return;
  ${sombra?'if(d>900.)return;':''}
  int tipo=int(est(b,6).x),clip,post;float cuadro;gesto(b,idx,uReloj,clip,cuadro,post);bool monta=es(tipo,MONTA);
  float R=monta?1.62:1.28,cy=monta?1.36:1.16;
  vec3 w=${sombra?'uSol':'v/d'};float az=atan(w.x,w.z)-atan(s.d.x,s.d.y);int g=int(floor(az/6.2831853*${GIROS}.+.5))&${GIROS-1};
  float el=asin(clamp(w.y,-1.,1.));int vi=el>.48?1:0;
  vU=celda(tipo,post,vi,g,vec2(position.x*.5+.5,position.y));
  vec3 der=normalize(vec3(w.z,0.,-w.x)+1e-5);
  ${sombra?`
  // La silueta vista desde el sol, tendida en el suelo.
  float t=min(length(uSol.xz)/max(uSol.y,.05),9.);vec2 h=-normalize(uSol.xz+1e-5);
  float alza=position.y*2.*R-(R-cy);vec2 q=s.p+der.xz*position.x*R+h*alza*t*(vi==1?.72:1.);
  // En el borde de un puente, una sombra nunca debe colgar hasta el cauce.
  float pisoSombra=piso(q);
  if(abs(pisoSombra-y)>.6)pisoSombra=y;
  vP=vec3(q.x,pisoSombra+.046+d*.0009,q.y);vT=vec2(1.-smoothstep(500.,900.,d));`:`
  float px=d*uAlto;                         // metros por píxel a esa distancia
  float gr=max(1.,px*4.2/(2.*R));           // nunca menos de unos píxeles de alto
  vec3 arr=normalize(cross(w,der));if(vi==0)arr=normalize(mix(arr,vec3(0.,1.,0.),.8));
  vP=pie+vec3(0.,cy*gr+d*.0011,0.)+der*position.x*R*gr+arr*(position.y*2.-1.)*R*gr;
  vP+=normalize(uCam-vP)*min(d*.004,6.);
  float ga=float(g)/${GIROS}.*6.2831853;vec3 zz=normalize(vec3(s.d.x,0.,s.d.y)),xx=normalize(cross(vec3(0.,1.,0.),zz));
  vB=mat3(xx,vec3(0.,1.,0.),zz);vT=vec2(.88+.24*hz(idx*5.3+float(b)),smoothstep(.10,.5,px));`}
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,
    fragment:GLSL.luz+`
uniform sampler2D uAtlas,uAtlasN;in vec2 vU;in vec3 vP;flat in mat3 vB;flat in vec2 vT;
void main(){
  ${sombra?`float a=texture(uAtlas,vU).a;a*=vT.x*.55*sombraTerreno(vP.xz)*smoothstep(.0,.12,uSol.y);if(a<.02)discard;salida=vec4(0.02,.02,.03,a);`:`
  vec4 c=texture(uAtlas,vU,-.6);if(c.a<mix(.34,.12,vT.y))discard;
  vec3 n=normalize(vB*(texture(uAtlasN,vU,-.6).xyz/c.a*2.-1.));
  vec3 k=c.rgb/c.a;k*=k*vT.x*(1.12+.7*vT.y);k=max(mix(vec3(dot(k,vec3(.3,.5,.2))),k,1.+.55*vT.y),0.);
  k=iluminar(k,n,sombraTerreno(vP.xz));
  salida=vec4(revelar(aire(k,vP)),${world.ligero?'1.':'mix(clamp((c.a-.3)*2.4+.35,0.,1.),1.,vT.y)'});`}
}`})
  const masa=new T.Mesh(cuadro,mEst(false));masa.frustumCulled=false;masa.renderOrder=2;scene.add(masa)
  const sombras=new T.Mesh(cuadro,mEst(true));sombras.frustumCulled=false;sombras.renderOrder=1;sombras.material.polygonOffset=true;sombras.material.polygonOffsetFactor=-2;sombras.material.polygonOffsetUnits=-4;scene.add(sombras)
  // ---- Tropa cercana en 3D ----
  // Cuatro niveles de detalle; el primero, para quien está a unos pasos.
  const MAX=world.ligero?[1,22,90,160]:[60,260,620,1100]
  const COLOCA=GLSL.alt+TRAMO+TIPO+GESTO+POSAR+`
uniform float uReloj;uniform vec3 uCam;in uvec2 quien;
bool colocar(bool caballo,out vec3 P,out vec3 Q,out mat3 G,out int tipo,out float azar){
  int b=int(quien.x);float idx=float(quien.y);tipo=int(est(b,6).x);azar=hz(idx*7.7+float(b));
  if(!caballo&&!lleva(tipo,hz(idx*2.9+1.)))return false;
  Sitio s=sitio(b,idx);if(s.ver<.5)return false;
  float y=piso(s.p),cuadro;int clip,post;gesto(b,idx,uReloj,clip,cuadro,post);
  vec3 p;mat3 g;
  if(caballo){int a=clip-${CLIP.jinete};doblar(uAires[a],cuadro,p,g);}else doblar(uClips[clip],cuadro,p,g);
  p*=.95+.09*azar;
  float gi=(hz(idx*4.4)-.5)*(clip==${CLIP.hombro}||clip==${CLIP.descanso}?.30:.12),c=cos(gi),q=sin(gi);
  vec2 d=vec2(s.d.x*c-s.d.y*q,s.d.x*q+s.d.y*c);vec3 zz=vec3(d.x,0.,d.y),xx=vec3(zz.z,0.,-zz.x);mat3 M=mat3(xx,vec3(0.,1.,0.),zz);
  G=M*g;p=M*p;vec3 pie=vec3(s.p.x,y,s.p.y);P=pie+p;Q=(pie-uCam)+p;return true;
}`
  const quienDe=n=>{const a=new T.InstancedBufferAttribute(new Uint16Array(n*2),2);a.gpuType=T.IntType;a.setUsage(T.DynamicDrawUsage);return a}
  const cerca=(malla,nivel,n)=>{
    const caballo=malla==='cab',fino=nivel<2,g=figuras.mallas[malla+nivel]();g.setAttribute('quien',quienDe(n))
    const m=new T.Mesh(g,material({uniforms:{...comunes,...figuras.uniforms,uHuesos:{value:figuras.huesos[malla]}},side:T.DoubleSide,vertex:COLOCA+`
out vec3 vP;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;${fino?'out mat3 vG;':''}out vec3 vN;out float vYo;uniform vec2 uYo;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);mat3 G;vec3 Q;int tipo;float az;if(!colocar(${caballo},vP,Q,G,tipo,az))return;
  float i=float(quien.y),b=float(quien.x);vN=G*nor.xyz;${fino?'vG=G;':''}vQue=ivec2(tipo,ranura());vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);
  // De uno mismo se ve el cuerpo, no la cabeza ni el chacó.
  int pz=int(hueso.w);vYo=${caballo?'0.':'distance(uYo,vec2(quien))<.5&&(pz>=1&&pz<=7||pz==15||pz==18||pz!=14&&pz!=17&&vCuerpo.y>1.44)?1.:0.'};
  vAzar=vec4(hz(i*9.1+3.),hz(i*3.18+b),hz(i*5.7+b*1.3),hz(i*1.3+b*.7));
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*Q,1.);
}`,fragment:VESTIR+GLSL.luz+`in vec3 vP;in vec3 vN;in float vYo;${fino?'in mat3 vG;':''}
void main(){
  if(vYo>.02)discard;
  vec3 c;float br,me;vestir(c,br,me);
  ${fino&&!caballo?'vec3 n=vG*(texture(uFn,vMapa).xyz*2.-1.);n=normalize(mix(vN,n,.92));':'vec3 n=normalize(vN);'}
  vec3 v=normalize(uCam-vP);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;
  salida=vec4(revelar(aire(figura(c,n,v,vP,vCuerpo.w,br,me,vQue.y==0?1.:0.),vP)),1.);
}`}))
    m.frustumCulled=false;m.visible=false;scene.add(m);return m
  }
  const pies=MAX.map((n,i)=>cerca('sol',i,n)),cabs=MAX.map((n,i)=>cerca('cab',i,Math.ceil(n*.6)))
  // Las mismas figuras, simplificadas, para la sombra que proyectan junto a la cámara.
  const proyecta=['sol','cab'].map(malla=>{
    const g=figuras.mallas[malla+3]();g.setAttribute('quien',quienDe(malla==='sol'?1400:700))
    const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{...comunes,uHuesos:{value:figuras.huesos[malla]}},vertex:COLOCA+`void main(){gl_Position=vec4(2.,2.,2.,1.);vec3 P,Q;mat3 G;int t;float a;if(!colocar(${malla==='cab'},P,Q,G,t,a))return;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragment:'void main(){salida=vec4(1.);}'}))
    m.frustumCulled=false;m.material.colorWrite=false;return m
  })
  // ---- Cañones ----
  const lista3=[];bns.forEach((b,j)=>{if(b.cañon)for(let i=0;i<b.hombres;i++)lista3.push(j,i)});total.cañones=lista3.length/2
  const gC=figuras.mallas.canon(),gL=figuras.mallas.canon();for(const g of [gC,gL]){const a=new T.InstancedBufferAttribute(Uint16Array.from(lista3),2);a.gpuType=T.IntType;a.setUsage(T.DynamicDrawUsage);g.setAttribute('quien',a);g.instanceCount=0}
  // De lejos basta una malla con los puntos agrupados cada catorce centímetros.
  {const P=gL.attributes.pos.array,I=gL.index.array,S=gL.attributes.hueso.array,q=7.28156/32767/.14,m=new Map(),ix=[],v=i=>{const k=[Math.round(P[i*4]*q),Math.round(P[i*4+1]*q),Math.round(P[i*4+2]*q),S[i*4+3]].join();if(!m.has(k))m.set(k,i);return m.get(k)}
  for(let i=0;i<I.length;i+=3){const a=v(I[i]),b=v(I[i+1]),c=v(I[i+2]);if(a!==b&&b!==c&&a!==c)ix.push(a,b,c)}gL.setIndex(new T.BufferAttribute(Uint16Array.from(ix),1))}
  const PIEZA=`
// Sitio de una pieza: gira al enganchar y retrocede al disparar.
void puestoCanon(int b,float idx,float d,inout vec3 p,inout vec3 n,Sitio s,float y,out vec3 P,out vec3 N){
  if(est(b,6).z>.5){p.z=-p.z;p.x=-p.x;n.xz=-n.xz;p.z-=4.;}
  p*=1.+smoothstep(400.,2500.,d)*1.6;
  if(int(est(b,0).w+.5)==2){float c=fract(uReloj/18.+fase(idx,float(b)));p.z-=exp(-c*9.)*step(c,.7)*1.1;}
  vec3 zz=vec3(s.d.x,0.,s.d.y),xx=vec3(zz.z,0.,-zz.x);
  float dy=piso(s.p+s.d*1.2)-piso(s.p-s.d*1.2);P=vec3(s.p.x,y,s.p.y)+xx*p.x+vec3(0.,p.y+p.z*dy/2.4,0.)+zz*p.z;N=xx*n.x+vec3(0.,n.y,0.)+zz*n.z;
}`
  const cañones=new T.Mesh(gC,material({uniforms:comunes,side:T.DoubleSide,vertex:GLSL.alt+TRAMO+`
uniform float uReloj;uniform vec3 uCam;in uvec2 quien;in vec4 pos,nor;in uvec4 hueso;out vec3 vP,vN,vO;flat out ivec2 vS;out float vA;
${PIEZA}
void main(){
  int b=int(quien.x);float idx=float(quien.y);Sitio s=sitio(b,idx);float y=piso(s.p),d=distance(uCam,vec3(s.p.x,y,s.p.y));
  gl_Position=vec4(2.,2.,2.,1.);if(s.ver<.5||d>5000.)return;
  bool ingles=est(b,7).y>.5;int z=int(hueso.w);if(z==30&&est(b,6).z<.5||z==2&&ingles||z==3&&!ingles)return;
  vec3 p=pos.xyz*7.28156,n=nor.xyz;vO=p;puestoCanon(b,idx,d,p,n,s,y,vP,vN);vS=ivec2(int(pos.w*32767.+.5),ingles?1:0);vA=nor.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,fragment:GLSL.luz+GLSL.azar+`in vec3 vP,vN,vO;flat in ivec2 vS;in float vA;void main(){
  vec3 n=normalize(vN),v=normalize(uCam-vP);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;
  float veta=ruido(vO.zy*vec2(5.,64.)+vO.x*31.)*.6+ruido(vO.zy*vec2(11.,130.)+vO.x*57.)*.4,sucio=ruido(vO.zy*3.1+vO.x*2.7)*.6+ruido(vO.zy*11.+vO.x*9.)*.4;vec3 c;float br=.25,me=0.;
  if(vS.x==11){c=mix(vec3(.46,.31,.115),vec3(.30,.215,.10),sucio);br=.52;me=.9;c*=mix(1.,.22,smoothstep(.80,.93,vO.z)*step(.9,vO.y));}
  else if(vS.x==10){c=mix(vec3(.045,.043,.042),vec3(.10,.055,.030),sucio*.6);br=.42;me=.35;}
  else if(vS.x==9)c=vec3(.20,.125,.065)*(.7+.6*veta);
  else{c=vS.y==1?vec3(.165,.185,.19):vec3(.085,.105,.045);c*=.86+.28*veta;c=mix(c,vec3(.17,.12,.075),smoothstep(.70,.92,veta*.5+sucio*.5)*.6);}
  c=mix(c,vec3(.13,.09,.052),smoothstep(.75,.0,vO.y)*(.35+.5*sucio));
  salida=vec4(revelar(aire(figura(c,n,v,vP,vA,br,me,0.),vP)),1.);}`}))
  const cañones2=new T.Mesh(gL,cañones.material);for(const m of [cañones,cañones2]){m.frustumCulled=false;m.castShadow=true;scene.add(m)}
  // Tiro de cuatro caballos de cada pieza enganchada.
  const gT=figuras.mallas[world.ligero?'cab3':'cab2'](),tiro=[];for(let i=0;i<lista3.length;i+=2)for(let k=0;k<4;k++)tiro.push(lista3[i],lista3[i+1],k,0)
  {const a=new T.InstancedBufferAttribute(Uint16Array.from(tiro),4);a.gpuType=T.IntType;gT.setAttribute('quien',a);gT.instanceCount=tiro.length/4}
  const tiros=new T.Mesh(gT,material({uniforms:{...comunes,...figuras.uniforms,uHuesos:{value:figuras.huesos.cab}},side:T.DoubleSide,vertex:GLSL.alt+TRAMO+TIPO+DESCARGA+POSAR+`
uniform float uReloj;uniform vec3 uCam;uniform vec4 uAires[3];in uvec4 quien;out vec3 vP,vN;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);int b=int(quien.x);if(est(b,6).z<.5||est(b,5).w<1.)return;int sl=ranura();if(sl==19)return;
  float idx=float(quien.y),k=float(quien.z);Sitio s=sitio(b,idx);float d=distance(uCam,vec3(s.p.x,uCam.y,s.p.y));if(s.ver<.5||d>420.)return;
  int a=int(est(b,0).w+.5);vec4 clip=a==0?uAires[0]:a>=3?uAires[2]:uAires[1];vec3 p;mat3 g;doblar(clip,fract((a==0?.3:a>=3?1.5:.9)*uReloj+hz(idx*3.+k))*clip.y,p,g);
  float ade=k<2.?1.35:4.0,lat=mod(k,2.)<.5?-.48:.48;vec2 e=vec2(-s.d.y,s.d.x);vec2 c=s.p+s.d*(ade+.2)+e*lat;
  vec3 zz=vec3(s.d.x,0.,s.d.y),xx=vec3(zz.z,0.,-zz.x);mat3 M=mat3(xx,vec3(0,1,0),zz);vP=vec3(c.x,piso(c),c.y)+M*p;vN=M*g*nor.xyz;
  vQue=ivec2(int(est(b,6).x),sl);vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);vAzar=vec4(hz(idx*9.1+k*3.3+float(b)),.5,.5,.5);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,fragment:VESTIR+GLSL.luz+`in vec3 vP,vN;void main(){vec3 c;float br,me;vestir(c,br,me);vec3 v=normalize(uCam-vP),n=normalize(vN);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;salida=vec4(revelar(aire(figura(c,n,v,vP,vCuerpo.w,br,me,0.),vP)),1.);}`}))
  tiros.frustumCulled=false;scene.add(tiros)
  // ---- Banderas ----
  const conBandera=bns.map((b,j)=>[b,j]).filter(([b])=>!b.cañon&&!b.sirve&&b.u.bandera!==undefined)
  const banderas=(()=>{
    const p=[],uv=[],ix=[],nx=18,ny=7
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){p.push(i/nx*1.75,1.9+j/ny*1.55,1);uv.push(i/nx,j/ny)}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
    const k=p.length/3;for(const [x,y] of [[-.035,.9],[.035,.9],[.035,3.6],[-.035,3.6]]){p.push(x,y,0);uv.push(0,0)}ix.push(k,k+1,k+2,k,k+2,k+3)
    for(const [x,y] of [[-.17,0],[.17,0],[.17,.34],[-.17,.34]]){p.push(x,y+3.1,2);uv.push(x/.34+.5,y/.34)}ix.push(k+4,k+5,k+6,k+4,k+6,k+7)
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
    const q=[];for(const [b,j] of conBandera){const f=esJinete(b.tipo)||b.u.bandera[0]===5&&b.u.bandera[1]===5?[0]:[0,1];for(const e of f)q.push(j,Math.max(1,Math.round((b.hombres/2)/2))+e*2,b.u.bandera[e]??b.u.bandera[0],0)}
    const a=new T.InstancedBufferAttribute(Uint16Array.from(q),4);a.gpuType=T.IntType;g.setAttribute('quien',a);g.instanceCount=q.length/4
    const m=new T.Mesh(g,material({uniforms:{...comunes,uTela:{value:telas()}},side:T.DoubleSide,vertex:GLSL.alt+TRAMO+`
uniform float uReloj;uniform vec3 uCam;uniform vec2 uViento;in uvec4 quien;out vec3 vP,vN;out vec2 vU;flat out float vK,vPalo;
void main(){
  int b=int(quien.x);vec4 fr=est(b,3);float idx=floor(fr.x*.5)+float(int(quien.y)&3)*2.;Sitio s=sitio(b,min(idx,max(0.,est(b,5).w-1.)));float y=piso(s.p);
  float d=distance(uCam,vec3(s.p.x,y,s.p.y));gl_Position=vec4(2.,2.,2.,1.);if(s.ver<.5||d>3200.)return;
  float k=1.+smoothstep(80.,1400.,d)*2.2,f=uReloj*4.+float(b)*1.7;
  vec2 w=normalize(uViento+s.d*.3);bool fra=quien.z==5u||quien.z==6u;float yy=position.y,xx=position.x;if(fra&&position.z>.5&&position.z<1.5){yy=2.18+(yy-1.9)/1.55*.86;xx*=.52;}else if(fra&&position.z<.5&&yy>2.)yy=3.12;
  if(position.z>1.5&&!fra)return;
  vec3 q=vec3(0.,yy,0.);
  if(position.z>1.5){vec2 l=normalize(vec2(uCam.z-s.p.y,s.p.x-uCam.x)+1e-4);q.xz+=l*position.x;vN=vec3(-l.y,.4,l.x);}
  else if(position.z>.5){float x=xx;q.xz+=w*x*.93;float o=sin(x*3.6-f)*.16*x+sin(x*6.1-f*1.7+yy)*.05*x+sin(x*13.-f*2.6+yy*3.)*.014*x;q.xz+=vec2(-w.y,w.x)*o;q.y-=x*x*.12+sin(x*5.2-f+yy*1.1)*.056*x;vN=vec3(-w.y,.15,w.x)+vec3(w.x,0.,w.y)*(cos(x*3.6-f)*.55+cos(x*13.-f*2.6+yy*3.)*.18);}
  else{q.xz+=vec2(w.y,-w.x)*position.x;vN=vec3(w.x,0.,w.y);}
  vPalo=position.z;vU=uv;vK=float(quien.z);vP=vec3(s.p.x,y+(k-1.)*.4,s.p.y)+q*k;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,fragment:GLSL.luz+`uniform sampler2D uTela;in vec3 vP,vN;in vec2 vU;flat in float vK,vPalo;void main(){
  vec4 tx=texture(uTela,vec2(((vPalo>1.5?8.:vK)+clamp(vU.x,.01,.99))/9.,vU.y));if(vPalo>1.5&&tx.a<.5)discard;vec3 c=vPalo<.5?vec3(.33,.22,.12):tx.rgb;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
  c=lineal(c);if(vPalo>.5&&vPalo<1.5)c*=(.90+.10*sin(vU.x*760.)*sin(vU.y*700.))*vec3(.92,.90,.84);c=iluminar(c,n,sombraTerreno(vP.xz))+c*uLuz*.42*max(dot(-n,uSol),0.)*(1.-step(1.5,vPalo));if(vPalo>1.5)c*=1.6;salida=vec4(revelar(aire(c,vP)),1.);}`}))
    m.frustumCulled=false;scene.add(m);return m
  })()
  // ---- Bloques sobre el mapa: se ven desde lejos, cuando el soldado ya no se distingue ----
  const bloques=(()=>{
    const g=new T.InstancedBufferGeometry(),p=[],ix=[],nx=6,ny=2
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push(i/nx-.5,0,j/ny)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix)
    const q=[],c=[];bns.forEach((b,j)=>{if(b.cañon)return;q.push(j,b.sirve?1:0);c.push(...COLOR[b.u.bando])})
    const a=new T.InstancedBufferAttribute(Uint16Array.from(q),2);a.gpuType=T.IntType;g.setAttribute('quien',a);g.setAttribute('tinte',new T.InstancedBufferAttribute(new Float32Array(c),3));g.instanceCount=q.length/2
    const m=new T.Mesh(g,material({uniforms:comunes,side:T.DoubleSide,transparent:true,depthWrite:false,vertex:GLSL.alt+TRAMO+`
in uvec2 quien;in vec3 tinte;uniform vec3 uCam;uniform float uMapaV,uAlto;out vec3 vP;flat out vec3 vC;out vec2 vQ;flat out float vA;
void main(){
  int b=int(quien.x);vec4 e0=est(b,0),f=est(b,3),o=est(b,4),e5=est(b,5);gl_Position=vec4(2.,2.,2.,1.);if(e5.w<1.)return;
  float filas=ceil(e5.w/f.x),an=f.x*f.y,fo=filas*f.z;
  vec2 c=ruta(int(e0.x),e0.y/est(b,7).x);float d=distance(uCam,vec3(c.x,alt(c),c.y)),px=d*uAlto;
  vA=smoothstep(1100.,2600.,d)*uMapaV;if(vA<.01)return;
  an=max(an,px*15.);float extra=max(0.,px*10.-fo);
  vec2 p,t;float lat=position.x*an,fon=-position.z*(fo+extra)+extra*.5;
  if(o.z>.5){float s=e0.y+o.y+fon;vec2 q=ruta(int(e0.x),s/est(b,7).x),q2=ruta(int(e0.x),s/est(b,7).x+.4)-ruta(int(e0.x),s/est(b,7).x-.4);t=normalize(q2+1e-4);p=q+vec2(-t.y,t.x)*lat;if(s<0.)p+=t*s;}
  else{vec2 q2=ruta(int(e0.x),e0.y/est(b,7).x+.4)-ruta(int(e0.x),e0.y/est(b,7).x-.4);t=normalize(q2+1e-4);t=normalize(mix(t,e5.xy,e5.z)+1e-4);p=c+t*(o.y+fon)+vec2(-t.y,t.x)*(o.x+lat);}
  vP=vec3(p.x,alt(p)+2.+d*.004,p.y);vC=tinte;vQ=vec2(position.x+.5,position.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,fragment:GLSL.luz+`in vec3 vP;flat in vec3 vC;in vec2 vQ;flat in float vA;void main(){
  vec2 e=min(vQ,1.-vQ),w=fwidth(vQ)*1.4;float b=1.-min(smoothstep(0.,w.x,e.x),smoothstep(0.,w.y,e.y));
  vec3 c=mix(vC,vC*1.7+.25,b);salida=vec4(revelar(aire(c*1.35,vP)),vA*mix(.72,.95,b));}`}))
    m.frustumCulled=false;m.renderOrder=3;scene.add(m);return m
  })()
  const tronco=new T.Frustum(),pm=new T.Matrix4(),esfera=new T.Sphere()
  let mapa=0
  const sube=(m,k)=>{const q=m.geometry.attributes.quien;m.geometry.instanceCount=k;m.visible=k>0;if(k){q.clearUpdateRanges();q.addUpdateRange(0,k*2);q.needsUpdate=true}}
  world.cadaCuadro.push(hora=>{
    calcular(hora)
    const cam=world.camera,R=world.ligero?25:world.realismo?74:44,H=world.ligero?[0,9,17]:world.realismo?[13,30,52]:[4.8,15,30]
    comunes.uAlto.value=2*Math.tan(cam.fov*Math.PI/360)/world.h
    mapa+=((world.bloques??1)-mapa)*(world.corte?1:.12);world.corte=false;comunes.uMapaV.value=mapa
    pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);tronco.setFromProjectionMatrix(pm)
    // Solo se envían los batallones a la vista.
    let n=0
    const piezas=[0,0],cerca=world.ligero?45:world.realismo?170:95
    bns.forEach((b,j)=>{
      if(!b.cañon||!b.u.e.visible)return
      esfera.center.set(b.x,altura(b.x,b.z),b.z);esfera.radius=b.radio+60;const d=cam.position.distanceTo(esfera.center);if(d>5000+esfera.radius||!tronco.intersectsSphere(esfera))return
      for(let i=0;i<b.hombres;i++){const q=d>cerca+esfera.radius?null:enSitio(j,i),l=q&&Math.hypot(q[0]-cam.position.x,q[1]-cam.position.z)<cerca?0:1;(l?gL:gC).attributes.quien.array.set([j,i],piezas[l]++*2)}
    })
    ;[cañones,cañones2].forEach((m,i)=>sube(m,piezas[i]))
    const cercanos=[]
    bns.forEach((b,j)=>{
      if(b.cañon||!b.u.e.visible||b.u.heroe)return
      const y=altura(b.x,b.z);esfera.center.set(b.x,y,b.z);esfera.radius=b.radio+30
      if(b.u.e.k<1)esfera.radius+=160
      if(!tronco.intersectsSphere(esfera))return
      const d=cam.position.distanceTo(esfera.center)-esfera.radius
      if(d<R)cercanos.push([b,j])
      orden.array.set(datos.subarray(b.ini*2,(b.ini+b.num)*2),n*2);n+=b.num
    })
    cuadro.instanceCount=n;orden.clearUpdateRanges();orden.addUpdateRange(0,n*2);orden.needsUpdate=true
    const lista=[],ojo=cam.position,campo=Math.max(.2,Math.tan(cam.fov*Math.PI/360)),lejos=R*Math.min(1,.62/campo)
    for(const [b,j] of cercanos){
      const vivos=Math.round(b.hombres*b.u.e.vivos),monta=esJinete(b.tipo)
      for(let i=0;i<vivos;i+=parte){
        const q=enSitio(j,i),dx=q[0]-ojo.x,dz=q[1]-ojo.z,h=dx*dx+dz*dz;if(h>(R+1)*(R+1))continue
        const y=piso(q[0],q[1]),D=Math.sqrt(h+(y-ojo.y)**2);if(D>R+.6||h<(world.cerca?.45:.12)&&(world.dentro||world.cerca)&&(j!==comunes.uYo.value.x||i!==comunes.uYo.value.y))continue
        esfera.center.set(q[0],y+1.2,q[1]);esfera.radius=5;if(!tronco.intersectsSphere(esfera))continue
        lista.push([D,j,i,monta,q[0],q[1]])
      }
    }
    lista.sort((a,b)=>a[0]-b[0])
    const tope=world.ligero?200:world.realismo?1400:800,corte=lista.length>tope?lista[tope][0]:R;lista.length=Math.min(lista.length,tope)
    comunes.uCerca.value=corte
    const np=[0,0,0,0],nc=[0,0,0,0],ns=[0,0]
    for(const q of lista){
      const N=q[3]?nc:np,M=q[3]?cabs:pies;let l=q[0]<H[0]*lejos/R?0:q[0]<H[1]?1:q[0]<H[2]?2:3
      while(l<3&&N[l]>=(l||world.realismo?M[l].geometry.attributes.quien.count:Math.min(34,M[0].geometry.attributes.quien.count)))l++
      const G=M[l].geometry.attributes.quien;if(N[l]>=G.count)continue
      // Un jinete son dos figuras: el caballo y quien lo monta.
      G.array[N[l]*2]=q[1];G.array[N[l]*2+1]=q[2];N[l]++
      let lp=l;if(q[3]){while(lp<3&&np[lp]>=pies[lp].geometry.attributes.quien.count)lp++;const P=pies[lp].geometry.attributes.quien;if(np[lp]<P.count){P.array[np[lp]*2]=q[1];P.array[np[lp]*2+1]=q[2];np[lp]++}}
      for(const k of q[3]?[0,1]:[0]){const S=proyecta[k].geometry.attributes.quien;if(ns[k]<S.count){S.array[ns[k]*2]=q[1];S.array[ns[k]*2+1]=q[2];ns[k]++}}
    }
    pies.forEach((m,i)=>sube(m,np[i]));cabs.forEach((m,i)=>sube(m,nc[i]));proyecta.forEach((m,i)=>sube(m,ns[i]))
    world.cercanos=lista.length;world.vistos=n;world.junto=lista
  })
  // La misma cuenta que hace la tarjeta gráfica, para saber qué soldados están junto a la cámara o dónde sale el humo.
  const hz=n=>{const v=Math.sin(n*12.9898+4.1)*43758.5453;return v-Math.floor(v)}
  function enSitio(j,idx){
    const o=j*COLS*4,E=estado,u=bns[j].u,k0=E[o+2],s=E[o+1]
    const uno=q=>{
      const F=E[o+q],f=idx%F,fi=Math.floor(idx/F);let lat=E[o+q+4]+(f-(F-1)/2)*E[o+q+1]+(hz(idx*1.7)-.5)*E[o+q+3],fon=E[o+q+5]-fi*E[o+q+2]+(hz(idx*2.3+9)-.5)*E[o+q+3];const sig=E[o+q+6]>.5
      if(E[o+q+7]>.5){const m=f%3-1;lat=E[o+q+4]+(Math.floor(f/3)-(F/3-1)/2)*15+m*(1.45+.35*hz(idx*1.7));if(!m)fon-=3.3}
      const c=u.ruta.en(sig?Math.max(0,s+fon):s);let d=[c[2],c[3]]
      if(sig){const t=Math.min(0,s+fon);return [c[0]-d[1]*lat+d[0]*t,c[1]+d[0]*lat+d[1]*t,d[0],d[1]]}
      const w=E[o+22];if(w){const e=[mix(d[0],E[o+20],w),mix(d[1],E[o+21],w)],l=Math.hypot(...e)||1;d=[e[0]/l,e[1]/l]}
      return [c[0]+d[0]*fon-d[1]*lat,c[1]+d[1]*fon+d[0]*lat,d[0],d[1]]
    }
    const k=suave(sat(k0*1.6-hz(idx*.77)*.6)),a=uno(4);if(!k)return a
    const b=uno(12);return a.map((v,i)=>mix(v,b[i],k))
  }
  // Cota que se pisa, puentes incluidos.
  const piso=(x,z)=>{
    let y=altura(x,z);const t=world.tableros
    for(let i=0;i<t.length;i+=12){const u=x-t[i],w=z-t[i+1];if(u*u+w*w>4900)continue;const q=(u*t[i+2]+w*t[i+3]-t[i+4])/t[i+5];if(Math.abs(w*t[i+2]-u*t[i+3])>2.5||q<0||q>1)continue;const r=mix(t[i+6],t[i+7],q);y=Math.max(y,r+Math.max(0,t[i+8]-r)*Math.sin(Math.PI*q)**.7)}
    return y
  }
  return {unidades,bns,total,calcular,evaluar,enSitio,piso,comunes,proyecta,atlas:at,porId:Object.fromEntries(unidades.map(u=>[u.id,u]))}
}
// Ocho telas y un águila: Unión Jack de rey, regimental amarilla y verde, portuguesa, aspa de Borgoña, tricolor de 1812, guardia real y blanca de Longa.
function telas(){
  const N=256,c=document.createElement('canvas');c.width=N*9;c.height=N;const g=c.getContext('2d',{willReadFrequently:true});let sem=7;const r=()=>(sem=Math.imul(sem,1664525)+1013904223>>>0)/2**32
  const celda=(i,f)=>{g.save();g.beginPath();g.rect(i*N,0,N,N);g.clip();g.translate(i*N,0);f();g.restore()}
  const lleno=k=>{g.fillStyle=k;g.fillRect(0,0,N,N)},raya=(a,b,d,e,k,s)=>{g.strokeStyle=k;g.lineWidth=s;g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke()},disco=(x,y,q,k)=>{g.fillStyle=k;g.beginPath();g.arc(x,y,q,0,7);g.fill()}
  const letra=(t,x,y,s,k,an=1)=>{g.save();g.translate(x,y);g.scale(an,1);g.fillStyle=k;g.font='bold '+s+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,0);g.restore()}
  const union=(w,h)=>{g.save();g.beginPath();g.rect(0,0,w,h);g.clip();g.fillStyle='#1f2f5e';g.fillRect(0,0,w,h);const m=w/128
    raya(0,0,w,h,'#ddd5c0',18*m);raya(w,0,0,h,'#ddd5c0',18*m);raya(2*m,5*m,w,h+5*m,'#9c2a2c',6*m);raya(w,5*m,0,h+5*m,'#9c2a2c',6*m)
    raya(w/2,0,w/2,h,'#ddd5c0',32*m);raya(0,h/2,w,h/2,'#ddd5c0',32*m);raya(w/2,0,w/2,h,'#9c2a2c',19*m);raya(0,h/2,w,h/2,'#9c2a2c',19*m);g.restore()}
  // Escudo central con corona de rosas, cardos y tréboles.
  const guirnalda=(x,y,q)=>{for(let i=0;i<190;i++){const a=i/190*6.283,l=q*(1+.10*(r()+r()-1));disco(x+Math.cos(a)*l,y+Math.sin(a)*l,1.4+r()*2.1,['#33502c','#4a6a35','#7d2b35','#40603a','#8a7a4a'][i%5])}}
  const rosa=(x,y)=>{for(const [n,q,l,k] of [[5,8.5,13,'#b9483f'],[5,6,7.5,'#ddd0b4']])for(let i=0;i<n;i++){const a=i/n*6.283-1.57;disco(x+Math.cos(a)*l,y+Math.sin(a)*l,q,k)}disco(x,y,4.6,'#c9a24a')}
  celda(0,()=>{union(N,N);guirnalda(128,128,40);disco(128,128,29,'#7a2026');rosa(128,128)})
  celda(1,()=>{lleno('#bfa14b');union(104,96);guirnalda(150,146,42);disco(150,146,31,'#7a2026');rosa(150,146)})
  celda(2,()=>{lleno('#2f4b36');union(104,96);guirnalda(150,146,42);disco(150,146,31,'#7a2026');rosa(150,146)})
  celda(3,()=>{lleno('#7b2233');g.fillStyle='#24386c';g.fillRect(0,0,N/2,N/2);g.fillRect(N/2,N/2,N/2,N/2);raya(0,128,N,128,'#c4a04e',5);raya(128,0,128,N,'#c4a04e',5);guirnalda(128,128,52);disco(128,128,42,'#ded4b8');g.fillStyle='#7b2233';g.beginPath();g.moveTo(104,98);g.lineTo(152,98);g.lineTo(152,136);g.quadraticCurveTo(150,156,128,166);g.quadraticCurveTo(106,156,104,136);g.fill();g.fillStyle='#ded4b8';g.fillRect(114,108,28,34);for(const [x,y] of [[128,114],[120,124],[136,124],[128,124],[128,134]])disco(x,y,3.6,'#24386c')})
  celda(4,()=>{lleno('#ddd4bd');for(const [a,b,d,e] of [[22,22,234,234],[234,22,22,234]]){raya(a,b,d,e,'#8f2429',17);const x=(d-a)/212,y=(e-b)/212;for(let t=14;t<212;t+=26){const u=a+x*t,v=b+y*t;raya(u-x*8+y*15,v-y*8-x*15*x*x,u,v,'#8f2429',9);raya(u-x*8-y*15,v-y*8+x*15*x*x,u,v,'#8f2429',9)}}})
  const napoleon=(a,b,k)=>{g.fillStyle='#24366c';g.fillRect(0,0,86,N);g.fillStyle=k??'#e2dac6';g.fillRect(86,0,85,N);g.fillStyle='#9a262b';g.fillRect(171,0,85,N)
    g.strokeStyle='#c49a42';g.lineWidth=11;g.strokeRect(5,5,246,246);g.lineWidth=2.5;g.strokeRect(17,17,222,222)
    for(const y of [42,214])for(const x of [44,212]){disco(x,y,13,'#c49a42');disco(x,y,8,x<99?'#24366c':'#9a262b')}
    for(const x of [44,212])for(const y of [98,158])for(let i=0;i<9;i++)disco(x+Math.cos(i*.7)*12,y+Math.sin(i*.7)*12,3,'#c49a42')
    a.forEach((t,i)=>letra(t,128,b+i*25,i===1?25:19,'#a8802f',i===1?.62:.68))}
  celda(5,()=>napoleon(["L'EMPEREUR",'NAPOLÉON','AU 34e RÉGIMENT',"D'INFANTERIE",'DE LIGNE'],78))
  celda(6,()=>napoleon(['JOSÉ I','GUARDIA','REAL'],100))
  celda(7,()=>{lleno('#6d2230');g.strokeStyle='#d8cfb8';g.lineWidth=12;g.strokeRect(24,24,208,208);letra('IBERIA',128,116,40,'#d8cfb8',.9);letra('1.º',128,158,30,'#d8cfb8')})
  // Desgaste, pólvora y pliegues; en el lado del palo, la vaina.
  for(let i=0;i<8;i++)celda(i,()=>{const q=g.createLinearGradient(0,0,14,0);q.addColorStop(0,'rgba(30,20,10,.55)');q.addColorStop(1,'rgba(30,20,10,0)');g.fillStyle=q;g.fillRect(0,0,14,N)
    for(let k=0;k<70;k++){g.globalAlpha=.03+r()*.05;disco(r()*N,r()*N,6+r()*40,r()<.75?'#4a3a22':'#efe6cc')}g.globalAlpha=1
    for(let k=0;k<9;k++){const x=30+r()*215,y=r()*N,q=.8+r()*1.7;disco(x,y,q+1.2,'#4a3a26');disco(x,y,q,'#1c1610')}})
  celda(8,()=>{g.clearRect(0,0,N,N);g.fillStyle='#b98b32';g.fillRect(96,212,64,44);g.beginPath();g.moveTo(128,34);g.lineTo(146,44);g.lineTo(140,62);g.bezierCurveTo(170,58,176,20,232,30);g.bezierCurveTo(226,92,206,132,160,150);g.lineTo(150,190);g.lineTo(166,212);g.lineTo(90,212);g.lineTo(106,190);g.lineTo(96,150);g.bezierCurveTo(50,132,30,92,24,30);g.bezierCurveTo(80,20,86,58,116,62);g.closePath();g.fill();g.strokeStyle='#7a5718';g.lineWidth=5;for(let i=0;i<5;i++)for(const l of [-1,1]){g.beginPath();g.moveTo(128+l*(96-i*13),44+i*5);g.lineTo(128+l*(70-i*11),104+i*10);g.stroke()}g.fillStyle='#e5c36a';g.fillRect(118,70,14,110)})
  const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.flipY=true;t.anisotropy=8;return t
}
