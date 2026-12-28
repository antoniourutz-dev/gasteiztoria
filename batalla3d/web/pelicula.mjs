// El documental como función del tiempo: para cada segundo, qué plano, qué cámara y qué hora de la batalla.
import {altura} from './terreno.mjs'
import {mix,sat,suave} from './comun.mjs'
import {Ruta} from './tropas.mjs'
const frases=t=>t.match(/[^.!?]+(?:\d\.[^.!?]*)*[.!?]+(?=\s|$)/g)?.map(s=>s.trim())??[t]
export function pelicula(guion,lengua,audios={},world){
  const planos=[];let t=0
  guion.capitulos.forEach((c,ci)=>c.planos.forEach((p,pi)=>{
    // La duración es la misma en los dos idiomas: manda el texto más largo o, cuando exista, la locución.
    const lee=l=>2.6+p[l].length/13.6,dur=Math.max(lee('es'),lee('eu'),(audios[p.id]??0)+1.2)
    const f=frases(p[lengua]),n=f.reduce((s,x)=>s+x.length+18,0);let a=.5
    const textos=f.map(x=>{const d=(dur-1)*(x.length+18)/n,r={x,a,b:a+d-.12};a+=d;return r})
    planos.push({...p,cap:ci,primero:pi===0,ini:t,dur,textos});t+=dur
  }))
  const capitulos=guion.capitulos.map((c,i)=>({id:c.id,nombre:c.nombre[lengua],ini:planos.find(p=>p.cap===i).ini}))
  capitulos.forEach((c,i)=>c.fin=capitulos[i+1]?.ini??t)
  const en=s=>{let i=planos.length-1;while(i&&planos[i].ini>s)i--;return i}
  const v=[0,0,0]
  // Una cámara puede ir en coordenadas del mapa o respecto a una unidad o un camino: metros hacia delante, a la derecha y de alto.
  const fija=(c,h)=>{
    if(Array.isArray(c))return c
    let x,z,d
    if(c.u){
      const u=world.tropas.porId[c.u];world.tropas.calcular(c.h??h);d=[...u.d]
      const b=c.b===undefined?u:world.tropas.bns[u.bns[c.b]];x=b.x;z=b.z
    }else{const q=(world.vias[c.via]??=new Ruta(world.mapa.caminos[c.via])).en(c.s);x=q[0];z=q[1];d=[q[2],q[3]]}
    const en=o=>[x+d[0]*o[0]-d[1]*o[1],z+d[1]*o[0]+d[0]*o[1],o[2]]
    return [...en(c.c),...en(c.m)]
  }
  const fijas=p=>p.fijas??=p.camara.map((c,i)=>fija(c,p.hora[i]))
  function camara(p,s,camera,quieta){
    // Arranca y frena con suavidad, sin llegar a pararse del todo.
    const q=sat(s/p.dur),e=mix(q,suave(q),.45),[A,B]=fijas(p),[f0,f1]=p.fov??[40,40]
    const x=mix(A[0],B[0],e),z=mix(A[1],B[1],e),h=mix(A[2],B[2],e)
    let y=mix(altura(A[0],A[1])+A[2],altura(B[0],B[1])+B[2],e),suelo=-1e9
    for(const [a,b] of [[0,0],[9,0],[-9,0],[0,9],[0,-9]])suelo=Math.max(suelo,altura(x+a,z+b))
    y=Math.max(y,suelo+Math.min(h*.6,Math.min(A[2],B[2])*.75)+.6)
    const ax=mix(A[3],B[3],e),az=mix(A[4],B[4],e),ay=mix(altura(A[3],A[4])+A[5],altura(B[3],B[4])+B[5],e)
    const m=quieta?0:Math.min(1,18/(h+6))*.0032,r=s*.9+p.ini
    camera.position.set(x,y,z);const L=Math.hypot(ax-x,ay-y,az-z)
    v[0]=ax+L*m*(Math.sin(r*1.7)+.6*Math.sin(r*2.9+1));v[1]=ay+L*m*(Math.sin(r*2.1+2)+.5*Math.sin(r*3.7));v[2]=az+L*m*Math.sin(r*1.3+4)
    camera.fov=mix(f0,f1,e)*(camera.aspect<1?1.35:1);camera.lookAt(...v)
    return h
  }
  return {fijas,planos,capitulos,total:t,en,camara,hora:(p,s)=>mix(p.hora[0],p.hora[1],sat(s/p.dur))}
}
