import {Vector3} from 'three'
import {altura} from './terreno.mjs'
import {oculto} from './rotulos.mjs'
import {geografia,situacion,relato} from './campana.mjs'
import {dibujarCarta,tinta,trazar,frente,halo,rotular,flecha} from './carta.mjs'

const $=s=>document.querySelector(s)
const caja=b=>[b.left-5,b.right+5,b.top-4,b.bottom+5]
const iconos={
  agua:'M1 8Q5 3 10 8T20 8T30 8',
  flecha:'M1 8H28M22 3L29 8L22 13',
  linea:'M1 8H29M5 4V12M15 4V12M25 4V12',
  marcha:'M1 8H5M10 8H14M19 8H27M22 3L29 8L22 13',
  via:'M1 8H6M13 8H18M25 8H29',
  corte:'M10 3L20 13M20 3L10 13'
}
function clave(contenedor,e,eu,mini=false){
  const t=(a,b)=>eu?b:a,items=[]
  const aliado=mini?t('Aliados','Aliatuak'):e.artilleria?t('Batería aliada','Aliatuen bateria'):t('Avance aliado','Aliatuen erasoa')
  const defensa=mini?t('Imperiales','Inperialak'):e.artilleria?t('Batería de José','Joseren bateria'):t('Defensa de José','Joseren defentsa')
  const marcha=e.fase==='refuerzos'?t('Refuerzos de José','Joseren errefortzuak'):t('Retirada de José','Joseren erretiratzea')
  if(e.avance.length||e.artilleria)items.push([e.artilleria?'linea':'flecha','aliado',aliado])
  if(e.defensa.length)items.push(['linea','imperial',defensa])
  if(e.marcha.length&&(!mini||!e.defensa.length))items.push(['marcha','imperial',mini?defensa:marcha])
  if(!mini||!items.length)items.push(['agua','agua',t('Río Zadorra','Zadorra ibaia')])
  if(e.vias.length&&(!mini||items.length<2))items.push(['via','camino',e.vias.length===1&&e.vias[0]==='francia'?t('Calzada real','Errege bidea'):t('Caminos','Bideak')])
  if(!mini&&e.cortada)items.push(['corte','aliado',t('Paso cerrado','Pasabidea itxita')])
  const id=items.map(([i,c,n])=>i+c+n).join('/')
  if(contenedor.dataset.clave===id)return
  contenedor.dataset.clave=id
  contenedor.innerHTML=items.map(([i,c,n])=>'<span><svg aria-hidden="true" viewBox="0 0 30 16"><path stroke="'+tinta[c]+'" d="'+iconos[i]+'"/></svg>'+n+'</span>').join('')
}
function distancia(g,id,eu){
  const a=g.lugares[id],v=g.lugares.Vitoria,x=a.x-v.x,z=a.z-v.z,km=Math.round(Math.hypot(x,z)/1000)
  if(km<1)return v.n
  const i=(Math.round(Math.atan2(z,x)*4/Math.PI)+8)%8
  const es=['este','sureste','sur','suroeste','oeste','noroeste','norte','noreste']
  const ek=['ekialdera','hego-ekialdera','hegoaldera','hego-mendebaldera','mendebaldera','ipar-mendebaldera','iparraldera','ipar-ekialdera']
  return a.n+' · '+(eu?'Gasteiztik '+km+' km '+ek[i]:km+' km al '+es[i]+' de Vitoria')
}
const nombreLinea={
  zadorra:['Río Zadorra','Zadorra ibaia'],francia:['Calzada de Francia','Frantziako bidea'],
  este:['Hacia Salvatierra','Agurainerantz'],primera:['Primera línea imperial','Lehen lerro inperiala'],
  defensaN:['Defensa imperial','Defentsa inperiala'],cima:['Defensa imperial','Defentsa inperiala'],
  alturas:['Refuerzos de José','Joseren errefortzuak'],imperial:['Batería imperial','Bateria inperiala'],
  aliada:['Batería aliada','Aliatuen bateria']
}
// Proyección posterior al encuadre final. Los trazos se interrumpen al ocultarlos el relieve.
function sobreTerreno(canvas,world,g,e,eu,reservas){
  const {w,h,camera:cam}=world,p=new Vector3()
  const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2350000/(w*h)))
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  const ctx=canvas.getContext('2d')
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
  const chico=w<635||h<460,ancho=chico?3.2:4.7
  const proyectar=([x,z],alto=5)=>{
    p.set(x,altura(x,z)+alto,z).project(cam)
    if(p.z< -1||p.z>1||Math.abs(p.x)>1.12||Math.abs(p.y)>1.12||oculto(cam.position,[x,z,alto]))return
    return [(1+p.x)*w/2,(1-p.y)*h/2]
  }
  const etiquetas=[]
  for(const id of e.suelo){
    const agua=id==='zadorra',via=id==='este'||id==='francia',viaje=id==='alturas'
    const color=agua?tinta.agua:via?tinta.camino:id==='aliada'?tinta.aliado:tinta.imperial
    const l=g.rutas[id],tramos=[]
    let tramo=[]
    const anadir=v=>{
      const q=proyectar(v,agua?3:6)
      if(!q){if(tramo.length>1)tramos.push(tramo);tramo=[]}
      else tramo.push(q)
    }
    for(let i=0;i<l.length;i++){
      const a=l[i-1],b=l[i]
      if(a&&!agua){
        const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/46)
        for(let j=1;j<n;j++)anadir([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])
      }
      anadir(b)
    }
    if(tramo.length>1)tramos.push(tramo)
    const puntos=[]
    for(const v of tramos){
      if(agua){
        trazar(ctx,v,'#13383f88',ancho*2.7,[],false)
        trazar(ctx,v,color,ancho*.92)
        trazar(ctx,v,'#daffff',1,[],false)
      }else if(via)trazar(ctx,v,color,ancho*.9,[10,7])
      else if(viaje)flecha(ctx,v,color,ancho,true)
      else frente(ctx,v,color,ancho)
      for(const q of v)if(q[0]>28&&q[0]<w-28&&q[1]>75&&q[1]<h-98)puntos.push(q)
    }
    puntos.sort((a,b)=>Math.hypot(a[0]-w*.44,a[1]-h*.47)-Math.hypot(b[0]-w*.44,b[1]-h*.47))
    if(puntos.length>1)etiquetas.push({puntos,n:nombreLinea[id][eu?1:0],color})
  }
  if(e.foco!=='rio'&&e.foco!=='frente'&&e.foco!=='baterias'){
    const a=g.lugares[e.foco],q=proyectar([a.x,a.z],9)
    if(q&&q[0]>15&&q[0]<w-15&&q[1]>70&&q[1]<h-90)etiquetas.unshift({puntos:[q],n:a.n,color:tinta.foco})
  }
  for(const {puntos,n,color} of etiquetas){
    for(let i=0;i<puntos.length;i+=Math.max(1,Math.floor(puntos.length/14))){
      const q=puntos[i]
      if(reservas.some(([l,r,t,d])=>q[0]>l&&q[0]<r&&q[1]>t&&q[1]<d))continue
      if(rotular(ctx,reservas,w,h,q,n,color,chico?14:18,[-3,3,-1,1])){
        halo(ctx,q,chico?4:6,color);break
      }
    }
  }
}

