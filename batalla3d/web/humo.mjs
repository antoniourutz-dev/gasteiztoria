// Humo de fusilería y artillería, fogonazos, impactos y los que quedan en el campo.
import * as T from 'three'
import {GLSL,foto,material} from './comun.mjs'
import {DESCARGA,GESTO,TRAMO} from './tropas.mjs'
import {altura} from './terreno.mjs'
import {CLIP,NOMBRES,POSAR,TIPO,VESTIR,esJinete,indiceTipo} from './figuras.mjs'
export const nubesDeHumo=(base,avance)=>Promise.all(['a','b'].map(n=>foto(base+'figuras/humo-'+n+'.webp',{nitida:1,alfa:n==='a',avance})))
// Cada nube lleva la luz que recibiría desde seis lados; aquí se mezcla según dónde esté el sol de verdad.
const CARTEL=`
uniform float uReloj,uAlto;uniform vec3 uCam,uSol;uniform vec2 uViento;
out vec2 vU,vQ;out vec3 vP;out float vH;flat out vec4 vK;flat out vec3 vL,vA;
// centro, radio, giro, semilla; alfa, brillo, erosión y calor
void cartel(vec3 o,float R,float gi,float z,vec4 k,float suelo){
  vec3 v=uCam-o;float d=length(v);v/=d;vec3 der=normalize(vec3(v.z,0.,-v.x)+1e-5),arr=cross(v,der);float c=cos(gi),s=sin(gi);
  vec3 ax=der*c+arr*s,ay=arr*c-der*s;vP=o+(ax*position.x+ay*position.y)*R;vQ=position.xy;
  float ce=floor(hz(z+9.)*8.);vU=(vec2(mod(ce,4.),floor(ce/4.))+vec2(position.x,-position.y)*.485+.5)/vec2(4.,2.);
  vL=vec3(dot(uSol,ax),dot(uSol,ay),dot(uSol,v));vA=vec3(ax.y,ay.y,v.y);vK=k;vH=(vP.y-suelo)/max(.25,R*.35);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
const PINTA=GLSL.luz+`uniform sampler2D uNubeA,uNubeB;in vec2 vU,vQ;in vec3 vP;in float vH;flat in vec4 vK;flat in vec3 vL,vA;
float lado(vec3 d,vec3 a,vec3 b){vec3 q=d*d,s=mix(b,a,step(vec3(0.),d));return dot(q,s);}
void main(){
  float r2=dot(vQ,vQ);
  if(vK.y>1.){
    float an=atan(vQ.y,vQ.x),dientes=.55+.45*sin(an*7.+vK.w*40.)*sin(an*3.+vK.w*17.);float f=exp(-r2*mix(16.,4.5,dientes))*smoothstep(1.,.5,r2);
    salida=vec4((vec3(1.,.50,.14)*f*1.5+vec3(1.,.86,.55)*exp(-r2*20.)*1.6)*vK.x,0.);return;
  }
  vec4 a=texture(uNubeA,vU);vec3 b=texture(uNubeB,vU).rgb;
  float al=smoothstep(vK.z*.75,vK.z*.75+.55+.4*(1.-vK.z),a.a)*vK.x*clamp(vH,0.,1.)*smoothstep(1.,.82,r2);if(al<.004)discard;
  float s=sombraTerreno(vP.xz);
  vec3 k=vK.y<0.?vec3(.16,.115,.07):vec3(.80,.78,.745);
  vec3 ci=mix(uCielo,vec3(dot(uCielo,vec3(.3,.55,.15))),.4);
  float mu=max(dot(normalize(vP-uCam),uSol),0.);
  vec3 c=k*(uLuz*s*(lado(vL,a.rgb,b)*.62+.05+.28*pow(mu,5.)*(1.-a.a*.6))+ci*(lado(vA,a.rgb,b)*.75+.18)+uSuelo*lado(-vA,a.rgb,b)*.35);
  c=mix(c,vec3(2.4,.95,.25),vK.w);
  c=revelar(aire(c,vP));salida=vec4(c*al,al);}`
export function humo(world,tr,[na,nb]){
  const {scene,ligero}=world,q=[],nubes={uNubeA:{value:na},uNubeB:{value:nb}}
  // clase: 0 fusil, 1 cañón, 2 bruma de combate, 3 fogonazo de fusil, 4 fogonazo de cañón, 5 impacto
  tr.bns.forEach((b,j)=>{
    if(b.sirve||b.u.personaje)return
    if(b.cañon)for(let i=0;i<b.hombres;i++){for(let k=0;k<(ligero?3:6);k++)q.push(j,i,1,k);q.push(j,i,4,0);q.push(j,i,5,0);q.push(j,i,5,1)}
    else if(!esJinete(b.tipo)&&b.u.claves.some(k=>k.fuego)){const m=Math.min(1,b.hombres/600);for(let k=0;k<(ligero?10:34)*m;k++)q.push(j,k,0,k);for(let k=0;k<(ligero?6:22);k++)q.push(j,k,3,k);for(let k=0;k<(ligero?4:8)*m-1;k++)q.push(j,k,2,k)}
  })
  const plano=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g}
  const mezcla=m=>{m.material.blendSrc=T.OneFactor;m.material.blendDst=T.OneMinusSrcAlphaFactor;m.material.blendEquation=T.AddEquation;m.frustumCulled=false;m.renderOrder=5;scene.add(m);return m}
  const g=plano(),a=new T.InstancedBufferAttribute(Uint16Array.from(q),4);a.gpuType=T.IntType;g.setAttribute('quien',a);g.instanceCount=q.length/4
  mezcla(new T.Mesh(g,material({transparent:true,depthWrite:false,uniforms:{...tr.comunes,...nubes},blending:T.CustomBlending,vertex:GLSL.alt+TRAMO+DESCARGA+CARTEL+`
