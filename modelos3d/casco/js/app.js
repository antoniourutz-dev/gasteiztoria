{
const $=id=>document.getElementById(id),raiz=document.documentElement,quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Historia: año, título, texto y vista ---------- */
const HITOS=[
 [780,'Una aldea en lo alto','Antes de Vitoria hubo una aldea. Las excavaciones de la catedral encontraron cabañas de suelo rehundido, de unos ocho metros por tres, y silos para guardar el grano. Las primeras son de finales del siglo VII o del VIII.','aldea'],
 [900,'La casa alargada','Hacia el siglo IX las cabañas dejan paso a grandes casas de madera. Una de ellas medía 18 metros por 8,5 y reunía bajo el mismo techo a personas, ganado y cosecha.','aldea'],
 [1000,'Una casa con patio','A finales del siglo X se levanta sobre zócalos de piedra una construcción de 30 metros por 7,8, con patio. Alguien en la aldea empieza a tener más que los demás.','aldea'],
 [1045,'Tres calles paralelas','En el siglo XI la aldea se ordena en tres calles que siguen la cima del cerro. En 1025 Gasteiz ya figura en los textos. Las tres calles siguen ahí: hoy son Santa María, Fray Zacarías Martínez y las Escuelas.','cima'],
 [1092,'Una muralla antes que la villa','Casi un siglo antes del fuero, la aldea ya está amurallada. El lienzo medía unos 900 metros, llegaba a superar los nueve de alto y tenía torres de unos quince.','muralla'],
 [1140,'La primera iglesia','Junto a la muralla se construye en el siglo XII una iglesia románica con dos ábsides. Sus cimientos aparecieron bajo el suelo de la catedral.','santa'],
 [1181,'Nueva Victoria','Sancho VI de Navarra concede en 1181 el fuero a la villa y le da un nombre nuevo. La iglesia se fortifica y un castillo vigila el extremo sur.','cima'],
 [1202.8,'El incendio','Tras el asedio castellano de 1199 y 1200, un incendio arrasa la villa en 1202. La reconstrucción cambiará todo: las calles, las casas y la iglesia.','cima'],
 [1224,'Una iglesia que defiende','La nueva Santa María empieza por la cabecera y el crucero, fuera de la muralla y con muros de hasta cuatro metros, rasgados por saeteras. Era iglesia y era fortaleza.','cabecera'],
 [1244,'La ladera oeste','Desde 1202 la villa baja hacia el oeste en tres calles: Correría, Zapatería y Herrería. La obra de Santa María, en cambio, se queda parada durante décadas.','casco'],
 [1288,'La ladera este','En 1256 Alfonso X impulsa el ensanche oriental, con Cuchillería, Pintorería y la Judería. Se completa la almendra. Santa María se retoma, ahora hacia el interior de la villa.','casco'],
 [1340,'Santa María gana altura','Sobre los muros bajos del siglo XIII crecen los arcos, el triforio y las ventanas altas. Aún no hay bóvedas en la nave mayor: la cubre una armadura de madera.','santa'],
 [1419,'El pórtico y Santiago','Al pie del templo se añade un pórtico de tres tramos ante las portadas esculpidas. Al sur se levanta la capilla de Santiago.','portico'],
 [1512,'Bóvedas de piedra','La iglesia es colegiata desde finales del siglo XV y sustituye la madera por bóvedas de piedra. Los muros no se pensaron para ese peso, y los pilares empiezan a ceder.','interior'],
 [1583,'La torre','Entre 1577 y 1583 se construye el cuerpo de la torre. Alrededor, los palacios renacentistas, como Montehermoso, ocupan el sitio de varias casas medievales.','torre'],
 [1655,'Los arcos del miedo','Para sujetar los pilares inclinados se construyen arcos de lado a lado de la nave mayor, y arbotantes por fuera. Los vitorianos los llamaron «los arcos del miedo».','interior'],
 [1802,'La ciudad salta la muralla','La Plaza Nueva, terminada en 1791, y los Arquillos salvan el desnivel entre la colina y el llano. Vitoria empieza a crecer hacia el sur.','sur'],
 [1861,'Catedral','El 20 de enero de 1856 un incendio destruye el chapitel de la torre. Martín Saracíbar lo rehace, y en 1861 la antigua colegiata se convierte en catedral de la nueva diócesis.','torre'],
 [1932,'Desde el aire','El primer vuelo fotográfico muestra la almendra rodeada por el Ensanche. Bajo el modelo se ve esa misma fotografía.','cielo'],
 [1965,'Fuera los arcos','La restauración de los años sesenta retira los arcos del miedo y abre ventanas para dar luz al templo. Sin ese apoyo, las grietas vuelven a crecer.','interior'],
 [2003,'Abierta por obras','Cerrada en 1994, la catedral se estudia piedra a piedra. Las excavaciones retiran el suelo de las naves y encuentran la aldea. El público entra con casco a ver la obra.','excavacion'],
 [2026,'El Casco Viejo, hoy','La almendra conserva las calles de los siglos XI al XIII y buena parte de sus parcelas. Cada edificio tiene la planta del catastro y, salvo unos pocos, la altura medida en 2017.','casco']
];
// La línea de tiempo amplía las etapas con más cambios.
const BP=[[740,0],[1020,.10],[1181,.24],[1300,.44],[1430,.55],[1600,.68],[1780,.75],[1900,.84],[1990,.92],[2026,1]];
const y2u=y=>{for(let i=1;i<BP.length;i++)if(y<=BP[i][0]){const a=BP[i-1],b=BP[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0])}return 1};
const u2y=u=>{for(let i=1;i<BP.length;i++)if(u<=BP[i][1]){const a=BP[i-1],b=BP[i];return a[0]+(b[0]-a[0])*(u-a[1])/(b[1]-a[1])}return 2026};
const SEG=[['#5c3869',740,1060,'La aldea'],['#8c1f29',1060,1202,'La villa amurallada'],['#cc451a',1202,1300,'Los ensanches'],['#d98a22',1300,1500,'La iglesia gótica'],['#cdb045',1500,1780,'Palacios y torre'],['#5f9250',1780,1930,'La ciudad moderna'],['#33579e',1930,2026,'Restaurar']];
const ancho=s=>(y2u(s[2])-y2u(s[1]))*100;
$('seg').innerHTML=SEG.map(s=>`<i style="width:${ancho(s)}%;background:${s[0]}"></i>`).join('');
$('lab').innerHTML=SEG.map(s=>`<span style="width:${ancho(s)}%"><b>${Math.round(s[1])}</b>${s[3]}</span>`).join('');
$('ys').innerHTML=[780,1181,1300,1500,1800,2026].map(y=>`<span ${y<2026?`style="left:${y2u(y)*100}%"`:''}>${y}</span>`).join('');
$('hitos').innerHTML=HITOS.map(h=>`<i style="left:${y2u(h[0])*100}%"></i>`).join('');

