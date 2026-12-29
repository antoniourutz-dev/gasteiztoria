// El documental como función del tiempo: para cada segundo, qué plano, qué cámara y qué hora de la batalla.
import {altura} from './terreno.mjs'
import {mix,sat,suave} from './comun.mjs'
import {Ruta} from './tropas.mjs'
// Dividir solo en una frontera de frase. Conservar íntegros «80.000» y «71. erregimentuko».
export function frases(texto){
  return texto.split(/(?<=[.!?])\s+(?=[¿¡«0-9A-ZÁÉÍÓÚÑ])/u).flatMap(x=>{
    if(x.length<=80)return [x]
    const cortes=[...x.matchAll(/ /g)].map(m=>m.index).filter(i=>i>20&&i<x.length-20)
    const coste=i=>Math.abs(i-x.length/2)-(/[,;]$/.test(x.slice(0,i))?18:0)+(Math.max(i,x.length-i-1)>80?100:0)
    const i=cortes.sort((a,b)=>coste(a)-coste(b))[0]
    return i?[x.slice(0,i),x.slice(i+1)]:[x]
  })
}
export function pelicula(guion,lengua,audios={},world,montaje=audios){
  const planos=[];let t=0
  guion.capitulos.forEach((c,ci)=>c.planos.forEach((p,pi)=>{
    // Los dos idiomas comparten montaje. Solo el idioma grabado emplea sus cortes de voz.
    const intro=pi===0?3.2:0
    const lee=l=>Math.max(10.2,2.4+p[l].length/13.6)
    const pista=audios[p.id]
    const voz=typeof pista==='number'?{segundos:pista,entrada:.5}:pista
    const dur=intro+Math.max(montaje[p.id]?.plano??Math.max(lee('es'),lee('eu')),voz?voz.entrada+voz.segundos+.4:0)
    let textos
    // En los tres mapas la traducción sigue los mismos hitos, sin añadir audio en euskera.
    const guia=voz?.frases?voz:p.carta&&lengua==='eu'?montaje[p.id]:null
    if(guia?.frases){
      const palabras=p[lengua].split(' '),offset=intro+guia.entrada
      textos=guia.frases.map(([inicio,total],i)=>{
        const n=lengua==='eu'?p.palabrasEu[i]:total
        const fin=guia.frases[i+1]?.[0]??guia.segundos
        return {x:palabras.splice(0,n).join(' '),a:offset+inicio,b:offset+fin-.06}
      })
    }else{
      const f=frases(p[lengua]),n=f.reduce((s,x)=>s+x.length+18,0);let a=.5+intro
      textos=f.map(x=>{const d=(dur-1-intro)*(x.length+18)/n,r={x,a,b:a+d-.12};a+=d;return r})
    }
    planos.push({...p,cap:ci,primero:pi===0,ini:t,dur,intro,textos,voz});t+=dur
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
    const r=[...en(c.c),...en(c.m)];if(c.puente)for(const i of [0,3])r[i+2]+=world.tropas.piso(r[i],r[i+1])-altura(r[i],r[i+1])
    return r
  }
  const fijas=p=>p.fijas??=p.camara.map((c,i)=>fija(c,p.hora[i]))
  const hora=(p,s)=>mix(p.hora[0],p.hora[1],sat((s-p.intro)/(p.dur-p.intro)))
  function camara(p,s,camera,quieta){
    // Arranca y frena con suavidad, sin llegar a pararse del todo.
    const q=sat((s-p.intro)/(p.dur-p.intro)),e=quieta?.48:mix(q,suave(q),.64),[f0,f1]=p.fov??[40,40];let [A,B]=fijas(p)
    if(p.sigue){A=fija(p.camara[0],hora(p,s));B=fija(p.camara[1],hora(p,s))}
    const x=mix(A[0],B[0],e),z=mix(A[1],B[1],e),h=mix(A[2],B[2],e)
    let y=mix(altura(A[0],A[1])+A[2],altura(B[0],B[1])+B[2],e),suelo=-1e9
    for(const [a,b] of [[0,0],[9,0],[-9,0],[0,9],[0,-9]])suelo=Math.max(suelo,altura(x+a,z+b))
    if(!p.puente)y=Math.max(y,suelo+Math.min(h*.6,Math.min(A[2],B[2])*.75)+.6)
    const ax=mix(A[3],B[3],e),az=mix(A[4],B[4],e),ay=mix(altura(A[3],A[4])+A[5],altura(B[3],B[4])+B[5],e)
    const m=quieta?0:Math.min(1,18/(h+6))*(p.sigue?.0026:.00082),r=s*.63+p.ini
    camera.position.set(x,y,z);const L=Math.hypot(ax-x,ay-y,az-z)
    v[0]=ax+L*m*(Math.sin(r*1.7)+.6*Math.sin(r*2.9+1));v[1]=ay+L*m*(Math.sin(r*2.1+2)+.5*Math.sin(r*3.7));v[2]=az+L*m*Math.sin(r*1.3+4)
    const focal=mix(f0,f1,e),vertical=1+Math.min(.52,Math.max(0,1.28-camera.aspect)*.69)
    // El cañón de la derecha saldría del encuadre vertical en la batería de Júndiz.
    if(p.encuadreVertical){
      const offset=sat((1.13-camera.aspect)/.55)*mix(...p.encuadreVertical,e)
      v[0]-=(az-z)*offset;v[2]+=(ax-x)*offset
    }
    camera.fov=Math.min(71,focal*vertical);camera.lookAt(...v)
    camera.userData.foco=p.foco?mix(...p.foco,e):0
    return h
  }
  return {fijas,planos,capitulos,total:t,en,camara,hora}
}
