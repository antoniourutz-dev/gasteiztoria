// Materiales fotográficos de la ciudad dibujada: un juego de capas (piel.py), el campo (paisaje.py) y los árboles (arboleda.py).
// Todo entra por uniformes compartidos: mientras las imágenes llegan, cada material se ve con su tono medio.
import * as T from 'three'
export const CAPA={teja:0,muro:1,sillar:2,cal:3,madera:4,paja:5,adoquin:6,tierra:7,prado:8,rastrojo:9,barro:10,ladrillo:11},CAPAS=12
const pico=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t}
const pila=(datos,n)=>{const t=new T.DataArrayTexture(datos,n,n,CAPAS);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const plana=(r,g,b)=>{const a=new Uint8Array(CAPAS*4);for(let i=0;i<CAPAS*4;i+=4)a.set([r,g,b,255],i);return pila(a,1)}
const azaroso=()=>{let s=1;const t=new T.Data3DTexture(Uint8Array.from({length:64**3},()=>(s=Math.imul(s,1103515245)+12345>>>0)>>>16),64,64,64);t.format=T.RedFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
export const piel={
  ruido:{value:azaroso()},
  pielColor:{value:plana(128,128,128)},pielRelieve:{value:plana(128,128,128)},
  paisaje:{value:pico(128,128,84)},vega:{value:pico(128,128,84)},
  arbolColor:{value:pico(120,150,80)},arbolCorte:{value:pico(0,0,0)},arbolNormal:{value:pico(128,160,0)},
  // Revelado de película, bruma (inicio, densidad, altura) y color del aire hacia el sol y a la contra.
  // Al moverse la vista, `prisa` pide los materiales con el detalle que tendrían algo más lejos.
  pelicula:{value:0},prisa:{value:0},exposicion:{value:1},bruma:{value:new T.Vector3(1e6,1e-6,0)},aire:{value:new T.Color()},aireSol:{value:new T.Color()},solDir:{value:new T.Vector3(0,1,0)}
}
const traer=async(base,n)=>{const r=await fetch(base+'piel/'+n+'.webp');if(!r.ok)throw Error(n+' '+r.status);return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})}
const lamina=(renderer,im,k={})=>{const t=new T.Texture(im);t.flipY=false;t.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());t.onUpdate=()=>{im.close?.();t.onUpdate=null};Object.assign(t,k);t.needsUpdate=true;return t}
// El campo de cada época: el de antes de la concentración parcelaria, el de 1991 o el de hoy. Se piden al llegar a ellas.
const campos=new Map(),liso=piel.paisaje.value
export function campoDe(n,renderer,base,movil,aviso){
  const pide=(id,k)=>{
    if(!campos.has(id)){campos.set(id,liso);traer(base,id+(movil?'-m':'')).then(i=>{campos.set(id,lamina(renderer,i,k));aviso()}).catch(e=>console.error(e))}
    return campos.get(id)
  }
  const espejo={wrapS:T.MirroredRepeatWrapping,wrapT:T.MirroredRepeatWrapping}
  piel.paisaje.value=pide(n>13?'campo-2025':n>11?'campo-1991':'paisaje',espejo)
  if(n<12)piel.vega.value=pide('vega')
}
let pedida=null
export function vestir(renderer,base,movil,aviso){
  return pedida??=(async()=>{
    const s=movil?'-m':'',imagen=n=>traer(base,n),lisa=(im,k)=>lamina(renderer,im,k)
    // Las capas pasan por un lienzo: es la única forma de llenar una textura apilada con una imagen en todos los navegadores.
    const capas=async n=>{
      const im=await imagen(n+s),c=document.createElement('canvas');c.width=im.width;c.height=im.height
      const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);im.close()
      const d=x.getImageData(0,0,c.width,c.height).data,w=c.width;c.width=c.height=1
      const t=pila(new Uint8Array(d.buffer),w);t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};return t
    }
    const poner=(n,t)=>{piel[n].value.dispose();piel[n].value=t;aviso()}
    await Promise.all([
      imagen('arboles'+s).then(i=>poner('arbolColor',lisa(i))),imagen('arboles-t'+s).then(i=>poner('arbolCorte',lisa(i))),imagen('arboles-n'+s).then(i=>poner('arbolNormal',lisa(i))),
      capas('color').then(t=>poner('pielColor',t)),...(movil?[]:[capas('relieve').then(t=>poner('pielRelieve',t))])])
  })().catch(e=>console.error(e))
}

