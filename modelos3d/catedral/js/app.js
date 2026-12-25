{
const $=id=>document.getElementById(id), T=THREE, PI=Math.PI;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches, small=innerWidth<800;

/* ---------- Historia: año, título, texto, etiqueta, punto señalado, vista ---------- */
const HITOS=[
 [1907,'La primera piedra','El 4 de agosto de 1907, con Alfonso XIII presente, arranca la obra en el solar del convento de las Brígidas. El proyecto de Julián de Apraiz y Javier de Luque, ganador del concurso de 1906, promete dos torres de 97 metros.','Solar de las Brígidas',[0,2,0],'conjunto'],
 [1908.4,'Cimientos y primeros muros','Obreros y artistas de toda España, muchos catalanes, trabajan a buen ritmo con piedra natural y mármol de canteras vascas y navarras.','Cripta en obra',[0,3,-44],'conjunto'],
 [1911,'Se inaugura la cripta','Bajo la girola queda lista en 1911 la cripta semicircular, con siete capillas. Encima, muros y pilares de las cinco naves suben a la vez.','Cripta',[0,5,-50],'abside'],
 [1914.2,'Se acaba el dinero','Rebasado el presupuesto de cinco millones de pesetas, la obra se para en 1914. Los pilares se quedan a unos ocho metros y faltan por levantar cuatro quintas partes de lo proyectado.','Muros a unos 8 m',[0,10,20],'conjunto'],
 [1922,'Las «ruinas»','Durante 32 años no se pone una piedra. La hiedra y la maleza cubren los muros, y los vitorianos acaban llamando al solar «las ruinas» de la catedral.','Hiedra y maleza',[0,10,20],'sur'],
 [1946.2,'Vuelven los canteros','El obispo Carmelo Ballester reanuda la obra en 1946. La dirige Miguel de Apraiz, hijo de Julián, con un plan más modesto: hormigón y piedra artificial, menos escultura.','Se retoma la girola',[0,14,-52],'abside'],
 [1949.6,'La girola, cerrada','En 1949 se terminan la girola y la parte baja hasta el crucero. Por entonces la diócesis se divide y pierde Bizkaia y Gipuzkoa.','Girola',[0,27,-52],'abside'],
 [1952.7,'Media catedral en pie','Para 1952 están la nave alta del presbiterio, la portada norte y un torreón rebajado donde iba el gran cimborrio. A los pies, los pilares de 1914 siguen a la intemperie.','Torreón del crucero',[0,48,0],'norte'],
 [1954.8,'Llega la luz de color','Las vidrieras altas del presbiterio se montan en 1954. Entre 1960 y 1963 se colocan por fin en la girola las que se hicieron durante la primera época.','Vidrieras del presbiterio',[0,39,-38],'abside'],
 [1964.2,'El último empujón','Entre 1964 y 1969 se cubre el resto del templo. Los nuevos materiales pesan menos, así que se prescinde de los arbotantes.','Naves en obra',[0,30,34],'sur'],
 [1969.6,'Consagrada sin fachada','El 24 de septiembre de 1969 el cardenal Dell’Acqua consagra el templo. Aún falta todo el frente de los pies, con su pórtico y sus torres.','Pies del templo',[0,46,47],'fachada'],
 [1973,'Un pórtico en lugar de torres','Las torres se descartan por su coste y el rechazo de buena parte del clero y de la ciudad. En 1973 se remata en su sitio un pórtico con terraza a 22 metros. Pulsa «Proyecto original» para ver lo que pudo ser.','Pórtico y terraza',[0,30,62],'fachada'],
 [1976.2,'El funeral del 3 de marzo','La carga policial del 3 de marzo de 1976 contra una asamblea obrera deja cinco muertos en Vitoria. La catedral, recién terminada, acoge el funeral de tres de ellos. Mientras, Aurelio Rivas labra los tímpanos del pórtico, entre 1975 y 1979.','Portada principal',[0,21,62],'portico'],
 [1999,'Un museo en la girola','En 1999 abre en la girola el Museo Diocesano de Arte Sacro, con obras traídas de toda la provincia. Las capillas del ábside pasan a ser salas de exposición.','Museo de Arte Sacro',[0,27,-52],'museo'],
 [2026,'La catedral, hoy','En 2026 sigue abierta al culto, con el museo en la girola y visitas guiadas en verano a la cripta y la terraza. El 3 de marzo salió de aquí la marcha del 50.º aniversario. Las torres nunca llegaron y aún quedan hornacinas vacías.','2026',[0,36,62],'fachada']
];
/* La línea de tiempo amplía las etapas de obra y comprime las demás */
const BP=[[1907,0],[1914.2,.17],[1946.2,.28],[1952.9,.41],[1964.2,.49],[1969.7,.61],[1974,.72],[2026.98,1]];
const y2u=y=>{for(let i=1;i<BP.length;i++)if(y<=BP[i][0]){const a=BP[i-1],b=BP[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}return 1;};
const u2y=u=>{for(let i=1;i<BP.length;i++)if(u<=BP[i][1]){const a=BP[i-1],b=BP[i];return a[0]+(b[0]-a[0])*(u-a[1])/(b[1]-a[1]);}return 2026.98;};
const SEG=[['--e1','1907–14','Piedra natural'],['--rest','1914–46','Abandono'],['--e2','1946–52','Cabecera'],['--line','1952–63','Vidrieras'],['--e3','1964–69','Naves'],['--e4','1969–73','Pórtico'],['--now','1974–2026','En uso']];
const wd=i=>(BP[i+1][1]-BP[i][1])*100;
$('seg').innerHTML=SEG.map((s,i)=>`<i style="width:${wd(i)}%;background:var(${s[0]})"></i>`).join('');
$('lab').innerHTML=SEG.map((s,i)=>`<span style="width:${wd(i)}%"><b>${s[1]}</b>${s[2]}</span>`).join('');
$('ys').innerHTML=[1907,1914,1946,1952,1964,1973,2026].map(y=>`<span ${y<2026?`style="left:${y2u(y)*100}%"`:''}>${y}</span>`).join('');

/* ---------- Puntos de interés (2026) ---------- */
const POI=[
 ['Pórtico y estatuas','Tres arcos sobre ocho machones. La estatuaria está inconclusa: conviven santos ya tallados y peanas vacías.',[0,12,63],[[-9,9,92],[0,9,58]]],
 ['Terraza a 22 metros','Ocupa el sitio de las torres que no se hicieron. Las visitas guiadas del verano de 2026 suben hasta aquí.',[12,24,57],[[-34,38,86],[0,23,54]]],
 ['Rosetón de los pies','La gran vidriera sobre la terraza: ocho lancetas y una rosa. Dentro ilumina toda la nave central.',[0,30,49],[[-10,33,82],[0,28,47]]],
 ['Portada sur','En la calle Cadena y Eleta. Por aquí se entra al Museo de Arte Sacro.',[-34,14,0],[[-74,14,20],[-30,13,0]]],
 ['Museo en la girola','El Museo Diocesano de Arte Sacro ocupa las capillas del ábside desde 1999.',[-9,16,-48],[[-7.6,4.4,-34],[-16.5,4.6,-41.2]],1],
 ['Cripta','Lo primero que se terminó, en 1911. Es la parte con más escultura y funciona como parroquia.',[-6,3,-54],[[-11,3.6,-66],[-4,3.8,-53]]],
 ['Gárgolas','Hay monstruos, figuras del Apocalipsis y un soldado con máscara antigás. En el modelo son esquemáticas.',[-27,19.6,-21],[[-39,20.6,-31],[-26,18.8,-20]]],
 ['Estrella del crucero','Donde iba a abrirse el gran cimborrio hay una falsa bóveda blanca con una estrella de ocho puntas.',[0,32,0],[[0,3.2,11],[0,33,.5]],1],
 ['Cocodrilo','Escultura de Koko Rico en la fuente de la plaza del ábside, alineada con el eje del templo.',[-3,3,-83],[[-3,5.5,-104],[-3,5,-70]]],
 ['Tranvía','Bordea el lado norte y pasa ante la plaza de la fachada.',[40,5,62],[[4,9,98],[38,4,62]]]
];

const FACE=[[0,0,1],[0,.7,.7],[0,0,1],[-1,0,0],0,[-.3,0,-1],[-1,0,0],0,[-.2,0,-1],[0,0,1]];

/* ---------- Escena ---------- */
const cv=$('gl'), rd=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
rd.setPixelRatio(Math.min(devicePixelRatio,2)); rd.outputEncoding=T.sRGBEncoding; rd.toneMapping=T.ACESFilmicToneMapping; rd.toneMappingExposure=1;
rd.shadowMap.enabled=true; rd.shadowMap.type=T.PCFSoftShadowMap; rd.shadowMap.autoUpdate=false;
const sc=new T.Scene(), cam=new T.PerspectiveCamera(38,1,.5,1900);
sc.fog=new T.Fog(0xe2e0d2,330,1150);
const oc=new T.OrbitControls(cam,cv); oc.enableDamping=!still; oc.dampingFactor=.08; oc.maxPolarAngle=PI*.97; oc.minDistance=2; oc.maxDistance=380;
const uNight={value:0}, uSun={value:new T.Vector3()};
sc.add(new T.Mesh(new T.SphereGeometry(1500,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uNight,uSun},
 vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform float uNight;uniform vec3 uSun;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float y=max(v.y,0.);vec3 d=normalize(v);vec3 k=mix(vec3(.90,.88,.80),vec3(.47,.70,.86),smoothstep(0.,.2,y));k=mix(k,vec3(.16,.41,.66),smoothstep(.15,.8,y));
 vec2 p=d.xz/(y+.16);float c=n(p*1.1)*.55+n(p*2.7+4.)*.28+n(p*6.1)*.17;c=smoothstep(.52,.82,c)*smoothstep(.02,.16,y);k=mix(k,vec3(.99,.97,.93),c*.8);k+=vec3(1.,.8,.5)*pow(max(dot(d,normalize(uSun)),0.),24.)*.25;
 vec3 q=mix(vec3(.16,.17,.30),vec3(.018,.028,.085),smoothstep(0.,.42,y));vec2 g=floor(d.xz/(y+.25)*130.);q+=step(.9972,h(g))*h(g+3.)*smoothstep(.08,.3,y)*.8;gl_FragColor=vec4(mix(k,q,uNight),1.);}`})));
const hemi=new T.HemisphereLight(0xcfe4f5,0xb09468,.62); sc.add(hemi);
const sun=new T.DirectionalLight(0xffe2b4,1.5); sun.castShadow=true; {const q=small?2048:4096;sun.shadow.mapSize.set(q,q);}
Object.assign(sun.shadow.camera,{left:-125,right:125,top:115,bottom:-115,near:10,far:460}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.1; sc.add(sun);
const fill=new T.DirectionalLight(0xa9c8e6,.3); fill.position.set(120,60,120); sc.add(fill);

const md=buildModel(), names=Object.keys(ZONES), NZ=names.length, arr=()=>new Array(NZ).fill(0);
const U={uCut:{value:arr()},uRag:{value:arr()},u14:{value:names.map(n=>evalZone(n,1914.3))},u52:{value:names.map(n=>evalZone(n,1953))},uLast:{value:names.map(n=>n==='port'?1:0)},
 uClip:{value:-999},uIvy:{value:0},uEra:{value:0},uAge:{value:0},uIn:{value:0},uNight,uE:{value:['#b4552f','#2c7f86','#d9a323','#7d4b8f'].map(c=>new T.Color(c).convertSRGBToLinear())}};
const UW={...U,uCut:{value:arr()},uRag:{value:arr()}};
const DEC=`uniform float uCut[${NZ}];uniform float uRag[${NZ}];uniform float u14[${NZ}];uniform float u52[${NZ}];uniform float uLast[${NZ}];
attribute float zn;attribute float ah;attribute vec3 gu;varying float vH,vZ,vCut,vRag;varying vec3 vW,vN2,vA,vG;`;
const VTX=`int iz=int(zn+.5);vH=ah;vZ=floor(zn+.5);vCut=uCut[iz];vRag=uRag[iz];vA=vec3(u14[iz],u52[iz],uLast[iz]);vW=position;vN2=normal;vG=gu;`;
const NOISE=`float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const FRG=`uniform float uClip,uIvy,uEra,uAge,uNight,uIn;uniform vec3 uE[4];varying float vH,vZ,vCut,vRag;varying vec3 vW,vN2,vA,vG;
${NOISE}
#define ZZ floor(vZ+.5)
void cut(){if(vW.x<uClip)discard;float c=floor((vW.x+vW.z*1.7)/1.4);float r=h1(vec2(c,3.))*.6+h1(vec2(floor(c/4.),9.))*1.1;if(floor(vH/.55)*.55+r*vRag>vCut)discard;}
`;
/* luz nocturna: la nave alta iluminada como en la realidad, pórtico y zócalo más tenues */
const LAMP=`vec3 nl=diffuseColor.rgb*vec3(.95,.97,1.)*uIn*(1.-uNight)*step(.75,uIn)*(.05+.0055*clamp(vW.y,0.,34.));if(uNight>.01){vec3 ln=normalize(vN2);float sh=.28+.72*abs(dot(ln,vec3(.62,-.32,.71)));sh*=ln.y>.6?.35:1.;float up=smoothstep(20.8,24.,vW.y)*(.42+.75*exp(-max(vW.y-23.,0.)*.085));float ins=smoothstep(47.4,48.,vW.z)*(1.-smoothstep(59.5,61.6,vW.z))*step(vW.y,19.)*step(abs(vW.x),22.3);float po=smoothstep(59.5,61.6,vW.z)*.30*exp(-max(vW.y-1.,0.)*.06)+ins*.62;float lo=.09*exp(-max(vW.y,0.)*.10);nl=diffuseColor.rgb*vec3(1.,.74,.40)*uNight*sh*mix(up*1.25*(1.-smoothstep(47.,49.,vW.z)*.65)+po*1.5+lo,.62,step(.75,uIn));}`;
const BODY={
stone:`vec3 n=normalize(vN2);vec2 tg=normalize(vec2(-n.z,n.x)+1e-5);vec2 q=abs(n.y)>.7?vW.xz:vec2(dot(vW.xz,tg),vW.y);
float row=floor(q.y/.55);vec2 b=vec2((q.x+mod(row,2.)*.6)/1.2,q.y/.55);vec2 f=fract(b);float lod=1.-smoothstep(.12,.5,fwidth(b.y));
float tone=h1(floor(b)+ZZ),tone2=h1(floor(b)*1.7+11.);float j=min(smoothstep(0.,.035,f.x)*smoothstep(1.,.965,f.x),smoothstep(0.,.07,f.y)*smoothstep(1.,.93,f.y));
float old=step(vH,vA.x);vec3 nw=mix(vec3(.55,.44,.29),vec3(.50,.36,.20),uAge);vec3 k=mix(nw,vec3(.47,.305,.15),old);
k=mix(k,k*vec3(1.1,.93,.74),lod*.55*step(.72,tone2));k*=mix(1.,.80+.36*tone,.3+.7*lod);k*=mix(1.,.55+.45*j,lod*(uIn>.75?.45:.85));k*=.82+.34*ns(q*vec2(.45,.12)+ZZ);k*=.93+.14*ns(q*7.);
float cr=(smoothstep(17.,21.5,vW.y)*(1.-smoothstep(21.5,24.,vW.y))+smoothstep(34.5,38.,vW.y)*.9)*smoothstep(.38,.75,ns(q*vec2(1.1,.35)+3.)+.25*n.y);k=mix(k,k*vec3(.40,.38,.36),cr*uAge*(1.-uIn)*.8);
k=mix(k,vec3(dot(k,vec3(.33)))*vec3(1.07,1.03,.95),step(.75,uIn)*.5);
if(uEra>.5){vec3 e=vH<=vA.x?uE[0]:(vH<=vA.y?uE[1]:(vA.z>.5?uE[3]:uE[2]));k=e*(.8+.3*tone*lod);}
float iv=ns(q*.35+7.)*.65+ns(q*1.6)*.35;float gr=smoothstep(1.02-uIvy*.62,1.1-uIvy*.62,iv+.18*smoothstep(3.,8.,vH))*step(vH,9.);
k=mix(k,vec3(.10,.19,.045)*(.6+.8*ns(q*5.)),gr);diffuseColor.rgb=k;`,
roof:`float rw=fract(vW.y*3.);diffuseColor.rgb=mix(vec3(.20,.17,.15),vec3(.27,.15,.10),.4)*(.75+.5*h1(floor(vec2(vW.x+vW.z,vW.z-vW.x)*1.2)));if(uEra>.5)diffuseColor.rgb=(vA.y>50.?uE[1]:uE[2])*.55;`,
vault:`diffuseColor.rgb=vec3(.80,.77,.69)*(.94+.1*ns(vW.xz*.6));if(uEra>.5&&vA.x<50.)diffuseColor.rgb=mix(diffuseColor.rgb,vA.y>50.?uE[1]:uE[2],.6);`,
floor:`vec2 fc=floor(vW.xz/1.2),fq=fract(vW.xz/1.2);float ln=1.-smoothstep(.2,.6,fwidth(vW.x/1.2));float e=min(min(fq.x,1.-fq.x),min(fq.y,1.-fq.y));vec3 fk=mix(vec3(.27,.235,.20),vec3(.36,.32,.27),h1(fc));fk*=mix(1.,.6+.4*smoothstep(0.,.03,e),ln);if(abs(vW.x)<1.15&&vW.z>8.)fk*=.72;diffuseColor.rgb=fk;`,
wood:`diffuseColor.rgb=vec3(.36,.22,.11);`,
door:`diffuseColor.rgb=mix(vec3(.17,.055,.03),vec3(.26,.095,.05),ns(vec2(vW.x+vW.z,vW.y)*vec2(9.,1.2)));if(vW.y>14.)diffuseColor.rgb=vec3(.02,.016,.014);`,
statue:`diffuseColor.rgb=vec3(.55,.48,.36)*(.6+.55*ns(vec2((vW.x+vW.z)*9.,vW.y*1.1)));`,
mus:`diffuseColor.rgb=vH<4.1&&vW.z>-33.5&&abs(vW.x)<7.?vec3(.60,.55,.47):vec3(.52,.50,.46);`,
glass:`vec3 k;float ld;if(vG.z>.5){float r=length(vG.xy),a=atan(vG.y,vG.x)/6.28318*12.;float s=floor(a+.5),t=abs(fract(a+.5)-.5)*2.;float w=h1(vec2(s,floor(r*6.)));k=r<.25?vec3(.75,.42,.08):r<.67?(t<.55?mix(vec3(.62,.05,.06),vec3(.72,.30,.05),w):vec3(.05,.10,.48)):(w<.5?vec3(.30,.07,.38):vec3(.07,.18,.58));ld=smoothstep(.0,.12,fract(r*6.));}
else{vec2 g=vG.xy;vec2 m=vec2(mod(g.x+20.5,1.)-.5,mod(g.y,1.9)-.95);vec2 c=floor(g/vec2(.21,.27)+.5*vec2(ns(g*2.3),ns(g*2.1+7.)));float r=h1(c+ZZ),r2=h1(c+5.),d=length(m*vec2(1.25,.85));
k=d<.36?(r<.4?vec3(.70,.09,.05):r<.75?vec3(.78,.46,.09):vec3(.72,.62,.45)):d<.47?vec3(.80,.72,.50):(r<.62?vec3(.04,.10,.50):r<.8?vec3(.05,.30,.22):vec3(.24,.06,.36));k*=.65+.7*r2;vec2 f=fract(g/vec2(.21,.27)+.5*vec2(ns(g*2.3),ns(g*2.1+7.)));ld=mix(1.,smoothstep(0.,.13,f.x)*smoothstep(0.,.11,f.y),1.-smoothstep(.25,.9,fwidth(g.y)/.27));}
k*=.25+.75*ld;vec2 pf=fract(vG.xy/vec2(.5,.62));float pn=vG.z>.5?1.:mix(1.,smoothstep(0.,.09,pf.x)*smoothstep(0.,.08,pf.y),1.-smoothstep(.2,.7,fwidth(vG.y)));
vec3 day=mix(k*.30,vec3(.235,.27,.255)*(.8+.3*ns(vW.xy+vW.zy))*(.45+.55*pn),vG.z>.5?.35:.62);diffuseColor.rgb=mix(day,k*.2,max(uIn,uNight));vec3 gE=k*mix(mix(.03,.62,uNight),mix(1.55,.05,uNight),uIn);`};
function patch(m,kind,u){ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
  s.vertexShader=DEC+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+VTX);
  let f=s.fragmentShader.replace('#include <clipping_planes_fragment>','cut();\n#include <clipping_planes_fragment>');
  if(kind) f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+BODY[kind]);
  if(kind==='stone') f=f.replace('#include <normal_fragment_maps>','normal=normalize(normal+(vec3(tone,tone2,h1(floor(b)+7.))-.5)*.16*lod);');
  if(kind==='glass') f=f.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;');
  else if(kind) f=f.replace('#include <emissivemap_fragment>',LAMP+'totalEmissiveRadiance+=nl;');
  if(kind==='stone') f=f.replace('#include <output_fragment>','if(!gl_FrontFacing)outgoingLight=vec3(.50,.38,.26)*(uEra>.5?.8:1.)*(1.-.8*uNight);\n#include <output_fragment>');
  s.fragmentShader=FRG+f; }; m.customProgramCacheKey=()=>'k'+kind; return m; }
