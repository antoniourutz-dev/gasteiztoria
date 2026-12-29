import {createResolver} from '../../mundo3d/web/src/storage.mjs'

// Una única voz para el documental. Ninguna pista pasa por el reproductor general.
export function narrador(planos, avisar, carpeta){
  const archivos={}
  for(const p of planos)if(p.voz?.archivo)archivos[p.id]='documentales/batalla-vitoria-1813/es/'+p.voz.archivo
  const resolver=createResolver(archivos)
  const audio=new Audio()
  audio.preload='auto'
  audio.preservesPitch=true
  const cache=new Map()
  let actual=null, iniciado=false, intento=0, fallo=false, preparado=false, esperando=0

  // iOS necesita que el mismo elemento reciba play durante el gesto inicial.
  // Se prepara con 10 ms de silencio local, sin descargar pistas en la portada.
  function activar(){
    if(preparado)return
    preparado=true
    const bytes=Uint8Array.from(atob('UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAA='),x=>x.charCodeAt(0))
    const url=URL.createObjectURL(new Blob([bytes,new Uint8Array(160)],{type:'audio/wav'}))
    audio.src=url
    audio.play().catch(()=>{}).finally(()=>URL.revokeObjectURL(url))
  }

  function cargar(p){
    if(!p?.voz||cache.has(p.id))return
    const item={url:null,error:false,abort:new AbortController()}
    cache.set(p.id,item)
    async function traer(){
      for(let n=0;n<2;n++){
        if(item.abort.signal.aborted)return
        try{
          const ruta=p.voz.archivo?await resolver(p.id,n>0):carpeta+p.id+'.mp3'
          if(item.abort.signal.aborted)return
          const r=await fetch(ruta,{signal:item.abort.signal,cache:'no-store'})
          if(!r.ok||!r.headers.get('Content-Type')?.startsWith('audio/mpeg'))throw Error('Pista no disponible')
          const blob=await r.blob()
          if(!item.abort.signal.aborted)item.url=URL.createObjectURL(blob)
          return
        }catch{if(n===1)item.error=true}
      }
    }
    traer()
  }
  function pausa(){
    intento++;audio.pause();iniciado=false;esperando=0
  }
  function soltar(){
    pausa();actual=null;fallo=false;avisar(false)
    if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
  }
  function olvidar(id,item){
    item.abort.abort()
    if(item.url)URL.revokeObjectURL(item.url)
    cache.delete(id)
  }
  function salir(){
    soltar()
    for(const [id,item] of cache)olvidar(id,item)
  }
  function fallar(){
    pausa();fallo=true;avisar(true)
  }
  // Deja el plano actual y el siguiente en memoria. Una respuesta tardía no inicia audio.
  function preparar(i){
    const p=planos[i],sig=planos[i+1]
    soltar();actual=p
    for(const [id,item] of cache)if((id!==p.id&&id!==sig?.id)||item.error)olvidar(id,item)
    cargar(p);cargar(sig)
  }
  function reloj(i,tiempo,vel,anterior){
    const p=planos[i]
    // Un fotograma tardío no debe cortar la última palabra del plano anterior.
    // Los saltos explícitos ya han detenido el elemento antes de entrar aquí.
    if(p!==actual&&iniciado&&!audio.ended&&!audio.paused&&!audio.error&&audio.readyState>=2){
      return actual.ini+actual.intro+actual.voz.entrada+audio.currentTime
    }
    if(p!==actual)preparar(i)
    if(!p.voz||fallo)return tiempo
    const base=p.ini+p.intro+p.voz.entrada, s=tiempo-base, item=cache.get(p.id)
    if(s<0||anterior>=base+p.voz.segundos&&!iniciado)return tiempo
    if(item.error){fallar();return tiempo}
    if(item.url&&!iniciado){
      if(audio.getAttribute('src')!==item.url)audio.src=item.url
      const turno=++intento
      iniciado=true
      audio.playbackRate=vel
      // En un arranque natural siempre se oye la primera sílaba, incluso con pocos fps.
      audio.currentTime=Math.max(0,anterior-base)
      audio.play().catch(()=>{if(turno===intento)fallar()})
    }
    if(iniciado&&audio.ended){pausa();return Math.max(tiempo,base+p.voz.segundos)}
    if(iniciado&&audio.error){fallar();return tiempo}
    if(!iniciado||audio.paused||audio.readyState<2){
      esperando||=performance.now()
      if(performance.now()-esperando>3500){fallar();return tiempo}
      return Math.max(base,anterior)
    }
    esperando=0
    const q=base+audio.currentTime
    return Math.abs(q-tiempo)>.09?q:tiempo
  }
  return {activar,pausa,salir,soltar,reloj,
    get hablando(){return iniciado&&!audio.paused&&!audio.ended},
    get error(){return fallo}
  }
}
