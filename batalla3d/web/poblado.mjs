// Lo construido: pueblos, iglesias, puentes, la Vitoria de 1812 y el convoy del rey José.
import * as T from 'three'
import {BASE,GLSL,material} from './comun.mjs'
import {altura,leer} from './terreno.mjs'
import {carro} from './figuras.mjs'
import {Ruta} from './tropas.mjs'
let semilla=1813;const r=()=>(semilla=Math.imul(semilla,1664525)+1013904223>>>0)/2**32

const MURO=`
vec3 fachada(vec3 c,vec2 q,float d,float s){
  // Piedra o encalado con ventanas pequeñas; de lejos se funden en un tono medio.
  float k=1.-smoothstep(130.,780.,d);if(k<=0.)return c*.93;
  vec2 g=vec2(q.x/2.6,(q.y-.6)/2.7),f=fract(g),i=floor(g);
  float v=step(.36,f.x)*step(f.x,.62)*step(.34,f.y)*step(f.y,.74)*step(0.,i.y)*step(.52,azar2(i+s*37.));
  vec2 piedra=q*vec2(1.9,3.8);piedra.x+=.5*mod(floor(piedra.y),2.);
  vec2 borde=abs(fract(piedra)-.5);
  float mortero=smoothstep(.43,.5,max(borde.x,borde.y));
  c*=.72+.24*ruido(q*.65+s)+.16*azar2(floor(piedra))+.10*mortero;
  vec2 a=abs(f-vec2(.49,.54));
  float marco=step(a.x,.158)*step(a.y,.228)*step(0.,i.y)*step(.52,azar2(i+s*37.));
  c=mix(c,c*1.38,marco*k);
  vec3 ventana=vec3(.03,.028,.026);
  if(uSol.y<.14&&azar2(i+s*41.)>.85)ventana+=vec3(.92,.44,.085)*(1.-smoothstep(.035,.14,uSol.y));
  return mix(c,ventana,v*k);
}`
export async function poblado(world,base,avance){
  const {scene,mapa}=world,ciudad=await leer(base+'ciudad.bin',avance)
  casas(scene,mapa.casas);world.tableros=puentes(scene,mapa.puentes);scene.add(vitoria(ciudad))
  convoy(world,mapa)
}
function casas(scene,lista){
  const p=[],n=[],k=[],tri=(a,b,c,m,q)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++){n.push(...m);k.push(q)}}
  const quad=(a,b,c,d,m,q)=>{tri(a,b,c,m,q);tri(a,c,d,m,q)}
  // Caja unidad con tejado a dos aguas y alero; el largo va en X.
  const e=.5,al=.54
  quad([-e,0,e],[e,0,e],[e,1,e],[-e,1,e],[0,0,1],0);quad([e,0,-e],[-e,0,-e],[-e,1,-e],[e,1,-e],[0,0,-1],0)
  quad([e,0,e],[e,0,-e],[e,1,-e],[e,1,e],[1,0,0],0);quad([-e,0,-e],[-e,0,e],[-e,1,e],[-e,1,-e],[-1,0,0],0)
  tri([e,1,e],[e,1,-e],[e,2,0],[1,0,0],0);tri([-e,1,-e],[-e,1,e],[-e,2,0],[-1,0,0],0)
  quad([-al,.96,al],[al,.96,al],[al,2,0],[-al,2,0],[0,.8,.6],1);quad([al,.96,-al],[-al,.96,-al],[-al,2,0],[al,2,0],[0,.8,-.6],1)
  const inst=[]
  for(const [x,z,l,w,a,tipo] of lista){
    const y=Math.min(...[[0,0],[l/2,0],[-l/2,0],[0,w/2],[0,-w/2]].map(([u,v])=>altura(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a))))-.4
    if(tipo){
      // Iglesia: nave alta y torre a los pies.
      const h=8+Math.min(5,w*.4);inst.push([x,y,z,l,w,a,h,w*.32,r(),1]);const t=Math.min(7,w*.55),d=-l/2+t*.2
      inst.push([x+Math.cos(a)*d,y,z+Math.sin(a)*d,t,t,a,h+7+r()*5,2.6,r(),2]);inst.push([x-Math.sin(a)*(w/2+2),y,z+Math.cos(a)*(w/2+2),l*.4,4,a,3.6,1.3,r(),1])
    }else {const L=Math.min(l,15+r()*5),A=Math.min(w,9+r()*3);inst.push([x,y,z,L,A,a,3.9+Math.min(1.6,Math.sqrt(L*A)*.12)+r()*1.1,A*.27,r(),0]);if(l>L+6)inst.push([x+Math.cos(a)*(L/2+3),y,z+Math.sin(a)*(L/2+3),7,A*.8,a,3+r(),A*.2,r(),0])}
  }
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('parte',new T.Float32BufferAttribute(k,1))
  const at=(f,m)=>new T.InstancedBufferAttribute(Float32Array.from(inst.flatMap(f)),m)
  g.setAttribute('iA',at(v=>v.slice(0,4),4));g.setAttribute('iB',at(v=>v.slice(4,8),4));g.setAttribute('iC',at(v=>v.slice(8,10),2));g.instanceCount=inst.length
  const m=new T.Mesh(g,material({side:T.DoubleSide,vertex:GLSL.alt+`in vec4 iA,iB;in vec2 iC;in float parte;out vec3 vP,vN;out vec2 vQ;flat out vec3 vS;
void main(){float h=position.y<=1.?position.y*iB.z:iB.z+(position.y-1.)*iB.w;vec3 q=vec3(position.x*iA.w,h,position.z*iB.x);float c=cos(iB.y),s=sin(iB.y);
  vec3 n=normal;if(parte>.5)n=normalize(vec3(0.,iB.x*.5,sign(n.z)*iB.w));
  vP=iA.xyz+vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c);vN=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);vQ=vec2(abs(normal.x)>.5?q.z:q.x,q.y);vS=vec3(iC,parte);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+GLSL.azar+MURO+`in vec3 vP,vN;in vec2 vQ;flat in vec3 vS;void main(){
  float d=distance(vP,uCam);vec3 n=normalize(vN),c;
  if(vS.z>.5){c=mix(vec3(.34,.16,.09),vec3(.26,.17,.11),vS.x);c*=.8+.4*ruido(vP.xz*1.3+vS.x*9.);c*=1.-.22*step(.5,fract(vQ.x*2.2))*(1.-smoothstep(20.,90.,d));}
  else{vec3 pi=mix(vec3(.42,.36,.27),vec3(.33,.29,.23),fract(vS.x*7.));c=vS.x>.62&&vS.y<.5?vec3(.60,.57,.50):pi;if(vS.y<.5)c=fachada(c,vQ,d,vS.x);else c*=.85+.25*ruido(vQ*vec2(1.2,2.6));}
  c*=mix(.72,1.,smoothstep(0.,3.,vQ.y));
  salida=vec4(revelar(aire(iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(vP)),vP)),1.);}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m)
}
function puentes(scene,lista){
  const tableros=[] // para que la tropa los pise: centro y rumbo, tramo y cotas de los extremos, cota del centro
  const p=[],n=[],mete=(a,b,c,d)=>{const u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]);let m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...m)||1;m=m.map(v=>v/l);for(const q of [a,b,c,a,c,d]){p.push(...q);n.push(...m)}}
  for(const [,x,z,a,arcos,agua] of lista){
    const y0=agua-BASE,c=Math.cos(a),s=Math.sin(a),e=(u,h,v)=>[x+u*c-v*s,h,z+u*s+v*c],A=2.3
    // Llega hasta donde el terreno ya está a la altura del tablero.
    const tab0=y0+Math.min(5.2,3.4+arcos*.12);const fin=sg=>{let u=20;while(u<62&&altura(x+u*sg*c,z+u*sg*s)<tab0-1.2)u+=2;return u*sg}
    const ini=fin(-1),ter=fin(1),L=ter-ini,luz=L/arcos,pil=Math.min(1.5,luz*.24)
    const h1=altura(x+ini*c,z+ini*s)+.25,h2=altura(x+ter*c,z+ter*s)+.25
    const tab=u=>{const t=(u-ini)/L;return h1+(h2-h1)*t+Math.max(0,tab0+.5-(h1+(h2-h1)*t))*Math.sin(Math.PI*t)**.7}
    tableros.push(x,z,c,s,ini,L,h1,h2,tab0+.5,0,0,0)
    const N=arcos*12
    for(let i=0;i<N;i++){
      const u=ini+L*i/N,w=ini+L*(i+1)/N,f=u=>{const q=((u-ini)%luz+luz)%luz-luz/2,m=luz/2-pil/2;return Math.abs(q)>=m-1e-3?y0-2.2:Math.min(tab(u)-.7,y0+.3+Math.sqrt(1-(q/m)**2)*Math.min(luz*.5,tab(u)-y0-1.1))}
      const a0=f(u+1e-4),b0=f(w-1e-4),ta=tab(u),tb=tab(w)
      for(const v of [-A,A]){const q=[e(u,a0,v),e(w,b0,v),e(w,tb+.75,v),e(u,ta+.75,v)];v>0?mete(...q):mete(...q.reverse())}
      mete(e(u,ta,-A),e(u,ta,A),e(w,tb,A),e(w,tb,-A));mete(e(u,a0,-A),e(w,b0,-A),e(w,b0,A),e(u,a0,A))
      for(const v of [-A,A])mete(e(u,ta+.75,v-.2),e(u,ta+.75,v+.2),e(w,tb+.75,v+.2),e(w,tb+.75,v-.2))
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  const m=new T.Mesh(g,material({side:T.DoubleSide,vertex:`out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragment:GLSL.luz+GLSL.azar+`in vec3 vP,vN;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec2 q=vec2(vP.x+vP.z,vP.y)*vec2(1.1,2.6);float j=ruido(q*1.3)*.5+azar2(floor(q))*.5;
  vec3 c=mix(vec3(.30,.27,.22),vec3(.46,.42,.34),j);salida=vec4(revelar(aire(iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(vP)),vP)),1.);}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m);return tableros
}
function vitoria(b){
  const v=new DataView(b.buffer,b.byteOffset),L=v.getUint32(0,true),cab=JSON.parse(new TextDecoder().decode(b.subarray(4,4+L))),t=cab.triangulos,n=t*3,ini=4+L
  const pos=new Float32Array(n*3),col=new Uint8Array(n*4)
  for(let c=0;c<3;c++){const o=ini+c*n*2;let a=0;for(let i=0;i<n;i++){a=(a+(b[o+i]|b[o+n+i]<<8))<<16>>16;pos[i*3+c]=c===1?a/50:a/20}}
  for(let i=0;i<t;i++){const k=cab.paleta[b[ini+n*6+i]],q=(Math.imul(i,2654435761)>>>24)/255*14-7;for(let j=0;j<3;j++){const o=(i*3+j)*4;col[o]=Math.max(0,Math.min(255,k[0]+q));col[o+1]=Math.max(0,Math.min(255,k[1]+q));col[o+2]=Math.max(0,Math.min(255,k[2]+q));col[o+3]=255}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('tono',new T.BufferAttribute(col,4,true));g.computeBoundingSphere()
  const m=new T.Mesh(g,material({side:T.DoubleSide,vertex:`in vec4 tono;out vec3 vP,vC;void main(){vP=position;vC=tono.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragment:GLSL.luz+GLSL.azar+MURO+`in vec3 vP,vC;void main(){
  vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,uCam-vP)<0.)n=-n;float d=distance(vP,uCam);
  vec3 c=lineal(vC);c=mix(vec3(dot(c,vec3(.33))),c,.72)*.72;vec2 q=vec2(abs(n.x)>abs(n.z)?vP.z:vP.x,vP.y);
  if(abs(n.y)<.2)c=fachada(c,q,d,.5);else c*=.82+.34*ruido(vP.xz*1.4);
  salida=vec4(revelar(aire(iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(vP)),vP)),1.);}`}))
  m.castShadow=true;return m
}
// El convoy: coches, galeras y furgones atascados en el camino de Salvatierra, con lo que la gente fue tirando.
function convoy(world,mapa){
  const {scene}=world,ruta=new Ruta(mapa.caminos.salvatierra),lista=[],N=3000
  // Separación física de los tiros en coordenadas longitudinal y transversal.
  const ocupados=new Set()
  for(let i=0;i<N*7&&lista.length<N;i++){
    const u=Math.pow(r(),1.25),s=330+u*4300,q=ruta.en(s),fila=r()<.45?Math.round(r()*2-1)*3.2:(r()+r()-1)*(150*(1-u)+40),j=(r()-.5)*(Math.abs(fila)>5?1.6:.3)
    const x=q[0]-q[3]*fila,z=q[1]+q[2]*fila;if(Math.hypot((x-25)/300,(z+300)/400)<1)continue
    const celda=Math.floor(s/7.8)*200+Math.round(fila/3.45)
    if(ocupados.has(celda))continue
    ocupados.add(celda)
    const ds=Math.floor(s/7.8)*7.8+3.9-s,dv=Math.round(fila/3.45)*3.45-fila
    lista.push([x+q[2]*ds-q[3]*dv,z+q[3]*ds+q[2]*dv,Math.atan2(q[2],q[3])+j*.36,1+Math.floor(r()*3),r()])
  }
  world.convoy=lista
  const g0=carro(),tope=world.ligero?120:340,g=new T.InstancedBufferGeometry();for(const k of ['position','normal','datos'])g.setAttribute(k,g0.attributes[k])
  const a=new T.InstancedBufferAttribute(new Float32Array(tope*4),4),b=new T.InstancedBufferAttribute(new Float32Array(tope),1);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',a);g.setAttribute('iB',b);g.instanceCount=0
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{uHoraCarro:{value:0}},vertex:GLSL.alt+GLSL.azar+`uniform float uHoraCarro;in vec4 iA;in float iB;in uvec4 datos;out vec3 vP,vN,vLocal;flat out vec3 vC;
void main(){int k=int(datos.z);gl_Position=vec4(2.,2.,2.,1.);if(k>0&&k!=int(iA.w+.5))return;
  float c=cos(iA.z),s=sin(iA.z);vec3 p=position,n=normal;if(iB>.94&&uHoraCarro>18.){p.xy=vec2(p.y*.9-.6,-p.x*.9+.75);n.xy=vec2(n.y,-n.x);if(p.z>2.)return;}
  vLocal=p;vP=vec3(iA.x,alt(iA.xy),iA.y)+vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);int t=int(datos.x);
  vC=t==9?vec3(.17,.10,.05):t==7?mix(vec3(.62,.58,.48),vec3(.45,.42,.36),iB):t==1?(iB<.4?vec3(.20,.05,.04):iB<.7?vec3(.04,.07,.13):vec3(.05,.11,.06)):t==11?mix(vec3(.12,.06,.03),vec3(.25,.14,.07),fract(iB*7.)):t==2?vec3(.42,.33,.16):vec3(.09,.07,.05);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragment:GLSL.luz+GLSL.azar+`in vec3 vP,vN,vLocal;flat in vec3 vC;
void main(){
  vec3 n=normalize(vN);
  float uso=ruido(vLocal.zy*vec2(4.,38.)+vLocal.x*2.);
  vec3 c=vC*(.71+.46*uso)*mix(.44,1.,smoothstep(.0,.69,vLocal.y));
  c=iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(vP));
  salida=vec4(revelar(aire(c,vP)),1.);
}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m)
  // De lejos, cada carro es una mancha clara del tamaño justo.
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(lista.flatMap(v=>[v[0],altura(v[0],v[1])+1.2,v[1]]),3));pg.setAttribute('k',new T.Float32BufferAttribute(lista.map(v=>v[4]),1))
  const pts=new T.Points(pg,material({uniforms:{uAltoP:{value:1000},uFar:{value:0}},vertex:`in float k;uniform float uAltoP,uFar;uniform vec3 uCam;out vec3 vP;flat out float vK;void main(){vP=position;vK=k;float d=distance(uCam,position);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=clamp(uAltoP*3.2/d,1.6,9.);if(distance(position.xz,uCam.xz)<=uFar||d>9000.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragment:GLSL.luz+`in vec3 vP;flat in float vK;void main(){vec3 c=vK<.45?vec3(.5,.46,.38):vK<.8?vec3(.16,.10,.06):vec3(.09,.10,.14);salida=vec4(revelar(aire(iluminar(c,vec3(0.,1.,0.),1.),vP)),1.);}`}))
  pts.frustumCulled=false;scene.add(pts)
  // Equipajes, papeles y ropa por el suelo, a partir de la desbandada.
  const M=world.ligero?1500:7000,qa=[],qb=[];for(let i=0;i<M;i++){const v=lista[Math.floor(r()*lista.length)];qa.push(v[0]+(r()+r()-1)*14,v[1]+(r()+r()-1)*14,r()*6.28,.25+r()*.6);qb.push(r(),18.05+r()*2.2)}
  const q=new T.InstancedBufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.35,.5,0,-.35,.5,0,.35,-.5,0,.35],3));q.setIndex([0,2,1,0,3,2]);q.setAttribute('iA',new T.InstancedBufferAttribute(new Float32Array(qa),4));q.setAttribute('iB',new T.InstancedBufferAttribute(new Float32Array(qb),2));q.instanceCount=M
  const restos=new T.Mesh(q,material({side:T.DoubleSide,uniforms:{uHora:{value:0}},vertex:GLSL.alt+`in vec4 iA;in vec2 iB;uniform float uHora;uniform vec3 uCam;out vec3 vP;flat out float vK;void main(){gl_Position=vec4(2.,2.,2.,1.);if(uHora<iB.y||distance(uCam.xz,iA.xy)>900.)return;float c=cos(iA.z),s=sin(iA.z);vec2 p=vec2(position.x*c-position.z*s,position.x*s+position.z*c)*iA.w*1.6+iA.xy;vP=vec3(p.x,alt(p)+.08+iB.x*.12+position.x*.1*iB.x,p.y);vK=iB.x;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+`in vec3 vP;flat in float vK;void main(){vec3 c=vK<.5?vec3(.68,.64,.54):vK<.7?vec3(.35,.05,.05):vK<.85?vec3(.07,.10,.25):vec3(.5,.36,.10);salida=vec4(revelar(aire(iluminar(c,vec3(0.,1.,0.),sombraTerreno(vP.xz)*sombraLocal(vP)),vP)),1.);}`}))
  restos.frustumCulled=false;scene.add(restos)
  let px=1e9,pz=1e9
  world.cadaCuadro.push(hora=>{
    const c=world.camera.position,cerca=Math.hypot(c.x-1800,c.z+300)<6500;m.visible=pts.visible=cerca;restos.visible=cerca&&hora>18;restos.material.uniforms.uHora.value=hora
    if(!cerca)return
    m.material.uniforms.uHoraCarro.value=hora
    pts.material.uniforms.uAltoP.value=world.h*world.p/(2*Math.tan(world.camera.fov*Math.PI/360))
    if(Math.hypot(c.x-px,c.z-pz)<18)return;px=c.x;pz=c.z
    const o=lista.map((v,i)=>[(v[0]-c.x)**2+(v[1]-c.z)**2,i]).filter(([d])=>d<220**2).sort((a,b)=>a[0]-b[0]),n=Math.min(tope,o.length)
    for(let i=0;i<n;i++){const v=lista[o[i][1]];a.array.set([v[0],v[1],v[2],v[3]],i*4);b.array[i]=v[4]}
    pts.material.uniforms.uFar.value=n?Math.sqrt(o[n-1][0]):0
    g.instanceCount=n;a.needsUpdate=b.needsUpdate=true
  })
}