// Aire y revelado, comunes a todo lo que se dibuja.
export const AIRE_PARS=`
uniform float pelicula, exposicion, prisa; uniform vec3 bruma, aire, aireSol, solDir;
vec3 revelar(vec3 c){
  c*=exposicion;
  vec3 a=c*(2.51*c+.03),b=c*(2.43*c+.59)+.14;return clamp(a/b,0.,1.);
}
vec3 conAire(vec3 c,vec3 p){
  vec3 rayo=p-cameraPosition;float d=length(rayo);rayo/=d;
  // La bruma se posa en el valle: cuanto más bajo va el rayo, más aire atraviesa.
  float espesor=max(0.,d-bruma.x)*bruma.y*exp(-max(0.,.5*(p.y+cameraPosition.y)-60.)*.00042);
  float k=1.-exp(-espesor-espesor*espesor*.35);
  float hacia=pow(max(0.,dot(rayo,solDir)),5.);
  c*=mix(vec3(1.),vec3(.97,.985,1.),k);
  return mix(c,mix(aire,aireSol,hacia),k);
}
`
// Al moverse la vista, la sombra se lee en cuatro puntos en vez de en dieciséis.
export const conPrisa=s=>s.replace('#include <shadowmap_pars_fragment>',T.ShaderChunk.shadowmap_pars_fragment.replace('uv -= f * texelSize;',`uv -= f * texelSize;
if(prisa>.1)shadow=mix(mix(texture2DCompare(shadowMap,uv,shadowCoord.z),texture2DCompare(shadowMap,uv+vec2(dx,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,uv+vec2(0.,dy),shadowCoord.z),texture2DCompare(shadowMap,uv+texelSize,shadowCoord.z),f.x),f.y);else`))
// El aire y el revelado se aplican en luz lineal, antes de pasar a los valores de la pantalla. La niebla antigua, después.
export const REVELADO='if(pelicula>.5)gl_FragColor.rgb=revelar(conAire(gl_FragColor.rgb,vMundo));'
export const NIEBLA=`
#ifdef USE_FOG
if(pelicula<.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#endif
`

// Lectura de una capa. `q` va en metros sobre los ejes T y B de la cara; `k`, repeticiones por metro.
export const PIEL_PARS=`
uniform highp sampler2DArray pielColor, pielRelieve;
vec3 ejeT=vec3(1.,0.,0.), ejeB=vec3(0.,0.,1.); vec2 bulto=vec2(0.); float surco=1., grueso=0., paso_=0.;
// grueso: los metros que abarca cada punto de la pantalla: de lejos la foto del material ya no se distingue y no se lee.
vec3 capa(float i,vec2 q,vec2 gx,vec2 gy,float k,float fuerza){
  bulto=vec2(0.);surco=1.;
  float w=smoothstep(1.4,.8,grueso);if(w<.01)return vec3(1.);
  // Una sola lectura al nivel de detalle medio de los dos sentidos: en un material sin dibujo basta, y es lo que menos cuesta.
  float lod=paso_+log2(k*float(textureSize(pielColor,0).x));vec3 c=textureLod(pielColor,vec3(q*k,i),lod).rgb;
  #ifndef LIGERO
  fuerza*=smoothstep(.36,.18,grueso);
  if(fuerza>.01){vec3 n=textureLod(pielRelieve,vec3(q*k,i),lod).rgb;bulto=(n.xy*2.-1.)*fuerza;surco=mix(1.,.62+.76*n.z,min(1.,fuerza));}
  #endif
  return mix(vec3(1.),4.*c*c,w);
}
float gris(vec3 c){return dot(c,vec3(.3,.59,.11));}
`

