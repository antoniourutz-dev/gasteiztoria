// Luz, materiales y revelado de la imagen. Todo se calcula en el navegador, sin librerías añadidas a Three r147.
THREE.ColorManagement.legacyMode=false;
// Las superficies se ven por las dos caras: el margen de la sombra se aplica hacia quien mira.
THREE.ShaderChunk.shadowmap_vertex=THREE.ShaderChunk.shadowmap_vertex.replace(/(vec3 shadowWorldNormal = [^;]+;)/,'$1\nshadowWorldNormal*=dot(shadowWorldNormal,cameraPosition-worldPosition.xyz)<0.?-1.:1.;');
// iPadOS se presenta como un Mac: el número de dedos sí lo distingue.
const MOVIL=navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<1100;
// Si el dispositivo cerró la página mientras se abría, la siguiente visita empieza con menos detalle.
const memoria={
  leer(k){try{return localStorage.getItem('buesa-'+k)}catch{return null}},
  poner(k,v){try{v===null?localStorage.removeItem('buesa-'+k):localStorage.setItem('buesa-'+k,v)}catch{}}
};
const {pedida}=calidad3d;
const LIGERO=pedida==='baja'||pedida!=='alta'&&memoria.leer('abriendo')==='1';
// La visita empieza en modo rápido. «Más realismo» añade sombras, reflejos y muestras.
let realismo=!LIGERO&&calidad3d.realismo;
const MODOS={
  ligero:{pixeles:1100000,msaa:0,sombra:1024,suelo:1024,reflejo:0,oclusion:false,tomas:1,cerca:9,detalle:0,focos:2,rapido:true},
  rapido:MOVIL?{pixeles:1200000,msaa:2,sombra:1024,suelo:1024,reflejo:.3,oclusion:true,tomas:4,cerca:10,detalle:5,focos:2,rapido:true}:
    {pixeles:2100000,msaa:2,sombra:2048,suelo:2048,reflejo:.3,oclusion:true,tomas:6,cerca:15,detalle:7,focos:2,rapido:true},
  realista:MOVIL?{pixeles:1500000,msaa:2,sombra:1024,suelo:1024,reflejo:.4,oclusion:true,tomas:8,cerca:14,detalle:7.5,focos:2,rapido:false}:
    {pixeles:3000000,msaa:4,sombra:2048,suelo:2048,reflejo:.5,oclusion:true,tomas:pedida==='prueba'?1:24,cerca:34,detalle:15,focos:4,rapido:false}
};
const CALIDAD={...MODOS[LIGERO?'ligero':realismo?'realista':'rapido']};
/* Si el equipo no llega mientras algo se mueve, se quita primero el reflejo, después la sombra de contacto
   y al final se dibuja a menor tamaño. En reposo vuelve la imagen completa. */
const ritmo=calidad3d.ritmo(4),ESCALAS=[1,1,.82,.68,.55];

