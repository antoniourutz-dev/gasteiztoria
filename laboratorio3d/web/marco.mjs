// Dos encuadres: el del atlas (X al este, Z al sur, el de las fichas y los paseos) y el métrico del
// levantamiento (EPSG:25830 respecto a 526750, 4743800). Es la inversa de `matrix` en mundo3d/web/data/city.json.
const A=9314.800627062014,B=-35.99256933624819,C=35.0805652807021,D=9015.963936041362
const DX=526750-526728.1653238231+4440.649530118226,DZ=4744113.050241958-4743800+4755.553762549423
const det=A*D-C*B
export function aAtlas(x,z){
  const p=x+DX,q=z+DZ
  return [((D*p-C*q)/det-.48)*9300,((A*q-B*p)/det-.53)*9040]
}
// Columnas de la transformación, para una matriz de la escena.
const o=aAtlas(0,0),i=aAtlas(1,0),k=aAtlas(0,1)
export const matriz=[i[0]-o[0],0,i[1]-o[1],0, 0,1,0,0, k[0]-o[0],0,k[1]-o[1],0, o[0],0,o[1],1]
export function aMetros(x,z){
  const u=.48+x/9300,v=.53+z/9040
  return [A*u+C*v-DX,B*u+D*v-DZ]
}
// Primera muralla (siglo XI), en metros. Sigue los lienzos conservados tras la Correría y el fondo de las parcelas;
// entre ellos el trazado es interpretado.
export const muralla=[[8,-512],[-24,-507],[-52,-496],[-66,-468],[-72,-430],[-69,-395],[-66,-345],[-60,-295],[-57,-240],[-57,-190],[-49,-152],[-38,-122],[-6,-107],[42,-118],[72,-122],[108,-136],[116,-190],[106,-265],[93,-330],[77,-390],[62,-440],[47,-472],[34,-500],[8,-512]]
