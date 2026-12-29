// Vivir la batalla: los ojos de un hombre de la fila. Marcha, espera y dispara con los suyos; también se puede echar a andar.
import {altura} from './terreno.mjs'
import {esJinete} from './figuras.mjs'
import {mix,sat} from './comun.mjs'
// u: unidad · b: batallón dentro de ella · fila y puesto a lo ancho (0 a 1) · hora de entrada · mira: giro y alza al empezar
export const PUESTOS=[
  {id:'puebla',u:'cadogan',b:0,hora:11.03,ancho:.5,fila:1,mira:[-.35,-.02],es:['Con los escoceses','Altos de La Puebla. El 71.º acaba de llegar para ayudar a los españoles de Morillo.'],eu:['Eskoziarrekin','La Pueblako gainak. 71. erregimentua iritsi berri da Morilloren espainiarrei laguntzera.']},
  {id:'gamarra',u:'robinson',b:0,hora:13.075,ancho:.4,fila:2,mira:[-.28,0],es:['Hacia el puente de Gamarra','La brigada de Robinson avanza sin detenerse a disparar. Delante, el pueblo y el puente.'],eu:['Gamarrako zubirantz','Robinsonen brigadak aurrera egiten du, tiro egiteko gelditu gabe. Aurrean, herria eta zubia.']},
  {id:'puente',u:'puenteA',b:0,hora:13.72,fila:3,ancho:.4,mira:[.1,0],es:['Sobre el puente','Seis hombres de frente y los franceses a pocos pasos. El puente cambió de manos varias veces.'],eu:['Zubi gainean','Sei gizon aurrez aurre eta frantsesak pauso gutxira. Zubia behin baino gehiagotan aldatu zen eskuz.']},
  {id:'arinez',u:'brisbane',b:0,hora:14.16,ancho:.45,fila:2,mira:[-.22,0],es:['La carga de Picton','La 3.ª división sube desde el Zadorra contra el centro francés.'],eu:['Pictonen erasoa','3. dibisioa Zadorratik gora doa, frantsesen erdigunearen aurka.']},
  {id:'linea',u:'darricau',b:2,hora:16.93,ancho:.5,mira:[.55,0],es:['En la línea francesa','Tres filas cargan y disparan por secciones ante el avance aliado.'],eu:['Frantziar lerroan','Hiru ilarak txandaka kargatu eta tiro egiten dute, aliatuak hurbildu ahala.']},
  {id:'bateria',u:'ac2',b:1,hora:16.62,i:29,mira:[.5,-.03],es:['Entre los cañones','Más de setenta piezas aliadas disparan a la vez. Fue el mayor duelo de artillería de la guerra en España.'],eu:['Kanoien artean','Aliatuen hirurogeita hamar kanoi baino gehiago aldi berean. Espainiako gerrako artilleria-dueluik handiena izan zen.']},
  {id:'carga',u:'husares',b:0,hora:18.46,ancho:.5,fila:1,mira:[.2,-.04],es:['La carga de los húsares','La caballería británica rodea Vitoria mientras el ejército de José se deshace.'],eu:['Husarren erasoa','Britainiar zalditeriak Gasteiz inguratzen du, Joseren armada desegiten den bitartean.']}
]
export function dentro(lienzo,world,cambio){
  const tr=world.tropas,o={giro:0,alza:0,fov:62,x:0,z:0,y:0,suelto:false,rumbo:0};let activa=false,quien=null,fuerza=0,paso_=0,palanca=[0,0],entra=0
  const teclas=new Set(),punteros=new Map();let pinza=0
  const mirar=(a,b)=>{o.giro+=a;o.alza=Math.max(-1.25,Math.min(1.1,o.alza+b))}
  lienzo.addEventListener('pointerdown',e=>{if(!activa)return;lienzo.setPointerCapture(e.pointerId);punteros.set(e.pointerId,[e.clientX,e.clientY]);pinza=0;cambio()})
  lienzo.addEventListener('pointermove',e=>{
    const p=punteros.get(e.pointerId);if(!activa||!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY
    if(punteros.size===1){const k=o.fov/62*2.1/Math.max(lienzo.clientHeight,420);mirar(dx*k,dy*k)}
    else{const [a,b]=[...punteros.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinza)o.fov=Math.max(28,Math.min(74,o.fov*pinza/d));pinza=d}
    cambio()
  })
  for(const t of ['pointerup','pointercancel'])lienzo.addEventListener(t,e=>{punteros.delete(e.pointerId);pinza=0})
  lienzo.addEventListener('wheel',e=>{if(!activa)return;e.preventDefault();o.fov=Math.max(28,Math.min(74,o.fov*Math.exp(Math.sign(e.deltaY)*.07)));cambio()},{passive:false})
  const USA=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyQ','KeyE'])
  addEventListener('keydown',e=>{if(!activa||e.ctrlKey||e.metaKey||e.altKey||!USA.has(e.code)||e.target.matches('input,select,textarea')||document.querySelector('.panel:not([hidden])'))return;teclas.add(e.code);if(!e.code.startsWith('Shift'))e.preventDefault();cambio()})
  addEventListener('keyup',e=>teclas.delete(e.code));addEventListener('blur',()=>{teclas.clear();punteros.clear()})
  const hay=(...k)=>k.some(c=>teclas.has(c))?1:0
  return {
    o,get activa(){return activa},get suelto(){return o.suelto},get quien(){return quien},
    entrar(u,{b=0,i,ancho=.5,fila=0,mira=[0,0]}={},hora){
      activa=true;tr.calcular(hora);const j=u.bns[Math.min(b,u.bns.length-1)],E=tr.comunes.uEst.value.image.data,F=E[j*32+12]||1,n=E[j*32+23]||1
      let idx=i??Math.min(Math.max(0,n-1),Math.floor(F*ancho)+fila*F);quien={u,j,i:idx,monta:esJinete(tr.bns[j].tipo)}
      o.giro=mira[0];o.alza=mira[1];o.fov=62;o.suelto=false;entra=1;paso_=0;world.corte=true;world.dentro=true
    },
    salir(){activa=false;teclas.clear();punteros.clear();palanca=[0,0];world.dentro=false;tr.comunes.uYo.value.set(-1,-1)},
    volver(){o.suelto=false;entra=1;o.giro=0;o.alza=0},
    empujar(x,y){palanca=[x,y];cambio()},
    paso(dt,hora,reloj,quieta){
      tr.calcular(hora);const E=tr.comunes.uEst.value.image.data,b=quien.j*32,modo=E[b+3],q=tr.enSitio(quien.j,quien.i)
      const rumbo=Math.atan2(q[2],q[3]);let d=rumbo-o.rumbo;d=Math.atan2(Math.sin(d),Math.cos(d))
      const av=hay('KeyW','ArrowUp')-hay('KeyS','ArrowDown')-palanca[1],la=hay('KeyD')-hay('KeyA')+palanca[0];mirar((hay('KeyQ','ArrowLeft')-hay('KeyE','ArrowRight'))*dt*1.5,0)
      const ojo=quien.monta&&!o.suelto?2.36:1.6;let vel=0
      if(!o.suelto&&(Math.abs(av)>.05||Math.abs(la)>.05)){o.suelto=true;o.giro+=0}
      if(!o.suelto){
        o.rumbo+=entra?d:d*(1-Math.exp(-dt*5));const k=entra?1:1-Math.exp(-dt*9);o.x+=(q[0]-o.x)*k;o.z+=(q[1]-o.z)*k;vel=modo===1||modo>=3?quien.monta?modo>2?3:1.4:E[b+27]*(modo===3?1.25:1):0
      }else{
        const g=o.rumbo+o.giro,v=(hay('ShiftLeft','ShiftRight')?5.2:Math.hypot(...palanca)>.95?3.4:2)*dt,L=Math.max(1,Math.hypot(av,la)),f=[Math.sin(g),Math.cos(g)]
        o.x+=(f[0]*av-f[1]*la)*v/L;o.z+=(f[1]*av+f[0]*la)*v/L;if(av||la)vel=v/dt/2.1
      }
      const y=tr.piso(o.x,o.z);o.y=entra?y:o.y+(y-o.y)*(1-Math.exp(-dt*12));entra=0
      // El paso: la cabeza sube y baja dos veces por zancada. Con menos movimiento, si así lo pide el equipo.
      paso_+=vel*dt*(quien.monta&&!o.suelto?.62:1);fuerza+=((vel?1:0)-fuerza)*(1-Math.exp(-dt*6));const w=quieta?0:fuerza*(quien.monta&&!o.suelto?2.6:1),t=paso_*2*Math.PI
      const g=o.rumbo+o.giro,a=o.alza,c=world.camera,sx=Math.sin(g),cz=Math.cos(g),res=quieta?0:Math.sin(reloj*1.6)*.004,ade=o.suelto?0:quien.monta?.10:.09,L=Math.sin(t)*.018*w
      const x=o.x+Math.sin(o.rumbo)*ade-cz*L,z=o.z+Math.cos(o.rumbo)*ade+sx*L,h=o.y+ojo+Math.sin(t*2)*.022*w+res
      c.position.set(x,h,z);c.fov=o.fov*(c.aspect<1?1.18:1);c.lookAt(x+sx*Math.cos(a),h+Math.sin(a)+Math.sin(t*2+.6)*.006*w,z+cz*Math.cos(a));c.rotateZ(Math.sin(t)*.006*w);c.userData.foco=0
      tr.comunes.uYo.value.set(o.suelto?-1:quien.j,o.suelto?-1:quien.i)
      return true
    }
  }
}
