// Público, jugadores y árbitros. Son figuras de ambiente: no representan a personas concretas.
const PIEL=1,PELO=2,PANTALON=3,ROPA=0;
class Cuerpo{
  constructor(sides=7){this.n=sides;this.pos=[];this.nor=[];this.part=[];this.lift=[];this.col=[]}
  loft(rings,part,lift=[0,0,0],col=null){
    // Cada anillo: centro, dos semiejes y sus radios.
    const n=this.n,V=rings.map(({c,x,z,a,b})=>Array.from({length:n},(_,i)=>{
      const t=i*TAU/n,ca=cos(t)*a,sb=sin(t)*b;return[c[0]+x[0]*ca+z[0]*sb,c[1]+x[1]*ca+z[1]*sb,c[2]+x[2]*ca+z[2]*sb]}));
    const N=(j,i)=>{const {c}=rings[j],p=V[j][i],v=[p[0]-c[0],p[1]-c[1],p[2]-c[2]],l=Math.hypot(...v)||1;return v.map(q=>q/l)};
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      // El orden de los vértices deja la cara buena hacia fuera, sea cual sea el sentido del miembro.
      const [A,B,C,E]=[V[j][i],V[j][k],V[j+1][k],V[j+1][i]],s=(p,q)=>p.map((v,t)=>v-q[t]),d=s(C,A),e=s(E,B),o=N(j,i).map((v,t)=>v+N(j+1,k)[t]);
      const dentro=(d[1]*e[2]-d[2]*e[1])*o[0]+(d[2]*e[0]-d[0]*e[2])*o[1]+(d[0]*e[1]-d[1]*e[0])*o[2]<0;
      for(const [q,w] of dentro?[[j,i],[j+1,k],[j,k],[j,i],[j+1,i],[j+1,k]]:[[j,i],[j,k],[j+1,k],[j,i],[j+1,k],[j+1,i]]){
        this.pos.push(...V[q][w]);this.nor.push(...N(q,w));this.part.push(part);
        const f=typeof lift==='function'?lift(q):lift;this.lift.push(...f);if(col)this.col.push(...col);
      }
    }
  }
  limb(a,b,r1,r2,part,lift,col){
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,u=d.map(v=>v/l);
    const h=Math.abs(u[1])>.9?[1,0,0]:[0,1,0],x=[u[1]*h[2]-u[2]*h[1],u[2]*h[0]-u[0]*h[2],u[0]*h[1]-u[1]*h[0]],m=Math.hypot(...x),X=x.map(v=>v/m);
    const Z=[u[1]*X[2]-u[2]*X[1],u[2]*X[0]-u[0]*X[2],u[0]*X[1]-u[1]*X[0]],R=(k,r)=>({c:between(a,b,k),x:X,z:Z,a:r,b:r});
    this.loft(this.n>6?[R(-.02,r1*.6),R(.08,r1),R(.5,mix(r1,r2,.45)*1.03),R(.95,r2),R(1.02,r2*.6)]:[R(0,r1),R(1,r2)],part,lift,col);
  }
  ball(c,r,part,lift,col,[sx,sy,sz]=[1,1,1],from=-1,to=1){
    const k=this.n>6?6:3,rings=[];
    for(let i=0;i<=k;i++){const y=mix(from,to,i/k),q=Math.sqrt(Math.max(.0001,1-y*y))*r;rings.push({c:[c[0],c[1]+y*r*sy,c[2]],x:[1,0,0],z:[0,0,1],a:q*sx,b:q*sz})}
    this.loft(rings,part,lift,col);
  }
  geometry(color=false){
    const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));
    f('position',this.pos,3);f('normal',this.nor,3);
    if(color)f('color',this.col,3);
    else{f('color',new Float32Array(this.pos.length).fill(1),3);f('parte',this.part,1);f('alza',this.lift,3)}
    return g;
  }
}
const flat=(c,a,b)=>({c,x:[1,0,0],z:[0,0,1],a,b});
let publico;
function espectador(){
  if(publico)return publico;
  const make=n=>{
    const b=new Cuerpo(n),fine=n>6;
    // Origen en el asiento; +z mira a la pista.
    b.loft((fine?[[.45,.0,.17,.13],[.62,-.02,.155,.115],[.82,-.05,.19,.125],[.98,-.06,.2,.105],[1.05,-.055,.09,.07]]:[[.45,0,.17,.13],[.95,-.06,.2,.12],[1.05,-.055,.07,.06]]).map(([y,z,a,c])=>flat([0,y,z],a,c)),ROPA);
    b.ball([0,1.19,-.02],.105,PIEL,[0,0,0],null,[.92,1.2,1.02]);
    b.ball([0,1.215,-.035],.115,PELO,[0,0,0],null,[.96,1.15,1.05],fine?-.05:0,1);b.ball([0,1.185,-.055],.1,PELO,[0,0,0],null,[.97,1.1,.98],-.72,.4);
    for(const s of [-1,1]){
      const hombro=[s*.2,.96,-.06],codo=[s*.25,.7,.06],mano=[s*.12,.6,.32],arriba=[s*.03,.42,.02],alto=[s*.2,1.02,-.24];
      b.limb(hombro,codo,.055,.045,ROPA,fine?j=>j>2?arriba:j===2?arriba.map(v=>v*.5):[0,0,0]:j=>j?arriba:[0,0,0]);
      b.limb(codo,mano,.043,.032,fine?PIEL:ROPA,fine?j=>j>2?alto:j===2?between(arriba,alto,.5):arriba:j=>j?alto:arriba);
      if(fine)b.ball(mano,.045,PIEL,alto);
      b.limb([s*.09,.5,.02],[s*.12,.53,.42],.085,.065,PANTALON);b.limb([s*.12,.52,.42],[s*.12,.06,.4],.062,.042,PANTALON);
      if(fine)b.limb([s*.12,.05,.36],[s*.13,.04,.56],.045,.04,PELO);
    }
    return b.geometry();
  };
  const lejos=()=>{
    // Al fondo de la grada y en las sombras bastan un busto, la cabeza y las piernas.
    const b=new Cuerpo(4);
    b.loft([[.45,.02,.2,.15],[.86,-.04,.23,.13],[1.06,-.05,.06,.06]].map(([y,z,a,c])=>flat([0,y,z],a,c)),ROPA,j=>j===1?[0,.06,0]:[0,0,0]);
    b.loft([[1.07,-.01,.08],[1.19,0,.115]].map(([y,z,r])=>flat([0,y,z],r,r)),PIEL);
    b.loft([[1.19,-.01,.12],[1.31,-.03,.05]].map(([y,z,r])=>flat([0,y,z],r,r)),PELO);
    b.loft([0,.42].map(z=>({c:[0,.51,z],x:[1,0,0],z:[0,1,0],a:.21,b:.09})),PANTALON);
    b.loft([[.5,.42],[.06,.4]].map(([y,z])=>flat([0,y,z],.19,.07)),PANTALON);
    return b.geometry();
  };
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86});
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float parte;attribute vec3 alza;attribute vec2 rasgo;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=alza*step(.94,rasgo.y);')
      .replace('#include <color_vertex>',`#include <color_vertex>
        float q=rasgo.x;
        if(parte>2.5)vColor=mix(vec3(.02,.03,.06),vec3(.17,.15,.12),fract(q*7.3));
        else if(parte>1.5)vColor=fract(q*3.7)<.62?vec3(.025,.016,.011):fract(q*3.7)<.86?vec3(.11,.055,.025):fract(q*3.7)<.95?vec3(.36,.24,.11):vec3(.42,.41,.4);
        else if(parte>.5)vColor=mix(vec3(.68,.38,.255),vec3(.13,.058,.032),pow(fract(q*5.1),5.));`)
      // Quien mira ocupa el sitio de la persona de su asiento.
      .replace('#include <project_vertex>','#include <project_vertex>\nif(length((modelViewMatrix*instanceMatrix[3]).xyz)<2.3)gl_Position=vec4(2.,2.,2.,1.);');
  };
  return publico={high:make(7),low:make(4),lejos:lejos(),mat};
}
/* Figura de pie o en juego. La postura se da por articulaciones, en metros y para 1,98 m de talla. */
function figura(b,at,face,h,pose,kit){
  const k=h/1.98,rot=v=>{const [x,y,z]=v.map(q=>q*k);return[at[0]+x*cos(face)+z*sin(face),at[1]+y,at[2]+z*cos(face)-x*sin(face)]};
  const lin=hex=>new THREE.Color(hex).toArray(),X=[cos(face),0,-sin(face)],Z=[sin(face),0,cos(face)];
  const {cadera=[0,1.02,0],pecho=[0,1.5,.04],cabeza=[0,1.83,.08],codos,manos,rodillas,pies}=pose;
  const skin=lin(kit.piel),shirt=lin(kit.camiseta),short=lin(kit.pantalon),shoe=lin(kit.calzado||0xf2f2f2),hair=lin(kit.pelo||0x17110e);
  const ring=(c,a,z)=>({c:rot(c),x:X,z:Z,a:a*k,b:z*k});
  const cin=between(cadera,pecho,.4);
  b.loft([ring([cadera[0],cadera[1]-.12,cadera[2]],.15,.12),ring(cadera,.172,.13),ring(cin,.16,.115),ring(between(cadera,pecho,.8),.2,.13),ring([pecho[0],pecho[1]+.03,pecho[2]],.2,.11),ring([pecho[0],pecho[1]+.1,pecho[2]],.08,.07)],0,undefined,shirt);
  b.limb(rot(pecho),rot(cabeza),.056*k,.047*k,0,undefined,skin);
  b.ball(rot(cabeza),.105*k,0,undefined,skin,[.9,1.22,1]);b.ball(rot([cabeza[0],cabeza[1]+.028,cabeza[2]-.012]),.108*k,0,undefined,hair,[.94,1.16,1.04],.05,1);b.ball(rot([cabeza[0],cabeza[1]+.005,cabeza[2]-.028]),.094*k,0,undefined,hair,[.96,1.12,.96],-.7,.4);
  // Rasgos mínimos para que la cara no quede lisa.
  const cara=(x,y,z)=>rot([cabeza[0]+x,cabeza[1]+y,cabeza[2]+z]);
  b.ball(cara(0,-.012,.103),.019*k,0,undefined,skin,[.8,1.5,1]);
  for(const s of [-1,1]){b.ball(cara(s*.036,.02,.09),.0115*k,0,undefined,lin(0x1a1310));b.ball(cara(s*.095,.0,.0),.024*k,0,undefined,skin,[.5,1.3,1]);b.limb(cara(s*.02,.044,.095),cara(s*.056,.042,.082),.006*k,.005*k,0,undefined,hair)}
  b.limb(cara(-.028,-.058,.088),cara(.028,-.058,.088),.0075*k,.0075*k,0,undefined,lin(0x7a3d33));
  [-1,1].forEach((s,i)=>{
    const hombro=[pecho[0]+s*.215,pecho[1]+.02,pecho[2]];
    b.ball(rot(hombro),.066*k,0,undefined,kit.manga?shirt:skin);
    b.limb(rot(hombro),rot(codos[i]),.056*k,.043*k,0,undefined,kit.manga?shirt:skin);b.limb(rot(codos[i]),rot(manos[i]),.043*k,.03*k,0,undefined,kit.manga?shirt:skin);b.ball(rot(manos[i]),.05*k,0,undefined,skin,[.8,1.2,.8]);
    const c=[cadera[0]+s*.1,cadera[1]-.08,cadera[2]],r=rodillas[i],p=pies[i],corto=between(c,r,.86);
    if(kit.largo){b.limb(rot(c),rot(r),.105*k,.078*k,0,undefined,short);b.limb(rot(r),rot(p),.075*k,.06*k,0,undefined,short)}
    else{b.limb(rot(c),rot(corto),.118*k,.108*k,0,undefined,short);b.limb(rot(between(c,r,.7)),rot(r),.07*k,.058*k,0,undefined,skin);b.limb(rot(r),rot(p),.06*k,.038*k,0,undefined,skin);b.limb(rot(between(r,p,.72)),rot(p),.046*k,.042*k,0,undefined,lin(0xf0f0f0))}
    b.limb(rot([p[0],p[1]-.05,p[2]-.07]),rot([p[0]+s*.03,p[1]-.055,p[2]+.2]),.05*k,.047*k,0,undefined,shoe);
  });
}
const posturas={
  defensa:{cadera:[0,.84,-.1],pecho:[0,1.28,.1],cabeza:[0,1.6,.2],codos:[[-.46,1.2,.2],[.46,1.2,.2]],manos:[[-.72,1.34,.36],[.74,1.1,.42]],rodillas:[[-.32,.5,.2],[.32,.5,.2]],pies:[[-.42,.1,-.02],[.42,.1,.02]]},
  bote:{cadera:[0,.9,-.06],pecho:[.02,1.35,.12],cabeza:[.02,1.68,.22],codos:[[-.42,1.2,.12],[.4,1.14,.14]],manos:[[-.4,1.14,.44],[.46,.96,.4]],rodillas:[[-.2,.54,.24],[.2,.52,.02]],pies:[[-.22,.1,.2],[.24,.13,-.34]]},
  corre:{cadera:[0,.98,0],pecho:[0,1.45,.14],cabeza:[0,1.77,.22],codos:[[-.3,1.2,-.16],[.3,1.2,.26]],manos:[[-.26,1.06,.1],[.2,1.32,.46]],rodillas:[[-.1,.66,.32],[.1,.54,-.06]],pies:[[-.1,.24,.14],[.1,.2,-.48]]},
  espera:{cadera:[0,.96,-.02],pecho:[0,1.43,.06],cabeza:[0,1.76,.12],codos:[[-.34,1.16,.06],[.34,1.16,.06]],manos:[[-.3,1.04,.34],[.3,1.04,.34]],rodillas:[[-.18,.54,.1],[.18,.54,.1]],pies:[[-.2,.1,0],[.22,.1,.02]]},
  pie:{codos:[[-.3,1.22,-.02],[.3,1.22,-.02]],manos:[[-.29,.96,.1],[.29,.96,.1]],rodillas:[[-.11,.55,.03],[.11,.55,.03]],pies:[[-.13,.1,0],[.13,.1,0]]},
  brazos:{codos:[[-.33,1.24,.12],[.33,1.24,.12]],manos:[[.1,1.26,.2],[-.1,1.3,.2]],rodillas:[[-.13,.55,.03],[.13,.55,.03]],pies:[[-.17,.1,0],[.17,.1,0]]},
  pide:{cadera:[0,.92,-.06],pecho:[0,1.38,.02],cabeza:[0,1.71,.07],codos:[[-.36,1.5,.2],[.42,1.2,.14]],manos:[[-.34,1.86,.32],[.6,1.12,.36]],rodillas:[[-.24,.52,.14],[.24,.52,.12]],pies:[[-.3,.1,.0],[.32,.1,-.04]]},
  sentado:{cadera:[0,.6,-.02],pecho:[0,1.06,.02],cabeza:[0,1.4,.08],codos:[[-.3,.82,.12],[.3,.82,.12]],manos:[[-.16,.66,.42],[.16,.66,.42]],rodillas:[[-.18,.6,.5],[.18,.6,.5]],pies:[[-.2,.1,.5],[.2,.1,.52]]}
};
function partido(m,year){
  // Un ataque estático hacia el aro este, con los dos banquillos y tres árbitros.
  const b=new Cuerpo(LIGERO?6:9),pieles=[0xc68a66,0x5a3524,0xdba582,0x3f261b,0x8a5638],g=new THREE.Group();
  const local=year===2019?{camiseta:0x9e1b2e,pantalon:0x9e1b2e}:{camiseta:0xf4f4f1,pantalon:0xf4f4f1},rival=year===2019?{camiseta:0x1f4fa0,pantalon:0x1f4fa0}:year<1998?{camiseta:0x1c1c1f,pantalon:0x1c1c1f}:{camiseta:0x1d5a3c,pantalon:0x1d5a3c};
  const to=(p,q)=>atan(q[0]-p[0],q[1]-p[1]),aro=[12.4,0],balon=[4.6,.6];
  const team=[[[4.4,-.1],'bote',aro,1.9],[[7.4,-6.2],'pide',balon,1.98],[[8.1,5.9],'espera',balon,2.0],[[8.7,-1.9],'pide',balon,2.09],[[11.3,3.2],'espera',balon,2.12]];
  const mark=[[[6.1,-.1],'defensa',balon,1.93],[[8.4,-4.7],'defensa',[7.2,-3],1.98],[[8.9,4.4],'defensa',[7.4,3.4],2.01],[[9.7,-1.2],'defensa',balon,2.08],[[11.5,1.7],'defensa',balon,2.14]];
  let n=0;const dorsal=(p,face,h,num,color,back)=>{
    const off=back?-.13:.155,y=h*.665,q=[p[0]+sin(face)*off*(back?.7:1.5),y,p[1]+cos(face)*off*(back?.7:1.5)];
    m.group=g;m.sign(q,.24,.27,face+(back?Math.PI:0),String(num),color,'#0000',0,(c,w,H)=>{c.clearRect(0,0,w,H);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='800 '+H*.86+'px "DM Sans",Arial';c.fillText(num,w/2,H*.54)}).material.transparent=true;
  };
  for(const [list,kit,ink] of [[team,local,year===2019?'#fff':'#17306a'],[mark,rival,'#fff']])list.forEach(([p,pose,look,h],i)=>{
    const face=to(p,look);figura(b,[p[0],0,p[1]],face,h,posturas[pose],{...kit,piel:pieles[(n*2+i)%5],calzado:[0xf4f4f4,0x1b1b1d,0xc02a3c][n%3]});
    dorsal(p,face,h,[4,7,9,12,21,3,8,10,15,33][n],ink,true);n++;
  });
  const ref={camiseta:0x9aa1a8,pantalon:0x15161a,largo:true,manga:false,calzado:0x111111};
  for(const [p,look] of [[[1.4,-6.6],balon],[[13.6,-4.9],balon],[[5.6,7.1],balon]])figura(b,[p[0],0,p[1]],to(p,look),1.84,posturas.pie,{...ref,piel:pieles[n++%5]});
  for(const k of [-1,1]){
    const dark={camiseta:0x1b2131,pantalon:0x1b2131,largo:true,manga:true,calzado:0x111111};
    figura(b,[k*3.3,0,8.75],Math.PI+(k<0?-.5:.4),1.86,posturas.brazos,{...dark,piel:pieles[0]});
    const kit=k<0?local:rival;
    for(let j=0;j<11;j++){
      if(j===4)continue;const x=k*(5.2+j*.64),coach=j<4;
      figura(b,[x,-.03,10.4],Math.PI,coach?1.84:2.0,posturas.sentado,coach?{...dark,piel:pieles[(j*3)%5]}:{...kit,camiseta:k<0?0x24386e:kit.camiseta,manga:k<0,piel:pieles[(j*2+(k>0))%5]});
    }
  }
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68});m.assets.add(mat);
  m.group=g;m.add(b.geometry(true),mat);
  // Balón con sus juntas.
  const cv=document.createElement('canvas');cv.width=128;cv.height=64;const c=cv.getContext('2d');c.fillStyle='#d9702b';c.fillRect(0,0,128,64);c.strokeStyle='#241612';c.lineWidth=2.2;
  c.beginPath();c.moveTo(0,32);c.lineTo(128,32);for(const x of [0,32,64,96,128]){c.moveTo(x,0);c.lineTo(x,64)}c.stroke();
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.121,24,16),m.texture(cv));ball.position.set(4.95,.52,.42);ball.rotation.set(.5,.3,.2);ball.castShadow=true;m.assets.add(ball.geometry);g.add(ball);
  return g;
}
