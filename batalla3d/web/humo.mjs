// Humo de fusilería y artillería, fogonazos, impactos y los que quedan en el campo.
import * as T from 'three'
import {GLSL,material} from './comun.mjs'
import {TRAMO} from './tropas.mjs'
import {altura} from './terreno.mjs'
import {NOMBRES,esJinete,indiceTipo} from './figuras.mjs'
function nubecilla(){
  const n=128,c=document.createElement('canvas');c.width=n*2;c.height=n*2;const g=c.getContext('2d');let s=11;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32
  for(let q=0;q<4;q++){const ox=(q&1)*n+n/2,oy=(q>>1)*n+n/2;for(let i=0;i<64;i++){const a=r()*6.28,d=Math.sqrt(r())*34,k=9+r()*18,x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d,l=170+Math.round((1-(y-oy+34)/68)*70+r()*15),f=g.createRadialGradient(x,y,0,x,y,k);f.addColorStop(0,`rgba(${l},${l},${l},.20)`);f.addColorStop(1,`rgba(${l},${l},${l},0)`);g.fillStyle=f;g.fillRect(x-k,y-k,2*k,2*k)}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=false;return t
}
export function humo(world,tr){
  const {scene,ligero}=world,q=[]
  // clase: 0 fusil, 1 cañón, 2 bruma de combate, 3 fogonazo de fusil, 4 fogonazo de cañón, 5 impacto
  tr.bns.forEach((b,j)=>{
    if(b.sirve||b.u.personaje)return
    if(b.cañon)for(let i=0;i<b.hombres;i++){for(let k=0;k<(ligero?2:4);k++)q.push(j,i,1,k);q.push(j,i,4,0);q.push(j,i,5,0)}
    else if(!esJinete(b.tipo)&&b.u.claves.some(k=>k.fuego)){const m=Math.min(1,b.hombres/600);for(let k=0;k<(ligero?10:34)*m;k++)q.push(j,k,0,k);for(let k=0;k<(ligero?4:14);k++)q.push(j,k,3,k);for(let k=0;k<(ligero?4:8)*m-1;k++)q.push(j,k,2,k)}
  })
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
  const a=new T.InstancedBufferAttribute(Uint16Array.from(q),4);a.gpuType=T.IntType;g.setAttribute('quien',a);g.instanceCount=q.length/4
  const m=new T.Mesh(g,material({transparent:true,depthWrite:false,uniforms:{...tr.comunes,uNube:{value:nubecilla()}},blending:T.CustomBlending,vertex:GLSL.alt+TRAMO+`
in uvec4 quien;uniform vec3 uCam;uniform float uReloj,uAlto;uniform vec2 uViento;
out vec2 vU;out vec3 vP;flat out vec4 vK;
void main(){
  int b=int(quien.x),cl=int(quien.z);float i=float(quien.y),k=float(quien.w);gl_Position=vec4(2.,2.,2.,1.);
  float fu=est(b,7).z,sem=float(b)*13.7+i*3.1+k*7.7;if(fu<.05||est(b,5).w<1.||(cl==0||cl==3)&&hz(sem+.5)>fu)return;
  float L=cl==0?15.:cl==1||cl==4||cl==5?18.18:cl==2?46.:3.1,t0=cl==1||cl==4||cl==5?hz(i*3.3+float(b)*1.7)*18.18:hz(sem)*L;
  float n=floor((uReloj+t0)/L),e=uReloj+t0-n*L,z=n*17.3+sem;
  vec4 fr=est(b,3);float idx=cl==1||cl==4||cl==5?i:floor(hz(z)*fr.x);Sitio s=sitio(b,idx);
  vec2 p=s.p;float y=piso(p),R=1.,al=0.,h=1.4,brillo=0.;
  if(cl==0){float u=e/L;p+=s.d*(1.5+2.2*(1.-exp(-e*2.5))+hz(z+3.)*1.5)+uViento*e*(.45+.4*hz(z+5.));h=1.5+e*(.16+.22*hz(z+1.));R=.8+5.2*(1.-exp(-e*.35))+e*.22;al=mix(.5,.78,smoothstep(200.,600.,est(b,6).y))*smoothstep(0.,.3,e)*pow(1.-u,1.6);}
  else if(cl==1){float u=e/L;p+=s.d*(2.+(6.+k*2.6)*(1.-exp(-e*3.)))+uViento*e*(.5+.12*k);h=1.4+e*(.25+.1*k);R=1.1+k*.3+6.5*(1.-exp(-e*.55))+e*.25;al=.9*smoothstep(0.,.10,e)*pow(1.-u,1.7);}
  else if(cl==2){float u=e/L;p+=uViento*e*.55+(vec2(hz(z+2.),hz(z+4.))-.5)*70.;h=9.+18.*hz(z+6.)+e*.25;R=26.+34.*hz(z+7.)+e*.7;al=.40*sin(3.14159*u);}
  else if(cl==3){if(e>.09)return;p+=s.d*1.7;h=1.52;R=.42+.2*hz(z);al=1.;brillo=9.;}
  else if(cl==4){if(e>.13)return;p+=s.d*2.6;h=1.25;R=1.8;al=1.;brillo=12.;}
  else{float v=e-1.6;if(v<0.||v>2.6)return;p+=s.d*(700.+500.*hz(z))+vec2(-s.d.y,s.d.x)*(hz(z+1.)-.5)*160.;y=alt(p);h=.5+3.4*v-1.9*v*v*.62;R=.7+1.5*v;al=.75*(1.-v/2.6);brillo=-1.;}
  vP=vec3(p.x,y+h,p.y);vec3 v=uCam-vP;float d=length(v);v/=d;float px=d*uAlto;
  if((cl==3||cl==0)&&d>5200.||cl==5&&d>1800.)return;
  R=max(R,px*(cl==4?3.2:cl==3?1.4:cl==1?3.:1.8));al*=smoothstep(1.5,R*1.6+1.5,d);
  vec3 der=normalize(vec3(v.z,0.,-v.x)+1e-5),arr=cross(v,der);float gi=hz(z+8.)*6.28+e*.05;vec2 c=vec2(position.x*cos(gi)-position.y*sin(gi),position.x*sin(gi)+position.y*cos(gi));
  vP+=(der*c.x+arr*c.y)*R;int ce=int(hz(z+9.)*4.);vU=(vec2(float(ce&1),float(ce>>1))+position.xy*.5+.5)*.5;vK=vec4(al,brillo,c.y,hz(z+4.));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,fragment:GLSL.luz+`uniform sampler2D uNube;in vec2 vU;in vec3 vP;flat in vec4 vK;void main(){
  vec4 t=texture(uNube,vU);vec2 q=fract(vU*2.)*2.-1.;float r2=dot(q,q);
  if(vK.y>1.){float f=exp(-r2*7.)+.4*exp(-abs(q.x*q.y)*60.-r2*3.);salida=vec4(vec3(1.,.62,.24)*f*1.6+vec3(1.,.9,.7)*exp(-r2*22.),0.);return;}
  float textura=texture(uNube,fract(vU*3.+vec2(.005*uReloj,0.))).a;
  float a=t.a*vK.x*(.72+.65*textura)*(1.-smoothstep(.42,1.,r2));if(a<.004)discard;float s=sombraTerreno(vP.xz);
  vec3 k=vK.y<0.?vec3(.15,.11,.07):vec3(.61,.60,.575);float luz=.4+.53*t.r-.18*textura;
  vec3 c=k*(uCielo*1.25+uLuz*s*(.16+.40*luz)+uHalo*.5*pow(max(dot(normalize(vP-uCam),uSol),0.),4.));
  c=revelar(aire(c,vP));salida=vec4(c*a,a);}`}))
  m.material.blendSrc=T.OneFactor;m.material.blendDst=T.OneMinusSrcAlphaFactor;m.material.blendEquation=T.AddEquation
  m.frustumCulled=false;m.renderOrder=5;scene.add(m)
}
// Un caído por cada muerto o herido del parte. Aparecen donde y cuando su unidad perdió hombres.
const BAJAS={aliados:5221,franceses:4761}
export function caidos(world,tr){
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
  const m=new T.Mesh(g,material({side:T.DoubleSide,uniforms:{uAtlas:{value:at.color},uHora:{value:0},uAltoK:tr.comunes.uAlto},vertex:GLSL.alt+`in vec4 iA;in vec2 iB;uniform float uHora,uAltoK;uniform vec3 uCam;out vec2 vU;out vec3 vP;
void main(){gl_Position=vec4(2.,2.,2.,1.);float d=distance(uCam.xz,iA.xy);if(uHora<iA.z||d>3500.)return;float c=cos(iA.w),s=sin(iA.w),R=max(1.28,d*uAltoK*1.5);vec2 p=vec2(position.x*c-position.z*s,position.x*s+position.z*c)*R+iA.xy;
  vP=vec3(p.x,alt(p)+.16+d*.0012,p.y);vU=(vec2(iB.x,${NOMBRES.length*2}.)+vec2(position.x*.48+.5,.5-position.z*.48))/vec2(${at.cols}.,${at.filas}.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+`uniform sampler2D uAtlas;in vec2 vU;in vec3 vP;void main(){vec4 c=texture(uAtlas,vU);if(c.a<.25)discard;salida=vec4(revelar(aire(iluminar(pow(c.rgb/c.a,vec3(2.))*.85,vec3(0.,1.,0.),sombraTerreno(vP.xz)),vP)),1.);}`}))
  m.frustumCulled=false;m.renderOrder=2;world.scene.add(m);world.cadaCuadro.push(h=>{m.material.uniforms.uHora.value=h})
  return datos
}
