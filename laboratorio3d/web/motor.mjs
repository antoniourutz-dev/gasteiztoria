import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {unzlibSync} from 'fflate'
import {alturas,calles} from './calles.mjs'
import {preparar} from './edificios.mjs'
import {solar} from './sol.mjs'

const $=id=>document.getElementById(id)
const sat=n=>Math.min(1,Math.max(0,n))
const mix=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),sat(f))
export async function motor(canvas,read,onPick,meta,records,onProgress){
  const renderer=new T.WebGLRenderer({canvas,antialias:!matchMedia('(pointer:coarse),(max-width:760px)').matches,alpha:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.85,4800)
  const controls=new OrbitControls(camera,canvas)
  const mobile=matchMedia('(pointer:coarse),(max-width:760px)').matches
  const ratio=Math.min(devicePixelRatio,mobile?1.5:2)
  renderer.setPixelRatio(ratio)
  controls.minPolarAngle=.045;controls.maxPolarAngle=1.39
  controls.minDistance=22;controls.maxDistance=2850
  controls.screenSpacePanning=false;controls.panSpeed=.91;controls.rotateSpeed=.55
  controls.touches.ONE=T.TOUCH.ROTATE;controls.touches.TWO=T.TOUCH.DOLLY_PAN
  const sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false
  sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048)
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.24
  scene.add(sun,sun.target,sky);scene.fog=new T.Fog(0xece7d8,420,890)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const lamps={value:0},direction=new T.Vector3(),shadeCenter=new T.Vector3()
  let lightRange=-1,phase,year=2026,ev=false,chosen,stats={},frame=0,flight=null
  let moving=false,testing=false,running=false,tramTime=0,last=0,focus=null,complete=false
  const group=[],monuments=[],pickable=[],byMesh=new Map()
  function material(g,building=false){
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    if(building){
      mat.onBeforeCompile=shader=>{
        shader.uniforms.lamparas=lamps
        shader.vertexShader='attribute float luz; varying float encendida;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nencendida = luz;')
        shader.fragmentShader='uniform float lamparas; varying float encendida;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.,.51,.145)*lamparas*encendida;')
      }
      mat.customProgramCacheKey=()=> 'ventanas'
    }
    const attr=g.attributes.color
    if(attr.isInterleavedBufferAttribute){
      const bytes=new Uint8Array(attr.count*4)
      for(let i=0;i<attr.count;i++){
        const p=attr.data.stride*i+attr.offset
        bytes.set(attr.array.subarray(p,p+4),i*4)
      }
      g.setAttribute('color',new T.BufferAttribute(bytes,4,true))
    }
    g.computeVertexNormals()
    return mat
  }
  async function meshes(path){
    let buffer=await read(path)
    if(path.endsWith('.z'))buffer=unzlibSync(new Uint8Array(buffer)).buffer
    const gltf=await loader.parseAsync(buffer,'')
    return [...gltf.scene.children]
  }
  const [[ground],trees,network]=await Promise.all([meshes('suelo.glb'),read('arboles.json'),read('calles.json')])
  ground.material.dispose();ground.material=material(ground.geometry);ground.receiveShadow=true;scene.add(ground)
  const height=alturas(ground)
  const roads=calles(scene,network,height)
  const floor=new T.Mesh(new T.PlaneGeometry(7700,7700),new T.MeshLambertMaterial({color:0xb8b7a5}))
  floor.rotation.x=-Math.PI*.5;floor.position.y=2;floor.receiveShadow=true;scene.add(floor)
  const grove=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),meta.arboles)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.15,.21,1,4,1,true),new T.MeshLambertMaterial({color:0x735637}),meta.arboles)
  const o=new T.Object3D()
  let n=0
  for(const [x,z,y,h,d]of Object.values(trees).flat()){
    const bottom=height(x/10,z/10)
    o.position.set(x/10,bottom+h*.027,z/10);o.scale.set(1,h*.069,1)
    o.updateMatrix();trunks.setMatrixAt(n,o.matrix)
    o.position.y=bottom+h*.068;o.scale.set(d*.05,h*.036,d*.05);o.rotation.y=n
    o.updateMatrix();grove.setMatrixAt(n,o.matrix)
    grove.setColorAt(n,new T.Color([0x829151,0x697f4b,0x9a9c58,0x697b55][n%4]));n++
  }
  grove.receiveShadow=grove.castShadow=true;scene.add(grove,trunks)
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
  function motion(value){
    if(moving===value)return
    moving=value
    if(!value)lightRange=-1
    invalidate()
  }
  function light(date,t){
    phase=solar(date,t)
    const day=sat((phase.angle+6)/13),high=sat((phase.angle-2)/27),sunset=day*(1-high)
    direction.fromArray(phase.dir)
    sun.color.copy(mix(0xff9549,0xffefd7,high))
    sun.intensity=phase.angle<=0?0:Math.min(3.1,phase.angle*.45)
    renderer.shadowMap.enabled=phase.angle>0
    sky.color.copy(mix(0x91a6dc,0xe5efff,day)).lerp(new T.Color(0xffdbcc),sunset*.5)
    sky.groundColor.copy(mix(0x465482,0xe3c9b0,day));sky.intensity=.62+day*.64+high*.29
    const top=mix(0x112341,0xaccbd8,day).lerp(new T.Color(0xc3acbd),sunset)
    const horizon=mix(0x364467,0xece6d6,day).lerp(new T.Color(0xffc694),sunset)
    scene.fog.color.copy(horizon)
    document.body.style.background='linear-gradient(#'+top.getHexString()+',#'+horizon.getHexString()+' 67%)'
    document.body.classList.toggle('oscuro',phase.angle<0)
    lamps.value=ev?0:(1-day)*1.24+sunset*.31
    roads.poolsMesh.visible=!ev&&day<.97
    roads.poolsMesh.material.opacity=(1-day)*.64
    for(const obj of monuments){
      obj.material.emissive.set(0xffaf55)
      obj.material.emissiveIntensity=year===2026&&!ev?(1-day)*.52:0
    }
    lightRange=-1;invalidate();return phase
  }
  function drape(){
    const d=controls.getDistance(),c=controls.target
    for(const a of group){
      const delta=Math.hypot(a.x-c.x,a.z-c.z)
      const near=!moving&&d<1130&&delta<(d<250?206:225)
      a.show(year,near,monuments.length>0)
      a.mesh.castShadow=delta<Math.max(330,d*.9+165)
    }
    for(const m of monuments)m.visible=year>=m.userData.ficha.desde
    grove.visible=roads.parent.visible=year===2026
    trunks.visible=year===2026&&d<875&&!moving
    roads.tram.visible=d<1260
  }
  function draw(now){
    frame=0
    if(flight){
      const f=flight,k=sat((now-f.start)/f.duration),v=k*k*(3-2*k)
      controls.target.lerpVectors(f.from,f.to,v)
      camera.position.lerpVectors(f.eye,f.end,v);camera.position.y+=Math.sin(Math.PI*v)*f.arc
      if(k===1){flight=null;motion(false)}else invalidate()
    }
    controls.target.x=T.MathUtils.clamp(controls.target.x,-490,465)
    controls.target.z=T.MathUtils.clamp(controls.target.z,-800,648)
    controls.update()
    // Evitar que una órbita rasante atraviese la topografía de la colina.
    const minY=height(camera.position.x,camera.position.z)+2.2
    if(camera.position.y<minY){camera.position.y=minY;camera.lookAt(controls.target)}
    const d=controls.getDistance(),rad=Math.min(1040,Math.max(64,d*.75))
    if(lightRange<0||(!moving&&(shadeCenter.distanceTo(controls.target)>rad*.06||Math.abs(rad-lightRange)>rad*.09))){
      shadeCenter.copy(controls.target);lightRange=rad;sun.target.position.copy(shadeCenter)
      sun.position.copy(direction).multiplyScalar(1670).add(shadeCenter)
      Object.assign(sun.shadow.camera,{left:-rad,right:rad,top:rad,bottom:-rad,near:80,far:3400})
      sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
    }
    drape()
    scene.fog.near=d*.91;scene.fog.far=d+Math.max(325,d*.91)
    if(running&&year===2026&&!testing&&!moving&&!document.hidden){
      tramTime+=Math.min(.075,(now-last)/1000)
      roads.update(.5-.5*Math.cos(tramTime*.052))
      if(roads.tram.visible)invalidate()
    }
    // Resize and paint within the same frame so WebKit never presents a cleared buffer.
    const dpr=moving?Math.min(ratio,mobile?.76:.74):ratio
    if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr)
    last=now;renderer.info.reset();renderer.render(scene,camera)
    const {calls,triangles}=renderer.info.render
    stats={calls,triangles,dpr:renderer.getPixelRatio(),shadow:sun.shadow.mapSize.x,distance:+d.toFixed(2),tiles:group.length}
    $('norte').firstElementChild.style.transform='rotate('+controls.getAzimuthalAngle()+'rad)'
    const px=innerHeight/(2*d*Math.tan(Math.PI/10))
    const size=[200,100,50,20,10,5,2,1].find(s=>s*px<115)||1
    const scale=$('escala')
    scale.style.width=(size*px)+'px';scale.textContent='≈ '+size+' m'
  }
  function jump(view,animate=true){
    clearTimeout(settle);focus=view
    const dest=new T.Vector3(...view.centro),d=view.dist*(mobile?(view.doc?1.72:1.42):view.doc?1.15:1)
    const a=view.giro??-.25,tilt=view.tilt??.49
    const eye=new T.Vector3(Math.sin(a)*Math.cos(tilt),Math.sin(tilt),Math.cos(a)*Math.cos(tilt)).multiplyScalar(d).add(dest)
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      flight={from:controls.target.clone(),to:dest,eye:camera.position.clone(),end:eye,start:performance.now(),duration:820,arc:Math.min(230,.28*dest.distanceTo(controls.target))}
      motion(true)
    }else{
      flight=null;controls.target.copy(dest);camera.position.copy(eye);controls.update();motion(false)
    }
    invalidate()
  }
  controls.addEventListener('change',invalidate)
  controls.addEventListener('start',()=>{flight=null;motion(true)})
  let settle
  controls.addEventListener('end',()=>{clearTimeout(settle);settle=setTimeout(()=>{if(!flight&&!testing)motion(false)},160)})
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);invalidate()}
  window.addEventListener('resize',resize);resize()
  function color(){
    for(const a of group)a.paint(ev,chosen)
    for(const mesh of monuments){
      const f=mesh.userData.ficha,sel=chosen===f
      const color=mesh.geometry.attributes.color,src=mesh.userData.rgb
      color.array.set(src)
      if(ev&&!sel)for(let k=0;k<color.count;k++){
        const v=.28*color.getX(k)+.58*color.getY(k)+.14*color.getZ(k)
        color.setXYZ(k,v,v,v)
      }
      color.needsUpdate=true
      mesh.material.color.set(sel?0x39ddcc:0xffffff)
      mesh.material.transparent=ev&&!sel&&year!==2026
      mesh.material.opacity=mesh.material.transparent?.55:1
    }
    grove.material.color.set(ev?0xb7b8b6:0xffffff)
    invalidate()
  }
  function select(p,pt){
    chosen=p;color()
    const item=p&&year!==2026?{...p,proyeccion:true,evidencia:'conjetural'}:p
    onPick(item,pt)
  }
  function change(y){
    year=y;chosen=null;drape();color()
    renderer.shadowMap.needsUpdate=true;invalidate()
  }
  async function fill(){
    const ids=Object.keys(meta.teselas['2026'])
    function dist(id){
       const [x,z]=id.split('_').map(Number)
       return Math.hypot((x-2)*350-controls.target.x,(z-3)*350-controls.target.z)
    }
    ids.sort((a,b)=>dist(a)-dist(b))
    const hits=meshes('hitos.z')
    for(let i=0;i<ids.length;i+=3){
      const ring=ids.slice(i,i+3)
      const sets=await Promise.all(ring.map(id=>meshes(id+'.z')))
      if(!i)for(const m of await hits){
        const ficha=records.find(r=>r.id===m.name)
        if(!ficha)throw Error(m.name)
        m.userData.ficha=ficha
        if(m.geometry.index)m.geometry=m.geometry.toNonIndexed()
        m.material=material(m.geometry)
        m.material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;')
        }
        m.material.customProgramCacheKey=()=> 'hito'
        m.userData.rgb=m.geometry.attributes.color.array.slice()
        m.castShadow=m.receiveShadow=true
        monuments.push(m);scene.add(m);pickable.push(m)
      }
      for(const [j,[m]]of sets.entries()){
        const [x,z]=ring[j].split('_').map(Number)
        m.material.dispose();m.material=material(m.geometry,true)
        m.castShadow=m.receiveShadow=true
        const part=preparar(m,records);part.x=(x-2)*350;part.z=(z-3)*350
        part.show(year,false,true);part.paint(ev,chosen)
        group.push(part);scene.add(m);pickable.push(m);byMesh.set(m,part)
      }
      onProgress(group.length)
      renderer.shadowMap.needsUpdate=true;invalidate()
      await new Promise(resolve=>requestAnimationFrame(resolve))
    }
    complete=true;invalidate()
  }
  const ray=new T.Raycaster()
  let start
  canvas.addEventListener('pointerdown',e=>{start=e.isPrimary?[e.clientX,e.clientY]:null})
  canvas.addEventListener('pointercancel',()=>start=null)
  canvas.addEventListener('pointerup',e=>{
    if(testing||!start||!e.isPrimary||e.button!==0||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
    const hit=ray.intersectObjects(pickable.filter(m=>m.visible),false)[0]
    select(hit?(hit.object.userData.ficha||byMesh.get(hit.object)?.pick(hit)):null,hit?.point)
  })
  function zoom(k){flight=null;motion(false);camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update();invalidate()}
  function north(){flight=null;motion(false);const r=camera.position.sub(controls.target);r.z=Math.hypot(r.x,r.z);r.x=0;r.add(controls.target);controls.update();invalidate()}
  controls.listenToKeyEvents(canvas)
  canvas.onkeydown=e=>{if(e.key==='+')zoom(.77);if(e.key==='-')zoom(1.3);if(e.key==='Home')jump(focus)}
  function test(){
    if(!complete||testing)return
    testing=true;controls.enabled=false;flight=null;motion(true)
    const eye=camera.position.clone(),rel=eye.clone().sub(controls.target),axis=new T.Vector3(0,1,0)
    const intervals=[]
    let t0,prev,peak=0,tri=0,interrupted=false
    const mark=()=>{interrupted=true}
    document.addEventListener('visibilitychange',mark)
    return new Promise(resolve=>{
      function sample(t){
        if(!t0)t0=prev=t
        if(t>prev)intervals.push(t-prev)
        prev=t;peak=Math.max(peak,stats.calls||0);tri=Math.max(tri,stats.triangles||0)
        camera.position.copy(rel).applyAxisAngle(axis,(t-t0)*Math.PI/5000).add(controls.target)
        invalidate()
        if(t-t0<10000&&!interrupted)requestAnimationFrame(sample)
        else{
          document.removeEventListener('visibilitychange',mark)
          const dpr=renderer.getPixelRatio()
          testing=false;camera.position.copy(eye);controls.enabled=true;motion(false);controls.update()
          if(interrupted||intervals.length<2){resolve({interrupted:true});return}
          const fps=1000*intervals.length/(t-t0)
          intervals.sort((a,b)=>a-b)
          resolve({fps:+fps.toFixed(1),p95:Math.round(intervals[Math.floor(.95*intervals.length)]),peak,tri,dpr})
        }
      }
      requestAnimationFrame(sample)
    })
  }
  return {height,change,jump,zoom,north,light,fill,test,stats:()=>stats,run(v){running=v;invalidate()},evidence(value){ev=value;color()},close(){chosen=null;color()}}
}
