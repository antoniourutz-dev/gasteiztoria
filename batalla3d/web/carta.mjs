// Cartografía local. Una sola matriz de alturas para el relieve 3D y el mapa cenital.
import {LUGARES} from './nombres.mjs'
import {alturas} from './terreno.mjs'
import {X0,Z0,W,H,PASO} from './comun.mjs'
export const tinta={agua:'#65e2e7',camino:'#ffdf9a',aliado:'#ff8974',imperial:'#8fb7ff',papel:'#fff5da',foco:'#ffe19a'}
const sombra='#071718',TAU=2*Math.PI
const sat=x=>Math.min(1,Math.max(0,x))
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function proyeccion(ancho,alto,detalle=false){
  // La ventana de detalle acerca el flanco oeste y mantiene Vitoria a la vista.
  const [o,e,n,s]=detalle?[-12800,1850,-3000,5650]:[-16350,6830,-9130,10800]
  const k=Math.min(ancho/(e-o),alto/(s-n))
  const x=ancho/2-(o+e)*k/2,y=alto/2-(n+s)*k/2
  return {k,xy:([u,v])=>[x+u*k,y+v*k]}
}
export function tramo(v,q){
  if(q>=1)return v
  if(q<=0)return []
  let d=0
  for(let i=1;i<v.length;i++)d+=dist(v[i-1],v[i])
  d*=q
  const partes=[v[0]]
  for(let i=1;i<v.length;i++){
    const a=v[i-1],b=v[i],l=dist(a,b)
    if(d>=l){d-=l;partes.push(b);continue}
    partes.push([a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l]);break
  }
  return partes
}
export function trazar(ctx,puntos,color,ancho,guiones=[],borde=true){
  if(puntos.length<2)return
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(guiones)
  ctx.beginPath();ctx.moveTo(...puntos[0])
  for(let i=1;i<puntos.length;i++)ctx.lineTo(...puntos[i])
  if(borde){ctx.strokeStyle='#061617bb';ctx.lineWidth=ancho+2.6;ctx.stroke()}
  ctx.strokeStyle=color;ctx.lineWidth=ancho;ctx.stroke();ctx.restore()
}
export function frente(ctx,puntos,color,w){
  if(puntos.length<2)return
  trazar(ctx,puntos,color,w)
  // Los travesaños distinguen posiciones de flechas de marcha incluso sin color.
  const [a,b]=[puntos[0],puntos.at(-1)],n=Math.min(34,Math.max(1,Math.round(dist(a,b)/(w*4))))
  for(let i=0;i<=n;i++){
    const v=tramo(puntos,i/n||.001),m=v.at(-1),d=v.at(-2),k=w*1.12/(dist(m,d)||1),x=(m[1]-d[1])*k,y=(d[0]-m[0])*k
    trazar(ctx,[[m[0]-x,m[1]-y],[m[0]+x,m[1]+y]],color,Math.max(w*.6,1.8),[],false)
  }
}
export function flecha(ctx,r,color,w,guion=false){
  if(r.length<2)return
  const b=r.at(-1),a=r.at(-2),d=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.min(w*3,dist(b,r[0])*.48)
  trazar(ctx,r,color,w,guion?[w*1.65,w*1.5]:[])
  ctx.save();ctx.translate(...b);ctx.rotate(d);ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(w*.44,0);ctx.lineTo(-l,-l*.66);ctx.lineTo(-l*.75,0);ctx.lineTo(-l,l*.66);ctx.closePath()
  ctx.fill();ctx.restore()
}
export function halo(ctx,p,r,color){
  ctx.save();ctx.translate(...p)
  ctx.fillStyle=sombra;ctx.strokeStyle=color;ctx.lineWidth=1.6
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()
  ctx.beginPath();ctx.arc(0,0,Math.min(4,r*.47),0,TAU);ctx.fill();ctx.stroke();ctx.restore()
}
function crearRelieve(){
  const lienzo=document.createElement('canvas'),w=lienzo.width=(W-1)/2,h=lienzo.height=(H-1)/2
  const ctx=lienzo.getContext('2d'),im=ctx.createImageData(w,h),a=alturas
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const pos=(j*2+1)*W+i*2+1,idx=(j*w+i)*4,t=a[pos],dx=(a[pos+1]-a[pos-1])/32,dz=(a[pos+W]-a[pos-W])/32
    const l=Math.max(-20,Math.min(64,(dx+dz)*102)),c=Math.min(1,Math.max(0,t/330))
    const surco=Math.floor(t/40)!==Math.floor(a[pos+2]/40)||Math.floor(t/40)!==Math.floor(a[pos+W]/40)?-10:0
    const v=l+surco+Math.sin(j*51.31+i*117.6)*2
    im.data[idx]=30+c*43+v;im.data[idx+1]=57+c*27+v;im.data[idx+2]=56+c*12+v*.85;im.data[idx+3]=255
  }
  ctx.putImageData(im,0,0)
  return lienzo
}
let relieve
function fondo(ctx,w,h,g,pr){
  const {xy,k}=pr
  ctx.fillStyle='#192e2f';ctx.fillRect(0,0,w,h)
  if(alturas[0]||alturas[5000]){
    relieve??=crearRelieve()
    const [x,y]=xy([X0,Z0]),u=(W-1)*PASO*k,v=(H-1)*PASO*k
    ctx.drawImage(relieve,x,y,u,v)
    // El sombreado se desvanece en los límites del levantamiento.
    for(const [x0,y0,x1,y1] of [[x,0,x+u*.06,0],[x+u,0,x+u*.94,0],[0,y,0,y+v*.08],[0,y+v,0,y+v*.92]]){
      const gr=ctx.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'#192e2f');gr.addColorStop(1,'#192e2f00');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h)
    }
  }
  const salto=k>.03?2000:5000
  for(let i=-160000;i<=160000;i+=salto){
    const [x,y]=xy([i,i])
    if(x>=0&&x<w)trazar(ctx,[[x,0],[x,h]],'#ecf7d71b',.65,[],false)
    if(y>=0&&y<h)trazar(ctx,[[0,y],[w,y]],'#ecf7d71b',.65,[],false)
  }
  for(const [id,path] of Object.entries(g.caminos)){
    const principal=id.startsWith('real-')||id==='salvatierra'
    trazar(ctx,path.map(xy),principal?'#dcca9e7d':'#ebdcb43f',principal?1.4:.85,[],false)
  }
  for(const [,,x,z] of LUGARES){
    const [u,v]=xy([x,z]);ctx.fillStyle='#fff0cc85';ctx.beginPath();ctx.arc(u,v,k>.02?1.9:1,0,TAU);ctx.fill()
  }
}

