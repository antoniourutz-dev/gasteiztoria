// El sonido de la batalla: cada disparo llega con el retraso, el volumen y el tono que le tocan por la distancia.
import {esJinete} from './figuras.mjs'
const BUCLES={campo:16,fragor:16,gente:12,pasos:32/7.2,caballos:8,tambor:4},SUELTOS=['mosquete1','mosquete2','mosquete3','descarga1','descarga2','canon','lejos','impacto','gritos']
export const FICHEROS=[...Object.keys(BUCLES),...SUELTOS]
export function sonido(world,base){
  let ctx,master,eco,activo=true,volumen=.8,bajo=false,callado=true,cargando=null,grito=0,voces=0
  try{activo=localStorage.getItem('batalla-sonido')!=='no';volumen=+(localStorage.getItem('batalla-volumen')??.8)}catch{}
  const buf={},lazos={}
  const nivel=()=>{if(ctx)master.gain.setTargetAtTime(activo&&!callado?volumen*volumen*1.5*(bajo?.24:1):0,ctx.currentTime,callado?.12:bajo?.075:.38)}
  async function preparar(){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
    master=ctx.createGain();master.gain.value=0;const c=ctx.createDynamicsCompressor();c.threshold.value=-16;c.knee.value=14;c.ratio.value=7;c.attack.value=.002;c.release.value=.22;master.connect(c).connect(ctx.destination)
    // Eco de campo abierto
    const n=ctx.sampleRate*1.6|0,h=ctx.createBuffer(2,n,ctx.sampleRate);for(let k=0;k<2;k++){const d=h.getChannelData(k);let v=0;for(let i=0;i<n;i++){v+=((Math.random()*2-1)-v)*.16;d[i]=v*Math.exp(-i/n*5.5)*(i<n*.03?0:1)}}
    eco=ctx.createConvolver();eco.buffer=h;const g=ctx.createGain();g.gain.value=.5;eco.connect(g).connect(master)
    await Promise.all([...Object.keys(BUCLES),...SUELTOS].map(async k=>{
      const r=await fetch(`${base}datos/sonido/${k}.mp3`);if(!r.ok)throw Error(k+' '+r.status);const a=await r.arrayBuffer();buf[k]=await new Promise((si,no)=>ctx.decodeAudioData(a,si,no))
      if(BUCLES[k]){const s=ctx.createBufferSource(),v=ctx.createGain(),p=ctx.createStereoPanner?.();s.buffer=buf[k];s.loop=true;s.loopStart=.15;s.loopEnd=.15+BUCLES[k];v.gain.value=0;if(p)s.connect(v).connect(p).connect(master);else s.connect(v).connect(master);s.start(0,.15);lazos[k]={v,p,x:0}}
    }))
  }
  const pista=(k,x,lado=0)=>{const l=lazos[k];if(!l||Math.abs(l.x-x)<.004)return;l.x=x;l.v.gain.setTargetAtTime(x,ctx.currentTime,.35);l.p?.pan.setTargetAtTime(lado,ctx.currentTime,.3)}
  const lado=(x,z)=>{const e=world.camera.matrixWorld.elements,c=world.camera.position,d=Math.hypot(x-c.x,z-c.z)||1;return ((x-c.x)*e[0]+(z-c.z)*e[2])/d*Math.min(1,d/5)}
  function toca(k,x,z,d,{vol=1,ref=20,tono=1,espera=0}={}){
    if(!buf[k]||callado||!activo||ctx.state!=='running')return
    const dd=Math.hypot(d,world.alturaCam*.8),g=vol*Math.pow(ref/Math.max(ref,dd),1.12);if(g<.006||voces>26&&g<.12||voces>40)return
    const s=ctx.createBufferSource(),v=ctx.createGain(),f=ctx.createBiquadFilter(),p=ctx.createStereoPanner?.();s.buffer=buf[k];s.playbackRate.value=tono*(.93+Math.random()*.14)
    f.type='lowpass';f.frequency.value=Math.max(320,16500*Math.exp(-dd/300));v.gain.value=g;s.connect(f).connect(v);if(p){p.pan.value=lado(x,z)*.85;v.connect(p).connect(master)}else v.connect(master)
    if(dd>30)v.connect(eco);voces++;s.onended=()=>{voces--;v.disconnect()};s.start(ctx.currentTime+espera+dd/340)
  }
  world.suceso(e=>{
    if(!ctx||callado)return;const u=Math.random()
    if(e.clase==='canon')e.d<900?toca('canon',e.x,e.z,e.d,{vol:1.25,ref:60}):toca('lejos',e.x,e.z,e.d,{vol:1.1,ref:420})
    else if(e.clase==='impacto')toca('impacto',e.x,e.z,e.d,{vol:1,ref:14})
    else{
      toca(u<.5?'descarga1':'descarga2',e.x,e.z,e.d,{vol:e.d<40?.62:.85,ref:34})
      if(e.d<45)for(let i=0;i<4;i++)toca('mosquete'+(1+Math.floor(Math.random()*3)),e.x+(Math.random()-.5)*9,e.z+(Math.random()-.5)*9,e.d*.7,{vol:.75,ref:11,espera:Math.random()*.34})
    }
  })
  world.cadaCuadro.push((hora,reloj)=>{
    if(!ctx||callado||!lazos.campo)return
    const c=world.camera.position,h=Math.max(0,world.alturaCam-2),E=world.tropas.comunes.uEst.value.image.data;let fragor=0,pasos=0,cab=0,gente=0,tam=0,pa=0,ca=0,ta=0,carga=null
    world.tropas.bns.forEach((b,j)=>{
      const o=j*32;if(!(E[o+23]>0)||b.cañon||b.u.personaje)return
      const x=b.x-c.x,z=b.z-c.z,D=Math.hypot(x,z);if(D>5000)return
      const d=Math.hypot(Math.max(0,D-b.radio*.75),h),modo=E[o+3],fuego=E[o+30];fragor+=fuego*Math.exp(-d/1500)*.05
      if(d>320)return
      const l=lado(b.x,b.z)*Math.min(1,d/25),k=(r)=>1/(1+(d/r)**2);gente+=k(22)*(modo===2?.5:.8)
      if(esJinete(b.tipo)){if(modo){const v=k(26)*(modo>2?1:.6);cab+=v;ca+=l*v}}
      else if(modo===1||modo>=3){const v=k(15);pasos+=v;pa+=l*v;if(modo!==4&&(fuego>.05||modo===3)){const w=k(48);tam+=w;ta+=l*w}}
      if((modo===3||modo===4)&&d<150&&(!carga||d<carga.d))carga={x:b.x,z:b.z,d}
    })
    const q=(v,m)=>Math.min(m,v);pista('fragor',q(fragor,.75));pista('campo',Math.max(.06,.42-fragor*.7)*Math.exp(-h/900));pista('pasos',q(pasos*.6,.6),pasos?pa/pasos*.6:0);pista('caballos',q(cab*.8,.85),cab?ca/cab*.6:0);pista('gente',q(gente*.32,.4));pista('tambor',q(tam*.42,.42),tam?ta/tam*.7:0)
    if(carga&&reloj>grito){toca('gritos',carga.x,carga.z,carga.d,{vol:.75,ref:24});grito=reloj+4.5+Math.random()*6}else if(grito>reloj+20)grito=0
  })
  return {
    get activo(){return activo},get volumen(){return volumen},
    // Solo tras un gesto de la persona: los navegadores no dejan sonar antes.
    async encender(){if(!activo)return;cargando??=preparar().catch(e=>{console.warn('sonido',e)});if(ctx?.state==='suspended')ctx.resume().catch(()=>{});nivel();await cargando;nivel()},
    poner(v){activo=v;try{localStorage.setItem('batalla-sonido',v?'si':'no')}catch{}if(v)this.encender();nivel()},
    fuerza(v){volumen=v;try{localStorage.setItem('batalla-volumen',v)}catch{}nivel()},
    callar(v){if(callado!==v){callado=v;nivel()}},bajar(v){if(bajo!==v){bajo=v;nivel()}},
    estado:()=>({ctx:ctx?.state,voces,callado,activo,lazos:Object.fromEntries(Object.entries(lazos).map(([k,l])=>[k,+l.x.toFixed(2)])),cargados:Object.keys(buf).length})
  }
}
