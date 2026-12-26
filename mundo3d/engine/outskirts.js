// El resto de Vitoria alrededor del plano del paseo: edificios del catastro con su altura medida, suelo y árboles.
// Los datos los prepara mundo3d/tools/alrededores.py. Cada edificio aparece en la época en la que ya existía; donde
// aún no había ciudad se ven campos. Las ventanas no son geometría: las pinta el sombreado.
const PLAIN = {}; // rejillas de altura y de suelo, cuando ya se han descargado
async function loadPlain() {
  const r = await fetch("/3d-assets/paseo/data/alrededores.bin");
  if (!r.ok) throw Error("alrededores " + r.status);
  const raw = await new Response(r.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer(),
    size = new DataView(raw).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  let at = 4 + size;
  const byte = (n) => new Uint8Array(raw, (at += n) - n, n),
    word = (n) => {
      const low = byte(n),
        high = byte(n);
      return Int16Array.from(low, (v, i) => v | (high[i] << 8));
    },
    column = (n) => {
      const a = word(n);
      for (let i = 1; i < n; i++) a[i] += a[i - 1];
      return a;
    },
    several = (k, make) => Array.from({ length: k }, make);
  const { casas: n, paredes, puntos, caras, suelo } = head;
  const d = {
    head,
    era: byte(n),
    kind: byte(n),
    storey: byte(n),
    house: several(4, () => word(n)), // cota baja, paredes, puntos y caras de la cubierta
    wall: several(9, () => column(paredes)), // ax, az, bx, bz, alto en a, alto en b, desde, largo, alero
    roof: several(3, () => column(puntos)),
    faces: word(caras),
  };
  PLAIN.x = head.x;
  PLAIN.z = head.z;
  PLAIN.h = column(head.x.length * head.z.length);
  PLAIN.side = suelo[0];
  PLAIN.step = suelo[1];
  PLAIN.origin = suelo.slice(2);
  PLAIN.code = byte(suelo[0] ** 2);
  d.tree = [byte(head.arboles), column(head.arboles), column(head.arboles)];
  return d;
}
// Suelo de una celda: primera época urbanizada (0, nunca) y verde de hoy.
function plainCode(x, z) {
  if (!PLAIN.code) return -1;
  const i = floor((x - PLAIN.origin[0]) / PLAIN.step),
    j = floor((z - PLAIN.origin[1]) / PLAIN.step);
  return i < 0 || j < 0 || i >= PLAIN.side || j >= PLAIN.side ? 0x30 : PLAIN.code[j * PLAIN.side + i];
}
function plainHeight(x, z) {
  const cell = (axis, v) => {
      let a = 0,
        b = axis.length - 2;
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (axis[m] <= v) a = m;
        else b = m - 1;
      }
      return [a, fraction((v - axis[a]) / (axis[a + 1] - axis[a]))];
    },
    [i, u] = cell(PLAIN.x, x),
    [j, v] = cell(PLAIN.z, z),
    w = PLAIN.x.length,
    k = j * w + i,
    h = PLAIN.h;
  return mixAt(mixAt(h[k], h[k + 1], u), mixAt(h[k + w], h[k + w + 1], u), v) / 10;
}

const glslFarView = `
 uniform vec3 eye,rightAxis,upAxis,forward;uniform vec2 scale;
 uniform mat3 cascade;uniform vec3 cascadeCentre;uniform bool depthOnly;
 out vec3 pos;out vec3 soft;out vec2 uv;flat out vec3 tint;flat out int id;
 void place(vec3 p){
  pos=p;soft=vec3(0.);uv=vec2(0.);tint=vec3(1.);id=0;
  vec3 d=p-eye;float z=dot(d,forward);
  gl_Position=depthOnly?vec4(cascade*(p-cascadeCentre),1.):vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00012-.12,z);
 }`;