export function orientacion(world,base,S,peli,eu,quieta,andar,pedir){
  const t=(a,b)=>eu?b:a,carta=$('#carta'),local=$('#localizador'),atlas=$('#atlas'),trazos=$('#trazos')
  const central=$('#plano-general'),mini=$('#plano-local'),amplio=$('#plano-atlas')
  let g,anterior='',estado,mostrar=true,continuar=false,instante=0
  function iniciar(mapa){
    g=geografia(mapa,eu);anterior='';pedir()
  }
  async function preparar(){
    if(world.mapa){iniciar(world.mapa);return}
    // Sin WebGL se usan las mismas coordenadas y las imágenes de reserva.
    try{
      const r=await fetch(base+'datos/mapa.json')
      if(!r.ok)throw Error('mapa')
      iniciar(await r.json())
    }catch{$('#ver-mapa').hidden=true;$('#ver-guia').closest('label').hidden=true}
  }
  function ocultar(){
    local.hidden=true;trazos.hidden=true;carta.hidden=true;anterior='';estado=null
    document.body.classList.remove('en-carta')
  }
  function actualizar(p,s,ilustrado){
    if(!g||S.modo!=='documental'||!$('#final').hidden){ocultar();return false}
    const e=estado=situacion(p,s),esCarta=!!p.carta
    // Los mapas locutados forman parte del relato incluso si se apagan los rótulos.
    const visible=mostrar&&!document.body.classList.contains('apertura')&&s>=p.intro
    carta.hidden=!esCarta
    // En un primer plano manda el rostro.
    const toma=peli.toma(p,s)
    local.hidden=!visible||!e.recuadro||!!toma.primer
    trazos.hidden=!visible||ilustrado||!e.suelo.length||toma!==p.tomas[0]&&!toma.trazos||!!toma.primer
    document.body.classList.toggle('en-carta',esCarta)
    instante=s-(p.textos[0]?.a||0)
    const paso=[p.id,e.indice,local.hidden,innerWidth,innerHeight,quieta?0:Math.floor(s*24)].join('/')
    if(anterior===paso)return esCarta
    anterior=paso
    if(!local.hidden){
      const n=g.lugares[e.foco].n
      const cab=local.querySelector('b'),titulo=e.foco==='rio'?t('Río Zadorra','Zadorra ibaia'):n
      if(cab.textContent!==titulo){
        cab.textContent=titulo
        local.setAttribute('aria-label',t('Ampliar mapa de ','Handitu mapa · ')+titulo)
        local.title=distancia(g,e.foco,eu)
      }
      clave($('#clave-local'),e,eu,true)
      dibujarCarta(mini,g,e,eu,true,instante,quieta)
    }
    if(esCarta){
      const [titulo,explicacion]=relato(e.fase,eu)
      if($('#tit-carta').textContent!==titulo){
        $('#serie-mapa').textContent=t('Mapa','Mapa')+' 0'+({rio:1,columnas:2,flanco:3})[p.carta]+' / 03'
        $('#tit-carta').textContent=titulo
        central.setAttribute('aria-label',explicacion)
        carta.querySelector('.aprox').textContent=e.carta==='rio'?t('Distancia en línea recta','Distantzia lerro zuzenean'):t('Maniobra esquemática','Maniobraren eskema')
      }
      // Reservar el espacio de la leyenda desde el principio. En vertical, una
      // línea nueva de texto desplazaría el río mientras se dibujan las flechas.
      clave($('#clave-carta'),situacion(p,s,true),eu)
      dibujarCarta(central,g,e,eu,false,instante,quieta)
    }
    return esCarta
  }
  function proyectar(){
    if(!g||!estado||S.modo!=='documental')return []
    const {w,h}=world,cajas=[]
    if(!local.hidden)cajas.push(caja(local.getBoundingClientRect()))
    if(!trazos.hidden){
      cajas.push([0,202,0,80],[w-238,w,0,80],[0,w,h-(S.anda&&!document.body.classList.contains('despierto')?67:112),h])
      const sub=$('#subtitulo.ver')
      if(sub)cajas.push(caja(sub.getBoundingClientRect()))
      sobreTerreno(trazos,world,g,estado,eu,cajas)
    }
    return cajas
  }
  function ampliar(){
    if(!g||S.modo!=='documental'||!$('#final').hidden||atlas.open)return
    const p=peli.planos[peli.en(S.s)],e=situacion(p,S.s-p.ini,true)
    continuar=S.anda
    if(continuar)andar(false)
    const [titulo,explicacion]=relato(e.fase,eu)
    $('#tit-atlas').textContent=titulo
    $('#hora-mapa').textContent=t('Situación','Kokapena')+' · '+$('#hora').textContent
    $('#sector-mapa').textContent=distancia(g,e.foco,eu)
    $('#historia-mapa').textContent=explicacion
    amplio.setAttribute('aria-label',explicacion)
    clave($('#clave-atlas'),e,eu)
    atlas.showModal();atlas.scrollTop=0
    dibujarCarta(amplio,g,e,eu,false,0,true,true)
  }
  $('#salir-atlas').onclick=()=>atlas.close()
  $('#ver-mapa').onclick=local.onclick=ampliar
  atlas.addEventListener('close',()=>{
    if(continuar&&S.modo==='documental')andar(true)
    continuar=false;anterior='';pedir()
  })
  $('#ver-guia').checked=true
  $('#ver-guia').onchange=ev=>{mostrar=ev.target.checked;anterior='';pedir()}
  addEventListener('resize',()=>{
    anterior=''
    if(atlas.open){
      const p=peli.planos[peli.en(S.s)]
      dibujarCarta(amplio,g,situacion(p,S.s-p.ini,true),eu,false,0,true,true)
    }
  })
  return {preparar,ocultar,actualizar,proyectar,ampliar}
}
