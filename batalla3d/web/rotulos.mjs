// Rótulos sobre la escena: pueblos, unidades y mandos. Se colocan sin pisarse y siguen a la cámara.
import * as T from 'three'
import {altura} from './terreno.mjs'
import {LUGARES,TERRENO,nombre} from './nombres.mjs'
export function rotulos(world,capa,eu,elegir){
  const p=new T.Vector3(),lista=[]
  const crear=(clase,texto,peso,pos,u)=>{
    const e=document.createElement(u?'button':'span');e.className='rotulo '+clase;e.innerHTML='<b></b>';e.firstChild.textContent=texto;e.hidden=true
    if(u){e.type='button';e.tabIndex=-1;e.onclick=()=>elegir(u)}
    capa.append(e);lista.push({e,peso,pos,u,clase,ancho:0,ver:false})
  }
  for(const [es,ek,x,z,k] of LUGARES)crear(k?'lugar':'lugar ciudad',eu?ek:es,k,()=>[x,z,k?16:45])
  for(const [es,ek,x,z,k] of TERRENO)crear('terreno',eu?ek:es,k,()=>[x,z,20])
  for(const u of world.tropas.unidades){
    if(u.pieza||u.oculto)continue
    const n=nombre(u,eu);crear(u.personaje?'mando '+u.bando:'unidad '+u.bando,n.corto,u.personaje?0:1,()=>[u.x,u.z,u.personaje?3.1:7],u)
  }
  // modo: '' nada, 'lugares', 'unidades', 'personas' o 'todo'.
  return (modo,reservas=[])=>{
    const cam=world.camera,W=world.w,H=world.h,cajas=[...reservas],estrecho=W<700
    for(const r of lista)if(!r.ancho&&modo){r.e.hidden=false;r.ancho=r.e.offsetWidth||80;r.alto=r.e.offsetHeight||20;r.e.hidden=!r.ver}
    const cand=[]
    if(modo)for(const r of lista){
      const esU=!!r.u,persona=r.u?.personaje
      if(modo==='lugares'&&esU||modo==='personas'&&esU&&!persona||esU&&!r.u.e.visible)continue
      const [x,z,s]=r.pos();p.set(x,altura(x,z)+s,z);const d=p.distanceTo(cam.position)
      const alcance=persona?(modo==='todo'?5000:9000):esU?15000:r.peso===0?40000:r.peso===1?(modo==='unidades'?9000:20000):r.peso===2?(modo==='lugares'?11000:6500):(modo==='lugares'?6500:3600)
      if(d>alcance||d<(persona?6:esU?60:90))continue
      p.project(cam);if(p.z< -1||p.z>1||Math.abs(p.x)>.97||p.y<-.93||p.y>.9)continue
      const X=(p.x*.5+.5)*W,Y=(-p.y*.5+.5)*H
      cand.push({r,X,Y,d,orden:(persona?0:esU?.6:modo==='lugares'?r.peso*.5:1+r.peso)*3000+d+(r.ver?-900:0)})
    }
    const q=document.querySelector('#subtitulo.ver');if(q){const b=q.getBoundingClientRect();cajas.push([b.left,b.right,b.top-6,b.bottom])}cajas.push([0,210,0,70],[W-250,W,0,70]);if(modo==='todo'||document.body.classList.contains('despierto'))cajas.push([0,W,H-(W<1020&&W>719?170:120),H])
    cand.sort((a,b)=>a.orden-b.orden);const usados=new Set(),max=modo==='todo'?(estrecho?9:26):(estrecho?3:7)
    for(const c of cand){
      if(usados.size>=max)break
      const w=c.r.ancho/2+5,x0=c.X-w,x1=c.X+w;if(x0<4||x1>W-4)continue
      const y1=c.Y+2,y0=c.Y-c.r.alto-14
      if(cajas.some(b=>x0<b[1]&&x1>b[0]&&y0<b[3]&&y1>b[2]))continue
      // Nada de rótulos de cosas tapadas por un monte.
      if(oculto(cam.position,c.r.pos()))continue
      cajas.push([x0,x1,y0,y1]);usados.add(c.r);c.r.e.style.transform=`translate(${c.X.toFixed(1)}px,${c.Y.toFixed(1)}px) translate(-50%,-100%)`
    }
    for(const r of lista){const v=usados.has(r);if(v!==r.ver){r.ver=v;r.e.hidden=!v}}
  }
}
export function oculto(c,[x,z,s]){
  const y=altura(x,z)+s
  for(let i=1;i<14;i++){const t=i/14;if(altura(c.x+(x-c.x)*t,c.z+(z-c.z)*t)>c.y+(y-c.y)*t+3)return true}
  return false
}
