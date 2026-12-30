import * as T from 'three'
import {altura,leer,sombrear,terreno} from './terreno.mjs'
import {cielo} from './cielo.mjs'
import {rio} from './agua.mjs'
import {gente,poblado,tiros} from './poblado.mjs'
import {arboles,mieses,pisar} from './vegetacion.mjs'
import {tropas} from './tropas.mjs'
import {cargar} from './figuras.mjs'
import {personajes} from './personajes.mjs'
import {caidos,humo,nubesDeHumo} from './humo.mjs'
import {ordenes} from './ordenes.mjs'
import {optica} from './optica.mjs'
import {sombras} from './sombras.mjs'
import {sucesos} from './sucesos.mjs'
import {ajuste,uniforms} from './comun.mjs'
export function escenario(canvas,world={}){
  const movil=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&innerWidth<1100
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
  renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.autoClear=true;renderer.info.autoReset=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,1,90000)
  scene.matrixWorldAutoUpdate=false
  ajuste.ligero=movil
  Object.assign(world,{renderer,scene,camera,ligero:movil,realismo:world.realismo??false,cadaCuadro:[],hora:8,escala:1})
  world.medida=()=>{
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    const limite=movil?1650000:world.realismo?4800000:2650000
    const p=Math.min(devicePixelRatio||1,movil?1.65:world.realismo?2:1.25,Math.sqrt(limite/(w*h)))*world.escala
    if(world.w===w&&world.h===h&&world.p===p)return
    Object.assign(world,{w,h,p});renderer.setPixelRatio(p);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  return world
}
export async function mundo(world,base,avance){
  const mapa=JSON.parse(new TextDecoder().decode(await leer(base+'mapa.json',avance)))
  world.mapa=mapa
  world.pisado={value:null}
  world.tierra=await terreno(world,base,mapa,avance)
  const [figuras,elCielo,nubes]=await Promise.all([cargar(base,leer,avance),cielo(world,base,avance),nubesDeHumo(base,avance),poblado(world,base,avance),arboles(world,base,avance),mieses(world,world.tierra.general,base,avance)])
  world.tropas=tropas(world,ordenes,figuras);world.personajes=personajes(world,base,figuras);tiros(world,figuras);gente(world,figuras);sucesos(world);humo(world,world.tropas,nubes);world.caidos=caidos(world,world.tropas,figuras);pisar(world)
  world.cielo=elCielo;rio(world,mapa.rio)
  const luzLocal=sombras(world)
  world.fotograma=optica(world)
  world.dibujar=(hora,reloj)=>{
    world.segundos=reloj
    const c=world.camera;world.medida()
    const suelo=altura(c.position.x,c.position.z);world.alturaCam=c.position.y-suelo
    c.near=world.dentro||world.cerca?.16:Math.min(18,Math.max(.3,(c.position.y-suelo)*.12));c.far=95000;c.updateProjectionMatrix();c.updateMatrixWorld()
    uniforms.uCam.value.copy(c.position);uniforms.uReloj.value=reloj
    world.hora=hora;world.clima=world.cielo(hora);sombrear()
    world.parches=world.tierra.actualizar(c)
    for(const f of world.cadaCuadro)f(hora,reloj)
    world.renderer.info.reset();luzLocal();world.fotograma()
  }
  return world
}
