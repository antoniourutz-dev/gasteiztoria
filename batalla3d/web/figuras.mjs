// Soldados y caballos con esqueleto, cañones y carros, vestidos con una paleta por uniforme.
// La misma figura sirve para la tropa cercana en 3D y para las estampas con que se dibuja la lejana.
import * as T from 'three'
import {foto,material} from './comun.mjs'

// Ranuras de color: piel, casaca, vueltas, pantalón, calzado, tocado, plumero, correaje, mochila, madera, acero, caballo, crin, mantilla, falda
const P={piel:0,casaca:1,vueltas:2,pantalon:3,bota:4,tocado:5,plumero:6,correaje:7,mochila:8,madera:9,acero:10,caballo:11,crin:12,mantilla:13,falda:14}
const S={enganche:30}
class Taller{
  constructor(){this.p=[];this.n=[];this.d=[]}
  tri(a,b,c,na,nb,nc,s,h,z){this.p.push(...a,...b,...c);this.n.push(...na,...nb,...nc);for(let i=0;i<3;i++)this.d.push(s,h,z,0)}
  // Caja que puede estrecharse arriba: centro de la base, ancho, alto, fondo.
  caja(x,y,z,w,h,f,s,hueso=0,pieza=0,o={}){
    const {tw=1,tf=1,dx=0,dz=0,giro=0}=o,c=Math.cos(giro),q=Math.sin(giro)
    const v=[];for(const j of [0,1])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const u=a*w/2*(j?tw:1)+(j?dx:0),k=b*f/2*(j?tf:1)+(j?dz:0);v.push([x+u*c-k*q,y+j*h,z+u*q+k*c])}
    const cara=(a,b,c2,d)=>{const e=new T.Vector3(...v[b]).sub(new T.Vector3(...v[a])),g=new T.Vector3(...v[d]).sub(new T.Vector3(...v[a])),n=e.cross(g).normalize().toArray()
      this.tri(v[a],v[b],v[c2],n,n,n,s,hueso,pieza);this.tri(v[a],v[c2],v[d],n,n,n,s,hueso,pieza)}
    cara(1,0,4,5);cara(2,1,5,6);cara(3,2,6,7);cara(0,3,7,4);cara(5,4,7,6);if(!o.sinbase)cara(0,1,2,3);return this
  }
  // Tronco de cono entre dos puntos, con normales suaves.
  tubo(a,b,r0,r1,s,hueso=0,pieza=0,n=6,tapa=true,aplasta=1){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),e=B.clone().sub(A).normalize(),u=(Math.abs(e.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(e).normalize(),w=e.clone().cross(u)
    const pt=(c,r,i)=>{const t=i/n*Math.PI*2,m=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t)*aplasta);return [c.clone().addScaledVector(m,r).toArray(),m.normalize().toArray()]}
    for(let i=0;i<n;i++){const [p,np]=pt(A,r0,i),[q,nq]=pt(A,r0,i+1),[c,nc]=pt(B,r1,i+1),[d,nd]=pt(B,r1,i)
      this.tri(p,q,c,np,nq,nc,s,hueso,pieza);if(r1>1e-4)this.tri(p,c,d,np,nc,nd,s,hueso,pieza)
      if(tapa){const k=e.toArray();if(r1>1e-4)this.tri(d,c,b,k,k,k,s,hueso,pieza);const m=k.map(v=>-v);this.tri(q,p,a,m,m,m,s,hueso,pieza)}}
    return this
  }
  bola(x,y,z,r,s,hueso=0,pieza=0,ey=1,ez=1){
    const n=7,m=4,f=(i,j)=>{const t=i/n*Math.PI*2,h=j/m*Math.PI,k=[Math.sin(h)*Math.cos(t),Math.cos(h),Math.sin(h)*Math.sin(t)];return [[x+k[0]*r,y+k[1]*r*ey,z+k[2]*r*ez],k]}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const [a,na]=f(i,j),[b,nb]=f(i+1,j),[c,nc]=f(i+1,j+1),[d,nd]=f(i,j+1)
      if(j)this.tri(a,b,c,na,nb,nc,s,hueso,pieza);if(j<m-1)this.tri(a,c,d,na,nc,nd,s,hueso,pieza)}
    return this
  }
  geometria(){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(this.n,v=>Math.round(v*127)),3,true))
    const d=new T.BufferAttribute(Uint8Array.from(this.d),4,false);d.gpuType=T.IntType;g.setAttribute('datos',d);return g
  }
}
export function pieza(){
  const t=new Taller()
  const rueda=(x,y,z,r,h=0,q=0)=>{const n=12;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;t.tubo([x,y+Math.sin(a)*r,z+Math.cos(a)*r],[x,y+Math.sin(b)*r,z+Math.cos(b)*r],.045,.045,P.madera,h,q,4,false);if(i%2)t.tubo([x,y,z],[x,y+Math.sin(a)*r,z+Math.cos(a)*r],.026,.022,P.madera,h,q,4,false)}t.tubo([x-.12,y,z],[x+.12,y,z],.08,.08,P.madera,h,q,6)}
  rueda(-.78,.68,0,.66);rueda(.78,.68,0,.66);t.tubo([-.78,.68,0],[.78,.68,0],.055,.055,P.madera)
  t.tubo([0,1.0,-.75],[0,1.06,.15],.155,.13,P.acero,0,0,9).tubo([0,1.06,.15],[0,1.14,1.15],.13,.095,P.acero,0,0,9).tubo([0,1.13,1.1],[0,1.14,1.2],.125,.12,P.acero,0,0,9).bola(0,1.0,-.82,.06,P.acero)
  for(const k of [-1,1])t.caja(k*.17,.62,-.05,.09,.36,1.0,P.madera,0,0,{tf:.8})
  t.caja(0,.12,-1.75,.26,.55,.24,P.madera,0,0,{dz:1.15,tf:2.2}).tubo([0,.15,-2.0],[0,.62,-.6],.10,.14,P.madera,0,0,6)
  // Armón y tiro de cuatro caballos, solo en marcha
  const e=S.enganche;rueda(-.72,.6,-3.0,.58,0,e);rueda(.72,.6,-3.0,.58,0,e);t.caja(0,.82,-3.0,1.0,.42,.62,P.madera,0,e)
  return t.geometria()
}
export function carro(){
  const t=new Taller()
  const rueda=(x,z,r)=>{const n=10;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;t.tubo([x,r+Math.sin(a)*r,z+Math.cos(a)*r],[x,r+Math.sin(b)*r,z+Math.cos(b)*r],.05,.05,P.madera,0,0,4,false);if(i%2)t.tubo([x,r,z],[x,r+Math.sin(a)*r,z+Math.cos(a)*r],.03,.025,P.madera,0,0,3,false)}}
  for(const x of [-.85,.85]){rueda(x,-.9,.62);rueda(x,1.0,.5)}
  t.caja(0,.75,0,1.45,.6,3.1,P.madera,0,0,{tw:1.12,tf:1.04})
  for(const k of [-1,1]){
    t.caja(.785*k,.94,0,.065,.09,3.2,P.bota)
    t.caja(.785*k,1.27,0,.065,.09,3.2,P.madera)
    t.caja(.74*k,1.45,-.08,.04,.62,1.4,P.bota,0,2)
    for(const z of [-.76,0,.6])t.caja(.775*k,1.35,z,.05,.79,.05,P.vueltas,0,2)
    t.tubo([k*.72,.92,1.24],[k*.72,1.02,3.73],.048,.033,P.madera,0,0,5)
  }
  // Toldo (1), carruaje cerrado (2) o carga a la vista (3)
  for(let i=0;i<4;i++){const a=i/4*Math.PI,b=(i+1)/4*Math.PI,q=(u,z)=>[Math.cos(u)*.8,1.35+Math.sin(u)*.8,z];const n=[Math.cos((a+b)/2),Math.sin((a+b)/2),0];t.tri(q(a,-1.55),q(b,-1.55),q(b,1.55),n,n,n,P.correaje,0,1);t.tri(q(a,-1.55),q(b,1.55),q(a,1.55),n,n,n,P.correaje,0,1)}
  t.caja(0,1.2,-.1,1.4,1.05,1.9,P.casaca,0,2,{tw:1.05,tf:1.1}).caja(0,1.65,-.1,1.52,.4,1.0,P.bota,0,2)
  t.caja(-.3,1.35,-.8,.7,.55,.9,P.mochila,0,3).caja(.25,1.35,.4,.8,.42,1.1,P.vueltas,0,3).caja(-.2,1.35,1.0,.5,.7,.5,P.madera,0,3)
  for(const x of [-.45,.45]){
    t.tubo([x,1.3,2.14],[x,.54,1.88],.055,.019,P.crin,0,0,5)
    t.tubo([x,1.45,3.83],[x,1.77,4.08],.105,.075,P.crin,0,0,6)
    for(const k of [-1,1]){
      t.caja(x+k*.054,1.83,4.14,.033,.098,.05,P.caballo,0,0,{tw:.24})
      t.tubo([x+k*.095,1.56,4.38],[x+k*.21,1.24,1.5],.014,.016,P.bota,0,0,4,false)
    }
    t.tubo([x,1.15,2.35],[x,1.12,3.75],.25,.24,P.caballo,0,0,6).tubo([x,1.2,3.75],[x,1.75,4.15],.16,.1,P.caballo,0,0,5).tubo([x,1.78,4.1],[x,1.5,4.45],.1,.06,P.caballo,0,0,5);for(const z of [2.4,3.7])for(const k of [-.1,.1])t.tubo([x+k,1.0,z],[x+k,0,z],.075,.045,P.caballo,0,0,4,false)}
  return t.geometria()
}
// ---- Figuras con esqueleto: mallas, huesos y movimientos de datos/figuras ----
export async function cargar(base,leer,avance,lado){
  const imagen=(n,nitida)=>foto(base+'figuras/'+n+'.webp',{nitida,avance})
  const [raw,n,d,m,pelo]=await Promise.all([leer(base+'figuras/figuras.bin',avance),imagen('figura-n',4),imagen('figura-d',4),imagen('figura-m',4),imagen('caballo',4)])
  const buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),L=new DataView(buf).getUint32(0,true),ind=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L))),o=4+L
  const mallas={},huesos={},clips={}
  for(const [k,v] of Object.entries(ind.mallas)){
    const g=()=>{
      const g=new T.InstancedBufferGeometry(),h=new T.BufferAttribute(new Uint8Array(buf,o+v.h,v.n*4),4);h.gpuType=T.IntType
      g.setAttribute('pos',new T.BufferAttribute(new Int16Array(buf,o+v.p,v.n*4),4,true));g.setAttribute('nor',new T.BufferAttribute(new Int8Array(buf,o+v.q,v.n*4),4,true))
      g.setAttribute('mapa',new T.BufferAttribute(new Uint16Array(buf,o+v.u,v.n*2),2,true));g.setAttribute('hueso',h);g.setIndex(new T.BufferAttribute(new Uint16Array(buf,o+v.i,v.t*3),1));g.instanceCount=0;return g
    }
    const primera=g();mallas[k]=()=>{const q=new T.InstancedBufferGeometry();q.setIndex(primera.index);for(const a of ['pos','nor','mapa','hueso'])q.setAttribute(a,primera.attributes[a]);q.instanceCount=0;return q}
  }
  for(const [k,v] of Object.entries(ind.clips)){
    const t=new T.DataTexture(new Uint16Array(buf,o+v.o,v.filas*60*4),60,v.filas,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true
    huesos[k]=t;clips[k]=v.lista
  }
  return {mallas,huesos,clips,uniforms:{uFn:{value:n},uFd:{value:d},uFm:{value:m},uPelo:{value:pelo}}}
}
// ---- Uniformes ----
// Piezas: 1 chacó británico · 2 sombrero · 3 colbac · 4 casco · 5 bicornio · 6 gorra escocesa · 7 chacó francés · 11 falda · 12 equipo · 13 británico · 14 mosquete · 15 bigote · 16 faldones · 17 sable · 18 patillas
const INF=[12,14,16,18],BRI=[1,13,...INF],FRA=[7,15,...INF]
const U=(lleva,o)=>({lleva,piel:'#cda58c',casaca:'#8e2a26',vueltas:'#d8c88a',pantalon:'#85837d',bota:'#2a2420',sombrero:'#35312d',plumero:'#d9d4c8',correaje:'#b7b09d',mochila:'#2d2823',madera:'#5a3420',acero:'#a5a5a2',laton:'#b48a3c',falda:'#29402f',manta:'#77777a',ojo:'#d8d2c8',solapa:'#b9b29f',lona:'#a0967d',caballo:'#5a3a24',crin:'#1a1412',mantilla:'#2a3a66',arreos:'#2a1a12',...o})
const F={mochila:'#6b4a30',manta:'#8b8072',franja:1}
export const TIPOS={
  linea:U(BRI,{casaca:'#8a2d28',vueltas:'#c8b058'}),
  linea2:U(BRI,{casaca:'#8a2d28',vueltas:'#34503a',pantalon:'#8c877c'}),
  escocesa:U([6,11,13,...INF],{casaca:'#8a2d28',vueltas:'#d0b04a',plumero:'#b9b0a0',sombrero:'#141416',faldilla:1}),
  rifles:U(BRI,{casaca:'#26392b',vueltas:'#12160f',pantalon:'#2a3c2f',correaje:'#1a1a1a',plumero:'#2f6b3a',solapa:'#141812',laton:'#8c8c88'}),
  kgl:U(BRI,{casaca:'#8a2d28',vueltas:'#27386b'}),
  portuguesa:U(BRI,{casaca:'#2d3f60',vueltas:'#b0362d',pantalon:'#b5af9d',solapa:'#2d3f60'}),
  cazadores:U(BRI,{casaca:'#61442a',vueltas:'#22313f',pantalon:'#61462e',correaje:'#22201d',plumero:'#3d7a42',solapa:'#61442a'}),
  espanola:U(BRI,{casaca:'#3a4d6d',vueltas:'#a83229',pantalon:'#c2bdae',plumero:'#b0382b',solapa:'#3a4d6d'}),
  longa:U([2,...INF],{casaca:'#5f462e',vueltas:'#98302a',pantalon:'#4d4135',sombrero:'#26221f',plumero:'#a02c26',correaje:'#6d5032',solapa:'#5f462e'}),
  francesa:U(FRA,{casaca:'#2a324a',vueltas:'#8f2f29',pantalon:'#b8b19d',plumero:'#932f28',...F}),
  capote:U(FRA,{casaca:'#7f7361',vueltas:'#8f7f68',pantalon:'#9a8d78',plumero:'#3a7042',...F,solapa:'#7f7361'}),
  ligera:U(FRA,{casaca:'#283149',vueltas:'#a83a2c',pantalon:'#283149',plumero:'#3e7a46',...F,solapa:'#283149'}),
  guardia:U([3,15,...INF],{casaca:'#2a324a',vueltas:'#932f28',pantalon:'#bfb8a5',sombrero:'#17120f',plumero:'#932f28',...F}),
  josefina:U(FRA,{casaca:'#6b4226',vueltas:'#6e8cb0',pantalon:'#cbc4b2',plumero:'#932f28',...F,solapa:'#6e8cb0'}),
  artBrit:U([1,16,18],{casaca:'#2a344c',vueltas:'#a5302a'}),
  artFra:U([7,15,16,18],{casaca:'#232b40',vueltas:'#932f28',pantalon:'#232b40',plumero:'#932f28',...F,solapa:'#232b40'}),
  paisano:U([2,18],{casaca:'#44372b',vueltas:'#44372b',pantalon:'#2f2a26',plumero:'#3a3029',laton:'#3a3029',solapa:'#44372b'}),
  husar:U([3,15,17],{caballeria:1,casaca:'#2b3a5e',vueltas:'#d6cfb8',sombrero:'#33241a',mantilla:'#2b3a5e'}),
  dragonLig:U([1,17,18],{caballeria:1,casaca:'#2b3a5e',vueltas:'#c0a048',mantilla:'#2b3a5e',franja:1,solapa:'#c0a048'}),
  dragonPes:U([4,17,18],{caballeria:1,casaca:'#8a2d28',vueltas:'#27386b',sombrero:'#1d1c1f',mantilla:'#7a2622'}),
  cabPort:U([1,17,18],{caballeria:1,casaca:'#2d3f60',vueltas:'#b5af9d',pantalon:'#b5af9d',mantilla:'#2d3f60',solapa:'#2d3f60'}),
  dragonFra:U([4,15,17],{caballeria:1,casaca:'#2c5438',vueltas:'#932f28',pantalon:'#b8b19d',sombrero:'#a8883c',mantilla:'#2c5438',franja:1,solapa:'#932f28'}),
  cazadorFra:U([7,15,17],{caballeria:1,casaca:'#2f5a3a',vueltas:'#c8a444',pantalon:'#2f5a3a',mantilla:'#2f5a3a',franja:1,solapa:'#2f5a3a'}),
  mayorBrit:U([5,16,17,18],{caballeria:1,casaca:'#465064',vueltas:'#465064',pantalon:'#b5af9d',plumero:'#1d1c1f',mantilla:'#8a2d28',caballo:'#6a3d22',solapa:'#465064'}),
  mayorFra:U([5,16,17,18],{caballeria:1,casaca:'#2a324a',vueltas:'#c8a444',pantalon:'#bfb8a5',plumero:'#d9d4c8',mantilla:'#7a2622',caballo:'#a8a094',franja:1})
}
export const NOMBRES=Object.keys(TIPOS)
export const indiceTipo=n=>{const i=NOMBRES.indexOf(n);if(i<0)throw Error('Tipo desconocido '+n);return i}
export const esJinete=n=>!!TIPOS[n].caballeria
// Marcas de cada tipo que consulta la tarjeta gráfica junto a sus piezas.
const MONTA=1<<24,FALDA=1<<25,FRANJA=1<<26,DESARMADO=1<<27
export const mascaras=NOMBRES.map(n=>{const t=TIPOS[n];return [0,...t.lleva].reduce((s,p)=>s|1<<p,0)|(t.caballeria?MONTA:0)|(t.faldilla?FALDA:0)|(t.franja?FRANJA:0)|(t.lleva.includes(14)||t.caballeria?0:DESARMADO)})
export function paleta(){
  const d=new Uint8Array(32*NOMBRES.length*4),claves=['piel','casaca','vueltas','pantalon','bota','sombrero','plumero','correaje','mochila','madera','acero','laton','falda','manta','ojo','solapa','lona','caballo','crin','mantilla','arreos']
  NOMBRES.forEach((n,j)=>{
    const t=TIPOS[n];claves.forEach((c,i)=>{const v=parseInt(t[c].slice(1),16);d.set([v>>16,v>>8&255,v&255,255],(j*32+i)*4)})
  })
  const x=new T.DataTexture(d,32,NOMBRES.length,T.RGBAFormat);x.minFilter=x.magFilter=T.NearestFilter;x.needsUpdate=true;return x
}
const CLIPS=['hombro','descanso','marcha','marcha2','avance','carga','huida','fuego','rodilla','cae','suelto','anda','ataca','jinete','jinetePaso','jineteGalope'],AIRES=['quieto','paso','galope']
export const CLIP=Object.fromEntries(CLIPS.map((c,i)=>[c,i]))
export const TIPO=`
uniform highp sampler2D uPaleta;uniform highp int uMasc[${NOMBRES.length}];
bool es(int tipo,int marca){return (uMasc[tipo]&marca)!=0;}
const int MONTA=${MONTA},FALDA=${FALDA},FRANJA=${FRANJA},DESARMADO=${DESARMADO};`
// Dobla la figura según el fotograma del movimiento: dos huesos por punto y mezcla entre fotogramas.
export const POSAR=`
in vec4 pos,nor;in vec2 mapa;in uvec4 hueso;
uniform highp sampler2D uHuesos;
void doblar(vec4 clip,float cuadro,out vec3 p,out mat3 giro){
  float q=clip.w>.5?mod(cuadro,clip.y):clamp(cuadro,0.,clip.y-1.);float k0=floor(q),f=q-k0,k1=clip.w>.5?mod(k0+1.,clip.y):min(k0+1.,clip.y-1.);
  int a=int(clip.x+k0+.5),b=int(clip.x+k1+.5),h=int(hueso.x)*3;float w=float(hueso.z)/255.;
  vec4 r[3];
  for(int i=0;i<3;i++)r[i]=mix(texelFetch(uHuesos,ivec2(h+i,a),0),texelFetch(uHuesos,ivec2(h+i,b),0),f);
  if(w<.99){h=int(hueso.y)*3;for(int i=0;i<3;i++)r[i]=mix(mix(texelFetch(uHuesos,ivec2(h+i,a),0),texelFetch(uHuesos,ivec2(h+i,b),0),f),r[i],w);}
  vec4 o=vec4(pos.xyz*3.2767,1.);p=vec3(dot(r[0],o),dot(r[1],o),dot(r[2],o));
  giro=transpose(mat3(r[0].xyz,r[1].xyz,r[2].xyz));
}
int ranura(){return int(pos.w*32767.+.5);}
// ¿Lleva esta pieza? Bigotes y patillas, solo algunos.
bool lleva(int tipo,float azar){int z=int(hueso.w);return z==0||(uMasc[tipo]&(1<<z))!=0&&(z!=15&&z!=18||azar<.55);}`
// Color, relieve y brillo de cada punto del uniforme.
export const VESTIR=`
uniform highp sampler2D uPaleta;uniform sampler2D uFn,uFd,uFm,uPelo;uniform highp int uMasc[${NOMBRES.length}];
flat in ivec2 vQue;flat in vec4 vAzar;in vec2 vMapa;in vec4 vCuerpo; // tipo y ranura; azares; posición en reposo y oclusión
vec3 tinte(int c){vec3 k=texelFetch(uPaleta,ivec2(c,vQue.x),0).rgb;return k*k*(k*.305306+.682171)+k*.012523;}
float suave2(vec2 p);
float rz(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float suave2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rz(i),rz(i+vec2(1,0)),f.x),mix(rz(i+vec2(0,1)),rz(i+vec2(1,1)),f.x),f.y);}
void vestir(out vec3 c,out float brillo,out float metal){
  int s=vQue.y,m=uMasc[vQue.x];c=tinte(s);metal=0.;brillo=.12;
  if(s>=17){
    if(s==17){
      vec3 t=texture(uPelo,vMapa).rgb;t*=t;float l=dot(t,vec3(.5,.4,.1))/.055,a=vAzar.x;
      vec3 capa=a<.34?vec3(.115,.045,.019):a<.58?vec3(.040,.017,.010):a<.80?vec3(.17,.066,.024):a<.93?vec3(.014,.011,.010):vec3(.30,.28,.25);
      if(vQue.x>=${NOMBRES.length-2})capa=c;
      float extremo=smoothstep(.62,.22,vCuerpo.y)*step(a,.93);c=capa*mix(1.,.32,extremo)*(.35+.65*min(l,3.));if(l>5.)c=mix(c,vec3(.42,.37,.30),.8);brillo=.38;
    }else if(s==18){c=mix(c,vec3(.24,.22,.19),step(.93,vAzar.x));c*=.55+.9*rz(floor(vMapa*vec2(46.,1.)+vCuerpo.z*6.));brillo=.30;}
    else if(s==19){c=mix(c,tinte(2),step(.6,vMapa.x));c*=.9+.2*rz(floor(vCuerpo.xz*90.));}
    else brillo=.3;
    return;
  }
  vec3 d=texture(uFd,vMapa).rgb,p=texture(uFm,vec2(vMapa.x*.5+((m&FRANJA_)!=0?.5:0.),vMapa.y)).rgb;
  brillo=d.g;
  if(s==0){
    c*=mix(vec3(.80,.72,.66),vec3(1.12,1.06,1.),vAzar.y);
    vec3 pelo=vAzar.z<.45?vec3(.030,.016,.009):vAzar.z<.75?vec3(.075,.036,.016):vAzar.z<.9?vec3(.012,.009,.008):vec3(.16,.13,.10);
    c=mix(c,vec3(.36,.105,.065),p.g*.75);c=mix(c,c*vec3(.55,.50,.48),p.b*(.4+vAzar.w));c=mix(c,pelo,p.r);
    c*=mix(vec3(1.),vec3(.45,.40,.36),.55*smoothstep(.35,.75,suave2(vCuerpo.xy*vec2(38.,46.)+vAzar.xy*50.)*.4+vAzar.w*.5)); // pólvora
  }else if(s==14)c=mix(c*.55,vec3(.035,.022,.014),p.r);
  else{
    if(s==3){
      if((m&${FALDA})!=0){if(vCuerpo.y<.47){float q=fract(vCuerpo.y*17.+vCuerpo.x*13.),r=fract(vCuerpo.y*17.-vCuerpo.x*13.);c=mix(vec3(.55,.5,.42),vec3(.35,.04,.03),step(.5,q)*.5+step(.5,r)*.5);}else if(vCuerpo.y<.70)c=tinte(0);}
      else if((m&${MONTA})!=0&&vCuerpo.y<.47){c=tinte(4);brillo=.4;}
    }
    float lana=s==1||s==3||s==2||s==13?1.:0.;c*=1.+lana*(vAzar.y-.5)*.40;
    vec2 hilo=vMapa*2600.;float w=1.-smoothstep(.25,1.1,max(fwidth(hilo.x),fwidth(hilo.y)));if(w>0.)c*=1.+w*lana*((rz(floor(hilo))-.5)*.30+(suave2(hilo*vec2(.05,.3))-.5)*.16);
    c=mix(c,tinte(2),p.g);c=mix(c,tinte(15),p.b);c=mix(c,tinte(11),p.r);metal=p.r*.9;
    if(s==10||s==11||s==5&&(m&16)!=0&&dot(c,vec3(1.))>.2){metal=.9;brillo=.55;}
  }
  c*=d.r*1.72;
  float polvo=clamp(d.b*1.1+smoothstep(.55,.05,vCuerpo.y)*.35,0.,1.)*(.35+.6*vAzar.w);c=mix(c,vec3(.115,.078,.044),polvo*.75);brillo*=1.-polvo*.7;metal*=1.-polvo*.6;
}`.replace('FRANJA_',String(FRANJA))
export const listaClips=f=>{const v=(l,o)=>o.map(k=>{const c=l[k];return new T.Vector4(c[0],c[1],c[2],c[3])});return {uClips:{value:v(f.clips.sol,CLIPS)},uAires:{value:v(f.clips.cab,AIRES)}}}
// ---- Estampas ----
// Cada tipo ocupa dos filas: 6 posturas × 16 vistas (8 giros × 2 inclinaciones). La última zona guarda a los caídos.
const CAIDO=-.52
export const PITCH=[.16,.82],GIROS=8,POSTURAS=6
export function estampas(renderer,f,pal,lado){
  const n=NOMBRES.length,cols=GIROS*PITCH.length*POSTURAS/2,filas=n*2+1,w=cols*lado,h=filas*lado
  const rt=new T.WebGLRenderTarget(w,h,{count:2,format:T.RGBAFormat,type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const u={uPaleta:{value:pal},uMasc:{value:mascaras},uTipo:{value:0},uCuadro:{value:0},...f.uniforms}
  const hace=(k)=>material({side:T.DoubleSide,uniforms:{...u,uHuesos:{value:f.huesos[k]},uClip:{value:new T.Vector4()}},
    vertex:TIPO+POSAR+`uniform int uTipo;uniform vec4 uClip;uniform float uCuadro;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;out vec3 vN;
void main(){gl_Position=vec4(2.,2.,2.,1.);if(!lleva(uTipo,.3))return;vec3 p;mat3 g;doblar(uClip,uCuadro,p,g);vN=g*nor.xyz;vQue=ivec2(uTipo,ranura());vAzar=vec4(.2,.5,.3,.3);vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragment:VESTIR+`in vec3 vN;layout(location=1) out vec4 normal2;
void main(){vec3 c;float b,m;vestir(c,b,m);c*=mix(.55,1.,vCuerpo.w)*(1.+m*.4);c=sqrt(clamp(c,0.,1.));salida=vec4(c,1.);normal2=vec4(normalize(vN)*.5+.5,1.);}`})
  const esc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,20)
  const pon=k=>{const g=f.mallas[k+'2']();g.instanceCount=1;const m=new T.Mesh(g,hace(k));m.frustumCulled=false;esc.add(m);return m},sol=pon('sol'),cab=pon('cab'),L=f.clips
  const antes=renderer.getClearColor(new T.Color()).clone(),alfa=renderer.getClearAlpha(),auto=renderer.autoClear
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.autoClear=false
  // No reconstruir las pirámides de las dos texturas por cada una de las vistas.
  for(const t of rt.textures)t.generateMipmaps=false
  const celda=(c,q)=>{rt.viewport.set(c*lado,q*lado,lado,lado);rt.scissor.set(c*lado,q*lado,lado,lado);rt.scissorTest=true;renderer.setRenderTarget(rt)}
  const pose=(nombre,aire,q)=>{sol.material.uniforms.uClip.value.set(...L.sol[nombre]);cab.visible=!!aire;if(aire)cab.material.uniforms.uClip.value.set(...L.cab[aire]);sol.material.uniforms.uCuadro=cab.material.uniforms.uCuadro=u.uCuadro;u.uCuadro.value=q}
  for(const m of [sol,cab])for(const k of ['uTipo','uCuadro'])m.material.uniforms[k]=u[k]
  NOMBRES.forEach((nombre,i)=>{
    const j=esJinete(nombre),sin=!j&&!TIPOS[nombre].lleva.includes(14),R=j?1.62:1.28,cy=j?1.36:1.16
    Object.assign(cam,{left:-R,right:R,top:R,bottom:-R});cam.updateProjectionMatrix();u.uTipo.value=i
    for(let q=0;q<POSTURAS;q++)for(let v=0;v<PITCH.length;v++)for(let g=0;g<GIROS;g++){
      // Posturas: quieto, un paso y el otro, encara, cala la bayoneta y carga el arma
      if(j)pose(...[['jinete','quieto',0],['jinetePaso','paso',4],['jinetePaso','paso',18],['jineteGalope','galope',4],['jineteGalope','galope',13],['jineteGalope','galope',22]][q])
      else if(sin)pose(...[['suelto',0,0],['anda',0,2],['anda',0,14],['ataca',0,20],['ataca',0,0],['ataca',0,10]][q])
      else pose(...[['hombro',0,0],['marcha',0,2],['marcha',0,14],['fuego',0,4],['avance',0,3],['fuego',0,106]][q])
      const a=g/GIROS*Math.PI*2,b=PITCH[v];cam.position.set(Math.sin(a)*Math.cos(b)*8,cy+Math.sin(b)*8,Math.cos(a)*Math.cos(b)*8);cam.up.set(0,1,0);cam.lookAt(0,cy,0);cam.updateMatrixWorld()
      const k=q*PITCH.length*GIROS+v*GIROS+g
      celda(k%cols,i*2+Math.floor(k/cols));renderer.render(esc,cam)
    }
    // Caído, visto desde arriba
    if(i===n-1)for(const t of rt.textures)t.generateMipmaps=true
    pose('cae',0,36);cam.position.set(0,8,CAIDO);cam.up.set(0,0,-1);cam.lookAt(0,0,CAIDO);cam.updateMatrixWorld();celda(i%cols,n*2);renderer.render(esc,cam)
  })
  rt.scissorTest=false;rt.viewport.set(0,0,w,h);renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.setClearColor(antes,alfa)
  for(const m of [sol,cab])m.material.dispose()
  return {rt,cols,filas,color:rt.textures[0],normal:rt.textures[1]}
}