const add=(g,kind,o={},u=U)=>{ const m=new T.Mesh(g,patch(new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide,...o}),kind,u)); m.castShadow=kind!=='glass'; m.receiveShadow=true;
  m.customDepthMaterial=patch(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),'',u); m.frustumCulled=false; sc.add(m); return m; };
add(md.stone,'stone'); add(md.roof,'roof'); add(md.vault,'vault'); add(md.floor,'floor',{roughness:.5}); add(md.glass,'glass',{roughness:.35}); add(md.wood,'wood',{},UW); add(md.door,'door',{roughness:.6}); add(md.statue,'statue'); add(md.mus,'mus');

/* fantasma del proyecto */
const gM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}), gL=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false});
const ghost=new T.Group(); ghost.add(new T.Mesh(md.ghost,gM),new T.LineSegments(md.lines,gL)); ghost.visible=false; sc.add(ghost);

/* ---------- Suelo y foso ---------- */
const lin=c=>new T.Color(c).convertSRGBToLinear();
const flat=(shape,c,y,seg=16)=>{const g=new T.ShapeGeometry(shape,seg);g.rotateX(PI/2);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:lin(c),roughness:1,side:T.DoubleSide}));m.position.y=y;m.receiveShadow=true;sc.add(m);return m;};
const poly=(pts,s=new T.Shape())=>{pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();return s;};
const pit=md.apse.map(p=>[p[0]*1.03,-28+(p[1]+28)*1.03]); pit.push([-25,-27.2],[25,-27.2]);
const ground=new T.Shape(); ground.absarc(0,0,1300,0,2*PI); ground.holes.push(poly(pit,new T.Path())); flat(ground,'#93a564',0,48);
const dirt=flat(poly([[-25,-27.2],...md.foot.slice(23)].map(p=>[p[0],Math.max(p[1],-27.2)])),'#8a6a47',.12);
{ const mt=new T.MeshStandardMaterial({color:lin('#7a5b3c'),roughness:1,side:T.DoubleSide}); const g=new T.ShapeGeometry(poly(pit)); g.rotateX(PI/2); const m=new T.Mesh(g,mt); m.position.y=-4.2; m.receiveShadow=true; sc.add(m);
  const v=[]; pit.forEach((p,i)=>{const q=pit[(i+1)%pit.length]; v.push(p[0],0,p[1],q[0],0,q[1],q[0],-4.2,q[1],p[0],0,p[1],q[0],-4.2,q[1],p[0],-4.2,p[1]);}); const w=new T.BufferGeometry(); w.setAttribute('position',new T.Float32BufferAttribute(v,3)); w.computeVertexNormals(); const mm=new T.Mesh(w,mt); mm.receiveShadow=true; sc.add(mm);
  const l=new T.BufferGeometry().setFromPoints([...md.foot,md.foot[0]].map(p=>new T.Vector3(p[0],.2,p[1]))); sc.add(new T.Line(l,new T.LineBasicMaterial({color:0xffffff}))); }