/* Texturas: ruido repetible y relieves dibujados a partir de una altura. */
function semilla(n){return()=>{n=n*16807%2147483647;return n/2147483647}}
function ruido(size,cells,rnd,octaves=4){
  const out=new Float32Array(size*size);let amp=1,sum=0;
  for(let o=0;o<octaves;o++,cells*=2,amp*=.5){
    if(cells>size)break;
    const g=Float32Array.from({length:cells*cells},rnd);sum+=amp;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size*cells,v=y/size*cells,i=u|0,j=v|0,s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
      const p=(i,j)=>g[j%cells*cells+i%cells];
      out[y*size+x]+=amp*((p(i,j)*(1-a)+p(i+1,j)*a)*(1-b)+(p(i,j+1)*(1-a)+p(i+1,j+1)*a)*b);
    }
  }
  return out.map(v=>v/sum);
}
function mapa(size,paint,srgb=false){
  const data=new Uint8ClampedArray(size*size*4);
  for(let i=0;i<size*size;i++){const c=paint(i%size,i/size|0,i);data[i*4]=c[0];data[i*4+1]=c[1];data[i*4+2]=c[2];data[i*4+3]=255}
  const tex=new THREE.DataTexture(new Uint8Array(data.buffer),size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=MOVIL?4:8;tex.needsUpdate=true;if(srgb)tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function relieve(size,h,k){
  const at=(x,y)=>h[(y+size)%size*size+(x+size)%size];
  return mapa(size,(x,y)=>{
    const a=(at(x-1,y)-at(x+1,y))*k,b=(at(x,y-1)-at(x,y+1))*k,l=Math.hypot(a,b,1);
    return[127.5+127.5*a/l,127.5+127.5*b/l,127.5+127.5/l];
  });
}
const gris=(size,h,lo,hi)=>mapa(size,(x,y,i)=>{const v=255*mix(lo,hi,h[i]);return[v,v,v]},true);
// Cada receta da textura de color, relieve y metros que ocupa una repetición. Se preparan al usarse por primera vez.
const recetas={
  hormigon(){
    const n=256,r=semilla(41),a=ruido(n,5,r,5),b=ruido(n,64,r,2),h=a.map((v,i)=>{
      const x=i%n,y=i/n|0,junta=y%128<2||x<2?.35:0,agujero=Math.hypot(x%64-32,y%64-32)<2.2?.4:0;
      return v*.45+b[i]*.35-junta-agujero;
    });
    return{map:gris(n,a.map((v,i)=>v*.6+b[i]*.25+.1-((i/n|0)%128<2?.25:0)),.72,1.06),normalMap:relieve(n,h,1.3),metros:4.8,roughness:.86};
  },
  grada(){
    // Hormigón de las gradas: visto, claro, con poros y manchas suaves.
    const n=512,r=semilla(37),a=ruido(n,4,r,5),b=ruido(n,64,r,3),c=ruido(n,256,r,1);
    return{map:gris(n,a.map((v,i)=>v*.5+b[i]*.25+c[i]*.25-(b[i]>.7&&c[i]>.6?.3:0)),.68,1.2),normalMap:relieve(n,b.map((v,i)=>v*.5+c[i]*.3),.9),metros:3.1,roughness:.8};
  },
  chapa(){
    const n=256,r=semilla(7),a=ruido(n,6,r,3),h=new Float32Array(n*n).map((_,i)=>{
      const x=i%32;return x<4?x/4:x<12?1:x<16?1-(x-12)/4:0;
    });
    return{map:gris(n,a.map((v,i)=>v*.5+.4+h[i]*.12),.72,1.05),normalMap:relieve(n,h,1.1),metros:2.4,roughness:.42,metalness:.55};
  },
  panel(){
    // Paneles lisos de fachada: juntas finas cada metro y cada seis.
    const n=512,r=semilla(17),a=ruido(n,4,r,4),h=new Float32Array(n*n).map((_,i)=>{
      const x=i%n%85,y=i/n|0;return x<1.5||y<2?0:1;
    });
    return{map:gris(n,a.map((v,i)=>v*.35+.5+h[i]*.16),.7,1.02),normalMap:relieve(n,h,.7),metros:6.2,roughness:.46,metalness:.42};
  },
  corten(){
    const n=256,r=semilla(93),a=ruido(n,6,r,5),b=ruido(n,24,r,3),h=new Float32Array(n*n).map((_,i)=>{
      const x=i%n,y=(i/n|0)%64;return y<3||x%128<2?0:.8+.2*b[i];
    });
    return{map:mapa(n,(x,y,i)=>{const k=(.58+.62*(a[i]*.6+b[i]*.4))*(.55+.45*h[i]);return[250*k,214*k*(.86+.2*a[i]),196*k*(.8+.3*b[i])].map(v=>Math.min(255,v))},true),
      normalMap:relieve(n,h,1.7),metros:3.6,roughness:.78,metalness:.15};
  },
  pavimento(){
    const n=256,r=semilla(5),a=ruido(n,8,r,5),b=ruido(n,90,r,2);
    return{map:gris(n,a.map((v,i)=>v*.4+b[i]*.6),.6,1.15),normalMap:relieve(n,b,1.2),metros:3,roughness:.93};
  },
  tela(){
    const n=128,r=semilla(9),a=ruido(n,64,r,2);
    return{map:gris(n,a,.82,1.05),normalMap:relieve(n,a,1),metros:.5,roughness:.92};
  },
  madera(){
    // Ocho tablas por repetición, con la veta a lo largo.
    const n=512,r=semilla(23),g=ruido(n,16,r,5),f=ruido(n,128,r,2),tone=Array.from({length:32},r),h=new Float32Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const j=y>>6,cut=(j*197)%n,k=(x-cut+n)%n,v=g[(y*7+j*31)%n*n+(x>>4)%n],w=f[y*n+(x>>3)];
      h[y*n+x]=y%64<1||k<1?.12:clamp(.3+tone[j*2+(k>n/2?1:0)]*.3+v*.34+w*.16,0,1);
    }
    return{map:gris(n,h,.55,1.08),normalMap:relieve(n,h,.5),metros:1.6,roughness:.46};
  },
  bloque(){
    // Bloque de hormigón pintado, de 40 × 20 cm.
    const n=256,r=semilla(61),b=ruido(n,64,r,2),h=b.map((v,i)=>{const x=i%n,y=i/n|0,f=y>>6;return (y%64<3||(x+(f%2)*64)%128<3?0:.8)+v*.2});
    return{map:gris(n,h.map((v,i)=>v*.35+.6+b[i]*.08),.62,1.04),normalMap:relieve(n,h,1.5),metros:.8,roughness:.6};
  },
  baldosa(){
    const n=256,r=semilla(67),a=ruido(n,5,r,5),h=new Float32Array(n*n).map((_,i)=>i%n<2||(i/n|0)<2?0:1);
    return{map:gris(n,a.map((v,i)=>.92+v*.07-(1-h[i])*.35),.5,1.02),normalMap:relieve(n,h,.6),metros:.9,roughness:.2,envMapIntensity:.8};
  },
  epoxi(){const n=256,r=semilla(71),a=ruido(n,6,r,5);return{map:gris(n,a.map(v=>.75+v*.3),.6,1.04),metros:5,roughness:.36,envMapIntensity:.7}},
  moqueta(){
    const n=256,r=semilla(73),a=ruido(n,128,r,1),b=ruido(n,6,r,3);
    return{map:gris(n,a.map((v,i)=>v*.55+b[i]*.45),.5,1.3),normalMap:relieve(n,a,1.5),metros:1.1,roughness:.98};
  },
  techo(){
    // Placas de 60 cm sobre perfilería vista.
    const n=256,r=semilla(79),b=ruido(n,100,r,1),h=new Float32Array(n*n).map((_,i)=>i%128<4||(i/n|0)%128<4?0:.7+(b[i]>.72?-.4:0));
    return{map:gris(n,h.map(v=>.7+v*.42),.6,1.02),normalMap:relieve(n,h,.7),metros:1.2,roughness:.9};
  },
  luminaria(){return{metros:1,roughness:.6,emissive:new THREE.Color(0xfff8ec),emissiveIntensity:1.5}},
  liso(){return{metros:1,roughness:.5}},
  acero(){return{metros:1,roughness:.38,metalness:.35}},
  blanco(){return{metros:1,roughness:.7}},
  plastico(){return{metros:1,roughness:.36}},
  butaca(){return{metros:1,roughness:.27,envMapIntensity:1.3}},
  parque(){
    // Tablillas de 6 cm con la testa al tresbolillo; repite cada 2,4 m.
    const n=1024,r=semilla(29),f=ruido(n,256,r,2),g=ruido(n,16,r,3),filas=40,h=new Float32Array(n*n),alto=n/filas;
    const cortes=Array.from({length:filas},()=>{const l=[];let x=r()*.3;while(x<1){l.push([x,r()]);x+=.16+r()*.3}return l});
    for(let y=0;y<n;y++){const j=Math.min(filas-1,y/alto|0),l=cortes[j],canto=y%alto<1;for(let x=0;x<n;x++){
      let k=l.length-1;while(k>=0&&l[k][0]*n>x)k--;const [x0,tono]=k<0?l.at(-1):l[k],junta=canto?.2:k>=0&&x-x0*n<1.4?.3:0;
      h[y*n+x]=.5+(tono-.5)*.42+(f[((y*5+j*37)%n)*n+(x>>4)%n]-.5)*.34+(g[((y*3+j*53)%n)*n+(x>>2)%n]-.5)*.25-junta;
    }}
    return{map:gris(n,h,.84,1.12),metros:2.4};
  },
  cristal(){return{metros:1,roughness:.05,transparent:true,opacity:.12,envMapIntensity:.5}},
  vidrio(){return{metros:1,roughness:.06,metalness:.1,transparent:true,opacity:.34}},
  cristalera(){
    // Vidrio de fachada: refleja el cielo y de noche deja salir la luz interior.
    return{metros:1,roughness:.08,metalness:.62};
  },
  coche(){return{metros:1,roughness:.22,metalness:.45}}
};
const materiales=new Map();
function materia(name){
  if(materiales.has(name))return materiales.get(name);
  const {metros,...rest}=recetas[name]();
  for(const k of ['map','normalMap'])if(rest[k])rest[k].repeat.set(1/metros,1/metros);
  if(LIGERO)delete rest.normalMap;
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,...rest});
  if(rest.normalMap)mat.normalScale.set(.8,.8);
  if(name==='vidrio'||name==='cristal')mat.depthWrite=false;
  materiales.set(name,mat);return mat;
}
// Las pantallas y los focos emiten: su valor pasa de 1 y el revelado los hace brillar.
function emisor(map,fuerza=1.6,extra={}){
  const mat=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,...extra});
  mat.color.setScalar(fuerza);mat.userData.fuerza=fuerza;return mat;
}

