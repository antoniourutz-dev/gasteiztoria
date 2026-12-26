// Color interpretado para los vuelos en blanco y negro: sombra y arbolado, huerta, tierra y firme claro.
// De cerca, cuando la foto ya no da más definición, `calma` baja el contraste para que las manchas no confundan.
export const COLOREAR=`
vec3 colorear(vec3 f,float calma){
  float l=clamp((dot(f,vec3(.33))-.10)*1.18,0.,1.);
  l=mix(l,.46+.42*(l-.42),calma);
  vec3 c=mix(vec3(.22,.235,.175),vec3(.37,.39,.25),smoothstep(.02,.30,l));
  c=mix(c,vec3(.58,.54,.37),smoothstep(.30,.56,l));c=mix(c,vec3(.78,.72,.58),smoothstep(.56,.86,l));
  return mix(vec3(l)*vec3(1.03,1.,.93),c,.8);
}
`