/* ---------- Ciudad ---------- */
const SM=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],0,p[1])),false,'centripetal');return c.getPoints(pts.length*7).map(v=>[v.x,v.z]);};
const strip=(pts,w,c,y)=>{const a=[],n=pts.length;const off=i=>{const p=pts[Math.max(0,i-1)],q=pts[Math.min(n-1,i+1)],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[-(q[1]-p[1])/L*w/2,(q[0]-p[0])/L*w/2];};
 for(let i=1;i<n;i++){const o=off(i-1),e=off(i),A=pts[i-1],B=pts[i];const v=[[A[0]+o[0],A[1]+o[1]],[B[0]+e[0],B[1]+e[1]],[B[0]-e[0],B[1]-e[1]],[A[0]-o[0],A[1]-o[1]]];for(const k of [0,1,2,0,2,3])a.push(v[k][0],0,v[k][1]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute(a.map((_,i)=>i%3===1?1:0),3));const m=new T.Mesh(g,new T.MeshStandardMaterial({color:lin(c),roughness:1,side:T.DoubleSide}));m.position.y=y;m.receiveShadow=true;sc.add(m);return m;};
CITY.plazas.forEach((p,i)=>flat(poly(p.p),p.c,.05+i*.004));
CITY.streets.forEach((s,i)=>{const p=SM(s.p); if(s.k==='a')strip(p,s.w+5,'#cfc7ba',.06+i*.001); strip(p,s.w,{a:'#8d8a86',b:'#a9a49c',p:'#dccbad'}[s.k],(s.k==='p'?.075:.1)+i*.001);});
const disc=(c,r0,r1,col,y)=>{const s=new T.Shape();s.absarc(c[0],c[1],r1,0,2*PI);if(r0){const h=new T.Path();h.absarc(c[0],c[1],r0,0,2*PI);s.holes.push(h);}return flat(s,col,y,24);};
disc(CITY.glorieta,0,29,'#8d8a86',.15); disc(CITY.glorieta,0,14,'#8fa35c',.2); disc(CITY.godos,6,22,'#d3cfd2',.13);
strip(SM(CITY.water),6,'#5f8fa3',.12);
const pond=strip([CITY.L(-125,289),CITY.L(-250,315)],4,'#7d9aa0',.32);
const now=[]; // lo que aparece después de 1973
const mat=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.9,...o});
const uNow={value:0};
{ // manzanas actuales
 const pos=[],nor=[],col=[],base=[]; let k=0; const pal=['#cdb68e','#c0a078','#ad6f50','#d3c4a6','#b3a690','#9d5f45','#c2a97f'];
 const push=(g,c,h0)=>{g=g.index?g.toNonIndexed():g;const P=g.attributes.position,N=g.attributes.normal,cc=lin(c);for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i));col.push(cc.r,cc.g,cc.b);base.push(h0);}};
 for(const b of CITY.buildings){ k++; const c=[0,1].map(i=>b.p.reduce((a,p)=>a+p[i],0)/b.p.length), ex=(f,y0,h,cl,id)=>{const s=poly(b.p.map(p=>[c[0]+(p[0]-c[0])*f,c[1]+(p[1]-c[1])*f]));const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(PI/2);g.translate(0,y0+h,0);push(g,cl,id);};
  ex(1,0,b.h,pal[k%7],k); ex(1.012,b.h,.5,'#bcae96',-1); ex(.9,b.h+.5,2.4,k%3?'#874631':'#75675d',-1); }
 const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.setAttribute('bi',new T.Float32BufferAttribute(base,1));
 const m=new T.MeshStandardMaterial({roughness:.95,vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNight,uNow}); s.vertexShader='attribute float bi;uniform float uNow;varying float vB;varying vec3 vP,vM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=bi;vP=position;vM=normal;transformed.y=position.y*max(uNow,.012);');
  s.fragmentShader='uniform float uNight,uNow;varying float vB;varying vec3 vP,vM;'+NOISE+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 wE=vec3(0.);if(uNow<.03)diffuseColor.rgb=vec3(.62,.56,.46);else if(vB>0.&&abs(vM.y)<.5){vec2 tg=normalize(vec2(-vM.z,vM.x)+1e-5);float bb=floor(vB+.5);vec2 q=vec2(dot(vP.xz,tg)/2.7,vP.y/3.15);vec2 c=floor(q),f=fract(q);float gd=step(vP.y,4.);vec2 hw=mix(vec2(.21,.30),vec2(.36,.38),gd);float w=step(abs(f.x-.5),hw.x)*step(abs(f.y-.52),hw.y);float lo=1.-smoothstep(.35,1.1,fwidth(q.x)+fwidth(q.y));w=mix(.3,w,lo);
  float fr=step(abs(f.x-.5),hw.x+.06)*step(abs(f.y-.52),hw.y+.05)*lo;diffuseColor.rgb*=.92+.12*h1(c+bb);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.77,.70),fr*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.12,.14),w);float on=step(mix(.62,.3,gd),h1(c*1.31+bb));wE=vec3(1.,.70,.36)*w*on*uNight*(.35+.5*h1(c+9.));}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=wE;');};
 const me=new T.Mesh(g,m); me.castShadow=true; me.receiveShadow=true; me.frustumCulled=false; sc.add(me); }