/* ---------- Vistas: destino y cámara. Las de la catedral, en sus propios ejes ---------- */
const S=(u,v,h)=>['s',u,v,h],VISTAS={
 casco:[[18,18,-318],[-330,330,150]],
 cima:[[20,24,-330],[-190,190,-40]],
 aldea:[S(-14,2,0),S(-62,58,52)],
 muralla:[[-66,20,-350],[-212,66,-262]],
 santa:[S(-12,2,14),S(-92,74,62)],
 cabecera:[S(4,-4,8),S(58,-66,34)],
 portico:[S(-38,2,8),S(-104,34,30)],
 torre:[S(-36,6,28),S(-120,62,46)],
 interior:[S(4,0,9.6),S(-29.8,-.7,2.2),1],
 excavacion:[S(-14,-1,0),S(-35,30,34),0,1],
 sur:[[10,16,-90],[-40,96,120]],
 cielo:[[18,18,-300],[10,960,-240]],
 calle:[[-2,23,-425],[-9,19.6,-396],1]
};
const BOTONES=[['casco','Casco Viejo'],['santa','Santa María'],['interior','Interior'],['muralla','Muralla'],['cielo','Desde arriba']];

/* ---------- Puntos de interés: título, texto, lugar, vista, primer y último año ---------- */
const POI=[
 ['Muros de fortaleza','El brazo norte y la cabecera se hicieron para resistir. El desnivel exterior supera los diez metros y las saeteras miran al camino.',S(0,-24,6),[S(0,-20,3),S(30,-66,16)],1232,2026],
 ['Arcos, triforio y luz','Tres pisos en la nave mayor: arcos apuntados, un pasillo estrecho dentro del muro y las ventanas altas. La clave central está a 23,50 metros.',S(-20,-4,15),[S(-8,-3,13),S(-32,3,3),1],1345,2026],
 ['Pórtico occidental','Tres tramos cubiertos protegen las portadas, labradas y policromadas. El modelo dibuja sus arcos, no cada escultura.',S(-46,-4,8),[S(-36,-4,5),S(-68,-10,5)],1430,2026],
 ['La torre','Mide 58,75 metros desde el pavimento del templo. El cuerpo bajo es del siglo XVI, el campanario del XVII y el chapitel de después del incendio de 1856.',S(-42,8,46),[S(-42,8,36),S(-92,44,44)],1860,2026],
 ['Capilla de Santiago','Una iglesia dentro de la iglesia, con su propio ábside. Hoy es la parroquia de Santa María.',S(2,33,18),[S(2,33,9),S(34,74,24)],1419,2026],
 ['Arcos del miedo','Unían los pilares para que no se vencieran hacia dentro. Se retiraron en los años sesenta.',S(-17,0,15),[S(-8,0,13),S(-32,1.5,4),1],1652,1961],
 ['La excavación','Bajo el pavimento aparecieron la iglesia románica, la muralla y las huellas de las casas de la aldea.',S(-18,0,0),[S(-14,.3,-2.6),S(-31.5,-.4,4.6),1],2000,2008],
 ['La muralla recuperada','El tramo del oeste, detrás de la Correría, se restauró a comienzos de este siglo y se puede recorrer con visita guiada.',[-67,28,-345],[[-66,20,-345],[-128,44,-300]],2007,2026],
 ['Palacio de Montehermoso','Se terminó en 1524 en lo más alto de la colina. Hoy es un centro cultural.',[-1,52,-254],[[-1,34,-254],[-60,66,-196]],1524,2026],
 ['Los Arquillos','Casas y soportales en terrazas que resuelven con elegancia un escalón de varios metros.',[35,36,-86],[[30,20,-84],[56,40,-24]],1802,2026]
];
const CLAVE_EDAD=[['#5c3869','Antes de 1100'],['#8c1f29','1100–1250'],['#cc451a','1250–1430'],['#e6851f','1430–1600'],['#e0bf47','1600–1780'],['#6b9e52','1780–1900'],['#1f8085','1900–1960'],['#33579e','Desde 1960']];
const CLAVE_EV=[['linear-gradient(90deg,#b4573a 50%,#e6d3ad 50%)','Medido o documentado'],['#b9b2a2','Interpretado'],['#8f98b5','Hipotético']];

