// Lo construido: pueblos, iglesias, puentes, la Vitoria de 1812 y el convoy del rey José.
import * as T from 'three'
import {BASE,GLSL,foto,material} from './comun.mjs'
import {altura,leer} from './terreno.mjs'
import {CLIP,carro,POSAR,TIPO,VESTIR,indiceTipo,mascaras} from './figuras.mjs'
import {Ruta} from './tropas.mjs'
let semilla=1813;const r=()=>(semilla=Math.imul(semilla,1664525)+1013904223>>>0)/2**32

const MURO=`
uniform sampler2D uMuro,uMuroN,uSillar,uSillarN,uTeja,uTejaN;
// Mampostería fotográfica con cal gastada, esquinas de sillar y huecos con fondo de verdad.
// q: metros a lo largo del muro y desde el suelo; L: medio ancho y alto del muro; T: dirección de la fachada.
vec3 fachada(inout vec3 n,vec3 T,vec3 V,vec2 q,float d,float s,vec2 L,vec3 tinte,float cal,float huecos,out float oc){
  vec2 u=vec2(q.x,-q.y)/3.4+s*7.;vec3 nm=texture(uMuroN,u).rgb,U=vec3(0.,1.,0.),n0=n;
  vec3 c=lineal(texture(uMuro,u).rgb)/vec3(.127,.093,.058);c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.4)*tinte;
  float g=ruido(q*.55+s*31.)*.6+ruido(q*2.3+s*11.)*.4,y=smoothstep(.0,1.,cal*1.25-.12-smoothstep(1.3,.1,q.y)*.55-g*.75+.35);y=smoothstep(.35,.55,y)*step(.01,cal);
  vec3 lime=mix(vec3(.60,.56,.47),vec3(.44,.39,.30),smoothstep(.35,.8,ruido(q*vec2(.9,.35)+s*5.)))*(.86+.2*ruido(q*7.));
  c=mix(c,lime,y);float fz=mix(.95,.22,y);
  float fila=floor(q.y/.36),esq=step(L.x-.34-.22*mod(fila,2.),abs(q.x))*step(q.y,L.y);
  vec2 us=vec2(q.x,-q.y)/2.1+.13;
  if(esq>.5){nm=texture(uSillarN,us).rgb;vec3 z=lineal(texture(uSillar,us).rgb)/vec3(.19,.138,.074);c=mix(vec3(dot(z,vec3(.3,.5,.2))),z,.35)*tinte*1.18;fz=.8;}
  oc=mix(1.,.4+.6*nm.z,1.-y*.7);n=normalize(n0+(T*(nm.x*2.-1.)+U*(nm.y*2.-1.))*fz);
  float k=(1.-smoothstep(160.,820.,d))*huecos;
  if(k>0.){
    vec2 f=vec2(q.x/2.7,(q.y-.45)/2.75),i=vec2(floor(f.x+.5),floor(f.y));float h=azar2(i+s*37.),puerta=step(i.y,.5)*step(abs(i.x-floor(s*3.-1.+.5)),.1);
    vec2 m=puerta>.5?vec2(.72,1.08):i.y<.5?vec2(.27,.3):vec2(.38,.52);
    vec2 o=vec2(i.x*2.7,puerta>.5?1.5:.45+i.y*2.75+(i.y<.5?1.55:1.35)),p=q-o;
    float hay=step(0.,i.y)*step(abs(o.x)+m.x+.55,L.x)*step(o.y+m.y,L.y-.2)*max(puerta,step(.42,h));
    if(hay>.5){
      vec2 e=abs(p)-m;float mar=max(e.x,e.y);
      if(mar>0.&&mar<.19){vec3 z=lineal(texture(uSillar,us*.7+h).rgb)/vec3(.19,.138,.074);c=mix(c,mix(vec3(dot(z,vec3(.3,.5,.2))),z,.3)*tinte*1.3,k*.9);n=normalize(mix(n,n0,.5));}
      else if(mar<=0.){
        // El rayo entra en el hueco: da en el fondo o en la jamba.
        vec3 v=vec3(dot(V,T),V.y,max(dot(V,n0),.06));const float F=.30;vec2 p2=p-v.xy/v.z*F,e2=abs(p2)-m;vec3 w;
        if(max(e2.x,e2.y)<0.){
          float tab=fract(p2.x/.15+h*3.),abierta=puerta>.5?step(.86,h):step(.55,fract(h*17.));
          vec3 mad=mix(vec3(.105,.075,.048),vec3(.17,.14,.105),fract(h*7.))*(.6+.55*ruido(vec2(p2.x*26.,p2.y*1.7)+h*9.))*(1.-.65*step(.93,tab));
          mad*=1.-.45*step(abs(abs(p2.y)-m.y*.62),.035);
          w=mix(mad,vec3(.012,.011,.010),abierta*(puerta>.5?step(p2.x,.1):1.));
          if(uSol.y<.14&&azar2(i+s*41.)>.7)w+=vec3(.92,.44,.085)*(1.-smoothstep(.035,.14,uSol.y))*abierta;
          w*=.45+.55*smoothstep(0.,.55,m.y-p2.y);
        }else{w=c*.0+tinte*(e2.y>e2.x&&p2.y>0.?.30:.62);n=e2.x>e2.y?-T*sign(p2.x):vec3(0.,-sign(p2.y),0.);}
        c=mix(c,w,k);oc=mix(oc,.72,k);
      }
      // Churretón bajo el hueco
      c*=1.-.22*k*smoothstep(.5,0.,abs(p.x))*step(p.y,-m.y)*smoothstep(-m.y-1.3,-m.y,p.y)*ruido(vec2(q.x*9.,1.));
    }
  }
  oc*=mix(.62,1.,smoothstep(0.,.9,q.y))*mix(.68,1.,smoothstep(0.,.7,L.y-q.y+.05));c*=mix(vec3(.72,.70,.62),vec3(1.),smoothstep(.1,1.1,q.y+g*.6));
  return c;
}
vec3 tejado(inout vec3 n,vec3 T,vec2 q,float s,out float oc){
  vec3 S=normalize(cross(n,T));if(S.y<0.)S=-S;
  vec2 u=vec2(q.x,-q.y)/4.6+s*5.;vec3 nm=texture(uTejaN,u).rgb,c=lineal(texture(uTeja,u).rgb);
  c=mix(vec3(dot(c,vec3(.45,.4,.15))),c,.60)*mix(1.55,2.5,fract(s*13.))*vec3(1.,.98,1.05);
  float mu=smoothstep(.48,.8,ruido(q*.7+s*19.)*.65+ruido(q*3.1)*.35);c=mix(c,vec3(.085,.080,.045),mu*.55);
  oc=.35+.65*nm.z;n=normalize(n+(T*(nm.x*2.-1.)+S*(nm.y*2.-1.))*.9);return c;
}`
let piel={}
export async function poblado(world,base,avance){
  const {scene,mapa}=world,nombres={uMuro:'muro',uMuroN:'muro-n',uSillar:'sillar',uSillarN:'sillar-n',uTeja:'teja',uTejaN:'teja-n'}
  const [ciudad,...t]=await Promise.all([leer(base+'ciudad.bin',avance),...Object.values(nombres).map(n=>foto(base+'figuras/casa-'+n+'.webp',{rep:true,nitida:world.ligero?2:8,avance}))])
  piel=Object.fromEntries(Object.keys(nombres).map((k,i)=>[k,{value:t[i]}]))
  casas(scene,mapa.casas);world.tableros=puentes(scene,mapa.puentes);scene.add(vitoria(ciudad))
  convoy(world,mapa)
}
function casas(scene,lista){
  const p=[],n=[],k=[],tri=(a,b,c,m,q)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++){n.push(...m);k.push(q)}}
  const quad=(a,b,c,d,m,q)=>{tri(a,b,c,m,q);tri(a,c,d,m,q)}
  // Caja unidad con tejado a dos aguas y alero con canto; el largo va en X. Parte: 0 muro, 1 tejado, 2 y 3 el canto y el vuelo por debajo.
  const e=.5,al=.525,bz=.56
  quad([-e,0,e],[e,0,e],[e,1,e],[-e,1,e],[0,0,1],0);quad([e,0,-e],[-e,0,-e],[-e,1,-e],[e,1,-e],[0,0,-1],0)
  quad([e,0,e],[e,0,-e],[e,1,-e],[e,1,e],[1,0,0],0);quad([-e,0,-e],[-e,0,e],[-e,1,e],[-e,1,-e],[-1,0,0],0)
  tri([e,1,e],[e,1,-e],[e,2,0],[1,0,0],0);tri([-e,1,-e],[-e,1,e],[-e,2,0],[-1,0,0],0)
  const yb=1-(bz-e)*2
  for(const g of [1,-1]){
    quad([-al,yb,bz*g],[al,yb,bz*g],[al,2,0],[-al,2,0],[0,.8,.6*g],1);quad([-al,yb,bz*g],[al,yb,bz*g],[al,2,0],[-al,2,0],[0,-.8,-.6*g],3)
    for(const [a,b,m] of [[[-al,yb,bz*g],[al,yb,bz*g],[0,0,g]],[[al,yb,bz*g],[al,2,0],[1,0,0]],[[-al,yb,bz*g],[-al,2,0],[-1,0,0]]]){tri(a,b,b,m,2);tri(a,b,a,m,2);const w=k.length;k[w-4]=2.5;k[w-2]=2.5;k[w-1]=2.5}
  }
  const inst=[]
  for(const [x,z,l,w,a,tipo] of lista){
    const y=Math.min(...[[0,0],[l/2,0],[-l/2,0],[0,w/2],[0,-w/2]].map(([u,v])=>altura(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a))))-.4
    if(tipo){
      // Iglesia: nave alta y torre a los pies.
      const h=8+Math.min(5,w*.4);inst.push([x,y,z,l,w,a,h,w*.32,r(),1]);const t=Math.min(7,w*.55),d=-l/2+t*.2
      inst.push([x+Math.cos(a)*d,y,z+Math.sin(a)*d,t,t,a,h+7+r()*5,2.6,r(),2]);inst.push([x-Math.sin(a)*(w/2+2),y,z+Math.cos(a)*(w/2+2),l*.4,4,a,3.6,1.3,r(),1])
    }else {const L=Math.min(l,15+r()*5),A=Math.min(w,9+r()*3);inst.push([x,y,z,L,A,a,3.9+Math.min(1.6,Math.sqrt(L*A)*.12)+r()*1.1,A*.27,r(),0]);if(l>L+6)inst.push([x+Math.cos(a)*(L/2+3),y,z+Math.sin(a)*(L/2+3),7,A*.8,a,3+r(),A*.2,r(),0]);if(r()<.8){const d=(r()-.5)*L*.6,v=A*.16;inst.push([x+Math.cos(a)*d-Math.sin(a)*v,y+4.3,z+Math.sin(a)*d+Math.cos(a)*v,.85,.7,a,A*.27+1.5,.22,r(),3])}}
  }
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('parte',new T.Float32BufferAttribute(k,1))
  const at=(f,m)=>new T.InstancedBufferAttribute(Float32Array.from(inst.flatMap(f)),m)
  g.setAttribute('iA',at(v=>v.slice(0,4),4));g.setAttribute('iB',at(v=>v.slice(4,8),4));g.setAttribute('iC',at(v=>v.slice(8,10),2));g.instanceCount=inst.length
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:piel,vertex:GLSL.alt+`in vec4 iA,iB;in vec2 iC;in float parte;out vec3 vP,vN,vT;out vec2 vQ;flat out vec4 vS;flat out vec2 vL;
void main(){bool techo=parte>.5;float h=position.y<=1.?position.y*iB.z:iB.z+(position.y-1.)*iB.w;if(techo&&position.y<1.)h=iB.z-(1.-position.y)*iB.w;
  vec3 q=vec3(position.x*iA.w,h,position.z*iB.x);if(parte>2.2)q.y-=.17;float c=cos(iB.y),s=sin(iB.y);
  vec3 n=normal;if(techo&&(parte<1.5||parte>2.7))n=normalize(vec3(0.,iB.x*.5,sign(position.z==0.?n.z*(parte>2.7?-1.:1.):position.z)*iB.w))*(parte>2.7?-1.:1.);
  vec3 t=abs(n.x)>.9?vec3(0.,0.,-sign(n.x)):vec3(n.z<0.?-1.:1.,0.,0.);
  vP=iA.xyz+vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c);vN=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);vT=vec3(t.x*c-t.z*s,0.,t.x*s+t.z*c);
  vQ=techo?vec2(q.x*t.x+q.z*t.z,length(vec2(q.z,(position.y-2.)*iB.w))*-1.):vec2(q.x*t.x+q.z*t.z,q.y);vS=vec4(iC,parte,iB.x);vL=vec2(abs(n.x)>.9?iB.x*.5:iA.w*.5,iB.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+GLSL.azar+MURO+`in vec3 vP,vN,vT;in vec2 vQ;flat in vec4 vS;flat in vec2 vL;void main(){
  vec3 v=uCam-vP,n=normalize(vN),c;float d=length(v),oc;v/=d;vec3 ps=vP+n*(.12+uPasoSol*2.);
  if(vS.z>.5&&vS.z<1.5)c=tejado(n,normalize(vT),vQ,vS.x,oc);
  else if(vS.z>1.5){c=vec3(.11,.075,.05)*(.7+.6*ruido(vP.xz*4.));oc=vS.z>2.7?.5:.9;}
  else{vec3 tinte=mix(vec3(.40,.345,.255),vec3(.31,.285,.235),fract(vS.x*7.));
    c=fachada(n,normalize(vT),v,vQ,d,vS.x,vL,tinte,vS.y<.5||vS.y>2.5?smoothstep(.35,.95,fract(vS.x*3.7)):0.,vS.y<.5?1.:0.,oc);
    if(vS.y>.5&&vS.y<2.5){vec2 p=abs(vec2(mod(vQ.x+2.2,4.4)-2.2,vQ.y-(vS.y>1.5?vL.y-2.3:vL.y*.6)));float w=vS.y>1.5?step(abs(vQ.x),.62)*step(p.y,1.05):step(p.x,.28)*step(p.y,.9);c=mix(c,vec3(.02),w*step(length(vec2(vS.y>1.5?abs(vQ.x):p.x,max(0.,vQ.y-(vS.y>1.5?vL.y-1.85:vL.y*.6+.6)))),vS.y>1.5?.64:.3));}}
  c*=oc;salida=vec4(revelar(aire(iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(ps)),vP)),1.);}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m)
}
function puentes(scene,lista){
  const tableros=[] // para que la tropa los pise: centro y rumbo, tramo y cotas de los extremos, cota del centro
  const p=[],n=[],uv=[];let marco=null
  const mete=(a,b,c,d,cl=0)=>{const u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]);let m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...m)||1;m=m.map(v=>v/l);for(const q of [a,b,c,a,c,d]){p.push(...q);n.push(...m);const h=q[0]-marco[0],w=q[2]-marco[1],u=h*marco[2]+w*marco[3],v=-h*marco[3]+w*marco[2];uv.push(u,cl?v:q[1],cl)}}
  for(const [,x,z,a,arcos,agua] of lista){
    const y0=agua-BASE,c=Math.cos(a),s=Math.sin(a);marco=[x,z,c,s];const e=(u,h,v)=>[x+u*c-v*s,h,z+u*s+v*c],A=2.3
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
      mete(e(u,ta,-A),e(u,ta,A),e(w,tb,A),e(w,tb,-A),1);mete(e(u,a0,-A),e(w,b0,-A),e(w,b0,A),e(u,a0,A),2)
      for(const v of [-A,A])mete(e(u,ta+.75,v-.2),e(u,ta+.75,v+.2),e(w,tb+.75,v+.2),e(w,tb+.75,v-.2),3)
      for(const v of [-A+.2,A-.2]){const q=[e(u,ta,v),e(w,tb,v),e(w,tb+.75,v),e(u,ta+.75,v)];mete(...q)}
      for(const v of [-A-.12,A+.12])mete(e(u,ta-.05,v),e(w,tb-.05,v),e(w,tb+.13,v),e(u,ta+.13,v))
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('sitio',new T.Float32BufferAttribute(uv,3))
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:piel,vertex:`in vec3 sitio;out vec3 vP,vN,vS;void main(){vP=position;vN=normal;vS=sitio;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragment:GLSL.luz+GLSL.azar+`uniform sampler2D uSillar,uSillarN;in vec3 vP,vN,vS;void main(){
  vec3 V=uCam-vP,n=normalize(vN);if(dot(n,V)<0.)n=-n;vec3 ps=vP+n*(.10+uPasoSol*2.);bool suelo=vS.z>.5&&vS.z<1.5;
  vec2 u=vec2(vS.x,-vS.y)/(suelo?1.7:2.5);vec3 nm=texture(uSillarN,u).rgb,c=lineal(texture(uSillar,u).rgb)/vec3(.19,.138,.074);
  vec3 T=normalize(cross(vec3(0.,1.,.001),n)),U=cross(n,T);c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.32);float oc=.4+.6*nm.z;
  if(suelo){float p=smoothstep(.3,.65,ruido(vS.xy*vec2(.5,1.6))+.25*ruido(vS.xy*4.));c=mix(c*vec3(.30,.26,.20),vec3(.20,.155,.10)*(.7+.5*ruido(vS.xy*9.)),p);oc=mix(oc,1.,p);}
  else{float mu=smoothstep(.45,.8,ruido(vS.xy*.6)*.6+ruido(vS.xy*2.7)*.4);c*=vec3(.37,.335,.26);c=mix(c,vec3(.085,.09,.05),mu*.55);}
  n=normalize(n+(T*(nm.x*2.-1.)+U*(nm.y*2.-1.))*.8);if(vS.z>1.5&&vS.z<2.5)c=c*.8+uSuelo*.02;
  salida=vec4(revelar(aire(iluminar(c*oc,n,sombraTerreno(vP.xz)*sombraLocal(ps)),vP)),1.);}`}))
  m.castShadow=true;m.frustumCulled=false;scene.add(m);return tableros
}
function vitoria(b){
  const v=new DataView(b.buffer,b.byteOffset),L=v.getUint32(0,true),cab=JSON.parse(new TextDecoder().decode(b.subarray(4,4+L))),t=cab.triangulos,n=t*3,ini=4+L
  const pos=new Float32Array(n*3),col=new Uint8Array(n*4)
  for(let c=0;c<3;c++){const o=ini+c*n*2;let a=0;for(let i=0;i<n;i++){a=(a+(b[o+i]|b[o+n+i]<<8))<<16>>16;pos[i*3+c]=c===1?a/50:a/20}}
  for(let i=0;i<t;i++){const k=cab.paleta[b[ini+n*6+i]],q=(Math.imul(i,2654435761)>>>24)/255*14-7;for(let j=0;j<3;j++){const o=(i*3+j)*4;col[o]=Math.max(0,Math.min(255,k[0]+q));col[o+1]=Math.max(0,Math.min(255,k[1]+q));col[o+2]=Math.max(0,Math.min(255,k[2]+q));col[o+3]=255}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('tono',new T.BufferAttribute(col,4,true));g.computeBoundingSphere()
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:piel,vertex:`in vec4 tono;out vec3 vP,vC;void main(){vP=position;vC=tono.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragment:GLSL.alt+GLSL.luz+GLSL.azar+MURO+`in vec3 vP,vC;void main(){
  vec3 v=uCam-vP,n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,v)<0.)n=-n;float d=length(v),oc=1.;v/=d;vec3 ps=vP+n*(.12+uPasoSol*2.);
  vec3 c=lineal(vC);c=mix(vec3(dot(c,vec3(.33))),c,.72)*.72;vec3 T=normalize(vec3(n.z,0.,-n.x)+1e-5);
  if(abs(n.y)<.2)c=fachada(n,T,v,vec2(dot(vP.xz,T.xz),vP.y-alt(vP.xz)),d,fract(dot(vC,vec3(31.,17.,7.))),vec2(1e4,1e4),c*.9,.45,1.,oc);
  else if(n.y>.25&&n.y<.985)c=mix(c*(.82+.34*ruido(vP.xz*1.4)),tejado(n,T,vec2(dot(vP.xz,T.xz),vP.y/sqrt(1.-n.y*n.y)),.37,oc),step(vC.b*1.15,vC.r));
  else c*=.82+.34*ruido(vP.xz*1.4);
  c*=oc;salida=vec4(revelar(aire(iluminar(c,n,sombraTerreno(vP.xz)*sombraLocal(ps)),vP)),1.);}`}))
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
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{uHoraCarro:{value:0}},vertex:GLSL.alt+GLSL.azar+`uniform float uHoraCarro;in vec4 iA;in float iB;in uvec4 datos;out vec3 vP,vN,vLocal,vNL;flat out vec3 vC;flat out int vT;
void main(){int k=int(datos.z);gl_Position=vec4(2.,2.,2.,1.);if(k>0&&k!=int(iA.w+.5))return;
  float c=cos(iA.z),s=sin(iA.z);vec3 p=position,n=normal;if(iB>.94&&uHoraCarro>18.){p.xy=vec2(p.y*.9-.6,-p.x*.9+.75);n.xy=vec2(n.y,-n.x);if(position.z>2.)return;}
  vLocal=position;vNL=normal;vT=int(datos.x);vP=vec3(iA.x,alt(iA.xy),iA.y)+vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);int t=int(datos.x);
  vC=t==9?vec3(.17,.10,.05):t==7?mix(vec3(.62,.58,.48),vec3(.45,.42,.36),iB):t==1?(iB<.4?vec3(.125,.040,.030):iB<.7?vec3(.034,.046,.072):vec3(.040,.062,.040)):t==11?mix(vec3(.12,.06,.03),vec3(.25,.14,.07),fract(iB*7.)):t==2?vec3(.42,.33,.16):vec3(.09,.07,.05);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragment:GLSL.luz+GLSL.azar+`in vec3 vP,vN,vLocal,vNL;flat in vec3 vC;flat in int vT;