let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, O3=new T.Object3D();
const inst=(g,c,n,fn,sh=true,o={})=>{const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,...o}),n);for(let i=0;i<n;i++){O3.position.set(0,0,0);O3.rotation.set(0,0,0);O3.scale.setScalar(1);fn(i,O3);O3.updateMatrix();m.setMatrixAt(i,O3.matrix);const k=Array.isArray(c)?c[i%c.length]:c;m.setColorAt(i,lin(k).multiplyScalar(.85+rnd()*.3));}m.castShadow=sh;m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return m;};
/* arbolado: parques reales, posiciones generadas */
const EYES=[[-84,-116],[-46,142],[-118,-18],[-124,64],[112,-50],[118,30],[-150,176],[-132,24]];
const clear=p=>{ if(Math.abs(p[0])<41&&p[1]>-62&&p[1]<72)return false; if(Math.abs(p[0]+3)<17&&p[1]<-60&&p[1]>-122)return false; if(Math.abs(p[0])<24&&p[1]>60&&p[1]<112)return false;
 for(const e of EYES)if(CITY.dist(p,[[e[0]*1.7,e[1]*1.7],[0,e[1]>60?50:e[1]<-60?-40:0]])<17)return false;
 if(CITY.buildings.some(b=>CITY.inside(p,b.p)||CITY.dist(p,[...b.p,b.p[0]])<3))return false; if(CITY.streets.some(s=>CITY.dist(p,s.p)<s.w/2+(s.k==='a'?3.2:1.6)))return false; if(CITY.dist(p,CITY.water)<4||CITY.dist(p,CITY.tram)<5)return false; if(Math.hypot(p[0]-CITY.godos[0],p[1]-CITY.godos[1])<23)return false; return true; };