(async()=>{
const base=document.body.dataset.ciudad,paseo=document.body.dataset.paseo;
const {casco,situar}=await import(base+'casco.js');
const lugar=p=>p[0]==='s'?situar(p[1],p[2],p[3]):p;
const ORTO={10:'1932',11:'1956-57',12:'1977-78',13:'1991',14:'2025'};
const fotos=n=>Promise.all(['','-1-1','-1-2','-1-3','-2-1','-2-2','-2-3','-3-1','-3-2','-3-3'].filter(k=>n===10||!/-(1-1|1-3|3-1|3-3)$/.test(k)).map(async k=>{
  const im=new Image();im.src='/3d-assets/photos/'+ORTO[n]+k+'.webp';
  try{await im.decode()}catch{return null}
  const [a,b]=k?k.slice(1).split('-').map(Number):[0,0];return [im,a/5,b/5,k?.2:1,k?.2:1]
})).then(l=>l.filter(Boolean));
const lineas=await (await fetch(base+'lineas.json')).json();
const pines=[];
const m=await casco($('gl'),{base,paseo,lineas,fotos,cambio:()=>colocar()});

new ResizeObserver(()=>{document.body.style.setProperty('--dock',$('dock').offsetHeight+'px');m.pintar()}).observe($('dock'));
let anio=2026,vista='casco',marcha=0,hito=-1,solo=false,punto=null,pct=50,comparando=false,seccion=false;
function ir(id,ms){vista=id;const [a,b,d,c]=VISTAS[id];m.volar(lugar(a),lugar(b),{ms,dentro:!!d});if(id==='excavacion'||seccion&&!c&&id!=='santa')cortar(!!c&&!quieto||id==='excavacion');[...$('vistas').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===id))}
function cortar(on){seccion=on;m.corte(on);$('bCorte').setAttribute('aria-pressed',on)}
function poner(y,{slider=true}={}){
  anio=Math.min(2026,Math.max(740,y));m.anio=anio;
  $('yr').textContent=Math.floor(anio);$('aqui').textContent=Math.floor(anio);
  if(slider)$('t').value=y2u(anio)*4000;$('t').setAttribute('aria-valuetext',Math.floor(anio));
  let k=0;HITOS.forEach((h,i)=>{if(h[0]<=anio+.3)k=i});
  if(k!==hito){
    hito=k;$('cap').querySelector('h2').textContent=HITOS[k][1];$('cap').querySelector('p').textContent=HITOS[k][2];
    [...$('hitos').children].forEach((x,i)=>x.className=i===k?'on':'')
  }
  if(!$('ficha').hidden&&!punto)$('ficha').hidden=true;
  if(punto&&(anio<punto[4]||anio>punto[5]+1))cerrar();
  $('prev').disabled=anio<=HITOS[0][0];$('next').disabled=anio>=2026;colocar()
}
let salto=0;
function saltar(k,ver=true){
  parar();const de=y2u(anio),a=y2u(HITOS[k][0]),t0=performance.now(),ms=quieto?1:Math.min(2600,700+Math.abs(a-de)*5200);
  cancelAnimationFrame(salto);
  const paso=t=>{const q=Math.min(1,(t-t0)/ms),e=q*q*(3-2*q);poner(q===1?HITOS[k][0]:u2y(de+(a-de)*e));if(q<1)salto=requestAnimationFrame(paso)};
  salto=requestAnimationFrame(paso);if(ver&&HITOS[k][3]!==vista)ir(HITOS[k][3],quieto?0:1600)
}
function parar(){cancelAnimationFrame(marcha);cancelAnimationFrame(salto);marcha=0;$('play').textContent='Recorrer'}
$('play').onclick=()=>{
  if(marcha)return parar();
  cancelAnimationFrame(salto);if(comparando)comparar(false);cerrar();
  let u=anio>=2025?y2u(HITOS[0][0]):y2u(anio),last=performance.now(),espera=1.5,visto=-1;$('play').textContent='Pausa';
  const paso=t=>{
    const dt=Math.min(.1,(t-last)/1000);last=t;
    if(espera>0)espera-=dt;else u+=dt/62;
    poner(u2y(Math.min(1,u)));
    if(hito!==visto){visto=hito;espera=3.6;if(HITOS[hito][3]!==vista)ir(HITOS[hito][3],quieto?0:2600)}
    if(u<1)marcha=requestAnimationFrame(paso);else parar()
  };marcha=requestAnimationFrame(paso)
};
$('t').oninput=()=>{parar();poner(u2y($('t').value/4000),{slider:false})};
$('prev').onclick=()=>{let k=HITOS.findLastIndex(h=>h[0]<anio-.4);saltar(Math.max(0,k))};
$('next').onclick=()=>{let k=HITOS.findIndex(h=>h[0]>anio+.4);if(k>=0)saltar(k)};
$('vistas').innerHTML=BOTONES.map(([v,t])=>`<button data-v="${v}" aria-pressed="${v==='casco'}">${t}</button>`).join('');
$('vistas').onclick=e=>{const v=e.target.dataset.v;if(v){cerrar();ir(v,quieto?0:1400)}};
$('gl').addEventListener('pointerdown',()=>{[...$('vistas').children].forEach(x=>x.setAttribute('aria-pressed',false))});

/* ---------- Capas ---------- */
const alternar=(id,fn)=>{const b=$(id);b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);fn(on)}};
alternar('bPoi',on=>{solo=on;if(!on)cerrar();if(on&&(vista==='casco'||vista==='cielo'))ir('santa',quieto?0:1400);colocar()});
$('bCorte').onclick=()=>{const on=!seccion;cortar(on);if(on)m.volar(situar(-8,-2,9),situar(-16,78,30),{ms:quieto?0:1400})};
alternar('bNoche',on=>{m.noche(on);document.body.classList.toggle('noche',on)});
function clave(rows){$('clave').hidden=!rows;if(rows)$('clave').innerHTML=rows.map(([c,t])=>`<li><i style="background:${c}"></i>${t}</li>`).join('')}
alternar('bEdad',on=>{m.edad(on);if(on){m.evidencia(false);$('bEv').setAttribute('aria-pressed',false)}clave(on&&CLAVE_EDAD)});
alternar('bEv',on=>{m.evidencia(on);if(on){m.edad(false);$('bEdad').setAttribute('aria-pressed',false)}clave(on&&CLAVE_EV)});
$('otro').innerHTML=HITOS.map((h,i)=>`<option value="${i}">${Math.floor(h[0])}</option>`).join('');
$('otro').value=HITOS.findIndex(h=>h[0]===1288);
function comparar(on){
  comparando=on;$('bComp').setAttribute('aria-pressed',on);$('corte').hidden=$('lados').hidden=!on;
  if(on&&Math.floor(HITOS[$('otro').value][0])===Math.floor(anio))$('otro').value=HITOS.length-1;
  if(on)partir(50);else m.comparar(null)
}
function partir(p){pct=Math.min(95,Math.max(5,p));$('corte').style.left=pct+'%';$('corte').setAttribute('aria-valuenow',Math.round(pct));m.comparar(HITOS[$('otro').value][0],pct)}
$('bComp').onclick=()=>{parar();comparar(!comparando)};
$('otro').onchange=()=>partir(pct);
$('corte').onpointerdown=e=>$('corte').setPointerCapture(e.pointerId);
$('corte').onpointermove=e=>{if($('corte').hasPointerCapture(e.pointerId))partir(e.clientX*100/innerWidth)};
$('corte').onkeydown=e=>{const d={ArrowLeft:-3,ArrowRight:3}[e.key];if(d){partir(pct+d);e.preventDefault();e.stopPropagation()}};