function texto(ctx,x,y,s,c,tam,serif=false){
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=(serif?'600 ':'650 ')+tam+'px '+(serif?'Georgia,serif':'system-ui,sans-serif')
  ctx.strokeStyle='#102222db';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeText(s,x,y)
  ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function escala(ctx,w,h,k,eu,mini,indicar){
  const a=mini?12:Math.min(19,Math.max(14,w*.021)),d=mini?20:Math.min(39,Math.max(22,w*.043))
  const x=w-d,y=d+15
  ctx.save()
  if(indicar)halo(ctx,[x,y],a*1.48,tinta.foco)
  ctx.beginPath();ctx.moveTo(x,y-a);ctx.lineTo(x+a*.4,y+a*.55);ctx.lineTo(x,y+a*.27);ctx.lineTo(x-a*.4,y+a*.55);ctx.closePath()
  ctx.fillStyle=tinta.papel;ctx.fill()
  texto(ctx,x,y-a-8,eu?'I':'N',tinta.papel,a*.95)
  if(!mini){
    const z=h-19,l=(k>.047?1000:k>.022?2000:5000)
    trazar(ctx,[[20,z-4],[20,z],[20+l*k,z],[20+l*k,z-4]],tinta.papel,1.8)
    texto(ctx,20+l*k/2,z-14,l/1000+' km',tinta.papel,12)
  }
  ctx.restore()
}
export function rotular(ctx,cajas,w,h,p,n,color,tam,posiciones=[-1,1,0,2],serif=false){
  // Probar cuatro lados y una segunda fila. El punto de anclaje nunca se desplaza.
  ctx.font=(serif?'600 ':'650 ')+tam+'px '+(serif?'Georgia,serif':'system-ui,sans-serif')
  const a=ctx.measureText(n).width/2+5,b=tam*.65+2
  for(const j of posiciones){
    const x=Math.max(a+5,Math.min(w-a-5,p[0]+(j===0?a+10:j===2?-a-10:0)))
    const y=p[1]+(j===0||j===2?0:Math.sign(j)*(b+(Math.abs(j)===1?10:29)))
    if(y-b<4||y+b>h-3||a*2>w-8||cajas.some(([l,r,t,d])=>x+a>l&&x-a<r&&y+b>t&&y-b<d))continue
    cajas.push([x-a,x+a,y-b,y+b])
    if(Math.abs(j)>1&&j!==2)trazar(ctx,[[p[0],p[1]+Math.sign(j)*4],[x,y-Math.sign(j)*b]],color,1)
    texto(ctx,x,y,n,color,tam,serif)
    return true
  }
  return false
}

const ventanas=new WeakMap()
export function dibujarCarta(canvas,g,e,eu,mini,tiempo,quieta,resumen=false){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!g)return
  const detalle=e.fase==='flanco'||(!mini&&['paso','centro','retroceso','baterias','ruptura'].includes(e.fase))
  const pr=proyeccion(w,h,detalle),{xy,k}=pr,ctx=canvas.getContext('2d')
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2350000/(w*h)))
  const clave=[w,h,detalle,dpr,!!alturas[0]].join('/')
  let guardada=ventanas.get(canvas)
  if(guardada?.clave!==clave){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    const superficie=document.createElement('canvas')
    superficie.width=canvas.width;superficie.height=canvas.height
    const plano=superficie.getContext('2d');plano.scale(dpr,dpr);fondo(plano,w,h,g,pr)
    guardada={clave,superficie};ventanas.set(canvas,guardada)
  }
  ctx.resetTransform();ctx.drawImage(guardada.superficie,0,0);ctx.scale(dpr,dpr)
  const petit=w<315||h<185,peque=mini||w<480||h<290
  const grosor=petit?2.1:peque?3:Math.min(7,3.8+w/520)
  const tam=mini?(petit?11.2:13):Math.max(12,Math.min(19,w/44,h/23))
  const sube=(a,b)=>quieta||resumen?1:sat((tiempo-a)/b)
  const t=(key,q=1)=>tramo(g.rutas[key],q).map(xy)
  const esRio=e.carta==='rio',esPlan=e.carta==='columnas',esCostado=e.carta==='flanco'
  const agua=t('zadorra')
  const foco=esRio&&!resumen&&e.indice<2
  trazar(ctx,agua,foco?'#65c5cb88':'#51bdc7',grosor*.83)
  if(esRio&&!foco){
    const tramoRio=t('zadorra',sube(5.15,7.8))
    trazar(ctx,tramoRio,'#6fe8ee44',grosor*2.7,[],false)
    trazar(ctx,tramoRio,tinta.agua,grosor*1.04)
  }
  if(!mini&&k>.018)for(const [,x,z,angulo] of g.puentes){
    const [u,v]=xy([x,z]),a=Math.cos(angulo)*5.5,b=Math.sin(angulo)*5.5
    trazar(ctx,[[u-a,v-b],[u+a,v+b]],'#ffefc2',2.4)
  }
  for(const id of e.vias)trazar(ctx,t(id),tinta.camino,grosor*.76,[grosor*1.55,grosor])
  for(const id of e.defensa)frente(ctx,t(id,esPlan?sube(13.45,1.3):1),tinta.imperial,grosor)
  if(e.artilleria)frente(ctx,t('aliada'),tinta.aliado,grosor)
  for(const id of e.marcha)flecha(ctx,t(id,sube(0,2.4)),tinta.imperial,grosor*.9,true)
  const salidas={graham:0,hill:4.7,wellington:8.45,dalhousie:9.55,cuarta:4.96,flanco:9.9}
  for(const id of e.avance){
    const q=esPlan||esCostado?sube(salidas[id]??0,2.3):sube(0,1.8)
    flecha(ctx,t(id,q),tinta.aliado,grosor)
  }
  const pos=id=>xy([g.lugares[id].x,g.lugares[id].z])
  if(e.cortada){
    const [x,y]=pos('Durana'),r=petit?5:9
    for(const j of [1,-1])trazar(ctx,[[x-r,y+r*j],[x+r,y-r*j]],tinta.aliado,grosor)
  }
  const cajas=[[w-(mini?40:65),w,0,mini?58:90],[0,mini?0:145,h-40,h]]
  const v=pos('Vitoria')
  // La medida enlaza dos puntos del modelo. No es el recorrido de un camino.
  if(esRio&&(resumen||e.indice>=4)){
    const b=pos('pTrespuentes'),km=Math.round(dist(v,b)/k/1000)
    trazar(ctx,tramo([v,b],sube(12,1.35)),tinta.foco,1.7,[2,6])
    if(resumen||quieta||tiempo>13.3){
      rotular(ctx,cajas,w,h,[(b[0]+v[0])/2,(b[1]+v[1])/2],'≈ '+km+' km',tinta.foco,tam,[1,-1])
    }
  }
  const lugar=(id,c=tinta.papel,t=tam,preferencia=[-1,1,0,2,-3,3])=>{
    const p=pos(id)
    if(p[0]<2||p[0]>w-2||p[1]<2||p[1]>h-2)return
    if(id!=='rio'&&id!==e.foco&&id!=='Vitoria'){
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(...p,peque?2:3.2,0,TAU);ctx.fill()
    }
    rotular(ctx,cajas,w,h,p,g.lugares[id].n,c,t,preferencia,id==='Vitoria')
  }
  ctx.save();ctx.translate(...v);ctx.rotate(Math.PI/4);ctx.fillStyle=tinta.papel;ctx.fillRect(-3.8,-3.8,7.6,7.6);ctx.restore()
  if(!e.cortada||e.foco!=='Durana'){
    const radio=(petit?6:peque?8:12)+(quieta||resumen?0:2*Math.sin(tiempo*3))
    halo(ctx,pos(e.foco),radio,tinta.foco)
  }
  lugar('Vitoria',tinta.papel,tam*(petit?1.13:1.32),[1,2,-1,0])
  if(e.foco!=='Vitoria')lugar(e.foco,e.foco==='rio'?tinta.agua:tinta.foco,tam,[-1,1,0,2,-3,3])
  if(!mini&&e.fase==='plan'){
    const nombres=[['graham','Graham',-1620,-7380],['hill','Hill',-11350,8010],['wellington','Wellington',-12600,3120],['dalhousie','Dalhousie',-11200,-5470]]
    for(const [id,n,x,z] of nombres)if(e.avance.includes(id))
      rotular(ctx,cajas,w,h,xy([x,z]),n,'#ffb8a5',tam,id==='hill'?[1,0,-1,2]:[-1,1,0,2,-3,3])
  }
  if(!mini&&(e.fase==='linea'||e.fase==='plan')&&k>.02){
    for(const [id,n,x,z] of [['primera','Gazan',-8510,3940],['segunda','Drouet d’Erlon',-5250,1680],['norte','Reille',-1960,-4270]]){
      if(e.defensa.includes(id))rotular(ctx,cajas,w,h,xy([x,z]),n,'#bdd6ff',tam*.95,id==='norte'?[2,-1]:[0,1])
    }
  }
  if(esCostado&&!mini){
    const amplio=k>.038
    const frente=amplio?(eu?' · aurrez aurre':' · de frente'):''
    const lado=amplio?(eu?' · hegaletik':' · por el flanco'):''
    if(e.avance.includes('cuarta'))rotular(ctx,cajas,w,h,xy([-10800,2910]),(eu?'4. dibisioa':'4.ª División')+frente,'#ffb8a5',tam,[1,-1,2,3])
    if(e.avance.includes('flanco'))rotular(ctx,cajas,w,h,xy([-8830,880]),'Kempt'+lado,'#ffb8a5',tam,[0,2,1,-1])
  }
  const usados=new Set(['Vitoria',e.foco])
  for(const id of [...e.otros,...(foco||mini?[]:['rio'])]){
    if(usados.has(id)||mini&&usados.size>=(petit?2:4))continue
    if(!mini&&k<.014&&(id==='Mendoza'||id==='jundiz'||id==='pNanclares'&&esPlan))continue
    usados.add(id)
    lugar(id,id==='rio'?tinta.agua:'#f1e7cf',tam*.96)
  }
  escala(ctx,w,h,k,eu,mini,esRio&&e.indice===1)
}
