// Catedral Nueva por fases de obra. Planta del catastro y alturas del LiDAR; huecos y contrafuertes interpretados.
import {Obra,SIEMPRE,taller} from './obra.mjs'
const {cos,sin,PI,hypot}=Math
const SUELO=10.2
// u: hacia los pies del templo, al este. v: hacia el sur. h: altura sobre el suelo.
const situar=(u,v,h=0)=>[-365.7+.9692*u+.2463*v,SUELO+h,103.3-.2463*u+.9692*v]
const piedra=0xd9cdb4,clara=0xe6dcc6,gris=0xc3b8a2,teja=0xa9583d,plano=0xb7b0a4,vidrio=0x3c4c62

export function catedralNueva(obra=new Obra()){
  const {muro,caja,fuste,poligono,suelo,cubierta,quad,tri}=taller(obra,situar)
  const f=(a,b,c,e=1)=>obra.fase(a,b,c,e),sube=(a,b)=>obra.crece(SUELO+a,SUELO+b)
  const ventanas=(L,paso,o)=>Array.from({length:Math.floor(L/paso)},(_,i)=>({c:(i+.5)*L/Math.floor(L/paso),vidrio,...o}))
  const CU=-32,anillo=(r,n=9)=>Array.from({length:n+1},(_,i)=>{const a=-PI/2-PI*i/n;return [CU+r*cos(a),r*sin(a)]})
  const fuera=anillo(24),medio=anillo(16),alto=anillo(7.4)
  const largo=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])

  // 1907-1914: cripta, muros y pilares hasta unos ocho metros. Ahí se queda hasta 1946.
  f(1907,1914);sube(-4,8)
  fuera.slice(1).forEach((b,i)=>muro(fuera[i],b,-4,8,1.6,[{c:largo(fuera[i],b)/2,w:1.6,y0:2,y1:5,vidrio}],piedra))
  for(const s of [-1,1]){
    muro([CU,s*24],[-11.6,s*24],-4,8,1.6,ventanas(20,6.6,{w:1.6,y0:2,y1:5}),piedra)
    muro([3.6,s*22.8],[46,s*22.8],-4,8,1.6,ventanas(42,6,{w:1.6,y0:2,y1:5}),piedra)
    for(const u of [-11.6,3.6])muro([u,s*22.8],[u,s*31.5],-4,8,1.6,[],piedra)
    muro([-11.6,s*31.5],[3.6,s*31.5],-4,8,1.8,[{c:7.6,w:3.4,y0:0,y1:4,vidrio:0x4a3a2e}],piedra)
    for(let u=6.6;u<46;u+=6)caja(u,s*24.3,-4,8,1.5,1.6,gris)
  }
  muro([46,-22.8],[46,22.8],-4,8,1.6,[{c:22.8,w:4.4,y0:0,y1:4.6}],piedra)
  for(const s of [-1,1])for(const v of [7,15])for(let u=9.6;u<44;u+=6)fuste(u,s*v,0,8,1.1,1.1,8,gris)

  // 1946-1949: la girola y las capillas de la cabecera.
  f(1946,1949);sube(8,27)
  const falda=(a,b,A,B,h0,h1)=>quad([...a,h0],[...b,h0],[...B,h1],[...A,h1],teja,3)
  fuera.slice(1).forEach((b,i)=>{
    const a=fuera[i],L=largo(a,b)
    muro(a,b,8,21.4,1.6,[{c:L/2,w:2.6,y0:10,y1:15.4,vidrio,luces:2}],piedra)
    falda(a,b,alto[i],alto[i+1],21.6,26)
    const g=-PI/2-PI*(i+1)/9;if(i<8)caja(CU+24.6*cos(g),24.6*sin(g),-4,23,1.7,2.4,gris,5,g)
  })
  for(const s of [-1,1]){
    muro([CU,s*24],[-11.6,s*24],8,21.4,1.6,ventanas(20,6.6,{w:2.6,y0:10,y1:15.4,luces:2}),piedra)
    falda([CU,s*24],[-11.6,s*24],[CU,s*7.4],[-11.6,s*7.4],21.6,26)
  }
  // Hasta 1952: presbiterio alto, brazo y portada del norte, torreón del crucero.
  f(1949,1952);sube(20,48)
  alto.slice(1).forEach((b,i)=>{
    const a=alto[i],L=largo(a,b);muro(a,b,22,36.6,1.2,[{c:L/2,w:1.4,y0:28,y1:32.6,vidrio}],piedra)
    tri([CU+(a[0]-CU)*1.09,a[1]*1.09,36.4],[CU+(b[0]-CU)*1.09,b[1]*1.09,36.4],[CU,0,40.8],teja,3)
  })
  for(const s of [-1,1])muro([CU,s*7.4],[-11.6,s*7.4],22,36.6,1.2,ventanas(20,5,{w:2,y0:28,y1:32.4,luces:2}),piedra)
  cubierta([CU,0],[-10,0],14.8,36.6,40.8,teja,3,{testero:null})
  const brazo=s=>{
    for(const u of [-11.6,3.6])muro([u,s*7.4],[u,s*31.5],8,35.6,1.5,[{c:18,w:2,y0:26,y1:31,vidrio,luces:2}],piedra)
    muro([-11.6,s*31.5],[3.6,s*31.5],8,35.6,1.8,[{c:7.6,w:6,y0:15,y1:25,vidrio:0x54617c,luces:4}],piedra)
    for(const u of [-12.2,4.2])caja(u,s*32,-4,37.5,2.4,2.4,gris)
    cubierta([-4,s*6],[-4,s*32.2],15.2,35.6,40.4,teja,3,{testero:piedra})
  }
  sube(8,41);brazo(-1)
  sube(26,48)
  muro([-12,-7.6],[4,-7.6],30,45.2,1.4,ventanas(16,4,{w:1.4,y0:39.6,y1:42.6}),clara)
  muro([-12,7.6],[4,7.6],30,45.2,1.4,ventanas(16,4,{w:1.4,y0:39.6,y1:42.6}),clara)
  for(const u of [-12,4])muro([u,-7.6],[u,7.6],30,45.2,1.4,ventanas(15.2,3.8,{w:1.4,y0:39.6,y1:42.6}),clara)
  fuste(-4,0,45.2,47.6,11.8,2,4,teja,3)

  // 1964-1969: brazo sur y las cinco naves, ya sin arbotantes.
  f(1964,1968);sube(8,41);brazo(1)
  for(const s of [-1,1]){
    muro([3.6,s*22.8],[46,s*22.8],8,20.8,1.6,ventanas(42,6,{w:2.4,y0:10.6,y1:15,luces:2}),piedra)
    for(let u=6.6;u<46;u+=6)caja(u,s*24.3,8,21.6,1.5,1.6,gris)
    falda([3.6,s*23.6],[46,s*23.6],[3.6,s*7.2],[46,s*7.2],20.8,26.4)
    muro([4,s*7.2],[45,s*7.2],22,35.6,1.3,ventanas(41,6,{w:2.8,y0:28,y1:31.6,luces:3}),piedra)
  }
  cubierta([4,0],[45.4,0],14.4,35.6,39.4,teja,3,{testero:piedra})
  muro([46,-22.8],[46,22.8],8,21,1.6,[],piedra)
  for(const s of [-1,1])tri([46,s*7.2,21],[46,s*22.8,21],[46,s*7.2,26.2],piedra,5)
  muro([45.4,-8],[45.4,8],21,36,1.6,[{c:8,w:7.4,y0:23,y1:27,vidrio:0x54617c,luces:4}],piedra)
  for(const s of [-1,1])caja(45,s*8.6,-4,41.5,3,3,gris)

  // 1969-1973: el pórtico con terraza ocupa el lugar de las torres previstas.
  f(1969,1973);sube(-4,21)
  const frente=[[46.8,-19.6],[53,-18.6],[55.4,-12],[57,-5.6],[57,5.6],[55.4,12],[53,18.6],[46.8,19.6]]
  frente.slice(1).forEach((b,i)=>{
    const a=frente[i],L=largo(a,b),puerta=i>1&&i<5
    muro(a,b,-4,19.8,1.5,puerta?[{c:L/2,w:L*.62,y0:0,y1:9,vidrio:0x3a3028}]:[],clara)
  })
  suelo(frente,19.6,plano,2)
  return obra
}