// Suelo de las épocas dibujadas. La traza (calle, solar, huerta, agua) llega pintada desde arriba en dos recuadros.
export const CAMPO_PARS=`
uniform sampler2D paisaje, vega, trazaC, trazaL, sombraC, monte; uniform vec3 marcoC, marcoL; uniform vec4 siglo_;
`
export const CAMPO=`
{
  vec2 p=vMundo.xz,m=(aMetro*vec3(p,1.)).xy,gx=dx.xz,gy=dy.xz;
  vec2 q=(m-vec2(-2048.,-2304.))/4096.,o=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(0.),vec2(.05),1.-q);
  // Solo se lee lo que se va a ver: el campo lejano o el de cerca, y el recuadro de la traza que toca.
  mat2 aM=mat2(aMetro);vec2 mx=aM*gx,my=aM*gy;float ve_=siglo_.z>.5?0.:o.x*o.y;vec3 c=vec3(0.);
  if(ve_<.99)c=textureGrad(paisaje,(m-vec2(-16384.,-9216.))/vec2(24576.,20480.),mx/vec2(24576.,20480.),my/vec2(24576.,20480.)).rgb;
  if(ve_>.01)c=mix(c,textureGrad(vega,q,mx/4096.,my/4096.).rgb,ve_);
  c=siglo_.z>.5?pow(c,vec3(2.2)):pow(c,vec3(2.4));c=mix(vec3(gris(c)),c,.96);
  // Lo que cada época tenía de monte y de pasto: las suertes de labor se fueron abriendo.
  vec2 s=texture2D(monte,p/12000.+.5).rg;
  float n1=grano(vec3(p*.021,3.)),n2=grano(vec3(p*.09,5.)),n3=grano(vec3(p*.41,8.));
  float hay=1.-siglo_.z,bosque=hay*smoothstep(.34,.62,s.r+(n1-.5)*.36+(n2-.5)*.2),pasto=hay*smoothstep(.36,.6,s.g+(n1-.5)*.3+(n2-.5)*.26);
  float l=mix(gris(c),.15,.45);
  vec3 dehesa=mix(vec3(.100,.130,.036),vec3(.176,.166,.060),smoothstep(.25,.8,n1*.6+n2*.4))*(.60+2.3*l)*(.84+.32*n3);
  c=mix(c,dehesa,pasto*.86);
  c=mix(c,mix(vec3(.056,.066,.026),vec3(.098,.092,.040),n2)*(.75+.5*n3),bosque*.92);
  float verde=smoothstep(-.012,.03,c.g-c.r*1.02),pardo=smoothstep(.014,-.02,c.g-c.r*.92)*(1.-verde);
  // De cerca, hierba, rastrojo y terrones; dos tamaños de cada foto para que no se repita a la vista.
  float cerca=smoothstep(1.25,.25,fino);
  if(cerca>.01){
    vec2 r=vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6),rx=vec2(gx.x*.8+gx.y*.6,gx.y*.8-gx.x*.6),ry=vec2(gy.x*.8+gy.y*.6,gy.y*.8-gy.x*.6);
    vec3 a=vec3(1.),b=a,e=a;vec2 b0=vec2(0.),b1=b0,b2=b0;float corta=.5*smoothstep(.55,.35,grueso);
    if(verde>.03){a=capa(8.,r,rx,ry,.031,1.);b0=bulto*.6;if(corta>.01){a=mix(a,capa(8.,p,gx,gy,.135,1.),corta);b0+=bulto*.6;}}
    if(verde<.97&&pardo<.97){b=capa(9.,r,rx,ry,.027,1.);b1=bulto;if(corta>.01)b=mix(b,capa(9.,p,gx,gy,.11,1.),corta);}
    if(pardo>.03){e=capa(10.,p,gx,gy,.12,1.);b2=bulto;}
    vec3 d=mix(mix(b,a,verde),e*.7+.3,pardo);
    c*=mix(vec3(1.),d*mix(vec3(1.),vec3(1.05,1.,.9),verde),cerca*.9);bulto=mix(mix(b1,b0,verde),b2,pardo)*cerca*.8;
    // Surcos de la labor, en el sentido de cada suerte.
    vec2 suerte=floor(m/vec2(96.,71.)+.4*vec2(n1,grano(vec3(p*.017,11.))));float giro=azar(vec3(suerte,4.))*3.14159;
    float onda=sin(dot(m,vec2(cos(giro),sin(giro)))*4.4);
    c*=1.+.11*onda*(1.-pasto)*(1.-bosque)*smoothstep(.55,.12,fino);
  }
  // Traza de la época.
  vec2 u=(p-marcoC.xy)/(2.*marcoC.z)+.5,v=(p-marcoL.xy)/(2.*marcoL.z)+.5;u.y=1.-u.y;v.y=1.-v.y;
  vec2 b=abs(u-.5);float centro=1.-smoothstep(.47,.495,max(b.x,b.y));
  vec4 t=vec4(0.),ancha=vec4(0.);
  if(centro<.99){vec2 e=.5/marcoL.zz*vec2(1.,-1.);t=textureLod(trazaL,v,paso_+log2(e.x*float(textureSize(trazaL,0).x)));ancha=textureLod(trazaL,v,2.);}
  if(centro>.01){vec2 e=.5/marcoC.zz*vec2(1.,-1.);t=mix(t,textureLod(trazaC,u,paso_+log2(e.x*float(textureSize(trazaC,0).x))),centro);ancha=mix(ancha,textureLod(trazaC,u,3.5),centro);}
  vec2 casas=centro>0.?vec2(textureLod(sombraC,u,1.).r,textureLod(sombraC,u,3.6).r)*centro:vec2(0.);
  // Tierra pisada junto a las casas y dentro de la cerca, con yerba donde no pasa nadie.
  float solar=max(t.g*.72,smoothstep(.03,.30,casas.y)*step(.5,siglo_.x+.5))+(n2-.5)*.55+(n3-.5)*.18;
  solar=smoothstep(.26,.62,solar)*step(.002,t.g+casas.y);
  vec3 tierra=mix(vec3(.236,.168,.098),vec3(.345,.262,.165),smoothstep(.2,.8,n1*.45+n3*.55));
  vec3 finaT=vec3(1.);if(fino<1.2&&max(solar,t.r-.15)>.01){vec2 antes=bulto;finaT=mix(vec3(1.),grueso<.5?capa(7.,p,gx,gy,.21,.7)*.6+.4*capa(10.,p,gx,gy,.09,.7):capa(10.,p,gx,gy,.09,.7),smoothstep(1.2,.25,fino));bulto=mix(antes,bulto,max(solar,min(1.,t.r)));}
  tierra*=finaT;c=mix(c,tierra,solar*.93);
  // Huertas: bancales estrechos, cada uno con lo suyo.
  float huerta=smoothstep(.35,.65,t.b)*(1.-solar*.6);
  if(huerta>.01){
    float g=floor(grano(vec3(floor(p/46.),2.))*4.)*.4+.12;vec2 h=vec2(p.x*cos(g)+p.y*sin(g),p.y*cos(g)-p.x*sin(g));
    vec2 z=h/vec2(3.1,11.5);z.y+=.37*azar(vec3(floor(z.x),1.,1.));vec2 zf=fract(z),zw=vec2(fino)/vec2(3.1,11.5);
    float w=azar(vec3(floor(z),6.));vec3 k=w<.3?vec3(.115,.175,.045):w<.55?vec3(.175,.225,.062):w<.74?vec3(.245,.180,.105):w<.9?vec3(.090,.140,.045):vec3(.27,.245,.09);
    float fila=.78+.34*smoothstep(-.3,.6,sin(h.y*6.2832/.85))*smoothstep(.45,.1,fino);
    vec2 bordeH=smoothstep(vec2(.02)-zw,vec2(.13,.04)+zw,zf)*smoothstep(vec2(.02)-zw,vec2(.13,.04)+zw,1.-zf);
    k=mix(vec3(.20,.155,.095),k*fila*(.8+.4*n3),mix(.72,bordeH.x*bordeH.y,smoothstep(1.6,.5,fino)));
    c=mix(c,k,huerta*.94);
  }
  // Caminos y calles: barro seco con rodadas y, cuando la villa los empedró, canto rodado.
  float via=smoothstep(.30,.68,t.r+(n3-.5)*.22);
  if(via>.01){
    vec3 k=mix(vec3(.420,.325,.205),vec3(.335,.252,.155),n2)*(.9+.2*n3)*finaT;
    float pisado=smoothstep(.35,.95,ancha.r);k*=mix(.80,1.06,pisado);
    float piedra=siglo_.y*smoothstep(.10,.32,casas.y+t.g*.6);
    if(piedra>.01){vec3 a=vec3(1.);if(fino<.9)a=mix(vec3(1.),capa(6.,p,gx,gy,.29,.9),smoothstep(.9,.16,fino));k=mix(k,vec3(.255,.216,.165)*(.82+.36*n2)*a,piedra);}
    c=mix(c,k,via*mix(.80,.97,siglo_.x));
  }
  // Pie de los muros: menos cielo y más humedad.
  c*=1.-.50*smoothstep(.10,.85,casas.x)-.20*smoothstep(.05,.7,casas.y);
  // Agua, con su orilla de barro y juncos.
  float orilla=smoothstep(.03,.30,ancha.a+(n3-.5)*.10+(n2-.5)*.08),agua=smoothstep(.42,.60,t.a+(n3-.5)*.10);
  c=mix(c,mix(vec3(.085,.115,.035),vec3(.170,.135,.085),smoothstep(.35,.62,n2))*(.8+.4*n3),orilla*.88);
  if(agua>.01){
    vec3 ve=normalize(cameraPosition-vMundo);float fr=.03+.97*pow(1.-max(0.,ve.y),5.);
    float ola=mix(.5,grano(vec3(p*vec2(1.3,.8),4.)),smoothstep(.8,.15,fino)),hondo=smoothstep(.5,1.,t.a);
    vec3 k=mix(vec3(.060,.066,.040),vec3(.026,.042,.036),hondo)*(.8+.4*ola);
    k+=mix(vec3(gris(aire)),aire,.25)*(fr*.8+.055)*(.75+.5*ola);
    float br=pow(max(0.,dot(normalize(vec3((ola-.5)*.5,1.,(n3-.5)*.5)),normalize(ve+solDir))),60.);k+=aireSol*br*.4;
    c=mix(c,k,agua);bulto*=1.-agua;
  }
  ejeT=vec3(1.,0.,0.);ejeB=vec3(0.,0.,-1.);
  tono=c;
}
`

