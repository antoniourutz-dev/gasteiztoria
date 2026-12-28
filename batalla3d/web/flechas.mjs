// Flechas de mapa: el recorrido real de cada unidad entre dos horas, dibujado sobre el terreno.
import * as T from 'three'
import {altura} from './terreno.mjs'
import {GLSL,material} from './comun.mjs'
const N=72,MAX=6,COLOR={aliados:[.78,.10,.07],franceses:[.07,.17,.62]}
export function flechas(world){
  const piezas=[]
  for(let i=0;i<MAX;i++){
    const g=new T.BufferGeometry(),ix=[]
    g.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*6),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array((N+1)*4),2))
    for(let k=0;k<N;k++)ix.push(k*2,k*2+2,k*2+1,k*2+1,k*2+2,k*2+3)
    g.setIndex(ix)
    const m=new T.Mesh(g,material({side:T.DoubleSide,transparent:true,depthWrite:false,depthTest:false,
      uniforms:{uAvance:{value:0},uAncho:{value:80},uTinte:{value:new T.Vector3()},uVer:{value:0}},
      vertex:`out vec2 vU;out vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      // x: metros recorridos; y: de lado a lado. La punta se recorta en el propio dibujo.
      fragment:GLSL.luz+`in vec2 vU;in vec3 vP;uniform float uAvance,uAncho,uVer;uniform vec3 uTinte;
void main(){
  float cabeza=uAncho*1.5,q=uAvance-vU.x;if(q<0.)discard;
  float medio=q<cabeza?q/cabeza:.44,borde=medio-abs(vU.y),w=fwidth(vU.y)*1.2+.004;
  float a=smoothstep(0.,w,borde);if(a<.01)discard;
  float filo=1.-smoothstep(w,w*2.6,borde);
  salida=vec4(revelar(aire(mix(uTinte*1.5,vec3(.95,.9,.78)*1.3,filo*.85),uCam+normalize(vP-uCam))),a*uVer*mix(.25,.9,smoothstep(0.,uAncho*3.,vU.x))*mix(.8,1.,filo));
}`}))
    m.frustumCulled=false;m.visible=false;m.renderOrder=4;world.scene.add(m);piezas.push(m)
  }
  return {
    // lista: [[id, hora inicial, hora final], …]; ancho en metros.
    poner(lista=[],ancho=110){
      piezas.forEach((m,i)=>{
        const f=lista[i];m.visible=!!f;if(!f)return
        const u=world.tropas.porId[f[0]],a=world.tropas.evaluar(u,f[1]).s,b=world.tropas.evaluar(u,f[2]).s,L=b-a
        const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv
        for(let k=0;k<=N;k++){
          const s=a+L*k/N,q=u.ruta.en(s)
          for(let l=0;l<2;l++){
            const v=(l*2-1)*ancho/2,x=q[0]-q[3]*v,z=q[1]+q[2]*v
            p.setXYZ(k*2+l,x,altura(x,z)+6,z);uv.setXY(k*2+l,s-a,l*2-1)
          }
        }
        p.needsUpdate=uv.needsUpdate=true;m.userData.L=L
        m.material.uniforms.uAncho.value=ancho;m.material.uniforms.uTinte.value.set(...COLOR[u.bando])
      })
    },
    avanzar(q,ver=1){for(const m of piezas)if(m.visible){m.material.uniforms.uAvance.value=m.userData.L*q;m.material.uniforms.uVer.value=ver}}
  }
}