const glslFarHouse = `
 layout(location=0) in vec4 point; // decímetros; el cuarto, la semilla de la casa
 layout(location=1) in vec4 wall;  // desde el arranque de la pared, largo, bajo el alero y alto de planta
 layout(location=2) in vec4 kindOf;// clase, plantas, cubierta
 ${glslFarView}
 out vec2 at;flat out vec4 frame;flat out vec3 sort;
 void main(){
  place(point.xyz*.1);at=vec2(wall.x,wall.z)*.1;
  frame=vec4(wall.y*.1,wall.w*.05,point.w,kindOf.y);sort=kindOf.xzw;
 }`;
const glslFarDepth = `void main(){}`;
// Una fachada vista a más de treinta metros: huecos, persianas, terrazas y locales, con el borde filtrado al píxel.
const glslFarFront = `${glslScene}
 in vec2 at;flat in vec4 frame;flat in vec3 sort;
 float cover(float x,float a,float b,float w){return clamp((min(x+w*.5,b)-max(x-w*.5,a))/w,0.,1.);}
 float rect(vec2 p,vec4 r,vec2 w){return cover(p.x,r.x,r.z,w.x)*cover(p.y,r.y,r.w,w.y);}
 vec3 rgb(int c){return pow(vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.,vec3(2.2));}
 vec3 paint(int kind,float h){
  int k=int(h*6.999);
  if(kind==0)return rgb(int[7](0xe6d6ba,0xe2c29f,0xd6b49b,0xe9d8bd,0xe6c6a9,0xdfc9ac,0xd1b795)[k]);
  if(kind==1)return rgb(int[7](0xb98a6c,0xd9c3a5,0xa87556,0xe0d2ba,0xb27a5c,0xddd0bb,0xc49a7c)[k]);
  if(kind==2)return rgb(int[7](0xe6dfd1,0xd9cbb5,0xc9a586,0xeae6db,0xd4d2ca,0xbf8f70,0xdcd3c4)[k]);
  if(kind==3)return rgb(int[7](0xc9cbc6,0xd5d1c5,0xb4babc,0xcfc8ba,0xa9b0b0,0xc7bda9,0xd8d8d4)[k]);
  return rgb(int[7](0xd8c9b2,0xcdbda4,0xdcd3c2,0xb9805f,0xd5d3cb,0xc3b8a6,0xcfae92)[k]);
 }
 void main(){
  vec3 off=eye-pos;float dist=length(off);vec3 V=off/dist;
  vec3 G=normalize(cross(dFdx(pos),dFdy(pos)));if(dot(G,V)<0.)G=-G;
  int kind=int(sort.x+.5);float seed=fract(frame.z*.61803+.137),height=pos.y-sort.z,low=max(.004,dist*1e-4);
  vec3 base,N=G;float rough=.86,glass=0.,lit=0.,shade=1.;vec3 glow=vec3(0.);
  vec2 w=max(fwidth(at),vec2(low));
  float mottled=texture(noise,vec2(pos.x+pos.z,pos.y*.5)*.043).r;
  if(sort.y>.5){
   // Cubierta: teja en las casas viejas y en las de faldones, grava o chapa en las demás.
   bool tile=sort.y>1.5;int k=int(seed*4.999);
   base=tile?rgb(int[5](0xa8573b,0x9c4f38,0xb0644a,0x985038,0xa65f45)[k]):kind==3?rgb(int[5](0xb9bdbd,0xc3c6c4,0xa9aeae,0xb3a08f,0xc9c9c2)[k]):rgb(int[5](0xa8a49c,0x99968f,0xb4b0a8,0x8f8d88,0xa39b8e)[k]);
   base*=mix(vec3(.68,.66,.62),vec3(1.16,1.1,1.05),texture(noise,pos.xz*.061).r);
   rough=tile?.8:.9;
  }else{
   base=paint(kind,seed);
   float storey=frame.y,rows=max(frame.w,1.),L=frame.x,old=float(kind==0),h2=fract(seed*13.7),h3=fract(seed*29.3);
   float pitch=kind==0?2.5+.6*h2:kind==3?5.5+2.*h2:kind==4?2.6+h2:2.9+.7*h2;
   float cols=max(1.,floor(L/pitch+.35)),cw=L/cols,fx=clamp(at.x/cw,0.,cols-.001),c=floor(fx);
   float fl=max(at.y,0.)/storey,row=floor(fl);
   vec2 p=vec2((fx-c-.5)*cw,(fl-row)*storey); // al eje del hueco y bajo el techo de la planta
   float hc=hash12(vec2(c,frame.z)),mirrorCol=hash12(vec2(min(c,cols-1.-c),frame.z*1.7)),hw=hash12(vec2(c+row*17.,frame.z*.37+row));
   bool ground=row>=rows-1.,under=row>=rows,blind=L<2.6||(kind!=4&&h3>.93);
   vec3 dark=vec3(.018,.022,.026),frameTone=mix(vec3(.72),vec3(.12,.09,.07),step(.62,h2));
   float hole=0.,rail=0.,border=0.,recess=0.,shutter=0.;vec3 railTone=vec3(.03),shutterTone=mix(vec3(.62,.6,.55),vec3(.26,.2,.15),step(.6,h3));
   if(!blind&&!under&&at.y>0.){
    if(ground&&kind!=3){
     // Locales, portales y persianas metálicas.
     float half0=cw*(.36+.08*h2);vec4 r=vec4(-half0,.55,half0,storey-.25*step(.5,hc));
     hole=rect(p,r,w);border=rect(p,r+vec4(-.12,-.12,.12,0.),w)-hole;
     shutter=hole*step(.68,hw);shutterTone=mix(vec3(.3,.31,.32),vec3(.2,.13,.09),old);
     base=mix(base,base*mix(vec3(.62),vec3(.8,.76,.7),h3),cover(p.y,.1,storey,w.y)*step(.35,h3));
     if(kind!=4&&old<.5)base=mix(base,mix(vec3(.5,.06,.05),mix(vec3(.05,.14,.3),vec3(.75,.72,.66),step(.6,hw)),step(.3,hw)),cover(p.y,.12,.5,w.y)*step(hc,.42)*.8);
    }else if(kind==0){
     // Balcones de reja; el último piso suele llevar ventanas más bajas.
     float tall=row<.5?.62:1.;vec4 r=vec4(-.55,storey*.16,.55,storey*(tall<.9?.66:.96));
     hole=rect(p,r,w);border=rect(p,r+vec4(-.16,-.16,.16,.05),w)-hole;frameTone=min(base*1.35,vec3(.8));
     shutter=hole*step(.55,hw)*step(fract(p.x*9.),.8);shutterTone=mix(vec3(.16,.11,.07),vec3(.09,.15,.11),step(.5,h2));
     rail=tall*rect(p,vec4(-.8,storey*.62,.8,storey*.97),w)*.42;
     shade*=1.-.35*tall*cover(p.y,storey*.97,storey,w.y)*cover(p.x,-.85,.85,w.x);
    }else if(kind==3){
     hole=step(.35,h2)*rect(p,vec4(-cw*.44,.7,cw*.44,1.7),w)*step(row,.5);
     float gate=ground?step(.6,hc)*rect(p,vec4(-1.9,storey-4.2,1.9,storey),w):0.;
     base=mix(base,vec3(.12,.17,.22)+.25*h3,gate*.8);
     shade*=1.-.10*(.5+.5*sin(at.x*9.))*(1.-smoothstep(.1,.35,w.x));
    }else if(kind==4){
     vec4 r=vec4(-cw*.40,storey*.25,cw*.40,storey*.80);hole=rect(p,r,w);border=rect(p,r+vec4(-.08),w)*0.;
     shutter=hole*step(.72,hw)*step(p.y,storey*(.3+.4*hc));
    }else{
     // Bloques de pisos: ventanas con persiana, terrazas con su antepecho y paños ciegos.
     float type=mirrorCol;
     if(type<.36&&cw>2.4){
      float half1=cw*.5-.18;vec4 r=vec4(-half1,.32,half1,storey-1.05);
      recess=rect(p,r,w);hole=recess*rect(p,vec4(-half1*.62,.5,half1*.62,storey),w)*.85;
      rail=rect(p,vec4(-half1-.1,storey-1.05,half1+.1,storey),w);
      railTone=h3<.45?base*.92:h3<.75?mix(base,vec3(.7),.7):vec3(.06,.065,.07);
      shutter=hole*step(.7,hw)*step(p.y,storey*.45);
     }else if(type<.9){
      float half1=type>.74?.42:.72+.2*h2;vec4 r=vec4(-half1,.45,half1,storey-1.05);
      hole=rect(p,r,w);border=rect(p,r+vec4(-.07,-.07,.07,.1),w)-hole;
      float fall=hw<.35?0.:hw<.8?.28+.5*fract(hw*7.):1.;
      shutter=hole*(1.-cover(p.y,mix(.45,storey-1.05,fall),storey,w.y));
      frameTone=mix(frameTone,min(base*1.25,vec3(.8)),.4);
     }
     // Canto del forjado.
     if(h2>.55)base=mix(base,min(base*1.35,vec3(.78)),cover(p.y,storey-.16,storey+.05,w.y)*.7);
    }
   }
   float wide=texture(noise,vec2((pos.x+pos.z)*.21,pos.y*.021)).g;
   base*=mix(.80,1.14,mottled)*mix(.86,1.08,wide);
   if(dist<90.)base*=mix(1.,.72+.56*texture(albedo,vec3(at*.43,16.)).a,1.-smoothstep(35.,90.,dist));
   // Alero y manchas bajo la cornisa.
   shade*=1.-.45*cover(at.y,-.05,.28,w.y);
   base=mix(base,frameTone,border);
   base=mix(base,base*.30,recess);
   vec3 room=mix(dark,vec3(.30,.27,.22),step(.55,hash12(vec2(c*3.+row,frame.z+4.)))*.22);
   base=mix(base,room,hole);base=mix(base,shutterTone,shutter*.94);base=mix(base,railTone,rail*(kind==0?1.:.96));
   glass=hole*(1.-shutter)*(1.-rail);shade*=1.-.22*hole*(1.-cover(p.y,.45,storey,w.y));
   rough=mix(rough,.12,glass);
   N=normalize(G+(vec3(hash12(vec2(c,row)),hash12(vec2(row,c+7.)),hash12(vec2(c+3.,row+5.)))-.5)*.05*glass);
   lit=glass*step(.60,hw)*smoothstep(.15,.75,weather.w)*step(8.5,surfaceState.w);
   glow=mix(vec3(1.,.62,.3),vec3(1.,.82,.58),fract(hw*17.))*lampColor.g*(.25+.5*fract(hw*31.));
  }
  float wet=surfaceState.x,snow=surfaceState.y*smoothstep(.3,.8,G.y);
  base*=mix(1.,.72,wet);base=mix(base,vec3(.80,.84,.90),snow*.94);
  float nl=max(dot(N,light),0.),visible=nl>0.?sunVisible(G):0.;
  float sky=(sort.y>.5?.96:mix(.46,.74,smoothstep(0.,16.,height)))*shade;
  vec3 color=lobe(base,vec3(.04),rough,N,V,light,.04)*lightColor*visible*shade;
  vec3 fill=skyAlong(normalize(N+vec3(0.,.28,0.)),1.)*sky*1.06+bounce*(.30+clamp(.55-.55*N.y,0.,1.))*exp(-max(height,0.)*.055)
   +(skyAlong(vec3(0.,1.,0.),1.)*.56+bounce*1.55)*vec3(1.05,1.,.93)*(1.-sky)*.8;
  color+=base*fill;
  if(glass>.01){
   vec3 R=reflect(-V,N);float nv=max(dot(N,V),.02);
   vec3 mirror=mix(skyAlong(normalize(vec3(R.x,max(R.y,.03),R.z)),.12),(skyAlong(vec3(0.,1.,0.),1.)*.3+bounce)*.8,.45*(1.-smoothstep(0.,.35,R.y)));
   color+=glass*(.05+.95*pow(1.-nv,5.))*mirror*shade;
  }
  color+=glow*lit;
  pixel=vec4(min(max(throughAir(color,-V,dist),vec3(0.)),vec3(48.)),1.);
 }`;
