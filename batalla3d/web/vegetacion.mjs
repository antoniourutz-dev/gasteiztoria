// Arbolado del vuelo de 1956 y mieses de junio alrededor de la cámara.
import * as T from 'three'
import {foto,GLSL,X0,Z0,material} from './comun.mjs'
import {leer} from './terreno.mjs'
const INCL=[.05,.6,1.25],ESPECIES=4
function copas(renderer,lado){
  let s=99;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32
  const hechas=[]
  for(let e=0;e<ESPECIES;e++){
    // Quejigo, encina, chopo y espino
    const p=[],n=[],c=[],alto=[1,.8,1,.55][e]
    // Hoja: dos triángulos cruzados que toman la luz de su rama.
    const hoja3=(x,y,z,k,v,o)=>{for(let t=0;t<2;t++){const a=r()*6.283,b=r()*3.14,X=[Math.cos(a)*k,Math.sin(b)*k,Math.sin(a)*k],Y=[-Math.sin(a)*k*Math.cos(b),k*Math.cos(b)+k*.3,Math.cos(a)*k*Math.sin(b)]
      for(const [g,h] of [[-1,-.7],[1,-.7],[0,1.1]]){p.push(x+X[0]*g+Y[0]*h,y+X[1]*g+Y[1]*h,z+X[2]*g+Y[2]*h);n.push(v[0],v[1]+.15,v[2]);c.push(o,o,o)}}}
    // La copa es un conjunto de ramas: cada una, un racimo de hojas con su propia luz y huecos entre ellas.
    const ramas=e===2?26:e===3?13:21,hojas=e===2?110:e===3?130:190
    for(let q=0;q<ramas;q++){
      const u=(q+.5)/ramas,a=q*2.399+r()*.7,h=e===2?.1+u*.86:e===3?.12+u*.34:.36+u*.5
      const m=e===2?.075*Math.sin(Math.PI*Math.min(1,u*.8+.16)):(e===3?.24:e===1?.29:.27)*Math.sqrt(Math.max(.03,1-Math.pow((u-.38)/.68,2))),d=m*(.55+r()*.5)
      const cx=Math.cos(a)*d,cz=Math.sin(a)*d,cy=h*(e===1?.84:1)+(r()-.5)*.05,R=(e===2?.055:e===3?.11:.125)*(.72+r()*.55),sombra=.62+.38*u
      for(let i=0;i<hojas;i++){
        const f=r()*6.283,w=r()*2-1,l=Math.sqrt(1-w*w),k=R*Math.pow(r(),.36),v=[Math.cos(f)*l,w,Math.sin(f)*l]
        hoja3(cx+v[0]*k,cy+v[1]*k*.78,cz+v[2]*k,(.007+r()*.008)*(e===2?.75:1),v,(.55+r()*.6)*sombra*(.45+.55*k/R)*(.72+.28*(w*.5+.5)))
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    const tr=new T.CylinderGeometry(.018,.03,.5,6).toNonIndexed();tr.translate(0,.25,0);hechas.push([g,tr,alto])
  }
  const rt=new T.WebGLRenderTarget(lado*INCL.length,lado*ESPECIES,{count:2,format:T.RGBAFormat,type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const frag=`in vec3 vN,vC;layout(location=1) out vec4 otra;void main(){salida=vec4(vC,1.);otra=vec4(normalize(vN)*.5+.5,1.);}`
  const hoja=k=>material({side:T.DoubleSide,uniforms:{uK:{value:new T.Vector3(...k)}},vertex:`in vec3 color;uniform vec3 uK;out vec3 vN,vC;void main(){vN=normal;vC=uK*color;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragment:frag})
  const palo=material({vertex:`out vec3 vN,vC;void main(){vN=normal;vC=vec3(.30,.24,.18);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragment:frag})
  const cam=new T.OrthographicCamera(-.55,.55,.55,-.55,.1,10),a0=renderer.getClearColor(new T.Color()).clone(),al=renderer.getClearAlpha(),au=renderer.autoClear
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.autoClear=false
  const tonos=[[.47,.54,.29],[.34,.42,.27],[.48,.58,.31],[.44,.50,.29]]
  hechas.forEach(([g,t],e)=>INCL.forEach((b,i)=>{
    const esc=new T.Scene(),m=new T.Mesh(g,hoja(tonos[e])),q=new T.Mesh(t,palo);m.frustumCulled=q.frustumCulled=false;esc.add(m,q)
    cam.position.set(0,.5+Math.sin(b)*4,Math.cos(b)*4);cam.lookAt(0,.5,0);cam.updateMatrixWorld()
    rt.viewport.set(i*lado,e*lado,lado,lado);rt.scissor.set(i*lado,e*lado,lado,lado);rt.scissorTest=true;renderer.setRenderTarget(rt);renderer.render(esc,cam);m.material.dispose()
  }))
  rt.scissorTest=false;renderer.setRenderTarget(null);renderer.autoClear=au;renderer.setClearColor(a0,al)
  for(const [g,t] of hechas){g.dispose();t.dispose()}
  return rt
}
export async function arboles(world,base,avance){
  const {scene,renderer,ligero}=world,b=await leer(base+'arboles.bin',avance),n=world.mapa.arboles,rt=copas(renderer,ligero?128:256)
  const at=c=>{const o=c*n*2,a=new Float32Array(n);let v=0;for(let i=0;i<n;i++){v+=(b[o+i]|b[o+n+i]<<8)<<16>>16;v&=65535;a[i]=v/2}return a}
  const x=at(0),z=at(1),tono=b.subarray(n*4,n*5)
  // Por casillas de 1 km, para enviar solo lo que se ve.
  const casillas=new Map();let s=5;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32
  const datos=new Float32Array(n*4),lista=Array.from({length:n},(_,i)=>[Math.floor(x[i]/1024)+64*Math.floor(z[i]/1024),i]).sort((a,b)=>a[0]-b[0])
  // Descartar árboles del vuelo que, al restituir el cauce, caerían dentro del agua.
  const cauce=new Set(),celda=(x,z)=>Math.floor(x/5)+65536*Math.floor(z/5)
  for(let i=1;i<world.mapa.rio.length;i++){
    const [ax,az]=world.mapa.rio[i-1],[bx,bz]=world.mapa.rio[i]
    const pasos=Math.ceil(Math.hypot(ax-bx,az-bz)/4)
    for(let j=0;j<pasos;j++){
      const id=celda(ax+(bx-ax)*j/pasos,az+(bz-az)*j/pasos)
      for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++)if(u*u+v*v<=34)cauce.add(id+u+65536*v)
    }
  }
  lista.filter(([,i])=>!cauce.has(celda(x[i]+X0,z[i]+Z0))).forEach(([c,i],k)=>{
    const oscuro=tono[i]/88,u=r(),e=u<.5?0:u<.72?1:u<.80?2:3,h=e===2?11+r()*8:e===3?2.2+r()*2.5:5+r()*6*(1.15-oscuro*.4)
    datos.set([x[i]+X0,z[i]+Z0,h,e+r()*.99],k*4);const q=casillas.get(c);q?q.n++:casillas.set(c,{k,n:1,x:(c%64+.5)*1024+X0,z:(Math.floor(c/64)+.5)*1024+Z0})
  })
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3])
  const a=new T.InstancedBufferAttribute(new Float32Array(datos.length),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',a);g.instanceCount=0
  const m=new T.Mesh(g,material({side:T.DoubleSide,alphaToCoverage:!ligero,uniforms:{uC:{value:rt.textures[0]},uN:{value:rt.textures[1]}},vertex:GLSL.alt+GLSL.azar+`in vec4 iA;uniform vec3 uCam;uniform float uReloj;out vec2 vU;out vec3 vP;flat out mat3 vB;flat out vec2 vK;
void main(){float y=alt(iA.xy),R=iA.z*1.1;vec3 o=vec3(iA.x,y+iA.z*.5,iA.y),v=uCam-o;float d=length(v);v/=d;
  float el=asin(clamp(v.y,-1.,1.));int i=el<.32?0:el<.92?1:2;float e=floor(iA.w);
  vec3 der=normalize(vec3(v.z,0.,-v.x)+1e-5),arr=normalize(cross(v,der));if(i==0)arr=vec3(0.,1.,0.);
  float gira=fract(iA.w)>.5?-1.:1.;
  vU=(vec2(float(i),e)+vec2(position.x*gira+.5,position.y)*.98+.01)/vec2(${INCL.length}.,${ESPECIES}.);
  vP=o+der*(position.x*R+(i==0?position.y*position.y*sin(uReloj*1.3+iA.x)*.02*R:0.))+arr*(position.y-.5)*R;
  vec3 zz=normalize(vec3(v.x,0.,v.z));vB=mat3(der*gira,vec3(0.,1.,0.),zz);vK=vec2(.8+.4*fract(iA.w*7.3),smoothstep(300.,1500.,d));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(d<R*.7)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragment:GLSL.luz+`uniform sampler2D uC,uN;in vec2 vU;in vec3 vP;flat in mat3 vB;flat in vec2 vK;void main(){vec4 c=texture(uC,vU,-.5);if(c.a<mix(.42,.25,vK.y))discard;
  vec3 n=normalize(vB*(texture(uN,vU).xyz/c.a*2.-1.)+vec3(0.,.25,0.));vec3 k=lineal(c.rgb/c.a)*vK.x;float s=sombraTerreno(vP.xz);
  k=k*1.35;k=iluminar(k,n,s)+k*uCielo*.35+k*uLuz*s*.35*pow(max(dot(normalize(vP-uCam),uSol),0.),3.);salida=vec4(revelar(aire(k,vP)),${ligero?'1.':'clamp((c.a-.35)*2.2+.4,0.,1.)'});}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m)
  const tronco=new T.Frustum(),pm=new T.Matrix4(),esf=new T.Sphere()
  world.cadaCuadro.push(()=>{
    const cam=world.camera,R=ligero?3200:world.realismo?14000:8000;pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);tronco.setFromProjectionMatrix(pm)
    let k=0
    for(const c of casillas.values()){
      const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);if(d>R)continue
      esf.center.set(c.x,cam.position.y*.0+60,c.z);esf.radius=900;if(!tronco.intersectsSphere(esf))continue
      const q=d>R*.55?Math.ceil(c.n*.5):c.n;a.array.set(datos.subarray(c.k*4,(c.k+q)*4),k*4);k+=q
    }
    g.instanceCount=k;a.clearUpdateRanges();a.addUpdateRange(0,k*4);a.needsUpdate=true;m.visible=k>0;world.arbolesVistos=k
  })
}
// Donde hubo caminos, carros o combate no queda mies en pie.
export function pisar(world){
  const w=world.ligero?1024:2048,h=w*5/6,k=w/24576,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d')
  const X=v=>(v-X0)*k,Z=v=>(v-Z0)*k
  x.fillStyle='#000';x.fillRect(0,0,w,h);x.lineCap=x.lineJoin='round'
  const via=(p,m)=>{x.lineWidth=Math.max(1,m*k);x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));x.stroke()}
  x.strokeStyle='#fff';for(const p of Object.values(world.mapa.caminos))via(p,15)
  x.fillStyle='rgba(255,255,255,.5)';for(const [px,pz] of world.convoy)x.fillRect(X(px)-.8,Z(pz)-.8,1.6,1.6)
  x.fillStyle='rgba(255,255,255,.34)';const d=world.caidos;for(let i=0;i<d.length;i+=4){x.beginPath();x.arc(X(d[i]),Z(d[i+1]),18*k,0,7);x.fill()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;world.pisado.value=t
}
// Trigo y hierba: láminas tupidas junto a la cámara y más abiertas hasta los setenta metros.
export async function mieses(world,general,base,avance){
  const {scene,ligero}=world,t=await foto(base+'figuras/mieses.webp',{avance})
  const capa=(L,PASO,ancho,desde,hasta)=>{
    const g=new T.InstancedBufferGeometry(),p=[],uv=[],ix=[];[0,1.05,2.1].forEach((a,i)=>{const u=Math.cos(a)*ancho,w=Math.sin(a)*ancho;p.push(-u,0,-w,u,0,w,u,1,w,-u,1,-w);uv.push(0,0,1,0,1,1,0,1);ix.push(...[0,1,2,0,2,3].map(v=>v+i*4))})
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.instanceCount=L*L
    const m=new T.Mesh(g,material({side:T.DoubleSide,alphaToCoverage:!ligero,uniforms:{uMapa:{value:general},uTex:{value:t},uPisado:world.pisado},vertex:GLSL.alt+GLSL.azar+`uniform sampler2D uMapa,uPisado;uniform vec3 uCam;uniform float uReloj;out vec2 vU;out vec3 vP,vC;out vec2 vK;
vec3 lineal2(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
void main(){float n=float(gl_InstanceID);vec2 c=vec2(mod(n,${L}.),floor(n/${L}.))-${L/2}.;vec2 k=floor(uCam.xz/${PASO})+c;vec2 q=(k+vec2(azar2(k),azar2(k+77.3)))*${PASO};
  float d=distance(q,uCam.xz),R=${(L*PASO/2).toFixed(1)};gl_Position=vec4(2.,2.,2.,1.);float y=alt(q);if(d>R||d<${desde.toFixed(1)}*azar2(k+3.7)||uCam.y-y>70.)return;
  vec3 col=textureLod(uMapa,(q-ORI)/vec2(24576.,20480.),0.).rgb;float se=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)),oro=smoothstep(-.02,.05,col.r-col.g);
  float pi=textureLod(uPisado,(q-ORI)/vec2(24576.,20480.),0.).r;
  if(se<.14||pi>.2+.5*azar2(k+9.1))return;float az=azar2(k+31.7);bool trigo=oro>.5;
  float h=(trigo?.92+.16*az:.62+.40*az)*(1.-smoothstep(R*.72,R,d))*(1.-.6*smoothstep(.0,.6,pi));if(!trigo&&az<.10)return;
  float a=az*6.28,ca=cos(a),sa=sin(a);vec3 b=vec3(position.x*ca-position.z*sa,position.y*h,position.x*sa+position.z*ca);
  vec2 tumba=(vec2(azar2(k+5.1),azar2(k+6.3))-.5)*.34*h;b.xz+=tumba*position.y*position.y;
  float w=(sin(uReloj*1.7+q.x*.11+q.y*.07)+.5*sin(uReloj*3.1+q.x*.31))*.075*position.y*position.y*h;b.xz+=vec2(w,w*.5);
  // Quien mira aparta las matas que tiene encima.
  vec2 lejos=q-uCam.xz;float cerca=1.-smoothstep(.5,1.5,length(lejos));b.xz+=normalize(lejos+1e-4)*cerca*position.y*.5;b.y*=1.-.62*cerca;
  vP=vec3(q.x,y-.03,q.y)+b;float ce=(trigo?0.:2.)+step(.5,azar2(k+12.9));
  vU=vec2((ce+mix(.015,.985,uv.x))*.25,1.-uv.y*(trigo?.985:.55));vK=vec2(uv.y,trigo?1.:0.);
  vec3 tono=lineal2(col);tono/=max(dot(tono,vec3(.3,.6,.1)),.02);vC=mix(vec3(1.),clamp(tono,vec3(.3),vec3(1.8)),trigo?.35:.6)*(.78+.44*azar2(floor(q*.11)))*(trigo?vec3(.555,.54,.50):vec3(1.15,1.08,.85));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragment:GLSL.luz+`uniform sampler2D uTex;in vec2 vU,vK;in vec3 vP,vC;void main(){
  vec4 t=texture(uTex,vU);vec2 dx=dFdx(vU)*2048.,dy=dFdy(vU)*512.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
  float a=t.a*(1.+lod*.42);a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.3)discard;
  float s=sombraTerreno(vP.xz)*sombraLocal(vP),mu=max(dot(normalize(vP-uCam),uSol),0.);
  vec3 c=lineal(t.rgb)*vC*mix(.30,1.,smoothstep(.0,.75,vK.x));
  c=iluminar(c,normalize(vec3(.35*sin(vP.x*6.),1.,.35*cos(vP.z*5.))),s)+c*uLuz*s*(.10+.55*pow(mu,4.))*vK.x;
  salida=vec4(revelar(aire(c,vP)),a);}`}))
    m.frustumCulled=false;scene.add(m)
    world.cadaCuadro.push(()=>{m.visible=world.alturaCam<hasta})
  }
  if(ligero)capa(74,1.1,.72,0,60)
  else{capa(120,.92,.86,9,70);capa(74,.33,.40,0,16)}
}
