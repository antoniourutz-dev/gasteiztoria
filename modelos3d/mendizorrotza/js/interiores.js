/* Walkable rooms beneath and behind Principal. Sizes of the VIP lounge, press
   room, mixed zone and presidency follow the club's published figures and
   plans. Their relative position, the visitors' room and the wet area are
   inferred. x runs along the corridor. */
const SALAS={
  pasillo:{box:[-30,-1.5,22,1.5],h:2.7,luz:[16,1,.62,.07],tono:[.95,1,1.08],k:1.15},
  vestuario:{box:[-24,1.5,-9,10.5],h:2.95,luz:[1,10,7.1,.10],tono:[1,1.01,1.04],k:.62},
  agua:{box:[-9,1.5,0,10.5],h:2.9,luz:[4,4,.3,.3],tono:[1,1.02,1.05],k:1.05},
  visitante:{box:[2,1.5,15,9.5],h:2.9,luz:[4,3,.6,.3],tono:[1,1.01,1.03],k:.95},
  mixta:{box:[-9,-7.1,.6,-1.5],h:3.05,luz:[2,1,1.15,.72],tono:[1,.97,.92],k:1.0},
  prensa:{box:[-26,-9.6,-9,-1.5],h:3.1,luz:[5,2,.95,.55],tono:[1,.98,.95],k:.92},
  vip:{box:[40,-7,69,7],h:2.95,luz:[8,4,.3,.3],tono:[1.05,.98,.87],k:1.12},
  lobby:{box:[40,20,57,28],h:3,luz:[6,3,.16,.16],tono:[1.1,.93,.74],k:2.4},
  presidencia:{box:[57,20,64,23.4],h:2.9,luz:[4,2,.14,.14],tono:[1.03,.98,.9],k:1.5}
};
const PUERTAS=[ // room, side, centre, width, height, neighbour
  ['vestuario','s',-11.4,1.5,2.25,'pasillo'],['visitante','s',12.6,1.5,2.25,'pasillo'],['vestuario','e',8.7,1.35,2.25,'agua'],
  ['mixta','n',-5.2,1.5,2.25,'pasillo'],['prensa','e',-3,1.3,2.25,'mixta'],['prensa','n',-23,1.3,2.25,'pasillo'],['lobby','e',21.6,1.2,2.25,'presidencia']
];
let modeloInterior=null,obstaculos=[];
const SALA_IDS=['tunelvest','vestuario','duchas','visitante','mixta','prensa','vip','lobby','presidencia'];
function dentro(){return immersed&&SALA_IDS.includes(tourStop)}
const fotosSala=[];
async function cargarFotosSala(){
  for(const n of ['alaves060818d.jpg','polideportivo-2016.jpg']){const i=new Image();i.src=archivoLocal('fotos/'+n);try{await i.decode();fotosSala.push(i)}catch{}}
}
function interiorModel(){return modeloInterior||(modeloInterior=createInterior())}
function createInterior(){
  let v=new Float32Array(8*400000),n=0,kind=0,co=1,si=0,ox=0,oy=0,oz=0;const glass=[];obstaculos=[];
  let q=4711;const rnd=()=>(q=(q*48271)%2147483647)/2147483647;
  const at=(x,z,a=0,y=0)=>{co=cos(a);si=sin(a);ox=x;oz=z;oy=y},home=()=>at(0,0);
  const pt=(x,y,z)=>[x*co+z*si+ox,y+oy,z*co-x*si+oz];
  const mat=(k,f)=>{const l=kind;kind=k;f();kind=l};
  function add(p,u,w,c){
    if(kind===20){glass.push(p[0],p[1],p[2],u,w,(c>>16)&255,(c>>8)&255,c&255);return}
    if(n+8>v.length){const m=new Float32Array(v.length*2);m.set(v);v=m}
    v[n++]=p[0];v[n++]=p[1];v[n++]=p[2];v[n++]=u;v[n++]=w;v[n++]=(c>>16)&255;v[n++]=(c>>8)&255;v[n++]=c&255
  }
  function face(a,b,c,d,col,uv){
    const k=-1-kind;
    if(uv){add(a,uv[0],uv[1],col);add(b,uv[0],uv[3],col);add(c,uv[2],uv[3],col);add(a,uv[0],uv[1],col);add(c,uv[2],uv[3],col);add(d,uv[2],uv[1],col);return}
    add(a,-1,k,col);add(b,-1,k,col);add(c,-1,k,col);if(d){add(a,-1,k,col);add(c,-1,k,col);add(d,-1,k,col)}
  }
  function box(x,y,z,w,h,d,c){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,u=z-d/2,s=z+d/2,p=pt;
    face(p(l,t,u),p(l,t,s),p(r,t,s),p(r,t,u),c);face(p(l,b,u),p(r,b,u),p(r,b,s),p(l,b,s),c);
    face(p(l,t,s),p(l,b,s),p(r,b,s),p(r,t,s),c);face(p(r,t,u),p(r,b,u),p(l,b,u),p(l,t,u),c);
    face(p(l,t,u),p(l,b,u),p(l,b,s),p(l,t,s),c);face(p(r,t,s),p(r,b,s),p(r,b,u),p(r,t,u),c)
  }
  // Box with softened vertical and top edges for upholstery and furniture.
  function soft(x,y,z,w,h,d,c,r=.035){
    r=Math.min(r,w/2.2,d/2.2,h/2.2);const ring=(e,yy)=>[[-w/2+e,-d/2+r+e*0],[-w/2+r,-d/2+e],[w/2-r,-d/2+e],[w/2-e,-d/2+r],[w/2-e,d/2-r],[w/2-r,d/2-e],[-w/2+r,d/2-e],[-w/2+e,d/2-r]].map(([a,b])=>pt(x+a,yy,z+b));
    const L=[ring(r*.6,y-h/2),ring(0,y-h/2+r),ring(0,y+h/2-r),ring(r*.75,y+h/2)];
    for(let j=1;j<4;j++)for(let i=0;i<8;i++){const k=(i+1)%8;face(L[j][i],L[j-1][i],L[j-1][k],L[j][k],c)}
    const T=L[3];for(let i=1;i<7;i++)face(T[0],T[i],T[i+1],null,c)
  }
  function cyl(x,y,z,r,h,c,m=20,r2=r){for(let i=0;i<m;i++){const a=i*2*PI/m,b=(i+1)*2*PI/m,p=(t,R,yy)=>pt(x+R*cos(t),yy,z+R*sin(t));
    face(p(a,r2,y+h),p(a,r,y),p(b,r,y),p(b,r2,y+h),c);face(pt(x,y+h,z),p(a,r2,y+h),p(b,r2,y+h),null,c);face(pt(x,y,z),p(b,r,y),p(a,r,y),null,c)}}
  function rod(a,b,r,c,m=8){
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,w=d.map(t=>t/l),t=Math.abs(w[1])>.8?[1,0,0]:[0,1,0];
    let e=[w[1]*t[2]-w[2]*t[1],w[2]*t[0]-w[0]*t[2],w[0]*t[1]-w[1]*t[0]];const s=Math.hypot(...e);e=e.map(k=>k/s);const f=[w[1]*e[2]-w[2]*e[1],w[2]*e[0]-w[0]*e[2],w[0]*e[1]-w[1]*e[0]];
    const p=(c0,i)=>{const A=i*2*PI/m;return pt(...c0.map((k,j)=>k+r*(cos(A)*e[j]+sin(A)*f[j])))};
    for(let i=0;i<m;i++)face(p(a,i),p(b,i),p(b,i+1),p(a,i+1),c)
  }
  const wall=(x0,z0,x1,z1,y0,y1,c)=>face(pt(x0,y1,z0),pt(x0,y0,z0),pt(x1,y0,z1),pt(x1,y1,z1),c);
  const sign=(key,w,h,paint)=>letrero('int-'+key,w,h,paint);
  const put=(x,y,z,w,h,uv,dir=1,c=0xffffff)=>mat(0,()=>face(pt(x-dir*w/2,y+h/2,z),pt(x-dir*w/2,y-h/2,z),pt(x+dir*w/2,y-h/2,z),pt(x+dir*w/2,y+h/2,z),c,uv));
  const words=(key,w,h,bg,lines,fg='#fff',align='center')=>sign(key,w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(-4,-4,W+8,H+8);g.fillStyle=fg;g.textAlign=align;g.textBaseline='middle';
    lines.forEach((t,i)=>{let s=H/lines.length*.76;g.font='800 '+s+'px "Barlow",Arial';const m=g.measureText(t).width;if(m>W*.92)g.font='800 '+s*W*.92/m+'px "Barlow",Arial';g.fillText(t,align==='center'?W/2:W*.05,H*(i+.54)/lines.length)})});
  const block=(x0,z0,x1,z1)=>obstaculos.push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)]);
  // ---- shell of every room --------------------------------------------------
  const paint={
    pasillo:{suelo:[17,0x20304f],techo:[0,0x14181f],pared:[3,0x1c469f]},
    vestuario:{suelo:[17,0x2c2b31],techo:[0,0x4a4d55],pared:[0,0xd3d5da],e:[3,0x17409c]},
    agua:{suelo:[23,0x8d959c],techo:[0,0xe6e8e8],pared:[23,0xeef1f2]},
    visitante:{suelo:[17,0x4a4d52],techo:[15,0xe2e2de],pared:[0,0xdadcdd],n:[3,0x3a5f9f]},
    mixta:{suelo:[13,0x3d62a6],techo:[0,0x0d0e10],pared:[0,0xe4ddcd],w:[0,0xe4ddcd],s:[3,0x174a9c]},
    prensa:{suelo:[13,0x2c55a0],techo:[0,0x0d0e10],pared:[16,0xe9e5dc],w:[0,0x1a1c20]},
    vip:{suelo:[11,0xd9a767],techo:[15,0xe9dccd],pared:[0,0xb9bbbd],e:[0,0x8f8d8b]},
    lobby:{suelo:[12,0x8a7663],techo:[0,0x1b1a1b],pared:[0,0xd9d1bf]},
    presidencia:{suelo:[12,0x91806e],techo:[0,0x2a2a2d],pared:[0,0xe3dccf]}
  };
  const T=.07;
  for(const [id,R] of Object.entries(SALAS)){
    const [x0,z0,x1,z1]=R.box,h=R.h,P=paint[id];
    mat(P.suelo[0],()=>face([x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0],P.suelo[1]));
    mat(P.techo[0],()=>face([x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1],P.techo[1]));
    for(const s of 'nsew'){
      const along=s==='n'||s==='s',fix=s==='n'?z1-T:s==='s'?z0+T:s==='e'?x1-T:x0+T,A=along?x0:z0,B=along?x1:z1,[k,c]=P[s]||P.pared;
      const holes=PUERTAS.filter(d=>d[0]===id&&d[1]===s||d[5]===id&&({n:'s',s:'n',e:'w',w:'e'})[d[1]]===s).map(d=>[d[2]-d[3]/2,d[2]+d[3]/2,d[4]]).sort((a,b)=>a[0]-b[0]);
      const W=(a,b,y0,y1,cc=c,o=0)=>along?wall(a,fix+(s==='n'?-o:o),b,fix+(s==='n'?-o:o),y0,y1,cc):wall(fix+(s==='e'?-o:o),a,fix+(s==='e'?-o:o),b,y0,y1,cc);
      let p=A;
      for(const [a,b,H] of [...holes,[B,B,0]]){
        mat(k,()=>{W(p,a,0,h);if(b>a)W(a,b,H,h)});
        mat(3,()=>{W(p,a,0,.09,id==='vip'?0xb98850:0x9aa0a6,.012)});
        if(b>a){
          // Steel door frame and reveal.
          mat(3,()=>{const g=(u,y0,y1,w)=>along?box(u,(y0+y1)/2,fix,w,y1-y0,.2,0xc7cbcf):box(fix,(y0+y1)/2,u,.2,y1-y0,w,0xc7cbcf);
            g(a-.03,0,H+.06,.07);g(b+.03,0,H+.06,.07);along?box((a+b)/2,H+.03,fix,b-a+.1,.07,.2,0xc7cbcf):box(fix,H+.03,(a+b)/2,.2,.07,b-a+.1,0xc7cbcf)})
        }
        p=b
      }
    }
    // Luminaires sit exactly where the shader places its light.
    const [nx,nz,hw,hd]=R.luz,round=id==='lobby'||id==='presidencia',oval=id==='prensa'||id==='mixta';
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const X=mix(x0,x1,(i+.5)/nx),Z=mix(z0,z1,(j+.5)/nz),y=oval?h-.55:h-.02;
      if(oval){
        const m=32,E=(a,s,yy)=>[X+hw*s*cos(a),yy,Z+hd*s*sin(a)];
        for(let a=0;a<m;a++){const t=a*2*PI/m,u=(a+1)*2*PI/m;
          mat(16,()=>{face([X,y,Z],E(t,1,y),E(u,1,y),null,0xf2f0ea);face([X,y+.05,Z],E(t,1,y+.05),E(u,1,y+.05),null,0xd9d7d2);face(E(t,1,y+.05),E(t,1,y),E(u,1,y),E(u,1,y+.05),0xeceae4)})}
        for(const [a,b] of [[-.45,.1],[.05,-.3],[.42,.2]]){const cx=X+a*hw,cz=Z+b*hd;mat(5,()=>{for(let i=0;i<14;i++){const t=i*2*PI/14,u=(i+1)*2*PI/14;face([cx,y-.006,cz],[cx+.1*cos(t),y-.006,cz+.1*sin(t)],[cx+.1*cos(u),y-.006,cz+.1*sin(u)],null,0xfffaf0)}})}
        for(const a of [-1,1])mat(3,()=>rod([X+a*hw*.6,y+.05,Z],[X+a*hw*.6,h,Z],.006,0x777777,5))
      }else if(round){
        mat(5,()=>{for(let a=0;a<18;a++){const t=a*2*PI/18,u=(a+1)*2*PI/18;face([X,y,Z],[X+hw*cos(t),y,Z+hw*sin(t)],[X+hw*cos(u),y,Z+hw*sin(u)],null,0xfff1da)}});
        mat(3,()=>{for(let a=0;a<18;a++){const t=a*2*PI/18,u=(a+1)*2*PI/18,r=hw+.025;face([X+hw*cos(t),y-.006,Z+hw*sin(t)],[X+r*cos(t),y-.006,Z+r*sin(t)],[X+r*cos(u),y-.006,Z+r*sin(u)],[X+hw*cos(u),y-.006,Z+hw*sin(u)],0xdedede)}})
      }else mat(5,()=>face([X-hw,y,Z-hd],[X+hw,y,Z-hd],[X+hw,y,Z+hd],[X-hw,y,Z+hd],0xfbfcff))
    }
  }
  // ---- shared furniture ------------------------------------------------------
  function silla(x,z,a,c=0x1f4b94){
    at(x,z,a);
    mat(22,()=>soft(0,.455,0,.46,.05,.43,c,.03));
    mat(3,()=>{
      const p=(u,h)=>pt(u*.235,.62+h*.29,.215+h*.075+.045*u*u*-1+.03),m=6;
      for(let i=0;i<m;i++)for(let j=0;j<2;j++)face(p(i/m*2-1,(j+1)/2),p(i/m*2-1,j/2),p((i+1)/m*2-1,j/2),p((i+1)/m*2-1,(j+1)/2),0x1c1e21)
    });
    mat(21,()=>{for(const s of [-1,1]){rod([s*.235,0,-.22],[s*.215,.45,-.17],.011,0xc9cdd1,6);rod([s*.24,0,.27],[s*.225,.88,.27],.011,0xc9cdd1,6);rod([s*.225,.44,-.18],[s*.225,.44,.25],.011,0xc9cdd1,6)}});
    home()
  }
  function taburete(x,z,a=0,c=0xf0efec){
    at(x,z,a);mat(3,()=>{soft(0,.76,0,.4,.045,.38,c,.05);soft(0,.92,.17,.38,.3,.035,c,.02);
      for(let i=0;i<4;i++){const t=i*PI/2+PI/4;rod([.05*cos(t),.74,.05*sin(t)],[.24*cos(t),0,.24*sin(t)],.011,0xe6e6e4,6)}
      for(let i=0;i<14;i++){const t=i*2*PI/14,u=(i+1)*2*PI/14,r=.175;rod([r*cos(t),.26,r*sin(t)],[r*cos(u),.26,r*sin(u)],.009,0xe6e6e4,5)}});home()
  }
  function mesaAlta(x,z,c=0x474b52){mat(3,()=>{cyl(x,1.08,z,.36,.03,c,28);cyl(x,.02,z,.035,1.07,0x8d9196,12);cyl(x,0,z,.27,.02,0x9a9ea2,26)});block(x-.3,z-.3,x+.3,z+.3)}
  function planta(x,z,h=1.5,w=.42){
    mat(4,()=>box(x,.36,z,w,.72,w,0x4a2f26));mat(0,()=>box(x,.725,z,w-.04,.02,w-.04,0xd8d3c8));block(x-w/2,z-w/2,x+w/2,z+w/2);
    for(let i=0;i<6;i++){const a=i*1.1+x,r=.05+.1*rnd(),H=h*(.7+.3*rnd());mat(3,()=>rod([x+r*cos(a),.72,z+r*sin(a)],[x+r*2.2*cos(a),.72+H,z+r*2.2*sin(a)],.009,0x9b8f55,5));
      for(let j=0;j<15;j++){const y=.95+H*.8*j/15,b=a+j*2.4,l=.16+.1*rnd(),X=x+r*(1+1.2*j/15)*cos(a),Z=z+r*(1+1.2*j/15)*sin(a),c=[X+l*cos(b),y+.08-.1*rnd(),Z+l*sin(b)],o=[-sin(b)*.022,0,cos(b)*.022],m=[(X+c[0])/2,(y+c[1])/2+.035,(Z+c[2])/2];
        mat(22,()=>{face([X,y,Z],[m[0]+o[0],m[1],m[2]+o[2]],c,[m[0]-o[0],m[1],m[2]-o[2]],[0x3f7a35,0x4f8c3d,0x35692f][j%3])})}}
  }
  function balon(x,y,z,r=.11){mat(3,()=>{for(let i=0;i<10;i++)for(let j=0;j<14;j++){const p=(a,b)=>{const t=(a/10-.5)*PI,u=b*PI/7;return pt(x+r*cos(t)*sin(u),y+r*sin(t),z+r*cos(t)*cos(u))};face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),(i*3+j*2)%11<2?0x1b3f8f:0xf4f5f6)}})}
  function camiseta(x,y,z,dorsal,local=true){
    // Striped shirt on a hanger, seen from the back.
    const uv=sign('camiseta'+(local?'L':'V')+dorsal,96,112,(g,W,H)=>{
      g.clearRect(-4,-4,W+8,H+8);g.beginPath();g.moveTo(W*.36,H*.05);g.quadraticCurveTo(W*.5,H*.11,W*.64,H*.05);g.lineTo(W*.98,H*.23);g.lineTo(W*.86,H*.42);g.lineTo(W*.77,H*.36);g.lineTo(W*.78,H*.97);g.lineTo(W*.22,H*.97);g.lineTo(W*.23,H*.36);g.lineTo(W*.14,H*.42);g.lineTo(W*.02,H*.23);g.closePath();
      g.save();g.clip();g.fillStyle=local?'#f6f7f9':'#d9dcdf';g.fillRect(0,0,W,H);if(local){g.fillStyle='#1b4fb0';for(let i=0;i<4;i++)g.fillRect(W*(.06+i*.255),0,W*.125,H)}
      g.fillStyle=local?'#12336f':'#4b5058';g.font='800 '+H*.36+'px "Barlow",Arial';g.textAlign='center';g.strokeStyle='#fff';g.lineWidth=5;g.strokeText(dorsal,W/2,H*.68);g.fillText(dorsal,W/2,H*.68);g.restore()});
    put(x,y,z,.62,.72,uv,1);mat(21,()=>{rod([x-.19,y+.29,z-.012],[x,y+.4,z-.012],.006,0xbfc4c8,5);rod([x+.19,y+.29,z-.012],[x,y+.4,z-.012],.006,0xbfc4c8,5)})
  }
  // A run of numbered lockers. Local axes: x along the wall, +z into the room.
  function taquillas(first,count,w,local=true){
    const D=.52,dark=0x3b3a42,pale=0xc9cbd2,len=count*w;
    for(let i=0;i<=count;i++)mat(3,()=>box(-len/2+i*w,1.12,.27,.045,2.24,.5,dark));
    mat(3,()=>{box(0,2.26,.27,len+.05,.05,.52,dark);box(0,1.86,.27,len,.035,.5,dark)});
    for(let i=0;i<count;i++){
      const x=-len/2+(i+.5)*w,num=first+i;
      mat(3,()=>{box(x-.02,2.06,.5,w*.74,.36,.03,0x4a4953);box(x,1.1,.03,w-.05,1.5,.02,pale)});
      const uv=words('taq'+num+(local?'':'v'),52,46,'#f1f2f4',[String(num)],'#1a1b20');
      put(x+w*.37+.0,2.06,.521,w*.2,.3,uv);
      mat(21,()=>rod([x-w/2+.03,1.72,.26],[x+w/2-.03,1.72,.26],.011,0xb7bcc0,6));
      camiseta(x+(i%2?.03:-.02),1.36,.2,num,local);
      // Boots, towel and toiletry bag.
      mat(22,()=>{for(const s of [-.07,.07]){soft(x-.17+s,.11,.34,.09,.08,.26,[0x1b3f9b,0xf0f0ee,0x202226,0xc9d84a][num%4],.03)}
        if(num%3)soft(x+.15,.545,.3,.3,.05,.22,0xf3f4f5,.02);else soft(x+.17,.60,.28,.26,.17,.15,0x1a3570,.04)})
    }
    // Slatted bench on a steel frame.
    for(let k=0;k<6;k++)mat(3,()=>box(0,.47,.2+k*.098,len,.028,.078,0xdfe0e4));
    mat(21,()=>{for(let i=0;i<=Math.ceil(len/1.8);i++){const x=-len/2+i*len/Math.ceil(len/1.8);box(x,.23,.62,.045,.46,.045,0x8f949a);box(x,.44,.43,.045,.03,.45,0x8f949a)}
      for(let k=0;k<3;k++)box(0,.13,.34+k*.13,len,.018,.05,0x9da2a8)})
  }
  function pizarra(x,y,z,w,h,dir=1){
    const uv=sign('pizarra',440,260,(g,W,H)=>{g.fillStyle='#1b46a8';g.fillRect(-4,-4,W+8,H+8);g.strokeStyle='#cfe0ff';g.lineWidth=3;const m=22,L=W-2*m,A=H-2*m,s=L/105;
      g.strokeRect(m,m,L,A);g.beginPath();g.moveTo(W/2,m);g.lineTo(W/2,H-m);g.stroke();g.beginPath();g.arc(W/2,H/2,9.15*s,0,7);g.stroke();
      for(const e of [0,1]){const X=e?W-m:m,d=e?-1:1;g.strokeRect(X,H/2-20.16*s,d*16.5*s,40.32*s);g.strokeRect(X,H/2-9.16*s,d*5.5*s,18.32*s)}
      const T=[[.06,.5],[.2,.18],[.17,.4],[.17,.6],[.2,.82],[.36,.36],[.36,.64],[.5,.2],[.52,.5],[.5,.8],[.66,.5]];
      T.forEach(([a,b],i)=>{g.fillStyle='#fff';g.beginPath();g.arc(m+a*L,m+b*A,9,0,7);g.fill();g.fillStyle='#12336f';g.font='800 11px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,m+a*L,m+b*A+1)});
      g.strokeStyle='#ffd94a';g.setLineDash([9,7]);g.beginPath();g.moveTo(m+.5*L,m+.2*A);g.quadraticCurveTo(m+.7*L,m+.1*A,m+.85*L,m+.36*A);g.stroke();g.beginPath();g.moveTo(m+.36*L,m+.64*A);g.lineTo(m+.6*L,m+.58*A);g.stroke()});
    mat(3,()=>box(x,y,z-dir*.02,w+.16,h+.16,.03,0xf3f4f6));put(x,y,z+dir*.005,w,h,uv,dir)
  }
  const tele=(x,y,z,w,dir=1,key='tv')=>{mat(3,()=>box(x,y,z-dir*.035,w+.05,w*.5625+.05,.05,0x0e0f11));
    put(x,y,z+dir*.004,w,w*.5625,sign(key,256,144,(g,W,H)=>{const s=g.createLinearGradient(0,0,W,H);s.addColorStop(0,'#0b2f86');s.addColorStop(1,'#1f6bd0');g.fillStyle=s;g.fillRect(-4,-4,W+8,H+8);g.fillStyle='#fff';g.font='800 34px "Barlow",Arial';g.textAlign='center';g.fillText('MENDIZORROTZA',W/2,H*.5);g.font='600 18px "Barlow",Arial';g.fillText('Deportivo Alavés · 1921',W/2,H*.68)}),dir,0xffff00)};
  // ---- corridor ---------------------------------------------------------------
  {
    const z=1.5-T-.01;
    put(-1,1.6,-z,7.4,.9,words('pas1',820,100,'#1c469f',['EL GLORIOSO · 1921']),1);
    put(-18,1.6,z,9,.9,words('pas2',820,82,'#1c469f',['EGIN DEZAGUN HISTORIA BERRIRO']),-1);
    put(-11.4,2.47,z,1.9,.3,words('pvl',250,40,'#f2f4f7',['VESTUARIO LOCAL · ALDAGELA'],'#17377f'),-1);
    put(12.6,2.47,z,1.9,.3,words('pvv',250,40,'#f2f4f7',['VESTUARIO VISITANTE'],'#17377f'),-1);
    put(-5.2,2.47,-z,1.9,.3,words('pzm',250,40,'#f2f4f7',['ZONA MIXTA'],'#17377f'),1);
    put(-23,2.47,-z,1.9,.3,words('ppr',250,40,'#f2f4f7',['SALA DE PRENSA'],'#17377f'),1);
    mat(3,()=>{for(const s of [-1,1])for(const y of [.95,1.02])for(const [a,b] of s>0?[[-29.9,-12.3],[-10.5,11.7],[13.5,21.9]]:[[-29.9,-23.8],[-22.2,-6.1],[-4.3,21.9]])box((a+b)/2,y,s*(1.5-T-.02),b-a,.02,.03,0xf1f3f6)});
    // Double doors to the players' tunnel, with daylight behind frosted glass.
    at(22-T,0,-PI/2);mat(19,()=>face(pt(-1.15,2.3,.02),pt(-1.15,.1,.02),pt(1.15,.1,.02),pt(1.15,2.3,.02),0xdff0e2));mat(3,()=>{for(const x of [-1.18,0,1.18])box(x,1.18,.03,.07,2.36,.06,0x23407e);box(0,2.36,.03,2.43,.08,.06,0x23407e)});
    put(0,2.53,.03,2.2,.26,words('tun',250,30,'#f2f4f7',['ZELAIA · CAMPO'],'#17377f'));home();
    at(-30+T,0,PI/2);mat(3,()=>box(0,1.1,.03,1.9,2.2,.05,0xdadde1));home()
  }
  // ---- home dressing room -------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.vestuario.box,w=.92;
    at(-16.6,z1-T,PI);taquillas(14,14,w);home();block(-23.1,z1-.95,-10.1,z1);
    at(x0+T,6.05,PI/2);taquillas(6,8,w);home();block(x0,2.35,x0+.95,9.75);
    at(-19.6,z0+T,0);taquillas(1,5,w);home();block(-22,z0,-17.2,z0+.95);
    // Slatted luminous ceiling: baffles between lines of light.
    for(let j=0;j<30;j++){const Z=mix(z0,z1,(j+.5)/30);if(j%3!==1)mat(3,()=>box((x0+x1)/2,2.86,Z,x1-x0-.2,.16,.05,j%3?0xe3e6ee:0x6f7584))}
    at(x1-T,4.7,-PI/2);pizarra(0,1.5,.05,3.4,2);home();
    at(x1-T,2.35,-PI/2);tele(0,1.9,.08,1.05);home();
    // Central island: physio couch, kit trunks and match balls.
    mat(3,()=>{for(const s of [-1,1])for(const t of [-1,1])box(-16.4+s*.8,.37,5.6+t*.25,.05,.74,.05,0xaeb4b9)});mat(22,()=>soft(-16.4,.79,5.6,1.95,.1,.66,0x1c4aa6,.04));block(-17.4,5.25,-15.4,5.95);
    for(let i=0;i<2;i++){mat(3,()=>{soft(-13+i*1.0,.36,6.1,.9,.6,.6,0x1c2c55,.02);box(-13+i,.67,6.1,.92,.03,.62,0x9aa1a7)})}block(-13.5,5.8,-11.5,6.4);
    for(let i=0;i<5;i++)balon(-13.3+.27*i,.79,6.0+.13*(i%2));
    mat(3,()=>{soft(-20.6,.4,5.5,.7,.8,.5,0xf0f1f2,.03)});block(-21,5.2,-20.2,5.8);for(let i=0;i<8;i++)mat(3,()=>cyl(-20.85+.17*(i%4),.8,5.37+.2*(i>>2),.033,.2,i%2?0x2f6fd0:0xe8f2fb,10));
  }
  // ---- showers and recovery ------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.agua.box;
    for(let i=0;i<8;i++){const x=x0+1.9+i*.93,z=z1-T;
      mat(21,()=>{rod([x,2.25,z-.02],[x,2.25,z-.34],.012,0xd5d9dc);cyl(x,2.2,z-.36,.1,.025,0xd5d9dc,18);box(x,1.12,z-.03,.1,.14,.05,0xc5cacd)});
      if(i<7){mat(20,()=>face([x+.465,2.05,z],[x+.465,.12,z],[x+.465,.12,z-.95],[x+.465,2.05,z-.95],0xbfe3ea));mat(21,()=>box(x+.465,1.08,z-.95,.03,1.95,.03,0xc5cacd))}
      mat(21,()=>box(x,.006,z-.5,.16,.012,.16,0x8c9296))}
    block(x0+1.5,z1-.5,x1,z1);
    // Two cold plunge pools in club-blue mosaic.
    for(const X of [-6.4,-3.2]){mat(14,()=>{box(X,.42,5,2.4,.84,.16,0x2c5fb8);box(X,.42,7.2,2.4,.84,.16,0x2c5fb8);box(X-1.12,.42,6.1,.16,.84,2.2,0x2c5fb8);box(X+1.12,.42,6.1,.16,.84,2.2,0x2c5fb8)});
      mat(25,()=>face([X-1.05,.70,5.08],[X-1.05,.70,7.12],[X+1.05,.70,7.12],[X+1.05,.70,5.08],0x4fb2d6));
      mat(21,()=>{for(const s of [-.25,.25]){rod([X+s,0,4.82],[X+s,1.35,4.86],.02,0xd5d9dc);rod([X+s,1.35,4.86],[X+s,.8,5.25],.02,0xd5d9dc)}});block(X-1.25,4.8,X+1.25,7.3)}
    // Basins under a long mirror.
    mat(3,()=>{box(-4.4,.84,z0+.36,6.4,.06,.55,0xf5f6f7);box(-4.4,.5,z0+.3,6.3,.6,.4,0x24468f)});mat(26,()=>box(-4.4,1.65,z0+T+.02,6.2,1,.02,0xcfd8dc));
    for(let i=0;i<5;i++){const x=-7+i*1.3;mat(3,()=>cyl(x,.86,z0+.36,.19,.07,0xffffff,22,.22));mat(21,()=>{rod([x,.87,z0+.12],[x,1.1,z0+.12],.014,0xd5d9dc);rod([x,1.1,z0+.12],[x,1.08,z0+.3],.012,0xd5d9dc)})}block(-7.7,z0,-1.1,z0+.65);
    // Exercise bikes in the recovery corner.
    for(let i=0;i<2;i++){const x=-1.0,z=3.0+i*1.1;mat(3,()=>{cyl(x,.0,z,.05,.05,0x222222);box(x-.1,.05,z,1.1,.06,.4,0x25282c);rod([x-.4,.06,z],[x-.32,.92,z],.03,0x25282c);soft(x-.32,.95,z,.27,.07,.2,0x15171a);rod([x+.28,.06,z],[x+.2,1.15,z],.03,0x25282c);rod([x+.2,1.15,z-.22],[x+.2,1.15,z+.22],.018,0x15171a);box(x+.24,1.28,z,.04,.18,.26,0x2f66c0)});block(x-.6,z-.3,x+.5,z+.3)}
  }
  // ---- visitors ----------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.visitante.box;
    at(8.4,z1-T,PI);taquillas(1,12,.95,false);home();block(2.6,z1-.95,14.2,z1);
    at(x0+T,5.3,PI/2);taquillas(13,6,.95,false);home();block(x0,2.4,x0+.95,8.2);
    at(x1-T,5.4,-PI/2);pizarra(0,1.55,.05,2.4,1.42);home();
    mat(22,()=>soft(8.6,.79,4.9,1.95,.1,.66,0x2b3036,.04));mat(3,()=>{for(const s of [-1,1])for(const t of [-1,1])box(8.6+s*.8,.37,4.9+t*.25,.05,.74,.05,0xaeb4b9)});block(7.6,4.55,9.6,5.25);
    put(8.4,2.55,z1-T-.02,4.2,.34,words('ongi',420,36,'#3a5f9f',['ONGI ETORRI · BIENVENIDOS']),-1)
  }
  const trasera=(key,W,H)=>sign(key,W,H,(g)=>{g.fillStyle='#1c4fb0';g.fillRect(-4,-4,W+8,H+8);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';const l=['ALAVÉS','1921','MENDI','GLORIOSO','ARABA','GASTEIZ'];
    for(let j=0;j<7;j++)for(let i=0;i<10;i++){g.globalAlpha=.94;g.font='800 '+H*.052+'px "Barlow",Arial';g.fillText(l[(i+j*2)%6],W*(.12+.76*(i+.5)/10),H*(j+.7)/7.5)}
    g.globalAlpha=1;for(const s of [0,1]){g.save();g.translate(s?W*.955:W*.045,H/2);g.rotate(s?PI/2:-PI/2);g.font='800 '+H*.12+'px "Barlow",Arial';g.fillText('DEPORTIVO ALAVÉS',0,0);g.restore()}});
  // ---- mixed zone ----------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.mixta.box;
    put(-4.2,1.62,z0+T+.02,7.6,1.75,trasera('mixta',760,175),1);
    const line=[[-8.3,-3.6],[-7.2,-3.6],[-6.1,-4.5],[-4.2,-4.5],[-3.2,-3.9],[-1.8,-3.9],[-.4,-3.2]];
    for(let i=0;i<line.length;i++){const [x,z]=line[i];mat(21,()=>box(x,.52,z,.09,1.04,.05,0x8b9095));if(i){const [a,b]=line[i-1];
      mat(21,()=>{const L=Math.hypot(x-a,z-b),t=Math.atan2(-(z-b),x-a);at((x+a)/2,(z+b)/2,t);soft(0,1.06,0,L+.05,.045,.2,0xa9adb1,.012);home()});
      for(let k=0;k<=6;k++){const X=mix(a,x,k/6),Z=mix(b,z,k/6);block(X-.08,Z-.08,X+.08,Z+.08)}}}
    at(x1-T,-4.4,-PI/2);mat(19,()=>face(pt(-2,2.4,.02),pt(-2,.3,.02),pt(2,.3,.02),pt(2,2.4,.02),0xd6efe6));home()
  }
  // ---- press room ------------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.prensa.box;
    // Dais with five microphones before the branded backdrop.
    mat(3,()=>box(x0+1.35,.1,-5.3,2.6,.2,6.4,0xd9d6cf));at(x0+T,-5.3,PI/2);put(0,1.62,.03,6,1.55,trasera('prensa',620,160));home();
    mat(3,()=>{box(x0+2.2,.68,-5.3,.7,.05,5.2,0xf4f3ef);box(x0+2.52,.44,-5.3,.05,.5,5.2,0xf4f3ef)});block(x0,-8.6,x0+2.8,-2);
    for(let i=0;i<5;i++){const z=-7.3+i;at(x0+1.4,z,-PI/2);mat(22,()=>{soft(0,.66,0,.5,.1,.48,0x2a2d33);soft(0,1.05,.24,.48,.62,.08,0x2a2d33)});home();micro(x0+2.15,z,PI/2,.71);put2(x0+2.54,z)}
    function put2(x,z){at(x+.02,z,PI/2);put(0,.58,.02,.42,.13,words('placa',90,28,'#1c4fb0',['ALAVÉS']));home()}
    function micro(x,z,a,y){at(x,z,a,y);mat(3,()=>{cyl(0,0,0,.055,.03,0x16181b,14);let l=[0,.03,0];for(let i=1;i<=5;i++){const p=[0,.03+.26*sin(i/5*1.25),.18*(i/5)**2];rod(l,p,.006,0x24272b,5);l=p}rod(l,[0,l[1]+.02,l[2]+.05],.012,0x0f1012,6)});home()}
    // School layout: rows of four on one side, of two or three on the other.
    for(let r=0;r<9;r++)for(const [z,m] of [[-3.45,4],[-6.75,3]]){
      const X=x0+5.2+r*1.22,len=m*.58;
      mat(3,()=>{box(X,.735,z,.42,.035,len,0xf6f5f2);box(X-.17,.6,z,.03,.2,len-.1,0xc9ccd0);for(const s of [-1,1]){box(X-.02,.36,z+s*(len/2-.08),.06,.72,.05,0xf1f1ef);box(X+.02,.02,z+s*(len/2-.08),.44,.03,.07,0xf1f1ef)}});
      for(let k=0;k<m;k++){const Z=z-len/2+(k+.5)*.58;at(X+.52,Z,PI/2);mat(22,()=>{soft(0,.45,0,.48,.07,.4,0xa9a7a4,.025);soft(0,.72,.2,.48,.42,.06,0xb1afac,.025)});home();if(k%2===0)micro(X-.02,Z,-PI/2,.755)}
      mat(3,()=>{box(X+.6,.3,z,.05,.05,len-.2,0xeceBe8);for(const s of [-.5,.5])box(X+.6,.15,z+s*len*.5,.07,.3,.07,0xecebe8)});
      block(X-.2,z-len/2,X+.85,z+len/2)}
    // Glazed gallery, high counter and back-lit wall.
    const zg=-7.95;mat(20,()=>face([x0+5,2.6,zg],[x0+5,.05,zg],[x1-1.2,.05,zg],[x1-1.2,2.6,zg],0xbfe0e2));
    for(let i=0;i<5;i++)mat(21,()=>box(x0+5+i*(x1-1.2-x0-5)/4,1.3,zg,.025,2.6,.03,0xc2c7ca));
    mat(3,()=>box((x0+x1)/2+1.9,1.04,zg-.3,10.4,.05,.42,0xf4f3ef));mat(21,()=>{for(let i=0;i<8;i++)box(x0+5.4+i*1.45,.51,zg-.3,.06,1.02,.06,0x9da2a6)});
    mat(19,()=>face([x0+4.6,2.5,z0+T+.02],[x0+4.6,.4,z0+T+.02],[x1-.6,.4,z0+T+.02],[x1-.6,2.5,z0+T+.02],0xcfeee6));block(x0+4.9,zg-.55,x1-1.1,zg+.1);
    for(let i=0;i<6;i++)taburete(x0+6+i*1.7,zg-.85,PI,0x7d7b79);
    // Exposed trays and linear luminaires below the black slab.
    for(let i=0;i<4;i++){mat(5,()=>box(x0+4.6+i*3.6,2.62,-2.6,2.6,.02,.08,0xf5f7ff));mat(3,()=>box(x0+4.6+i*3.6,2.66,-2.6,2.7,.06,.14,0xcfd2d5))}
    for(let k=0;k<4;k++)mat(3,()=>box(-17,2.92,-5.9+k*.34,16.6,.05,.2,[0x2f7a46,0x7c3a34,0x31343a,0x2f7a46][k]));
    at(x0+T,-2.35,PI/2);tele(0,1.55,.1,1.2,1,'tv2');home()
  }
  // ---- VIP lounge --------------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.vip.box;
    for(let i=0;i<7;i++)for(const z of [z0+2.7,z0+6.5]){const x=x0+i*(x1-x0)/6;if(x<x0+.4||x>x1-.4)continue;mat(0,()=>box(x,1.48,z,.62,2.96,.5,0xf1efea));mat(3,()=>box(x,.05,z,.66,.1,.54,0xb98850));block(x-.31,z-.25,x+.31,z+.25)}
    for(const z of [z0+2.7,z0+6.5])mat(0,()=>box((x0+x1)/2,2.78,z,x1-x0,.36,.5,0xf1efea));
    // Theatre layout for 189, twenty-one rows of nine.
    for(let r=0;r<21;r++)for(let k=0;k<9;k++)silla(x0+5.6+r*.92,1.25+k*.56,PI/2);
    block(x0+5.2,.95,x0+24.4,6.1);
    at(x0+T,3.4,PI/2);mat(3,()=>box(0,1.62,.05,3.7,2.1,.04,0x1b1c1e));put(0,1.62,.08,3.5,1.95,sign('pantvip',420,234,(g,W,H)=>{g.fillStyle='#f7f8fa';g.fillRect(-4,-4,W+8,H+8);g.fillStyle='#17409c';g.fillRect(0,H*.78,W,H*.22);g.font='800 54px "Barlow",Arial';g.textAlign='center';g.fillText('SALA VIP',W/2,H*.42);g.font='600 24px "Barlow",Arial';g.fillText('Estadio de Mendizorrotza',W/2,H*.58);g.fillStyle='#fff';g.fillText('Deportivo Alavés · 1921',W/2,H*.92)}),1,0xffff00);home();
    mat(3,()=>{soft(x0+2.6,.55,5.6,.6,1.1,.5,0x2b2f36,.03)});block(x0+2.3,5.3,x0+2.9,5.9);
    // Large photographs from the archive along the side wall.
    [0,1,0].forEach((k,i)=>{const im=fotosSala[k];if(!im)return;put(x0+8.5+i*7,1.65,z1-T-.03,3.4,1.9,sign('foto'+k,440,246,(g,W,H)=>{const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;g.drawImage(im,(W-w)/2,(H-h)*.45,w,h)}),-1)});
    // Buffet, high tables and potted bamboo.
    for(const [x,z] of [[x0+16.8,-2.3],[x0+9.6,-5.6]]){mat(22,()=>{soft(x,.42,z,2.1,.84,.8,0xf2f0ea,.02);soft(x,.86,z,2.16,.05,.86,0x1f4a8f,.01);box(x,.76,z+.435,2.16,.2,.01,0x1f4a8f);box(x,.76,z-.435,2.16,.2,.01,0x1f4a8f)});block(x-1.1,z-.45,x+1.1,z+.45);
      for(let i=0;i<4;i++)mat(3,()=>{cyl(x-.75+i*.5,.89,z,.05,.1,0xf6f6f4,14,.02);cyl(x-.75+i*.5,.99,z,.14,.015,0xfafafa,20)})}
    for(const [x,z] of [[45.3,-5.4],[48.2,-2.6],[52.6,-5.3],[61.2,-2.4],[63.4,-5.2]]){mesaAlta(x,z,rnd()<.5?0x474b52:0xe4e1da);for(let i=0;i<3;i++){const a=i*2.1+x;taburete(x+.72*cos(a),z+.72*sin(a),-a+PI/2+PI)}}
    for(const [x,z] of [[50.2,-.95],[59.9,-.95],[46.4,-6.4],[56.4,-6.3],[64.9,-.95]])planta(x,z,1.45);
    // Bar in blue mosaic with a rounded oak top.
    const X=x1-3.3,Z=-3.4;mat(14,()=>{box(X,.52,Z,.5,1.04,5.2,0x2a4585);box(X+1.3,.52,Z+2.35,2.6,1.04,.5,0x2a4585)});mat(24,()=>{soft(X-.06,1.09,Z,.78,.07,5.5,0xb67a3a,.03);soft(X+1.3,1.09,Z+2.4,2.8,.07,.76,0xb67a3a,.03)});block(X-.4,Z-2.8,x1,Z+2.8);
    at(x1-T,-3.4,-PI/2);mat(14,()=>box(0,1.45,.05,5.2,1.9,.05,0x2a4585));mat(26,()=>box(0,1.75,.09,4.6,1,.02,0xcfd8dc));
    mat(3,()=>{for(const y of [1.3,1.75,2.2])box(0,y,.22,4.5,.02,.24,0xdfe9ea)});for(let i=0;i<26;i++)mat(3,()=>cyl(-2.1+i*.17,1.31+.45*(i%3),.22,.032,.24,[0x2c5a34,0x6a3a1d,0xd9e6ea,0x1f3a6e][i%4],10,.014));home();
    at(x1-T,3.4,-PI/2);mat(19,()=>face(pt(-.7,2.2,.02),pt(-.7,.1,.02),pt(.7,.1,.02),pt(.7,2.2,.02),0xe5f1f5));home()
  }
  // ---- presidency lobby ----------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.lobby.box;
    // Angled bar with a fluted aluminium front.
    const L=[[44.2,22.7],[47.6,22.7],[49.9,24.3],[53.8,24.3]];
    for(let i=1;i<L.length;i++){const [a,b]=L[i-1],[x,z]=L[i],len=Math.hypot(x-a,z-b),t=Math.atan2(-(z-b),x-a);at((a+x)/2,(b+z)/2,t);
      mat(18,()=>box(0,.58,.18,len+.08,.78,.06,0xc3cad3));mat(21,()=>{box(0,1.03,.2,len+.12,.14,.08,0xaab0b5);box(0,.1,.2,len+.08,.2,.07,0xaab0b5)});mat(24,()=>soft(0,1.13,-.06,len+.24,.06,.72,0xb0793f,.02));home();
      for(let k=0;k<=5;k++){const X=mix(a,x,k/5),Z=mix(b,z,k/5);block(X-.35,Z-.45,X+.35,Z+.35)}}
    block(44.2,z0,53.8,22.6);
    // Back bar: timber lintel with raised steel letters over a mirror.
    mat(24,()=>{box(49,2.05,z0+.5,9.6,.62,.12,0xc59656);box(49,.5,z0+.42,9.6,1,.6,0xb98a4d)});mat(26,()=>box(49,1.42,z0+T+.03,9.6,.68,.02,0xcfd8dc));mat(5,()=>box(49,1.735,z0+.46,9.4,.012,.05,0xffd9a0));
    put(49,2.05,z0+.565,5.6,.36,sign('sad',700,46,(g,W,H)=>{g.clearRect(-4,-4,W+8,H+8);g.fillStyle='#e3e7ea';g.font='700 42px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('DEPORTIVO ALAVÉS S.A.D.',W/2,H*.55)}));
    for(let i=0;i<14;i++)mat(3,()=>cyl(45.4+i*.22+(i>6?2.4:0),1,z0+.45,.045,.08,0xf6f5f2,14,.055));
    mat(3,()=>{soft(50.4,1.2,z0+.45,.42,.4,.36,0xe9eaeb,.02);soft(51,1.2,z0+.45,.42,.4,.36,0xb83a30,.02)});
    // Sloping bulkhead of the terrace crossing the ceiling.
    mat(0,()=>{const A=[[44,2.99,23.3],[50.2,2.99,25.4],[57,2.99,25.4]],B=A.map(([x,,z])=>[x,2.62,z-.35]),C=A.map(([x,,z])=>[x,2.62,z-1.5]);for(let i=1;i<3;i++){face(A[i-1],B[i-1],B[i],A[i],0xa79f91);face(B[i-1],C[i-1],C[i],B[i],0xa79f91)}});
    for(const [x,z] of [[42.7,25.4],[55.9,24.7]]){mat(21,()=>cyl(x,.12,z,.4,2.9,0xb4b8bb,40));mat(3,()=>cyl(x,0,z,.42,.12,0xd3d6d8,40));block(x-.4,z-.4,x+.4,z+.4)}
    planta(43.7,25.2,1.5);planta(56.2,27.2,1.3);planta(41,27.2,1.2);
    // Windows to the promenade behind fabric blinds.
    for(let i=0;i<4;i++){const x=43+i*3.5;mat(19,()=>face([x+1.2,2.5,z1-T-.02],[x+1.2,.5,z1-T-.02],[x-1.2,.5,z1-T-.02],[x-1.2,2.5,z1-T-.02],0xfffaf0));mat(3,()=>{box(x,2.55,z1-.1,2.5,.08,.08,0xe8e6e0);box(x,1.5,z1-.1,.05,2,.05,0xe8e6e0);box(x,.46,z1-.14,2.5,.05,.18,0xe8e6e0)})}
    // Mannequin in home colours.
    const X=52,Z=27.1;const kit=sign('kit',120,150,(g,W,H)=>{g.fillStyle='#f4f6f8';g.fillRect(-4,-4,W+8,H+8);g.fillStyle='#1a4cae';for(let i=0;i<4;i++)g.fillRect(W*(.02+.26*i),0,W*.13,H)});
    const lathe=(pr,c,uv)=>{const m=18;for(let i=1;i<pr.length;i++)for(let j=0;j<m;j++){const p=(k,a)=>{const t=a*2*PI/m;return [X+pr[k][1]*cos(t),pr[k][0],Z+pr[k][2]*sin(t)]},u=j/m*3%1,u2=u+3/m,W=uv?uv[2]-uv[0]:0;
      if(uv){const f=(a)=>uv[0]+W*Math.min(.99,a);mat(0,()=>face(p(i,j),p(i-1,j),p(i-1,j+1),p(i,j+1),0xffffff,[f(u),uv[1]+8,f(u2),uv[3]-8]))}else mat(3,()=>face(p(i,j),p(i-1,j),p(i-1,j+1),p(i,j+1),c))}};
    lathe([[.86,.17,.12],[1.05,.155,.105],[1.3,.2,.125],[1.42,.17,.1],[1.47,.06,.06]],0,kit);lathe([[.55,.19,.14],[.92,.165,.12]],0x1a4cae);lathe([[1.46,.05,.05],[1.55,.05,.05],[1.62,.08,.09],[1.72,.085,.1],[1.8,.06,.07],[1.83,.01,.01]],0xf0efec);
    mat(3,()=>{for(const s of [-1,1]){rod([X+s*.09,.03,Z],[X+s*.09,.6,Z],.055,0xf0efec,10);rod([X+s*.2,1.38,Z],[X+s*.27,.82,Z-.02],.035,0xf0efec,10)}cyl(X,0,Z,.24,.025,0xd8d8d6,24)});for(const s of [-1,1])mat(3,()=>rod([X+s*.19,1.39,Z],[X+s*.235,1.13,Z],.06,s<0?0x1a4cae:0xf4f6f8,10));block(X-.3,Z-.25,X+.3,Z+.25);
    // Informal seating.
    for(const [x,z,a] of [[45.8,26.6,0],[47.9,26.6,0]]){at(x,z,a);mat(22,()=>{soft(0,.3,0,1.6,.3,.75,0x26334f,.06);soft(0,.62,.32,1.6,.45,.18,0x26334f,.06);for(const s of [-1,1])soft(s*.76,.45,0,.16,.3,.75,0x26334f,.05)});home();block(x-.85,z-.4,x+.85,z+.45)}
    mat(3,()=>{soft(46.85,.36,25.6,1.1,.05,.55,0x1d1f23,.02);for(const s of [-1,1])box(46.85+s*.45,.17,25.6,.05,.34,.45,0x8f949a)});block(46.3,25.3,47.4,25.9);
    at(x0+T,25.6,PI/2);tele(0,1.6,.08,1,1);home();
    for(let i=0;i<4;i++)taburete(50.7+i*.8,25.05,0,0xc8995c)
  }
  // ---- boardroom -------------------------------------------------------------------------
  {
    const [x0,z0,x1,z1]=SALAS.presidencia.box,cz=21.6;
    mat(3,()=>{soft(60.8,.735,cz,4.4,.045,1.15,0xf6f6f4,.02);for(const s of [-1.9,0,1.9])box(60.8+s,.36,cz,.08,.72,.8,0xe2e3e4)});block(58.55,cz-.6,63.05,cz+.6);
    for(let i=0;i<6;i++){silla(59+i*.72,cz-.86,PI);silla(59+i*.72,cz+.86,0)}
    mat(27,()=>face([x0+.6,2.7,z1-T-.02],[x1-.3,2.7,z1-T-.02],[x1-.3,.08,z1-T-.02],[x0+.6,.08,z1-T-.02],0x9fc9bf));
    for(let i=0;i<4;i++)mat(3,()=>box(x0+.6+i*(x1-x0-.9)/3,1.4,z1-T-.03,.015,2.6,.012,0xd7e6e2));
    for(let i=0;i<3;i++)mat(19,()=>face([x0+1.0+i*2,2.45,z0+T+.02],[x0+1.0+i*2,.45,z0+T+.02],[x0+2.8+i*2,.45,z0+T+.02],[x0+2.8+i*2,2.45,z0+T+.02],0xfffdf6));
    at(x1-T,cz,-PI/2);tele(0,1.4,.1,1.25,1,'tv');home();
    micro2(60,cz);function micro2(x,z){mat(3,()=>{soft(x,.79,z,.3,.02,.22,0x2b2f36);soft(x+1.4,.79,z-.2,.3,.02,.22,0x2b2f36)})}
  }
  home();
  const atlas=document.createElement('canvas');atlas.width=atlas.height=4;
  return {v:v.slice(0,n),count:n,year:2026,roof:true,crowd:false,atlas,solids:[],actors:[],walkers:[{first:n}],glass:new Float32Array(glass),indoor:true,bounds:[[-31,0,-10.5],[70,3.2,29]]}
}
// Movement stays inside the rooms and door openings.
function walkInside(X,Z){
  const inRoom=([a,b,c,d],m)=>(x,z)=>x>a+m&&x<c-m&&z>b+m&&z<d-m;
  const rooms=Object.values(SALAS).map(r=>inRoom(r.box,.34));
  const doors=PUERTAS.map(([id,s,c,w])=>{const [a,b,e,d]=SALAS[id].box;return s==='n'||s==='s'?inRoom([c-w/2,(s==='n'?d:b)-.55,c+w/2,(s==='n'?d:b)+.55],.16):inRoom([(s==='e'?e:a)-.55,c-w/2,(s==='e'?e:a)+.55,c+w/2],.16)});
  const free=(x,z)=>(rooms.some(f=>f(x,z))||doors.some(f=>f(x,z)))&&!obstaculos.some(([a,b,c,d])=>x>a-.2&&x<c+.2&&z>b-.2&&z<d+.2);
  const n=Math.max(1,Math.ceil(Math.hypot(X-pos[0],Z-pos[2])/.08)),dx1=(X-pos[0])/n,dz1=(Z-pos[2])/n;
  for(let i=0;i<n;i++){if(free(pos[0]+dx1,pos[2]))pos[0]+=dx1;if(free(pos[0],pos[2]+dz1))pos[2]+=dz1}
  pos[1]=1.66;const now=Object.entries(SALAS).find(([,r])=>inRoom(r.box,0)(pos[0],pos[2]))?.[0];
  if(now&&typeof salaActual==='function')salaActual(now)
}
// The boxes belong to the stadium model: free movement within one box.
function walkPalco(X,Z){
  if(tourStop==='palco'){pos[0]=clamp(X,.35,7.6);pos[2]=clamp(Z,-61.7,-57.35);if(Math.abs(pos[0]-4)<2.1&&pos[2]>-58.35)pos[2]=-58.35;if(pos[0]>6.75)pos[0]=6.75;pos[1]=13.72+1.66}
  else{pos[0]=clamp(X,-17,17);pos[2]=clamp(Z,-60.9,-57.15);const r=-pos[2];pos[1]=(r<58.35?10.2:r<59.7?10.42:10.64)+1.62}
}