in uvec4 quien;uniform float uCerca,uDiafano;
void main(){
  int b=int(quien.x),cl=int(quien.z);float i=float(quien.y),k=float(quien.w);gl_Position=vec4(2.,2.,2.,1.);
  float fu=est(b,7).z,sem=float(b)*13.7+i*3.1+k*7.7;if(fu<.05||est(b,5).w<1.||(cl==0||cl==3)&&hz(sem+.5)>fu)return;
  vec4 fr=est(b,3);bool boca=cl==1||cl==4||cl==5,fusil=cl==0||cl==3;
  float idx=boca?i:floor(hz(sem)*fr.x),L=boca?18.:cl==2?46.:16.,t0=boca?fase(i,float(b))*18.:hz(sem)*L;
  float n=floor((uReloj+t0)/L),e=uReloj+t0-n*L,z=boca?n*17.3+sem:cl==2?n*17.3+sem:sem;
  if(fusil)e=mod((ciclo(b,idx,uReloj)-.0625)*16.,16.);else if(cl==2)idx=floor(hz(z)*fr.x);
  if(cl==3&&e>.09||cl==4&&e>.14||cl==5&&(e<1.6||e>5.4))return;
  Sitio s=sitio(b,idx);vec2 p=s.p;float y=piso(p),R=1.,al=0.,h=1.4,brillo=0.,ero=0.,calor=0.,d0=distance(uCam,vec3(p.x,y+1.5,p.y));
  if(fusil&&d0<uCerca*.94)return;
  if(cl==0){float u=e/L;p+=s.d*(1.7+2.4*(1.-exp(-e*2.5))+hz(z+3.)*1.5)+uViento*e*(.45+.4*hz(z+5.));h=1.5+e*(.12+.20*hz(z+1.));R=.7+4.6*(1.-exp(-e*.38))+e*.24;al=mix(.55,.9,smoothstep(200.,600.,est(b,6).y))*smoothstep(0.,.18,e)*pow(1.-u,1.3);ero=u*.8;}
  else if(cl==1){float u=e/L;p+=s.d*(2.+(5.+k*2.1)*(1.-exp(-e*3.2)))+uViento*e*(.5+.10*k)+vec2(-s.d.y,s.d.x)*(hz(z+2.)-.5)*(1.+e*.35);h=1.35+e*(.22+.09*k);R=.9+k*.25+5.6*(1.-exp(-e*.6))+e*.28;al=.96*smoothstep(0.,.06,e)*pow(1.-u,1.4);ero=u*.85;calor=.55*exp(-e*14.);}
  else if(cl==2){float u=e/L;p+=uViento*e*.55+(vec2(hz(z+2.),hz(z+4.))-.5)*70.;h=7.+16.*hz(z+6.)+e*.25;R=26.+34.*hz(z+7.)+e*.7;al=.42*sin(3.14159*u);ero=.25;}
  else if(cl==3){p+=s.d*1.9;h=1.5;R=.55+.3*hz(z);al=1.-e*8.;brillo=9.;}
  else if(cl==4){p+=s.d*2.9;h=1.2;R=2.6;al=1.-e*4.;brillo=12.;}
  else{float v=e-1.6;p+=s.d*(700.+500.*hz(z))+vec2(-s.d.y,s.d.x)*(hz(z+1.)-.5)*160.;p+=(vec2(hz(z+3.),hz(z+4.))-.5)*1.5*k;y=alt(p);float u=v/3.8;h=k<.5?.3+5.2*v*exp(-v*.9):.5+.8*v;R=k<.5?.6+1.7*(1.-exp(-v*2.5)):.8+2.6*(1.-exp(-v));al=.95*(1.-u)*smoothstep(0.,.05,v);ero=u;brillo=-1.;p+=uViento*v*.5;}
  vec3 o=vec3(p.x,y+h,p.y);float d=distance(uCam,o),px=d*uAlto;
  if(fusil&&d>5200.||cl==5&&d>1800.)return;
  R=max(R,px*(cl==4?3.2:cl==3?1.4:cl==1?3.:1.8));al*=smoothstep(R*.15,R*1.25+.6,d);if(uDiafano>0.)al*=smoothstep(uDiafano+R*.5,uDiafano*1.5+R*1.6+1.,d);
  cartel(o,R,cl==5?0.:(hz(z+8.)-.5)*1.6+(hz(z+2.5)-.5)*e*.09,z,vec4(al,brillo,ero,brillo>1.?hz(z+4.):calor),y);
}`,fragment:PINTA})))
  // Balas de cañón que dan cerca: surtidor de tierra, terrones y polvo.
  {
    const uImp={value:world.impactos.map(v=>new T.Vector4(...v))},g=plano(),I=[];for(let i=0;i<4;i++)for(let k=0;k<9;k++)I.push(i,k)
    const a=new T.InstancedBufferAttribute(Uint16Array.from(I),2);a.gpuType=T.IntType;g.setAttribute('cual',a);g.instanceCount=36
    const m=mezcla(new T.Mesh(g,material({transparent:true,depthWrite:false,uniforms:{...tr.comunes,...nubes,uImp},blending:T.CustomBlending,vertex:GLSL.alt+TRAMO+CARTEL+`
