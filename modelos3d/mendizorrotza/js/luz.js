// Repeated photographic samples use metre-based UVs in both renderers.
// The first atlas remains reserved for the pitch markings and archival signage.
const finishes=['','pradera','tablones','mamposteria','cal','corteza','albero','viga','copa','copa2','briznas','teja','tabla','cesped','adoquin','respaldo','asiento','chapa','ventana','lona','acceso','trigo','rostros','ramaje'];
const films=[],pixels=[],grain=[0,3.8,2.1,2.95,2.97,1.8,2.5,1.7,1,1,1,2.35,2.11,2.9,3.55,1,1,3.84,2,1,1,1,1,1];
let weather=0;
let basePhoto=null;
async function loadFinishes(){
 films.vacias=false;
 const site=new Image();
 site.src=archivoLocal('fotos/wideVERDADERA_URBANA_2026.jpg');
 site.decode().then(()=>{basePhoto=site;if(ready&&getYear(ix)===2026&&!mode)requestDraw()}).catch(()=>{});
 const material=async(name,k)=>{
  if(name==='ramaje'){const c=dibujarRamaje();films[k+1]=c;if(!render.hd)pixels[k+1]=new Uint32Array(c.getContext('2d').getImageData(0,0,512,512).data.buffer);return}
  const img=new Image();img.src=archivoLocal(name==='acceso'?'fotos/actual.jpg':'materia/'+name+'.webp');
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d',{willReadFrequently:true});
  try{await img.decode();
    if(name==='acceso'){
      // Map the photographed banner on the gate only. No added lettering.
      const cols=img.naturalWidth/800,rows=img.naturalHeight/388;
      for(let j=0;j<512;j++){
        let f=j/511;
        g.drawImage(img,(532+f*111)*cols,(221-10*f)*rows,cols,(77+16*f)*rows,j,0,1,512)
      }
    }else g.drawImage(img,0,0,512,512)}
  catch(e){g.fillStyle='#a7a7a7';g.fillRect(0,0,512,512);console.warn(name,e)}
  films[k+1]=c;if(!render.hd)pixels[k+1]=new Uint32Array(g.getImageData(0,0,512,512).data.buffer)
 };
 // Touch devices decode four at a time.
 const cola=finishes.slice(1).map((name,k)=>[name,k]),turno=async()=>{while(cola.length)await material(...cola.shift())};
 await Promise.all(Array.from({length:TACTIL?4:cola.length},turno))
}
// The portraits stay: the crowd of another year is drawn from them.
function soltarMaterias(){films.forEach((c,k)=>{if(c&&k!==22)c.width=c.height=1});films.vacias=true}
// A spray of plane-tree leaves on fine twigs, drawn once at start-up.
function dibujarRamaje(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d',{willReadFrequently:true});let q=9127;const r=()=>(q=(q*48271)%2147483647)/2147483647;
  g.lineCap='round';
  const twigs=[];
  for(let i=0;i<15;i++){
    const a=i*2.4+r(),l=90+r()*145;let x=256,y=256,b=a;g.strokeStyle='#6d5c45';
    for(let k=0;k<9;k++){const X=x+Math.cos(b)*l/9,Y=y+Math.sin(b)*l/9;g.lineWidth=4.6-k*.4;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;b+=(r()-.5)*.55;if(k>1)twigs.push([x,y,b])}
  }
  function leaf(x,y,a,s,t){
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s*(.55+.45*r()));
    const L=Math.round(92+t*112),grad=g.createLinearGradient(-1,-1,1,1);
    grad.addColorStop(0,'rgb('+Math.round(L*.86)+','+L+','+Math.round(L*.40)+')');grad.addColorStop(1,'rgb('+Math.round(L*.66)+','+Math.round(L*.84)+','+Math.round(L*.30)+')');
    g.fillStyle=grad;g.beginPath();
    for(let k=0;k<=20;k++){const u=k/20*Math.PI*2,R=.62+.38*Math.abs(Math.cos(u*2.5));k?g.lineTo(R*Math.cos(u),R*Math.sin(u)):g.moveTo(R,0)}
    g.fill();g.strokeStyle='rgba(225,235,160,.35)';g.lineWidth=.07;g.beginPath();g.moveTo(-.9,0);g.lineTo(.8,0);g.moveTo(-.3,0);g.lineTo(.35,.55);g.moveTo(-.3,0);g.lineTo(.35,-.55);g.stroke();g.restore()
  }
  for(let i=0;i<430;i++){
    const [x,y,b]=twigs[Math.floor(r()*twigs.length)],X=x+(r()-.5)*46,Y=y+(r()-.5)*46;
    if(Math.hypot(X-256,Y-256)>238)continue;
    leaf(X,Y,b+(r()-.5)*2.4,11+r()*9,i/430*.8+r()*.2)
  }
  return c
}
function tagUV(material,u){return -(material*1024+512+u)}
function materialOf(u){return u< -1024?Math.floor(-u/1024):0}
function unpackUV(m,u){return -u-(m*1024+512)}
function sky(cam,w,h){
  const clouds=document.querySelector('#clouds'),ridge=document.querySelector('#horizon');
  const dx=cam.scale*w/cam.w,theta=cam.cy*h/cam.h-Math.tan(pitch)*dx;
  const p=Math.max(2.84*w,dx*6.283),a=.5*w+p*yaw/(2*Math.PI);
  const tilt=Math.max(-h,Math.min(2.5*h,theta));
  const k=Math.max(1.34*w,p),top=Math.max(h*.55,k*.25);
  clouds.style.backgroundPosition=(a-k*(weather?.48:.31))+'px '+(tilt-top+4)+'px';
  clouds.style.backgroundSize=k+'px '+(top*1.055)+'px';
  const total=Math.max(w*1.4,dx*6.28);
  ridge.style.backgroundPosition=(w*.5+total*yaw/(2*Math.PI))+'px '+(tilt-.052*total)+'px';
  ridge.style.backgroundSize=total+'px '+(.11646*total)+'px';
  let base=100*tilt/h;
  /* nocturno */if(weather===2)stage.style.background='linear-gradient(to bottom,#03060f 0%,#0b1530 '+(base-14)+'%,#26314d '+base+'%,#10151f 100%)';else stage.style.background='linear-gradient(to bottom,'+(weather?'#758696':'#5881ab')+' 0%, #d2dddd '+(base-2)+'%,#b1b79f '+base+'%,#909575 100%)'
}
// The archival images and the photographic materials play different roles.
const matterCredits=[
 ['Pradera','grass_ground'],['Tablones','wooden_planks'],['Piedra','old_stone_wall_02'],
 ['Enlucido','white_plaster_rough_01'],['Corteza','bark_platanus'],['Grava','gravelly_sand'],
 ['Vigas','rough_wood'],['Hojas','tree_small_02'],['Tejas','clay_roof_tiles_02'],
 ['Madera envejecida','old_planks_02'],['Hierba','sparse_grass'],['Adoquines','cobblestone_floor_04'],
 ['Cielo de tarde','kloofendal_48d_partly_cloudy_puresky'],['Cielo nuboso','kloppenheim_03_puresky']
];
function materialSources(){
 return '<details class="samples"><summary>Procedencia de las texturas y los cielos</summary>'+
 matterCredits.map(([name,href])=>'<a href="https://polyhaven.com/a/'+href+'" target="_blank" rel="noopener noreferrer">'+name+'</a>').join('')+'<p>En la fachada de Cervantes se ha adaptado una lona de la fotografía de Zarateman de 2019, CC0. El terreno de la vista aérea de 2026 incorpora la ortofoto del Gobierno Vasco, geoEuskadi. Las butacas, chapas, telas y cristales se han recreado para la visita. Los rostros se han generado para personajes ficticios. El vestuario, las posturas y las acciones son interpretaciones de ambiente y no identifican a personas reales.</p></details>'
}
// The halos follow the modelled lamp banks. Only lamps on the far
// side are visible from a covered terrace or inside the player tunnel.
function floodlightFlare(cam,W,H){
  const c=document.querySelector('#halo');
  if(weather!==2||dentro()){c.hidden=true;return}
  c.hidden=false;
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const g=c.getContext('2d');g.clearRect(0,0,W,H);
  if(district||cam.z< -35.6&&Math.abs(cam.x)<1.76&&cam.y<3)return;
  g.globalCompositeOperation='lighter';
  const year=live().year;
  function lamp(p,size,flare){
    if(cam.z*p[2]>0&&Math.abs(cam.z)>33)return;
    const [u,v,d]=cam.project(p);if(d<12)return;
    let x=u*W/cam.w,y=v*H/cam.h;
    const r=clamp(cam.scale*H/cam.h*size/d,2,53);
    if(x<-9*r||x>W+9*r||y<-9*r||y>H+9*r)return;
    const shine=g.createRadialGradient(x,y,0,x,y,9*r);
    shine.addColorStop(0,'rgba(249,249,255,.95)');
    shine.addColorStop(.065,'rgba(224,243,255,.85)');
    shine.addColorStop(.128,'rgba(178,204,255,.23)');
    shine.addColorStop(.38,'rgba(150,185,248,.062)');
    shine.addColorStop(1,'rgba(116,155,242,0)');
    g.fillStyle=shine;g.fillRect(x-9*r,y-9*r,18*r,18*r);
    if(flare){
      g.save();g.translate(x,y);g.scale(1,.031);
      g.fillStyle=shine;g.fillRect(-r*9,-r*9,r*18,r*18);g.restore()
    }
  }
  for(let d of [-1,1]){
    if(year===1974){
      for(let x of [-64,64])for(let i=-1;i<=1;i++)lamp([x+i,27.82,d*45],1.61,true)
    }else if(year<2001){
      if(year===1998&&d<0)continue;
      for(let i=-5;i<=5;i++)if(i||d>0||year>=1993)lamp([i*9.6,d>0?19.1:15,40.5*d],.76,true)
    }else if(year===2001){
      for(let i=0;i<47;i++)lamp([(i+.5)*112/47-56,d>0?16.95:18.46,37.97*d],.496,i%4===0)
    }else for(let i=0;i<56;i++){
      if(d>0&&i%3===2)continue;
      lamp([2*i-55,d>0?17.79:19.47,d*37.32],d>0?.51:.63,i%4===0)
    }
  }
}

