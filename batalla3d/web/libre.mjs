// Cámara libre: arrastrar mueve el mapa, la rueda acerca y el segundo dedo o el botón derecho giran la vista.
import {altura} from './terreno.mjs'
import {mix} from './comun.mjs'
const LIM={x:[-15800,7600],z:[-8700,10700]},lim=(v,[a,b])=>Math.min(b,Math.max(a,v))
export function libre(canvas,camera,cambio){
  const o={x:-6000,z:1500,d:9000,giro:0,alza:.6},m={...o};let activa=false,vuelo=null,suelo=null
  const punteros=new Map(),teclas=new Set();let gesto=null
  const mover=(dx,dy)=>{ // píxeles de pantalla a metros sobre el terreno
    const k=m.d*Math.tan(camera.fov*Math.PI/360)*2/canvas.clientHeight,c=Math.cos(o.giro),s=Math.sin(o.giro),f=dy*k/Math.max(.35,Math.sin(o.alza))
    o.x=lim(o.x-dx*k*c-f*s,LIM.x);o.z=lim(o.z+dx*k*s-f*c,LIM.z);vuelo=null
  }
  const girar=(a,b)=>{o.giro+=a;o.alza=Math.min(1.45,Math.max(.03,o.alza+b));vuelo=null}
  const acercar=k=>{o.d=Math.min(26000,Math.max(9,o.d*k));vuelo=null}
  canvas.addEventListener('pointerdown',e=>{if(!activa)return;canvas.setPointerCapture(e.pointerId);punteros.set(e.pointerId,[e.clientX,e.clientY,e.button||e.shiftKey||e.ctrlKey]);gesto=null;cambio(true)})
  canvas.addEventListener('pointermove',e=>{
    const p=punteros.get(e.pointerId);if(!activa||!p)return
    const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY
    if(punteros.size===1)p[2]?girar(-dx*.0045,dy*.0035):mover(dx,dy)
    else{
      const [a,b]=[...punteros.values()],n={L:Math.hypot(a[0]-b[0],a[1]-b[1]),A:Math.atan2(b[1]-a[1],b[0]-a[0]),y:(a[1]+b[1])/2}
      if(gesto){let g=n.A-gesto.A;if(g>Math.PI)g-=2*Math.PI;if(g<-Math.PI)g+=2*Math.PI;acercar(gesto.L/Math.max(20,n.L));girar(g,(n.y-gesto.y)*.004)}
      gesto=n
    }
    cambio(true)
  })
  for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,e=>{punteros.delete(e.pointerId);gesto=null})
  canvas.addEventListener('contextmenu',e=>activa&&e.preventDefault())
  canvas.addEventListener('wheel',e=>{if(!activa)return;e.preventDefault();acercar(Math.exp(Math.max(-90,Math.min(90,e.deltaMode?e.deltaY*20:e.deltaY))*.0016));cambio(true)},{passive:false})
  const USA=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Equal','Minus','NumpadAdd','NumpadSubtract'])
  addEventListener('keydown',e=>{if(!activa||e.ctrlKey||e.metaKey||e.altKey||!USA.has(e.code)||e.target.matches('input,select,textarea'))return;teclas.add(e.code);e.preventDefault();cambio(true)})
  addEventListener('keyup',e=>teclas.delete(e.code));addEventListener('blur',()=>{teclas.clear();punteros.clear()})
  const angulo=(a,b,t)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return a+d*t}
  return {
    o,m,acercar,girar,
    get activa(){return activa},
    // Al entrar se conserva la vista que se tenía.
    entrar(){
      activa=true;const p=camera.position,v=camera.getWorldDirection(new p.constructor())
      let t=9;while(t<16000&&p.y+v.y*t>altura(p.x+v.x*t,p.z+v.z*t)+Math.min(1.7,t*.05))t*=1.03
      if(t>=16000||v.y>-.02)t=Math.min(t,Math.max(120,(p.y-altura(p.x,p.z))*3))
      Object.assign(o,{x:lim(p.x+v.x*t,LIM.x),z:lim(p.z+v.z*t,LIM.z),d:t,giro:Math.atan2(-v.x,-v.z),alza:Math.min(1.45,Math.max(.05,Math.asin(-v.y)))});Object.assign(m,o);suelo=null
    },
    salir(){activa=false;punteros.clear();teclas.clear()},
    ir(v,ya){vuelo=ya?null:{a:{...m},b:{...o,...v},t:0};Object.assign(o,v);if(ya){Object.assign(m,o);suelo=null}},
    // Devuelve si la cámara se sigue moviendo.
    paso(dt,quieta){
      if(teclas.size){
        const v=canvas.clientHeight*.55*dt,k=(a,b)=>(teclas.has(a)||teclas.has(b)?1:0)
        mover((k('KeyA','ArrowLeft')-k('KeyD','ArrowRight'))*v,(k('KeyW','ArrowUp')-k('KeyS','ArrowDown'))*v)
        girar((k('KeyQ')-k('KeyE'))*dt*.9,0);const z=k('Minus','NumpadSubtract')-k('Equal','NumpadAdd');if(z)acercar(Math.exp(z*dt*1.4))
      }
      if(vuelo&&!quieta){
        vuelo.t=Math.min(1,vuelo.t+dt/2.4);const t=vuelo.t,e=t*t*t*(t*(t*6-15)+10),{a,b}=vuelo,lejos=Math.hypot(a.x-b.x,a.z-b.z)
        m.x=mix(a.x,b.x,e);m.z=mix(a.z,b.z,e);m.giro=angulo(a.giro,b.giro,e);m.alza=mix(a.alza,b.alza,e)
        m.d=Math.exp(mix(Math.log(a.d),Math.log(b.d),e))+Math.sin(Math.PI*e)*Math.max(0,lejos*.55-Math.max(a.d,b.d)*.4);if(t===1)vuelo=null
      }else{const k=quieta?1:1-Math.exp(-dt*11);for(const c of ['x','z','giro','alza'])m[c]+=(o[c]-m[c])*k;m.d*=Math.pow(o.d/m.d,k)}
      const h=altura(m.x,m.z)+Math.min(1.7,m.d*.05);suelo=suelo===null||quieta?h:suelo+(h-suelo)*(1-Math.exp(-dt*8))
      const c=Math.cos(m.alza)*m.d,x=m.x+Math.sin(m.giro)*c,z=m.z+Math.cos(m.giro)*c
      camera.position.set(x,Math.max(suelo+Math.sin(m.alza)*m.d,altura(x,z)+1.65),z);camera.fov=camera.aspect<1?52:42;camera.lookAt(m.x,suelo,m.z)
      return !!vuelo||teclas.size>0||Math.abs(o.x-m.x)+Math.abs(o.z-m.z)>m.d*.0006||Math.abs(o.giro-m.giro)+Math.abs(o.alza-m.alza)>.0006||Math.abs(o.d/m.d-1)>.0008
    }
  }
}
