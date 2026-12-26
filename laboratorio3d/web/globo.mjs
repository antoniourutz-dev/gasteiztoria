// Vuelo en globo sobre la ciudad de cualquier época: cámara libre, cielo, nubes, aves y la propia barquilla.
// El globo es un mirador, no un hecho de esas fechas: el primer vuelo tripulado fue en París en 1783.
import {T,uniformes} from './nucleo.mjs'

const CIELO=`
uniform vec3 alto; uniform vec3 bajo; uniform vec3 sol; uniform vec3 tinte; uniform float dia; uniform float t;
varying vec3 vDir;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ruido(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
void main(){
  vec3 d=normalize(vDir);float y=max(d.y,0.);
  vec3 c=mix(bajo,alto,1.-pow(1.-y,3.2));
  float s=max(dot(d,sol),0.);
  c+=tinte*(pow(s,5.)*.16+pow(s,48.)*.34)*dia;
  c+=tinte*smoothstep(.99985,.99994,s)*3.*step(-.02,sol.y);
  // Cirros altos, muy tenues.
  if(d.y>.02){
    vec2 q=d.xz/(d.y+.12)*1.7+t*vec2(.0016,.0007);
    float v=smoothstep(.5,.95,fbm(q*vec2(1.,2.6)))*smoothstep(.02,.22,d.y);
    c=mix(c,mix(bajo*1.05,vec3(1.),.55*dia+.05),v*.5*(.25+.75*dia));
  }
  // Estrellas cuando ya no queda luz.
  vec3 g=floor(d*210.);float e=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);
  c+=vec3(.9,.95,1.)*step(.9982,e)*(1.-dia)*smoothstep(.02,.3,d.y)*.8;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

function lienzo(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const t=new T.CanvasTexture(c);draw(c.getContext('2d'),w,h,t);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
// Azar repetible: el mismo cielo en cada visita.
const azar=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4217)

const mimbre=()=>lienzo(256,256,(x,w,h)=>{
  x.fillStyle='#4a2f18';x.fillRect(0,0,w,h)
  for(let r=0;r<16;r++)for(let c=0;c<8;c++){
    const u=c*32+(r%2)*16-8,v=r*16,k=.8+azar()*.4,g=x.createLinearGradient(0,v,0,v+16)
    g.addColorStop(0,`rgb(${96*k|0},${62*k|0},${32*k|0})`);g.addColorStop(.4,`rgb(${196*k|0},${142*k|0},${84*k|0})`);g.addColorStop(1,`rgb(${84*k|0},${52*k|0},${27*k|0})`)
    x.fillStyle=g;for(const o of[u,u-256,u+256]){x.beginPath();x.ellipse(o+12,v+8,15,6.4,0,0,7);x.fill()}
  }
  for(let c=0;c<8;c++){x.fillStyle='#2c1a0c66';x.fillRect(c*32+27,0,3,h)}
})
const tela=()=>lienzo(1024,512,(x,w,h,t)=>{
  // Dieciséis gajos crudos y verdes con una faja dorada, los colores de la web.
  for(let i=0;i<16;i++){
    const u=i*w/16;x.fillStyle=i%2?'#e9dfc4':'#24493f';x.fillRect(u,0,w/16+1,h)
    const g=x.createLinearGradient(u,0,u+w/16,0);g.addColorStop(0,'#0000004d');g.addColorStop(.16,'#ffffff12');g.addColorStop(.84,'#0000000d');g.addColorStop(1,'#00000057')
    x.fillStyle=g;x.fillRect(u,0,w/16+1,h)
  }
  x.fillStyle='#c9974a';x.fillRect(0,h*.44,w,h*.13);x.fillStyle='#9b3f22';x.fillRect(0,h*.425,w,h*.018);x.fillRect(0,h*.567,w,h*.018)
  x.strokeStyle='#0000001f';for(let v=0;v<h;v+=34){x.beginPath();x.moveTo(0,v);x.lineTo(w,v);x.stroke()}
  // El logotipo de la web, dos veces alrededor de la faja; llega un instante después que la tela.
  const l=new Image(270,50);l.src='/logo.svg'
  l.decode().then(()=>{for(let i=0;i<2;i++)x.drawImage(l,w*(i+.5)/2-137,h*.4545,274,51);t.needsUpdate=true},()=>{})
})
const vapor=()=>lienzo(256,256,(x,w)=>{
  const im=x.createImageData(w,w),n=24,g=Array.from({length:n*n},azar)
  const r=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=(p,o)=>g[((j+o)%n+n)%n*n+((i+p)%n+n)%n],s=t=>t*t*(3-2*t)
    return (q(0,0)*(1-s(a))+q(1,0)*s(a))*(1-s(b))+(q(0,1)*(1-s(a))+q(1,1)*s(a))*s(b)}
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const u=i/w*2-1,v=j/w*2-1,d=Math.hypot(u,v*1.15)
    let f=0,a=.55,k=5;for(let o=0;o<4;o++){f+=a*r(i/w*k+o*7,j/w*k+o*3);a*=.5;k*=2.1}
    const m=Math.max(0,Math.min(1,(1-d)*1.75+(f-.55)*1.5)),l=238-36*Math.max(0,v+.15)+14*f
    im.data.set([l,l+2,l+5,255*m*m*(3-2*m)],(j*w+i)*4)
  }
  x.putImageData(im,0,0)
})

export function globo(world,suelo){
  const {renderer,scene}=world,fuera=new T.Group();fuera.visible=false;scene.add(fuera)
  const uni={alto:{value:new T.Color()},bajo:{value:new T.Color()},sol:{value:world.direction},tinte:{value:new T.Color()},dia:{value:1},t:{value:0}}
  const cielo=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({uniforms:uni,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:'varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:CIELO}))
  cielo.frustumCulled=false;cielo.renderOrder=-10;fuera.add(cielo)

  // Cúmulos a 900-1500 m sobre la ciudad.
  const humo=vapor(),nubes=new T.Group(),copo=new T.SpriteMaterial({map:humo,transparent:true,depthWrite:false,fog:true,opacity:.86})
  for(let i=0;i<26;i++){
    const a=i*2.39996,r=1500+7600*Math.sqrt((i+.5)/26),x=Math.cos(a)*r,z=Math.sin(a)*r,y=950+azar()*520,big=260+azar()*420
    for(let k=0;k<7;k++){
      const s=new T.Sprite(copo),w=big*(.55+azar()*.75)
      s.position.set(x+(azar()-.5)*big*1.9,y+(azar()-.35)*big*.34,z+(azar()-.5)*big*1.1);s.scale.set(w*1.7,w*.86,1)
      s.userData.x=s.position.x;nubes.add(s)
    }
  }
  fuera.add(nubes)

  // Aves planeando en círculo: cigüeñas junto a las torres y buitres, más altos, hacia los montes.
  const ala=new T.BufferGeometry()
  ala.setAttribute('position',new T.Float32BufferAttribute([0,0,-.34,1,.0,-.1,0,0,.3, 0,0,-.34,0,0,.3,-1,0,-.1, 0,.03,-.62,.09,0,0,-.09,0,0, -.09,0,.1,.09,0,.1,0,.0,.52],3))
  const bandada=Array.from({length:16},(_,i)=>{
    const alto=i>9,m=new T.Mesh(ala,new T.MeshBasicMaterial({color:alto?0x3a3028:i%3?0xd8d4c8:0x4c463f,side:T.DoubleSide}))
    m.scale.setScalar(alto?1.35:1.05)
    m.userData={c:alto?[700-i*230,1500+i*160]:[[-9,-262],[-9,-262],[9,-150]][i%3],r:alto?150+i*22:26+i*7,h:alto?330+i*24:66+i*6,v:(i%2?1:-1)*(alto?.07:.19+i*.012),f:i*1.7}
    fuera.add(m);return m
  })

  // La barquilla va en otra escena: se dibuja encima, con su propio plano cercano.
  const dentro=new T.Scene(),ojo=new T.PerspectiveCamera(60,1,.04,90),nave=new T.Group();dentro.add(nave)
  const luz=new T.DirectionalLight(0xfff0d8,2.6),amb=new T.HemisphereLight(0xdfeaff,0x8a765c,1.5),fuego=new T.PointLight(0xffa64a,0,14,1.6)
  dentro.add(luz,luz.target,amb);fuego.position.set(0,2.5,0);nave.add(fuego)
  const trama=mimbre(),cuero=new T.MeshLambertMaterial({color:0x5a321b}),cuerda=new T.MeshLambertMaterial({color:0xb79a69}),metal=new T.MeshLambertMaterial({color:0x9a9184})
  const L=.86,A=.68,alto=1.12
  const pared=(w,x,z,g)=>{
    const t=trama.clone();t.repeat.set(w*2.6,alto*2.6);t.needsUpdate=true
    const m=new T.Mesh(new T.PlaneGeometry(w,alto),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));m.position.set(x,alto/2,z);m.rotation.y=g;nave.add(m)
  }
  pared(2*L,0,-A,0);pared(2*L,0,A,0);pared(2*A,-L,0,Math.PI/2);pared(2*A,L,0,Math.PI/2)
  const tubo=(a,b,r,mat)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),m=new T.Mesh(new T.CylinderGeometry(r,r,p.distanceTo(q),10),mat)
    m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());nave.add(m);return m
  }
  for(const s of[-1,1]){tubo([-L,alto,s*A],[L,alto,s*A],.052,cuero);tubo([s*L,alto,-A],[s*L,alto,A],.052,cuero)}
  for(const x of[-1,1])for(const z of[-1,1]){
    const b=new T.Mesh(new T.SphereGeometry(.055,12,8),cuero);b.position.set(x*L,alto,z*A);nave.add(b)
    tubo([x*L,alto,z*A],[x*.36,2.36,z*.36],.013,cuero);tubo([x*.36,2.36,z*.36],[x*1.75,5.1,z*1.75],.008,cuerda)
    tubo([x*L*.96,.1,z*A*.96],[x*L*.96,alto,z*A*.96],.02,cuerda)
  }
  for(const s of[-1,1]){tubo([-.36,2.36,s*.36],[.36,2.36,s*.36],.02,metal);tubo([s*.36,2.36,-.36],[s*.36,2.36,.36],.02,metal)}
  const quemador=new T.Mesh(new T.CylinderGeometry(.15,.11,.3,18,1,true),metal);quemador.position.y=2.4;metal.side=T.DoubleSide;nave.add(quemador)
  const saco=new T.MeshLambertMaterial({color:0xb59a6a})
  for(const [x,z]of[[-.5,-A-.1],[.45,-A-.1],[L+.1,.2],[-L-.1,-.2],[.1,A+.1]]){const s=new T.Mesh(new T.SphereGeometry(.1,10,8),saco);s.scale.y=1.5;s.position.set(x,.5,z);nave.add(s)}
  // Envolvente: 17 m de diámetro y 21 de alto, abierta por la boca.
  const perfil=[];for(let i=0;i<=26;i++){const u=i/26,a=u*Math.PI*.86;perfil.push(new T.Vector2(i===26?1.75:Math.max(.02,8.6*Math.sin(a)**(a>1.57?1.18:1)),15.6+9.8*Math.cos(a)-(u>.8?(u-.8)*7:0)))}
  const seda=tela();seda.flipY=false;seda.wrapT=T.ClampToEdgeWrapping
  const manto=new T.MeshLambertMaterial({map:seda,side:T.DoubleSide,emissive:0xffffff,emissiveMap:seda,emissiveIntensity:.22})
  const bolsa=new T.Mesh(new T.LatheGeometry(perfil,48),manto);nave.add(bolsa)
  const llamas=[0,1,2].map(i=>{
    const m=new T.Mesh(new T.ConeGeometry(.12-.03*i,1.5-.3*i,14,1,true),new T.MeshBasicMaterial({color:[0xff7a1f,0xffb347,0xfff1c2][i],transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
    m.position.y=3.2-.15*i;nave.add(m);return m
  })
  // Desde fuera, una copia ligera de la nave para verla volar.
  const copia=nave.clone();copia.traverse(o=>{if(o.isLight)o.visible=false;o.castShadow=o.isMesh&&!llamas.some(l=>l.material===o.material)});fuera.add(copia)
  let on=false
  return {
    get activo(){return on},
    // Se llama antes de cada imagen con la posición del globo y la mirada.
    ver(v,camera,span){
      if(on&&!v)scene.fog.color.copy(world.cielo.papel)
      on=!!v;fuera.visible=on;uniformes.vuelo.value=+on
      if(!on)return
      const {cielo:c}=world,t=v.t
      scene.fog.color.copy(c.bajo)
      uni.alto.value.copy(c.alto);uni.bajo.value.copy(c.bajo);uni.tinte.value.copy(c.tinte);uni.dia.value=c.dia;uni.t.value=t
      copo.color.copy(c.bajo).lerp(new T.Color(1,1,1),.35+.4*c.dia).multiplyScalar(.28+.74*c.dia)
      for(const s of nubes.children){let x=s.userData.x+t*2.2;s.position.x=((x+10500)%21000+21000)%21000-10500}
      for(const m of bandada){
        const u=m.userData,a=u.f+t*u.v,x=u.c[0]+Math.cos(a)*u.r,z=u.c[1]+Math.sin(a)*u.r
        m.position.set(x,suelo(u.c[0],u.c[1])+u.h+Math.sin(t*.3+u.f)*4,z)
        m.rotation.set(0,-a+(u.v>0?Math.PI:0),(u.v>0?-1:1)*.3);m.scale.y=m.scale.x*(1+Math.max(0,Math.sin(t*.21+u.f)-.7)*14*Math.sin(t*9+u.f))
        m.visible=c.dia>.25
      }
      copia.visible=!!v.fuera
      copia.position.set(v.x,v.y-1.6,v.z);copia.rotation.set(v.cabeceo,v.giroNave,v.balanceo,'YXZ')
    },
    // Segunda pasada: barquilla, cuerdas, quemador y envolvente vistos desde dentro.
    barquilla(v,camera){
      if(!v||v.fuera)return
      const c=world.cielo,asoma=Math.min(1,Math.max(0,(-v.alza-.14)/.62)),k=asoma*asoma*(3-2*asoma)
      ojo.fov=camera.fov;ojo.aspect=camera.aspect;ojo.updateProjectionMatrix()
      nave.rotation.set(v.cabeceo,v.giroNave,v.balanceo,'YXZ')
      // Al mirar abajo uno se asoma por encima del borde, hasta donde da la barquilla.
      const dx=Math.sin(v.giro),dz=-Math.cos(v.giro),q=v.giro+v.giroNave,m=1/Math.max(Math.abs(Math.sin(q))/L,Math.abs(Math.cos(q))/A)
      ojo.position.set(dx*m*(1.16*k),1.62+.12*k,dz*m*(1.16*k))
      ojo.rotation.set(v.alza,-v.giro,0,'YXZ')
      luz.position.copy(world.direction).multiplyScalar(20);luz.color.copy(c.tinte).lerp(new T.Color(1,1,1),.4);luz.intensity=2.7*c.dia*Math.max(0,Math.min(1,world.direction.y*8))
      amb.intensity=.28+1.5*c.dia;manto.emissiveIntensity=.07+.2*c.dia+v.llama*(.95-.55*c.dia)
      const f=v.llama*(.82+.18*Math.sin(v.t*47)*Math.sin(v.t*31))
      fuego.intensity=f*(16-9*c.dia)
      llamas.forEach((l,i)=>{l.visible=f>.02;l.scale.set(.6+.5*f,f*(1+.1*Math.sin(v.t*(38+i*9))),.6+.5*f);l.position.y=2.55+.72*f-.1*i;l.material.opacity=.34+.3*f})
      renderer.autoClear=false;renderer.clearDepth();const s=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false
      renderer.render(dentro,ojo);renderer.shadowMap.enabled=s;renderer.autoClear=true
    }
  }
}
