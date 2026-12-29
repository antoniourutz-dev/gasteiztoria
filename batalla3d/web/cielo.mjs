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
    vec2 q=d.xz/(d.y+.055)*1.72+uReloj*vec2(.0038,-.0017);
    q+=vec2(.32,.08)*fbm(q*.8);
    float hilacha=ruido(q*vec2(18.,12.))*.075+ruido(q*37.)*.035;
    float n=fbm(q)+hilacha,k=smoothstep(.635-uNubes*.51,.875-uNubes*.42,n);
    vec2 s=normalize(uDir.xz+1e-4)*.09;
    float sombra=clamp((n-fbm(q+s))*3.+.38,0.,1.);
    vec3 nube=uCielo*(.75+.48*sombra)+uLuz*(.045+.25*sombra)+uHalo*pow(mu,8.)*(1.55-.9*k);
    nube+=uHalo*.53*(1.-smoothstep(.0,.48,y))*(1.-k);
    c+=uHalo*pow(mu,13.)*.35*(1.-k);
    c=mix(c,nube,k*smoothstep(.004,.13,d.y)*.96);
  }
  salida=vec4(revelar(c),1.);
}`})
  const esfera=new T.Mesh(new T.SphereGeometry(10,24,16),m);esfera.frustumCulled=false;esfera.renderOrder=-10;world.scene.add(esfera)
  return hora=>{
    const t=tiempo(hora);m.uniforms.uNubes.value=t.nubes;m.uniforms.uDir.value.set(...t.d)
    const dia=paso(-6,20,t.e);m.uniforms.uCenit.value.set(mix(.008,.064,dia),mix(.018,.155,dia),mix(.04,.275,dia))
    return t
  }
}