const trees=[]; for(const [k,n] of [[0,130],[1,95],[2,14],[3,16]]){const q=CITY.parks[k],xs=q.map(p=>p[0]),zs=q.map(p=>p[1]);let t=0;const c0=trees.length;while(trees.length-c0<n&&t++<5000){const p=[Math.min(...xs)+rnd()*(Math.max(...xs)-Math.min(...xs)),Math.min(...zs)+rnd()*(Math.max(...zs)-Math.min(...zs))];if(CITY.inside(p,q)&&clear(p)&&!trees.some(o=>Math.hypot(o[0]-p[0],o[1]-p[1])<5.2))trees.push([...p,k===1?.6+rnd()*.45:.85+rnd()*.75]);}}
for(const s of CITY.streets.filter(s=>s.k==='a').slice(0,6)){const p=SM(s.p);let acc=0;for(let i=1;i<p.length;i++){acc+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(acc>9){acc=0;const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],L=Math.hypot(dx,dz)||1;for(const q of[-1,1]){const t=[p[i][0]-dz/L*q*(s.w/2+4),p[i][1]+dx/L*q*(s.w/2+4)];if(clear(t)&&Math.hypot(...t)<330)trees.push([...t,.62+rnd()*.15]);}}}}
const NT=trees.length;
inst(new T.CylinderGeometry(.22,.38,5,6),'#6b4c33',NT,(i,o)=>{const t=trees[i];o.position.set(t[0],2.5*t[2],t[1]);o.scale.setScalar(t[2]);});
inst(new T.IcosahedronGeometry(3.3,1),['#5f7d35','#738f3c','#4f6f34','#67863a','#7c8f3f'],NT*3,(i,o)=>{const t=trees[i/3|0],u=i%3,s=t[2];o.position.set(t[0]+[-.5,1.7,-1.5][u]*s,[7.8,6.1,5.7][u]*s,t[1]+[.4,-.9,-1.3][u]*s);const k=s*[1,.78,.7][u];o.scale.set(k,k*.95,k);o.rotation.set(i,i*2,0);});
/* plaza del ábside: árboles recortados, fuente y cocodrilo */
const pom=[]; for(let i=0;i<6;i++)for(const s of [-1,1])for(const r of [0,1])pom.push([-3+s*(8+r*6),-72-i*6.5]);
now.push(inst(new T.CylinderGeometry(.13,.17,2.6,6),'#5a4634',pom.length,(i,o)=>o.position.set(pom[i][0],1.3,pom[i][1])), inst(new T.IcosahedronGeometry(1.7,2),['#6f9a3c','#64903a'],pom.length,(i,o)=>{o.position.set(pom[i][0],3.4,pom[i][1]);o.scale.y=.72;}));
const grp=()=>{const g=new T.Group();sc.add(g);now.push(g);return g;}, part=(g,geo,m,x,y,z,sx=1,sy=1,sz=1,ry=0)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.rotation.y=ry;q.castShadow=true;q.receiveShadow=true;g.add(q);return q;};
const BX=new T.BoxGeometry(1,1,1), SP=new T.IcosahedronGeometry(1,2), bronze=mat('#4d4a3a',{metalness:.55,roughness:.5}), brick=mat('#b9683f');
{ const g=grp(); part(g,BX,brick,-5.4,.3,-94,.5,.6,34); part(g,BX,brick,-.6,.3,-94,.5,.6,34); part(g,BX,brick,-3,.3,-77,5.3,.6,.5); part(g,BX,brick,-3,.3,-111,5.3,.6,.5); pond.visible=true; now.push(pond);
  const c=new T.Group(); c.position.set(-3,.75,-83); c.rotation.y=.35; g.add(c); for(let i=0;i<9;i++){const w=[.35,.5,.62,.66,.6,.46,.34,.22,.12][i]; const q=new T.Mesh(SP,bronze); q.position.set(Math.sin(i*.45)*.35,.12+w*.45,1.6-i*.62); q.scale.set(w,w*.6,.8); q.castShadow=true; c.add(q);} part(c,BX,bronze,.05,.42,2.5,.5,.28,1.5); for(const s of[-1,1])for(const z of[.9,-1])part(c,BX,bronze,s*.75,.12,z,.7,.22,.3);
  const r=grp(); r.position.set(CITY.rino[0],0,CITY.rino[1]); r.rotation.y=1; part(r,SP,bronze,0,1.35,0,.85,.8,1.5); part(r,SP,bronze,0,1.3,1.75,.5,.5,.8); part(r,new T.ConeGeometry(.13,.7,7),bronze,0,1.95,2.3); for(const s of[-1,1])for(const z of[-.9,.8])part(r,BX,bronze,s*.45,.45,z,.32,.9,.36); }
/* surtidor, farolas, bancos, templete, tranvía */
{ const g=grp(), w=mat('#eaf4f8',{transparent:true,opacity:.75}); disc(CITY.jet,0,3.4,'#7fa3b0',.16); part(g,new T.ConeGeometry(.35,3.2,8),w,CITY.jet[0],1.7,CITY.jet[1]); part(g,SP,w,CITY.jet[0],3.1,CITY.jet[1],.45,.35,.45);
  const pole=mat('#3a3f42'), lampM=new T.MeshStandardMaterial({color:0xe8e6df,roughness:.4,emissive:0xffcf8a,emissiveIntensity:0}); g.userData.lamp=lampM;
  const LP=[[-26,74],[26,74],[-13,96],[13,100],[-46,40],[-46,-6],[-46,-40],[46,40],[46,-6],[46,-40],[-14,-68],[9,-68],[-14,-104],[9,-104],[-62,76],[60,70]];
  for(const p of LP){ part(g,new T.CylinderGeometry(.08,.12,6,7),pole,p[0],3,p[1]); part(g,BX,pole,p[0],5.9,p[1],1.5,.08,.08); for(const s of[-1,1])part(g,SP,lampM,p[0]+s*.75,6.2,p[1],.36,.36,.36); }
  for(let i=0;i<9;i++){const a=[[-20,68,0],[20,68,0],[-12,-74,1.57],[8,-74,1.57],[-12,-88,1.57],[8,-88,1.57],[-44,20,1.57],[-44,-22,1.57],[44,20,1.57]][i];part(g,BX,mat('#6d5641'),a[0],.5,a[1],2.4,.1,.6,a[2]);part(g,BX,mat('#6d5641'),a[0],.25,a[1],2,.5,.15,a[2]);}
  const k=grp(),kp=CITY.godos; part(k,new T.CylinderGeometry(4.6,4.8,1.1,8),mat('#c9bda6'),kp[0],.55,kp[1]); for(let i=0;i<8;i++){const a=i*PI/4;part(k,new T.CylinderGeometry(.09,.09,3.6,6),pole,kp[0]+4.1*Math.cos(a),2.9,kp[1]+4.1*Math.sin(a));part(k,new T.CylinderGeometry(.3,.5,2.6,7),mat('#d9d0bd'),kp[0]+17*Math.cos(a),1.9,kp[1]+17*Math.sin(a));} part(k,new T.ConeGeometry(5.2,1.9,8),mat('#5d6d70'),kp[0],5.6,kp[1]); }