in uvec2 cual;uniform vec4 uImp[4];
void main(){vec4 q=uImp[int(cual.x)];float k=float(cual.y),e=uReloj-q.z,z=q.w+k*3.7;gl_Position=vec4(2.,2.,2.,1.);if(e<0.||e>7.)return;
  bool chorro=k<5.;float an=hz(z)*6.28,y=alt(q.xy),v=1.-exp(-e*(chorro?4.2:2.2)),u=e/(chorro?2.6:7.);if(u>1.)return;
  vec2 p=q.xy+vec2(cos(an),sin(an))*(chorro?.25+.9*v*hz(z+1.):.6+2.6*v*hz(z+2.))+uViento*e*(chorro?.12:.35);
  float h=chorro?(1.2+3.4*hz(z+3.)*(1.-k*.12))*v-2.2*e*e*.35:.5+.7*v+e*.10,R=chorro?.35+1.05*v:.7+2.1*v+e*.18;
  cartel(vec3(p.x,y+max(.1,h),p.y),R,(hz(z+5.)-.5)*3.,z,vec4((chorro?.98:.62)*smoothstep(0.,.04,e)*pow(1.-u,1.3),-1.,u*.85,0.),y-.3);}`,fragment:PINTA})))
    const t=new T.InstancedBufferGeometry();t.setAttribute('position',new T.Float32BufferAttribute([-1,-.7,0,1,-.8,.3,.2,1,-.2,-1,-.7,0,.2,1,-.2,-.3,-.2,1,1,-.8,.3,-.3,-.2,1,.2,1,-.2],3));const J=[];for(let i=0;i<4;i++)for(let k=0;k<70;k++)J.push(i,k)
    const b=new T.InstancedBufferAttribute(Uint16Array.from(J),2);b.gpuType=T.IntType;t.setAttribute('cual',b);t.instanceCount=280
    const n=new T.Mesh(t,material({side:T.DoubleSide,uniforms:{...tr.comunes,uImp},vertex:GLSL.alt+TRAMO+`in uvec2 cual;uniform vec4 uImp[4];uniform float uReloj;out vec3 vP;flat out float vK;
