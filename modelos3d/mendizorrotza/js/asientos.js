/* Seat finder. Block numbers and their limits follow the 2026 stand plan.
   Rows count from the pitch within each tier. Odd and even numbers run from
   the middle of each block, as deduced from published examples
   (block 114, row 12, seats 26 and 24 side by side). */
let miAsiento=null,asientoActual=null,eligiendo=false,ruta='campo';
const GRADAS={1:'Tribuna Principal',2:'Fondo Cervantes',3:'Tribuna Preferente',4:'Fondo Polideportivo',5:'Fondo Cervantes'};
const GRADAS_BREVE={1:'Principal',2:'Cervantes',3:'Preferente',4:'Polideportivo',5:'Cervantes'};
const tuSitio=(year,zona,fila,n)=>texto(year===2026?'{zona} · Fila {fila} · Asiento {n}':'{zona} · Fila {fila} · Localidad {n}',{zona,fila,n});
const corte=(px,o,k,c)=>px.map(p=>(p-o)*k+c);
const L_ALTO=corte([286,358,445,551,646,742],197,112/636,-56),L_BAJO=corte([271,374,463,564,664,755],197,112/636,-56);
const F_ALTO=corte([205,320,400,470,556,624,706,768,821],197,112/636,-56),F_BAJO=corte([281,346,433,513,592,676,746],197,112/636,-56);
const E_ALTO=[-22.5,-7.5,7.4,22.1],E_OESTE_B=corte([326,393,469,544,620],469,74/378,0),E_ESTE_B=corte([323,396,469,542,615],469,74/378,0);
const tramo=(v,l)=>{let i=0;while(i<l.length&&v>l[i])i++;return i};
function sectorDe(x,z,bajo){
  const ax=Math.abs(x),az=Math.abs(z);
  if(ax<=56&&az>38){
    if(z<0)return bajo?101+tramo(x,L_BAJO):111+tramo(x,L_ALTO);
    if(bajo)return 308-tramo(x,F_BAJO);
    const i=tramo(x,F_ALTO);return i===0?319:i>=9?'311B':319-i
  }
  if(az<=37&&ax>57){
    if(x>0)return bajo?201+tramo(z,E_OESTE_B):212+tramo(z,E_ALTO);
    return bajo?406-tramo(z,E_ESTE_B):416-tramo(z,E_ALTO)
  }
  const t=Math.atan2(ax-56,Math.max(.01,az-37))/(PI/2);
  if(z<0&&x<0)return t<.5?(bajo?100:110):(bajo?407:417);
  if(z<0)return t<.5?(bajo?108:118):bajo?200:t<.72?210:211;
  if(x>0)return t<.5?(bajo?300:310):(bajo?500:510);
  return t<.5?(bajo?309:319):bajo?400:t<.72?410:411
}
const directorios={};
function numerar(filas,sesgo){
  // Sort along the row, seen while facing the pitch, then number outwards.
  for(const l of filas.values()){
    l.sort((a,b)=>a.u-b.u);const m=sesgo?0:Math.floor(l.length/2);
    l.forEach((s,i)=>s.n=sesgo?i+1:i<m?2*(m-i)-1:2*(i-m)+2)
  }
}
function directorio(year){
  if(directorios[year])return directorios[year];
  const Z=new Map(),zona=(id,nombre,tribuna,extra={})=>{if(!Z.has(id))Z.set(id,{id,nombre,tribuna,filas:new Map(),c:[0,0],...extra});return Z.get(id)};
  const meter=(z,f,x,y,w,pie)=>{if(!z.filas.has(f))z.filas.set(f,[]);z.filas.get(f).push({x,y,z:w,pie})};
  if(year===2026){
    const S=getModel(stages.length-1).seats;
    for(let i=0;i<S.length;i+=5){
      const x=S[i],y=S[i+1],z=S[i+2],j=Math.round((y-.79)/.442),bajo=j<8,id=String(sectorDe(x,z,bajo));
      meter(zona(id,texto('Sector {id}',{id}),GRADAS[id[0]],{bajo}),bajo?j+1:j-8,x,y,z,false)
    }
  }else if(year>1922){
    const nombres=year<=1930?['Tribuna','Fondo de Cervantes','General','Fondo este']:year<1998?['Preferente','Fondo de Cervantes','General','Fondo de Polideportivo']:['Preferente','Fondo de Cervantes','Principal','Fondo de Polideportivo'];
    for(let i=0;i<4;i++){
      const a=i*PI/2,end=i%2,W=(x,z)=>[x*cos(a)+z*sin(a),z*cos(a)-x*sin(a)];
      const filas=(id,nom,N,F,R,H,y0,w,paso,pie,salto=()=>false)=>{for(let j=0;j<N;j++){const n=Math.floor(w/paso);for(let k=0;k<n;k++){const x=(k+.5)*w/n-w/2;if(salto(j,x))continue;const p=W(x,F+j*R);meter(zona(id,nom,nombres[i]),j+1,p[0],y0+j*H,p[1],pie)}}};
      if(year<=1930){
        if(i===0)filas('T','Tribuna cubierta',8,40.64,.86,.39,1.02,37,.55,false,j=>j===4);
        else if(i===2)filas('G','General de pie',6,40,.78,.38,.44,98,.55,true);else filas(i===1?'C':'E',nombres[i],4,59.7,1.12,.37,.33,68,.55,true);
        continue
      }
      const nueva=year>=1998||i===0&&year>=1974||end&&year>=1984;
      if(nueva){const w=end?74:112,st=w/(end?6:8);
        for(const bajo of [true,false])filas(i+(bajo?'B':'A'),texto(bajo?'{grada} · grada baja':'{grada} · grada alta',{grada:nombres[i]}),0,0,0,0,0,1,1);
        for(let j=0;j<29;j++){if(j===8||year===1998&&i===2&&j>=20)continue;const n=Math.floor(w/.535),bajo=j<8;for(let k=0;k<n;k++){const x=(k+.5)*w/n-w/2,d=Math.abs(((x+w/2)%st)-st/2);if(d<.81||d<1.62&&j>=9&&j<15)continue;const p=W(x,(end?58:39)+(j+.5)*.817);
          meter(zona(i+(bajo?'B':'A'),texto(bajo?'{grada} · grada baja':'{grada} · grada alta',{grada:nombres[i]}),nombres[i]),bajo?j+1:j-8,p[0],.79+j*.442,p[1],false)}}
      }else filas(String(i),i===0&&year===1955?nombres[i]:texto('{grada} · de pie',{grada:nombres[i]}),i===2?18:14,end?58:39,.72,.31,.48,end?72:111,.5,true)
    }
  }
  for(const z of Z.values()){
    let n=0,sx=0,sz=0,sy=0;for(const l of z.filas.values())for(const s of l){n++;sx+=s.x;sz+=s.z;sy+=s.y}
    z.total=n;z.c=[sx/n,sz/n];const base=Math.atan2(z.c[1],z.c[0]);
    for(const l of z.filas.values())for(const s of l){let u=base-Math.atan2(s.z,s.x);if(u>PI)u-=2*PI;if(u<-PI)u+=2*PI;s.u=u*100}
    numerar(z.filas,year!==2026)
  }
  return directorios[year]=Z
}
function buscarAsiento(year,id,fila,n){const z=directorio(year).get(String(id)),l=z?.filas.get(+fila);return l?.find(s=>s.n===+n)}
function verAsiento(year,id,fila,n){
  const s=buscarAsiento(year,id,fila,n);if(!s)return false;
  const z=directorio(year).get(String(id));
  const j=stages.findIndex(q=>q.year===year);if(j!==ix){ix=j;crowd=year!==2026&&crowd}
  roof=true;eligiendo=false;viewer.classList.remove('picking');
  if(!immersed){startVisit()}
  asientoActual={year,id:String(id),fila:+fila,n:+n,s,z};
  const h=s.pie?1.62:1.27;
  goToStop({id:'asiento',short:'',name:tuSitio(year,z.nombre,fila,n),
    detail:texto(year!==2026?'{grada}. A {lejos} m del centro del campo y a {alto} m de altura. Numeración orientativa.':z.bajo?'{grada}, grada baja. A {lejos} m del centro del campo y a {alto} m de altura.':'{grada}, grada alta. A {lejos} m del centro del campo y a {alto} m de altura.',{grada:z.tribuna,lejos:Math.round(Math.hypot(s.x,s.z)),alto:decimal(s.y+h)}),
    eye:[s.x*.998,s.y+h,s.z*.998,Math.atan2(s.x,s.z),Math.atan2(s.y+h-.1,Math.hypot(s.x,s.z)*.62)],photo:0});
  miAsiento=[s.x,s.y,s.z];
  guardarVista(null,'','#'+year+'/asiento/'+id+'/'+fila+'/'+n);requestDraw();return true
}
function moverAsiento(df,dn){
  if(!asientoActual)return;const {year,id,fila,z,s}=asientoActual;
  if(dn){const l=z.filas.get(fila),i=l.indexOf(s)+dn;if(l[i])verAsiento(year,id,fila,l[i].n);else guide('Final de la fila en este sector',1300)}
  else{const F=[...z.filas.keys()].sort((a,b)=>a-b),f=F[F.indexOf(fila)+df];if(f==null){guide(df<0?'Es la primera fila':'Es la última fila',1300);return}
    const c=z.filas.get(f).reduce((a,b)=>Math.abs(b.u-s.u)<Math.abs(a.u-s.u)?b:a);verAsiento(year,id,f,c.n)}
}
// ---- dialogue ---------------------------------------------------------------
const panelAsiento=$('#seatDialog');let elegido={id:null,fila:null,n:null};
const NS='http://www.w3.org/2000/svg',svgEl=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p?.append(e);return e};
function contorno(z){
  // Outline of a block from the extremes of each of its rows.
  const F=[...z.filas.keys()].sort((a,b)=>a-b),A=[],B=[];
  for(const f of F){const l=z.filas.get(f);A.push(l[0]);B.push(l.at(-1))}
  const first=z.filas.get(F[0]),last=z.filas.get(F.at(-1)),pick=l=>l.filter((_,i)=>i%Math.max(1,Math.floor(l.length/7))===0);
  return [...pick(first),B[0],...B,...pick(last).reverse(),A.at(-1),...A.reverse()].map(s=>[s.x.toFixed(1),s.z.toFixed(1)].join()).join(' ')
}
function pintarPlano(){
  const year=live().year,Z=directorio(year),svg=$('#seatMap');svg.replaceChildren();svg.setAttribute('viewBox','-90 -70 180 140');
  svgEl('rect',{x:-52.5,y:-34,width:105,height:68,class:'campo'},svg);svgEl('path',{d:'M0-34V34M-52.5-20.2h16.5v40.4h-16.5M52.5-20.2h-16.5v40.4h16.5',class:'cal'},svg);svgEl('circle',{r:9.15,class:'cal'},svg);
  for(const z of Z.values()){
    const g=svgEl('g',{class:'zona'+(z.id===elegido.id?' on':''),tabindex:0,role:'button','aria-label':z.nombre+', '+z.tribuna},svg);
    svgEl('polygon',{points:contorno(z)},g);const t=svgEl('text',{x:z.c[0],y:z.c[1]},g);t.textContent=year===2026?z.id:'';const chico=z.total<60?2.1:z.id==='311B'?2.5:z.bajo&&/^[24]/.test(z.id)?3.05:0;if(chico)t.style.fontSize=chico+'px';if(z.id==='311B')t.setAttribute('transform','rotate(-90 '+z.c.join(' ')+')');
    g.onclick=()=>elegirZona(z.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();elegirZona(z.id)}}
  }
  for(const [t,x,y,r] of year===2026?[['PRINCIPAL',0,-28,0],['PREFERENTE',0,30,0],['POLIDEPORTIVO',-47,0,-90],['CERVANTES',47,0,90]]:[])svgEl('text',{x,y,class:'lado',transform:'rotate('+r+' '+x+' '+y+')'},svg).textContent=t;
}
function opciones(sel,l,v){sel.replaceChildren(...l.map(([a,b])=>new Option(b,a)));sel.value=v}
function elegirZona(id,fila,n){
  const year=live().year,Z=directorio(year),z=Z.get(String(id))||Z.values().next().value;if(!z)return;
  const F=[...z.filas.keys()].sort((a,b)=>a-b);fila=F.includes(+fila)?+fila:F[Math.floor(F.length/2)];
  const l=z.filas.get(fila),s=l.find(q=>q.n===+n)||l[Math.floor(l.length/2)];elegido={id:z.id,fila,n:s.n};
  const orden=[...Z.values()].sort((a,b)=>parseInt(a.id)-parseInt(b.id)||(a.id>b.id?1:-1));
  opciones($('#pickSector'),orden.map(q=>[q.id,q.nombre+(year===2026?' · '+GRADAS_BREVE[q.id[0]]:'')]),z.id);
  opciones($('#pickRow'),F.map(f=>[f,f]),fila);opciones($('#pickSeat'),[...l].sort((a,b)=>a.n-b.n).map(q=>[q.n,q.n]),s.n);
  $$('#seatMap .zona').forEach((g,i)=>g.classList.toggle('on',[...Z.keys()][i]===z.id));
  // Seats of the block, front row nearest to the pitch at the bottom.
  const svg=$('#seatGrid');svg.replaceChildren();let a=1e9,b=-1e9;for(const q of z.filas.values()){a=Math.min(a,q[0].u);b=Math.max(b,q.at(-1).u)}
  const R=F.length,W=100,k=W/Math.max(b-a,.01),r=Math.min(1.5,42*W/k/900+.62);svg.setAttribute('viewBox','-7 -3 114 '+(R*3.3+8));
  F.forEach((f,i)=>{const y=(R-1-i)*3.3;svgEl('text',{x:-3.6,y:y+.9,class:'num'},svg).textContent=f;
    for(const q of z.filas.get(f)){const c=svgEl('circle',{cx:(q.u-a)*k,cy:y,r,class:q===s?'on':''},svg);c.dataset.f=f;c.dataset.n=q.n;svgEl('title',{},c).textContent=texto(year===2026?'Fila {fila}, asiento {n}':'Fila {fila}, localidad {n}',{fila:f,n:q.n})}});
  svgEl('text',{x:50,y:R*3.3+3,class:'pie'},svg).textContent='CÉSPED';
  $('#seatFacts').innerHTML='<b>'+tuSitio(year,z.nombre,fila,s.n)+'</b><span>'+texto(s.pie?'{grada}. {lejos} m al centro del campo, {alto} m de altura, de pie.':'{grada}. {lejos} m al centro del campo, {alto} m de altura.',{grada:z.tribuna,lejos:Math.round(Math.hypot(s.x,s.z)),alto:decimal(s.y+(s.pie?1.62:1.19))})+(['310','510'].includes(z.id)&&year===2026?' En esta curva se ubica la afición visitante.':'')+'</span>'
}
function abrirAsientos(){
  if(live().year===1922){guide('En 1922 todavía no había gradas',2200);return}
  finishPath();pauseShow();const y=live().year;
  $('#seatYear').textContent=y;$('#seatNote').textContent=y===2026?'Los números de sector son los que usa el estadio en 2026. Las filas se cuentan desde el césped en cada grada. La numeración de las butacas, impares a un lado y pares al otro, se ha deducido de ejemplos publicados. Tu entrada puede variar en algún número.':'No se conserva un plano numerado de este año. Las filas y localidades se han numerado a partir de la grada reconstruida.';
  const p=asientoActual?.year===y?asientoActual:{id:y===2026?'114':null,fila:y===2026?12:null,n:y===2026?26:null};
  elegido.id=p.id;pintarPlano();elegirZona(p.id,p.fila,p.n);if(!panelAsiento.open)panelAsiento.showModal()
}
$('#seatGrid').onclick=e=>{const c=e.target.closest('circle');if(c)elegirZona(elegido.id,c.dataset.f,c.dataset.n)};
$('#seatGrid').ondblclick=e=>{if(e.target.closest('circle'))$('#seatGo').click()};
$('#pickSector').onchange=e=>elegirZona(e.target.value);$('#pickRow').onchange=e=>elegirZona(elegido.id,e.target.value,elegido.n);$('#pickSeat').onchange=e=>elegirZona(elegido.id,elegido.fila,e.target.value);
$('#seatGo').onclick=()=>{panelAsiento.close();verAsiento(live().year,elegido.id,elegido.fila,elegido.n)};
$('#seatClose').onclick=()=>panelAsiento.close();
$('#seatPick').onclick=()=>{
  panelAsiento.close();if(immersed)leaveTour();comparison=false;district=false;stopId='';reset(0);roof=false;eligiendo=true;viewer.classList.add('picking');showPhotos=false;yaw=.0;pitch=1.12;zoom=1.25;
  updateLabels();guide('Acércate y pulsa la localidad que quieras. Las cubiertas están ocultas.',5200);requestDraw()
};
for(const id of ['#findSeat','#findSeat2','#changeSeat'])$(id).onclick=abrirAsientos;
$('#seatLeft').onclick=()=>moverAsiento(0,-1);$('#seatRight').onclick=()=>moverAsiento(0,1);$('#seatUp').onclick=()=>moverAsiento(1,0);$('#seatDown').onclick=()=>moverAsiento(-1,0);
let toque=null;
canvas.addEventListener('pointerdown',e=>{toque=[e.clientX,e.clientY]});
canvas.addEventListener('pointerup',e=>{
  if(!eligiendo||!toque||Math.hypot(e.clientX-toque[0],e.clientY-toque[1])>6)return;
  const b=canvas.getBoundingClientRect(),W=b.width,H=b.height,cam=buildCamera(ix,W,H,1),X=e.clientX-b.left,Y=e.clientY-b.top;let best=null,m=22;
  for(const z of directorio(live().year).values())for(const [f,l] of z.filas)for(const s of l){const [u,v,d]=cam.project([s.x,s.y+.45,s.z]);if(d<0)continue;const q=Math.hypot(u-X,v-Y)+d*.012-4;if(q<m){m=q;best=[z.id,f,s.n]}}
  if(best)verAsiento(live().year,...best);else guide('Pulsa sobre una grada',1500)
});
// ---- pan, zoom and image quality ------------------------------------------------
let encuadre=[0,0],mano=false;
function suelo(cx,cy){
  // Ground point beneath a screen position in the model view.
  const b=canvas.getBoundingClientRect(),W=b.width,H=b.height,f=canvas.width/W,cam=buildCamera(ix,canvas.width,canvas.height,f),x=((cx-b.left)*f-cam.w*.5)/cam.scale,y=(cam.cy-(cy-b.top)*f)/cam.scale;
  const d=[0,1,2].map(i=>cam.F[i]+x*cam.R[i]+y*cam.U[i]);if(d[1]>-.03)return null;const t=-(cam.y-4)/d[1];return [cam.x+d[0]*t,cam.z+d[2]*t]
}
function desplazar(dx1,dy1){
  // Drag the picture: the point under the finger stays under it.
  const b=canvas.getBoundingClientRect(),X=b.left+b.width/2,Y=b.top+b.height*.55,p=suelo(X,Y),q=suelo(X+dx1,Y+dy1);
  if(!p||!q)return;const L=district?330:150;encuadre[0]=clamp(encuadre[0]+p[0]-q[0],-L,L);encuadre[1]=clamp(encuadre[1]+p[1]-q[1],-L,L);requestDraw(true)
}
function acercarEn(k,cx,cy){
  const p=mode===0&&cx!=null?suelo(cx,cy):null;magnify(k);if(!p)return;const q=suelo(cx,cy);if(!q)return;
  const L=district?330:150;encuadre[0]=clamp(encuadre[0]+p[0]-q[0],-L,L);encuadre[1]=clamp(encuadre[1]+p[1]-q[1],-L,L)
}
new MutationObserver(()=>{if(eligiendo&&(mode||district||comparison)){eligiendo=false;viewer.classList.remove('picking')}}).observe(viewer,{attributes:true,attributeFilter:['class']});
function modoMano(on){mano=on;pressed($('#pan'),on);canvas.style.cursor=on?'move':'';title('#pan',on?'Volver a girar la maqueta':'Desplazar la imagen');if(on)guide('Arrastra para desplazar la imagen',1800)}
$('#pan').onclick=()=>modoMano(!mano);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function mejorar(on,aviso=true){
  calidad3d.elegir(on);ritmo.cero();for(const id of ['#enhance','#enhance2'])pressed($(id),on);viewer.classList.toggle('rapido',!on);
  if(aviso)guide(on?'Más realismo: la imagen se afina al parar':'Modo rápido: movimiento fluido',2200);requestDraw()
}
for(const id of ['#enhance','#enhance2']){pressed($(id),calidad3d.realismo);$(id).onclick=()=>mejorar(!calidad3d.realismo)}
viewer.classList.toggle('rapido',!calidad3d.realismo);
// ---- interior route ------------------------------------------------------------
const INTERIORES=[
  ['tunelvest','Vestuarios','El pasillo de vestuarios','Azul de lado a lado. A la izquierda, el vestuario local. Al fondo, las puertas que llevan al césped. El trazado del pasillo es una suposición.',[-3,1.66,0,1.571,-.02]],
  ['vestuario','Local','El vestuario del Alavés','Taquillas numeradas, bancos corridos, techo de lamas luminosas y la pizarra sobre la pared azul. Sigue la propuesta que el club presentó en 2016.',[-21.6,1.66,4.3,-1.94,-.02]],
  ['duchas','Duchas','Duchas y recuperación','Mosaico azul, piscinas de frío y bicicletas para soltar las piernas. Esta sala es una recreación: no hay imágenes publicadas.',[-1.7,1.66,8.7,.95,-.13]],
  ['visitante','Visitante','El vestuario visitante','Más sobrio, con las mismas taquillas. Su tamaño y mobiliario se han supuesto a partir del local.',[14.2,1.66,2.6,2.2,-.04]],
  ['mixta','Zona mixta','La zona mixta','La barandilla de acero separa a jugadores y periodistas delante del panel. Unos 50 m², según la ficha del estadio.',[-2.2,1.66,-2.2,.52,-.03]],
  ['prensa','Prensa','La sala de prensa','68 puestos con micrófono, moqueta azul y techo negro con lámparas ovaladas. 130 m² en la realidad.',[-10.2,1.66,-5.1,1.571,-.07]],
  ['vip','Sala VIP','La Sala VIP','400 m² con suelo de madera, barra de mosaico azul y 189 sillas en formato teatro, dibujada sobre el plano del club.',[66.6,1.66,.7,1.42,-.06]],
  ['palco','Palco','Un palco privado','Taburetes ante el césped, aparador blanco y mamparas al ácido. Se crearon en lo alto de la Principal en 2016. El número y el reparto son supuestos.',[5.9,15.38,-60.9,3.0,-.1]],
  ['honor','Directiva','El palco de la directiva','Butacas tapizadas, paredes de madera y la mejor vista del centro del campo. Interpreta la propuesta de 2016.',[9.8,12.26,-60.5,2.62,-.08]],
  ['lobby','Lobby','El lobby de Presidencia','Barra de aluminio acanalado, letras de acero sobre madera y columnas metálicas en la segunda planta. 130 m².',[54.6,1.66,27.1,1.02,-.04]],
  ['presidencia','Presidencia','La sala de Presidencia','Una mesa blanca para doce personas, vidrio al ácido y luz natural. 20 m² junto al lobby.',[57.9,1.66,20.6,-1.92,-.12]]
];
function paradas(){
  const y=live().year,campo=itinerary().map(p=>({...p,grupo:'campo'}));
  return y===2026&&render.hd?[...campo,...INTERIORES.map(([id,short,name,detail,eye])=>({id,short,name,detail,eye,photo:0,grupo:'interior'}))]:campo
}
function pintarRuta(){
  const list=paradas(),route=$('#route'),hay=list.some(p=>p.grupo==='interior');if(!hay)ruta='campo';
  const now=list.filter(p=>p.grupo===ruta);route.classList.toggle('longRoute',now.length>6);route.classList.toggle('muchas',now.length>9);route.replaceChildren();
  if(hay){const d=document.createElement('div');d.className='planta';d.setAttribute('role','group');d.setAttribute('aria-label','Zona de la visita');
    for(const [k,t] of [['campo','Estadio'],['interior','Interiores']]){const b=document.createElement('button');b.textContent=t;pressed(b,ruta===k);b.onclick=()=>{if(ruta===k)return;ruta=k;pintarRuta();goToStop(paradas().find(p=>p.grupo===k&&(k==='campo'||p.id==='vestuario')))};d.append(b)}route.append(d)}
  now.forEach((s,i)=>{const b=document.createElement('button');b.innerHTML='<small aria-hidden="true">'+String(i+1).padStart(2,'0')+'</small>'+s.short;b.dataset.stop=s.id;b.onclick=()=>goToStop(s);pressed(b,s.id===tourStop);route.append(b)})
}
// Walking through a door updates the caption without moving the camera.
function salaActual(id){
  const k={pasillo:'tunelvest',agua:'duchas'}[id]||id;if(k===tourStop)return;const s=INTERIORES.find(p=>p[0]===k);if(!s)return;tourStop=k;
  $('#locationTitle').textContent=s[2];$('#locationInfo').textContent=s[3];for(const b of $$('#route button[data-stop]'))pressed(b,b.dataset.stop===k);guardarVista(null,'','#2026/visita/'+k)
}

