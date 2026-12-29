// Soldados, jinetes y cañones, modelados por piezas y vestidos con una paleta por uniforme.
// La misma figura sirve para la tropa cercana en 3D y para las estampas con que se dibuja la lejana.
import * as T from 'three'
import {GLSL,material} from './comun.mjs'

// Ranuras de color: piel, casaca, vueltas, pantalón, calzado, tocado, plumero, correaje, mochila, madera, acero, caballo, crin, mantilla, falda
const P={piel:0,casaca:1,vueltas:2,pantalon:3,bota:4,tocado:5,plumero:6,correaje:7,mochila:8,madera:9,acero:10,caballo:11,crin:12,mantilla:13,falda:14}
// Piezas que solo lleva quien le toca
const S={siempre:0,chaco:1,sombrero:2,colbac:3,casco:4,bicornio:5,gorra:6,falda:11,hombro:20,punteria:21,sable:22,enganche:30}
const TOCADO={chaco:1,sombrero:2,colbac:3,casco:4,bicornio:5,gorra:6}

class Taller{
  constructor(){this.p=[];this.n=[];this.d=[]}
  tri(a,b,c,na,nb,nc,s,h,z){this.p.push(...a,...b,...c);this.n.push(...na,...nb,...nc);for(let i=0;i<3;i++)this.d.push(s,h,z,0)}
  // Caja que puede estrecharse arriba: centro de la base, ancho, alto, fondo.
  caja(x,y,z,w,h,f,s,hueso=0,pieza=0,o={}){
    const {tw=1,tf=1,dx=0,dz=0,giro=0}=o,c=Math.cos(giro),q=Math.sin(giro)
    const v=[];for(const j of [0,1])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const u=a*w/2*(j?tw:1)+(j?dx:0),k=b*f/2*(j?tf:1)+(j?dz:0);v.push([x+u*c-k*q,y+j*h,z+u*q+k*c])}
    const cara=(a,b,c2,d)=>{const e=new T.Vector3(...v[b]).sub(new T.Vector3(...v[a])),g=new T.Vector3(...v[d]).sub(new T.Vector3(...v[a])),n=e.cross(g).normalize().toArray()
      this.tri(v[a],v[b],v[c2],n,n,n,s,hueso,pieza);this.tri(v[a],v[c2],v[d],n,n,n,s,hueso,pieza)}
    cara(1,0,4,5);cara(2,1,5,6);cara(3,2,6,7);cara(0,3,7,4);cara(5,4,7,6);if(!o.sinbase)cara(0,1,2,3);return this
  }
  // Tronco de cono entre dos puntos, con normales suaves.
  tubo(a,b,r0,r1,s,hueso=0,pieza=0,n=6,tapa=true,aplasta=1){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),e=B.clone().sub(A).normalize(),u=(Math.abs(e.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(e).normalize(),w=e.clone().cross(u)
    const pt=(c,r,i)=>{const t=i/n*Math.PI*2,m=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t)*aplasta);return [c.clone().addScaledVector(m,r).toArray(),m.normalize().toArray()]}
    for(let i=0;i<n;i++){const [p,np]=pt(A,r0,i),[q,nq]=pt(A,r0,i+1),[c,nc]=pt(B,r1,i+1),[d,nd]=pt(B,r1,i)
      this.tri(p,q,c,np,nq,nc,s,hueso,pieza);if(r1>1e-4)this.tri(p,c,d,np,nc,nd,s,hueso,pieza)
      if(tapa){const k=e.toArray();if(r1>1e-4)this.tri(d,c,b,k,k,k,s,hueso,pieza);const m=k.map(v=>-v);this.tri(q,p,a,m,m,m,s,hueso,pieza)}}
    return this
  }
  bola(x,y,z,r,s,hueso=0,pieza=0,ey=1,ez=1){
    const n=7,m=4,f=(i,j)=>{const t=i/n*Math.PI*2,h=j/m*Math.PI,k=[Math.sin(h)*Math.cos(t),Math.cos(h),Math.sin(h)*Math.sin(t)];return [[x+k[0]*r,y+k[1]*r*ey,z+k[2]*r*ez],k]}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const [a,na]=f(i,j),[b,nb]=f(i+1,j),[c,nc]=f(i+1,j+1),[d,nd]=f(i,j+1)
      if(j)this.tri(a,b,c,na,nb,nc,s,hueso,pieza);if(j<m-1)this.tri(a,c,d,na,nc,nd,s,hueso,pieza)}
    return this
  }
  geometria(){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(this.n,v=>Math.round(v*127)),3,true))
    const d=new T.BufferAttribute(Uint8Array.from(this.d),4,false);d.gpuType=T.IntType;g.setAttribute('datos',d);return g
  }
}
function busto(t,y=0,z=0,hb=0){ // de la cintura arriba; `y` es la altura de la cintura
  t.tubo([0,y,z],[0,y+.30,z],.155,.185,P.casaca,hb,0,8,false,.72).tubo([0,y+.30,z],[0,y+.52,z],.185,.13,P.casaca,hb,0,8,true,.74)
  t.tubo([0,y+.50,z],[0,y+.57,z],.082,.078,P.vueltas,hb,0,6,false)
  t.bola(0,y+.67,z+.012,.098,P.piel,4,0,1.18,1.05)
  // Perfil bajo la visera, patillas, orejas, cuello y charreteras.
  t.tubo([0,y+.61,z+.045],[0,y+.69,z+.049],.068,.081,P.piel,4,0,8,true,.81)
  t.caja(0,y+.65,z+.108,.024,.044,.026,P.piel,4,0,{tw:.6,dz:-.016})
  t.caja(0,y+.625,z+.111,.046,.006,.003,P.madera,4)
  t.tubo([0,y+.61,z-.032],[0,y+.73,z-.03],.085,.102,P.madera,4,0,8,false,.82)
  for(const k of [-1,1]){
    t.caja(.089*k,y+.64,z+.01,.018,.048,.03,P.piel,4)
    t.caja(.038*k,y+.681,z+.104,.036,.009,.006,P.crin,4)
    t.caja(.087*k,y+.64,z+.052,.014,.078,.026,P.madera,4)
    t.tubo([.102*k,y+.47,z],[.205*k,y+.47,z],.05,.068,P.casaca,hb,0,6,true,1.3)
    t.caja(.17*k,y+.515,z,.116,.016,.082,P.vueltas,hb)
  }
  // Tocados
  const c=y+.72
  t.tubo([0,c,z],[0,c+.21,z],.108,.125,P.tocado,4,S.chaco,8).caja(0,c,z+.13,.17,.012,.09,P.bota,4,S.chaco).caja(0,c+.05,z+.118,.075,.095,.012,P.acero,4,S.chaco).tubo([0,c+.2,z+.1],[0,c+.37,z+.1],.028,.015,P.plumero,4,S.chaco,5)
  t.tubo([0,c+.01,z],[0,c+.03,z],.19,.19,P.tocado,4,S.sombrero,8).tubo([0,c+.03,z],[0,c+.17,z],.105,.09,P.tocado,4,S.sombrero,7).tubo([0,c+.03,z],[0,c+.065,z],.108,.106,P.plumero,4,S.sombrero,7,false)
  t.tubo([0,c-.02,z],[0,c+.17,z],.125,.155,P.tocado,4,S.colbac,8,false).bola(0,c+.18,z,.155,P.tocado,4,S.colbac,.75).tubo([.13,c+.05,z],[.15,c+.36,z],.028,.015,P.plumero,4,S.colbac,5)
  t.tubo([0,c-.02,z],[0,c+.13,z],.115,.085,P.tocado,4,S.casco,8).caja(0,c+.09,z-.01,.035,.12,.25,P.acero,4,S.casco,{tf:.8}).tubo([0,c+.17,z-.1],[0,c-.17,z-.17],.045,.02,P.crin,4,S.casco,5).caja(0,c-.01,z+.13,.15,.012,.07,P.tocado,4,S.casco)
  t.caja(0,c-.01,z,.44,.19,.09,P.tocado,4,S.bicornio,{tw:.35,tf:.7}).tubo([0,c+.1,z+.05],[0,c+.25,z+.03],.03,.015,P.plumero,4,S.bicornio,5)
  t.tubo([0,c-.01,z],[0,c+.05,z],.11,.12,P.plumero,4,S.gorra,8,false).bola(0,c+.12,z,.135,P.tocado,4,S.gorra,.95).tubo([.1,c+.06,z],[.17,c+.27,z-.03],.05,.03,P.tocado,4,S.gorra,5)
}
export function infante(){
  const t=new Taller()
  for(const [k,h] of [[-1,1],[1,2]]){
    t.tubo([k*.085,.92,0],[k*.09,.48,.015],.088,.066,P.pantalon,h,0,6,false).tubo([k*.09,.48,.015],[k*.09,.1,-.01],.062,.05,P.pantalon,h,0,6,false).caja(k*.09,0,.045,.095,.11,.25,P.bota,h,0,{tf:.6,dz:-.05})
  }
  t.tubo([0,.55,0],[0,.97,0],.235,.165,P.falda,0,S.falda,9,false,.85)
  // Faldones
  t.caja(0,.66,-.11,.24,.32,.05,P.casaca,0,0,{tw:1.15}).caja(0,.66,-.137,.10,.2,.008,P.vueltas,0,0)
  busto(t,.92)
  // Correaje cruzado, mochila, manta y cartuchera
  for(const k of [-1,1])t.caja(k*.055,1.0,.128,.045,.40,.02,P.correaje,0,0,{dx:-k*.17,giro:0})
  t.caja(0,1.12,-.215,.31,.30,.15,P.mochila,0,0,{tw:.95}).tubo([-.18,1.47,-.21],[.18,1.47,-.21],.062,.062,P.vueltas,0,0,6).caja(.12,.80,-.17,.21,.14,.075,P.bota,0,0)
  for(const k of [-1,1]){
    t.caja(k*.092,1.11,-.292,.026,.338,.013,P.correaje)
    t.tubo([k*.093-.015,1.47,-.21],[k*.093+.015,1.47,-.21],.066,.066,P.bota,0,0,7,false)
    t.caja(k*.09,.093,-.012,.12,.19,.125,P.bota,k<0?1:2,0,{tw:1.04})
  }
  t.caja(0,.965,.13,.294,.048,.023,P.correaje)
  t.caja(0,.962,.145,.061,.055,.01,P.acero)
  // Arma al hombro izquierdo
  t.tubo([-.21,1.40,0],[-.25,1.13,.04],.058,.05,P.casaca,3,S.hombro,6,false).tubo([-.25,1.13,.04],[-.17,.97,.17],.05,.042,P.casaca,3,S.hombro,6,false).bola(-.17,.96,.18,.045,P.piel,3,S.hombro)
  t.tubo([.21,1.40,0],[.27,1.12,-.02],.058,.05,P.casaca,5,S.hombro,6,false).tubo([.27,1.12,-.02],[.26,.86,.04],.05,.04,P.casaca,5,S.hombro,6,false).bola(.26,.83,.05,.045,P.piel,5,S.hombro)
  t.tubo([-.17,.93,.15],[-.15,1.32,.06],.032,.024,P.madera,3,S.hombro,5).tubo([-.15,1.32,.06],[-.10,2.0,-.10],.022,.014,P.madera,3,S.hombro,5).tubo([-.10,2.0,-.10],[-.075,2.36,-.18],.013,.004,P.acero,3,S.hombro,4)
  // Encarando
  t.tubo([-.2,1.42,.02],[-.12,1.38,.33],.058,.05,P.casaca,3,S.punteria,6,false).tubo([-.12,1.38,.33],[.06,1.43,.55],.05,.04,P.casaca,3,S.punteria,6,false)
  t.tubo([.2,1.42,0],[.30,1.33,.2],.058,.05,P.casaca,3,S.punteria,6,false).tubo([.30,1.33,.2],[.12,1.42,.26],.05,.04,P.casaca,3,S.punteria,6,false)
  t.tubo([.13,1.40,.06],[.10,1.50,.42],.036,.024,P.madera,3,S.punteria,5).tubo([.10,1.50,.42],[.06,1.53,1.18],.022,.013,P.madera,3,S.punteria,5).tubo([.06,1.53,1.18],[.05,1.54,1.55],.012,.004,P.acero,3,S.punteria,4)
  return t.geometria()
}
function caballo(t,z=0){
  t.tubo([0,1.17,z-.72],[0,1.13,z+.1],.27,.265,P.caballo,0,0,9,true,1.08).tubo([0,1.13,z+.1],[0,1.17,z+.62],.265,.24,P.caballo,0,0,9,true,1.15)
  t.bola(0,1.21,z-.68,.29,P.caballo,0,0,1).bola(0,1.18,z+.60,.255,P.caballo,0,0,1.1)
  t.tubo([0,1.20,z+.60],[0,1.66,z+1.06],.225,.13,P.caballo,9,0,7,false).tubo([0,1.72,z+1.0],[0,1.42,z+1.44],.125,.07,P.caballo,9,0,6)
  for(const k of [-1,1]){
    t.caja(k*.113,1.645,z+1.157,.018,.035,.038,P.crin,9)
    t.tubo([k*.112,1.77,z+1.04],[k*.09,1.5,z+1.4],.014,.016,P.bota,9,0,4,false)
    t.tubo([k*.09,1.5,z+1.4],[k*.2,1.59,z+.25],.012,.008,P.madera,9,0,4,false)
  }
  t.tubo([0,1.46,z+1.39],[0,1.49,z+1.35],.094,.103,P.bota,9,0,7,false)
  t.caja(-.06,1.80,z+1.0,.035,.12,.03,P.caballo,9,0,{tw:.2}).caja(.06,1.80,z+1.0,.035,.12,.03,P.caballo,9,0,{tw:.2}).caja(0,1.34,z+.58,.035,.46,.17,P.crin,9,0,{dz:.36,tf:.8})
  t.tubo([0,1.36,z-.93],[0,.62,z-1.12],.07,.025,P.crin,0,0,5)
  for(const [x,q,h] of [[-.14,.56,5],[.14,.56,6],[-.15,-.7,7],[.15,-.7,8]])t.tubo([x,1.06,z+q],[x,.55,z+q+(q>0?.02:-.06)],.098,.052,P.caballo,h,0,6,false).tubo([x,.55,z+q+(q>0?.02:-.06)],[x,.08,z+q],.045,.036,P.crin,h,0,5,false).tubo([x,.09,z+q],[x,0,z+q+.03],.05,.062,P.bota,h,0,6)
}
export function jinete(){
  const t=new Taller();caballo(t)
  t.caja(0,1.28,-.22,.62,.17,.72,P.mantilla,0,0,{tw:.45}).tubo([-.28,1.42,-.5],[.28,1.42,-.5],.09,.09,P.mochila,0,0,6)
  for(const k of [-1,1])t.tubo([k*.12,1.46,-.12],[k*.31,1.22,.2],.10,.08,P.pantalon,0,0,6,false).tubo([k*.31,1.22,.2],[k*.33,.80,.1],.075,.062,P.bota,0,0,6,false).caja(k*.33,.72,.16,.09,.09,.24,P.bota)
  busto(t,1.42,-.1)
  for(const k of [-1,1])t.caja(k*.05,1.5,.025,.04,.38,.02,P.correaje,0,0,{dx:-k*.15})
  t.tubo([-.21,1.90,-.1],[-.23,1.63,.02],.058,.05,P.casaca,0,0,6,false).tubo([-.23,1.63,.02],[-.05,1.56,.26],.05,.04,P.casaca,0,0,6,false)
  t.tubo([.21,1.90,-.1],[.30,1.65,-.08],.058,.05,P.casaca,0,S.hombro,6,false).tubo([.30,1.65,-.08],[.28,1.58,.18],.05,.04,P.casaca,0,S.hombro,6,false).tubo([.28,1.58,.18],[.24,2.38,-.02],.012,.006,P.acero,0,S.hombro,4)
  t.tubo([.21,1.90,-.1],[.30,2.02,.2],.058,.05,P.casaca,0,S.punteria,6,false).tubo([.30,2.02,.2],[.27,2.16,.46],.05,.04,P.casaca,0,S.punteria,6,false).tubo([.27,2.16,.46],[.22,2.52,1.12],.014,.006,P.acero,0,S.punteria,4)
  return t.geometria()
}
export function pieza(){
  const t=new Taller()
  const rueda=(x,y,z,r,h=0,q=0)=>{const n=12;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;t.tubo([x,y+Math.sin(a)*r,z+Math.cos(a)*r],[x,y+Math.sin(b)*r,z+Math.cos(b)*r],.045,.045,P.madera,h,q,4,false);if(i%2)t.tubo([x,y,z],[x,y+Math.sin(a)*r,z+Math.cos(a)*r],.026,.022,P.madera,h,q,4,false)}t.tubo([x-.12,y,z],[x+.12,y,z],.08,.08,P.madera,h,q,6)}
  rueda(-.78,.68,0,.66);rueda(.78,.68,0,.66);t.tubo([-.78,.68,0],[.78,.68,0],.055,.055,P.madera)
  t.tubo([0,1.0,-.75],[0,1.06,.15],.155,.13,P.acero,0,0,9).tubo([0,1.06,.15],[0,1.14,1.15],.13,.095,P.acero,0,0,9).tubo([0,1.13,1.1],[0,1.14,1.2],.125,.12,P.acero,0,0,9).bola(0,1.0,-.82,.06,P.acero)
  for(const k of [-1,1])t.caja(k*.17,.62,-.05,.09,.36,1.0,P.madera,0,0,{tf:.8})
  t.caja(0,.12,-1.75,.26,.55,.24,P.madera,0,0,{dz:1.15,tf:2.2}).tubo([0,.15,-2.0],[0,.62,-.6],.10,.14,P.madera,0,0,6)
  // Armón y tiro de cuatro caballos, solo en marcha
  const e=S.enganche;rueda(-.72,.6,-3.0,.58,0,e);rueda(.72,.6,-3.0,.58,0,e);t.caja(0,.82,-3.0,1.0,.42,.62,P.madera,0,e)
  return t.geometria()
}
export function carro(){
  const t=new Taller()
  const rueda=(x,z,r)=>{const n=10;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;t.tubo([x,r+Math.sin(a)*r,z+Math.cos(a)*r],[x,r+Math.sin(b)*r,z+Math.cos(b)*r],.05,.05,P.madera,0,0,4,false);if(i%2)t.tubo([x,r,z],[x,r+Math.sin(a)*r,z+Math.cos(a)*r],.03,.025,P.madera,0,0,3,false)}}
  for(const x of [-.85,.85]){rueda(x,-.9,.62);rueda(x,1.0,.5)}
  t.caja(0,.75,0,1.45,.6,3.1,P.madera,0,0,{tw:1.12,tf:1.04})
  for(const k of [-1,1]){
    t.caja(.785*k,.94,0,.065,.09,3.2,P.bota)
    t.caja(.785*k,1.27,0,.065,.09,3.2,P.madera)
    t.caja(.74*k,1.45,-.08,.04,.62,1.4,P.bota,0,2)
    for(const z of [-.76,0,.6])t.caja(.775*k,1.35,z,.05,.79,.05,P.vueltas,0,2)
    t.tubo([k*.72,.92,1.24],[k*.72,1.02,3.73],.048,.033,P.madera,0,0,5)
  }
  // Toldo (1), carruaje cerrado (2) o carga a la vista (3)
  for(let i=0;i<4;i++){const a=i/4*Math.PI,b=(i+1)/4*Math.PI,q=(u,z)=>[Math.cos(u)*.8,1.35+Math.sin(u)*.8,z];const n=[Math.cos((a+b)/2),Math.sin((a+b)/2),0];t.tri(q(a,-1.55),q(b,-1.55),q(b,1.55),n,n,n,P.correaje,0,1);t.tri(q(a,-1.55),q(b,1.55),q(a,1.55),n,n,n,P.correaje,0,1)}
  t.caja(0,1.2,-.1,1.4,1.05,1.9,P.casaca,0,2,{tw:1.05,tf:1.1}).caja(0,1.65,-.1,1.52,.4,1.0,P.bota,0,2)
  t.caja(-.3,1.35,-.8,.7,.55,.9,P.mochila,0,3).caja(.25,1.35,.4,.8,.42,1.1,P.vueltas,0,3).caja(-.2,1.35,1.0,.5,.7,.5,P.madera,0,3)
  for(const x of [-.45,.45]){
    t.tubo([x,1.3,2.14],[x,.54,1.88],.055,.019,P.crin,0,0,5)
    t.tubo([x,1.45,3.83],[x,1.77,4.08],.105,.075,P.crin,0,0,6)
    for(const k of [-1,1]){
      t.caja(x+k*.054,1.83,4.14,.033,.098,.05,P.caballo,0,0,{tw:.24})
      t.tubo([x+k*.095,1.56,4.38],[x+k*.21,1.24,1.5],.014,.016,P.bota,0,0,4,false)
    }
    t.tubo([x,1.15,2.35],[x,1.12,3.75],.25,.24,P.caballo,0,0,6).tubo([x,1.2,3.75],[x,1.75,4.15],.16,.1,P.caballo,0,0,5).tubo([x,1.78,4.1],[x,1.5,4.45],.1,.06,P.caballo,0,0,5);for(const z of [2.4,3.7])for(const k of [-.1,.1])t.tubo([x+k,1.0,z],[x+k,0,z],.075,.045,P.caballo,0,0,4,false)}
  return t.geometria()
}
// ---- Uniformes ----
const lin=['#d9a882']
const U=(tocado,o)=>({tocado,piel:'#d3a07a',casaca:'#8e2a26',vueltas:'#d8c88a',pantalon:'#8d8c88',bota:'#1f1b19',sombrero:'#1d1c1f',plumero:'#e8e6dc',correaje:'#e9e6da',mochila:'#3a3029',madera:'#5b3b22',acero:'#c9c8c0',caballo:'#5a3a24',crin:'#1f1814',mantilla:'#2a3a66',falda:'#2f4a34',...o})
export const TIPOS={
  linea:U('chaco',{casaca:'#a32c27',vueltas:'#d9c46a',pantalon:'#8f8f8c'}),
  linea2:U('chaco',{casaca:'#a32c27',vueltas:'#39523a',pantalon:'#a19c92'}),
  escocesa:U('gorra',{casaca:'#a32c27',vueltas:'#e0c24e',plumero:'#c8c0b0',sombrero:'#17171a',faldilla:1}),
  rifles:U('chaco',{casaca:'#2b4030',vueltas:'#141a16',pantalon:'#2f4234',correaje:'#1a1a1a',plumero:'#2f6b3a'}),
  kgl:U('chaco',{casaca:'#a32c27',vueltas:'#27386b',pantalon:'#8b8d90'}),
  portuguesa:U('chaco',{casaca:'#2c4a80',vueltas:'#c23b31',pantalon:'#d9d5c8'}),
  cazadores:U('chaco',{casaca:'#6b4a2c',vueltas:'#22313f',pantalon:'#6b4c30',correaje:'#22201d',plumero:'#3d7a42'}),
  espanola:U('chaco',{casaca:'#3a5688',vueltas:'#b7352c',pantalon:'#cfcabc',plumero:'#c0392b'}),
  longa:U('sombrero',{casaca:'#6a4e33',vueltas:'#a8342a',pantalon:'#53463a',sombrero:'#26221f',plumero:'#b03026',correaje:'#7a5a38'}),
  francesa:U('chaco',{casaca:'#26355f',vueltas:'#b8322b',pantalon:'#e4dfd0',plumero:'#c23a30',mochila:'#8a6a48'}),
  capote:U('chaco',{casaca:'#8c7f6c',vueltas:'#b8322b',pantalon:'#a89a84',plumero:'#3e7a46',mochila:'#8a6a48'}),
  ligera:U('chaco',{casaca:'#24335a',vueltas:'#c8ab4a',pantalon:'#24335a',plumero:'#3e7a46',mochila:'#8a6a48'}),
  guardia:U('colbac',{casaca:'#26355f',vueltas:'#c23a30',pantalon:'#f0ebdc',sombrero:'#1b1613',plumero:'#c23a30',mochila:'#8a6a48'}),
  josefina:U('chaco',{casaca:'#7a4b2a',vueltas:'#7a9ac0',pantalon:'#e0d9c6',plumero:'#c23a30'}),
  artBrit:U('chaco',{casaca:'#26365c',vueltas:'#b8322b',pantalon:'#8f8f8c'}),
  artFra:U('chaco',{casaca:'#1e2a4c',vueltas:'#c23a30',pantalon:'#1e2a4c',plumero:'#c23a30'}),
  paisano:U('sombrero',{casaca:'#4a3b2e',vueltas:'#c9b48a',pantalon:'#2f2a26',plumero:'#3a3029',correaje:'#4a3b2e',mochila:'#7a5f40'}),
  husar:U('colbac',{caballeria:1,casaca:'#28407c',vueltas:'#e6dfc8',pantalon:'#8f9196',sombrero:'#33241a',plumero:'#e8e6dc',mantilla:'#28407c'}),
  dragonLig:U('chaco',{caballeria:1,casaca:'#28407c',vueltas:'#c9a94a',pantalon:'#8f9196',mantilla:'#28407c'}),
  dragonPes:U('casco',{caballeria:1,casaca:'#a32c27',vueltas:'#27386b',pantalon:'#8f9196',sombrero:'#1d1c1f',acero:'#c9a24a',mantilla:'#7a2622'}),
  cabPort:U('chaco',{caballeria:1,casaca:'#2c4a80',vueltas:'#d9d5c8',pantalon:'#d9d5c8',mantilla:'#2c4a80'}),
  dragonFra:U('casco',{caballeria:1,casaca:'#2f5a3c',vueltas:'#c23a30',pantalon:'#e4dfd0',sombrero:'#c39a45',acero:'#c9a24a',mantilla:'#2f5a3c'}),
  cazadorFra:U('chaco',{caballeria:1,casaca:'#33613f',vueltas:'#d8b24a',pantalon:'#33613f',mantilla:'#33613f'}),
  mayorBrit:U('bicornio',{caballeria:1,casaca:'#4c5568',vueltas:'#c9b98a',pantalon:'#d9d5c8',plumero:'#1d1c1f',mantilla:'#a32c27',caballo:'#6a3d22'}),
  mayorFra:U('bicornio',{caballeria:1,casaca:'#26355f',vueltas:'#d8b24a',pantalon:'#f0ebdc',plumero:'#e8e6dc',mantilla:'#7a2622',caballo:'#b8b0a2'})
}
export const NOMBRES=Object.keys(TIPOS)
export const indiceTipo=n=>{const i=NOMBRES.indexOf(n);if(i<0)throw Error('Tipo desconocido '+n);return i}
export const esJinete=n=>!!TIPOS[n].caballeria
export function paleta(){
  const d=new Uint8Array(16*NOMBRES.length*4),claves=['piel','casaca','vueltas','pantalon','bota','sombrero','plumero','correaje','mochila','madera','acero','caballo','crin','mantilla','falda']
  NOMBRES.forEach((n,j)=>{
    const t=TIPOS[n];claves.forEach((c,i)=>{const v=parseInt(t[c].slice(1),16);d.set([v>>16,v>>8&255,v&255,255],(j*16+i)*4)})
    d.set([TOCADO[t.tocado]*8,t.faldilla?255:0,t.caballeria?255:0,255],(j*16+15)*4)
  })
  const x=new T.DataTexture(d,16,NOMBRES.length,T.RGBAFormat);x.minFilter=x.magFilter=T.NearestFilter;x.needsUpdate=true;return x
}
// ---- Movimiento de la figura, común a estampas y tropa cercana ----
// pose: 0 quieto, 1 marcha, 2 encara, 3 carga. fase: vueltas del paso.
export const POSAR=`
in uvec4 datos;
uniform highp sampler2D uPaleta;
flat out vec3 vTinte;out vec3 vN;
vec3 tono(int tipo,int ranura){return texelFetch(uPaleta,ivec2(ranura,tipo),0).rgb;}
mat2 giro(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 posar(int tipo,int pose,float fase,inout vec3 n){
  vec3 p=position;int hueso=int(datos.y),pieza=int(datos.z);vec4 meta=texelFetch(uPaleta,ivec2(15,tipo),0);
  int tocado=int(meta.r*255./8.+.5);bool falda=meta.g>.5,monta=meta.b>.5;
  bool apunta=pose>=2;
  if(pieza>0&&pieza<10&&pieza!=tocado)return vec3(0.);
  if(tipo==${indiceTipo('paisano')}&&(int(datos.x)==9&&hueso==3||int(datos.x)==10||int(datos.x)==8))return vec3(0.);
  // Los artilleros sirven la pieza sin fusil.
  if((tipo==${indiceTipo('artBrit')}||tipo==${indiceTipo('artFra')})&&(pieza==20||pieza==21)&&(int(datos.x)==${P.madera}||int(datos.x)==${P.acero}))return vec3(0.);
  if(pieza==11&&!falda)return vec3(0.);
  if(pieza==20&&apunta)return vec3(0.);if(pieza==21&&!apunta)return vec3(0.);
  float f=fase*6.28318;
  bool anda=pose==1||pose==3;
  if(monta){
    if(anda){
      float amp=pose==3?.55:.40,y=1.05,a=0.;
      if(hueso==5)a=sin(f);if(hueso==6)a=sin(f+(pose==3?.6:3.14));if(hueso==7)a=sin(f+(pose==3?2.9:3.14));if(hueso==8)a=sin(f+(pose==3?3.5:0.));
      if(hueso>=5&&hueso<=8){float z0=hueso<7?.56:-.7;vec2 q=vec2(p.z-z0,p.y-y);mat2 r=giro(a*amp*(p.y<.55?1.35:1.));q=r*q;p.z=q.x+z0;p.y=q.y+y;n.zy=r*n.zy;}
      p.y+=abs(sin(f))*(pose==3?.13:.03);if(hueso==9)p.z+=sin(f)*.03;
    }
  }else{
    if(anda&&(hueso==1||hueso==2)){float a=sin(f+(hueso==2?3.14159:0.))*(pose==3?.75:.46);vec2 q=vec2(p.z,p.y-.92);mat2 r=giro(a);q=r*q;if(p.y<.5)q.x-=max(0.,-cos(f+(hueso==2?3.14159:0.)))*.10;p.z=q.x;p.y=q.y+.92;n.zy=r*n.zy;}
    if(anda&&hueso==5){float a=-sin(f)*.35;vec2 q=vec2(p.z,p.y-1.4);mat2 r=giro(a);q=r*q;p.z=q.x;p.y=q.y+1.4;}
    if(anda){p.y+=abs(cos(f))*.035-.02;if(p.y>.92)p.z+=(p.y-.92)*(pose==3?.18:.05);}
    if(pose==2){if(hueso==2)p.z-=(.92-p.y)*.30;if(hueso==1)p.z+=(.92-p.y)*.22;}
  }
  // Diferencias de postura y ligeros cambios de mirada entre miembros de una fila.
  if(hueso==4){
    mat2 r=giro(.12*sin(fase*2.7)+(anda?.034*sin(f):0.));
    float z=monta?-.1:0.;p.xz=r*(p.xz-vec2(0.,z))+vec2(0.,z);n.xz=r*n.xz;
  }
  return p;
}`
// ---- Estampas ----
// Cada tipo ocupa una fila: 4 posturas × 16 vistas (8 giros × 2 inclinaciones). La última zona guarda a los caídos.
export const PITCH=[.16,.82],GIROS=8,POSTURAS=4
export function estampas(renderer,geos,pal,lado){
  const n=NOMBRES.length,cols=GIROS*PITCH.length*POSTURAS/2,filas=n*2+2,w=cols*lado,h=filas*lado
  const rt=new T.WebGLRenderTarget(w,h,{count:2,format:T.RGBAFormat,type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const m=material({side:T.DoubleSide,uniforms:{uPaleta:{value:pal},uTipo:{value:0},uPose:{value:0},uFase:{value:0},uCae:{value:0}},
    vertex:POSAR+`uniform int uTipo,uPose;uniform float uFase,uCae;
void main(){vec3 n=normal,p=posar(uTipo,uPose,uFase,n);
  if(uCae>.5){p=vec3(p.x,.18-p.z*.6,p.y-.95);n=vec3(n.x,-n.z,n.y);}
  int s=int(datos.x);vTinte=tono(uTipo,s);vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragment:`flat in vec3 vTinte;in vec3 vN;layout(location=1) out vec4 normal2;uniform highp mat4 viewMatrix2;
void main(){salida=vec4(vTinte,1.);vec3 n=normalize(vN);if(!gl_FrontFacing)n=n;normal2=vec4(n*.5+.5,1.);}`.replace('uniform highp mat4 viewMatrix2;','')})
  const esc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,20),malla=new T.Mesh(geos.infante,m);malla.frustumCulled=false;esc.add(malla)
  const antes=renderer.getClearColor(new T.Color()).clone(),alfa=renderer.getClearAlpha(),auto=renderer.autoClear
  geos.infante.instanceCount=geos.jinete.instanceCount=1
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.autoClear=false
  // No reconstruir las pirámides de las dos texturas por cada una de las 1.500 vistas.
  for(const t of rt.textures)t.generateMipmaps=false
  const celda=(c,f)=>{rt.viewport.set(c*lado,f*lado,lado,lado);rt.scissor.set(c*lado,f*lado,lado,lado);rt.scissorTest=true;renderer.setRenderTarget(rt)}
  NOMBRES.forEach((nombre,i)=>{
    const j=esJinete(nombre),R=j?1.55:1.28,cy=j?1.32:1.16;malla.geometry=j?geos.jinete:geos.infante
    Object.assign(cam,{left:-R,right:R,top:R,bottom:-R});cam.updateProjectionMatrix();m.uniforms.uTipo.value=i
    for(let q=0;q<POSTURAS;q++)for(let v=0;v<PITCH.length;v++)for(let g=0;g<GIROS;g++){
      // Posturas: quieto, paso con una pierna, paso con la otra, encara o carga
      m.uniforms.uPose.value=[0,j?3:1,j?3:1,j?3:2][q];m.uniforms.uFase.value=[0,.25,.75,.5][q];m.uniforms.uCae.value=0
      const a=g/GIROS*Math.PI*2,b=PITCH[v];cam.position.set(Math.sin(a)*Math.cos(b)*8,cy+Math.sin(b)*8,Math.cos(a)*Math.cos(b)*8);cam.up.set(0,1,0);cam.lookAt(0,cy,0);cam.updateMatrixWorld()
      const k=q*PITCH.length*GIROS+v*GIROS+g
      if(i===n-1&&k===POSTURAS*PITCH.length*GIROS-1)for(const t of rt.textures)t.generateMipmaps=true
      celda(k%cols,i*2+Math.floor(k/cols));renderer.render(esc,cam)
    }
    // Caído, visto desde arriba
    m.uniforms.uPose.value=0;m.uniforms.uCae.value=j?0:1;malla.geometry=geos.infante
    if(!j){cam.position.set(0,8,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld();celda(i%cols,n*2);renderer.render(esc,cam)}
  })
  rt.scissorTest=false;rt.viewport.set(0,0,w,h);renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.setClearColor(antes,alfa)
  return {rt,cols,filas,color:rt.textures[0],normal:rt.textures[1]}
}