// El llano: firme en lo urbanizado, césped donde lo hay hoy y parcelas de labor en el resto.
const glslFarGround = `layout(location=0) in vec3 point;
 ${glslFarView}
 void main(){place(point);}`;
const glslFarSoil = `${glslScene}
 uniform sampler2D plain;uniform vec4 plainGrid;// origen x,z, paso, lado
 uniform vec4 hole;
 void main(){
  if(pos.x>hole.x&&pos.z>hole.y&&pos.x<hole.z&&pos.z<hole.w)discard;
  vec3 off=eye-pos;float dist=length(off);vec3 V=off/dist;
  vec3 G=normalize(cross(dFdx(pos),dFdy(pos)));if(G.y<0.)G=-G;
  vec2 drift=(vec2(texture(noise,pos.xz*.013).g,texture(noise,pos.zx*.013+.4).g)-.5)*34.;
  vec2 q=(pos.xz+drift-plainGrid.xy)/(plainGrid.z*plainGrid.w);
  int code=48;if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.)code=int(textureLod(plain,q,0.).r*255.+.5);
  int since=code&15,green=code>>4;float era=surfaceState.w,wide=texture(noise,pos.xz*.006).r,mid=texture(noise,pos.xz*.047).r;
  // Parcelas: bandas de ancho desigual, cada una con su cultivo.
  vec2 r=mat2(.9689,-.2474,.2474,.9689)*pos.xz;float band=era>=13.?150.:62.;
  float lane=floor(r.y/band),run=r.x/(band*1.7)+hash12(vec2(lane,3.))*5.,plot=floor(run);
  float crop=hash12(vec2(plot,lane+11.)),edge=min(fract(r.y/band),1.-fract(r.y/band))*band;
  vec3 soil=crop<.42?vec3(.40,.31,.14):crop<.66?vec3(.115,.16,.045):crop<.84?vec3(.17,.115,.07):vec3(.24,.24,.10);
  soil=mix(soil,vec3(.10,.13,.045),1.-smoothstep(1.,4.,edge));
  vec3 lawn=mix(vec3(.085,.125,.035),vec3(.13,.165,.055),mid);
  vec3 street=mix(vec3(.11,.108,.104),vec3(.24,.225,.205),smoothstep(.42,.58,mid));
  if(era<12.)street=mix(vec3(.21,.175,.13),vec3(.27,.24,.195),mid);
  bool town=since>0&&float(since)<=era;
  vec3 base=town?(era>=14.&&green==1?lawn:green==2&&era>=14.?lawn*.8:street):green==2?lawn*.75:soil;
  base*=mix(.8,1.2,wide);
  base*=mix(1.,.72,surfaceState.x);base=mix(base,vec3(.78,.82,.88),surfaceState.y*.9);
  float nl=max(dot(G,light),0.);
  vec3 color=base/PI*nl*lightColor*(town?.72:1.)+base*skyAlong(G,1.)*(town?.7:.95);
  pixel=vec4(min(throughAir(color,-V,dist),vec3(48.)),1.);
 }`;
