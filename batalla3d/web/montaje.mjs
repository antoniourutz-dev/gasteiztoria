// El montaje: qué se ve con cada frase. Cada toma empieza con una frase de la voz («f», y «d» segundos de más);
// lo que no diga lo hereda de su plano en guion.json. Textos, voz y duración no cambian.
// Cámaras: [x,z,alto,x,z,alto] del mapa, «u»/«via» como en el guion, o «p»: metros delante, a la derecha y de alto respecto a un personaje.
// «gente»: quién está y qué hace. «ficha»: el nombre que sale en pantalla.
const P=(p,a,b)=>[{p,c:a.slice(0,3),m:a.slice(3)},{p,c:b.slice(0,3),m:b.slice(3)}]
export const MONTAJE={
  'campesino-1':[
    {f:0,camara:P('zarate',[3.4,1.5,1.62,0,-.1,1.42],[2.5,1.0,1.58,0,-.05,1.5]),fov:[30,27],foco:[3.6,2.7],ficha:'zarate',primer:1,gente:{zarate:{},wellington:{gesto:'mando'},alava:{}}},
    {f:2,camara:P('zarate',[-3.2,1.6,1.7,6,-1.2,2.1],[-2.7,1.3,1.68,6,-1.0,2.15]),fov:[36,33],foco:[8,7],ficha:'wellington',gente:{zarate:{},wellington:{gesto:'mando'},alava:{}}},
    {f:3,hora:[11.324,11.326],camara:[[-9390,390,46,-9474,286,0],[-9420,370,34,-9474,286,1]],fov:[40,36],foco:[0,0],etiquetas:'lugares'}
  ],
  'centro-1':[
    {f:0},
    {f:2,camara:P('picton',[5.2,2.4,2.5,0,0,2.35],[4.1,1.7,2.45,0,0,2.42]),fov:[30,27],foco:[5.6,4.4],primer:1,ficha:'picton',gente:{picton:{gesto:'senala'}}}
  ],
  'desbandada-1':[
    {f:0,camara:P('jose',[5,2,2.5,0,-.6,2.3],[3.7,1.2,2.45,0,-.3,2.4]),fov:[32,28],foco:[5.2,3.9],primer:1,ficha:'jose',gente:{jose:{},jourdan:{gesto:'senala'}}},
    {f:1},{f:2}
  ]
}
