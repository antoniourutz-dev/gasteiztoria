// El montaje: qué se ve con cada frase. Cada toma empieza con una frase de la voz («f», y «d» segundos de más);
// lo que no diga lo hereda de su plano en guion.json. Textos, voz y duración no cambian.
// Cámaras: [x,z,alto,x,z,alto] del mapa, «u» o «via» como en el guion, o «p»: metros delante, a la derecha y de alto respecto a un personaje.
// «gente»: quién está, dónde y qué hace. «ficha»: el nombre que sale en pantalla.
const P=(p,a,b)=>[{p,c:a.slice(0,3),m:a.slice(3)},{p,c:b.slice(0,3),m:b.slice(3)}]
const RECADO={zarate:{x:-10240.1,z:1948.3,mira:[-10244.6,1949.2]},wellington:{gesto:'mando'},alava:{gesto:'mando',fase:40}}
const MIRADOR={wellington:{x:-12990,z:2512,mira:[-9000,1900]},alava:{x:-12991.2,z:2515.4,mira:[-9000,1700],gesto:'senala'}}
const RUEGO={wellington:{ade:0,lat:0,x:-600,z:-248.5,mira:[-604.6,-252.6],gesto:'mando'},alava:{ade:0,lat:0,x:-600.4,z:-252.1,mira:[-604.2,-248.9],gesto:'mando',fase:30}}
export const MONTAJE={
  // Dos hombres que se llaman José
  'convoy-2':[
    {f:0,camara:P('jose',[4.6,2.0,2.35,-.4,-.5,2.2],[3.5,1.35,2.4,0,-.2,2.35]),fov:[32,28],foco:[5,3.7],primer:1,ficha:'jose',gente:{jose:{via:'salvatierra',s:640,lat:-8.2,gesto:'mando'}}},
    {f:1}
  ],
  'convoy-3':[
    {f:0,camara:P('zarate',[3.3,1.5,1.7,0,-.25,1.4],[2.5,1.05,1.62,0,-.1,1.5]),fov:[33,28],foco:[3.6,2.7],primer:1,ficha:'zarate',gente:{zarate:{x:-9474.3,z:285.9,mira:[-9440,275],gesto:'suelto'}}},
    {f:1,camara:[[-9180,560,150,-9560,190,0],[-9250,470,95,-9530,220,0]],fov:[42,38],etiquetas:'lugares'}
  ],
  'llanada-2':[
    {f:0},
    {f:3,camara:[{u:'leval',c:[34,-26,4.2],m:[-14,8,1.2]},{u:'leval',c:[27,-20,2.6],m:[-14,8,1.5]}],fov:[40,35],foco:[34,28],etiquetas:''}
  ],
  'llanada-4':[
    {f:0,camara:P('wellington',[4.4,-3.1,2.5,.2,.5,2.3],[3.2,-2.0,2.5,.2,.2,2.42]),fov:[34,29],foco:[5.4,3.8],primer:1,ficha:'wellington',gente:MIRADOR},
    {f:1}
  ],
  'puebla-1':[
    {f:0,gente:{morillo:{fuera:1}}},
    {f:1,camara:P('morillo',[4.6,1.9,1.55,-.6,-.3,1.35],[3.3,1.25,1.6,0,-.15,1.5]),fov:[34,29],foco:[5,3.5],primer:1,ficha:'morillo',gente:{morillo:{}}}
  ],
  'puebla-3':[
    {f:0,camara:P('morillo',[3.3,-2.2,1.6,0,.25,1.4],[2.6,-1.6,1.6,0,.1,1.5]),fov:[34,30],foco:[3.9,3.1],primer:1,ficha:'morillo',gente:{morillo:{ade:-9,gesto:'arenga'}}},
    {f:2,gente:{cadogan:{ade:-7}}},
    {f:3,claro:[34,3],camara:P('cadogan',[4.6,-2.3,1.6,0,.1,1.25],[4.0,-1.8,1.5,0,.1,.9]),fov:[33,31],foco:[5.2,4.2],primer:1,ficha:'cadogan',gente:{cadogan:{ade:-7,gesto:'arenga',cae:2.4}}}
  ],
  'campesino-1':[
    {f:0,camara:P('zarate',[2.9,-1.15,1.62,0,.1,1.42],[2.25,-.8,1.58,0,.05,1.5]),fov:[31,27],foco:[3.1,2.4],primer:1,ficha:'zarate',gente:RECADO},
    {f:2,claro:[40,0],camara:P('zarate',[-1.9,1.35,1.95,4.6,-.1,2.25],[-1.5,1.2,2.0,4.6,-.1,2.4]),fov:[31,27],foco:[7,6.5],ficha:'wellington',etiquetas:'',gente:RECADO},
    {f:3,camara:[[-9390,390,46,-9474,286,0],[-9420,370,34,-9474,286,1]],fov:[40,36],foco:[0,0],etiquetas:'lugares'}
  ],
  'campesino-2':[
    {f:0,hora:[11.9,11.905],camara:P('zarate',[6.4,2.4,1.75,-3,-.2,1.3],[5.2,1.7,1.7,-3,-.1,1.4]),fov:[36,32],foco:[6.6,5.4],primer:1,etiquetas:'',gente:{zarate:{u:'kempt',ade:6}}},
    {f:1,hora:[12.0,12.05],camara:[[-8950,560,330,-9800,120,0],[-9050,520,290,-9750,150,0]],fov:[42,39],etiquetas:'unidades'},
    {f:2,gente:{zarate:{}}}
  ],
  'campesino-3':[
    {f:0,camara:[{u:'fc2',b:0,c:[-7,15,2.6],m:[12,-8,1]},{u:'fc2',b:0,c:[-5.5,13,2.2],m:[12,-8,1]}],fov:[42,37],foco:[11,9],etiquetas:''},
    {f:1,claro:[34,3],camara:P('zarate',[4.4,1.9,1.7,0,-.2,1.2],[4.0,1.6,1.8,0,-.1,.7]),fov:[34,32],foco:[4.5,4],primer:1,ficha:'zarate',etiquetas:'',gente:{zarate:{cae:1.1}}},
    {f:2,claro:[30,3.2],camara:P('zarate',[5.2,2.4,2.1,-1.5,-.1,.55],[7.8,3.4,3.3,-4,0,.9]),fov:[36,38],foco:[5,8],etiquetas:'',gente:{zarate:{cae:-9}}}
  ],
  'gamarra-1':[{f:0,ficha:'graham',cita:1,dura:9}],
  'gamarra-2':[{f:0,ficha:'robinson',cita:1,dura:7.5}],
  'gamarra-4':[{f:0,ficha:'longa',dura:5.5}],
  'gamarra-3':[
    {f:0},
    {f:2,camara:[[1090,-3420,34,1235,-3235,4],[1120,-3390,26,1235,-3238,4]],fov:[42,38],foco:[0,0],puente:false,etiquetas:''}
  ],
  'centro-1':[
    {f:0,camara:[[-8230,-900,70,-8420,-420,0],[-8180,-760,46,-8400,-330,0]],fov:[42,38],foco:[0,0],etiquetas:'unidades'},
    {f:2,camara:P('picton',[4.9,2.1,2.5,0,-.2,2.35],[3.8,1.5,2.5,0,0,2.45]),fov:[32,28],foco:[5.4,4.1],primer:1,ficha:'picton',gente:{picton:{alza:1}}}
  ],
  'desbandada-1':[
    {f:0,camara:P('jose',[5,2,2.5,0,-.6,2.3],[3.7,1.2,2.45,0,-.3,2.4]),fov:[32,28],foco:[5.2,3.9],primer:1,ficha:'jose',gente:{jose:{},jourdan:{}}},
    {f:1,camara:[[2050,-5600,150,2650,-4500,0],[2150,-5450,130,2700,-4300,0]],fov:[42,39],foco:[0,0],etiquetas:'unidades'},
    {f:2,camara:[[-900,350,190,900,-560,0],[-650,260,165,1100,-560,0]],fov:[42,39],foco:[0,0],etiquetas:'lugares'}
  ],
  'desbandada-3':[
    {f:0},
    {f:2,camara:P('jose',[10,3.4,2.0,-2,-.6,1.9],[7,2.6,2.1,-1,-.3,2.0]),fov:[36,32],foco:[10,7],primer:1,ficha:'jose',etiquetas:'',gente:{jose:{via:'salvatierra',s:1150,paso:10,lat:13}}}
  ],
  'ciudad-1':[
    {f:0,camara:[[-607.4,-249.6,2.5,-600,-250.5,2.15],[-605.9,-249.9,2.5,-600,-250.6,2.3]],fov:[31,29],encuadreVertical:[-.23,-.26],foco:[7,5.6],primer:1,ficha:'alava',etiquetas:'',gente:RUEGO},
    {f:1}
  ],
  'despues-2':[
    {f:0,camara:P('jose',[-7,-3.2,2.6,8,1.2,2],[-9,-4.2,3.2,8,1.4,2]),fov:[36,38],foco:[8,10],etiquetas:'',gente:{jose:{via:'salvatierra',s:5600,paso:1.6,lat:2}}},
    {f:1}
  ],
  'despues-3':[
    {f:0,camara:[[-9446,330,7,-9476,280,1.5],[-9449,325,4.6,-9476,280,2]],fov:[42,36]}
  ]
}