// Árboles lejanos: una copa por instancia, siempre de cara, con el volumen y el borde sacados del ruido.
const glslFarTree = `layout(location=0) in vec2 corner;layout(location=1) in vec4 plant; // pie y altura
 ${glslFarView}
 uniform float gale,time;
 out vec2 leaf;out vec3 heart;flat out float who;
 void main(){
  who=fract(sin(plant.x*12.9898+plant.z*78.233)*43758.5453);
  vec3 toward=eye-plant.xyz;vec2 side=normalize(vec2(toward.z,-toward.x)+1e-5);
  float wide=plant.w*(.30+.16*fract(who*7.));
  vec3 p=plant.xyz+vec3(side.x,0.,side.y)*corner.x*wide+vec3(0.,plant.w*(corner.y*.5+.5),0.);
  p.xz+=side*sin(time*1.1+who*20.)*gale*.18*max(corner.y,0.);
  leaf=corner;place(p);heart=plant.xyz+vec3(0.,plant.w*.6,0.);
 }`;
const glslFarCrown = `${glslScene}
 in vec2 leaf;in vec3 heart;flat in float who;
 void main(){
  vec3 off=eye-pos;float dist=length(off);vec3 V=off/dist;
  float rag=texture(noise,leaf*.17+who*3.).g*.62+texture(noise,leaf*.52+who*5.).r*.38;
  vec2 q=vec2(leaf.x,(leaf.y-.20)/.80);
  float r=length(q*vec2(1.,q.y<0.?1.08:1.))+(rag-.5)*1.15,edge=max(fwidth(r),.03);
  float crown=1.-smoothstep(.86-edge,.86+edge,r),trunk=step(abs(leaf.x),.055)*step(leaf.y,-.25);
  float a=max(crown,trunk);if(a<.5)discard;
  vec3 toward=normalize(vec3(V.x,0.,V.z)),side=vec3(toward.z,0.,-toward.x);
  vec3 N=normalize(side*q.x+vec3(0.,1.,0.)*(q.y+.25)+toward*sqrt(max(0.,1.-min(dot(q,q),1.)))+(rag-.5)*1.1);
  float clump=texture(noise,leaf*.33+who*9.).r;
  vec3 base=mix(vec3(.040,.066,.017),vec3(.098,.122,.034),clamp(clump+.35*(who-.5),0.,1.));
  if(crown<.5)base=vec3(.05,.04,.03);
  base=mix(base,vec3(.72,.77,.84),surfaceState.y*smoothstep(.2,.8,N.y)*.7);
  float nl=max((dot(N,light)+.3)/1.69,0.),open=mix(.42,1.,smoothstep(-.9,.7,q.y));
  vec3 color=base/PI*nl*lightColor*mix(.55,1.,open)+base*skyAlong(normalize(N+vec3(0.,.3,0.)),1.)*open*vec3(1.02,1.12,.62)*1.05;
  color+=base*vec3(1.1,1.15,.35)*lightColor*pow(max(dot(-V,light),0.),2.)*.16;
  pixel=vec4(min(throughAir(color,-V,dist),vec3(48.)),1.);
 }`;