void main(){vec4 q=uImp[int(cual.x)];float k=float(cual.y),e=uReloj-q.z,z=q.w+k*2.13;gl_Position=vec4(2.,2.,2.,1.);if(e<0.||e>9.)return;
  float an=hz(z)*6.28,f=hz(z+1.),w=1.1+3.6*f*f,s=3.5+6.5*hz(z+2.),T=2.*s/9.8,te=min(e,T);vec2 p=q.xy+vec2(cos(an),sin(an))*w*te;float r=.018+.075*pow(hz(z+4.),3.);
  float a=te*(6.+9.*hz(z+5.)),c=cos(a),d=sin(a);vec3 o=position;o.yz=mat2(c,d,-d,c)*o.yz;o.xy=mat2(c,-d,d,c)*o.xy;
  vP=vec3(p.x,alt(p)+max(.01,s*te-4.9*te*te),p.y)+o*r;vK=hz(z+6.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragment:GLSL.luz+`in vec3 vP;flat in float vK;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,uCam-vP)<0.)n=-n;salida=vec4(revelar(aire(iluminar(mix(vec3(.10,.068,.04),vec3(.20,.15,.09),vK),n,sombraTerreno(vP.xz)),vP)),1.);}`}))
    n.frustumCulled=false;scene.add(n)
    world.cadaCuadro.push((h,reloj)=>{let vivo=false;world.impactos.forEach((v,i)=>{uImp.value[i].set(...v);if(reloj>=v[2]&&reloj<v[2]+9)vivo=true});m.visible=n.visible=vivo})
  }
  // Junto a la cámara, el disparo de cada hombre: fogonazo en la boca, cebo en la cazoleta y el humo que queda.
  if(ligero)return
  const N=300,C=7,g2=plano(),qu=new T.InstancedBufferAttribute(new Uint16Array(N*C*4),4);qu.gpuType=T.IntType;qu.setUsage(T.DynamicDrawUsage);g2.setAttribute('quien',qu);g2.instanceCount=0
  const m2=mezcla(new T.Mesh(g2,material({transparent:true,depthWrite:false,uniforms:{...tr.comunes,...nubes},blending:T.CustomBlending,vertex:GLSL.alt+TRAMO+TIPO+GESTO+CARTEL+`
in uvec4 quien;uniform float uDiafano;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);int b=int(quien.x),cl=int(quien.z),clip,post;float idx=float(quien.y),cu;gesto(b,idx,uReloj,clip,cu,post);
  if(clip!=${CLIP.fuego}&&clip!=${CLIP.rodilla})return;
  float t=uReloj-(ciclo(b,idx,uReloj)-.0625)*16.,e=uReloj-t;if(e<0.)e+=16.;float z=idx*3.7+float(b)*11.3+float(cl)*5.1+floor((uReloj-e)*.5)*2.3;
  if(cl<2&&e>(cl==0?.075:.16)||e>13.)return;
  Sitio s=sitio(b,idx);if(s.ver<.5)return;float y=piso(s.p),h=clip==${CLIP.rodilla}?1.06:1.44;vec2 d=s.d,l=vec2(d.y,-d.x);
  vec3 cebo=vec3(s.p.x,y+h+.05,s.p.y)+vec3(d.x,0.,d.y)*.42-vec3(l.x,0.,l.y)*.12,boca=cebo+vec3(d.x,0.,d.y)*1.12;vec3 o=boca;float R=.3,al=1.,br=0.,ero=0.,cal=0.;
  if(cl==0){o+=vec3(d.x,0.,d.y)*.22;R=.42+.2*hz(z);br=9.;al=1.-e*7.;}
  else if(cl==1){o=cebo+vec3(0.,.10,0.);R=.17;br=9.;al=1.-e*5.;}
  else if(cl==2){o=cebo+vec3(0.,.12+e*.35,0.)+vec3(uViento.x,0.,uViento.y)*e*.35;R=.12+.75*(1.-exp(-e*1.1))+e*.05;al=.75*smoothstep(0.,.05,e)*pow(max(0.,1.-e/6.),1.6);ero=e/7.;}
  else{float k=float(cl)-3.,u=e/13.,v=1.-exp(-e*(5.-k*.6));o+=vec3(d.x,0.,d.y)*(.3+v*(.6+k*.75))+vec3(uViento.x,0.,uViento.y)*e*(.32+.10*k)+vec3(hz(z+1.)-.5,.25+.5*hz(z+2.),hz(z+3.)-.5)*(.25*v+e*.16);R=.16+(.42+.13*k)*v+1.5*(1.-exp(-e*.33))+e*.07;al=.92*smoothstep(0.,.03,e)*pow(max(0.,1.-u),1.5);ero=u*.9;cal=.7*exp(-e*22.);}
  float D=distance(uCam,o);al*=smoothstep(R*.1,R*.9+.25,D);if(uDiafano>0.)al*=smoothstep(uDiafano+R*.5,uDiafano*1.5+R*1.6+1.,D);if(br>1.)al*=smoothstep(.35,2.6,D);
  cartel(o,R,(hz(z+8.)-.5)*5.+(hz(z+2.5)-.5)*e*.2,z,vec4(al,br,min(ero,.95),br>1.?hz(z+4.):cal),y);
}`,fragment:PINTA})))
  world.cadaCuadro.push(()=>{
    // De lejos a cerca, para que las nubes se tapen en orden.
    const l=world.junto??[],n=Math.min(N,l.length);let k=0
    for(let i=n-1;i>=0;i--){if(l[i][3])continue;for(let c=C-1;c>=0;c--){qu.array[k*4]=l[i][1];qu.array[k*4+1]=l[i][2];qu.array[k*4+2]=c;k++}}
    g2.instanceCount=k;m2.visible=k>0;if(k){qu.clearUpdateRanges();qu.addUpdateRange(0,k*4);qu.needsUpdate=true}
  })
}
// Un caído por cada muerto o herido del parte. Aparecen donde y cuando su unidad perdió hombres.
const BAJAS={aliados:5221,franceses:4761}
export function caidos(world,tr,figuras){
  let s=621;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32,lista={aliados:[],franceses:[]}
  for(const u of tr.unidades){
    if(u.pieza||u.personaje)continue
    let v=1
    for(let i=1;i<u.claves.length;i++){
      const a=u.claves[i-1],b=u.claves[i],w=b.v??v;if(w<v&&b.t<=19.2&&b.f!=='R')lista[u.bando].push({u,a,b,n:(v-w)*u.n});v=w
    }
  }
  const datos=[],extra=[]
  for(const bando of ['aliados','franceses']){
    const suma=lista[bando].reduce((q,l)=>q+l.n,0)
    for(const l of lista[bando]){
      const n=Math.round(l.n/suma*BAJAS[bando]),b0=tr.bns[l.u.bns[0]],ancho=Math.min(900,b0.n/b0.fondo*b0.hombres/2.6*.6)
      for(let i=0;i<n;i++){
        const q=r(),t=l.a.t+(l.b.t-l.a.t)*q,p=l.u.ruta.en(l.a.s+(l.b.s-l.a.s)*Math.pow(q,.8)),d=l.a.mira?[l.a.mira[0]-p[0],l.a.mira[1]-p[1]]:[p[2],p[3]],k=Math.hypot(...d)||1,lat=(r()+r()-1)*ancho*.62,f=(r()-.4)*46
        const x=p[0]+d[0]/k*f-d[1]/k*lat,z=p[1]+d[1]/k*f+d[0]/k*lat
        datos.push(x,z,t,r()*6.283);extra.push(indiceTipo(tr.bns[l.u.bns[i%l.u.bns.length]].tipo),r())
      }
    }
  }
  const at=tr.atlas,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));g.setIndex([0,2,1,0,3,2])
  g.setAttribute('iA',new T.InstancedBufferAttribute(new Float32Array(datos),4));g.setAttribute('iB',new T.InstancedBufferAttribute(new Float32Array(extra),2));g.instanceCount=datos.length/4
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{uAtlas:{value:at.color},uHora:{value:0},uCuerpo:{value:0},uAltoK:tr.comunes.uAlto},vertex:GLSL.alt+`in vec4 iA;in vec2 iB;uniform float uHora,uAltoK,uCuerpo;uniform vec3 uCam;out vec2 vU;out vec3 vP;
void main(){gl_Position=vec4(2.,2.,2.,1.);float d=distance(uCam.xz,iA.xy);if(uHora<iA.z||d>3500.||d<uCuerpo)return;float c=cos(iA.w),s=sin(iA.w),R=max(1.28,d*uAltoK*1.5);vec2 p=vec2(position.x*c-position.z*s,position.x*s+position.z*c)*R+iA.xy;
  vP=vec3(p.x,alt(p)+.16+d*.0012,p.y);vU=(vec2(iB.x,${NOMBRES.length*2}.)+vec2(position.x*.48+.5,.5-position.z*.48))/vec2(${at.cols}.,${at.filas}.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+`uniform sampler2D uAtlas;in vec2 vU;in vec3 vP;void main(){vec4 c=texture(uAtlas,vU);if(c.a<.25)discard;salida=vec4(revelar(aire(iluminar(pow(c.rgb/c.a,vec3(2.))*.85,vec3(0.,1.,0.),sombraTerreno(vP.xz)),vP)),1.);}`}))
  m.frustumCulled=false;m.renderOrder=2;world.scene.add(m)
  // Junto a la cámara, el cuerpo entero: unos tendidos, otros aún incorporados, y algún caballo.
  const VERTICE=caballo=>GLSL.alt+TRAMO+TIPO+POSAR+`
