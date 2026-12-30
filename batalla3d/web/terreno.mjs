// Terreno: 24,6 × 20,5 km con cotas cada 16 m, dibujado por parches con más detalle cerca de la cámara.
import * as T from 'three'
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import {foto,BASE,GLSL,H,PASO,W,X0,Z0,material,uniforms} from './comun.mjs'

export const alturas=new Float32Array(W*H)
export const leer=async(url,aviso)=>{
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status)
  const b=new Uint8Array(await r.arrayBuffer());aviso?.();return b[0]===31&&b[1]===139?gunzipSync(b):b
}
export function altura(x,z){
  const g=Math.min(W-1.001,Math.max(0,(x-X0)/PASO)),h=Math.min(H-1.001,Math.max(0,(z-Z0)/PASO)),i=g|0,j=h|0,u=g-i,v=h-j,k=j*W+i,a=alturas
  return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+W]*(1-u)+a[k+W+1]*u)*v
}
function descifrar(raw){
  const n=W*H,paso=k=>(raw[k]|raw[k+n]<<8)<<16>>16
  for(let j=0,k=0,primero=0;j<H;j++){
    let v=primero+=paso(k);alturas[k++]=v*.05+400-BASE
    for(let i=1;i<W;i++){v+=paso(k);alturas[k++]=v*.05+400-BASE}
  }
}
function normales(){
  const n=new Uint8Array(W*H*4)
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
    const a=alturas[i?k-1:k],b=alturas[i<W-1?k+1:k],c=alturas[j?k-W:k],d=alturas[j<H-1?k+W:k]
    const x=(a-b)/(2*PASO),z=(c-d)/(2*PASO),l=1/Math.hypot(x,1,z)
    n[k*4]=(x*l*.5+.5)*255;n[k*4+1]=(z*l*.5+.5)*255;n[k*4+2]=255;n[k*4+3]=255
  }
  return n
}
const textura=(datos,w,h,formato,tipo,filtro)=>{
  const t=new T.DataTexture(datos,w,h,formato,tipo);t.minFilter=t.magFilter=filtro;t.needsUpdate=true;return t
}
const LADO=32
function rejilla(){
  const g=new T.BufferGeometry(),p=[],ix=[]
  for(let j=0;j<=LADO;j++)for(let i=0;i<=LADO;i++)p.push(i,0,j)
  for(let j=0;j<LADO;j++)for(let i=0;i<LADO;i++){const a=j*(LADO+1)+i,b=a+1,c=a+LADO+1,d=c+1;(i+j)%2?ix.push(a,c,b,b,c,d):ix.push(a,c,d,a,d,b)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g
}
// Grano del suelo de cerca: hierba, terrones y surcos, sin repetición visible.
function grano(){
  const n=256,d=new Uint8Array(n*n*4)
  let s=1813;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32
  const capas=[4,16,64].map(k=>Float32Array.from({length:k*k},r))
  const v=(a,k,x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,w=y-j;u=u*u*(3-2*u);w=w*w*(3-2*w);const q=(i,j)=>a[(j%k)*k+i%k];return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w}
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
    d[k++]=255*(.35*v(capas[1],16,i/16,j/16)+.35*v(capas[2],64,i/4,j/4)+.3*r())
    d[k++]=255*v(capas[0],4,i/64,j/64);d[k++]=255*(.5*v(capas[2],64,i/4,j/4)+.5*r());d[k++]=255
  }
  const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
export async function terreno(world,base,mapa,avance){
  const {scene,renderer,ligero}=world
  const suelos=['prado','paja','barro'].flatMap(n=>[n,n+'-n']).map(n=>foto(base+'figuras/suelo-'+n+'.webp',{rep:true,nitida:ligero?2:8,avance}))
  const [crudo,lejos,general,...tierra]=await Promise.all([leer(base+'relieve.bin',avance),leer(base+'horizonte.bin',avance),imagen(base+'suelo.webp',renderer,avance),...suelos])
  descifrar(crudo)
  uniforms.uAlt.value=textura(alturas,W,H,T.RedFormat,T.FloatType,T.NearestFilter)
  uniforms.uNor.value=textura(normales(),W,H,T.RGBAFormat,T.UnsignedByteType,T.LinearFilter)
  sombra(world)
  const g=rejilla(),gr=grano()
  const mat=(tex,fina)=>material({uniforms:{uMapa:{value:tex},uGrano:{value:gr},uPisado:world.pisado,uPrado:{value:tierra[0]},uPradoN:{value:tierra[1]},uPaja:{value:tierra[2]},uPajaN:{value:tierra[3]},uBarro:{value:tierra[4]},uBarroN:{value:tierra[5]},uMarco:{value:new T.Vector4()},uRango:{value:900}},defines:{DETALLE:fina?1:0},
    vertex:GLSL.alt+`
in vec4 parche; // x, z, metros por cuadro, nivel
uniform float uRango;uniform vec3 uCam;
out vec3 vP;
void main(){
  vec2 q=position.xz,p=parche.xy+q*parche.z;
  float d=distance(vec3(p.x,alt(p),p.y),uCam),r=uRango*exp2(parche.w);
  float k=clamp((d/r-.72)/.24,0.,1.);
  q-=fract(q*.5)*2.*k;p=parche.xy+q*parche.z;
  vP=vec3(p.x,alt(p),p.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,
    fragment:GLSL.luz+GLSL.azar+`
uniform sampler2D uMapa,uGrano,uNor,uPisado,uPrado,uPradoN,uPaja,uPajaN,uBarro,uBarroN;uniform vec4 uMarco;
// Dos tamaños de la misma foto, girados, para que no se vea la repetición.
vec3 dos(sampler2D s,vec2 p){return mix(texture(s,p*.36).rgb,texture(s,mat2(.8,.6,-.6,.8)*p*.103).rgb,.42);}
in vec3 vP;
void main(){
  vec2 u=(vP.xz-uMarco.xy)/uMarco.zw;
  vec3 c=texture(uMapa,u).rgb;
  float d=distance(vP,uCam),oc;
  vec4 nn=texture(uNor,(vP.xz-vec2(${X0}.,${Z0}.)+8.)/vec2(${W*PASO}.,${H*PASO}.));
  vec3 n;n.xz=nn.xy*2.-1.;n.y=sqrt(max(0.,1.-dot(n.xz,n.xz)));
  // Cerca, el grano sustituye al detalle que el vuelo ya no tiene.
  float k=1.-smoothstep(60.,700.,d);
  if(k>0.){
    c=mix(c,texture(uMapa,u,3.2).rgb,.62*(1.-smoothstep(120.,900.,d)));
    vec3 a=texture(uGrano,vP.xz*.11).rgb,b=texture(uGrano,vP.xz*.017+.37).rgb;
    float m=(a.r-.5)*1.1*(1.-smoothstep(20.,160.,d))+(b.r-.5)*.8;
    vec2 veta=vec2(vP.x*.42+vP.z*.21,vP.z*.22-vP.x*.12);
    float hierba=ruido(veta*.58)*.6+ruido(veta*1.35)*.4;
    float surco=sin(veta.x*10.+2.*b.g+hierba)*.07*(1.-smoothstep(20.,95.,d));
    c*=1.+(m*.60+(hierba-.5)*.51*(1.-smoothstep(40.,190.,d))+surco)*k;
    c=mix(c,c*vec3(.93,1.05,.86),(b.g-.5)*k);
    n.xz+=(vec2(a.r,a.b)-.5)*.5*k*(1.-smoothstep(15.,120.,d));n=normalize(n);
  }
  float oro=smoothstep(-.02,.05,c.r-c.g);
  c=lineal(c);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.96);
  float q=1.-smoothstep(45.,240.,d);oc=1.;
  if(q>0.){
    float pi=smoothstep(.12,.62,texture(uPisado,(vP.xz-vec2(${X0}.,${Z0}.))/vec2(${(W-1)*PASO}.,${(H-1)*PASO}.)).r+(ruido(vP.xz*.9)-.5)*.5);
    vec3 a=lineal(dos(uPrado,vP.xz))/vec3(.19,.16,.075),b=lineal(dos(uPaja,vP.xz))/vec3(.40,.30,.20),e=lineal(dos(uBarro,vP.xz))/vec3(.077,.059,.038);
    vec3 na=dos(uPradoN,vP.xz),nb=dos(uPajaN,vP.xz),ne=dos(uBarroN,vP.xz);
    float l=dot(c,vec3(.3,.6,.1));
    vec3 pasto=mix(c*dot(a,vec3(.3,.6,.1)),l*a*vec3(.80,1.10,.46),.55)*mix(1.,.62,smoothstep(.10,.34,l)),rastro=mix(c*dot(b,vec3(.3,.6,.1)),l*b*vec3(1.18,.98,.58),.5)*.8,barro=e*mix(vec3(.150,.112,.070),vec3(.21,.165,.105),ruido(vP.xz*.21));
    vec3 z=mix(mix(pasto,rastro,oro),barro,pi),m=mix(mix(na,nb,oro),ne,pi);
    c=mix(c,z,q);n.xz+=(m.xy*2.-1.)*vec2(1.,-1.)*.85*q;n=normalize(n);oc=mix(1.,.45+.55*m.z,q);
  }
  // A media distancia siguen viéndose las matas: la misma foto, a mayor tamaño, da cuerpo al vuelo.
  float w=smoothstep(35.,110.,d)*(1.-smoothstep(900.,2600.,d));
  if(w>0.){
    vec2 e=mat2(.8,.6,-.6,.8)*vP.xz;
    vec3 a=mix(texture(uPrado,vP.xz*.057).rgb*.5+texture(uPrado,e*.0171).rgb*.5,texture(uPaja,vP.xz*.049).rgb*.5+texture(uPaja,e*.0153).rgb*.5,oro);
    float l=dot(lineal(a),vec3(.3,.6,.1))/mix(.135,.31,oro),g=ruido(vP.xz*.09)*.5+ruido(e*.031)*.5;
    c*=mix(1.,clamp(.35+.65*l,.4,1.8)*(.80+.40*g),w);
    vec3 na=mix(texture(uPradoN,vP.xz*.057).xyz,texture(uPajaN,vP.xz*.049).xyz,oro);n.xz+=(na.xy*2.-1.)*vec2(1.,-1.)*.7*w;n=normalize(n);
  }
  float tierra=ruido(vP.xz*.012+.5*ruido(vP.xz*.035));
  c*=mix(vec3(.69,.71,.64),vec3(.94,.95,.92),tierra);
  // Moderar las zonas casi negras y los claros del negativo aéreo.
  c=mix(c,vec3(.16,.18,.092),(.34*(1.-smoothstep(.035,.18,c.g))+.15*smoothstep(.33,.51,c.g))*(1.-smoothstep(600.,1800.,d)));
  // Los claros del vuelo, hechos con película en blanco, pasan a rastrojo y pasto seco de junio.
  float lu=dot(c,vec3(.3,.6,.1)),alto=.15+.38*max(0.,lu-.15);
  if(lu>.15)c=mix(c*alto/lu,alto*vec3(1.30,1.02,.50),.42*smoothstep(.15,.36,lu));
  c*=mix(.72,1.,smoothstep(.82,1.,n.y));
  float nube=smoothstep(.35,.75,ruido(vP.xz*.00042+uReloj*vec2(.004,-.002))*.65+ruido(vP.xz*.0013+uReloj*vec2(.008,-.004))*.35);
  c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.84);
  c*=oc;c=iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(vP)*mix(1.,mix(.74,.47,smoothstep(80.,900.,d)),nube));
  salida=vec4(revelar(aire(c,vP)),1.);
}`})
  // Una malla por tesela de 4.096 m, para que cada una use su imagen.
  const teselas=[],NX=6,NZ=5,L=4096
  const grande=L*NX,alto=L*NZ
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    const ig=new T.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position)
    const a=new T.InstancedBufferAttribute(new Float32Array(4*340),4);a.setUsage(T.DynamicDrawUsage);ig.setAttribute('parche',a);ig.instanceCount=0
    const m=new T.Mesh(ig,mat(general,false));m.frustumCulled=false;m.material.uniforms.uMarco.value.set(X0,Z0,grande,alto)
    scene.add(m)
    let lo=1e9,hi=-1e9;for(let b=j*256;b<=j*256+256;b+=2)for(let c=i*256;c<=i*256+256;c+=2){const v=alturas[b*W+c];if(v<lo)lo=v;if(v>hi)hi=v}
    teselas.push({i,j,m,lo,hi,fina:mapa.finas.some(f=>f[0]===i&&f[1]===j),estado:0,uso:0,cx:X0+i*L+L/2,cz:Z0+j*L+L/2})
  }
  scene.add(horizonte(lejos))
  const caja=new T.Box3(),tronco=new T.Frustum(),pm=new T.Matrix4()
  const cupo=ligero?3:9
  function actualizar(camera){
    const R=ligero?520:world.realismo?1150:820,c=camera.position
    pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);tronco.setFromProjectionMatrix(pm)
    let total=0
    for(const t of teselas){
      const a=t.m.geometry.attributes.parche;let n=0
      t.m.material.uniforms.uRango.value=R
      const baja=(x,z,s,nivel)=>{
        caja.min.set(x,t.lo-2,z);caja.max.set(x+s,t.hi+2,z+s)
        const d=caja.distanceToPoint(c)
        if(nivel&&d<R*2**(nivel-1)){s/=2;nivel--;baja(x,z,s,nivel);baja(x+s,z,s,nivel);baja(x,z+s,s,nivel);baja(x+s,z+s,s,nivel);return}
        if(!tronco.intersectsBox(caja)||n>=340)return
        a.setXYZW(n++,x,z,s/LADO,nivel)
      }
      baja(X0+t.i*L,Z0+t.j*L,L,3)
      t.m.geometry.instanceCount=n;t.m.visible=n>0;a.needsUpdate=true;total+=n
      caja.min.set(t.cx-L/2,t.lo,t.cz-L/2);caja.max.set(t.cx+L/2,t.hi,t.cz+L/2)
      t.d=caja.distanceToPoint(c)+(n?0:6000)
    }
    // Imagen fina solo en las teselas cercanas que se están viendo.
    const quiere=teselas.filter(t=>t.fina&&t.d<(ligero?1600:4200)).sort((a,b)=>a.d-b.d).slice(0,cupo)
    for(const t of quiere)if(t.estado===0){
      t.estado=1
      imagen(base+`suelo-${t.i}-${t.j}.webp`,renderer).then(x=>{
        t.tex=x;t.estado=2;const v=t.m.material;t.m.material=mat(x,true);t.m.material.uniforms.uMarco.value.set(X0+t.i*L,Z0+t.j*L,L,L);v.dispose();world.pedir?.()
      },()=>{t.estado=0;t.fina=false})
    }
    const vivas=teselas.filter(t=>t.estado===2)
    if(vivas.length>cupo+2){
      const t=vivas.sort((a,b)=>b.d-a.d)[0]
      if(!quiere.includes(t)){t.m.material.dispose();t.tex.dispose();t.tex=null;t.m.material=mat(general,false);t.m.material.uniforms.uMarco.value.set(X0,Z0,grande,alto);t.estado=0}
    }
    return total
  }
  const pendientes=()=>teselas.some(t=>t.estado===1)
  return {actualizar,pendientes,general}
}
export function imagen(url,renderer,aviso){
  return new Promise((si,no)=>new T.ImageBitmapLoader().setOptions({imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}).load(url,b=>{
    const t=new T.Texture(b);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true
    // La copia de la memoria principal se suelta en cuanto llega a la tarjeta gráfica.
    t.onUpdate=()=>{t.onUpdate=null;setTimeout(()=>b.close?.(),0)}
    aviso?.();si(t)
  },undefined,no))
}
// Montes del horizonte, hasta 64 km: Gorbeia, Aizkorri, Montes de Vitoria, Toloño.
function horizonte(raw){
  const n=257,h=new Uint16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+n*n*2)),p=new Float32Array(n*n*3),ix=[]
  const ax=X0,bx=X0+(W-1)*PASO,az=Z0,bz=Z0+(H-1)*PASO
  const borde=(v,a,b)=>Math.abs(v-a)<250?a:Math.abs(v-b)<250?b:v
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    let x=(i-128)*500-4000,z=(j-128)*500+1000
    const X=borde(x,ax,bx),Z=borde(z,az,bz),dentro=X>=ax&&X<=bx&&Z>=az&&Z<=bz
    // En la costura toma la cota del terreno fino, algo más baja, para no asomar por delante.
    p[k*3]=X;p[k*3+1]=dentro?altura(X,Z)-(X===ax||X===bx||Z===az||Z===bz?3:60):h[k]-BASE;p[k*3+2]=Z
    if(i<n-1&&j<n-1){
      const u=x+500,v=z+500
      if(borde(x,ax,bx)>=ax&&borde(u,ax,bx)<=bx&&borde(z,az,bz)>=az&&borde(v,az,bz)<=bz)continue
      ix.push(k,k+n,k+1,k+1,k+n,k+n+1)
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
  const m=new T.Mesh(g,material({vertex:`out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragment:GLSL.luz+GLSL.azar+`in vec3 vP,vN;void main(){
    vec3 n=normalize(vN);float r=ruido(vP.xz*.004)*.6+ruido(vP.xz*.013)*.4,m=smoothstep(60.,260.,vP.y+r*120.);
    vec3 campo=mix(vec3(.30,.29,.13),vec3(.19,.25,.09),smoothstep(.35,.6,ruido(vP.xz*.0021)*.5+r*.5));
    vec3 c=mix(campo,mix(vec3(.05,.085,.03),vec3(.12,.15,.06),r),max(m,1.-smoothstep(.9,.97,n.y)));
    c=mix(c,vec3(.34,.33,.29),smoothstep(500.,900.,vP.y)*.6);
    salida=vec4(revelar(aire(iluminar(c,n,1.),vP)),1.);}`}))
  m.frustumCulled=false;return m
}
// Sombra que echan los montes: se rehace solo cuando el sol se mueve.
let pase
function sombra(world){
  const rt=new T.WebGLRenderTarget(768,640,{format:T.RGBAFormat,type:T.UnsignedByteType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const m=material({depthTest:false,depthWrite:false,vertex:`out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragment:GLSL.alt+`in vec2 u;uniform vec3 uSol;
void main(){
  vec2 p=ORI+u*vec2(${(W-1)*PASO}.,${(H-1)*PASO}.);
  float y=alt(p)+2.,s=1.,t=24.;vec2 d=normalize(uSol.xz+1e-5);float tg=uSol.y/max(length(uSol.xz),.02);
  for(int i=0;i<44;i++){
    vec2 q=p+d*t;float h=y+t*tg-alt(q);
    s=min(s,.5+h/(t*.022+3.));if(s<=0.)break;t*=1.13;
  }
  salida=vec4(vec3(smoothstep(0.,1.,s)*smoothstep(-.02,.03,uSol.y)),1.);
}`})
  const esc=new T.Scene(),cam=new T.Camera(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;esc.add(q)
  uniforms.uSombra.value=rt.texture
  const previa=new T.Vector3(9,9,9)
  pase=()=>{
    if(previa.distanceTo(uniforms.uSol.value)<.006)return
    previa.copy(uniforms.uSol.value)
    const u=m.uniforms;delete u.uSombra // no puede leerse a sí misma
    world.renderer.setRenderTarget(rt);world.renderer.render(esc,cam);world.renderer.setRenderTarget(null)
  }
}
export const sombrear=()=>pase?.()