const MARCO='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
class Revelado{
  constructor(renderer){
    this.r=renderer;this.w=this.h=0;this.t=0;
    this.ok=renderer.capabilities.isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;
    this.scene=new THREE.Scene();this.scene.add(this.quad);
    renderer.outputEncoding=THREE.LinearEncoding;renderer.toneMapping=THREE.NoToneMapping;
    const pass=(fragmentShader,uniforms,extra={})=>new THREE.ShaderMaterial({vertexShader:MARCO,fragmentShader:'varying vec2 u;\n'+fragmentShader,
      uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),depthTest:false,depthWrite:false,...extra});
    this.ao=pass(`uniform highp sampler2D z;uniform vec2 paso;uniform vec4 lente;uniform float giro,radio;
      float lejos(vec2 p){float d=texture2D(z,p).r;return lente.x*lente.y/(lente.y-d*(lente.y-lente.x));}
      vec3 punto(vec2 p){float d=lejos(p);return vec3((p*2.-1.)*lente.zw*d,-d);}
      vec3 pixel(ivec2 q){q=clamp(q,ivec2(0),textureSize(z,0)-1);float d=texelFetch(z,q,0).r;d=lente.x*lente.y/(lente.y-d*(lente.y-lente.x));return vec3(((vec2(q)+.5)*paso-1.)*lente.zw*d,-d);}
      void main(){
        // Se lee el píxel exacto: entre dos, la profundidad daría normales falsas y rayas en las paredes.
        ivec2 q=ivec2(gl_FragCoord.xy)*2;vec3 p=pixel(q);if(-p.z>lente.y*.9){gl_FragColor=vec4(1.);return;}
        vec2 u=(vec2(q)+.5)*paso*.5;
        vec3 a=pixel(q+ivec2(2,0))-p,b=p-pixel(q-ivec2(2,0)),c=pixel(q+ivec2(0,2))-p,d=p-pixel(q-ivec2(0,2));
        ivec2 fin=textureSize(z,0)-3;if(q.x<2)b=a;if(q.y<2)d=c;if(q.x>fin.x)a=b;if(q.y>fin.y)c=d;
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float s=0.,ang=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+giro);
        float alcance=min(radio/-p.z/lente.w*.5,.16);
        for(int i=0;i<12;i++){
          float k=(float(i)+.5)/12.,g=ang+float(i)*2.39996;
          vec2 o=vec2(cos(g)*lente.w/lente.z,sin(g))*alcance*k;
          vec3 v=punto(u+o)-p;float l=length(v);
          s+=max(0.,dot(v,n)/(l+.001)-.09)*smoothstep(radio*1.6,radio*.35,l);
        }
        gl_FragColor=vec4(vec3(clamp(1.-s/12.*2.5,0.,1.)),1.);
      }`,{z:null,paso:new THREE.Vector2(),lente:new THREE.Vector4(),giro:0,radio:1});
    this.baja=pass(`uniform sampler2D t;uniform vec2 paso;uniform float corte;
      vec3 m(vec2 o){vec3 c=min(texture2D(t,u+o*paso).rgb,vec3(24.));return corte>0.?c*smoothstep(corte,corte*2.2,max(c.r,max(c.g,c.b))):c;}
      void main(){vec3 c=m(vec2(0.))*.25+(m(vec2(1.,1.))+m(vec2(-1.,1.))+m(vec2(1.,-1.))+m(vec2(-1.,-1.)))*.125
        +(m(vec2(2.,0.))+m(vec2(-2.,0.))+m(vec2(0.,2.))+m(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`,{t:null,paso:new THREE.Vector2(),corte:0});
    this.sube=pass(`uniform sampler2D t;uniform vec2 paso;uniform float k;
      vec3 m(float x,float y){return texture2D(t,u+vec2(x,y)*paso).rgb;}
      void main(){gl_FragColor=vec4((m(0.,0.)*4.+(m(1.,0.)+m(-1.,0.)+m(0.,1.)+m(0.,-1.))*2.+m(1.,1.)+m(-1.,1.)+m(1.,-1.)+m(-1.,-1.))/16.*k,1.);}`,
      {t:null,paso:new THREE.Vector2(),k:1},{blending:THREE.AdditiveBlending,transparent:true});
    this.fin=pass(`uniform sampler2D t,o,b;uniform vec2 paso;uniform float exposicion,brillo,hayAO,viveza;
      vec3 aces(vec3 v){
        v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;
        v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);
      }
      void main(){
        vec3 c=texture2D(t,u).rgb;
        if(hayAO>0.){
          float a=0.;for(int i=0;i<9;i++)a+=texture2D(o,u+vec2(float(i%3)-1.,float(i/3)-1.)*paso).r;
          c*=mix(a/9.,1.,smoothstep(1.2,3.5,max(c.r,max(c.g,c.b))));
        }
        c+=texture2D(b,u).rgb*brillo;
        vec2 q=u-.5;c*=1.-.32*dot(q,q);
        c=aces(c*exposicion);c=clamp(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,viveza),0.,1.);
        gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);
      }`,{t:null,o:null,b:null,paso:new THREE.Vector2(),exposicion:1,brillo:.12,hayAO:0,viveza:1});
    this.suma=pass('uniform sampler2D t;uniform float a;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,a);}',{t:null,a:1},{transparent:true});
  }
  target(w,h,type,extra={}){
    return new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type,depthBuffer:false,...extra});
  }
  size(w,h){
    if(!this.ok||w===this.w&&h===this.h)return;
    this.free();this.w=w;this.h=h;const F=THREE.HalfFloatType,B=THREE.UnsignedByteType;
    this.hdr=this.target(w,h,F,{depthBuffer:true,samples:CALIDAD.msaa});
    if(CALIDAD.oclusion){
      this.hdr.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
      this.occ=this.target(w/2,h/2,B);
    }
    this.chain=[];for(let i=1;i<=5;i++)this.chain.push(this.target(w>>i,h>>i,F));
    this.one=this.target(w,h,B);this.sum=CALIDAD.tomas>1?this.target(w,h,F):null;
  }
  free(){for(const t of [this.hdr,this.occ,this.one,this.sum,...this.chain||[]])if(t){t.depthTexture?.dispose();t.dispose()}this.w=0}
  pass(mat,target,values){
    for(const k in values){const v=mat.uniforms[k].value;v&&v.isVector2?v.set(...values[k]):v&&v.isVector4?v.set(...values[k]):mat.uniforms[k].value=values[k]}
    this.quad.material=mat;this.r.setRenderTarget(target);this.r.render(this.scene,this.cam);
  }
  // paint dibuja las escenas en this.hdr. toma es el número de la imagen que se acumula en reposo.
  show(paint,camera,{exposicion=1,brillo=.12,radio=1.1,toma=0,viveza=1.06,contacto=true}={}){
    const r=this.r;
    if(!this.ok){r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=exposicion;r.setRenderTarget(null);paint(null);return}
    paint(this.hdr);
    this.hdr.scissorTest=false;r.autoClear=false;
    const half=Math.tan(camera.fov*Math.PI/360),{w,h}=this,sombra=this.occ&&contacto;
    if(sombra)this.pass(this.ao,this.occ,{z:this.hdr.depthTexture,paso:[2/w,2/h],lente:[camera.near,camera.far,half*camera.aspect,half],giro:toma*.618,radio});
    let from=this.hdr;
    this.chain.forEach((to,i)=>{this.pass(this.baja,to,{t:from.texture,paso:[1/from.width,1/from.height],corte:i?0:1.15});from=to});
    for(let i=this.chain.length-1;i>0;i--)this.pass(this.sube,this.chain[i-1],{t:this.chain[i].texture,paso:[1/this.chain[i].width,1/this.chain[i].height],k:1.15});
    const last={t:this.hdr.texture,b:this.chain[0].texture,o:sombra?this.occ.texture:null,hayAO:sombra?1:0,paso:[2/w,2/h],exposicion,brillo,viveza};
    if(!this.sum){this.pass(this.fin,null,last);r.autoClear=true;return}
    this.pass(this.fin,this.one,last);
    this.pass(this.suma,this.sum,{t:this.one.texture,a:1/(toma+1)});
    this.pass(this.suma,null,{t:this.sum.texture,a:1});
    r.autoClear=true;
  }
}