const TR=SM(CITY.tram), trL=[0]; for(let i=1;i<TR.length;i++)trL.push(trL[i-1]+Math.hypot(TR[i][0]-TR[i-1][0],TR[i][1]-TR[i-1][1]));
const trAt=d=>{let i=1;while(i<TR.length-1&&trL[i]<d)i++;const t=(d-trL[i-1])/(trL[i]-trL[i-1]),a=TR[i-1],b=TR[i];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[0]-a[0],b[1]-a[1])];};
const railG=new T.Group(); sc.add(railG); for(const o of [-3.1,-1.7,1.7,3.1]){const p=TR.map((q,i)=>{const a=TR[Math.max(0,i-1)],b=TR[Math.min(TR.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[q[0]-(b[1]-a[1])/L*o,q[1]+(b[0]-a[0])/L*o];});const m=strip(p,.16,'#55565a',.19);sc.remove(m);railG.add(m);}
{const m=strip(TR,9,'#9fae72',.15);sc.remove(m);railG.add(m);}
const tramG=new T.Group(); sc.add(tramG); const tW=mat('#f2f3ef',{roughness:.4}), tG=mat('#7fae3a',{roughness:.5}), tD=new T.MeshStandardMaterial({color:0x14181b,roughness:.25,emissive:0xffd59a,emissiveIntensity:0}); const cars=[]; for(let i=0;i<5;i++){const c=new T.Group();const L=i%2?4.6:6.6;part(c,BX,tW,0,1.75,0,2.4,2.9,L);part(c,BX,tD,0,2.15,0,2.44,1.05,L-.5);part(c,BX,tG,0,.75,0,2.45,.5,L-.1);part(c,BX,mat('#8c9296'),0,3.3,0,1.6,.3,L*.6);tramG.add(c);cars.push([c,L]);}
/* montes al fondo y caserío lejano esquemático */
{ const a=[],n=120; for(let i=0;i<n;i++){const f=j=>{const t=j/n*2*PI,h=28+34*Math.abs(Math.sin(t*3+1))*(.5+.5*Math.sin(t*7))+ (Math.cos(t)<0?42*Math.pow(-Math.cos(t),.6):8)+9*Math.sin(t*19);return[Math.cos(t)*1150,h,Math.sin(t)*1150];};const p=f(i),q=f(i+1);a.push(p[0],-5,p[2],q[0],-5,q[2],q[0],q[1],q[2],p[0],-5,p[2],q[0],q[1],q[2],p[0],p[1],p[2]);} const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));sc.hills=new T.Mesh(g,new T.MeshBasicMaterial({color:lin('#a3b5b4'),side:T.DoubleSide,fog:false}));sc.add(sc.hills); }
const far=[]; let ft=0; while(far.length<260&&ft++<4000){const a=rnd()*2*PI,r=330+rnd()*330,p=[r*Math.cos(a),r*Math.sin(a)];if(CITY.streets.some(s=>CITY.dist(p,s.p)<22)||CITY.buildings.some(b=>CITY.dist(p,b.p)<24))continue;far.push([...p,16+rnd()*24,14+rnd()*12,12+rnd()*13,rnd()*.5+(a>1?.2:1.7)]);}
now.push(inst(BX,['#d9cdb8','#cdb99a','#e3dccb','#c7a58a'],far.length,(i,o)=>{const b=far[i];o.position.set(b[0],b[4]/2,b[1]);o.scale.set(b[2],b[4],b[3]);o.rotation.y=b[5];},false));
/* maleza, sillares, gente */
const bush=inst(new T.IcosahedronGeometry(1,0),['#4b6a2a','#5d7a30','#3f5b28'],240,(i,o)=>{const s=.6+rnd()*1.3;if(i%2){const p=md.foot[Math.floor(rnd()*md.foot.length)];o.position.set(p[0]*(1.02+rnd()*.06),.3,p[1]*1.02+rnd()*2);}else o.position.set((rnd()-.5)*44,.3,-22+rnd()*66);o.scale.set(s*1.3,s,s*1.2);});
const pile=inst(BX,['#c79a63','#b98a55','#d8b88a'],150,(i,o)=>{const g=Math.floor(i/15),k=i%15,a=[[-42,20],[-44,32],[42,24],[44,38],[-40,-34],[41,-32],[-46,-10],[45,4],[-38,54],[38,56]][g];o.position.set(a[0]+(k%5-2)*1.35,.3+Math.floor(k/5)*.56,a[1]+(k%2)*.1);o.scale.set(1.2,.55,.7);o.rotation.y=rnd()*.12;});
const spot=i=>{const z=i%5;if(z===0)return[(rnd()-.5)*40,72+rnd()*22];if(z===1)return[-3+(rnd()<.5?-1:1)*(4.5+rnd()*11),-66-rnd()*40];const a=rnd()*2*PI;return[(40+rnd()*7)*Math.cos(a),(68+rnd()*8)*Math.sin(a)];};
{const pp=[];for(let i=0;i<70;i++)pp.push([...spot(i),.92+rnd()*.14]); inst(new T.CylinderGeometry(.16,.25,1.35,7),['#2e2a28','#6a3b2a','#3f4b5c','#a8873f','#7b8a6a','#8b3a3a'],70,(i,o)=>{const p=pp[i];o.position.set(p[0],.72*p[2],p[1]);o.scale.setScalar(p[2]);});inst(new T.IcosahedronGeometry(.15,1),['#d9a982','#c99573','#8a5a3e'],70,(i,o)=>{const p=pp[i];o.position.set(p[0],1.56*p[2],p[1]);});}

/* grúas */
const crane=(H,J,c,w)=>{const g=new T.Group(),top=new T.Group(),m=mat(c),b=(p,x,y,z,sx,sy,sz)=>part(p,BX,m,x,y,z,sx,sy,sz);
 for(const x of [-1,1])for(const z of [-1,1]) b(g,x*w/2,H/2,z*w/2,.18,H,.18); const L=w*1.6; for(let y=w;y<H;y+=w*1.25)for(const s of [-1,1]){b(g,0,y,s*w/2,L,.1,.1).rotation.z=s*.75;b(g,s*w/2,y,0,.1,.1,L).rotation.x=s*.75;}
 top.position.y=H; b(top,J/2,0,.5,J,.22,.2); b(top,J/2,0,-.5,J,.22,.2); b(top,J/2,1.4,0,J,.16,.16); for(let x=1;x<J;x+=2){b(top,x,.7,.25,.09,1.6,.09).rotation.z=.6;} b(top,-J*.17,0,0,J*.34,.3,1); b(top,-J*.28,-1,0,2.2,1.9,1.3); b(top,0,2.6,0,.3,5.2,.3); b(top,J*.5,3.1,0,J*1.01,.07,.07).rotation.z=-.115; b(top,J*.72,-H*.16,0,.07,H*.32,.07); b(top,J*.72,-H*.32-.4,0,1.5,.8,1);
 g.add(top); g.top=top; sc.add(g); return g;};
const cA=crane(19,15,'#7a4f2b',1.6); cA.position.set(-37,0,-24); const cB=crane(19,15,'#7a4f2b',1.6); cB.position.set(35,0,28);
const cC=crane(56,36,'#c8a02a',2.2), cD=crane(48,30,'#c8a02a',2.2);

/* cotas */
const DIM=[['118 m',[-39,.6,-54.5],[-39,.6,63.5]],['62 m',[-31,.6,-36],[31,.6,-36],1],['22 m',[-27,0,63],[-27,22,63]],['47 m',[-35,0,-14],[-35,47,-14]],['97 m',[-27,0,55],[-27,97,55],2]];
const dimG=new T.Group(); dimG.visible=false; sc.add(dimG);
DIM.forEach(d=>{const a=new T.Vector3(...d[1]),b=new T.Vector3(...d[2]),v=b.clone().sub(a),L=v.length(),mm=new T.MeshBasicMaterial({color:lin('#c3241c'),fog:false,depthTest:d[3]!==1});const g=new T.Group();const q=new T.Mesh(BX,mm);q.position.copy(a).addScaledVector(v,.5);q.scale.set(v.x?L:.28,v.y?L:.28,v.z?L:.28);g.add(q);for(const e of[a,b]){const t=new T.Mesh(BX,mm);t.position.copy(e);t.scale.set(v.x?.28:3,v.y?.28:v.x?3:.28,v.z?.28:.28);if(v.z)t.scale.set(3,.28,.28);if(v.x)t.scale.set(.28,3,.28);g.add(t);}if(d[3]===1)q.renderOrder=5;dimG.add(g);d.g=g;d.mid=a.clone().addScaledVector(v,d[3]===2?.8:.5);});