// Cubiertas, muros y casas. `cara` = metros a lo largo, plantas desde el suelo, largo del muro y ficha (tipo, plantas y azar).
export const CASA_PARS=`
#ifdef CASAS
varying vec4 vCara;
#endif
float raya(float d,float ancho,float px){return clamp((ancho-d)/px+.5,0.,1.);}
vec3 cubierta(vec3 base,vec3 P,vec3 gx,vec3 gy,float fino){
  vec3 n=normalize(cross(gx,gy));if(n.y<0.)n=-n;
  vec3 T=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-5,0.,0.)),S=cross(n,T);
  vec2 q=vec2(dot(P,T),-dot(P,S)),qx=vec2(dot(gx,T),-dot(gx,S)),qy=vec2(dot(gy,T),-dot(gy,S));
  ejeT=T;ejeB=S;
  float s=0.,cumbre=0.;
  #ifdef CASAS
  s=floor(floor(vCara.w+.5)/256.)/128.;
  cumbre=1.-smoothstep(.16,.30,(1.-vCara.y)*vCara.z);
  #endif
  float a=grano(vec3(q*vec2(1.1,.34),s*50.)),b=grano(vec3(q*vec2(.31,.17),s*70.+4.)),e=grano(P*.045);
  float cerca=smoothstep(1.5,.12,fino);
  vec3 c;
  if(tipo==3.){
    float viva=(base.r-min(base.g,base.b))/max(base.r,.01);base=mix(base,gris(base)*vec3(1.60,.88,.55),.60+.38*smoothstep(.72,.92,viva));
    // Teja árabe: canales a lo largo de la caída, hiladas, líquenes y tejas repuestas.
    c=base*mix(vec3(1.),capa(0.,q,qx,qy,.165,1.),mix(.42,1.,cerca));
    float canal=.5+.5*cos(q.x*6.2832/.42);c*=1.+(canal-.5)*.34*smoothstep(.42,.12,fino);
    c=mix(c,vec3(gris(c))*vec3(1.13,1.06,.84),smoothstep(.52,.82,a*.55+b*.45)*.62);
    c*=mix(.70,1.16,b)*(.90+.2*e);
    c=mix(c,base*vec3(1.22,1.02,.86),smoothstep(.72,.80,grano(vec3(q*vec2(.16,.22),s*90.+9.)))*.5);
  }else if(tipo==9.){
    c=base*mix(vec3(1.),capa(5.,q,qx,qy,.30,.9),mix(.5,1.,cerca));
    c=mix(c,vec3(.115,.125,.050),smoothstep(.56,.86,b*.6+a*.4)*.62);
    c*=mix(.70,1.14,a);
  }else{
    // Tablilla de roble, agrisada por la lluvia.
    float h=q.y/.42,f=floor(h),x=q.x/.24+.5*mod(f,2.);
    c=base*mix(vec3(1.),capa(4.,q.yx,qx.yx,qy.yx,.38,.6),cerca);
    c*=mix(1.,(.74+.40*azar(vec3(floor(x),f,s*9.)))*(.66+.34*smoothstep(0.,.25,1.-fract(h))),smoothstep(.36,.10,fino));
    c*=mix(.74,1.15,b);
  }
  c=mix(vec3(gris(c)),c,.9);
  #ifdef CASAS
  c=mix(c,(tipo==3.?base*vec3(1.14,1.1,1.05):base*vec3(.62,.58,.5))*(.8+.3*a),cumbre*smoothstep(1.4,.3,fino));
  #endif
  return c;
}
vec3 muro_(vec3 base,float i,vec3 P,vec3 gx,vec3 gy,float k,float fuerza,float cerca){
  vec3 n=normalize(cross(gx,gy)),T=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));
  if(abs(n.y)>.7){T=vec3(1.,0.,0.);ejeT=T;ejeB=vec3(0.,0.,-1.);return base*mix(vec3(1.),capa(i,P.xz,gx.xz,gy.xz,k,fuerza),cerca);}
  ejeT=T;ejeB=vec3(0.,1.,0.);
  return base*mix(vec3(1.),capa(i,vec2(dot(P,T),-P.y),vec2(dot(gx,T),-gx.y),vec2(dot(gy,T),-gy.y),k,fuerza),cerca);
}
#ifdef CASAS
// Una fachada sin fotografía: entramado, mampostería, cal o sillar según la ficha. Los huecos son de ambiente.
vec3 casa(vec3 base,vec3 P,vec3 gx,vec3 gy,float fino){
  float ficha=floor(vCara.w+.5),estilo=mod(ficha,16.),pisos=max(1.,mod(floor(ficha/16.),16.)),s=floor(ficha/256.)/128.;
  float dv=abs(dFdx(vCara.y))+abs(dFdy(vCara.y)),hp=clamp((abs(gx.y)+abs(gy.y))/max(dv,1e-5),1.8,6.),L=max(vCara.z,.5);
  vec2 q=vec2(vCara.x,vCara.y*hp);float alto=pisos*hp,px=max(fino*.8,.012);
  float a=grano(vec3(q*vec2(.55,.35),s*61.)),b=grano(vec3(q*vec2(2.1,.7),s*37.+3.)),cerca=smoothstep(1.,.08,fino);
  float bajo=step(q.y,hp);
  vec3 piedra=muro_(mix(vec3(.330,.285,.215),vec3(.400,.350,.265),fract(s*5.3)),1.,P,gx,gy,.30,1.,mix(.55,1.,cerca));vec2 b1=bulto;float s1=surco;
  vec3 cal=muro_(base,3.,P,gx,gy,.27,.45,.8);vec2 b2=bulto;float s2=surco;
  cal*=mix(vec3(1.06,1.05,1.02),vec3(.80,.74,.64),smoothstep(.45,.85,a*.6+b*.4));
  // Escurridos de lluvia y desconchones por los que asoma la mampostería.
  float roto=smoothstep(.70,.78,grano(vec3(q*vec2(.8,1.1),s*19.))+.16*smoothstep(1.4,.1,q.y));
  vec3 c=mix(cal,piedra,roto*step(.35,fract(s*3.7)));vec2 bu=mix(b2,b1,roto);float su=mix(s2,s1,roto);
  float ancho=estilo<1.5?3.5:estilo<2.5?2.5:estilo<3.5?2.9:estilo<4.5?3.2:3.6;
  float n=max(1.,floor(L/ancho+.35)),paso=L/n;
  vec2 cel=vec2(q.x/paso,vCara.y),i=floor(cel),f=vec2((fract(cel.x)-.5)*paso,(fract(cel.y)-.5)*hp);
  float h=azar(vec3(i,floor(s*128.)*.37+1.)),fuera=step(alto,q.y);
  float puerta=step(i.y,.5)*step(0.,i.y)*step(abs(i.x-floor(fract(s*7.1)*n)),.1);
  if(estilo<1.5||estilo>3.5&&estilo<4.5&&s<.4){c=piedra*mix(vec3(1.),base*2.1,.35);bu=b1;su=s1;}
  if(estilo>4.5){c=muro_(base,2.,P,gx,gy,.42,.8,mix(.6,1.,cerca));bu=bulto;su=surco;}
  if(estilo>1.5&&estilo<2.5){
    // Planta baja de piedra y, encima, pies derechos, carreras y tornapuntas con el paño encalado o de ladrillo.
    vec3 pano=c;
    if(fract(s*11.3)>.62){pano=muro_(vec3(.300,.150,.092),11.,P,gx,gy,.5,.7,cerca)*(.8+.4*a);bu=bulto;su=surco;}
    vec3 roble=muro_(mix(vec3(.105,.072,.045),vec3(.19,.15,.105),fract(s*17.)),4.,P,gx,gy,.5,.6,cerca);
    float viga=min(abs(f.y+hp*.5),abs(hp*.5-f.y)),pie=paso*.5-abs(f.x),medio=abs(abs(f.x)-paso*.22);
    float palo=max(raya(viga,.15,px),raya(pie,.10,px));
    float cruz=step(.60,h)*step(h,.86);palo=max(palo,cruz*raya(abs(f.y-(f.x)*hp/paso*(h>.73?1.:-1.))*.72,.085,px));
    palo=max(palo,(1.-cruz)*raya(medio,.075,px));
    float arriba=step(hp,q.y);
    c=mix(piedra,mix(pano,roble,palo),arriba);if(arriba<.5){bu=b1;su=s1;}else bu*=1.-palo;
    c=mix(c,roble,raya(abs(q.y-hp),.20,px));
  }
  // Huecos.
  float hay=(1.-fuera)*step(0.,q.y+.4)*max(puerta,step(estilo<1.5?.42:estilo<2.5?.34:.10,h))*step(L*.0+1.6,L);
  if(estilo>1.5&&estilo<2.5&&h>.60&&h<.86&&i.y>.5)hay=0.;
  if(estilo<4.5&&i.y<.5&&puerta<.5)hay*=step(.45,h);
  vec2 m=puerta>.5?vec2(min(.85,paso*.36),min(1.2,hp*.44)):estilo<1.5?vec2(.30,.42):estilo<2.5?vec2(.40,.52):estilo<3.5?vec2(.48,.80):vec2(.42,.70);
  if(estilo>2.5&&i.y>.5&&estilo<4.5)m.y=min(hp*.38,.95);
  float cy=puerta>.5?-hp*.5+m.y:estilo>2.5&&estilo<4.5&&i.y>.5?-hp*.06:.12;
  vec2 e=vec2(abs(f.x),abs(f.y-cy))-m;float d=max(e.x,e.y),detalle=smoothstep(1.5,.55,fino);
  if(hay>.5){
    float vano=raya(d,0.,px),marco=raya(d,estilo<2.5&&estilo>1.5?.10:.17,px);
    vec3 jamba=estilo<2.5&&estilo>1.5?vec3(.12,.085,.055):mix(vec3(.46,.40,.31),base*1.12,.4);
    c=mix(c,jamba*(.85+.3*b),marco*detalle);
    // Contraventana de madera, cristal pequeño o sombra del interior, con la sombra del dintel arriba.
    vec3 hoja=mix(vec3(.150,.105,.066),estilo>2.5?mix(vec3(.10,.15,.11),vec3(.16,.10,.075),step(.5,fract(s*23.))):vec3(.21,.165,.115),fract(h*13.))*(.7+.5*grano(vec3(f.x*24.,f.y*1.6,h*9.)));
    float cerrada=puerta>.5?step(.25,h):step(.58,fract(h*7.7))*step(estilo,3.5);
    vec3 dentro=mix(vec3(.022,.020,.018),aire*.22,estilo>2.5&&puerta<.5?.55*smoothstep(-m.y,m.y,f.y-cy):.12);
    if(estilo>2.5&&puerta<.5)dentro=mix(dentro,vec3(.44,.40,.33),raya(min(abs(f.x),abs(abs(f.y-cy)-m.y*.34)),.025,px));
    vec3 k=mix(dentro,hoja,cerrada);k*=mix(.38,1.,smoothstep(.0,.38,cy+m.y-f.y));
    c=mix(c,k,vano*detalle);bu*=1.-vano;su=mix(su,1.,vano);hueco=vano*detalle;luzHueco=hueco*step(h,.62)*(1.-cerrada*.8);
    // Repisa y churretón.
    c*=1.-.28*detalle*step(puerta,.5)*raya(abs(f.x),m.x+.1,px)*smoothstep(cy-m.y-1.,cy-m.y,f.y)*step(f.y,cy-m.y)*b;
    if(estilo>2.5&&estilo<3.5&&i.y>.5&&h>.45){
      // Balcón: losa, barandilla y su sombra.
      float by=f.y-(cy-m.y),bx=raya(abs(f.x),m.x+.38,px);
      c=mix(c,vec3(.05,.05,.052),bx*max(raya(abs(by-.92),.03,px),raya(abs(by-.45),.45,px)*(.30+.45*raya(abs(fract(f.x/.13)-.5)*.13,.014,px)))*detalle);
      c=mix(c,vec3(.50,.45,.36),bx*raya(abs(by+.03),.07,px)*detalle);c*=1.-.45*detalle*bx*step(by,-.1)*smoothstep(-.9,-.1,by);
    }
  }
  // Lejos queda el tono medio.
  c*=1.-(1.-detalle)*(1.-fuera)*(estilo>2.5?.17:.13);
  if(estilo>2.5&&estilo<4.5){
    // Esquinales y cornisa de piedra.
    float esq=min(q.x,L-q.x),fila=floor(q.y/.38);
    c=mix(c,piedra*1.18,raya(esq,.30+.20*mod(fila,2.),px)*step(4.,L)*(1.-fuera)*.9);
    c=mix(c,vec3(.45,.39,.30),raya(abs(q.y-alto+.18),.16,px)*.8);
  }
  float zoc=smoothstep(1.3,.2,q.y+b*.6);c=mix(c,c*vec3(.66,.61,.52),zoc);
  c*=mix(.52,1.,smoothstep(-.1,1.15,q.y))*mix(1.,mix(.46,1.,smoothstep(.08,.95,alto-q.y)),1.-fuera);
  bulto=bu;surco=su;return c*mix(.93,1.07,fract(s*41.));
}
#endif
`
export {T}
