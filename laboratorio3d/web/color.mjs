// Color de los vuelos antiguos. En los de blanco y negro lo pone `tinte` (tinte.py): a la izquierda, el color estimado de
// cada zona, a 4 m por píxel; a la derecha, cuánta luz tenía la foto allí. El detalle es siempre el de la fotografía.
// Los vuelos en color solo se nivelan: `nivel` guarda el negro, el recorrido y la curva de cada canal.
import * as T from 'three'
import {movil} from './equipo.mjs'
export const COLOREAR=`
uniform sampler2D tinte; uniform mat3 nivel; uniform float tinteK;
vec3 colorear(vec3 f,vec2 m,float calma){
  if(tinteK<.5)return pow(clamp((f-nivel[0])/nivel[1],0.,1.),nivel[2]);
  vec2 q=clamp((m+3000.)/6000.,.001,.999)*vec2(.5,1.);
  float g=pow(dot(f,vec3(.3333)),2.2),luz=pow(texture2D(tinte,q+vec2(.5,0.)).g,2.2);
  vec3 c=pow(texture2D(tinte,q).rgb,vec3(2.2));
  c*=clamp(pow((g+.012)/(luz+.012),mix(.86,.52,calma)),.22,2.6);
  return pow(c,vec3(1./2.2));
}
`
const NIVEL={13:[.04,.13,.12,.89,.82,.70,.90,.65,.62]},ANIO={10:1932,11:1956,12:1977,13:1991},hechos=new Map()
const vacio=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);vacio.needsUpdate=true
// Un juego de uniformes por época. El tinte se pide la primera vez y se queda.
export function color(n,base,aviso){
  if(hechos.has(n))return hechos.get(n)
  const u={tinte:{value:vacio},tinteK:{value:0},nivel:{value:new T.Matrix3().fromArray(NIVEL[n]||[0,0,0,1,1,1,1,1,1])}}
  hechos.set(n,u)
  if(ANIO[n])fetch(base+'piel/tinte-'+ANIO[n]+(movil?'-m':'')+'.webp').then(r=>r.ok?r.blob():Promise.reject(Error('tinte '+r.status))).then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(im=>{
    const t=new T.Texture(im);t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.onUpdate=()=>{im.close();t.onUpdate=null};t.needsUpdate=true
    u.tinte.value=t;u.tinteK.value=1;aviso(true)
  }).catch(e=>console.error(e))
  return u
}