void main(){
  vec3 n=normalize(vN);bool lona=vT==7,caja=vT==1;
  float uso=lona?ruido(vLocal.zy*9.)*.5+ruido(vec2(vLocal.z*3.,vLocal.y*1.4)+7.)*.5:ruido(vLocal.zy*vec2(3.,34.)+vLocal.x*5.)*.6+ruido(vec2(vLocal.x*6.,vLocal.z*30.)+vLocal.y*3.)*.4;
  float mugre=ruido(vLocal.zy*1.7+vLocal.x*1.3+vC.r*90.);
  vec3 c=vC*(.66+.55*uso)*mix(vec3(.52,.42,.32),vec3(1.),smoothstep(.0,.9,vLocal.y+.5*mugre));
  if(vT==9||vT==11||vT==2){float tabla=abs(fract(vLocal.y*6.3)-.5);c*=mix(.45,1.,smoothstep(.0,.07,.5-tabla));c=mix(c,vec3(dot(c,vec3(.34)))*vec3(1.05,1.,.92),.45*mugre);}
  if(lona){c*=mix(.72,1.06,smoothstep(1.35,2.1,vLocal.y))*(1.-.3*smoothstep(.55,.85,mugre));c*=.93+.07*sin(vLocal.z*260.)*sin(vLocal.y*240.);}
  // Coche cerrado: ventanilla, portezuela y filete dorado.
  if(caja&&abs(vNL.x)>.7){vec2 q=vec2(vLocal.z+.1,vLocal.y-1.2);vec2 w=abs(q-vec2(0.,.68))-vec2(.26,.17),w2=abs(abs(q-vec2(0.,.68))-vec2(.66,0.))-vec2(.2,.17);
    float ven=1.-smoothstep(-.01,.01,min(max(w.x,w.y),max(w2.x,w2.y))),marco=1.-smoothstep(.0,.018,abs(min(max(w.x,w.y),max(w2.x,w2.y))-.025)),pu=1.-smoothstep(.006,.014,abs(max(abs(q.x)-.36,abs(q.y-.47)-.44)));
    c=mix(c,vec3(.30,.22,.09),marco*.8);c=mix(c,c*.25,pu);c=mix(c,vec3(.012,.014,.017)+uCielo*.05,ven);}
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
// Caballos de tiro del convoy: la misma malla con esqueleto que la caballería, sin silla.
// Gente del convoy: carreteros, escolta y familias; al caer la tarde, soldados y vecinos sobre el botín.
export function gente(world,figuras){
  const {scene,ligero,convoy}=world,tope=ligero?[4,50]:[46,300],r=(s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32)(77)
  const t=n=>indiceTipo(n),dia=[t('paisano'),t('paisano'),t('capote'),t('paisano'),t('josefina')],tarde=[t('linea'),t('paisano'),t('linea2'),t('portuguesa'),t('paisano'),t('espanola')],de=(l,z)=>l[Math.floor(z*l.length)]
  const todos=[];for(const v of convoy){const n=r()<.45?1:r()<.6?2:3;for(let i=0;i<n;i++){
    const lado=r()<.5?-1:1,x=lado*(1.25+r()*1.1),z=-2+r()*5.2,s=Math.sin(v[2]),e=Math.cos(v[2]),a=r(),b=r(),c=r()
    todos.push({x:v[0]+x*e+z*s,z:v[1]-x*s+z*e,hacia:c<.6?v[2]-lado*Math.PI/2+(a-.5)*.9:a*6.28,dia:[de(dia,a),b<.8?'suelto':'ataca'],tarde:[de(tarde,a),b<.42?'suelto':b<.9?'ataca':'suelto'],solo:i>0&&r()<.35})}}
  const capas=(ligero?['sol2','sol3']:['sol1','sol3']).map((n,c)=>{
    const g=figuras.mallas[n](),a=new T.InstancedBufferAttribute(new Float32Array(tope[c]*4),4),b=new T.InstancedBufferAttribute(new Float32Array(tope[c]*2),2);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',a);g.setAttribute('iB',b)
    const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{...figuras.uniforms,uPaleta:world.tropas.comunes.uPaleta,uMasc:{value:mascaras},uClips:world.tropas.comunes.uClips,uHuesos:{value:figuras.huesos.sol}},
      vertex:GLSL.alt+GLSL.azar+TIPO+POSAR+`uniform float uReloj;uniform vec4 uClips[16];in vec4 iA;in vec2 iB;out vec3 vP,vN;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;
void main(){int sl=ranura(),tipo=int(iB.x);gl_Position=vec4(2.,2.,2.,1.);vec4 z=vec4(azar2(iA.xy),azar2(iA.yx+3.),azar2(iA.xy+7.),azar2(iA.xy+11.));int pi=int(hueso.w);if(!lleva(tipo,z.w)||pi==14||pi==16||pi==17)return;
  vec4 clip=uClips[int(iB.y)];vec3 p;mat3 g;doblar(clip,mod(uReloj*(22.+6.*z.y)+z.x*clip.y,clip.y),p,g);
  float c=cos(iA.z),s=sin(iA.z);mat3 M=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vP=vec3(iA.x,alt(iA.xy),iA.y)+M*p*(.95+.09*z.z);vN=M*g*nor.xyz;
  vQue=ivec2(tipo,sl);vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);vAzar=z;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragment:VESTIR+GLSL.luz+`in vec3 vP,vN;void main(){vec3 c;float br,me;vestir(c,br,me);vec3 v=normalize(uCam-vP),n=normalize(vN);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;c=iluminar(c*mix(.45,1.,vCuerpo.w),n,sombraTerreno(vP.xz)*sombraLocal(vP));salida=vec4(revelar(aire(c,vP)),1.);}`}))
    m.frustumCulled=false;scene.add(m);return {m,g,a,b}
  })
  let px=1e9,pz=1e9,antes=null
  world.cadaCuadro.push(hora=>{
    const c=world.camera.position,cerca=Math.hypot(c.x-1800,c.z+300)<6500,q=hora>18.4;for(const k of capas)k.m.visible=cerca;if(!cerca||q===antes&&Math.hypot(c.x-px,c.z-pz)<6)return;px=c.x;pz=c.z;antes=q
    const o=todos.filter(v=>q||!v.solo).map(v=>[(v.x-c.x)**2+(v.z-c.z)**2,v]).filter(([d])=>d<240**2).sort((a,b)=>a[0]-b[0]);let i=0
    capas.forEach((k,j)=>{let n=0;for(;n<tope[j]&&i<o.length;i++,n++){const v=o[i][1],e=q?v.tarde:v.dia;k.a.array.set([v.x,v.z,v.hacia,0],n*4);k.b.array.set([e[0],CLIP[e[1]]],n*2)}k.g.instanceCount=n;k.a.needsUpdate=k.b.needsUpdate=true})
  })
}
export function tiros(world,figuras){
  const {scene,ligero,convoy}=world,tope=ligero?[6,40]:[40,220],tipo=indiceTipo('paisano')
  const capas=(ligero?['cab2','cab3']:['cab1','cab3']).map((n,c)=>{
    const g=figuras.mallas[n](),a=new T.InstancedBufferAttribute(new Float32Array(tope[c]*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',a)
    const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{...figuras.uniforms,uPaleta:world.tropas.comunes.uPaleta,uMasc:{value:mascaras},uAires:world.tropas.comunes.uAires,uHuesos:{value:figuras.huesos.cab}},
      vertex:GLSL.alt+GLSL.azar+TIPO+POSAR+`uniform float uReloj;uniform vec4 uAires[3];in vec4 iA;out vec3 vP,vN;flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;
void main(){int sl=ranura();gl_Position=vec4(2.,2.,2.,1.);if(sl==19)return;vec4 z=vec4(azar2(iA.xy),azar2(iA.yx+3.),azar2(iA.xy+7.),azar2(iA.xy+11.));vec4 clip=uAires[0];vec3 p;mat3 g;doblar(clip,fract(uReloj*.12+z.x)*clip.y,p,g);
  float c=cos(iA.z),s=sin(iA.z);mat3 M=mat3(c,0.,-s,0.,1.,0.,s,0.,c);p*=.97;vP=vec3(iA.x,alt(iA.xy),iA.y)+M*p;vN=M*g*nor.xyz;
  vQue=ivec2(${tipo},sl);vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);vAzar=vec4(z.x*.92,.5,.5,.6);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragment:VESTIR+GLSL.luz+`in vec3 vP,vN;void main(){vec3 c;float br,me;vestir(c,br,me);vec3 v=normalize(uCam-vP),n=normalize(vN);if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;float s=sombraTerreno(vP.xz)*sombraLocal(vP);c=iluminar(c*mix(.45,1.,vCuerpo.w),n,s);salida=vec4(revelar(aire(c,vP)),1.);}`}))
    m.frustumCulled=false;scene.add(m);return {m,g,a}
  })
  let px=1e9,pz=1e9
  world.cadaCuadro.push(()=>{
    const c=world.camera.position,cerca=Math.hypot(c.x-1800,c.z+300)<6500;for(const k of capas)k.m.visible=cerca;if(!cerca||Math.hypot(c.x-px,c.z-pz)<6)return;px=c.x;pz=c.z
    const o=convoy.filter(v=>v[4]<=.94).map(v=>[(v[0]-c.x)**2+(v[1]-c.z)**2,v]).filter(([d])=>d<200**2).sort((a,b)=>a[0]-b[0]);let i=0
    capas.forEach((k,j)=>{let n=0;for(;n<tope[j]&&i<o.length*2;i++,n++){const v=o[i>>1][1],x=i&1?.5:-.5,z=3.05,s=Math.sin(v[2]),e=Math.cos(v[2]);k.a.array.set([v[0]+x*e+z*s,v[1]-x*s+z*e,v[2],0],n*4)}k.g.instanceCount=n;k.a.needsUpdate=true})
  })
}