/* ---------- Tiempo ---------- */
let gl0=null, year=2026.5, playing=false, dirty=true, shad=true, chap=-1, auto=false, poi=-1;
const live=(n,y)=>{const k=ZONES[n];for(let i=1;i<k.length;i++)if(y>=k[i-1][0]&&y<k[i][0]&&k[i][1]-k[i-1][1]>1)return 1;return 0;};
const caption=(h,p)=>{$('cap').children[0].textContent=h;$('cap').children[1].textContent=p;};
function setYear(y){
  year=Math.max(1907,Math.min(2026.98,y));
  names.forEach((n,i)=>{ const c=evalZone(n,year), done=c>90; U.uCut.value[i]=c; U.uRag.value[i]=done||/^(mob|tim|est|mus)$/.test(n)?0:(/^[rf]/.test(n)?.8:/^g/.test(n)?.3:1.4);
    let s=-10; if(live(n,year)) s=c+3; else for(const k of ZONES[n].slice(1)){const d=year-k[0]; if(d>=0&&d<.35&&k[1]>4) s=Math.min(k[1]+3,45)*(1-d/.35)-1;} UW.uCut.value[i]=s; });
  const iv=year<1914.2?0:year<1930?(year-1914.2)/15.8:year<1946.2?1:Math.max(0,1-(year-1946.2)/1.3); U.uIvy.value=iv; U.uAge.value=Math.max(0,Math.min(1,(year-1974)/45));
  const grow=(m,k)=>{m.visible=k>.02;m.scale.y=Math.max(k,.001);}; grow(bush,iv);
  pile.visible=(year>1907.4&&year<1952.9)||(year>1964&&year<1973);
  const pop=(a,b)=>Math.max(0,Math.min(1,(year-a)/.4,(b-year)/.4)), st=(a,b)=>{const t=Math.max(0,Math.min(1,(year-a)/(b-a)));return t*t*(3-2*t);};
  grow(cA,pop(1907.8,1914.4)); grow(cB,pop(1908.2,1914.4));
  grow(cC,Math.max(pop(1946.3,1953),pop(1964.1,1969.6))); cC.position.set(year<1955?-40:-36,0,year<1955?-20:30); grow(cD,pop(1969.6,1973.1)); cD.position.set(30,0,58);
  cA.top.rotation.y=year*2.1; cB.top.rotation.y=2-year*1.7; cC.top.rotation.y=-.2+Math.sin(year*2.3)*.9; cD.top.rotation.y=2.4+Math.sin(year*3)*.7;
  uNow.value=st(1974,1981); const k9=st(1988,2002); now.forEach(o=>grow(o,o===pond?(k9>.1?1:0):k9)); pond.scale.y=1;
  railG.visible=year>2008; tramG.visible=year>2009; const td=trAt.end||(trAt.end=(()=>{let b=0,m=1e9;for(let d=0;d<trL[trL.length-1];d+=4){const p=trAt(d),q=Math.hypot(p[0]-40,p[1]-62);if(q<m){m=q;b=d;}}return b;})()); { let d=td+16-Math.max(0,2026-year)*13; for(const [c,L] of cars){d-=L/2;const p=trAt(Math.max(1,d));c.position.set(p[0],.15,p[1]);c.rotation.y=p[2];d-=L/2+.15;} }
  dirt.visible=year<1968.6;
  let k=0; HITOS.forEach((h,i)=>{if(year>=h[0]-.001)k=i;});
  if(k!==chap){chap=k;$('tag').textContent=HITOS[k][3];if(poi<0)caption(HITOS[k][1],HITOS[k][2]);if(playing&&auto)go(HITOS[k][5],2600,true);}
  $('yr').textContent=Math.floor(year); $('t').value=y2u(year)*1000; $('t').setAttribute('aria-valuetext',Math.floor(year)+': '+HITOS[k][1]); $('today').setAttribute('aria-pressed',year>=2026);
  dirty=shad=true;
}
function play(on){ gl0=null; if(on)setPoi(false); playing=on; auto=on&&!still; if(on&&year>=2026)year=1907,chap=-1; if(on)setYear(year); $('play').textContent=on?'Pausa':'Construir'; dirty=true; }
$('play').onclick=()=>play(!playing);
$('t').oninput=e=>{play(false);if(poi>=0)setPoi(false);setYear(u2y(+e.target.value/1000));};
function jump(d){ if(poi>=0)return showPoi((poi+d+POI.length)%POI.length); play(false);let i=chap+d; if(d<0&&y2u(year)>y2u(HITOS[chap][0])+.012)i=chap; i=Math.max(0,Math.min(HITOS.length-1,i)); glide(HITOS[i][0]+.02); go(HITOS[i][5],1800); history.replaceState(null,'','#'+Math.floor(HITOS[i][0])); }
function glide(y){ if(still)return setYear(y); gl0={a:y2u(year),b:y2u(y),y,t:0}; }
$('prev').onclick=()=>jump(-1); $('next').onclick=()=>jump(1);
$('today').onclick=()=>{play(false);setPoi(false);glide(2026.5);go('fachada',1800);};

/* ---------- Cámara y luz ---------- */
const VIEWS={abside:[[-84,44,-116],[0,19,-6]],fachada:[[-46,27,144],[0,23.5,26]],sur:[[-118,34,-18],[0,18,2]],norte:[[112,40,-50],[0,18,0]],conjunto:[[-124,84,64],[0,8,2]],interior:[[0,3,40],[0,13.5,-6]]};
const VISTAS={abside:'Ábside',fachada:'Fachada',sur:'Sur',norte:'Norte',conjunto:'Conjunto',interior:'Interior'};
const EXTRA={portico:[[-16,11,104],[0,11,54]],museo:[[-64,40,-104],[0,14,-34]],p:[[-150,66,176],[0,43,16]],c:[[-132,46,24],[0,14,2]]};
const SUN={fachada:[-120,125,95],portico:[-110,120,120],p:[-120,125,95],sur:[-150,125,-40],norte:[95,95,-120],conjunto:[-130,130,60],interior:[-160,95,10],c:[-150,130,30]};
let tw=null, view='';
const inside=()=>{const p=cam.position,t=oc.target;return p.y<34&&p.y>1&&year>1969&&U.uClip.value<-99&&Math.abs(p.x)<24&&p.z<47&&p.z>-52&&(Math.abs(p.x)<23)&&Math.hypot(p.x,Math.min(0,p.z+28))<23.5;};
const fit=()=>{const a=cam.aspect;return a<1.25?Math.min(1.7,1.3/Math.max(a,.55)):1;};
function sunTo(n){sun.position.set(...(SUN[n]||[-120,115,-90]));uSun.value.copy(sun.position);shad=true;}
function fly(v,ms,opt={}){ const ft=opt.near?1:fit(), f=Math.min(1,ft), tg=new T.Vector3(...v[1]), p=new T.Vector3(...v[0]).sub(tg).multiplyScalar(f).add(tg); const fov=(opt.fov||38)*(opt.near&&cam.aspect<1?1.22:1)*(ft>f?2*Math.atan(Math.tan(PI*19/180)*ft/f)*180/PI/38:1);
  if(still||!ms){cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(p);oc.target.copy(tg);tw=null;}else tw={p0:cam.position.clone(),t0:oc.target.clone(),p1:p,t1:tg,f0:cam.fov,f1:fov,t:0,ms}; dirty=true; }
function go(n,ms=1500,keep){ const v=VIEWS[n]||EXTRA[n]; if(!keep)auto=false; if(n===view&&keep)return; view=n; sunTo(n); fly(v,ms,{near:n==='interior',fov:n==='interior'?62:38});
  document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n)); }