/* El parqué barnizado refleja la escena: se dibuja del revés, a menor tamaño, y se desenfoca. */
class Espejo{
  constructor(){
    this.cam=new THREE.PerspectiveCamera();this.matrix=new THREE.Matrix4();this.tex={value:null};this.on={value:0};
    this.plane=new THREE.Vector4();this.q=new THREE.Vector4();
  }
  material(mat){
    const veta=recetas.parque().map;veta.anisotropy=16;mat.addEventListener('dispose',()=>veta.dispose());
    mat.onBeforeCompile=s=>{
      s.uniforms.veta={value:veta};
      s.uniforms.espejo=this.tex;s.uniforms.matriz={value:this.matrix};s.uniforms.hay=this.on;
      s.vertexShader='uniform mat4 matriz;varying vec4 vE;varying vec2 vP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xz;vE=matriz*modelMatrix*vec4(transformed,1.);');
      s.fragmentShader='uniform sampler2D espejo,veta;uniform float hay;varying vec4 vE;varying vec2 vP;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=texture2D(veta,vP/2.4).rgb;').replace('#include <output_fragment>',`
        if(hay>0.){
          vec2 q=vE.xy/vE.w;float f=.035+.75*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
          vec3 r=textureLod(espejo,q,1.2).rgb*.45+textureLod(espejo,q,2.6).rgb*.35+textureLod(espejo,q+vec2(0.,.006),4.).rgb*.2;
          outgoingLight=outgoingLight*(1.-f*.7)+min(r,vec3(5.))*f;
        }
        #include <output_fragment>`);
    };
    return mat;
  }
  draw(renderer,scene,camera,w,h,hide){
    if(!CALIDAD.reflejo||camera.position.y<.05){this.on.value=0;return}
    const tw=Math.round(w*CALIDAD.reflejo),th=Math.round(h*CALIDAD.reflejo);
    if(!this.rt||this.rt.width!==tw||this.rt.height!==th){
      this.rt?.dispose();
      this.rt=new THREE.WebGLRenderTarget(tw,th,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
      this.tex.value=this.rt.texture;
    }
    // Cámara simétrica respecto al suelo.
    const c=this.cam,dir=new THREE.Vector3();camera.getWorldDirection(dir);
    c.position.set(camera.position.x,-camera.position.y,camera.position.z);
    c.up.set(0,1,0).applyQuaternion(camera.quaternion);c.up.y*=-1;
    c.lookAt(c.position.x+dir.x,c.position.y-dir.y,c.position.z+dir.z);
    c.updateMatrixWorld();c.projectionMatrix.copy(camera.projectionMatrix);
    this.matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // El plano cercano se inclina hasta el suelo para no dibujar lo que hay debajo.
    const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-.02).applyMatrix4(c.matrixWorldInverse),p=c.projectionMatrix.elements;
    this.plane.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);
    this.q.set((Math.sign(this.plane.x)+p[8])/p[0],(Math.sign(this.plane.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
    this.plane.multiplyScalar(2/this.plane.dot(this.q));
    p[2]=this.plane.x;p[6]=this.plane.y;p[10]=this.plane.z+1;p[14]=this.plane.w;
    this.on.value=0;const was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);
    renderer.setRenderTarget(this.rt);renderer.clear();renderer.render(scene,c);
    hide.forEach((o,i)=>o.visible=was[i]);this.on.value=1;
  }
}
const espejo=new Espejo();

