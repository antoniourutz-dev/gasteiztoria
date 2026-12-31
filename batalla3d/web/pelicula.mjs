// El documental como función del tiempo: para cada segundo, qué plano, qué cámara y qué hora de la batalla.
import {altura} from './terreno.mjs'
import {mix,sat,suave} from './comun.mjs'
import {Ruta} from './tropas.mjs'
import {MONTAJE} from './montaje.mjs'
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
    // El texto en euskera sigue, frase a frase, los tiempos de la voz en castellano.
    const guia=voz?.frases?voz:p.palabrasEu&&lengua==='eu'?montaje[p.id]:null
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
    const plano={...p,cap:ci,primero:pi===0,ini:t,dur,intro,textos,voz};planos.push(plano);t+=dur
    // Las tomas siguen a la voz en castellano también en euskera, para que el montaje sea el mismo.
    const f=montaje[p.id],lista=MONTAJE[p.id]??[{f:0}]
    plano.tomas=lista.map(q=>{const r=f?.frases?.[q.f]?.[0]??(q.f?dur*q.f/lista.length:0);return {...plano,...(q.primer?{etiquetas:''}:{}),...q,propia:!!q.hora,a:q.f?intro+(f?.entrada??.5)+r+(q.d??0)-.15:0}})
    // El nombre aparece cuando la voz lo dice («cita», la frase; si no, la que abre la toma).
    plano.tomas.forEach((q,i)=>{q.b=plano.tomas[i+1]?.a??dur;const c=f?.frases?.[q.cita??q.f]?.[0];if(q.ficha)q.firma=[Math.max(q.a+.35,intro+(f?.entrada??.5)+(c??0)+.1),Math.min(q.b-.25,q.a+(q.dura??99))]})
  }))
  const capitulos=guion.capitulos.map((c,i)=>({id:c.id,nombre:c.nombre[lengua],ini:planos.find(p=>p.cap===i).ini}))
  capitulos.forEach((c,i)=>c.fin=capitulos[i+1]?.ini??t)
  const en=s=>{let i=planos.length-1;while(i&&planos[i].ini>s)i--;return i}
  const v=[0,0,0]
  // Una cámara puede ir en coordenadas del mapa o respecto a una unidad o un camino: metros hacia delante, a la derecha y de alto.
  const fija=(c,h,gente)=>{
    if(Array.isArray(c))return c
    let x,z,d
    if(c.p){
      // Junto a un personaje, los altos se miden desde sus pies.
      const q=world.personajes.donde(c.p,h,gente?.[c.p]??{}),r=[c.c,c.m].flatMap(o=>[q.x+q.d[0]*o[0]-q.d[1]*o[1],q.z+q.d[1]*o[0]+q.d[0]*o[1],o[2]])
      for(const i of [0,3])r[i+2]+=q.y-altura(r[i],r[i+1])
      return r
    }
    if(c.u){
      const u=world.tropas.porId[c.u];world.tropas.calcular(c.h??h);d=[...u.d]
      const b=c.b===undefined?u:world.tropas.bns[u.bns[c.b]];x=b.x;z=b.z
    }else{const q=(world.vias[c.via]??=new Ruta(world.mapa.caminos[c.via])).en(c.s);x=q[0];z=q[1];d=[q[2],q[3]]}
    const en=o=>[x+d[0]*o[0]-d[1]*o[1],z+d[1]*o[0]+d[0]*o[1],o[2]]
    const r=[...en(c.c),...en(c.m)];if(c.puente)for(const i of [0,3])r[i+2]+=world.tropas.piso(r[i],r[i+1])-altura(r[i],r[i+1])
    return r
  }
  const fijas=p=>p.fijas??=p.camara.map((c,i)=>fija(c,p.hora[i],p.gente))
  const toma=(p,s)=>{let i=p.tomas.length-1;while(i&&p.tomas[i].a>s)i--;return p.tomas[i]}
  const avance=(t,s)=>{const a=Math.max(t.a,t.intro);return sat((s-a)/(t.b-a))}
  const hora=(p,s)=>{const t=toma(p,s);return mix(t.hora[0],t.hora[1],t.propia?avance(t,s):sat((s-p.intro)/(p.dur-p.intro)))}
  function camara(plano,s,camera,quieta){
    // Arranca y frena con suavidad, sin llegar a pararse del todo.
    const p=toma(plano,s),q=avance(p,s),e=quieta?.48:mix(q,suave(q),.64),[f0,f1]=p.fov??[40,40];let [A,B]=fijas(p)
    if(p.sigue||p.camara[0].p){const h=hora(plano,s);A=fija(p.camara[0],h,p.gente);B=fija(p.camara[1],h,p.gente)}
    const x=mix(A[0],B[0],e),z=mix(A[1],B[1],e),h=mix(A[2],B[2],e)
    let y=mix(altura(A[0],A[1])+A[2],altura(B[0],B[1])+B[2],e),suelo=-1e9
    for(const [a,b] of [[0,0],[9,0],[-9,0],[0,9],[0,-9]])suelo=Math.max(suelo,altura(x+a,z+b))
    if(p.camara[0].p)y=Math.max(y,altura(x,z)+.45)
    else if(!p.puente)y=Math.max(y,suelo+Math.min(h*.6,Math.min(A[2],B[2])*.75)+.6)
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
  return {toma,fijas,planos,capitulos,total:t,en,camara,hora}
}
