import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

export async function motor(canvas,read,onPick){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.65,2700)
  const controls=new OrbitControls(camera,canvas)
  const mobile=matchMedia('(pointer:coarse),(max-width:760px)').matches
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2))
  controls.minPolarAngle=.03;controls.maxPolarAngle=1.38
  controls.minDistance=24;controls.maxDistance=1020
  controls.enableDamping=false
  controls.screenSpacePanning=false;controls.zoomToCursor=false
  controls.panSpeed=.85;controls.rotateSpeed=.55
  controls.touches.ONE=T.TOUCH.ROTATE;controls.touches.TWO=T.TOUCH.DOLLY_PAN
  const sun=new T.DirectionalLight(0xffefd7,2.8)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048)
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.19
  scene.add(sun,sun.target,new T.HemisphereLight(0xe4eeff,0xdac6af,1.54))
  scene.fog=new T.Fog(0xece7d8,420,890)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  async function load(name){
    const data=await read(name)
    const gltf=await loader.parseAsync(data,'')
    const m=gltf.scene.children[0]
    m.material.dispose()
    // Evitar que los offsets de la posición intercalada desplacen el color de selección.
    const attr=m.geometry.getAttribute('color')
    if(attr.isInterleavedBufferAttribute){
      const bytes=new Uint8Array(attr.count*4)
      for(let i=0;i<attr.count;i++){
        const p=attr.data.stride*i+attr.offset
        bytes.set(attr.array.subarray(p,p+4),i*4)
      }
      m.geometry.setAttribute('color',new T.BufferAttribute(bytes,4,true))
    }
    m.geometry.computeVertexNormals()
    m.material=new T.MeshStandardMaterial({flatShading:true,roughness:1,metalness:0,vertexColors:true,side:T.DoubleSide})
    m.receiveShadow=true
    return m
  }
  const [ground,trees]=await Promise.all([load('suelo.glb'),read('arboles.json')])
  scene.add(ground)
  const floor=new T.Mesh(new T.PlaneGeometry(3400,3400),new T.MeshStandardMaterial({color:0xb9b69f,roughness:1}))
  floor.rotation.x=-Math.PI*.5;floor.position.y=2;floor.receiveShadow=true;scene.add(floor)
  let m,original,selection=null,ev=false,anchor=new T.Vector3(),distance=340,serial=0
  const crowns=new T.IcosahedronGeometry(1,0),trunk=new T.CylinderGeometry(.16,.23,1,5)
  const mat=new T.MeshStandardMaterial({flatShading:true}),stem=new T.MeshStandardMaterial({color:0x73604b})
  const grove=new T.InstancedMesh(crowns,mat,1300),stems=new T.InstancedMesh(trunk,stem,1300)
  grove.receiveShadow=grove.castShadow=stems.castShadow=true
  grove.count=stems.count=0;scene.add(grove,stems)
  function plant(rows){
    const o=new T.Object3D()
    rows.forEach(([x,z,y,h,d],i)=>{
      const r=d*.05
      o.position.set(x/10,y/10+h*.027,z/10)
      o.scale.set(1,h*.072,1);o.updateMatrix();stems.setMatrixAt(i,o.matrix)
      o.position.y=y/10+h*.069;o.scale.set(r,h*.036,r);o.rotation.y=i
      o.updateMatrix();grove.setMatrixAt(i,o.matrix)
      grove.setColorAt(i,new T.Color([0x829151,0x697f4b,0x9a9c58,0x697b55][i%4]))
    })
    for(const obj of [grove,stems]){
      obj.count=rows.length;obj.instanceMatrix.needsUpdate=true
      if(obj.instanceColor)obj.instanceColor.needsUpdate=true
      obj.computeBoundingSphere()
    }
  }
  let frame=0,lightCenter=new T.Vector3(10000,0,0),lightRange=0,stats={}
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
  function draw(){
    frame=0
    controls.update()
    const d=controls.getDistance()
    const rad=Math.min(370,Math.max(58,d*.78))
    if(lightCenter.distanceTo(controls.target)>rad*.06||Math.abs(rad-lightRange)>rad*.08){
      lightCenter.copy(controls.target);lightRange=rad
      sun.target.position.copy(lightCenter)
      sun.position.set(-510,418,-95).add(lightCenter)
      Object.assign(sun.shadow.camera,{left:-rad,right:rad,top:rad,bottom:-rad,near:80,far:1500})
      sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
    }
    scene.fog.near=d*.96;scene.fog.far=d+390
    renderer.render(scene,camera)
    const {calls,triangles}=renderer.info.render
    stats={calls,triangles,dpr:renderer.getPixelRatio(),shadow:sun.shadow.mapSize.x,distance:+d.toFixed(2),trees:grove.count}
    document.getElementById('norte').firstElementChild.style.transform='rotate('+controls.getAzimuthalAngle()+'rad)'
    const px=innerHeight/(2*d*Math.tan(Math.PI/10))
    const size=[100,50,20,10,5,2,1].find(s=>s*px<115)||1
    const scale=document.getElementById('escala')
    scale.style.width=(size*px)+'px';scale.textContent='≈ '+size+' m'
  }
  controls.addEventListener('change',invalidate)
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    renderer.setSize(innerWidth,innerHeight,false);invalidate()
  }
  window.addEventListener('resize',resize);resize()
  function reset(){
    controls.target.copy(anchor)
    camera.position.set(-.22,.66,.76).normalize().multiplyScalar(distance).add(anchor)
    controls.update();invalidate()
  }
  function recolor(){
    if(!m)return
    const color=m.geometry.getAttribute('color'),a=color.array
    a.set(original)
    m.material.transparent=ev&&m.userData.partes.some(p=>p.evidencia==='conjetural')
    m.material.forceSinglePass=true
    for(const p of m.userData.partes){
      const selected=p===selection
      if(!ev&&!selected)continue
      const ghost=p.evidencia==='conjetural'
      for(let j=p.inicio*12;j<p.fin*12;j+=4){
        if(selected){a[j]=16;a[j+1]=130;a[j+2]=123;continue}
        if(ghost){a[j+3]=120;continue}
        if(p.evidencia==='interpretado'||j>=p.cubierta*12){
          const grey=.27*a[j]+.61*a[j+1]+.12*a[j+2]
          for(let k=0;k<3;k++)a[j+k]=grey*.88+a[j+k]*.12
        }
      }
    }
    mat.color.set(ev?0xb7b8b6:0xffffff)
    color.needsUpdate=true;invalidate()
  }
  function release(obj){if(obj){obj.removeFromParent();obj.geometry.dispose();obj.material.dispose()}}
  async function change(year,id,info,move){
    const call=++serial
    const next=info.emitidos?await load(year+'/'+id+'.glb'):null
    if(call!==serial){release(next);return false}
    const prev=m
    m=next;selection=null
    if(m){
      original=m.geometry.getAttribute('color').array.slice()
      m.castShadow=true;scene.add(m);recolor()
    }
    release(prev)
    plant(year===2026?trees[id]||[]:[])
    if(move){
      const [x,z]=id.split('_').map(Number)
      anchor.set((x-2)*350,19,(z-3)*350)
      if(info.min){
        const {min:a,max:b}=info
        anchor.set((a[0]+b[0])/2,id==='2_2'?26:19,(a[2]+b[2])/2)
        distance=Math.max(120,Math.min(390,.98*Math.max(b[0]-a[0],b[2]-a[2])))
      }
      controls.cursor.copy(anchor);controls.maxTargetRadius=300;reset()
    }
    renderer.shadowMap.needsUpdate=true;invalidate();return true
  }
  const ray=new T.Raycaster()
  let start
  canvas.addEventListener('pointerdown',e=>{start=e.isPrimary?[e.clientX,e.clientY]:null})
  canvas.addEventListener('pointercancel',()=>start=null)
  canvas.addEventListener('pointerup',e=>{
    if(!m||!start||!e.isPrimary||e.button!==0||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
    const hit=ray.intersectObject(m,false)[0]
    selection=hit?m.userData.partes.find(p=>p.inicio<=hit.faceIndex&&p.fin>hit.faceIndex):null
    recolor();onPick(selection,hit?.point)
  })
  function zoom(k){camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update();invalidate()}
  function north(){const r=camera.position.sub(controls.target);r.z=Math.hypot(r.x,r.z);r.x=0;r.add(controls.target);controls.update();invalidate()}
  controls.listenToKeyEvents(canvas)
  canvas.onkeydown=e=>{if(e.key==='+')zoom(.77);if(e.key==='-')zoom(1.3);if(e.key==='Home')reset()}
  return {change,reset,zoom,north,stats:()=>stats,evidence(value){ev=value;recolor()},close(){selection=null;recolor()}}
}
