// Lo que estalla cerca de la cámara: descargas, cañonazos y balas que dan en tierra. Lo usan el sonido, el temblor y la tierra que salta.
import {altura} from './terreno.mjs'
import {fase} from './tropas.mjs'
export function sucesos(world){
  const tr=world.tropas,{bns}=tr,E=tr.comunes.uEst.value.image.data,oyentes=[],pulsos=[],cruza=(a,b,u)=>a<=b?a<u&&b>=u:a<u||b>=u,R=v=>v-Math.floor(v)
  let antes=null,proximo=0,s=77;const r=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32
  const di=e=>{for(const f of oyentes)f(e)}
  world.suceso=f=>oyentes.push(f)
  world.impactos=Array.from({length:4},()=>[0,0,-99,0]);let turno=0
  // Lo que se mueve la cabeza por la onda del disparo, de 0 a 1.
  world.temblor=reloj=>{let v=0;for(let i=pulsos.length-1;i>=0;i--){const p=pulsos[i],t=reloj-p.t;if(t>1.6||t<-3){pulsos.splice(i,1);continue}if(t>=0)v+=p.a*Math.exp(-t*4.6)}return Math.min(1,v)}
  world.cadaCuadro.push((hora,reloj)=>{
    const dt=antes===null?0:reloj-antes,previo=antes;antes=reloj;if(dt<=0||dt>.5)return
    const c=world.camera.position,alto=world.alturaCam;let piezas=0,cerca=1e9
    bns.forEach((b,j)=>{
      const o=j*32;if(!(E[o+23]>0)||b.sirve||b.u.personaje)return
      const d=Math.hypot(b.x-c.x,b.z-c.z)-b.radio,fuego=E[o+30],modo=E[o+3]
      if(fuego<.05||modo!==2)return
      if(b.cañon){
        if(d<2600)piezas+=b.hombres
        if(d>5200)return
        for(let i=0;i<b.hombres;i++)if(cruza(R(previo/18+fase(i,j)),R(reloj/18+fase(i,j)),1)||R(reloj/18+fase(i,j))<R(previo/18+fase(i,j))){
          const q=tr.enSitio(j,i),D=Math.hypot(q[0]-c.x,q[1]-c.z);di({clase:'canon',x:q[0],z:q[1],d:D});if(D<160)pulsos.push({t:reloj+D/340,a:Math.min(1,Math.pow(20/(D+10),1.2))})
        }
        return
      }
      if(d<420)cerca=Math.min(cerca,Math.max(0,d))
      if(d>1500)return
      const F=E[o+12],n=Math.max(1,Math.ceil(F/20))
      for(let q=0;q<n;q++){
        const g=R(q*.3819+j*.5698+.11);if(g>=fuego+.35||!cruza(R(previo/16+fase(q,j)),R(reloj/16+fase(q,j)),.0405))continue
        const i=Math.min(F-1,q*20+10),p=tr.enSitio(j,i),D=Math.hypot(p[0]-c.x,p[1]-c.z);di({clase:'descarga',x:p[0],z:p[1],d:D});if(D<26)pulsos.push({t:reloj,a:.16*(1-D/26)})
      }
    })
    // Balas que caen alrededor cuando se está a ras de suelo entre la tropa que combate.
    if(piezas&&cerca<220&&alto<18){
      if(!proximo||proximo>reloj+14)proximo=reloj+2+r()*4
      if(reloj>=proximo){
        proximo=reloj+4+r()*9/(1+piezas/24)
        for(let k=0;k<9;k++){
          const v=world.camera.matrixWorld.elements,a=Math.atan2(-v[8],-v[10])+(r()-.5)*2.4,D=13+r()*46,x=c.x+Math.sin(a)*D,z=c.z+Math.cos(a)*D
          if((world.junto??[]).some(q=>Math.hypot(q[4]-x,q[5]-z)<3.2))continue
          const t=reloj+.55;world.impactos[turno=(turno+1)%4]=[x,z,t,r()*50];di({clase:'impacto',x,z,d:D});pulsos.push({t,a:Math.min(1,Math.pow(11/(D+4),1.3))});break
        }
      }
    }else proximo=0
    world.fuegoCerca=cerca
  })
}
// La cámara acusa el golpe: un latigazo corto en el ángulo y un poco en la posición.
export function sacudir(world,reloj,k=1){
  const a=(world.temblor?.(reloj)??0)*k;if(a<.004)return
  const c=world.camera,o=(f,p)=>Math.sin(reloj*f+p)*.6+Math.sin(reloj*f*1.71+p*2.3)*.4
  c.rotateX(a*.016*o(61,1));c.rotateY(a*.011*o(53,4));c.rotateZ(a*.013*o(47,2));c.position.y=Math.max(altura(c.position.x,c.position.z)+.35,c.position.y+a*.035*o(57,3));c.updateMatrixWorld()
}
