// Color interpretado para los vuelos en blanco y negro: arbolado y sombra, huerta, tierra y firme claro.
export const COLOREAR=`
vec3 colorear(vec3 f){
  float l=clamp((dot(f,vec3(.33))-.10)*1.18,0.,1.);
  vec3 c=mix(vec3(.17,.20,.13),vec3(.36,.39,.23),smoothstep(.02,.30,l));
  c=mix(c,vec3(.58,.54,.37),smoothstep(.30,.56,l));c=mix(c,vec3(.78,.72,.58),smoothstep(.56,.86,l));
  return mix(vec3(l)*vec3(1.03,1.,.93),c,.8);
}
`
