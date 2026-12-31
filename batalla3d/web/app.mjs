// El documental y la exploración libre: portada, reproducción, mandos y paneles.
import {escenario,mundo} from './mundo.mjs'
import {altura} from './terreno.mjs'
import {pelicula} from './pelicula.mjs'
import {flechas} from './flechas.mjs'
import {libre} from './libre.mjs'
import {PUESTOS,dentro} from './dentro.mjs'
import {sonido} from './sonido.mjs'
import {narrador} from './locucion.mjs'
import {sacudir} from './sucesos.mjs'
import {orientacion} from './orientacion.mjs'
import {relato,situacion} from './campana.mjs'
import {rotulos} from './rotulos.mjs'
import {nombre} from './nombres.mjs'
import {GENTE,GRUPOS,JUEGO} from './quien.mjs'
import {uniforms} from './comun.mjs'
import guion from '../guion.json'
const raiz=document.documentElement,eu=raiz.lang==='eu',L=eu?'eu':'es',base=raiz.dataset.recursos,$=s=>document.querySelector(s),t=(a,b)=>eu?b:a
const quieta=matchMedia('(prefers-reduced-motion:reduce)').matches,audios=JSON.parse($('#audios')?.textContent||'{}')
const lienzo=$('#escena'),velo=$('#velo'),world={},peli=pelicula(guion,L,audios[L]??{},world,audios.es)
world.vias={}
const calidad=window.calidad3d;world.realismo=!!calidad?.realismo
const ritmo=calidad?.ritmo(4),ESCALA=[1,.86,.72,.6,.5]
const S={modo:'portada',s:0,anda:false,vel:1,plano:-1,hora:4.6,reloj:0,horaLibre:0,ritmoHora:60,rot:true,sub:true,ficha:null,sigue:false}
let ilustrado=false,guia,mapa,camaraLibre,ojos,son,puesto=-1,previo=0,pide=true,sucio=0,ultimoGesto=0,quietaHasta=0
const voz=peli.planos.some(p=>p.voz)?narrador(peli.planos,v=>{$('#aviso-voz').hidden=!v},base+'audio/'+L+'/'):null
const cuerpo=document.body,pedir=()=>{if(!pide){pide=true;requestAnimationFrame(cuadro)}}
const atlas=orientacion(world,base,S,peli,eu,quieta,andar,pedir)
world.pedir=()=>{sucio=Math.max(sucio,2);pedir()}
const reloj=h=>{const m=Math.floor(h*60+1e-6);return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`}
const minutos=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`

// ---------------------------------------------------------------- Cuadro a cuadro
function cuadro(ahora){
  pide=false
  const transcurrido=previo?Math.max(0,(ahora-previo)/1000):0
  const dt=Math.min(.1,transcurrido);previo=ahora
  let sigue=false
  if(S.modo==='portada')return
  if(S.modo==='documental'){
    if(S.anda&&!document.hidden){
      // Solo la simulación necesita pasos cortos. Los silencios y títulos se miden en tiempo real.
      const meta=S.s+Math.min(2,transcurrido)*S.vel
      // Tras un salto, el relato espera un instante a que lleguen los personajes de la toma.
      if(S.espera&&(ahora>S.espera||S.toma&&world.personajes.listos(Object.keys(S.toma.gente??{}))))S.espera=0
      const avance=S.espera?S.s:voz&&!S.mudo?voz.reloj(peli.en(meta),meta,S.vel,S.s):meta
      S.reloj+=Math.max(0,avance-S.s);S.s=avance
      if(S.s>=peli.total){S.s=peli.total-.01;S.anda=false;fin()}
      sigue=S.anda
    }
    poner()
  }else if(S.modo==='dentro'){
    const v=S.anda?dt:0;S.horaLibre=Math.min(20.6,S.horaLibre+v/3600);S.reloj+=v;S.hora=S.horaLibre
    ojos.paso(dt||.016,S.hora,S.reloj,quieta);$('#a-la-fila').hidden=!ojos.suelto
    sigue=S.anda||ahora<quietaHasta||ojos.o.suelto
  }else{
    if(S.anda){S.horaLibre=Math.min(20.6,S.horaLibre+dt*S.ritmoHora/3600);if(S.horaLibre>=20.6)andar(false)}
    S.reloj+=dt;S.hora=S.horaLibre
    if(S.sigue&&S.ficha){camaraLibre.o.x=S.ficha.x??camaraLibre.o.x;camaraLibre.o.z=S.ficha.z??camaraLibre.o.z}
    const mueve=camaraLibre.paso(dt||.016,quieta)
    sigue=mueve||S.anda||ahora<quietaHasta||!quieta&&combate()
    barraLibre()
  }
  $('#hora').textContent=reloj(S.hora)
  if(S.modo==='documental'&&atlas.actualizar(peli.planos[S.plano],S.s-peli.planos[S.plano].ini,ilustrado)){
    // El mapa ocupa la pantalla. Descansan la GPU y el ambiente del plano anterior.
    son?.callar(true)
    if(sigue&&!document.hidden)pedir()
    return
  }
  if(ilustrado){
    if(sigue&&!document.hidden)pedir()
    return
  }
  world.escala=ESCALA[ritmo?.nivel??0]
  const h=world.camera.position.y-altura(world.camera.position.x,world.camera.position.z)
  world.bloques=S.modo==='portada'||S.modo==='dentro'?0:S.modo==='libre'?1:h>105?1:0
  son?.callar(S.modo!=='libre'&&!S.anda||S.modo==='portada'||cuerpo.classList.contains('apertura')&&S.modo==='documental'&&!S.anda);son?.bajar(S.modo==='documental'&&!!voz?.hablando)
  if(!quieta&&S.modo!=='libre')sacudir(world,S.modo==='documental'?S.s:S.reloj,S.modo==='dentro'?1:.7)
  try{world.dibujar(S.hora,S.modo==='documental'?S.s:S.reloj)}
  catch(e){usarFotogramas(e);return}
  if(sigue&&!cuerpo.classList.contains('apertura'))ritmo?.dibujada()
  const huecos=atlas.proyectar()
  const etiquetas=S.modo==='documental'&&S.rot?S.toma?.etiquetas??'':''
  // El relieve señalado ya nombra los objetivos. Evitar la nube de unidades de fondo.
  guia?.(S.modo==='libre'?(S.rot?'todo':''):!$('#trazos').hidden?'':etiquetas,huecos)
  if(world.tierra.pendientes()||sucio-->0)sigue=true;if(sucio<0)sucio=0
  if(sigue&&!document.hidden)pedir()
}
// Con la batalla parada, el humo y las banderas siguen vivos; de noche o sin fuego se deja descansar al equipo.
const combate=()=>S.hora>7.8&&S.hora<20.6
// Una ilustración fija abre cada capítulo. El resto del plano sale del motor.
const ilustracion=$('#ilustracion'),foto=$('#fotograma')
const ruta=(grupo,id)=>base+'datos/'+grupo+'/'+id+'.webp'
const anticipar=url=>{const img=new Image();img.decoding='async';img.src=url}
function prepararPlano(p,i){
  const c=peli.capitulos[p.cap]
  if(p.primero||p.inserto)ilustracion.src=ruta('actos',p.inserto||c.id)
  if(ilustrado){
    foto.src=ruta('planos',p.fondo||p.id)
    foto.alt=c.nombre
  }
  const sig=peli.planos[i+1]
  if(sig){
    if(ilustrado)anticipar(ruta('planos',sig.fondo||sig.id))
    if(sig.primero||sig.inserto)anticipar(ruta('actos',sig.inserto||peli.capitulos[sig.cap].id))
  }
}
function ilustrar(p,s){
  const a=p.primero?s<3.65:p.inserto&&s>p.dur*.52
  const ver=!!a&&ilustracion.complete&&ilustracion.naturalWidth>0
  cuerpo.classList.toggle('apertura',ver)
  $('#credito').hidden=!ver
  $('#rotulo-capitulo').classList.toggle('ver',p.primero&&s<3.23)
}
ilustracion.onload=()=>{if(S.modo==='documental')pedir()}
foto.onerror=()=>{foto.alt=t('Fotograma no disponible','Fotograma ez dago eskuragarri')}
function quitarLamina(){
  cuerpo.classList.remove('apertura')
  $('#credito').hidden=true
  $('#rotulo-capitulo').classList.remove('ver');firmar('')
}
// Los personajes de este plano y de los dos siguientes, para que lleguen a tiempo.
const gentio=i=>[...new Set(peli.planos.slice(i,i+(world.ligero?2:3)).reverse().flatMap(p=>p.tomas.flatMap(t=>Object.keys(t.gente??{}))))]
function poner(){
  const i=peli.en(S.s),p=peli.planos[i],s=S.s-p.ini
  if(i!==S.plano){
    fundir(S.plano>=0&&!p.carta&&!peli.planos[S.plano].carta&&!quieta&&!p.primero&&!ilustrado?520:0)
    S.plano=i;S.toma=null
    prepararPlano(p,i)
    if(p.primero){const c=peli.capitulos[p.cap];$('#rotulo-capitulo').innerHTML='<small></small><strong></strong><p></p>';$('#rotulo-capitulo small').textContent=t('Capítulo ','')+(p.cap+1)+t('','. kapitulua');$('#rotulo-capitulo strong').textContent=c.nombre;const j=JUEGO[c.id][L];$('#rotulo-capitulo small').textContent+=' · '+j[0];$('#rotulo-capitulo p').textContent=j[1]}
    $('#capitulo').textContent=peli.capitulos[p.cap].nombre
    document.querySelectorAll('#lista-capitulos button').forEach((b,k)=>k===p.cap?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
    if(location.hash!=='#'+p.id)history.replaceState(null,'','#'+p.id)
  }
  ilustrar(p,s)
  world.segundo=s
  const q=peli.toma(p,s)
  if(q!==S.toma){
    S.toma=q;world.corte=true;world.cerca=!!q.sigue||!!q.filas||!!q.gente;world.reparto=q.gente??{};world.primerPlano=q.primer?q.foco[1]:0
    if(!ilustrado){
      const f=peli.fijas(q)[0]
      mapa.poner(q.flechas,Math.min(170,Math.max(45,Math.hypot(f[0]-f[3],f[1]-f[4])*.02)))
      world.personajes.preparar(gentio(i))
      // Alrededor del sujeto no estorban los árboles ni el humo.
      const c=q.camara[0].p&&world.personajes.donde(q.camara[0].p,peli.hora(p,s)),v=q.claro??(q.primer?[34,0]:[0,0])
      uniforms.uClaro.value.set(c?c.x:f[3],c?c.z:f[4],...v);uniforms.uDiafano.value=q.primer?q.foco[1]:0;world.personajes.relleno.value=q.primer?.24:.12
    }
  }
  world.enToma=s-q.a
  firmar(q.firma&&s>=q.firma[0]&&s<q.firma[1]?q.ficha:'')
  S.hora=peli.hora(p,s)
  if(!ilustrado){
    peli.camara(p,s,world.camera,quieta)
    mapa.avanzar(Math.max(0,Math.min(1,(s-p.intro)/((p.dur-p.intro)*.75))),S.rot?Math.min(1,s*1.4,(p.dur-s)*1.6):0)
  }
  const f=S.sub||voz?.error?p.textos.find(x=>s>=x.a&&s<x.b):null,sub=$('#subtitulo'),x=f?.x??''
  if(sub.dataset.x!==x){sub.dataset.x=x;sub.classList.toggle('ver',!!x);if(x)sub.firstChild.textContent=x}
  const b=$('#linea');if(!b.matches(':active'))b.value=S.s;b.style.setProperty('--q',(S.s/peli.total*100).toFixed(2)+'%')
  b.setAttribute('aria-valuetext',`${minutos(S.s)}, ${peli.capitulos[p.cap].nombre}`);$('#tiempo').textContent=`${minutos(S.s)} / ${minutos(peli.total)}`
}
// El nombre de quien aparece, como en un documental: quién es y qué pinta aquí.
function firmar(id){
  const f=$('#firma');if(f.dataset.id===id)return
  f.dataset.id=id;f.classList.toggle('ver',!!id);if(!id)return
  const g=GENTE[id];f.className='ver '+g.lado;f.children[0].textContent=g.corto[eu?1:0];f.children[1].textContent=g[L][1]
}
// Encadenado: la última imagen se queda encima y se desvanece.
function fundir(ms){
  velo.getAnimations?.().forEach(a=>a.cancel())
  if(!ms||!world.w||!velo.animate)return
  const k=Math.min(1,1600/world.w);velo.width=Math.round(world.w*k);velo.height=Math.round(world.h*k)
  try{world.fotograma();velo.getContext('2d').drawImage(lienzo,0,0,velo.width,velo.height)}catch{return}
  velo.animate([{opacity:1},{opacity:0}],{duration:ms/S.vel,easing:'ease-in-out',fill:'none'})
}
function arrancarAudio(){
  if(S.modo!=='documental'||!S.anda)return
  previo=performance.now()
  if(!S.mudo)voz?.activar()
  if(!ilustrado)son?.encender()
}
function ir(s,anda=S.anda){voz?.soltar();S.s=Math.max(0,Math.min(peli.total-.01,s));S.plano=-1;S.toma=null;S.espera=anda&&!ilustrado&&world.personajes?performance.now()+3000:0;S.anda=anda;arrancarAudio();estado();pedir()}
function fin(){voz?.salir();estado();$('#final').hidden=false;$('#final [data-ver]').focus()}
function andar(v){
  S.anda=v;if(S.modo==='documental'&&v){$('#final').hidden=true;if(S.s>=peli.total-.1)ir(0,true)}
  if(v){if(S.modo==='documental')arrancarAudio();else son?.encender()}
  else{voz?.pausa();if(S.modo!=='libre')son?.callar(true)}
  estado();despertar();pedir()
}
function modo(m,desde){
  if(m==='libre'&&ilustrado)return
  quitarLamina()
  const antes=S.modo;S.modo=m;$('#final').hidden=true;if(antes==='dentro'&&m!=='dentro'){ojos.salir();$('#cartela').classList.remove('ver')}
  cerrarPaneles();$('#capa').setAttribute('aria-hidden',m!=='libre')
  if(m!=='documental'){voz?.salir();atlas.ocultar()}
  if(m==='dentro'){cerrarFicha();camaraLibre.salir();mapa.poner();$('#subtitulo').classList.remove('ver');delete $('#subtitulo').dataset.x}
  else if(m==='libre'){
    fundir(0);$('#subtitulo').classList.remove('ver');delete $('#subtitulo').dataset.x;$('#rotulo-capitulo').classList.remove('ver');mapa.poner()
    S.horaLibre=desde?.hora??(antes==='portada'?12.6:S.hora);S.anda=false;son?.encender()
    world.camera.userData.foco=0;camaraLibre.entrar()
    if(desde?.vista)camaraLibre.ir(desde.vista,true)
    else if(antes==='portada')camaraLibre.ir({x:-5200,z:700,d:9500,giro:-.12,alza:.52},true)
    $('#rango-hora').value=S.horaLibre
  }else{camaraLibre?.salir();cerrarFicha();S.plano=-1}
  if(m!=='documental'){world.cerca=false;uniforms.uClaro.value.set(0,0,0,0);uniforms.uDiafano.value=0;world.reparto=null;world.primerPlano=0}S.toma=null
  cuerpo.dataset.modo=m;estado();pedir()
}
// En primera persona: un puesto de la lista o la fila de la unidad elegida.
let retiro=0
function vivir(k,u){
  if(ilustrado)return
  son?.encender();fundir(S.modo==='portada'||quieta?0:900)
  const p=k>=0?PUESTOS[k]:null;puesto=k;const sitio=p??{b:0,ancho:.5,mira:[.3,0]},un=p?world.tropas.porId[p.u]:u,hora=p?p.hora:S.hora
  modo('dentro');S.horaLibre=S.hora=hora;S.anda=true;ojos.entrar(un,sitio,hora)
  const n=p?p[L]:[nombre(un,eu).n,nombre(un,eu).m],c=$('#cartela');c.children[0].textContent=n[0];c.children[1].textContent=`${reloj(hora)}. ${n[1]}`;c.classList.add('ver');clearTimeout(retiro);retiro=setTimeout(()=>c.classList.remove('ver'),9500)
  document.querySelectorAll('#lista-puestos button').forEach((b,i)=>i===k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
  history.replaceState(null,'',p?'#dentro/'+p.id:location.pathname+location.search);estado();despertar();pedir()
}
function barraLibre(){
  const r=$('#rango-hora');if(!r.matches(':active'))r.value=S.horaLibre;r.style.setProperty('--q',((S.horaLibre-4.5)/16.1*100).toFixed(2)+'%');r.setAttribute('aria-valuetext',reloj(S.horaLibre))
}
function estado(){
  for(const b of document.querySelectorAll('.andar')){b.classList.toggle('pausa',S.anda);b.setAttribute('aria-label',S.anda?t('Pausar','Gelditu'):t('Reproducir','Abiarazi'))}
  cuerpo.classList.toggle('anda',S.anda)
}
// Los mandos se retiran solos mientras corre el documental.
function despertar(){cuerpo.classList.add('despierto');ultimoGesto=performance.now()}
setInterval(()=>{
  const activo=document.activeElement?.closest?.('#mandos,#mandos-dentro,.panel')&&document.activeElement.matches(':focus-visible')
  if(performance.now()-ultimoGesto>3200&&(S.modo==='documental'||S.modo==='dentro')&&S.anda&&!activo&&!document.querySelector('.panel:not([hidden])'))cuerpo.classList.remove('despierto')
},400)
for(const e of ['pointermove','pointerdown','keydown','focusin'])addEventListener(e,despertar,{passive:true})

// ---------------------------------------------------------------- Paneles y ficha
let abre=null
function panel(id,boton){
  const p=$('#panel-'+id),abierto=!p.hidden;cerrarPaneles();if(abierto)return
  if(S.modo==='documental'&&S.anda)andar(false)
  p.hidden=false;abre=boton;boton?.setAttribute('aria-expanded','true');p.querySelector('.cerrar').focus({preventScroll:true})
}
function cerrarPaneles(){
  document.querySelectorAll('.panel').forEach(p=>p.hidden=true);document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-expanded','false'))
  if(abre){abre.focus({preventScroll:true});abre=null}
}
const miles=n=>n.toLocaleString(eu?'eu':'es')
const QUE=u=>u.personaje?t('Mando','Agintea'):/Fra$|cazador|dragon|husar/i.test(u.tipo)&&u.tipo!=='mayorFra'?t('Caballería','Zalditeria'):t('Infantería','Infanteria')
function ficha(u){
  const n=nombre(u,eu),f=$('#ficha');S.ficha=u;f.hidden=false;f.className=u.bando
  $('#ficha h2').textContent=n.n;$('#ficha .de').textContent=n.m
  const lucha=u.e?.fuego>.05,mueve=u.e?.mueve,huye=u.e?.modo===4
  $('#ficha .datos').textContent=u.personaje?QUE(u):`${QUE(u)} · ${miles(u.n)} ${t('hombres al empezar','gizon hasieran')}`
  $('#ficha .ahora').textContent=`${reloj(S.hora)}: `+(huye?t('en desbandada','ihesean'):lucha&&mueve?t('avanza combatiendo','borrokan aurrera'):lucha?t('en combate','borrokan'):mueve?t('en marcha','martxan'):t('en posición, a la espera','posizioan, zain'))
  pedir()
}
function cerrarFicha(){S.ficha=null;S.sigue=false;$('#ficha').hidden=true;$('#seguir').setAttribute('aria-pressed','false')}
function ejercitos(){
  const caja=$('#lista-ejercitos')
  for(const [b,titulo] of [['aliados',t('Aliados, Wellington','Aliatuak, Wellington')],['franceses',t('Ejército de José I','Jose I.aren armada')]]){
    const us=world.tropas.unidades.filter(u=>u.bando===b&&!u.pieza),d=document.createElement('section'),n=us.reduce((s,u)=>s+u.n,0),k=world.tropas.unidades.filter(u=>u.bando===b&&u.pieza).reduce((s,u)=>s+u.n,0)
    d.className=b;d.innerHTML='<h3></h3><p></p><ul></ul>';d.children[0].textContent=titulo;d.children[1].textContent=`${miles(n)} ${t('hombres y','gizon eta')} ${k} ${t('cañones en la escena','kanoi eszenan')}`
    for(const u of us)if(!u.oculto){
      const li=document.createElement('li'),e=document.createElement('button'),q=nombre(u,eu);e.type='button';e.innerHTML='<b></b><span></span><i></i>'
      e.children[0].textContent=q.n;e.children[1].textContent=q.m;e.children[2].textContent=u.personaje?'':miles(u.n)
      e.onclick=()=>{if(S.modo!=='libre')modo('libre');cerrarPaneles();visitar(u)};li.append(e);d.lastChild.append(li)
    }
    caja.append(d)
  }
}
function visitar(u){
  if(!u.e?.visible&&u.desde)S.horaLibre=u.desde+.4
  world.tropas.calcular(S.horaLibre);const d=u.d??[0,1]
  camaraLibre.ir({x:u.x,z:u.z,d:u.personaje?34:240,giro:Math.atan2(-d[0],-d[1])+2.5,alza:u.personaje?.14:.3});ficha(u)
}
// ---------------------------------------------------------------- Arranque
function construir(){
  const lista=$('#lista-capitulos'),marcas=$('#marcas')
  const verDesde=s=>{
    cerrarPaneles();$('#final').hidden=true
    if(S.modo!=='documental')modo('documental')
    ir(s,true)
    $('#mandos .andar').focus({preventScroll:true})
  }
  for(const p of peli.planos.filter(p=>p.carta)){
    const b=document.createElement('button'),tiempo=document.createElement('span')
    b.type='button';b.textContent=relato(situacion(p,0).fase,eu)[0]
    tiempo.textContent=minutos(p.ini);b.append(tiempo)
    b.onclick=()=>verDesde(p.ini)
    $('#lista-mapas').append(b)
  }
  peli.capitulos.forEach((c,i)=>{
    const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML='<i></i><b></b><span></span><small></small><img loading="lazy" alt="">';b.children[3].textContent=JUEGO[c.id][L][2]
    b.lastChild.src=ruta('actos',c.id)
    b.children[0].textContent=i+1;b.children[1].textContent=c.nombre;b.children[2].textContent=reloj(guion.capitulos[i].planos[0].hora[0])
    b.onclick=()=>verDesde(c.ini);li.append(b);lista.append(li)
    if(i){const m=document.createElement('i');m.style.left=c.ini/peli.total*100+'%';marcas.append(m)}
  })
  for(const [titulo,ids] of GRUPOS){
    const h=document.createElement('h3'),ul=document.createElement('ul');h.textContent=titulo[eu?1:0]
    for(const id of ids){
      const g=GENTE[id],[n,papel,hizo,luego]=g[L],li=document.createElement('li'),p=peli.planos.find(p=>p.id===g.plano),q=p.tomas.find(q=>q.ficha===id)??p.tomas[0]
      li.className=g.lado;li.innerHTML='<img loading="lazy" width="360" height="450"><div><h4></h4><p class="papel-de"></p><p></p><p class="luego"></p><button type="button"></button></div>'
      li.firstChild.src=ruta('retratos',id);li.firstChild.alt=t('Recreación de ','Birsorkuntza: ')+n
      const d=li.lastChild.children;d[0].textContent=n;if(g.anos){const a=document.createElement('small');a.textContent=g.anos;d[0].append(' ',a)}
      d[1].textContent=papel;d[2].textContent=hizo;d[3].textContent=luego;d[4].textContent=t('Ver su momento','Ikusi haren unea');d[4].onclick=()=>verDesde(p.ini+Math.max(q.a,p.intro)+.05);ul.append(li)
    }
    $('#lista-quien').append(h,ul)
  }
  PUESTOS.forEach((p,i)=>{
    const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML='<b></b><i></i><span></span>'
    b.children[0].textContent=p[L][0];b.children[1].textContent=reloj(p.hora);b.children[2].textContent=p[L][1];b.onclick=()=>{cerrarPaneles();vivir(i)};li.append(b);$('#lista-puestos').append(li)
  })
  $('#ayuda-dentro').textContent=t('Arrastra para mirar. Echa a andar con W A S D; Mayús para correr.','Arrastatu begiratzeko. Ibili W A S D teklekin; Maius korrika egiteko.')
  $('#linea').max=peli.total
  $('#duracion').textContent=minutos(peli.total)
  anticipar(ruta('actos',peli.capitulos[0].id))
  if(ilustrado)anticipar(ruta('planos',peli.planos[0].id))
}
const enlace=()=>{const h=location.hash.slice(1);if(h.startsWith('dentro/')){const k=PUESTOS.findIndex(p=>p.id===h.slice(7));return k<0?{}:{dentro:k}}if(h.startsWith('libre'))return{libre:h.split('/').slice(1).map(Number)};const p=peli.planos.find(p=>p.id===h);return p?{plano:p}:{}}
const guardarLibre=()=>{if(S.modo!=='libre')return;const o=camaraLibre.o;history.replaceState(null,'','#libre/'+[S.horaLibre.toFixed(2),Math.round(o.x),Math.round(o.z),Math.round(o.d),o.giro.toFixed(2),o.alza.toFixed(2)].join('/'))}
function completa(){const d=document;(d.fullscreenElement||d.webkitFullscreenElement)?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(raiz.requestFullscreen||raiz.webkitRequestFullscreen)?.call(raiz)?.catch?.(()=>{})}
function mandos(){
  const clic=(s,f)=>document.querySelectorAll(s).forEach(b=>b.addEventListener('click',()=>f(b)))
  clic('.andar',()=>andar(!S.anda))
  clic('[data-ver]',()=>{modo('documental');ir(0,true);$('#mandos .andar').focus({preventScroll:true})});clic('[data-libre]',()=>modo('libre'))
  clic('[data-volver]',()=>{modo('documental');ir(S.s,true)})
  clic('[data-panel]',b=>panel(b.dataset.panel,b));clic('.cerrar',b=>b.closest('#ficha')?cerrarFicha():cerrarPaneles())
  clic('#completa',completa)
  clic('[data-dentro]',b=>panel('puestos',b));clic('#siguiente-puesto',()=>vivir((puesto+1)%PUESTOS.length));clic('#a-la-fila',()=>{ojos.volver();pedir()});clic('#entrar-fila',()=>S.ficha&&vivir(-1,S.ficha))
  const marca=()=>document.querySelectorAll('.sonido').forEach(b=>b.setAttribute('aria-pressed',!!son?.activo));marca();clic('.sonido',()=>{son?.poner(!son.activo);marca();pedir()})
  const vo=$('#volumen');vo.value=son?.volumen??.8;vo.style.setProperty('--q',vo.value*100+'%');vo.addEventListener('input',()=>{son?.fuerza(+vo.value);vo.style.setProperty('--q',vo.value*100+'%')})
  // Palanca para andar con el dedo.
  const pa=$('#palanca'),mueve=e=>{const r=pa.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}pa.firstElementChild.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;ojos?.empujar(x,y)}
  pa.addEventListener('pointerdown',e=>{pa.setPointerCapture(e.pointerId);mueve(e)});pa.addEventListener('pointermove',e=>pa.hasPointerCapture(e.pointerId)&&mueve(e))
  for(const x of ['pointerup','pointercancel'])pa.addEventListener(x,()=>{pa.firstElementChild.style.transform='';ojos?.empujar(0,0)})
  clic('#velocidad',b=>{voz?.pausa();S.vel=S.vel===1?1.5:S.vel===1.5?2:1;b.textContent=S.vel.toLocaleString(eu?'eu':'es')+'×';pedir()})
  if(voz){
    $('#mudo').hidden=false
    clic('#mudo',b=>{
      S.mudo=!S.mudo;b.setAttribute('aria-pressed',!S.mudo)
      b.title=S.mudo?t('Activar la voz','Aktibatu ahotsa'):t('Silenciar la voz','Isildu ahotsa')
      if(S.mudo)voz.salir();else arrancarAudio()
      pedir()
    })
  }
  clic('#seguir',b=>{S.sigue=!S.sigue;b.setAttribute('aria-pressed',S.sigue);pedir()});clic('#ir-unidad',()=>S.ficha&&visitar(S.ficha))
  clic('[data-camara]',b=>{
    const o=camaraLibre.o,q=b.dataset.camara
    if(q==='mas')camaraLibre.acercar(.6);if(q==='menos')camaraLibre.acercar(1.66);if(q==='izq')camaraLibre.girar(.4,0);if(q==='der')camaraLibre.girar(-.4,0)
    if(q==='suelo')camaraLibre.ir({d:26,alza:.07});if(q==='aire')camaraLibre.ir({x:-5200,z:700,d:13500,giro:-.1,alza:.85});pedir()
  })
  const l=$('#linea');l.addEventListener('input',()=>{$('#final').hidden=true;voz?.pausa();previo=performance.now();S.s=+l.value;pedir()})
  $('#rango-hora').addEventListener('input',e=>{S.horaLibre=+e.target.value;quietaHasta=performance.now()+300;if(S.ficha)ficha(S.ficha);pedir()})
  $('#ritmo-hora').addEventListener('change',e=>{S.ritmoHora=+e.target.value;andar(true)})
  const casilla=(s,v,f)=>{const e=$(s);e.checked=v;e.addEventListener('change',()=>{f(e.checked);pedir()})}
  casilla('#ver-rotulos',S.rot,v=>S.rot=v);casilla('#ver-subtitulos',S.sub,v=>S.sub=v)
  casilla('#mas-realismo',world.realismo,v=>{calidad?.elegir(v);world.realismo=v;ritmo?.cero()})
  for(const fondo of [lienzo,foto])fondo.addEventListener('click',()=>{if(document.querySelector('.panel:not([hidden])'))cerrarPaneles();else if(S.modo==='documental'&&matchMedia('(pointer:fine)').matches)andar(!S.anda)})
  addEventListener('keydown',e=>{
    if($('#atlas').open)return
    if(e.key==='Escape'&&document.querySelector('.panel:not([hidden])')){cerrarPaneles();return}
    if(document.querySelector('.panel:not([hidden])'))return
    if(S.modo==='dentro'&&e.key==='Escape'){modo('libre');return}
    if(e.target.matches('select,textarea,input[type=checkbox]')||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Escape'){if(document.querySelector('.panel:not([hidden])'))cerrarPaneles();else if(S.ficha)cerrarFicha()}
    if(S.modo==='portada')return
    if((e.key===' '||e.key==='k')&&!e.target.matches('button,a')){e.preventDefault();andar(!S.anda)}
    if(e.key==='f')completa()
    if(e.key.toLowerCase()==='m'&&!e.repeat&&S.modo==='documental')atlas.ampliar()
    if(S.modo==='documental'&&!e.target.matches('input')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const i=peli.en(S.s);ir(e.key==='ArrowRight'?peli.planos[Math.min(i+1,peli.planos.length-1)].ini:peli.planos[S.s-peli.planos[i].ini>2?i:Math.max(0,i-1)].ini)
    }
  })
  addEventListener('resize',()=>{sucio=2;pedir()});document.addEventListener('visibilitychange',()=>{if(document.hidden){voz?.pausa();son?.callar(true)}else{previo=performance.now();pedir()}})
  addEventListener('pagehide',()=>{voz?.salir();son?.callar(true)})
  // Al cambiar de idioma se conserva el momento.
  addEventListener('click',e=>{const a=e.target.closest?.('.idioma');if(a){guardarLibre();a.hash=location.hash}},true)
  addEventListener('hashchange',()=>{const e=enlace();if(e.plano&&S.plano>=0&&e.plano.id!==peli.planos[S.plano]?.id){if(S.modo!=='documental')modo('documental');ir(e.plano.ini,S.anda)}})
}
// Si WebGL no está disponible o se pierde, se conserva la misma línea de tiempo.
let hechas=0
const barra=$('#carga progress')
function usarFotogramas(error){
  if(ilustrado)return
  if(error)console.warn('3D',error)
  ilustrado=true
  son?.callar(true)
  raiz.dataset.fotogramas=''
  $('#aviso').hidden=false
  $('#formato').textContent=t('Documental ilustrado','Dokumental ilustratua')
  $('#escena').hidden=true;foto.hidden=false
  cerrarFicha();cerrarPaneles();fundir(0)
  if(S.modo==='libre'||S.modo==='dentro')modo('documental')
  if(S.modo==='documental'){ir(S.s,S.anda);pedir()}
}
async function iniciar(){
  let gl
  try{gl=lienzo.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',stencil:false})}catch{}
  if(!gl){
    usarFotogramas()
  }else{
    try{
      escenario(lienzo,world)
      await mundo(world,base+'datos/',()=>{barra.value=Math.min(.94,++hechas/6)})
      world.medida()
      mapa=flechas(world);camaraLibre=libre(lienzo,world.camera,()=>{quietaHasta=performance.now()+200;pedir()})
      ojos=dentro(lienzo,world,()=>{quietaHasta=performance.now()+200;despertar();pedir()});son=sonido(world,base)
      world.tropas.calcular(12);guia=rotulos(world,$('#capa'),eu,ficha);ejercitos()
      lienzo.addEventListener('webglcontextlost',()=>usarFotogramas())
      if(gl.isContextLost?.())usarFotogramas()
    }catch(error){usarFotogramas(error)}
  }
  await atlas.preparar()
  construir();mandos()
  const e=enlace();raiz.dataset.listo='';barra.value=1;$('#carga').hidden=true
  document.querySelectorAll('#portada [disabled]').forEach(b=>b.disabled=false)
  if(e.dentro>=0&&!ilustrado)vivir(e.dentro)
  else if(e.libre&&!ilustrado){
    const [h,x,z,d,giro,alza]=e.libre
    modo('libre',e.libre.length===6&&e.libre.every(Number.isFinite)?{hora:h,vista:{x,z,d,giro,alza}}:undefined)
  }else if(e.plano){modo('documental');ir(e.plano.ini,false)}
  pide=false;pedir()
}
iniciar()
window.batalla={S,peli,world,vivir,get ojos(){return ojos},get son(){return son},vista(k,s=0,giro){if(k!==undefined)vivir(k);S.anda=false;S.reloj+=s;S.horaLibre+=s/3600;S.hora=S.horaLibre;if(giro)Object.assign(ojos.o,giro);ojos.paso(.016,S.hora,S.reloj,false);world.bloques=0;world.dibujar(S.hora,S.reloj)},ir,modo,andar,get camara(){return camaraLibre},cuadro(s){
  S.modo='documental';cuerpo.dataset.modo='documental';S.s=s;S.anda=false;poner()
  if(atlas.actualizar(peli.planos[S.plano],S.s-peli.planos[S.plano].ini,ilustrado)||ilustrado)return
  world.bloques=world.camera.position.y-altura(world.camera.position.x,world.camera.position.z)>105?1:0
  world.dibujar(S.hora,s);guia?.(!$('#trazos').hidden?'':S.toma?.etiquetas??'',atlas.proyectar());$('#hora').textContent=reloj(S.hora)
}}