function createOutskirts(g, link, light) {
  let state = 0,
    cells = [],
    programs,
    houseVAO,
    groundVAO,
    treeVAO,
    treeBuffer,
    groundCount = 0,
    trees = [],
    treeRange = 0,
    treeEpoch = -1,
    plain;
  const attribute = (i, size, type, unit, stride, at) => {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, size, type, unit, stride, at);
  };
  async function open() {
    state = 1;
    try {
      const d = await loadPlain();
      if (g.isContextLost()) return;
      programs = {
        house: link(glslFarHouse, glslFarFront),
        depth: link(glslFarHouse, glslFarDepth),
        ground: link(glslFarGround, glslFarSoil),
        tree: link(glslFarTree, glslFarCrown),
      };
      raise(d);
      level();
      plant(d.tree);
      state = 2;
      // Lo que se daba por urbanizado cerca de las murallas puede ser campo: se rehace la escena.
      if (loaded && !inside && !annex() && epoch >= 5 && epoch < 15) build(epoch, { x: baseX, z: baseZ });
      need = true;
    } catch (error) {
      console.warn("Alrededores", error.message);
      state = 3;
    }
  }
  function raise({ head, era, kind, storey, house, wall, roof, faces }) {
    const count = head.paredes * 4 + head.puntos,
      mem = new ArrayBuffer(count * 20),
      word = new Int16Array(mem),
      byte = new Uint8Array(mem),
      index = new Uint32Array(head.paredes * 6 + faces.length);
    let v = 0,
      m = 0,
      w = 0,
      p = 0,
      f = 0,
      n = 0;
    const put = (x, y, z, id, u, long, below, tall, k, rows, top) => {
      const i = v * 10;
      word[i] = x;
      word[i + 1] = y;
      word[i + 2] = z;
      word[i + 3] = id;
      word[i + 4] = u;
      word[i + 5] = long;
      word[i + 6] = below;
      word[i + 7] = tall;
      const j = v * 20 + 16;
      byte[j] = k;
      byte[j + 1] = rows;
      byte[j + 2] = top;
      byte[j + 3] = 0;
      return v++;
    };
    const [low, walls, points, sides] = house;
    for (const [, , total] of head.celdas) {
      const cell = { start: m, ends: new Uint32Array(17), lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] };
      const reach = (x, y, z) => {
        [x, y, z].forEach((q, i) => {
          cell.lo[i] = min(cell.lo[i], q / 10);
          cell.hi[i] = max(cell.hi[i], q / 10);
        });
      };
      for (let k = 0; k < total; k++, n++) {
        const floorAt = low[n] + 12,
          id = n % 9973,
          tall = storey[n];
        for (let j = 0; j < walls[n]; j++, w++) {
          const [ax, az, bx, bz, ya, yb, from, long, eave] = wall.map((c) => c[w]),
            rows = clamp(Math.round((eave - floorAt) / (tall / 2)), 1, 60),
            size = Math.round(hypot(bx - ax, bz - az)),
            a = put(ax, ya, az, id, from, long, eave - ya, tall, kind[n], rows, 0),
            b = put(bx, yb, bz, id, from + size, long, eave - yb, tall, kind[n], rows, 0),
            c = put(bx, low[n], bz, id, from + size, long, eave - low[n], tall, kind[n], rows, 0),
            e = put(ax, low[n], az, id, from, long, eave - low[n], tall, kind[n], rows, 0);
          index.set([a, b, c, a, c, e], m);
          m += 6;
          reach(ax, ya, az);
          reach(bx, low[n], bz);
        }
        const first = v,
          tiled = kind[n] === 0 || (kind[n] < 3 && points[n] && n % 5);
        for (let j = 0; j < points[n]; j++, p++) {
          put(roof[0][p], roof[2][p], roof[1][p], id, 0, 0, 0, tall, kind[n], 1, tiled ? 2 : 1);
          reach(roof[0][p], roof[2][p], roof[1][p]);
        }
        for (let j = 0; j < sides[n] * 3; j++) index[m++] = first + faces[f++];
        for (let e = era[n]; e < 17; e++) cell.ends[e] = m;
      }
      for (let e = 0; e < 17; e++) cell.ends[e] = max(cell.ends[e], cell.start);
      cells.push(cell);
    }
    houseVAO = g.createVertexArray();
    g.bindVertexArray(houseVAO);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, mem, g.STATIC_DRAW);
    attribute(0, 4, g.SHORT, false, 20, 0);
    attribute(1, 4, g.SHORT, false, 20, 8);
    attribute(2, 4, g.UNSIGNED_BYTE, false, 20, 16);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW);
    g.bindVertexArray(null);
  }
  function level() {
    const { x, z, h } = PLAIN,
      w = x.length,
      xyz = new Float32Array(h.length * 3),
      index = [];
    for (let j = 0, i = 0; j < z.length; j++)
      for (let k = 0; k < w; k++, i++) {
        // Un poco por debajo del suelo cercano, que es más fino.
        xyz.set([x[k], h[i] / 10 - 0.12, z[j]], i * 3);
        if (k && j) index.push(i - w - 1, i - w, i, i - w - 1, i, i - 1);
      }
    groundCount = index.length;
    groundVAO = g.createVertexArray();
    g.bindVertexArray(groundVAO);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, xyz, g.STATIC_DRAW);
    attribute(0, 3, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), g.STATIC_DRAW);
    g.bindVertexArray(null);
    plain = g.createTexture();
    g.activeTexture(g.TEXTURE0 + 14);
    g.bindTexture(g.TEXTURE_2D, plain);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texStorage2D(g.TEXTURE_2D, 1, g.R8, PLAIN.side, PLAIN.side);
    g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, PLAIN.side, PLAIN.side, g.RED, g.UNSIGNED_BYTE, PLAIN.code);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
    for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
  }
  function plant([kind, x, z]) {
    trees = Array.from(kind, (k, i) => [k, x[i] / 10, z[i] / 10]);
    treeVAO = g.createVertexArray();
    treeBuffer = g.createBuffer();
    g.bindVertexArray(treeVAO);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    attribute(0, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, treeBuffer);
    attribute(1, 4, g.FLOAT, false, 0, 0);
    g.vertexAttribDivisor(1, 1);
    g.bindVertexArray(null);
  }
  // Los árboles de hoy desde 1977, menos cuanto más atrás; los de los arroyos y lindes, donde aún no hay ciudad.
  function grow() {
    if (treeEpoch === epoch) return;
    treeEpoch = epoch;
    const out = [];
    trees.forEach(([k, x, z], i) => {
      const code = plainCode(x, z),
        since = code & 15,
        town = since > 0 && since <= epoch,
        h = fraction(abs(sin(i * 12.9898) * 43758.5453) % 1);
      if (k ? town : epoch < 13 || h > [0.45, 0.7, 1][epoch - 13] || (!town && epoch < 15 && code >> 4 !== 2)) return;
      if (light && i % 2 && hypot(x - 72, z - 14) > 700) return;
      out.push(x, plainHeight(x, z) - 0.3, z, k ? 6 + 8 * h * h + (i % 4 ? 0 : 5) : 5.5 + 7 * h);
    });
    treeRange = out.length / 4;
    g.bindBuffer(g.ARRAY_BUFFER, treeBuffer);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(out), g.STATIC_DRAW);
  }
  const draws = (test) => {
    g.bindVertexArray(houseVAO);
    for (const c of cells) {
      const n = c.ends[epoch] - c.start;
      if (n > 0 && test(c)) g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, c.start * 4);
    }
  };
  return {
    get state() {
      return state;
    },
    get stats() {
      return { state, cells: cells.length, faces: cells.reduce((s, c) => s + c.ends[epoch] - c.start, 0) / 3, trees: treeRange };
    },
    // Se pide después del primer fotograma: el paseo no espera por ello.
    get ready() {
      // En el móvil, cuando ya se han soltado las imágenes de las fachadas, para no juntar los dos picos.
      if (!state && loaded) setTimeout(open, light ? 3500 : 60), (state = 1);
      return state === 2 && !inside && !annex();
    },
    depth(use, M, C) {
      use(programs.depth, { depthOnly: 1, cascade: M, cascadeCentre: C });
      draws(({ lo, hi }) =>
        [0, 1].every((j) => {
          let d = 0,
            r = 1;
          for (let i = 0; i < 3; i++) {
            d += M[j + i * 3] * ((lo[i] + hi[i]) / 2 - C[i]);
            r += (abs(M[j + i * 3]) * (hi[i] - lo[i])) / 2;
          }
          return abs(d) <= r;
        }),
      );
      g.bindVertexArray(null);
    },
    draw(use, look, planes, eye) {
      use(programs.house, look);
      draws(({ lo, hi }) =>
        planes.every((p) => {
          let d = 0;
          for (let i = 0; i < 3; i++) d += p[i] * ((p[i] > 0 ? hi[i] : lo[i]) - eye[i]);
          return d >= 0;
        }),
      );
      const l = floor(baseX / 3) * 3,
        d = floor(baseZ / 3) * 3;
      g.activeTexture(g.TEXTURE0 + 14);
      g.bindTexture(g.TEXTURE_2D, plain);
      use(programs.ground, {
        ...look,
        plain: 14,
        plainGrid: [...PLAIN.origin, PLAIN.step, PLAIN.side],
        hole: [l - 190, d - 190, l + 190, d + 190],
      });
      g.bindVertexArray(groundVAO);
      g.drawElements(g.TRIANGLES, groundCount, g.UNSIGNED_INT, 0);
      grow();
      if (treeRange) {
        use(programs.tree, look);
        g.bindVertexArray(treeVAO);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, treeRange);
      }
      g.bindVertexArray(null);
    },
  };
}
