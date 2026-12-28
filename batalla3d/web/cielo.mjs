// Cielo, sol y tiempo del 21 de junio de 1813: llovió de noche, amaneció con niebla y abrió a media mañana.
import * as T from 'three'
import SunCalc from 'suncalc'
import {GLSL,material,mix,paso,uniforms as u} from './comun.mjs'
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
  const cielo=mez(mez([.022,.032,.062],[.20,.21,.27],dia),[.22,.30,.43],alto)
  const baja=1+1.1*paso(-6,3,e)*(1-paso(5,26,e));for(let i=0;i<3;i++)cielo[i]*=baja
  const bruma=mez(mez([.026,.04,.075],[.36,.30,.30],paso(-9,3,e)),[.42,.53,.66],paso(3,34,e))
  const halo=mez([.9,.38,.12],[.35,.3,.2],paso(2,32,e)).map(v=>v*paso(-7,2,e)*(1-.4*nubes))
  const niebla=.0011*(1-paso(7.4,10.2,hora))+.00022*(1-paso(10,13,hora))+.0002*paso(15,18,hora)
  u.uSol.value.set(...(d[1]>.01?d:[d[0],.01,d[2]])).normalize()
  u.uLuz.value.set(...luz);u.uCielo.value.set(...cielo);u.uSuelo.value.set(...cielo.map((v,i)=>v*[.52,.46,.34][i]+luz[i]*.045))
  u.uBruma.value.set(...bruma);u.uHalo.value.set(...halo)
  u.uNiebla.value.set(mix(.000030,.000015,paso(8,12,hora)),niebla,.011,8)
  u.uExp.value=mix(mix(1.9,.92,dia),.44,alto)
  return {d,e,nubes,noche}
}
export function cielo(world){
  const m=material({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{uNubes:{value:.5},uDir:{value:new T.Vector3()},uCenit:{value:new T.Vector3()},uCalidad:{value:1}},
    vertex:`out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragment:GLSL.luz+GLSL.azar+`
in vec3 vD;uniform float uNubes,uCalidad;uniform vec3 uDir,uCenit;
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ruido(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){
  vec3 d=normalize(vD);float y=max(d.y,0.);
  float mu=max(dot(d,uDir),0.);
  vec3 c=mix(uBruma,uCenit,1.-exp(-y*3.4));
  c+=uHalo*(pow(mu,5.)*.55+pow(mu,40.)*.8)*exp(-y*2.2);
  c+=uLuz*(smoothstep(.99991,.99996,mu)*14.+pow(mu,900.)*.8)*(1.-uNubes*.5);
  if(d.y>.004){
    vec2 q=d.xz/(d.y+.09)*1.15+uReloj*vec2(.0045,-.002);
    float n=fbm(q+fbm(q*1.7)*.35),k=smoothstep(1.-uNubes*.92,1.28-uNubes*.62,n+.24);
    vec2 s=normalize(uDir.xz+1e-4)*.09;
    float sombra=clamp((fbm(q+s)-n)*3.+.55,0.,1.);
    vec3 nube=uCielo*1.15+uLuz*(.09+.30*sombra)+uHalo*pow(mu,8.)*1.6;
    c=mix(c,nube,k*smoothstep(.004,.16,d.y)*.92);
  }
  salida=vec4(revelar(c),1.);
}`})
  const esfera=new T.Mesh(new T.SphereGeometry(10,24,16),m);esfera.frustumCulled=false;esfera.renderOrder=-10;world.scene.add(esfera)
  return hora=>{
    const t=tiempo(hora);m.uniforms.uNubes.value=t.nubes;m.uniforms.uDir.value.set(...t.d)
    const dia=paso(-6,20,t.e);m.uniforms.uCenit.value.set(mix(.010,.070,dia),mix(.018,.165,dia),mix(.05,.43,dia))
    return t
  }
}
