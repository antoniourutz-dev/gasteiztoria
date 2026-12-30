// El Casco Viejo y Santa María, siglo a siglo. Un solo juego de vértices con fecha: mover la línea de tiempo
// cambia un número en la GPU, sin rehacer geometría ni descargar nada.
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {T,anotar,arboles,escenario,leer,malla,mallas,materia,movil,sombraVida,uniformes} from './nucleo.mjs'
import {color} from './color.mjs'
import {campoDe,piel,vestir} from './piel.mjs'
import {aAtlas,matriz} from './marco.mjs'
import {ground,preparar} from './epocas.mjs'
import {situar,medir,SUELO} from './santamaria.mjs'
import {relieve} from './relieve.mjs'
export {situar}

const HUECO=new Set(['655f58','947866','50463f'].map(h=>h.match(/../g).map(a=>Math.round((parseInt(a,16)/255)**2.2*255)).join()))
const suave=t=>t*t*(3-2*t)

export async function casco(canvas,{base,paseo,lineas,fotos,cambio}){
  const world=escenario(canvas,{soles:2,fov:36}),{renderer,scene,camera}=world
  piel.pelicula.value=1
  const [grid,relief,datos]=await Promise.all([leer(paseo,'assets/h.bin').then(b=>new Uint16Array(b)),leer(base,'relieve.bin').then(relieve),leer(base,'casco.json','json')])
  const FECHAS=datos.singulares // [empieza, termina]. La torre de San Vicente se separa por posición.
  preparar({grid,relief,catastro:{},streetBlocks:{},G:{B:[],R:[]}})
  const altura=(x,z)=>ground(...aAtlas(x,z))
  const worker=new Worker(base+'obrador-casco.js')
  const data=await new Promise((resolve,reject)=>{
    worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message||'obrador'))
    worker.postMessage({grid,relief,datos,...lineas})
  })
  worker.terminate()

  const vista={foto:{value:null},fotoCentro:{value:null},marcoCentro:{value:new T.Vector4(.28,.33,.4,.4)},fotoK:{value:0},tinte:{value:null},tinteK:{value:0},nivel:{value:new T.Matrix3()}}
  const vacia=new T.DataTexture(new Uint8Array([150,150,130,255]),1,1);vacia.needsUpdate=true;vista.foto.value=vista.fotoCentro.value=vista.tinte.value=vacia
  {
    // Del encuadre métrico a la fotografía, que está en el del atlas.
    const m=new T.Matrix4().fromArray(matriz).elements
    uniformes.aFoto.value.set(m[0]/9300,m[8]/9300,.48+m[12]/9300,m[2]/9040,m[10]/9040,.53+m[14]/9040,0,0,1)
  }
  const suelo=new T.BufferGeometry()
  suelo.setAttribute('position',new T.BufferAttribute(data.suelo.pos,3));suelo.setAttribute('color',new T.BufferAttribute(data.suelo.colores,4,true))
  suelo.setAttribute('urbe',new T.BufferAttribute(data.suelo.urbe,1));suelo.setIndex(new T.BufferAttribute(data.suelo.index,1));suelo.computeVertexNormals()
  // El campo de alrededor es el del vuelo de 1956, con el monte y el pasto que quedaban en cada siglo.
  const nada=new T.DataTexture(new Uint8Array(4),1,1);nada.needsUpdate=true
  const monte=new T.DataTexture(new Uint8Array(2),1,1,T.RGFormat);monte.needsUpdate=true
  const lejano={value:new T.Vector3(0,0,3000)},campoSuelo={trazaC:{value:nada},trazaL:{value:nada},sombraC:{value:nada},monte:{value:monte},marcoC:lejano,marcoL:lejano,siglo_:{value:new T.Vector4(0,0,0,0)}}
  const terreno=new T.Mesh(suelo,materia({terreno:true,foto:vista,campo:campoSuelo}));terreno.receiveShadow=true;scene.add(terreno)

  const comun=materia({vida:true}),sombra=sombraVida(),lotes={}
  const poner=(name,lote,mat=comun,depth=sombra)=>{const m=malla(lote,mat);m.customDepthMaterial=depth;m.name=name;scene.add(m);return lotes[name]=m}
  const {lots,rangos,fichas}=data
  poner('santa',lots.santa,materia({vida:true,corte:true}),sombraVida(true))
  for(const k of ['antes','medido','lejos','defensa'])poner(k,lots[k])
  poner('suelo',lots.suelo,materia({vida:true,extra:{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}})).castShadow=false
  const campo=arboles(data.campo),plantado=arboles(data.plantado);scene.add(campo,plantado)

  // Singulares: la malla ya publicada, a la que se le ponen fechas.
  mallas(base,'tiles/hitos.bin').then(list=>{
    for(const m of list){
      const d=FECHAS[m.name];if(!d)continue
      if(m.geometry.index)m.geometry=m.geometry.toNonIndexed()
      const a=anotar(m,(col,pos)=>{
        // La malla de origen lleva color lineal: se pasa a sRGB, como el resto de esta escena.
        for(let j=0;j<col.length;j+=4){const h=HUECO.has(col[j]+','+col[j+1]+','+col[j+2]);for(let k=0;k<3;k++)col[j+k]=Math.round((col[j+k]/255)**(1/2.2)*255);col[j+3]=(h?6:col[j]>150&&col[j+1]<100?3:0)|16}
      }),n=a.pos.length/3
      a.vida=new Uint16Array(n*4);a.cota=new Int16Array(n*2)
      let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){lo=Math.min(lo,a.pos[i*3+1]);hi=Math.max(hi,a.pos[i*3+1])}
      for(let i=0;i<n;i+=3){
        let f=d;const x=(a.pos[i*3]+a.pos[i*3+3]+a.pos[i*3+6])/3,z=(a.pos[i*3+2]+a.pos[i*3+5]+a.pos[i*3+8])/3
        if(m.name==='vicente'&&Math.hypot(x-80,z+134)<7.2)f=[1865,1872]
        for(let k=i;k<i+3;k++){a.vida.set([f[0]*10,f[1]*10,60000,0],k*4);a.cota.set([lo*10,hi*10+2],k*2)}
      }
      poner(m.name,a)
    }
    pintar(true)
  }).catch(console.error)

  // Fotografías aéreas en el terreno desde 1932.
  const VUELOS=[[1932,10],[1957,11],[1977,12],[1991,13],[2025,14]],imagenes=new Map()
  function imagen(n){
    if(!imagenes.has(n)){
      imagenes.set(n,null)
      fotos(n).then(layers=>{
        const cut=(u,v,w,h)=>{const c=document.createElement('canvas');c.width=c.height=movil?1024:2048;const x=c.getContext('2d'),k=c.width;x.setTransform(k/w,0,0,k/h,-u*k/w,-v*k/h);for(const [im,a,b,p,q]of layers)x.drawImage(im,a,b,p,q);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
        if(layers.length){imagenes.set(n,[cut(0,0,1,1),cut(.28,.33,.4,.4)]);pintar()}
      }).catch(()=>imagenes.delete(n))
    }
    return imagenes.get(n)
  }

  const controls=new OrbitControls(camera,canvas)
  Object.assign(controls,{enableDamping:true,dampingFactor:.09,minDistance:3,maxDistance:2600,maxPolarAngle:1.53,zoomSpeed:.9,rotateSpeed:.55,screenSpacePanning:false,zoomToCursor:true})
  const s={anio:2026,otro:null,corte:0,objetivo:0,pct:50,vuelo:null,dentro:false,noche:false}
  let frame=0,force=true,quieto=0,ultimo=0,w=0,h=0
  function pintar(f){if(f)force=true;if(!frame)frame=requestAnimationFrame(dibujar)}
  controls.addEventListener('change',()=>pintar());controls.addEventListener('start',()=>{s.vuelo=null})
  vestir(renderer,base,movil,()=>pintar(true))
  const centro=new T.Vector3(),pista=document.createElement('i')
  function lado(anio,sol,rapido){
    uniformes.anio.value=anio
    for(const [k,m]of Object.entries(lotes))m.visible=k==='medido'?anio>1345:k==='lejos'?anio>1780:k==='antes'?anio<1996:FECHAS[k]?anio>FECHAS[k][0]:true
    campo.visible=anio<1890;plantado.visible=anio>=1890
    const v=VUELOS.findLast(([y])=>anio>=y-1.5),im=v&&imagen(v[1])
    vista.fotoK.value=im?Math.min(1,(anio-v[0]+1.5)/3+ +(v[0]>1932))*.86:0
    if(im){vista.foto.value=im[0];vista.fotoCentro.value=im[1];const c=color(v[1],base,()=>pintar(true));for(const k in c)vista[k].value=c[k].value}
    const d=camera.position.distanceTo(controls.target)
    campoDe(anio<1965?0:anio<2008?13:14,renderer,base,movil,()=>pintar(true));campoSuelo.siglo_.value.z=+(anio>=1965)
    {const k=Math.max(0,Math.min(1,(anio-900)/900)),m=[Math.round(255*(.42-.36*k)),Math.round(255*(.62-.40*k))];if(m[0]!==monte.image.data[0]){monte.image.data.set(m);monte.needsUpdate=true}}
    piel.bruma.value.set(d*1.1,1/(d*1.5+8000),0);piel.solDir.value.copy(world.direction)
    world.sombra(centro,Math.max(70,d*.85),{sol,forzar:force||s['ano'+sol]!==anio,margen:rapido?.3:.08})
    s['ano'+sol]=anio
  }
  function dibujar(now){
    frame=0
    const dt=Math.min(.3,(now-ultimo)/1000);ultimo=now
    if(s.vuelo){
      const f=s.vuelo,k=Math.min(1,(now-f.t0)/f.ms),e=suave(k)
      controls.target.lerpVectors(f.a,f.b,e);camera.position.lerpVectors(f.p,f.q,e);camera.position.y+=Math.sin(Math.PI*k)*f.arco
      if(k===1)s.vuelo=null;else pintar()
    }
    if(s.corte!==s.objetivo){
      const step=dt/1.1;s.corte+=Math.max(-step,Math.min(step,s.objetivo-s.corte));pintar(true)
    }
    // El plano de sección avanza desde el mediodía hasta el eje del templo.
    uniformes.plano.value.set(.324,0,.946,s.corte?.324*23.9-.946*497.2+44-suave(s.corte)*43.4:1e6)
    controls.update()
    const piso=altura(camera.position.x,camera.position.z)+1.5
    if(!s.dentro&&camera.position.y<piso){camera.position.y=piso;camera.lookAt(controls.target)}
    const W=canvas.clientWidth,H=canvas.clientHeight,mov=now-quieto<240||s.vuelo
    const dpr=mov?Math.min(devicePixelRatio,1,Math.sqrt(1.7e6/(W*H))):Math.min(devicePixelRatio,movil?1.7:2,Math.sqrt(5e6/(W*H)))
    if(W!==w||H!==h||renderer.getPixelRatio()!==dpr){w=W;h=H;renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);camera.aspect=W/H}
    const abre=(s.dentro?W<H?74:62:W<H?48:36)-camera.fov;if(Math.abs(abre)>.05){camera.fov+=s.vuelo?abre*Math.min(1,dt*2.4):abre}
    const d=camera.position.distanceTo(controls.target)
    camera.near=Math.max(.15,Math.min(8,d*.02));camera.far=42000;camera.updateProjectionMatrix()
    scene.fog.near=d*1.3+700;scene.fog.far=d*1.6+15000
    centro.copy(controls.target)
    renderer.info.autoReset=false;renderer.info.reset()
    if(s.otro!==null){
      const at=Math.round(W*s.pct/100);renderer.setScissorTest(true)
      lado(s.otro,1,mov);renderer.setScissor(0,0,at,H);renderer.render(scene,camera)
      lado(s.anio,0,mov);renderer.setScissor(at,0,W-at,H);renderer.render(scene,camera);renderer.setScissorTest(false)
    }else{lado(s.anio,0,mov);renderer.render(scene,camera)}
    force=false;cambio?.()
    if(mov&&!s.vuelo){clearTimeout(s.t);s.t=setTimeout(()=>{quieto=0;pintar()},270)}
  }
  const mover=()=>{quieto=performance.now();pintar()}
  controls.addEventListener('change',()=>{if(!s.vuelo)quieto=performance.now()})
  addEventListener('resize',()=>pintar())
  const p3=a=>new T.Vector3(...a)
  // Dentro del templo, el sol más bajo de marzo entra por las ventanas altas.
  const alumbrar=()=>{world.luz(s.dentro?'2026-03-21':'2026-06-21',s.noche?1395:s.dentro?735:690);pintar(true)}
  function volar(hacia,desde,{ms=1300,dentro=false}={}){
    const b=p3(hacia),q=p3(desde);const antes=s.dentro;s.dentro=dentro;if(antes!==dentro)alumbrar();controls.maxPolarAngle=dentro?2.7:1.53
    if(innerWidth<innerHeight&&!dentro)q.sub(b).multiplyScalar(1.35).add(b)
    if(matchMedia('(prefers-reduced-motion:reduce)').matches||!ms){controls.target.copy(b);camera.position.copy(q);s.vuelo=null;mover();return}
    s.vuelo={a:controls.target.clone(),b,p:camera.position.clone(),q,t0:performance.now(),ms,arco:dentro?0:Math.min(120,controls.target.distanceTo(b)*.25)};pintar()
  }
  const v=new T.Vector3(),ray=new T.Raycaster(),indice=(list,t)=>{let a=0,b=list.length-1;while(a<b){const m=a+b+1>>1;if(list[m][0]<=t)a=m;else b=m-1}return list[a]?.[1]}
  world.luz('2026-06-21',690)
  camera.position.set(-330,330,130);controls.target.set(18,25,-320)
  return {
    pintar,volar,altura,situar,
    get anio(){return s.anio},
    set anio(y){s.anio=y;mover()},
    comparar(y,pct=s.pct){s.otro=y;s.pct=pct;mover()},
    corte(on){s.objetivo=+on;pintar()},
    noche(on){s.noche=on;alumbrar()},
    luz(dia,min){const p=world.luz(dia,min);pintar(true);return p},
    edad(on){uniformes.edad.value=+on;pintar()},evidencia(on){uniformes.evidencia.value=+on;pintar()},
    proyecta(p){v.set(...p).project(camera);return v.z>1?null:[(v.x+1)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2,camera.position.distanceTo(p3(p))]},
    rumbo:()=>Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z),
    alejar(k){s.vuelo=null;camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);mover()},
    pick(px,py){
      const anio=s.otro!==null&&px<canvas.clientWidth*s.pct/100?s.otro:s.anio
      ray.setFromCamera({x:2*px/canvas.clientWidth-1,y:1-2*py/canvas.clientHeight},camera)
      const hits=ray.intersectObjects([...Object.values(lotes),terreno],false)
      for(const {object:m,face,point}of hits){
        if(m===terreno)return null
        const a=m.geometry.attributes.vida.array,i=face.a*4,y=anio*10,[from,to,end]=[a[i],a[i+1],a[i+2]]
        if(y<=from&&y<to||y<from||y>=end)continue
        const c=m.geometry.attributes.cota.array,k=to>from?Math.min(1,(y-from)/(to-from)):1
        if(point.y*10>c[face.a*2]+(c[face.a*2+1]-c[face.a*2])*k+1)continue
        const pl=uniformes.plano.value;if(m.name==='santa'&&point.x*pl.x+point.z*pl.z>pl.w)continue
        if(m.name==='suelo')return null
        const datos=rangos[m.name]&&fichas[indice(rangos[m.name],Math.floor(face.a/3))]
        return {lote:m.name,desde:from/10,hecho:to/10,hasta:end/10,evidencia:m.geometry.attributes.color.array[i+3]>>4,ficha:datos,punto:point.toArray()}
      }
      return null
    },
    stats:()=>({...renderer.info.render,memoria:renderer.info.memory}),
    controls,camera
  }
}
