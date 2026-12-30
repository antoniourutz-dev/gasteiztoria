// Arbolado del vuelo de 1956 y mieses de junio alrededor de la cámara.
import * as T from 'three'
import {foto,GLSL,X0,Z0,material} from './comun.mjs'
import {leer} from './terreno.mjs'
const VISTAS=6,ESPECIES=4 // quejigo, encina, chopo y espino, fotografiados desde cuatro lados, en alto y casi desde arriba
export async function arboles(world,base,avance){
  const {scene,ligero}=world,[b,color,normal]=await Promise.all([leer(base+'arboles.bin',avance),foto(base+'figuras/arboles.webp',{alfa:true,avance}),foto(base+'figuras/arboles-n.webp',{avance})]),n=world.mapa.arboles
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
  const m=new T.Mesh(g,material({side:T.DoubleSide,alphaToCoverage:!ligero,uniforms:{uC:{value:color},uN:{value:normal}},vertex:GLSL.alt+GLSL.azar+`in vec4 iA;uniform vec3 uCam;uniform vec4 uClaro;uniform float uReloj;out vec2 vU;out vec3 vP;flat out mat3 vB;flat out vec2 vK;
void main(){float y=alt(iA.xy),R=iA.z*1.1;vec3 o=vec3(iA.x,y+iA.z*.5,iA.y),v=uCam-o;float d=length(v);v/=d;
  float el=asin(clamp(v.y,-1.,1.));int i=el<.32?int(fract(iA.w*31.7)*4.):el<.92?4:5;float e=floor(iA.w),an=1.;if(e==2.){e=0.;an=.5;} // el chopo: copa estrecha y tupida desde abajo
  vec3 der=normalize(vec3(v.z,0.,-v.x)+1e-5),arr=normalize(cross(v,der));if(i<4)arr=vec3(0.,1.,0.);
  float gira=fract(iA.w)>.5?-1.:1.;
  vU=(vec2(float(i),e)+vec2(position.x*gira+.5,1.-position.y)*.98+.01)/vec2(${VISTAS}.,${ESPECIES}.);
  vP=o+der*(position.x*R*an+(i<4?position.y*position.y*sin(uReloj*1.3+iA.x)*.02*R:0.))+arr*(position.y-.5)*R;
  vec3 zz=normalize(vec3(v.x,0.,v.z));vB=mat3(der*gira,vec3(0.,1.,0.),zz);vK=vec2(.8+.4*fract(iA.w*7.3),smoothstep(300.,1500.,d));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(d<R*.7||distance(iA.xy,uClaro.xy)<uClaro.z+R*.5)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragment:GLSL.luz+`uniform sampler2D uC,uN;in vec2 vU;in vec3 vP;flat in mat3 vB;flat in vec2 vK;void main(){
  vec4 c=texture(uC,vU);vec2 t=vec2(textureSize(uC,0)),dx=dFdx(vU)*t,dy=dFdy(vU)*t;float lod=clamp(.5*log2(max(dot(dx,dx),dot(dy,dy))),0.,7.);
  float a=c.a*(1.+lod*.28);a=clamp((a-.45)/max(fwidth(a),.1)+.5,0.,1.);if(a<.35)discard;
  vec3 m=texture(uN,vU).rgb;m.xy=m.xy*2.-1.;vec3 n=normalize(vB*vec3(m.xy,sqrt(max(.04,1.-dot(m.xy,m.xy))))+vec3(0.,.12,0.));
  // El árbol se cubre a sí mismo: la luz entra por la copa y se pierde hacia dentro.
  float oc=m.z*m.z*1.25+.12,s=sombraTerreno(vP.xz)*smoothstep(.10,.62,m.z+.25*dot(n,uSol));vec3 k=lineal(c.rgb)*vK.x*1.02;float hoja=smoothstep(-.02,.05,c.g-c.r*.97);
  k*=mix(vec3(1.),vec3(.86,1.,.80),hoja);k=mix(k,vec3(dot(k,vec3(.3,.6,.1)))*vec3(.92,1.,.78),.55*(1.-smoothstep(.08,.45,uSol.y)));float tras=pow(max(dot(normalize(vP-uCam),uSol),0.),3.);
  k=k*(uLuz*mix(.42,1.,smoothstep(.06,.42,uSol.y))*clamp(dot(n,uSol)*.75+.25,0.,1.)*s+mix(uSuelo*.8,uCielo,.5+.5*n.y)*1.5*oc)+k*vec3(1.02,1.,.52)*uLuz*hoja*(.03+.12*tras)*oc;
  salida=vec4(revelar(aire(k,vP)),${ligero?'1.':'a'});}`}))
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
  const w=world.ligero?1024:2048,h=Math.round(w*5/6),k=w/24576,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true})
  const X=v=>(v-X0)*k,Z=v=>(v-Z0)*k
  x.fillStyle='#000';x.fillRect(0,0,w,h);x.lineCap=x.lineJoin='round'
  const via=(p,m)=>{x.lineWidth=Math.max(1,m*k);x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));x.stroke()}
  x.strokeStyle='#fff';for(const p of Object.values(world.mapa.caminos))via(p,15)
  x.fillStyle='rgba(255,255,255,.5)';for(const [px,pz] of world.convoy)x.fillRect(X(px)-.8,Z(pz)-.8,1.6,1.6)
  x.fillStyle='rgba(255,255,255,.34)';const d=world.caidos;for(let i=0;i<d.length;i+=4){x.beginPath();x.arc(X(d[i]),Z(d[i+1]),18*k,0,7);x.fill()}
  // Las baterías y sus armones aplastan la mies donde se asientan.
  for(const u of world.tropas.unidades)if(u.pieza)for(const k of u.claves)if(k.fuego&&k.mira){
    const [a,b]=k.p,dx=k.mira[0]-a,dz=k.mira[1]-b,l=Math.hypot(dx,dz),ex=dx/l,ez=dz/l,m=u.n*8+u.bns.length*7
    x.strokeStyle='rgba(255,255,255,.8)';for(const [v,g] of [[3,24],[4,13]])via([[a+ex*v+ez*m,b+ez*v-ex*m],[a+ex*v-ez*m,b+ez*v+ex*m]],g)
  }
  // Se pasa como datos: el motor de Safari no siempre entrega a tiempo un lienzo recién pintado.
  const d4=x.getImageData(0,0,w,h).data,d1=new Uint8Array(w*h);for(let i=0;i<d1.length;i++)d1[i]=d4[i*4]
  const t=new T.DataTexture(d1,w,h,T.RedFormat);t.unpackAlignment=1;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;world.pisado.value=t
}
// Trigo y hierba: láminas tupidas junto a la cámara y más abiertas hasta los setenta metros.
export async function mieses(world,general,base,avance){
  const {scene,ligero}=world,t=await foto(base+'figuras/mieses.webp',{alfa:true,avance})
  const capa=(L,PASO,ancho,desde,hasta)=>{
    const g=new T.InstancedBufferGeometry(),p=[],uv=[],ix=[];[0,1.05,2.1].forEach((a,i)=>{const u=Math.cos(a)*ancho,w=Math.sin(a)*ancho;p.push(-u,0,-w,u,0,w,u,1,w,-u,1,-w);uv.push(0,0,1,0,1,1,0,1);ix.push(...[0,1,2,0,2,3].map(v=>v+i*4))})
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.instanceCount=L*L
    const m=new T.Mesh(g,material({side:T.DoubleSide,alphaToCoverage:!ligero,uniforms:{uMapa:{value:general},uTex:{value:t},uPisado:world.pisado},vertex:GLSL.alt+GLSL.azar+`uniform sampler2D uMapa,uPisado;uniform vec3 uCam;uniform vec4 uClaro;uniform float uReloj;out vec2 vU;out vec3 vP,vC;out vec2 vK;
vec3 lineal2(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
void main(){float n=float(gl_InstanceID);vec2 c=vec2(mod(n,${L}.),floor(n/${L}.))-${L/2}.;vec2 k=floor(uCam.xz/${PASO})+c;vec2 q=(k+vec2(azar2(k),azar2(k+77.3)))*${PASO};
  float d=distance(q,uCam.xz),R=${(L*PASO/2).toFixed(1)};gl_Position=vec4(2.,2.,2.,1.);float y=alt(q);if(d>R||d<${desde.toFixed(1)}*azar2(k+3.7)||uCam.y-y>70.)return;
  vec3 col=textureLod(uMapa,(q-ORI)/vec2(24576.,20480.),0.).rgb;float se=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)),oro=smoothstep(-.02,.05,col.r-col.g);
  float pi=textureLod(uPisado,(q-ORI)/vec2(24576.,20480.),0.).r;
  if(se<.14||pi>.2+.5*azar2(k+9.1))return;float az=azar2(k+31.7);bool trigo=oro>.5;
  float h=(trigo?.92+.16*az:.62+.40*az)*(1.-smoothstep(R*.72,R,d))*(1.-.6*smoothstep(.0,.6,pi));if(!trigo&&az<.10)return;
  if(uClaro.w>0.)h*=mix(.22,1.,smoothstep(uClaro.w*.6,uClaro.w*1.5,distance(q,uClaro.xy)+azar2(k+4.4)*.8));
  float a=az*6.28,ca=cos(a),sa=sin(a);vec3 b=vec3(position.x*ca-position.z*sa,position.y*h,position.x*sa+position.z*ca);
  vec2 tumba=(vec2(azar2(k+5.1),azar2(k+6.3))-.5)*.34*h;b.xz+=tumba*position.y*position.y;
  float w=(sin(uReloj*1.7+q.x*.11+q.y*.07)+.5*sin(uReloj*3.1+q.x*.31))*.075*position.y*position.y*h;b.xz+=vec2(w,w*.5);
  // Quien mira aparta las matas que tiene encima.
  vec2 lejos=q-uCam.xz;float cerca=1.-smoothstep(.5,1.5,length(lejos));b.xz+=normalize(lejos+1e-4)*cerca*position.y*.5;b.y*=1.-.62*cerca;
  vP=vec3(q.x,y-.03,q.y)+b;float ce=(trigo?0.:2.)+step(.5,azar2(k+12.9));
  vU=vec2((ce+mix(.015,.985,uv.x))*.25,1.-uv.y*(trigo?.985:.55));vK=vec2(uv.y,trigo?1.:0.);
  vec3 tono=lineal2(col);tono/=max(dot(tono,vec3(.3,.6,.1)),.02);vC=mix(vec3(1.),clamp(tono,vec3(.3),vec3(1.8)),trigo?.18:.6)*(.78+.44*azar2(floor(q*.11)))*(trigo?vec3(.53,.53,.55):vec3(1.05,1.02,.88));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragment:GLSL.luz+`uniform sampler2D uTex;in vec2 vU,vK;in vec3 vP,vC;void main(){
  vec4 t=texture(uTex,vU);vec2 dx=dFdx(vU)*2048.,dy=dFdy(vU)*512.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
  float a=t.a*(1.+lod*.42);a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.3)discard;
  float s=sombraTerreno(vP.xz)*sombraLocal(vP),mu=max(dot(normalize(vP-uCam),uSol),0.);
  vec3 c=lineal(t.rgb)*vC*mix(.30,1.,smoothstep(.0,.75,vK.x));
  // Hierba de junio: las puntas y algunas matas ya amarillean.
  if(vK.y<.5){float lu=dot(c,vec3(.3,.6,.1)),seco=clamp(.16+.5*smoothstep(.45,1.,vK.x)*fract(sin(dot(floor(vP.xz*1.7),vec2(12.9,78.2)))*43758.5)+.35*(sin(vP.x*.07+2.*sin(vP.z*.045))*.5),0.,.62);c=mix(c,lu*vec3(1.42,1.02,.42),seco);c=mix(vec3(lu),c,.90);}
  c=iluminar(c,normalize(vec3(.35*sin(vP.x*6.),1.,.35*cos(vP.z*5.))),s)+c*uLuz*s*(.10+.55*pow(mu,4.))*vK.x;
  salida=vec4(revelar(aire(c,vP)),a);}`}))
    m.frustumCulled=false;scene.add(m)
    world.cadaCuadro.push(()=>{m.visible=world.alturaCam<hasta})
  }
  if(ligero)capa(74,1.1,.72,0,60)
  else{capa(104,2.3,1.7,42,95);capa(120,.92,.86,9,70);capa(74,.33,.40,0,16)}
}
