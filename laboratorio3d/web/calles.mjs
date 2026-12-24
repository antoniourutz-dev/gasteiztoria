import * as T from 'three'
// Interpolación baricéntrica sobre los triángulos reales, incluidos los recortes del límite.
export function alturas(ground){
  const grid=new Map(),pos=ground.geometry.attributes.position,k=ground.scale.x
  const cell=v=>Math.floor(v/14),key=(i,j)=>i*1000+j
  for(let n=0;n<pos.count;n+=3){
    const t=[0,1,2].map(j=>[pos.getX(n+j)*k,pos.getZ(n+j)*k,pos.getY(n+j)*k])
    const xs=t.map(v=>v[0]),zs=t.map(v=>v[1])
    for(let i=cell(Math.min(...xs));i<=cell(Math.max(...xs));i++)for(let j=cell(Math.min(...zs));j<=cell(Math.max(...zs));j++){
      const id=key(i,j);if(!grid.has(id))grid.set(id,[]);grid.get(id).push(t)
    }
  }
  return (x,z)=>{
    for(const [[a,b,h],[c,d,i],[e,f,j]]of grid.get(key(cell(x),cell(z)))||[]){
      const det=(d-f)*(a-e)+(e-c)*(b-f)
      if(!det)continue
      const u=((d-f)*(x-e)+(e-c)*(z-f))/det,v=((f-b)*(x-e)+(a-e)*(z-f))/det
      if(u>=-.001&&v>=-.001&&u+v<=1.001)return h*u+i*v+j*(1-u-v)
    }
    return 11
  }
}
export function calles(scene,network,height){
  const parent=new T.Group();scene.add(parent)
  const p=[],colors=[],pools=[],intensity=[]
  function trace(points,width,color,rise,offset=0){
    const rgb=new T.Color(color)
    let last
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j],dx=u-x,dz=v-z
      const length=Math.hypot(dx,dz);if(length<.1)continue
      const steps=Math.ceil(length/4.5)
      for(let i=0;i<=steps;i++){
        const pair=[-1,1].map(s=>{
          const k=(s*width/2+offset)/length
          const a=x+dx*i/steps-k*dz,b=z+dz*i/steps+k*dx
          return [a,height(a,b)+rise,b]
        })
        if(last&&i>0)for(const pt of [last[0],pair[1],last[1],last[0],pair[0],pair[1]]){
          p.push(...pt);colors.push(rgb.r,rgb.g,rgb.b)
        }
        last=pair
      }
    }
  }
  // Luz ambiental interpretada en las vías contemporáneas. Ninguna posición se atribuye al inventario.
  for(const [w,path]of network.vias){
    trace(path,w,w<3?0xc0b89f:w<5?0xd4c9ad:0xa9a59a,.12)
    if(w<3)continue
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z)
      if(d<10)continue
      for(let j=7;j<d;j+=26){
        const a=x+(u-x)*j/d,b=z+(v-z)*j/d
        for(let l=0;l<7;l++){
          pools.push(a,height(a,b)+.48,b);intensity.push(1,.48,.12)
          for(const k of [l,l+1]){
            const X=a+Math.cos(k*Math.PI*2/7)*5,Z=b+Math.sin(k*Math.PI*2/7)*5
            pools.push(X,height(X,Z)+.28,Z);intensity.push(0,0,0)
          }
        }
      }
    }
  }
  const lampGeo=new T.BufferGeometry()
  lampGeo.setAttribute('position',new T.Float32BufferAttribute(pools,3))
  lampGeo.setAttribute('color',new T.Float32BufferAttribute(intensity,3))
  const poolsMesh=new T.Mesh(lampGeo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
  poolsMesh.material.forceSinglePass=true;parent.add(poolsMesh)
  for(const line of network.rieles){
    trace(line,3.35,0x909574,.18)
    for(const sign of [-1,1])trace(line,.16,0x585852,.23,sign*.55)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const streets=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  streets.receiveShadow=true;parent.add(streets)
  const route=new T.CatmullRomCurve3(network.ruta.map(([x,z])=>new T.Vector3(x,height(x,z),z)))
  const tram=new T.Group()
  const colorsCar=[0x4a6263,0xe6e1d3,0x83a635]
  const cars=colorsCar.map(c=>new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:c}),4))
  tram.add(...cars);parent.add(tram)
  const o=new T.Object3D(),length=route.getLength()
  function update(s){
    for(let i=0;i<4;i++){
      const ratio=(6+i*7.7+(length-36)*s)/length
      const point=route.getPointAt(ratio),dir=route.getTangentAt(ratio)
      o.rotation.y=Math.atan2(dir.x,dir.z)
      const h=height(point.x,point.z)
      for(let k=0;k<3;k++){
        o.position.set(point.x,h+[1.93,2.77,.97][k],point.z)
        o.scale.set(2.42,[1.34,.4,.7][k],7.28);o.updateMatrix()
        cars[k].setMatrixAt(i,o.matrix)
      }
    }
    for(const m of cars){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()}
  }
  update(.43)
  return {parent,update,tram,poolsMesh}
}
