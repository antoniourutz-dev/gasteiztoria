// El Zadorra: una cinta sobre el eje del río con la lámina en su cota.
import * as T from 'three'
import {BASE,GLSL,material} from './comun.mjs'
export function rio(world,puntos){
  const n=puntos.length,p=new Float32Array(n*6),uv=new Float32Array(n*4),ix=[]
  let s=0
  for(let i=0;i<n;i++){
    const a=puntos[Math.max(0,i-1)],b=puntos[Math.min(n-1,i+1)],c=puntos[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,w=17.5+3.5*Math.sin(i*.83)+2*Math.sin(i*2.3)
    if(i)s+=Math.hypot(c[0]-puntos[i-1][0],c[1]-puntos[i-1][1])
    for(const k of [0,1]){const q=k?1:-1;p.set([c[0]-dz/l*w*q,c[2]-BASE,c[1]+dx/l*w*q],(i*2+k)*3);uv.set([q,s],(i*2+k)*2)}
    if(i<n-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix)
  const m=new T.Mesh(g,material({side:T.DoubleSide,transparent:true,
    vertex:GLSL.alt+`out vec3 vP;out vec2 vU;void main(){vP=position;vP.y=min(vP.y,alt(vP.xz)+.35+0.);vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragment:GLSL.luz+GLSL.azar+`in vec3 vP;in vec2 vU;
void main(){
  float d=distance(vP,uCam),k=1.-smoothstep(150.,1500.,d);
  vec2 q=vP.xz*.55+vec2(ruido(vP.xz*.13),ruido(vP.zx*.13))*1.6-uReloj*vec2(.35,.12);
  float a=ruido(q)+.5*ruido(q*2.7+uReloj*.3),b=ruido(q+vec2(.4,0.))+.5*ruido(q*2.7+vec2(.4,0.)+uReloj*.3),e=ruido(q+vec2(0.,.4))+.5*ruido(q*2.7+vec2(0.,.4)+uReloj*.3);
  vec3 n=normalize(vec3((a-b)*.16*k,1.,(a-e)*.16*k)),v=normalize(uCam-vP);
  float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
  // La ribera se refleja en lo bajo; cerca de la orilla se ve el fondo.
  float o=abs(vU.x)+(ruido(vP.xz*.22)-.5)*.30+(ruido(vP.xz*1.1)-.5)*.07,playa=smoothstep(.62,.98,o);
  vec3 r=reflect(-v,n),c=mix(vec3(.028,.042,.026),vec3(.05,.07,.04),a*.5)*(uCielo+uLuz*.4);
  float s=sombraTerreno(vP.xz)*sombraLocal(vP);
  c=mix(c,vec3(.16,.135,.085)*(uCielo+uLuz*.5),playa*.6);float ar=smoothstep(.10+.17*ruido(vec2(vU.y*.045,3.)),.02,r.y)*.75;
  c=mix(c,mix(mix(uBruma,uCielo,smoothstep(0.,.5,r.y)),vec3(.05,.065,.03)*(uCielo+uLuz*.5),ar),f)+uLuz*pow(max(dot(r,uSol),0.),180.)*2.2*s;
  salida=vec4(revelar(aire(c*(.65+.35*s),vP)),.97*(1.-smoothstep(.90,1.,o)));
}`}))
  m.renderOrder=1;m.frustumCulled=false;world.scene.add(m)
}
