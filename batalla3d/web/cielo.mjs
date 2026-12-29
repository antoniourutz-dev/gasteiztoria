// Cielo, sol y tiempo del 21 de junio de 1813: llovió de noche, amaneció con niebla y abrió a media mañana.
import * as T from 'three'
import SunCalc from 'suncalc'
import {GLSL,foto,material,mix,paso,uniforms as u} from './comun.mjs'
const LAT=42.847,LON=-2.673
// Hora solar local, la de los relojes de 1813: Vitoria va 10 min 41 s por detrás de Greenwich.
export function sol(hora){
  const t=new Date(Date.UTC(1813,5,21)+(hora-LON/15)*36e5),s=SunCalc.getPosition(t,LAT,LON),c=Math.cos(s.altitude)
  return [-Math.sin(s.azimuth)*c,Math.sin(s.altitude),Math.cos(s.azimuth)*c]
}
const mez=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
export function tiempo(hora,camY=0){
  const d=sol(hora),e=Math.asin(d[1])*180/Math.PI
  const dia=paso(-3,14,e),alto=paso(6,40,e),noche=1-paso(-12,-1,e)
  // Cubierto al amanecer, claros desde las nueve.
  const nubes=mix(.78,.34,paso(8,11.5,hora)),tapa=mix(.45,1,paso(7.6,10.4,hora))
  const luz=mez([1,.42,.16],[1,.93,.82],paso(1,26,e)).map(v=>v*2.7*paso(-2.5,9,e)*tapa)
  const cielo=mez(mez([.022,.032,.062],[.16,.19,.235],dia),[.28,.335,.415],alto)
  const baja=1+.52*paso(-6,3,e)*(1-paso(5,26,e));for(let i=0;i<3;i++)cielo[i]*=baja
  const bruma=mez(mez([.026,.04,.075],[.145,.17,.205],paso(-9,3,e)),[.395,.475,.55],paso(3,34,e))
  const halo=mez([.8,.335,.12],[.49,.38,.25],paso(2,32,e)).map(v=>v*paso(-7,2,e)*(1-.4*nubes))
  const niebla=.00058*(1-paso(7.4,10.2,hora))+.00014*(1-paso(10,13,hora))+.00016*paso(15,18,hora)
  u.uSol.value.set(...(d[1]>.01?d:[d[0],.01,d[2]])).normalize()
  u.uLuz.value.set(...luz);u.uCielo.value.set(...cielo);u.uSuelo.value.set(...cielo.map((v,i)=>v*[.52,.46,.34][i]+luz[i]*.045))
  u.uBruma.value.set(...bruma);u.uHalo.value.set(...halo)
  u.uNiebla.value.set(mix(.000098,.00008,paso(8,12,hora)),niebla,.012,8)
  u.uExp.value=mix(mix(1.28,.79,dia),.418,alto)
  return {d,e,nubes,noche}
}
export async function cielo(world,base,avance){
  const [dia,tarde,ocaso]=await Promise.all(['dia','tarde','ocaso'].map(n=>foto(base+'figuras/cielo-'+n+'.webp',{nitida:1,avance})))
  for(const t of [dia,tarde,ocaso]){t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter}
  const m=material({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{uDia:{value:dia},uTarde:{value:tarde},uOcaso:{value:ocaso},uPeso:{value:new T.Vector4()},uDir:{value:new T.Vector3()},uCenit:{value:new T.Vector3()},uBrillo:{value:1}},
    vertex:`out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragment:GLSL.luz+GLSL.azar+`
in vec3 vD;uniform sampler2D uDia,uTarde,uOcaso;uniform vec4 uPeso;uniform float uBrillo;uniform vec3 uDir,uCenit;
vec3 foto(sampler2D s,vec2 u){vec3 e=textureLod(s,u,0.).rgb;e*=e;return e/max(1.-e,vec3(.04));}
void main(){
  vec3 d=normalize(vD);float y=max(d.y,0.),mu=max(dot(d,uDir),0.);
  // La foto gira con el sol: su sol queda en el acimut del nuestro.
  vec2 u=vec2(.5+(atan(d.x,-d.z)-atan(uDir.x,-uDir.z))*.1591549,1.-asin(clamp(y,0.,1.))*.6366198);u.y=min(u.y,.985);
  vec3 c=vec3(0.);
  if(uPeso.x>.01)c+=foto(uDia,u)*uPeso.x;if(uPeso.y>.01)c+=foto(uTarde,u)*uPeso.y;if(uPeso.z>.01)c+=foto(uOcaso,u)*uPeso.z;
  c*=uBrillo;
  vec3 liso=mix(uBruma,uCenit,1.-exp(-y*3.4))+uHalo*pow(mu,5.)*.45*exp(-y*2.2);
  // Niebla del amanecer: nubes bajas que se deshacen.
  float jiron=ruido(d.xz/(y+.12)*1.3+uReloj*.01)*.6+ruido(d.xz/(y+.12)*3.1-uReloj*.013)*.4;
  c=mix(c,uBruma*(.86+.3*jiron)+uHalo*pow(mu,4.)*.5,uPeso.w);
  c=mix(uBruma+uHalo*pow(mu,6.),c,smoothstep(.0,.17,d.y));
  c=mix(c,liso,.10);
  c+=uHalo*(pow(mu,9.)*.22+pow(mu,60.)*.5);
  c+=uLuz*(smoothstep(.99991,.99996,mu)*14.+pow(mu,900.)*.9)*(1.-uPeso.w*.85);
  salida=vec4(revelar(c),1.);
}`})
  const esfera=new T.Mesh(new T.SphereGeometry(10,24,16),m);esfera.frustumCulled=false;esfera.renderOrder=-10;world.scene.add(esfera)
  return hora=>{
    const t=tiempo(hora),v=m.uniforms;v.uDir.value.set(...t.d)
    const dia=paso(-6,20,t.e);v.uCenit.value.set(mix(.008,.064,dia),mix(.018,.155,dia),mix(.04,.275,dia))
    const oc=1-paso(1.5,hora>12?13:7,t.e),ta=hora>12?(1-oc)*(1-paso(17,33,t.e)):0,b=u.uBruma.value,c=v.uCenit.value,l=q=>q.x*.3+q.y*.55+q.z*.15
    v.uPeso.value.set(1-oc-ta,ta,oc,hora<12?1-paso(7.2,9.6,hora):0);v.uBrillo.value=(l(b)*.55+l(c)*.45)/.30*.95
    return t
  }
}