/* Cielo con nubes y montes. La dirección del sol coincide con las sombras de los vuelos, casi al mediodía. */
const MOMENTOS={
  dia:{sol:[-197,47],color:0xfff1de,fuerza:2.5,cielo:.62,alto:0x2f69b8,bajo:0xc9dbe8,nube:.52,exposicion:1.05,noche:0},
  tarde:{sol:[-292,9],color:0xffb98a,fuerza:2.9,cielo:.8,alto:0x3a66a6,bajo:0xeec6a6,nube:.5,exposicion:1.08,noche:.35},
  noche:{sol:[-150,38],color:0x9db8ff,fuerza:.42,cielo:.34,alto:0x0b1631,bajo:0x2b3c63,nube:.42,exposicion:1.95,noche:1}
};
function rumbo(a,h){a*=Math.PI/180;h*=Math.PI/180;return new THREE.Vector3(-sin(a)*cos(h),sin(h),cos(a)*cos(h)*-1)}
const cielo=new THREE.Mesh(new THREE.SphereGeometry(4200,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
  uniforms:{alto:{value:new THREE.Color()},bajo:{value:new THREE.Color()},sol:{value:new THREE.Vector3()},tono:{value:new THREE.Color()},nube:{value:.5},noche:{value:0},foto:{value:null},hay:{value:0},vuelta:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 alto,bajo,sol,tono;uniform float nube,noche,hay,vuelta;uniform sampler2D foto;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){
      vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(bajo,alto,pow(y,.42));float s=max(dot(v,sol),0.);
      c+=tono*(pow(s,8.)*.22+pow(s,2600.)*7.)*(1.-noche*.75);
      if(hay>0.){
        // Nubes fotografiadas, las mismas de Mendizorrotza, giradas hasta que su sol cae donde el de la escena.
        float e=degrees(asin(clamp(v.y,-1.,1.)));vec2 q=vec2(fract(atan(v.x,-v.z)/6.28318+vuelta),clamp((e+4.9)/94.9,.052,1.));
        vec3 f=pow(texture2D(foto,q).rgb,vec3(2.2));float k=smoothstep(.16,.62,f.r)*smoothstep(-1.,7.,e);
        if(noche<.1)c=mix(c,f*1.32,smoothstep(-2.,5.,e));
        else c=mix(c,(mix(bajo,vec3(1.),.35*(1.-noche))*(.35+f.r)+tono*(.1+.5*pow(s,4.)))*(1.-noche*.88),k*.85);
      }else if(v.y>.015){
        vec2 p=v.xz/(v.y+.16)*1.15+vec2(3.1,8.7);float q=fbm(p),k=smoothstep(nube,nube+.27,q)*smoothstep(.015,.14,v.y);
        float luz=clamp(.62+(q-fbm(p+sol.xz*.17))*3.2,.3,1.25);
        c=mix(c,(mix(bajo,vec3(1.),.62*(1.-noche))*luz+tono*.14*pow(s,3.))*(1.-noche*.86),k*.86);
      }
      if(noche>.7)c+=step(.9975,h(floor(v.xz/(v.y+.4)*420.)))*.5*y;
      gl_FragColor=vec4(c,1.);
    }`}));
cielo.frustumCulled=false;cielo.renderOrder=-2;
// La foto se comparte con el modelo de Mendizorrotza: las dos se publican en la misma carpeta.
function cargarCielo(luz,listo){
  const poner=(img,flip)=>{
    const t=new THREE.Texture(img);t.flipY=flip;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;t.onUpdate=()=>{img.close?.();t.onUpdate=null};
    const u=cielo.material.uniforms;u.foto.value=t;u.hay.value=1;luz.env.forEach(e=>e.dispose());luz.env.clear();listo();
  };
  const url=document.documentElement.dataset.recursos+'materia/cielo-tarde.webp';
  fetch(url).then(r=>r.blob()).then(b=>createImageBitmap(b,{resizeWidth:MOVIL||LIGERO?2048:4096,resizeHeight:MOVIL||LIGERO?540:1080,imageOrientation:'flipY'})).then(i=>poner(i,false))
    .catch(()=>new THREE.ImageLoader().loadAsync(url).then(i=>poner(i,true))).catch(()=>{});
}
class Iluminacion{
  constructor(renderer){
    this.r=renderer;this.pm=new THREE.PMREMGenerator(renderer);this.env=new Map();
    this.sun=new THREE.DirectionalLight();this.sky=new THREE.HemisphereLight();
    this.sun.castShadow=true;this.sun.shadow.mapSize.setScalar(CALIDAD.sombra*(MOVIL?1:2));
    Object.assign(this.sun.shadow.camera,{near:1,far:700,left:-150,right:150,top:150,bottom:-150});
    this.sun.shadow.normalBias=.35;this.sun.shadow.bias=-.0004;
    this.out=new THREE.Group();this.out.add(this.sun,this.sun.target,this.sky);
    this.inn=new THREE.Group();this.spots=[];
    for(let i=0;i<4;i++){
      const s=new THREE.SpotLight(0xf4f7ff,1,0,.72,.75);s.castShadow=i<CALIDAD.focos;
      s.shadow.mapSize.setScalar(CALIDAD.sombra);s.shadow.camera.near=6;s.shadow.camera.far=80;s.shadow.normalBias=.04;s.shadow.bias=-.0006;s.shadow.radius=3;
      this.spots.push(s);this.inn.add(s,s.target);
    }
    this.fill=new THREE.HemisphereLight();this.inn.add(this.fill);
    this.color=[new THREE.PointLight(0x2a55ff,0,75,1.6),new THREE.PointLight(0xe01640,0,75,1.6)];
    this.color[0].position.set(-30,15,0);this.color[1].position.set(30,15,0);this.inn.add(...this.color);
  }
  // Al cambiar de modo cambian los focos con sombra y el tamaño de sus mapas.
  ajustar(){
    this.spots.forEach((s,i)=>{s.castShadow=i<CALIDAD.focos;s.shadow.mapSize.setScalar(CALIDAD.sombra);s.shadow.map?.dispose();s.shadow.map=null});
  }
  exterior(name){
    const e=MOMENTOS[name],dir=rumbo(...e.sol).applyAxisAngle(new THREE.Vector3(0,1,0),GIRO),u=cielo.material.uniforms;
    this.dir=dir;this.sun.color.setHex(e.color);this.sun.intensity=e.fuerza;
    this.sky.color.setHex(e.bajo);this.sky.groundColor.setHex(name==='noche'?0x141311:0x77705f);this.sky.intensity=e.cielo;
    u.alto.value.setHex(e.alto);u.bajo.value.setHex(e.bajo);u.sol.value.copy(dir);u.tono.value.setHex(e.color);u.nube.value=e.nube;u.noche.value=e.noche;
    u.vuelta.value=.594-atan(dir.x,-dir.z)/TAU; // el sol de la foto está en el 59 % del ancho
    if(!this.env.has(name)){
      const s=new THREE.Scene(),floor=new THREE.Mesh(new THREE.CircleGeometry(3500,24),new THREE.MeshBasicMaterial({color:new THREE.Color(0x8d8a7d).multiplyScalar(name==='noche'?.02:.55)}));
      floor.rotation.x=-Math.PI/2;floor.position.y=-12;s.add(cielo,floor);
      this.env.set(name,this.pm.fromScene(s,.01,1,9000).texture);floor.geometry.dispose();floor.material.dispose();
    }
    return e;
  }
  aim(sx,sz,jitter=[0,0]){
    this.sun.target.position.set(sx,0,sz);
    this.sun.position.copy(this.dir).multiplyScalar(320);
    this.sun.position.x+=sx+jitter[0]*2.6;this.sun.position.z+=sz+jitter[1]*2.6;this.sun.target.updateMatrixWorld();
  }
  interior(name,high,jitter=[0,0]){
    const show=name==='show',calma=name==='calma';
    this.spots.forEach((s,i)=>{
      // En reposo, cada toma pone los focos en otro punto de la pasarela: sumadas, la luz llega de todo el anillo.
      const a=TAU*(i+.5+(show?0:jitter[0]*.96))/4+.32,r=high*(1.02+(show?0:jitter[1]*.42));
      s.distance=0;s.decay=1;s.shadow.camera.near=6;s.shadow.camera.far=80;s.shadow.bias=-.0006;s.shadow.normalBias=.04;s.target.position.set(0,0,0);s.target.updateMatrixWorld();
      s.position.fromArray(polar(r,a,high));if(show){s.position.x+=jitter[0]*1.4;s.position.z+=jitter[1]*1.4}
      s.angle=show?.36:Math.min(1.05,.62*27/high*.9);s.penumbra=show?.35:.85;
      s.color.setHex(show?(i%2?0xbfd0ff:0xffffff):calma?0xffe9cf:0xf6f8ff);s.intensity=show?.55:calma?.3:.4;
    });
    this.fill.color.setHex(show?0x24346e:0xe6ebf5);this.fill.groundColor.setHex(show?0x120a1c:0x6e5f55);this.fill.intensity=show?.1:calma?.6:1.05;
    this.color.forEach((p,i)=>{p.intensity=show?1.5:0;p.color.setHex(i?0xe01640:0x2a55ff);p.position.set(i?30:-30,15,0);p.distance=75;p.decay=1.6});
    return{exposicion:show?1.4:calma?1.2:1.42,brillo:show?.24:.13};
  }
  // Alumbrado de las salas: acompañan a quien camina las luminarias más cercanas.
  salas(m,at,cerradas,jitter=[0,0]){
    const near=m.luces.map(l=>({l,d:Math.hypot(l.p[0]-at.x,(l.p[1]-at.y)*2,l.p[2]-at.z)})).sort((a,b)=>a.d-b.d),far=near[6]?.d||30;
    const set=(o,n,k)=>{if(!n){o.intensity=0;return}o.position.fromArray(n.l.p);o.color.setHex(n.l.color);o.intensity=k*n.l.k*clamp((far-n.d)/3.2+.12,0,1)};
    if(cerradas){
      this.spots.forEach((s,i)=>{
        set(s,near[i],1.5);s.position.x+=jitter[0]*.5;s.position.z+=jitter[1]*.5;
        s.target.position.set(s.position.x,0,s.position.z+.01);s.target.updateMatrixWorld();s.angle=1.32;s.penumbra=.9;s.distance=15;s.decay=1.1;
        s.shadow.camera.near=.4;s.shadow.camera.far=16;s.shadow.bias=-.003;s.shadow.normalBias=.1;
      });
      this.fill.color.setHex(0xf2f1ec);this.fill.groundColor.setHex(0x8f867a);this.fill.intensity=.62;
    }
    this.color.forEach((p,i)=>{set(p,near[cerradas?i+4:i],cerradas?.9:1.1);p.distance=13;p.decay=1.2});
    return near.slice(0,6).map(n=>m.luces.indexOf(n.l)).join('.');
  }
  // Reflejos del propio pabellón: se fotografía una vez, desde el centro, con sus focos y su marcador.
  room(m,name,at=[0,7,0]){
    m.envs||(m.envs=new Map());
    if(!m.envs.has(name)){
      const was=m.scene.environment;m.scene.environment=null;m.root.position.set(-at[0],-at[1],-at[2]);for(const g of [this.inn,this.out])g.position.copy(m.root.position);m.root.updateMatrixWorld(true);
      const rt=this.pm.fromScene(m.scene,.012,.2,140);m.envs.set(name,rt.texture);m.assets.add(rt);
      m.root.position.set(0,0,0);for(const g of [this.inn,this.out])g.position.set(0,0,0);m.root.updateMatrixWorld(true);m.scene.environment=was;
    }
    return m.envs.get(name);
  }
}