/* ---------- Puntos y fichas ---------- */
POI.forEach((p,i)=>{const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label',p[0]);b.title=p[0];b.hidden=true;b.onclick=()=>abrir(p);$('pins').append(b);pines.push(b)});
function colocar(){
  POI.forEach((p,i)=>{
    const q=solo&&!comparando&&anio>=p[4]-1&&anio<=p[5]+1&&m?.proyecta(lugar(p[2])),b=pines[i],W=innerWidth,H=$('gl').clientHeight;
    b.hidden=!q||q[0]<10||q[0]>W-10||q[1]<112||q[1]>H-14;if(b.hidden)return;
    b.style.transform=`translate(${q[0]-22}px,${q[1]-22}px)`;b.setAttribute('aria-pressed',punto===p)
  });
  if(m)$('norte').firstElementChild.style.transform='rotate('+m.rumbo()+'rad)'
}
function mostrar(t,p,s=''){const f=$('ficha');f.querySelector('h2').textContent=t;f.querySelector('p').textContent=p;f.querySelector('small').textContent=s;f.hidden=false}
function cerrar(){punto=null;$('ficha').hidden=true;colocar()}
function abrir(p){punto=p;const [a,b,d]=p[3];m.volar(lugar(a),lugar(b),{ms:quieto?0:1500,dentro:!!d});mostrar(p[0],p[1]);colocar()}
$('fX').onclick=cerrar;
const ESTILOS={
 cabana:['Cabaña','Construcción de madera y paja, como las de la aldea.'],
 adobe:['Casa de la primera villa','Una planta sobre la calle, con muros de tierra o piedra y tejado de paja o teja.'],
 gotica:['Casa medieval','Solar estrecho, dos alturas y entramado de madera. Es el tipo de casa que llenó los ensanches.'],
 moderna:['Casa de la Edad Moderna','Tres alturas sobre la misma parcela medieval, con entramado visto.'],
 ilustrada:['Casa del siglo XIX','La casa crece en altura y la fachada se cubre con revoco y ventanas alineadas.']};
const EXCAVADAS={
 fondo8:['Cabaña excavada','Fondo de cabaña de 8,1 metros por 3. La medida es real. El alzado y la posición exacta son una propuesta.'],
 fondo7:['Cabaña excavada','Fondo de cabaña de 7 metros por 3,5. La medida es real. El alzado y la posición exacta son una propuesta.'],
 a1:['Casa alargada','18 metros por 8,5, sostenida por postes. Se conocen sus huellas en el suelo. El alzado es una propuesta.'],
 a57:['Casa con patio','30 metros por 7,8, con zócalos de piedra. El alzado y la posición exacta son una propuesta.']};
const SINGULARES={pedro:'San Pedro',miguel:'San Miguel',vicente:'San Vicente',palacio:'Palacio de Montehermoso',arquillos:'Los Arquillos',plaza:'Plaza Nueva',blanca:'Monumento a la Batalla de Vitoria',estacion:'Estación del Norte'};
const GRADO=['Hipotético','Interpretado','Medido o documentado'];
const numero=v=>v.toFixed(1).replace('.',',');
function pulsar(x,y){
  const h=m.pick(x,y);if(!h)return cerrar();
  const f=h.ficha,entre=(h.desde===h.hecho?Math.round(h.desde):Math.round(h.desde)+'–'+Math.round(h.hecho))+(h.hasta<3000?' · '+'hasta'+' '+Math.round(h.hasta):'');
  punto=null;
  if(h.lote==='santa')mostrar('Santa María','Esta parte corresponde a la fase de obra que se indica. Activa «Color por siglos» para distinguirlas todas.',entre+' · '+GRADO[h.evidencia]);
  else if(h.lote==='defensa')mostrar('Murallas, conventos y castillo','Construcción desaparecida o transformada. Su volumen es una propuesta a partir de lo que se conoce.',entre+' · '+GRADO[h.evidencia]);
  else if(SINGULARES[h.lote])mostrar(SINGULARES[h.lote],'Planta medida sobre el edificio actual. El alzado está interpretado.',entre+' · '+GRADO[1]);
  else if(f?.tipo==='edificio')mostrar(f.anio?'Edificio de '+f.anio:'Edificio sin fecha','Planta y año del catastro. El dibujo de tejado y ventanas es orientativo.',numero(f.altura)+' m · '+GRADO[f.fuente==='lidar'?2:1]);
  else if(f?.tipo==='aldea'){const t=EXCAVADAS[f.excavada]||['Casa de la aldea','No se conoce esta casa concreta. Su forma sigue la de las que se han excavado.'];mostrar(t[0],t[1],entre+' · '+GRADO[h.evidencia])}
  else if(f)mostrar(...ESTILOS[f.estilo],entre+' · '+GRADO[0])
}
let abajo=null;
$('gl').addEventListener('pointerdown',e=>{abajo=e.isPrimary&&!e.button?[e.clientX,e.clientY]:null});
$('gl').addEventListener('pointerup',e=>{if(abajo&&Math.hypot(e.clientX-abajo[0],e.clientY-abajo[1])<5)pulsar(e.clientX,e.clientY);abajo=null});
$('bInfo').onclick=()=>$('info').showModal();$('bClose').onclick=()=>$('info').close();
$('info').onclick=e=>{if(e.target===$('info'))$('info').close()};
addEventListener('keydown',e=>{
  if($('info').open||/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.key==='ArrowRight')$('next').click();else if(e.key==='ArrowLeft')$('prev').click();
  else if(e.key==='+'||e.key==='=')m.alejar(.8);else if(e.key==='-')m.alejar(1.25);
  else if(e.key==='Escape'){if(comparando)comparar(false);cerrar()}
  else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
});
addEventListener('pagehide',parar);document.addEventListener('visibilitychange',()=>{if(document.hidden)parar()});

/* ---------- Dirección: #1288 o #1288/interior ---------- */
const guardar=()=>history.replaceState(null,'','#'+Math.floor(anio)+(vista==='casco'?'':'/'+vista));
for(const id of ['t','prev','next','vistas'])$(id).addEventListener(id==='t'?'change':'click',()=>setTimeout(guardar,2700));
const [y0,v0]=location.hash.slice(1).split('/');
poner(+y0>=740&&+y0<=2026?+y0+(+y0===2026?0:.8):2026);ir(VISTAS[v0]?v0:'casco',0);
$('load').hidden=true;raiz.dataset.listo='';window.CASCO=m;
})().catch(e=>{console.error(e);throw e});
}