uniform vec3 uCam;uniform float uHora;uniform vec4 uClips[16],uAires[3];in vec4 iA;in vec2 iB;out vec3 vP,vN;${caballo?'':'out mat3 vG;'}flat out ivec2 vQue;flat out vec4 vAzar;out vec2 vMapa;out vec4 vCuerpo;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);if(uHora<iA.z)return;int tipo=int(iB.x);float h=iB.y;
  ${caballo?'':'if(!lleva(tipo,h))return;'}
  float t=(uHora-iA.z)*3600.,fin=h<.22?18.+12.*h:36.;vec3 p;mat3 g;${caballo?'doblar(uAires[2],3.+h*9.,p,g);':'doblar(uClips['+CLIP.cae+'],min(t*16.,fin),p,g);'}
  float c=cos(iA.w),s=sin(iA.w);mat3 M=mat3(c,0.,s,0.,1.,0.,-s,0.,c);
  ${caballo?'mat3 V=mat3(0.,-1.,0.,1.,0.,0.,0.,0.,1.);M=M*V;p.x+=-.30;p.y-=1.;':'p.z+=.5*step(36.,fin);'}
  vec3 o=vec3(iA.x,alt(iA.xy)+${caballo?'.0':'.07'},iA.y);${caballo?'o.xz+=vec2(1.6,.7);':''}
  float e=.8;vec2 pend=vec2(alt(iA.xy+vec2(e,0.))-alt(iA.xy-vec2(e,0.)),alt(iA.xy+vec2(0.,e))-alt(iA.xy-vec2(0.,e)))/(2.*e);
  vP=o+M*p;vP.y+=dot(pend,vP.xz-o.xz);vN=M*g*nor.xyz;${caballo?'':'vG=M*g;'}vQue=ivec2(tipo,ranura());vMapa=mapa;vCuerpo=vec4(pos.xyz*3.2767,nor.w);vAzar=fract(h*vec4(7.3,13.7,29.1,53.9));vAzar.w=.6+.4*vAzar.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
  const PIEL=caballo=>VESTIR+GLSL.luz+`in vec3 vP,vN;${caballo?'':'in mat3 vG;'}void main(){vec3 c;float br,me;vestir(c,br,me);vec3 v=normalize(uCam-vP),n=${caballo?'normalize(vN)':'normalize(mix(vN,vG*(texture(uFn,vMapa).xyz*2.-1.),.92))'};if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;salida=vec4(revelar(aire(figura(c,n,v,vP,vCuerpo.w,br,me,vQue.y==0?1.:0.),vP)),1.);}`
  const N=world.ligero?14:70,R=world.ligero?16:44,cuerpo=(malla,caballo,n,num)=>{
    const g=figuras.mallas[malla](),A=new T.InstancedBufferAttribute(new Float32Array(n*4),4),B=new T.InstancedBufferAttribute(new Float32Array(n*2),2);A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',A);g.setAttribute('iB',B)
    const o=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{...tr.comunes,...figuras.uniforms,uHora:m.material.uniforms.uHora,uHuesos:{value:figuras.huesos[caballo?'cab':'sol']}},vertex:VERTICE(caballo),fragment:PIEL(caballo)}));o.frustumCulled=false;o.visible=false;o.castShadow=false;world.scene.add(o);return {g,A,B,o,n}
  }
  const cs=[cuerpo(world.ligero?'sol2':'sol1',false,world.ligero?14:26),cuerpo('sol2',false,world.ligero?1:N),cuerpo('cab2',true,world.ligero?3:14)]
  const jinete=NOMBRES.map(n=>esJinete(n)),ll=[]
  world.cadaCuadro.push(h=>{
    m.material.uniforms.uHora.value=h;const c=world.camera.position;ll.length=0
    if(world.alturaCam<40)for(let i=0,k=0;i<datos.length;i+=4,k+=2){const x=datos[i]-c.x,z=datos[i+1]-c.z;if(x*x+z*z<R*R&&datos[i+2]<=h)ll.push([x*x+z*z,i,k])}
    ll.sort((a,b)=>a[0]-b[0]);const tope=cs[0].n+cs[1].n,q=[0,0,0];m.material.uniforms.uCuerpo.value=ll.length>tope?Math.sqrt(ll[tope][0]):R
    const pon=(k,i,j)=>{const e=cs[k];if(q[k]>=e.n)return false;e.A.array.set(datos.slice(i,i+4),q[k]*4);e.B.array.set(extra.slice(j,j+2),q[k]*2);q[k]++;return true}
    for(const [,i,j] of ll.slice(0,tope)){pon(0,i,j)||pon(1,i,j);if(jinete[extra[j]]&&extra[j+1]>.35)pon(2,i,j)}
    cs.forEach((e,k)=>{e.g.instanceCount=q[k];e.o.visible=q[k]>0;if(q[k]){e.A.needsUpdate=e.B.needsUpdate=true}})
  })
  return datos
}