$('views').innerHTML=Object.keys(VIEWS).map(k=>`<button data-v="${k}" aria-pressed="false">${VISTAS[k]}</button>`).join('');
$('views').onclick=e=>{const b=e.target;if(b.tagName!=='BUTTON')return; if(poi>=0)setPoi(false); if(b.dataset.v==='interior'&&year<1969.7){play(false);glide(2026.5);} go(b.dataset.v);};
oc.addEventListener('change',()=>dirty=true); cv.addEventListener('pointerdown',()=>{auto=false;tw=null;}); cv.addEventListener('wheel',()=>{auto=false;tw=null;},{passive:true});
const press=(id,on)=>$(id).setAttribute('aria-pressed',on), on=id=>$(id).getAttribute('aria-pressed')==='true', tog=(id,f)=>$(id).onclick=()=>{press(id,!on(id));f(on(id));dirty=shad=true;};
let gT=0,nT=0;
tog('bProj',v=>{gT=v?1:0;ghost.visible=true;if(v)go('p');}); tog('bCut',v=>{U.uClip.value=v?0:-999;if(v)go('c');}); tog('bEra',v=>U.uEra.value=v?1:0); tog('bNight',v=>{nT=v?1:0;}); tog('bDim',v=>{dimG.visible=v;if(v&&view!=='p')go('conjunto');});
function setPoi(v){ if(v===(poi>=0))return; press('bPoi',v); if(v){play(false);setYear(2026.5);showPoi(0);}else{poi=-1;caption(HITOS[chap][1],HITOS[chap][2]);marks();} dirty=true; }
function showPoi(i){ poi=i; const p=POI[i]; caption(p[0],p[1]); view=''; sunTo(p[3][0][2]<-60?'':p[3][0][2]>70?'fachada':'sur'); fly(p[3],1700,{near:true,fov:p[4]?62:42}); document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',false)); marks(); }
$('bPoi').onclick=()=>setPoi(poi<0);
$('pins').innerHTML=POI.map((p,i)=>`<button data-i="${i}" aria-label="${p[0]}">${i+1}</button>`).join('')+DIM.map(d=>`<b>${d[0]}</b>`).join('');
$('pins').onclick=e=>{if(e.target.dataset.i)showPoi(+e.target.dataset.i);};
$('bInfo').onclick=()=>$('info').showModal(); $('bClose').onclick=()=>$('info').close();
addEventListener('keydown',e=>{ if(/INPUT|BUTTON|DIALOG/.test(e.target.tagName)||$('info').open)return; if(e.code==='Space'){e.preventDefault();play(!playing);} if(e.key==='ArrowRight')jump(1); if(e.key==='ArrowLeft')jump(-1); });
function night(k){ uNight.value=k; hemi.intensity=.62-.50*k; hemi.color.set(0xcfe4f5).lerp(new T.Color(0x6f86c8),k); sun.intensity=1.5-1.3*k; sun.color.set(0xffe2b4).lerp(new T.Color(0x9db4ff),k); fill.intensity=.3-.22*k; sc.fog.color.set(0xe2e0d2).lerp(new T.Color(0x10142a),k); sc.hills.material.color.copy(lin('#a3b5b4')).lerp(new T.Color(.008,.012,.035),k);
  now.forEach(g=>{if(g.userData.lamp)g.userData.lamp.emissiveIntensity=k*2.2;}); tD.emissiveIntensity=k*.9; }

let vh=0;
function size(){ const w=innerWidth,h=innerHeight,d=$('dock').offsetHeight,ch=Math.max(180,h-d); cv.style.height=ch+'px'; rd.setSize(w,ch,false); cam.aspect=w/ch; cam.updateProjectionMatrix(); vh=ch; dirty=true; }
const ro=new ResizeObserver(size); ro.observe($('dock')); addEventListener('resize',size);
const tv=new T.Vector3(), scr=p=>{tv.set(...p).project(cam);return[(tv.x+1)/2*innerWidth,(1-tv.y)/2*vh,tv.z<1&&Math.abs(tv.x)<1.05&&Math.abs(tv.y)<1.05];};
const topY=()=>innerWidth>760?122:176;
function marks(){ cam.updateMatrixWorld(); const inn=inside(), el=$('tag'), p=scr(HITOS[chap][4]), ok=p[2]&&!inn&&poi<0&&!dimG.visible&&year<2026; el.hidden=!ok; if(ok){const w=el.offsetWidth;el.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,p[0]-w/2))}px,${Math.max(topY(),Math.min(vh-60,p[1]-54))}px)`;}
  const k=$('pins').children; POI.forEach((q,i)=>{const e=k[i],s=scr(q[2]),fc=FACE[i],vis=i===poi||!fc||(cam.position.x-q[2][0])*fc[0]+(cam.position.y-q[2][1])*fc[1]+(cam.position.z-q[2][2])*fc[2]>4,v=poi>=0&&vis&&s[2]&&s[1]>topY()-10&&s[1]<vh-20&&(!!q[4]===inn||i===poi);e.hidden=!v;e.setAttribute('aria-pressed',i===poi);if(v)e.style.transform=`translate(${s[0]-22}px,${s[1]-22}px)`;});
  DIM.forEach((d,i)=>{const e=k[POI.length+i],s=scr([d.mid.x,d.mid.y,d.mid.z]),v=dimG.visible&&s[2]&&(d[3]!==2||gT>0);d.g.visible=d[3]!==2||gT>0;e.hidden=!v;if(v)e.style.transform=`translate(${s[0]-e.offsetWidth/2}px,${s[1]-14}px)`;});
  const a=Math.atan2(oc.target.x-cam.position.x,oc.target.z-cam.position.z); $('north').style.transform=`rotate(${(-(PI/2-.197)+a)*180/PI}deg)`; }
const floor0=()=>{if(cam.position.y<1.7){cam.position.y=1.7;cam.lookAt(oc.target);}};
let pt0=0, sk=0, slow=0, pr=Math.min(devicePixelRatio,2);
function frame(now_){ const raw=(now_-pt0)/1000||0, dt=Math.min(.15,raw); pt0=now_;
  if(playing||tw){ slow=raw>.045&&raw<1?slow+1:Math.max(0,slow-.5); if(slow>14&&pr>.7){slow=0;pr=Math.max(.7,pr*.75);rd.setPixelRatio(pr);size();} } // equipos lentos: menos resolución
  if(playing){ const u=y2u(year)+dt*.0165; setYear(u2y(Math.min(1,u))); if(u>=1){play(false);} }
  if(gl0){ const g=gl0; g.t=Math.min(1,g.t+dt/1.7); const e=g.t*g.t*(3-2*g.t); setYear(g.t>=1?g.y:u2y(g.a+(g.b-g.a)*e)); if(g.t>=1)gl0=null; }
  if(auto&&!tw){ cam.position.sub(oc.target).applyAxisAngle(cam.up,dt*.04).add(oc.target); dirty=true; }
  if(tw){ tw.t=Math.min(1,tw.t+dt*1000/tw.ms); const e=tw.t*tw.t*(3-2*tw.t), d0=tw.p0.clone().sub(tw.t0), d1=tw.p1.clone().sub(tw.t1), l=T.MathUtils.lerp(d0.length(),d1.length(),e); oc.target.lerpVectors(tw.t0,tw.t1,e); // giro alrededor del punto mirado
    const s0=new T.Spherical().setFromVector3(d0), s1=new T.Spherical().setFromVector3(d1); let da=s1.theta-s0.theta; da=((da+PI*3)%(2*PI))-PI; s0.theta+=da*e; s0.phi+=(s1.phi-s0.phi)*e; s0.radius=l; cam.position.setFromSpherical(s0).add(oc.target); cam.fov=tw.f0+(tw.f1-tw.f0)*e; cam.updateProjectionMatrix(); if(tw.t>=1)tw=null; dirty=true; }
  if(Math.abs(gL.opacity-gT*.85)>.004){ const o=still?gT:gL.opacity/.85+(gT-gL.opacity/.85)*.09; gL.opacity=o*.85; gM.opacity=o*.24; ghost.visible=o>.01; dirty=true; }
  if(Math.abs(uNight.value-nT)>.002){ night(still||Math.abs(uNight.value-nT)<.01?nT:uNight.value+(nT-uNight.value)*Math.min(1,dt*3.2)); dirty=true; }
  oc.update(); floor0(); if(dirty) draw(); if(!window.__still) requestAnimationFrame(frame); }
function draw(){ dirty=false; U.uIn.value=inside()?1:U.uClip.value>-99?.5:0; if(shad&&(!(playing||gl0)||++sk%3===0)){rd.shadowMap.needsUpdate=true;shad=false;} marks(); rd.render(sc,cam); }

/* La dirección admite un año (#1914) o una vista (#interior) para enlazar un momento de la obra. */
function abrirEn(clave){
  const y=Number(clave);
  if(y>=1907&&y<=2026){setYear(y===2026?2026.5:y+.85);return HITOS[chap][5];}
  setYear(2026.5); return VIEWS[clave]?clave:'fachada';
}
night(0); size(); cam.position.set(-60,30,150); go(abrirEn(location.hash.slice(1)),0);
$('load').remove(); document.documentElement.dataset.listo='';
addEventListener('hashchange',()=>{play(false);setPoi(false);go(abrirEn(location.hash.slice(1)),1500);});
requestAnimationFrame(frame);
if(window.__still!==undefined)window.__t={setYear,go,draw,cam,oc,sc,rd};
}
