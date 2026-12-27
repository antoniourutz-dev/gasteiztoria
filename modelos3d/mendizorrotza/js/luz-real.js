/* Physically based renderer for the visit. It shares the WebGL2 context and
   the vertex format of the compact renderer:
     uv.x < -1024        repeated photographic material (slot = -uv.x/1024)
     -1024 < uv.x < 0    plain paint. uv.y = -1-kind, uv.x = -2-parameter
     0 <= uv.x < 2048    historical atlas
     uv.x >= 4096        high-resolution signs
   kinds: 0 matt, 1 corrugated aluminium, 2 glass, 3 lacquered steel or
   plastic, 4 concrete, 5 lamp, 6 translucent sheet, 7 roof sheet, 9 paving,
   10 screen. */
// Touch devices draw the signs at half size: a 4096 px sheet takes 150 MB
// between both memories.
function reducida(c,lado){const r=document.createElement('canvas');r.width=r.height=lado;r.getContext('2d').drawImage(c,0,0,lado,lado);return r}
const letreros={canvas:null,map:{},x:0,y:0,row:0,version:0,k:TACTIL?.5:1};
function letrero(key,w,h,paint){
  if(letreros.map[key])return letreros.map[key];
  if(!letreros.canvas){letreros.canvas=document.createElement('canvas');letreros.canvas.width=letreros.canvas.height=4096*letreros.k;letreros.canvas.getContext('2d').scale(letreros.k,letreros.k)}
  const g=letreros.canvas.getContext('2d');
  if(letreros.x+w+8>4096){letreros.x=0;letreros.y+=letreros.row+8;letreros.row=0}
  if(letreros.y+h>4096)throw Error('Atlas de letreros completo');
  const x=letreros.x+4,y=letreros.y+4;letreros.x+=w+8;letreros.row=Math.max(letreros.row,h);
  g.save();g.beginPath();g.rect(x-3,y-3,w+6,h+6);g.clip();g.translate(x,y);paint(g,w,h);g.restore();
  letreros.version++;
  return letreros.map[key]=[4096+x,y,4096+x+w,y+h]
}
// True solar position for Vitoria-Gasteiz, in the axes of the model.
let sunHour=17,sunDay=258;
function sunVector(hour=sunHour,day=sunDay){
  const lat=42.837*PI/180,dec=-23.44*PI/180*cos(2*PI*(day+10)/365);
  const b=2*PI*(day-81)/364,eq=(9.87*sin(2*b)-7.53*cos(b)-1.5*sin(b))/60;
  const summer=day>87&&day<298?2:1;
  const H=(hour-summer-2.688/15+eq-12)*PI/12;
  const up=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(H);
  const east=-cos(dec)*sin(H),north=cos(lat)*sin(dec)-sin(lat)*cos(dec)*cos(H);
  return [-.9928*east+.1197*north,up,.1197*east+.9928*north]
}
function seatMesh(profile,cols,beam,shell=true){
  // [height, depth, half width] of the face people sit on, from lip to the top
  // of the backrest. The shell has thickness and rolled edges: every section is
  // a closed ring. The seventh value darkens the paint where light is blocked.
  const v=[],n=profile.length,N=shell?2*(cols+1):cols+1,P=[],K=[];
  profile.forEach(([y,z,w],i)=>{
    const a=profile[Math.max(0,i-1)],b=profile[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ny=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;
    const back=clamp((y-.4)/.08,0,1),end=i===0||i===n-1;
    for(let c=0;c<(shell?2:1);c++)for(let k=0;k<=cols;k++){
      const j=c?cols-k:k,s=cols>3?-cos(PI*j/cols):j/cols*2-1,g=c?(end?.011:.025)*(1-.35*s*s):0;
      P.push([s*w*(c?.985:1),y+(1-back)*.022*s*s-ny*g,z-back*1.35*(s*w)**2-nz*g]);
      K.push(c?mix(.72,.96,back*clamp((y-.45)/.3,0,1)):back?mix(.8,1.06,clamp((y-.42)/.2,0,1)):mix(1.04,.82,clamp((z+.02)/.16,0,1)))
    }
  });
  const faces=[],M=P.map(()=>[0,0,0]);
  for(let i=0;i<n-1;i++)for(let j=0;j<(shell?N:cols);j++){const a=i*N+j,b=i*N+(j+1)%N,c=a+N,d=b+N;faces.push([a,c,d],[a,d,b])}
  for(const f of faces){
    const [a,b,c]=f.map(q=>P[q]),u=b.map((q,k)=>q-a[k]),w=c.map((q,k)=>q-a[k]),m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    for(const q of f)for(let k=0;k<3;k++)M[q][k]+=m[k]
  }
  for(const f of faces)for(const q of f){const l=Math.hypot(...M[q])||1;v.push(...P[q],...M[q].map(k=>k/l),K[q])}
  if(beam){
    const box=(x0,x1,y0,y1,z0,z1)=>{
      for(const [n,q] of [[[0,0,-1],[[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0]]],[[0,-1,0],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]],
        [[0,0,1],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]],[[-1,0,0],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]],[[1,0,0],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]]])
        for(const k of [0,1,2,0,2,3])v.push(...q[k],...n,.34)
    };
    box(-.05,.05,.02,.36,.03,.1);
    box(-.15,.15,.33,.365,.0,.12)
  }
  return new Float32Array(v)
}
const seatFull=[[.355,-.236,.18],[.38,-.232,.203],[.396,-.208,.216],[.394,-.12,.226],[.382,0,.23],[.38,.1,.232],[.396,.165,.232],[.44,.2,.232],[.52,.216,.231],[.62,.232,.228],[.665,.239,.221],[.7,.245,.206],[.722,.25,.184],[.735,.254,.155],[.741,.259,.11]];
const seatShapes=[
  seatMesh(seatFull,8,true),
  seatMesh([0,2,4,6,8,10,12,14].map(i=>seatFull[i]),3,false),
  // Far away it stands in for the shell, its bracket and their shadows.
  seatMesh([[.36,-.236,.225],[.38,0,.24],[.4,.17,.245],[.77,.25,.235]],1,false,false),
  // The fourth, between the first two, keeps the shell with fewer facets.
  seatMesh([0,2,4,6,8,10,12,14].map(i=>seatFull[i]),4,true)
];
// A seated supporter in local axes, -Z towards the pitch. The seventh value
// selects cloth, skin, hair or trousers in the vertex shader.
function fanMesh(level,cheer=false){
  const v=[],n=[7,5,3][level];
  const tube=(a,b,r,s,k,m=n,flat=1)=>{
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,w=d.map(q=>q/l),t=Math.abs(w[1])>.8?[1,0,0]:[0,1,0];
    let e=[w[1]*t[2]-w[2]*t[1],w[2]*t[0]-w[0]*t[2],w[0]*t[1]-w[1]*t[0]];const q=Math.hypot(...e);e=e.map(x=>x/q);
    const f=[w[1]*e[2]-w[2]*e[1],w[2]*e[0]-w[0]*e[2],w[0]*e[1]-w[1]*e[0]];
    const P=(c,R,i)=>{const A=i*2*PI/m,N=e.map((x,j)=>x*cos(A)*(w[1]>.8?1:1)+f[j]*sin(A));return [[c[0]+N[0]*R,c[1]+N[1]*R,c[2]+N[2]*R*flat],N]};
    for(let i=0;i<m;i++)for(const [c,R,j] of [[a,r,i],[b,s,i],[b,s,i+1],[a,r,i],[b,s,i+1],[a,r,i+1]]){const [p,N]=P(c,R,j);v.push(...p,...N,k)}
  };
  const ball=(c,r,k,sy=1.2,lo=-1)=>{const U=[6,4,3][level],W=[9,6,4][level];
    for(let i=0;i<U;i++)for(let j=0;j<W;j++){
      const p=(a,b)=>{const t=mix(lo,1,a/U)*PI/2,u=b*2*PI/W,N=[cos(t)*sin(u),sin(t),cos(t)*cos(u)];return [c[0]+N[0]*r,c[1]+N[1]*r*sy,c[2]+N[2]*r,...N,k]};
      v.push(...p(i,j),...p(i+1,j),...p(i+1,j+1),...p(i,j),...p(i+1,j+1),...p(i,j+1))}};
  const y=.42;
  if(level===2){
    // Far crowd: torso, thighs, head and hair in fewer than forty triangles.
    tube([0,y+.02,.03],[0,y+.46,-.01],.2,.15,1,4,.72);tube([0,y+.05,.02],[0,y+.0,-.42],.15,.13,4,3);
    const o=[0,y+.64,-.03],k=.105,P=[[k,0,0],[0,0,k],[-k,0,0],[0,0,-k]];
    for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];
      for(const [t,c] of [[.135,3],[-.13,2]])for(const p of [a,b,[0,t,0]])v.push(o[0]+p[0],o[1]+p[1],o[2]+p[2],p[0]/k,p[1]/k*.7,p[2]/k,i>1&&t>0&&p[1]===0?2:c)}
    return new Float32Array(v)
  }
  tube([0,y,.04],[0,y+.30,-.0],.175,.20,1,n+1,.74);tube([0,y+.30,0],[0,y+.47,-.01],.20,.085,1,n+1,.74);
  if(level<2)tube([0,y+.44,-.01],[0,y+.55,-.02],.055,.05,2);
  ball([0,y+.635,-.03],.092,2);ball([0,y+.65,-.012],.1,3,1.2,.05);
  for(const s of [-1,1]){
    tube([s*.09,y+.05,.03],[s*.11,y+.06,-.38],.09,.075,4,Math.max(3,n-1));tube([s*.11,y+.06,-.38],[s*.12,y-.34,-.33],.066,.05,4,Math.max(3,n-1));
    if(cheer&&level<2){tube([s*.2,y+.41,0],[s*.29,y+.66,-.1],.06,.05,1,Math.max(3,n-1));tube([s*.29,y+.66,-.1],[s*.2,y+.92,-.14],.045,.04,2,Math.max(3,n-1))}
    else if(level<2){tube([s*.2,y+.41,0],[s*.25,y+.17,-.09],.062,.052,1,Math.max(3,n-1));tube([s*.25,y+.17,-.09],[s*.08,y+.13,-.29],.046,.04,2,Math.max(3,n-1))}
    if(level<1)tube([s*.12,y-.33,-.33],[s*.12,y-.37,-.47],.055,.04,3,5)
  }
  if(level<2)tube([0,y+.40,-.005],[0,y+.475,-.012],.115,.085,5,n+1,.85);
  return new Float32Array(v)
}
// The supporters sitting next to the visitor: smooth limbs, shoulders, a jaw,
// nose, ears and hair cut to a hairline. Generic figures, nobody in particular.
function nearFan(cheer=false,round=1){
  const v=[];
  // Rings [x, y, z, half width, half depth] along a limb, with welded normals.
  const loft=(rings,k,m=12,shape)=>{
    m=Math.max(5,Math.round(m*round));const P=[],n=rings.length;
    rings.forEach((q,i)=>{
      const a=rings[Math.max(0,i-1)],b=rings[Math.min(n-1,i+1)],d=[0,1,2].map(j=>b[j]-a[j]),l=Math.hypot(...d)||1,w=d.map(x=>x/l);
      const up=Math.abs(w[1])>.72;let e=up?[1,0,0]:[0,1,0];const o=e[0]*w[0]+e[1]*w[1]+e[2]*w[2];e=e.map((x,j)=>x-w[j]*o);const L=Math.hypot(...e);e=e.map(x=>x/L);
      const f=[w[1]*e[2]-w[2]*e[1],w[2]*e[0]-w[0]*e[2],w[0]*e[1]-w[1]*e[0]];
      for(let j=0;j<m;j++){const t=j*2*PI/m,p=[0,1,2].map(c=>q[c]+e[c]*cos(t)*q[3]+f[c]*sin(t)*(q[4]||q[3]));P.push(shape?shape(p,i/(n-1),t):p)}
    });
    weld(P,n,m,k)
  };
  const weld=(P,n,m,k)=>{
    const M=P.map(()=>[0,0,0]),T=[];
    for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;T.push([a,b,a+m],[b,b+m,a+m])}
    let out=0;const c=[0,1,2].map(q=>P.reduce((a,p)=>a+p[q],0)/P.length);
    for(const t of T){const [a,b,d]=t.map(q=>P[q]),u=b.map((x,q)=>x-a[q]),w=d.map((x,q)=>x-a[q]),N=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
      out+=N[0]*(a[0]-c[0])+N[1]*(a[1]-c[1])+N[2]*(a[2]-c[2]);for(const q of t)for(let j=0;j<3;j++)M[q][j]+=N[j]}
    const g=out<0?-1:1;
    for(const t of T)for(const q of g<0?[t[0],t[2],t[1]]:t){const l=Math.hypot(...M[q])||1;v.push(...P[q],...M[q].map(x=>g*x/l),k)}
  };
  const y=.42,H=y+.655;
  loft([[0,y-.02,.05,.13,.09],[0,y+.02,.05,.175,.125],[0,y+.14,.035,.172,.122],[0,y+.27,.015,.182,.122],[0,y+.37,0,.2,.12],[0,y+.43,-.004,.198,.105],[0,y+.468,-.006,.155,.085],[0,y+.495,-.01,.095,.068],[0,y+.51,-.012,.06,.058]],1,16);
  loft([[0,y+.47,-.012,.056,.056],[0,y+.53,-.02,.05,.052],[0,y+.58,-.025,.05,.055]],2,12);
  // Head: narrow chin, cheekbones and rounded skull.
  loft([[0,H-.128,-.062,.012,.014],[0,H-.12,-.056,.034,.036],[0,H-.095,-.044,.052,.06],[0,H-.06,-.034,.063,.078],[0,H-.02,-.028,.071,.088],[0,H+.025,-.024,.075,.093],[0,H+.065,-.02,.071,.089],[0,H+.098,-.016,.055,.07],[0,H+.118,-.014,.03,.04],[0,H+.123,-.013,.004,.005]],2,16);
  loft([[0,H+.018,-.112,.005,.004],[0,H-.004,-.12,.009,.009],[0,H-.022,-.126,.013,.012],[0,H-.032,-.12,.008,.008]],2,8);
  for(const s of [-1,1])loft([[s*.071,H-.026,-.012,.005,.01],[s*.077,H-.012,-.01,.008,.016],[s*.08,H+.01,-.006,.008,.019],[s*.075,H+.026,-.004,.004,.012]],2,8);
  // Hair follows the skull and ends at a hairline: high in front, low behind.
  {const m=Math.round(20*round),n=round<1?5:8,P=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const t=j*2*PI/m,front=(1-cos(t))/2,edge=mix(-.075,.062,Math.pow(clamp(front*1.12,0,1),.75)),a=i/(n-1);
    const h=mix(edge,.1365,Math.pow(a,.8)),q=Math.sqrt(Math.max(0,1-Math.pow((h-.02)/(h>.02?.1165:.19),2))),e=i?1:.93;
    P.push([sin(t)*.082*q*e,H+h,-.018+cos(t)*.1*q*e])}
  weld(P,n,m,3)}
  for(const s of [-1,1]){
    loft([[s*.075,y+.03,.05,.06],[s*.088,y+.045,-.02,.082],[s*.1,y+.05,-.2,.076],[s*.108,y+.052,-.33,.066],[s*.111,y+.035,-.39,.062],[s*.113,y-.02,-.405,.058],[s*.116,y-.14,-.385,.056],[s*.12,y-.3,-.35,.05],[s*.12,y-.345,-.345,.05]],4,12);
    loft([[s*.12,y-.372,-.285,.03,.02],[s*.12,y-.366,-.31,.036,.04],[s*.12,y-.368,-.38,.035,.04],[s*.122,y-.38,-.46,.027,.042],[s*.123,y-.388,-.5,.014,.026]],3,10);
    const arm=cheer?[[s*.165,y+.43,0,.05],[s*.205,y+.44,-.01,.058],[s*.245,y+.5,-.04,.054],[s*.285,y+.6,-.08,.049],[s*.297,y+.655,-.1,.046]]:[[s*.165,y+.43,0,.05],[s*.21,y+.41,0,.06],[s*.232,y+.33,-.012,.055],[s*.247,y+.23,-.035,.05],[s*.25,y+.185,-.055,.048]];
    const fore=cheer?[[s*.292,y+.63,-.092,.04],[s*.3,y+.68,-.11,.04],[s*.275,y+.76,-.125,.036],[s*.235,y+.87,-.14,.027],[s*.225,y+.9,-.144,.03,.022],[s*.215,y+.945,-.15,.036,.018],[s*.205,y+1,-.155,.03,.012],[s*.2,y+1.03,-.155,.012,.006]]
      :[[s*.249,y+.215,-.045,.04],[s*.247,y+.165,-.075,.041],[s*.21,y+.145,-.15,.037],[s*.15,y+.135,-.24,.028],[s*.125,y+.132,-.27,.026,.032],[s*.095,y+.128,-.305,.022,.036],[s*.06,y+.122,-.33,.014,.026]];
    loft(arm,1,12);loft(fore,2,10)
  }
  // Scarf, lying on the shoulders and hanging down the chest.
  loft([[0,y+.452,-.012,.122,.094],[0,y+.478,-.014,.118,.092],[0,y+.505,-.018,.092,.08],[0,y+.52,-.02,.07,.066],[0,y+.512,-.02,.056,.056]],5,16);
  for(const s of [-1,1])loft([[s*.058,y+.48,-.098,.035,.012],[s*.062,y+.4,-.128,.036,.013],[s*.066,y+.26,-.125,.037,.012],[s*.068,y+.17,-.112,.036,.01]],5,8);
  return new Float32Array(v)
}
// The fourth shape stands between the first and the second.
const fanShapes=[nearFan(),fanMesh(1),fanMesh(2),nearFan(false,.5)],cheerShapes=[nearFan(true),fanMesh(1,true),fanMesh(2),nearFan(true,.5)];
const HDCOMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;
`;
const HDDECODE=`
  void decode(vec2 uv,out vec2 tex,out float slot,out float kind){
    kind=0.;
    if(uv.x< -1024.){slot=floor(-uv.x/1024.);tex=vec2(-uv.x-slot*1024.-512.,uv.y);
      kind=slot==18.?2.:slot==17.?7.:slot==15.||slot==16.?3.:0.;}
    else if(uv.x<0.){slot=0.;kind=floor(-uv.y-.5);tex=vec2(-uv.x-2.,0.);}
    else if(uv.x>=4096.){slot=-2.;tex=(uv-vec2(4096.,0.))/vec2(4096.,4096.);kind=3.;}
    else{slot=-1.;tex=uv/2048.;}
  }
  uniform float clock;
  vec3 sway(vec3 p,vec2 uv,float slot){
    if(clock>0.){
      if(slot==21.||slot==8.||slot==9.||slot==10.||slot==23.){
        float bend=slot==21.?(.055*max(0.,p.y-.1)):(slot==10.?.013:.081);
        float gust=sin(dot(p.xz,vec2(.73,.204))-clock*1.78)+.43*sin(p.z*1.89-clock*3.4);
        p.xz+=bend*gust*vec2(1.,.32)*(1.-smoothstep(.06,1.,uv.y));
      }
      if(slot==-1.&&uv.x>1024.&&uv.y>1800.){
        float shift=.018*sin(clock*1.85+1.3*p.x+.47*p.z);p.y+=shift;p.x+=shift*.83;
      }
    }
    return p;
  }`;
const HDFRAG=HDCOMMON+`
in vec3 wp,tint,vn;in vec2 tex;flat in float slot,kind;
uniform sampler2DArray surfaces;uniform sampler2D paint,aerial,signs;
uniform sampler2DShadow sunNear,sunFar;uniform sampler3D ambient;
uniform mat4 lightNear,lightFar;
uniform vec3 eye,sun,sunColor,skyZenith,skyHorizon;
uniform float night,overcast,current,terrain,exposure,blade,quality,clock,sodden,lampsOn;
out vec4 result;
uniform float indoor,pane,maqueta;uniform vec4 roomBox[9],roomLight[9],roomTone[9];uniform float roomTop[9];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.13+7.1)+.17*noise(p*4.31+3.7);}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 env(vec3 r,float rough){
  float h=r.y;
  vec3 sky=mix(skyHorizon,skyZenith,pow(clamp(h,0.,1.),.52));
  vec3 land=vec3(.10,.115,.075)*(.25+skyHorizon);
  vec3 trees=vec3(.055,.075,.04)*(.25+skyHorizon);
  float k=smoothstep(-.05-rough*.4,.05+rough*.4,h);
  vec3 c=mix(land,sky,k);
  c=mix(c,trees,(1.-rough)*smoothstep(.17,.1,h+.05*noise(r.xz*9.))*smoothstep(-.06,.0,h));
  if(rough<.5&&overcast<.5){float cl=fbm(r.xz/(abs(h)+.18)*1.7);c=mix(c,skyHorizon*1.5,smoothstep(.5,.75,cl)*smoothstep(.1,.35,h)*.65);}
  return c;
}
float shadowTap(sampler2DShadow map,vec3 q,float texel,float radius,int n){
  float a=6.2831*hash(gl_FragCoord.xy*.37+.5),s=0.;
  for(int i=0;i<n;i++){float r=sqrt((float(i)+.5)/float(n))*radius,t=a+float(i)*2.39996;
    s+=texture(map,vec3(q.xy+vec2(cos(t),sin(t))*r*texel,q.z));}
  return s/float(n);
}
float sunlight(vec3 p,vec3 n){
  vec3 o=p+n*.07;
  vec4 a=lightNear*vec4(o,1.);vec3 q=a.xyz*.5+.5;
  vec2 e=abs(q.xy-.5);
  if(max(e.x,e.y)<.495&&q.z<1.)return shadowTap(sunNear,q-vec3(0,0,.00045),1./float(textureSize(sunNear,0).x),1.9,quality>.5?12:6);
  a=lightFar*vec4(p+n*.35,1.);q=a.xyz*.5+.5;e=abs(q.xy-.5);
  if(max(e.x,e.y)<.495&&q.z<1.)return shadowTap(sunFar,q-vec3(0,0,.0012),1./float(textureSize(sunFar,0).x),1.5,quality>.5?8:4);
  return 1.;
}
// Analytical chalk: sharp at the boot and at the far goal alike.
float strokeAt(float d,float w,float px){return 1.-smoothstep(w*.5-px*.5,w*.5+px*.5,abs(d))*1.;}
float chalk(vec2 p){
  float px=max(length(fwidth(p))*.72,.006);
  vec2 a=abs(p);float w=.12,l=0.;
  float keep=min(1.,w/px*1.35);
  #define SEG(D,C) if(C)l=max(l,strokeAt(D,w,px));
  SEG(a.y-34.,a.x<52.56) SEG(a.x-52.5,a.y<34.06) SEG(p.x,a.y<34.)
  SEG(length(p)-9.15,true) l=max(l,1.-smoothstep(.11,.11+px,length(p)));
  SEG(a.x-36.,a.y<20.22) SEG(a.y-20.16,a.x>36.&&a.x<52.5)
  SEG(a.x-47.,a.y<9.22) SEG(a.y-9.16,a.x>47.&&a.x<52.5)
  vec2 s=vec2(a.x-41.5,p.y);l=max(l,1.-smoothstep(.11,.11+px,length(s)));
  SEG(length(s)-9.15,a.x<36.) SEG(length(vec2(52.5-a.x,34.-a.y))-1.,a.x<52.5&&a.y<34.)
  return l*mix(1.,.8,1.-keep);
}
vec3 turf(vec3 p,vec3 v,out float gloss){
  vec2 q=p.xz;vec2 a=abs(q);
  float across=sin(PIV*(q.x+52.5)/5.25),along=sin(PIV*(q.y+34.)/5.6667);
  float f=length(fwidth(q));
  float sx=smoothstep(-.06-f,.06+f,across)*2.-1.,sz=smoothstep(-.06-f,.06+f,along)*2.-1.;
  // Mown leaves lie away from or towards the viewer, which is what makes the
  // bands change as one walks around the pitch.
  // The change of tone has to be gradual: a sign test here draws a straight
  // cut across the pitch that follows the visitor around.
  vec2 w=v.xz/max(.25,length(v.xz));w/=.3+.7*abs(w);
  float low=smoothstep(.9,.25,abs(v.y));
  float band=mix((sx*.62+sz*.14)*.36,sx*(.16+.62*w.y)+sz*(.05+.24*w.x),low);
  float m1=fbm(q*.11),m2=fbm(q*.62+9.),m3=noise(q*3.1);
  vec3 c=mix(vec3(.047,.118,.019),vec3(.088,.178,.036),.5+.46*band);
  c*=.80+.27*m1+.20*m2+.10*m3;
  c=mix(c,c*vec3(1.35,1.1,.85),smoothstep(.55,.85,m2)*.28);
  float d=length(eye-p);
  vec3 blades=texture(surfaces,vec3(q*.454,12.)).rgb,fine=texture(surfaces,vec3((q*mat2(.91,.42,-.42,.91))*1.29,12.)).rgb;
  float lum=dot(blades,vec3(.35,.5,.15)),lum2=dot(fine,vec3(.35,.5,.15));
  c*=mix(1.,pow((lum+lum2)*.86,1.25),clamp(1.25-d*.012,.18,1.));
  float mouth=smoothstep(5.5,.6,length(vec2(a.x-51.7,q.y*.62)))*smoothstep(.34,.62,m2*.6+.5*noise(q*1.7));
  c=mix(c,vec3(.15,.125,.062)*(.7+.5*m3),mouth*.42);
  float line=max(smoothstep(1.4,.2,abs(a.y-34.9))*step(a.x,44.),0.)*smoothstep(.45,.7,noise(q*.55+3.));
  c=mix(c,vec3(.14,.13,.055),line*.25);
  // Artificial run-off, slightly olive, then the rubber kerb at the boards.
  float apron=max(smoothstep(35.55,35.62,a.y),smoothstep(54.7,54.77,a.x));
  c=mix(c,vec3(.118,.142,.045)*(.82+.3*m2)*(.75+.5*lum2),apron*.86);
  float kerb=max(smoothstep(37.05,37.08,a.y),smoothstep(56.4,56.43,a.x));
  c=mix(c,vec3(.082,.086,.088)*(.8+.4*m2),kerb);
  float chalkLine=chalk(q)*(1.-apron);
  c=mix(c,vec3(.72,.75,.70)*(.84+.2*lum2),chalkLine*(.90-.12*m3));
  gloss=.35*(1.-kerb);
  return c;
}
vec3 paving(vec2 p,float type,float px){
  float n=fbm(p*.8)*.6+noise(p*7.)*.4;
  float joint=0.;vec3 c;
  if(type<.5){
    // Granite forecourt with the dark diagonal ribbons of Cervantes.
    vec2 q=mat2(.985,.17,-.17,.985)*p;float t=mod(q.y,6.2);
    float dark=smoothstep(.0,.05+px,t)*smoothstep(.72+px,.72,t);
    c=mix(vec3(.29,.275,.245),vec3(.066,.078,.08),dark);
    vec2 g=abs(fract(q/vec2(1.22,.61))-.5);joint=max(smoothstep(.485,.497,g.x),smoothstep(.475,.495,g.y));
  }else if(type<1.5){
    vec2 q=p/vec2(9.4,7.1);float k=hash(floor(q)+floor(q.y*.5));
    c=k>.70?vec3(.13,.13,.13):mix(vec3(.31,.30,.275),vec3(.25,.245,.23),k);
    vec2 g=abs(fract(p/vec2(3.13,2.37))-.5);joint=max(smoothstep(.49,.498,g.x),smoothstep(.488,.497,g.y));
  }else{
    c=vec3(.28,.27,.24);vec2 g=abs(fract(p/3.05)-.5);joint=max(smoothstep(.489,.498,g.x),smoothstep(.489,.498,g.y));
  }
  joint*=clamp(1.-px*7.,0.,1.);
  return c*(.80+.36*n)*(1.-.42*joint);
}
int roomAt(vec2 p){for(int i=0;i<9;i++){vec4 b=roomBox[i];if(p.x>=b.x&&p.x<=b.z&&p.y>=b.y&&p.y<=b.w)return i;}
  float best=1e9;int k=0;for(int i=0;i<9;i++){vec4 b=roomBox[i];vec2 d=max(max(b.xy-p,p-b.zw),0.);float l=dot(d,d);if(l<best){best=l;k=i;}}return k;}
// Rectangular luminaires evaluated from their nearest point.
vec3 lamplight(vec3 p,vec3 n,int k,float block){
  vec4 b=roomBox[k],g=roomLight[k];vec2 cell=(b.zw-b.xy)/g.xy;float area=4.*g.z*g.w,s=0.;
  for(int i=0;i<16;i++){if(float(i)>=g.x)break;for(int j=0;j<12;j++){if(float(j)>=g.y)break;
    vec2 c=b.xy+(vec2(i,j)+.5)*cell,q=clamp(p.xz,c-g.zw,c+g.zw);
    vec3 L=vec3(q.x-p.x,roomTop[k]-p.y,q.y-p.z);float d2=dot(L,L)+.10;vec3 l=L/sqrt(d2);
    s+=max(dot(n,l)*.94+.06,0.)*(max(l.y,0.)*.9+.1)/(d2+.25*area);}}
  float total=g.x*g.y,density=total*area/((b.z-b.x)*(b.w-b.y));
  vec3 tone=roomTone[k].rgb*roomTone[k].w;
  float fill=.34+.10*n.y+.06*abs(n.x);
  return tone*(s*.62/sqrt(max(total,1.))*2.2*block+fill*(1.+.4*density));
}
vec3 ceilingImage(vec3 p,vec3 r,int k,float rough){
  vec3 tone=roomTone[k].rgb*roomTone[k].w;vec4 b=roomBox[k],g=roomLight[k];vec3 base=tone*.26;
  if(r.y>.02){float t=(roomTop[k]-p.y)/r.y;vec2 q=p.xz+r.xz*t;
    if(q.x>b.x&&q.x<b.z&&q.y>b.y&&q.y<b.w){vec2 cell=(b.zw-b.xy)/g.xy,f=(fract((q-b.xy)/cell)-.5)*cell;vec2 d=abs(f)-g.zw;
      float e=max(d.x,d.y),w=.03+rough*t*.75;vec2 m=min(q-b.xy,b.zw-q);float in1=smoothstep(0.,1.6,min(m.x,m.y));return mix(tone*.46,base*.9+tone*2.3*smoothstep(w,-w*.6,e)*min(1.,(g.z*g.w*4.)/(w*w*.8)+.12),in1);}return tone*.46;}
  return base;
}
vec3 film(vec3 x){x*=exposure;
  // Hue-stable filmic shoulder.
  x=mat3(.842,.0423,.0424,.0784,.879,.0784,.0792,.0792,.8791)*x;
  vec3 y=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  y=mat3(1.158,-.053,-.053,-.0785,1.119,-.0785,-.0795,-.066,1.1315)*y;
  return pow(clamp(y,0.,1.),vec3(1./2.2));}
void main(){
  vec3 v=normalize(eye-wp);float dist=length(eye-wp);
  vec3 n=dot(vn,vn)>.1?normalize(vn):normalize(cross(dFdx(wp),dFdy(wp)));
  float flip=1.;if(dot(n,v)<0.){n=-n;flip=-1.;}
  vec3 gn=n;
  vec3 c=tint;float rough=.82,F0=.035,metal=0.,glow=0.,leaf=0.,through=0.;
  vec3 emit=vec3(0.);
  vec3 alb;
  bool pitch=slot==-1.&&abs(wp.y-.12)<.004&&tex.y<.654&&tex.x<.986;
  if(slot>0.){
    if(slot==10.)discard;
    vec4 t=texture(surfaces,vec3(tex,slot-1.));
    if(t.a<(slot==23.?.34-.2*clamp((dist-20.)/90.,0.,1.):.34))discard;
    leaf=(slot==8.||slot==9.||slot==10.||slot==21.||slot==23.)?1.:0.;
    c*=t.rgb*(leaf>.5?1.:1.51);alb=lin(c);
    if(leaf>.5){vec3 o=slot==10.||slot==21.?vec3(0.,1.,0.):n*flip;n=normalize(o*.9+vec3(0.,.42,0.)+.3*(t.rgb-.4));gn=n;float edge=abs(dot(normalize(cross(dFdx(wp),dFdy(wp))),v));if(slot==23.&&edge<.16+.2*hash(gl_FragCoord.xy))discard;F0=0.;leaf=slot==23.?2.:1.;
      alb*=slot==23.?vec3(.62,.66,.50):vec3(.95,.92,.62);rough=.62;}
  }else if(slot==-1.){
    if(pitch&&current>.5){
      float g;alb=turf(wp,v,g);rough=.62;F0=.02*g;n=vec3(0,1,0);
    }else{
      vec4 t=texture(paint,tex);if(t.a<.36)discard;c*=t.rgb;
      if(pitch){vec3 blades=texture(surfaces,vec3(wp.xz*.454,12.)).rgb;c*=mix(vec3(1.),blades*1.51,.94);}
      else if(wp.y<.01&&tex.y>.66){
        float green=step(c.r,c.g);
        vec3 ground=texture(surfaces,vec3(wp.xz*.271,green>.5?0.:5.)).rgb;c*=ground*1.49;
        if(terrain>.5&&wp.y==0.){
          vec2 q=(vec2(307.28,159.71)+vec2(-.9928*wp.x+.1197*wp.z,-.1197*wp.x-.9928*wp.z))/vec2(640.,540.);
          vec2 edge=min(q,1.-q);float amt=smoothstep(.0,.03,min(edge.x,edge.y));
          vec3 survey=texture(aerial,clamp(q,0.,1.)).rgb;
          float lum=dot(survey,vec3(.3,.5,.2));
          vec3 near=survey*mix(vec3(1.),ground*1.34,.8*smoothstep(130.,25.,dist))*.78;
          // The survey already contains shadows, so lift them before relighting.
          near=mix(near,near*(.52/max(.2,lum)),.33);
          c=mix(c,near*1.04,amt*.94);
        }
      }
      alb=lin(c);
    }
  }else if(slot==-2.){
    vec4 t=texture(signs,tex);if(t.a<.4)discard;c*=t.rgb;alb=lin(c);rough=.42;
    if(tint.g>.99&&tint.b<.02){alb=lin(t.rgb);emit=alb*2.2*lampsOn;}
  }else{
    alb=lin(c);
    float px=length(fwidth(wp));
    if(kind==1.){
      // Horizontal corrugated aluminium, 76 mm pitch.
      float ph=wp.y*6.28318/.076,fade=clamp(1.35-px*26.,0.,1.);
      n=normalize(n+vec3(0,1,0)*cos(ph)*.62*fade);
      alb*=(.93+.07*sin(ph)*fade)*(.88+.2*fbm(vec2(wp.x+wp.z,wp.y*.35)*.42));
      float drip=noise(vec2((wp.x+wp.z)*2.3,wp.y*.12));alb*=1.-.13*smoothstep(.55,.95,drip);
      metal=.55;rough=.42;F0=.5;
    }else if(kind==2.){rough=.04;F0=.09;}
    else if(kind==3.){rough=.36;F0=.045;}
    else if(kind==28.){rough=.3;F0=.05;}
    else if(kind==4.){
      vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
      vec3 t=texture(surfaces,vec3(wp.zy*.337,3.)).rgb*w.x+texture(surfaces,vec3(wp.xz*.337,3.)).rgb*w.y+texture(surfaces,vec3(wp.xy*.337,3.)).rgb*w.z;
      float lum=dot(t,vec3(.333));alb*=mix(1.,lum*1.62,.85);
      float s=fbm(vec2((wp.x+wp.z)*.9,wp.y*.16));alb*=.80+.34*s;rough=.88;
    }else if(kind==5.){emit=alb*(lampsOn>.5?9.:.05);rough=.15;F0=.1;}
    else if(kind==6.){through=1.;rough=.4;float r=cos(6.28318*tex.x/.3);n=normalize(n);alb*=.94+.05*r*clamp(1.2-px*7.,0.,1.);}
    else if(kind==7.){
      // Standing-seam sheet. The parameter runs across the ribs.
      float r=fract(tex.x/.333),f=clamp(1.25-px*5.5,0.,1.);
      float seam=smoothstep(.10,.0,abs(r-.5));
      vec3 along=normalize(dFdx(tex.x)*dFdx(wp)+dFdy(tex.x)*dFdy(wp)+1e-7);
      n=normalize(n+along*(smoothstep(.36,.46,r)-smoothstep(.54,.64,r))*.5*f*sign(.5-r));
      alb*=1.-.22*seam*f;
      alb*=.90+.16*fbm(wp.xz*.14)+.07*(hash(vec2(floor(tex.x/1.0),3.))-.5);
      rough=.48;F0=.06;
    }else if(kind==9.){alb=paving(wp.xz,tex.x,px);rough=.8;}
    else if(kind==10.){emit=alb*1.8*max(.12,lampsOn);rough=.2;}
    else if(kind==11.||kind==12.){
      // Laminate boards with staggered ends.
      float w=kind==11.?.095:.19,L=kind==11.?.62:1.35;float row=floor(wp.z/w),off=hash(vec2(row,3.7))*L;vec2 id=vec2(floor((wp.x+off)/L),row);
      float a=hash(id),g=fbm(vec2(wp.x*2.1+a*37.,wp.z*46.+a*9.));alb*=(.78+.34*a)*(.86+.28*g);
      vec2 e=vec2(fract((wp.x+off)/L)*L,fract(wp.z/w)*w);float joint=1.-smoothstep(.0,.0025+px,min(min(e.x,L-e.x),min(e.y,w-e.y)));alb*=1.-.35*joint*clamp(1.-px*60.,0.,1.);
      rough=kind==11.?.20:.34;F0=.045;}
    else if(kind==13.){float a=noise(wp.xz*190.),c1=noise(wp.xz*23.);alb*=.70+.42*a*clamp(1.4-px*120.,.35,1.)+.16*c1;rough=.95;F0=.01;}
    else if(kind==14.){vec2 q=(abs(n.y)>.5?wp.xz:abs(n.x)>.5?wp.zy:wp.xy)/.027;vec2 f=abs(fract(q)-.5);float j=smoothstep(.43,.47,max(f.x,f.y))*clamp(1.5-px*70.,0.,1.);
      alb*=.7+.6*hash(floor(q));alb=mix(alb,vec3(.55,.56,.56),j);alb=mix(alb,alb*1.0+vec3(.05),clamp(px*70.-1.,0.,1.)*.5);rough=.16;F0=.05;}
    else if(kind==15.){vec2 q=abs(fract(wp.xz/vec2(1.2,.6))-.5)*vec2(1.2,.6);float j=smoothstep(.0,.004+px,max(q.x-.588,q.y-.288));alb=mix(alb*(.95+.06*noise(wp.xz*60.)),vec3(.02),j*.92);rough=.9;}
    else if(kind==16.){vec2 q=(abs(n.y)>.5?wp.xz:abs(n.x)>.5?wp.zy:wp.xy)/.032;float d=length(fract(q)-.5);alb*=1.-.62*smoothstep(.24,.17,d)*clamp(1.4-px*55.,0.,1.);alb*=.97;rough=.7;}
    else if(kind==17.){alb*=.85+.3*fbm(wp.xz*3.);rough=.10;F0=.05;}
    else if(kind==18.){float u=(abs(n.x)>abs(n.z)?wp.z:wp.x)/.03;alb*=.78+.3*abs(sin(3.14159*u))*clamp(1.4-px*45.,0.,1.);rough=.4;metal=.3;F0=.3;}
    else if(kind==19.){emit=alb*1.25;alb*=.3;rough=.25;}
    else if(kind==21.){alb*=.9+.14*noise(vec2(wp.y*220.,(wp.x+wp.z)*5.));metal=.85;rough=.27;F0=.58;}
    else if(kind==22.){alb*=.88+.2*noise((wp.xz+wp.y)*260.)*clamp(1.4-px*120.,0.,1.);rough=.8;F0=.03;}
    else if(kind==23.){vec2 q=(abs(n.y)>.5?wp.xz/.3:abs(n.x)>.5?wp.zy/vec2(.3,.15):wp.xy/vec2(.3,.15));if(abs(n.y)<.5)q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);
      float j=smoothstep(.482,.494,max(f.x,f.y))*clamp(1.4-px*12.,0.,1.);alb=mix(alb*(.95+.07*hash(floor(q))),vec3(.42),j*.6);rough=.13;F0=.05;}
    else if(kind==24.){float u=(abs(n.y)>.5?wp.z:abs(n.x)>abs(n.z)?wp.z:wp.x);float g=fbm(vec2(u*24.,wp.y*3.+u*2.));alb*=.76+.46*g;if(abs(n.y)<.5){float q=abs(fract(u/.19)-.5)*.19;alb*=1.-.75*smoothstep(.088,.092,q)*clamp(1.4-px*60.,0.,1.);}rough=.33;F0=.045;}
    else if(kind==25.){n=normalize(vec3(.03*sin(wp.x*21.+clock*1.6),1.,.03*cos(wp.z*19.-clock*1.3)));rough=.04;F0=.05;}
    else if(kind==26.){alb*=.10;rough=.03;F0=.82;}
    else if(kind==27.){rough=.05;F0=.10;alb*=.85;}
    else if(wp.y<.12&&n.y>.9&&indoor<.5){alb*=.82+.34*fbm(wp.xz*.7);}
  }
  if(blade>.2&&blade<.4){n=vec3(0,1,0);gn=n;leaf=.5;rough=.7;F0=.01;alb*=vec3(.50,.50,.42);}
  if(current<.5&&pitch)alb*=vec3(.50,.50,.42);
  if(blade>.5){float g;alb=turf(vec3(wp.x,.12,wp.z),v,g)*(1.16+7.*(wp.y-.12));n=vec3(0,1,0);gn=n;leaf=.5;rough=.6;F0=.01;}
  bool water=(abs(wp.y-.247)<.0008||abs(wp.y-.219)<.0008)&&slot==0.&&tint.b>.8&&tint.r<.52;
  if(water){
    float a=sin(wp.x*2.6+wp.z*3.9+clock*1.12)+.52*cos(5.9*wp.z-1.6*clock+wp.x*2.);
    float b=cos(9.7*wp.x-7.3*wp.z+clock*1.41+a);
    n=normalize(vec3(.022*a+.018*b,1.,.03*b));rough=.03;F0=.03;alb=vec3(.09,.40,.52)*(.85+.1*b);
  }
  if(indoor>.5){
    int k=roomAt(wp.xz+gn.xz*.12);
    float soft=1.;if(gn.y>.35){vec4 a=lightNear*vec4(wp+gn*.02,1.);vec3 q=a.xyz*.5+.5;soft=mix(1.,shadowTap(sunNear,q-vec3(0.,0.,.0012),1./float(textureSize(sunNear,0).x),9.,16),.62);}
    vec3 E=lamplight(wp,n,k,soft);
    // Darkening towards the junction of walls, floor and ceiling.
    vec4 b=roomBox[k];float e=min(min(wp.x-b.x,b.z-wp.x),min(wp.z-b.y,b.w-wp.z)),v1=min(wp.y,roomTop[k]-wp.y);
    float corner=abs(gn.y)>.5?e:min(v1,1e3);E*=.74+.26*smoothstep(.0,.55,corner);
    vec3 r=reflect(-v,n);float nv1=max(dot(n,v),.001),F1=F0+(1.-F0)*pow(1.-nv1,5.)*(1.-rough*.8);
    vec3 spec=ceilingImage(wp,r,k,rough);
    vec3 col=alb*E*(1.-metal*.75)+spec*F1*mix(vec3(1.),alb*1.6,metal)*mix(1.,soft,.5);
    if(kind==26.)col=ceilingImage(wp,r,k,.35)*vec3(.9,.95,.97)+vec3(.05)*E;
    if(kind==5.)col=tint*3.2;else col+=emit;
    if(slot==-2.&&tint.b<.02&&tint.g>.99)col=alb*1.5;
    if(pane>.5){result=vec4(film(col*.35+spec*F1*1.5),.10+.5*F1);return;}
    result=vec4(film(col),1.);return;
  }
  // Directional sky occlusion, stored in a volume around the bowl.
  vec3 q=(wp+gn*1.1+vec3(96.,0.,80.))/vec3(192.,30.,160.);
  vec4 av=vec4(0.,.5,0.,1.);
  vec3 border=min(q,1.-q);
  if(border.x>0.&&border.z>0.&&q.y<1.){av=mix(av,texture(ambient,vec3(q.x,q.z,max(q.y,.02))),smoothstep(0.,.05,min(border.x,border.z)));}
  float open=clamp(av.w,0.,1.);
  float vis=clamp(.5*av.w+dot(n,av.xyz),0.,1.3);
  float inside=smoothstep(8.,-4.,max(abs(wp.x)-58.,abs(wp.z)-39.));
  float bowl=smoothstep(6.,-2.,max(abs(wp.x)-82.,abs(wp.z)-63.));
  float day=1.-night;
  vec3 skyE=mix(skyHorizon,skyZenith,.55)*1.05;
  vec3 bounceTone=mix(vec3(.31,.30,.28),vec3(.215,.255,.185),inside);
  vec3 bounce=bounceTone*(skyE*.6+sunColor*max(sun.y,.25)*.50)*(.62-.38*n.y)*mix(.8,1.05+.75*open,bowl);
  vec3 E=skyE*vis*mix(1.,1.22,inside)+bounce;
  // Lit interiors of the boxes and of the directors' seats.
  if(current>.5&&wp.z<-56.55&&wp.z>-62.4&&abs(wp.x)<56.&&(wp.y>13.6&&wp.y<17.||abs(wp.x)<18.&&wp.y>10.1&&wp.y<13.05))E+=vec3(1.05,.95,.80)*(.50+.22*n.y)*(kind==5.?0.:1.);
  float ndl=dot(n,sun),shade=1.;
  if(day>.5){
    // Light that reaches the covered seats after several bounces between the
    // pitch, the opposite stand and the underside of the roofs.
    E+=bowl*(skyE*.55+sunColor*max(sun.y,.2)*vec3(.16,.17,.15))*mix(.95,.18,open)*(.86+.14*n.y);
    float g=max(dot(gn,sun),leaf>0.?1.:0.);
    if(ndl>0.&&(g>0.||leaf>0.||kind==1.)||through>0.)shade=sunlight(wp,gn);
    float d=leaf>.5?clamp(ndl*.62+.38,0.,1.):max(ndl,0.);
    E+=sunColor*d*shade;
    if(leaf>.5)E+=sunColor*vec3(.35,.42,.08)*pow(max(dot(-v,sun),0.),3.)*shade;
    if(through>0.){
      float back=max(-dot(gn,sun),0.);
      if(gn.y<0.)E=E*.4+sunColor*back*.46+skyE*.42;
    }
  }else{
    E=E*vec3(.055,.07,.115)*.55;
    // Two continuous banks of lamps, on the lips of Preferente and Principal.
    if(lampsOn>.5){
      for(int i=0;i<10;i++){
        float s=i<5?1.:-1.;vec3 L=vec3(float(i%5)*24.-48.,i<5?18.:19.8,37.2*s)-wp;
        float d2=dot(L,L);vec3 l=L*inversesqrt(d2);
        float cone=smoothstep(-.12,.42,-dot(l,normalize(vec3(0.,.42,s))) *-1.);
        E+=vec3(1.,1.02,1.08)*bowl*cone*max(dot(n,l)*.92+.08,0.)*590./(d2+160.);
      }
      E+=vec3(.27,.31,.27)*bowl*(.7-.3*n.y)*(.45+.6*open);
      E+=vec3(.30,.25,.17)*(1.-bowl)*.24*exp(-max(wp.y,0.)*.11);
    }
  }
  vec3 color=alb*E*(1.-metal*.62);
  // Reflections.
  vec3 h=normalize(v+sun);float nv=max(dot(n,v),.001),nh=max(dot(n,h),0.);
  float F=F0+(1.-F0)*pow(1.-nv,5.)*(1.-rough*.75);
  vec3 r=reflect(-v,n);
  float occl=clamp(.5*av.w+.5*dot(r,normalize(av.xyz+vec3(0.,.001,0.)))*av.w+.25*(1.-bowl),0.,1.);
  vec3 spec=env(r,rough)*(day>.5?1.:.05)*mix(1.,occl,bowl);
  vec3 tintF=mix(vec3(1.),alb*1.7,metal);
  if(kind==2.){
    vec3 deep=alb*.22*(E+.05);
    color=deep*(1.-F)+spec*max(F,.30);
    if(night>.5){float lit=step(.42,hash(floor(wp.xz*.45)+floor(wp.y*.31)));color+=vec3(1.,.72,.40)*.38*lit*lampsOn*(.6+.4*noise(wp.xz*3.+wp.y));}
  }else if(leaf<.4)color+=spec*F*tintF*(water?1.:pitch?.55:1.);
  if(day>.5&&dot(n,sun)>0.){
    float a=max(rough*rough,.012),a2=a*a,dn=nh*nh*(a2-1.)+1.;
    float D=a2/(3.1416*dn*dn);
    // Grass, earth and leaves scatter the light: no mirror glare on them.
    float matte=pitch||leaf>.4||slot==-1.&&wp.y<.15&&!water?.12:1.;
    color+=sunColor*min(D*F*.25/max(max(nv,ndl),.12),14.)*max(ndl,0.)*shade*tintF*matte;
  }
  // The open sky over the pitch, mirrored softly on the moulded plastic.
  if(kind==28.&&day>.5){float o=smoothstep(.45,.98,dot(r,normalize(vec3(-wp.x*.55,24.-wp.y*.4,-wp.z*.55))));color+=skyHorizon*o*o*(.05+.5*F)*(1.-.6*open)*exp(-dist*.05);}
  color+=emit;
  float mist=1.-exp(-max(0.,dist-30.)*(overcast>.5?.0011:.00062));
  mist*=mix(1.,.45,smoothstep(40.,160.,eye.y));
  vec3 haze=night>.5?vec3(.012,.018,.034):mix(skyHorizon,vec3(dot(skyHorizon,vec3(.333))),.15)*.92;
  color=mix(color,haze,mist*.72);
  if(pane>.5){result=vec4(film(color*.25+spec*F*1.4),.09+.6*F);return;}
  // Seen as a model, the ground dissolves at its limits instead of ending in a cut.
  float a=1.;
  if(maqueta>.5){float e=min(min(280.-abs(wp.x),155.-wp.z),wp.z+345.);a=smoothstep(1.,58.,e+7.*noise(wp.xz*.09));if(a<.004||wp.y<-.05)discard;}
  // The blades at the visitor's feet are too thin for the contact shadow pass.
  if(maqueta<.5&&(blade>.2||pitch&&dist<7.))a=.98;
  result=vec4(film(color)*(maqueta>.5?a:1.),a);
}`.replaceAll('PIV','3.14159265');
const HDDEPTHFRAG=HDCOMMON+`
in vec2 tex;flat in float slot,kind;in vec3 wp;
uniform sampler2DArray surfaces;uniform sampler2D paint;uniform float soft,cut;
void main(){
  if(cut>0.&&(wp.y>cut||wp.y<.012))discard;
  if(slot==10.||slot==21.)discard;
  if(slot>0.){if(texture(surfaces,vec3(tex,slot-1.)).a<.4)discard;}
  else if(slot==-1.){if(tex.y>.88&&texture(paint,tex).a<.36)discard;}
  if(soft>0.&&kind==6.&&fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698)))<.5)discard;
}`;
function makeHD(g){
  if(!g||!g.createVertexArray)return null;
  const floats=g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float');
  const aniso=g.getExtension('EXT_texture_filter_anisotropic');
  const mobile=TACTIL;
  const max=g.getParameter(g.MAX_TEXTURE_SIZE),units=g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS);
  if(units<12)return null;
  const NEAR=Math.min(max,LIGERO?1024:TELEFONO?2048:mobile?3072:4096),FAR=mobile?1024:2048;
  function build(vs,fs){
    const p=g.createProgram();
    for(const [t,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
      const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);
      if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));
      g.attachShader(p,o)
    }
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const a=g.getActiveUniform(p,i);u[a.name.replace('[0]','')]=g.getUniformLocation(p,a.name)}
    return {p,u}
  }
  const camera='uniform vec3 eye,rt,up,forward,lens;uniform float frontClip;\nvec4 place(vec3 w){vec3 a=w-eye;float d=dot(a,forward);return vec4(dot(a,rt)*lens.x,dot(a,up)*lens.y+d*lens.z,d+frontClip*(d/15000.-1.),d);}\n';
  const attributes='layout(location=0) in vec3 p;layout(location=1) in vec2 uv;layout(location=2) in vec3 col;\n';
  const seatAttributes=`layout(location=0) in vec3 sp;layout(location=1) in vec3 sn;layout(location=2) in float sk;
    layout(location=3) in vec4 ip;layout(location=4) in float ic;
    vec3 unpackColor(float f){float r=floor(f/65536.),h=floor((f-r*65536.)/256.);return vec3(r,h,f-r*65536.-h*256.)/255.;}
    mat3 spin(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}\n`;
  const outs='out vec3 wp,tint,vn;out vec2 tex;flat out float slot,kind;\n';
  const main=build(HDCOMMON+attributes+outs+camera+HDDECODE+'void main(){decode(uv,tex,slot,kind);wp=sway(p,uv,slot);tint=col/255.;vn=vec3(0.);gl_Position=place(wp);}',HDFRAG);
  const seatP=build(HDCOMMON+seatAttributes+outs+camera+`uniform float kindSet;uniform vec3 mine;void main(){mat3 m=spin(ip.w);wp=ip.xyz+m*sp;vn=m*sn;vec3 base=unpackColor(ic);float q=fract(sin(dot(ip.xz,vec2(12.99,78.23)))*4375.5);
    tint=sk<.5?vec3(.30,.32,.34):sk<1.5?base*(kindSet>.5?1.:sk):sk<2.5?mix(vec3(.93,.74,.61),vec3(.66,.46,.34),q*q):sk<3.5?mix(vec3(.13,.10,.08),vec3(.58,.47,.33),fract(q*7.)*fract(q*3.)):sk<4.5?mix(vec3(.10,.12,.19),vec3(.30,.30,.32),fract(q*5.)):q<.42?vec3(.93,.95,.98):q<.72?vec3(.08,.30,.72):base;
    if(kindSet>.5){float a=(q-.5)*.5;mat3 t=spin(a);wp=ip.xyz+m*(t*(sp*vec3(1.,.94+.1*fract(q*11.),1.)));vn=m*(t*sn);}slot=0.;kind=kindSet>.5?0.:28.;tex=vec2(0.);if(distance(ip.xyz,mine)<.44)wp.y-=60.;gl_Position=place(wp);}`,HDFRAG);
  const depthP=build(HDCOMMON+attributes+'out vec2 tex;flat out float slot,kind;out vec3 wp;uniform mat4 light;\n'+HDDECODE+'void main(){decode(uv,tex,slot,kind);wp=p;gl_Position=light*vec4(p,1.);}',HDDEPTHFRAG);
  const depthS=build(HDCOMMON+seatAttributes+'uniform mat4 light;void main(){gl_Position=light*vec4(ip.xyz+spin(ip.w)*sp,1.);}',HDCOMMON+'void main(){}');
  const flatP=build(HDCOMMON+attributes+camera+'uniform vec3 sun;uniform float level;out vec3 wp;void main(){vec3 w=p;w.xz-=sun.xz/max(sun.y,.12)*max(0.,p.y-level);w.y=level;wp=w;gl_Position=place(w);gl_Position.z-=.00002*gl_Position.w;}',
    HDCOMMON+'in vec3 wp;uniform sampler2DShadow sunNear,sunFar;uniform mat4 lightNear,lightFar;uniform float strength;out vec4 c;void main(){vec4 a=lightNear*vec4(wp,1.);vec3 q=a.xyz*.5+.5;float s=1.;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)<.495)s=texture(sunNear,q-vec3(0.,0.,.001));else{a=lightFar*vec4(wp,1.);q=a.xyz*.5+.5;e=abs(q.xy-.5);if(max(e.x,e.y)<.495)s=texture(sunFar,q-vec3(0.,0.,.002));}if(s<.35)discard;c=vec4(.012,.02,.045,strength*s);}');
  const screen=HDCOMMON+'out vec2 st;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);st=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const volumeP=build(screen,HDCOMMON+`in vec2 st;uniform sampler2DShadow map;uniform mat4 light;uniform vec3 dir;uniform float layer,weight;out vec4 c;
    void main(){vec3 p=vec3(st.x*192.-96.,layer*30.,st.y*160.-80.);vec4 a=light*vec4(p+dir*.6,1.);vec3 q=a.xyz*.5+.5;float s=0.;
      for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;s+=.25*texture(map,vec3(q.xy+o*.0035,q.z-.002));}
      c=vec4(dir*s,s)*weight;}`);
  const aoP=build(screen,HDCOMMON+`in vec2 st;uniform sampler2D depth;uniform vec3 lens;uniform vec2 size;uniform float frontClip,radius;out vec4 c;
    float z(vec2 u){float d=texture(depth,u).r*2.-1.;float A=1.+frontClip/15000.;return frontClip/(A-d);}
    vec3 at(vec2 u){float d=z(u);return vec3((u.x*2.-1.)*d/lens.x,((u.y*2.-1.)-lens.z)*d/lens.y,d);}
    void main(){
      float raw=texture(depth,st).r;if(raw>=.99999){c=vec4(1.);return;}
      vec3 p=at(st);vec2 e=1./size;
      vec3 l=p-at(st-vec2(e.x,0.)),r=at(st+vec2(e.x,0.))-p,b=p-at(st-vec2(0.,e.y)),t=at(st+vec2(0.,e.y))-p;
      vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(b.z)<abs(t.z)?b:t;
      vec3 n=normalize(cross(dx,dy));if(n.z>0.)n=-n;
      float R=clamp(radius,.25,p.z*.12),k=R*lens.y*.5/p.z;k=min(k,.13);
      vec2 f=floor(st*size);float a=6.2831*fract(52.9829*fract(dot(f,vec2(.06711,.00584))));
      float o=0.;
      for(int i=0;i<12;i++){
        float q=(float(i)+.5)/12.;float w=a+float(i)*2.39996;
        vec2 u=st+vec2(cos(w)*size.y/size.x,sin(w))*k*(.08+.92*q*q);
        if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
        vec3 d=at(u)-p;float L=length(d);
        o+=max(0.,dot(n,d)/(L+.001)-.09)*smoothstep(1.,.35,L/(R*1.25));
      }
      c=vec4(vec3(clamp(1.-o/12.*2.1,0.,1.)),1.);
    }`);
  const mixP=build(screen,HDCOMMON+`in vec2 st;uniform sampler2D image,ao,depth;uniform vec2 size;uniform float useAO,night;out vec4 c;
    float lum(vec3 x){return dot(x,vec3(.3,.59,.11));}
    void main(){
      vec4 t=texture(image,st);vec2 e=1./size;float s=1.;
      bool hierba=t.a>.97&&t.a<.99;if(hierba)t.a=1.;
      if(useAO>.5&&!hierba){
        float d=texture(depth,st).r;float w=0.;s=0.;
        for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 u=st+(vec2(i,j)+.5)*e;float k=1./(1e-6+abs(texture(depth,u).r-d)*900.*(1.02-d)+.02);s+=texture(ao,u).r*k;w+=k;}
        s/=w;
      }
      vec3 x=t.rgb;
      // A light unsharp mask restores fine railings after the resolve.
      vec3 blur=(texture(image,st+vec2(e.x,0.)).rgb+texture(image,st-vec2(e.x,0.)).rgb+texture(image,st+vec2(0.,e.y)).rgb+texture(image,st-vec2(0.,e.y)).rgb)*.25;
      if(t.a>.99)x=clamp(x+(x-blur)*.22,0.,1.);
      x*=mix(1.,s,mix(.92,.62,smoothstep(.55,.95,lum(x))));
      c=vec4(x,t.a);
    }`);
  const texture2D=(w,h,internal,fmt,type,filter=g.LINEAR,compare=false)=>{
    const t=g.createTexture();g.activeTexture(g.TEXTURE15<units+g.TEXTURE0?g.TEXTURE11:g.TEXTURE11);g.bindTexture(g.TEXTURE_2D,t);
    g.texImage2D(g.TEXTURE_2D,0,internal,w,h,0,fmt,type,null);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    if(compare){g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)}
    return t
  };
  const depthTarget=(s)=>{
    const t=texture2D(s,s,g.DEPTH_COMPONENT24,g.DEPTH_COMPONENT,g.UNSIGNED_INT,g.LINEAR,true),f=g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);
    g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);g.bindFramebuffer(g.FRAMEBUFFER,null);return {t,f,s}
  };
  const nearMap=depthTarget(NEAR),farMap=depthTarget(FAR),skyMap=depthTarget(512);
  const VX=96,VY=20,VZ=80;
  const volume=g.createTexture();g.activeTexture(g.TEXTURE9);g.bindTexture(g.TEXTURE_3D,volume);
  g.texStorage3D(g.TEXTURE_3D,1,floats?g.RGBA16F:g.RGBA8,VX,VZ,VY);
  for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_3D,k,g.LINEAR);
  for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R])g.texParameteri(g.TEXTURE_3D,k,g.CLAMP_TO_EDGE);
  const volumeFB=g.createFramebuffer(),empty=g.createVertexArray();
  const upload=a=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);return {b,n:a.length/7}};
  const shapes=seatShapes.map(upload),fanBuffers=fanShapes.map(upload),cheerBuffers=cheerShapes.map(upload);
  // Orthographic box that encloses the given bounds along the light.
  function ortho(d,lo,hi){
    let s=Math.abs(d[1])>.98?[1,0,0]:[0,1,0];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
    const r=unit(cross(s,d)),u=cross(d,r),axes=[r,u,d.map(x=>-x)],m=[],o=[];
    for(const a of axes){
      let p=1e9,q=-1e9;
      for(let i=0;i<8;i++){const v=[i&1?hi[0]:lo[0],i&2?hi[1]:lo[1],i&4?hi[2]:lo[2]],t=v[0]*a[0]+v[1]*a[1]+v[2]*a[2];p=Math.min(p,t);q=Math.max(q,t)}
      if(a===axes[2])p-=60;
      m.push(2/(q-p));o.push(-(q+p)/(q-p))
    }
    return new Float32Array([axes[0][0]*m[0],axes[1][0]*m[1],axes[2][0]*m[2],0,axes[0][1]*m[0],axes[1][1]*m[1],axes[2][1]*m[2],0,axes[0][2]*m[0],axes[1][2]*m[1],axes[2][2]*m[2],0,o[0],o[1],o[2],1])
  }
  function range(m){const a=m.actors[0]?.first??m.walkers[0].first,b=m.actors.at(-1)?.end??a;return [a,b,m.walkers[0].first,m.count]}
  // The scenery is cut into short runs with their own sphere, to skip what lies out of view.
  // People on the move come last and are always drawn.
  const TRAMO=1200;
  function tramos(m){
    const v=m.v,end=range(m)[0]/8,out=new Float32Array(Math.ceil(end/TRAMO)*4);
    for(let k=0,o=0;k<end;k+=TRAMO,o+=4){
      let ax=1e9,ay=1e9,az=1e9,bx=-1e9,by=-1e9,bz=-1e9;
      for(let i=k*8,q=Math.min(end,k+TRAMO)*8;i<q;i+=8){
        const x=v[i],y=v[i+1],z=v[i+2];
        if(x<ax)ax=x;if(x>bx)bx=x;if(y<ay)ay=y;if(y>by)by=y;if(z<az)az=z;if(z>bz)bz=z
      }
      out[o]=(ax+bx)/2;out[o+1]=(ay+by)/2;out[o+2]=(az+bz)/2;out[o+3]=Math.hypot(bx-ax,by-ay,bz-az)/2
    }
    return out
  }
  function seen(cam,x,y,z,r){
    const a=x-cam.x,b=y-cam.y,c=z-cam.z,d=a*cam.F[0]+b*cam.F[1]+c*cam.F[2];
    if(d<-r)return false;
    if(d>r*2){
      const X=Math.abs(a*cam.R[0]+c*cam.R[2])-r*1.2,Y=Math.abs(a*cam.U[0]+b*cam.U[1]+c*cam.U[2])-r*1.2;
      if(X*cam.scale/d>cam.w*.5||Y*cam.scale/d>cam.h*.5+Math.abs(cam.cy-cam.h*.5))return false
    }
    return true
  }
  function scenery(m,cam){
    const T=m.hd.tramos,end=range(m)[0]/8,all=m.count/8;
    // From the stands of the closed bowl, the small things on the street are behind the walls.
    const bowl=m.year===2026&&Math.abs(cam.x)<74&&Math.abs(cam.z)<56&&cam.y<17;
    let from=-1,to=0;
    // Two runs with a short gap between them go in the same call.
    for(let i=0;i<T.length;i+=4){
      if(bowl&&T[i+3]<3&&T[i+1]<6&&(Math.abs(T[i])>98||Math.abs(T[i+2])>80))continue;
      if(!seen(cam,T[i],T[i+1],T[i+2],T[i+3]))continue;
      const k=i/4*TRAMO;
      if(from<0)from=k;else if(k-to>TRAMO*2){g.drawArrays(g.TRIANGLES,from,to-from);from=k}
      to=Math.min(end,k+TRAMO)
    }
    if(from>=0&&to<end){g.drawArrays(g.TRIANGLES,from,to-from);from=-1}
    if(from<0)from=end;
    g.drawArrays(g.TRIANGLES,from,all-from)
  }
  function vertexLayout(b){
    g.bindBuffer(g.ARRAY_BUFFER,b);
    for(let [k,len,off] of [[0,3,0],[1,2,12],[2,3,20]]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,len,g.FLOAT,false,32,off)}
  }
  function pack(S,shapes,person){
    // Five floats per instance, grouped by neighbouring blocks.
    const groups=[],list=[];for(let i=0;i<S.length;i+=5)list.push(i);
    const key=i=>Math.floor((S[i]+90)/9)*100+Math.floor((S[i+2]+75)/9);
    // Inside each block, neighbours stay together in patches of three metres: near the visitor
    // the detail is chosen patch by patch, and the distant blocks are drawn in one call.
    const patch=i=>Math.floor((S[i]+90)/3)%3*3+Math.floor((S[i+2]+75)/3)%3;
    list.sort((a,b)=>key(a)-key(b)||patch(a)-patch(b));
    const data=new Float32Array(S.length);list.forEach((i,k)=>{for(let j=0;j<5;j++)data[k*5+j]=S[i+j]});
    const ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
    const block=(from,to)=>{
      let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
      for(let q=from;q<to;q++)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],data[q*5+j]);hi[j]=Math.max(hi[j],data[q*5+j])}
      return {start:from,n:to-from,c:lo.map((v,j)=>(v+hi[j])/2),r:Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2+1}
    };
    let start=0,first=0;
    for(let k=1,parts=[];k<=list.length;k++){
      const last=k===list.length||key(list[k])!==key(list[k-1]);
      if(last||patch(list[k])!==patch(list[k-1])){parts.push(block(first,k));first=k}
      if(last){groups.push(Object.assign(block(start,k),{parts}));start=k;parts=[]}
    }
    const sv=shapes.map(s=>{
      const v=g.createVertexArray();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,s.b);
      for(let [k,l,o] of [[0,3,0],[1,3,12],[2,1,24]]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,l,g.FLOAT,false,28,o)}
      g.bindBuffer(g.ARRAY_BUFFER,ib);
      for(let [k,l,o] of [[3,4,0],[4,1,16]]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,l,g.FLOAT,false,20,o);g.vertexAttribDivisor(k,1)}
      g.bindVertexArray(null);return v
    });
    return {groups,ib,sv,shapes,person}
  }
  // The graphics memory already holds the model: on touch devices the page
  // keeps only the figures that move and a small copy of the pitch colours.
  function aligerar(m,desde){
    if(m.year>1922)m.pradera=mapaCesped(m,.5);
    m.v=m.v.slice(desde);m.base=desde;m.atlas.width=m.atlas.height=1
  }
  let survey,signTexture,signVersion=-1,surfaces;
  function shared(m,aerialImage){
    if(!surfaces){
      surfaces=g.createTexture();g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D_ARRAY,surfaces);
      const S=LIGERO?256:512;g.texStorage3D(g.TEXTURE_2D_ARRAY,S===512?10:9,g.RGBA8,S,S,finishes.length-1);
      for(let j=1;j<finishes.length;j++)g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,j-1,S,S,1,g.RGBA,g.UNSIGNED_BYTE,S===512?films[j]:reducida(films[j],S));
      g.generateMipmap(g.TEXTURE_2D_ARRAY);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
      if(aniso)g.texParameterf(g.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
      if(TACTIL)soltarMaterias()
    }
    const load=(unit,image)=>{
      const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
      if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
      if(unit===6)for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
      return t
    };
    if(!survey&&aerialImage)survey=load(6,LIGERO?reducida(aerialImage,1024):aerialImage);
    if(letreros.canvas&&signVersion!==letreros.version){if(signTexture)g.deleteTexture(signTexture);signTexture=load(7,letreros.canvas);signVersion=letreros.version}
    if(!m.hd){
      const b=g.createBuffer(),vao=g.createVertexArray();
      g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,m.v.byteLength,g.STATIC_DRAW);
      // In pieces, so that the browser does not hold a second full copy.
      for(let i=0;i<m.v.length;i+=5e5)g.bufferSubData(g.ARRAY_BUFFER,i*4,m.v,i,Math.min(5e5,m.v.length-i));
      vertexLayout(b);g.bindVertexArray(null);
      m.hd={b,vao,paint:load(5,LIGERO&&!m.indoor?reducida(m.atlas,1024):m.atlas),stamp:'',groups:[],tramos:tramos(m)};
      if(TACTIL&&!m.indoor)aligerar(m,range(m)[0]);
      m.hd.sets=[[m.seats,shapes,0],[m.fans,fanBuffers,1],[m.cheer,cheerBuffers,1]].filter(x=>x[0]&&x[0].length).map(x=>pack(...x))
    }
    g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D_ARRAY,surfaces);
    g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,m.hd.paint);
    g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,survey||m.hd.paint);
    g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,signTexture||m.hd.paint)
  }
  function seatsAt(set,lod,groups){
    g.bindVertexArray(set.sv[lod]);g.bindBuffer(g.ARRAY_BUFFER,set.ib);
    for(const q of groups){
      g.vertexAttribPointer(3,4,g.FLOAT,false,20,q.start*20);g.vertexAttribPointer(4,1,g.FLOAT,false,20,q.start*20+16);
      g.drawArraysInstanced(g.TRIANGLES,0,set.shapes[lod].n,q.n)
    }
  }
  function depthPass(m,map,light,seats,soft,cut=0){
    g.bindFramebuffer(g.FRAMEBUFFER,map.f);g.viewport(0,0,map.s,map.s);g.clear(g.DEPTH_BUFFER_BIT);
    g.useProgram(depthP.p);g.uniformMatrix4fv(depthP.u.light,false,light);g.uniform1i(depthP.u.surfaces,4);g.uniform1i(depthP.u.paint,5);g.uniform1f(depthP.u.soft,soft);g.uniform1f(depthP.u.cut,cut);g.uniform1f(depthP.u.clock,0);
    g.bindVertexArray(m.hd.vao);const [a,b,c]=range(m);
    g.drawArrays(g.TRIANGLES,0,a/8);if(c>b)g.drawArrays(g.TRIANGLES,b/8,(c-b)/8);
    if(seats&&m.hd.sets.length){g.useProgram(depthS.p);g.uniformMatrix4fv(depthS.u.light,false,light);for(const s of m.hd.sets)seatsAt(s,2,s.groups)}
  }
  const bounds=[[-92,0,-74],[92,27,74]],wide=[[-330,0,-350],[330,30,250]];
  function light(m,dir){
    const stamp=dir.map(x=>x.toFixed(4)).join();
    g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LESS);g.disable(g.SCISSOR_TEST);
    if(m.indoor){
      if(mapOwner!==m){mapOwner=m;m.hd.stamp='';m.hd.L1=m.hd.L2=ortho(dir,m.bounds[0],m.bounds[1]);depthPass(m,nearMap,m.hd.L1,false,0,2.3)}
      return
    }
    if(!m.hd.volume){
      // Sixteen to twenty-eight samples of the sky dome.
      const N=mobile?16:28;m.hd.volume=true;
      g.bindFramebuffer(g.FRAMEBUFFER,volumeFB);g.viewport(0,0,VX,VZ);g.clearColor(0,0,0,0);
      for(let k=0;k<VY;k++){g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,volume,0,k);g.clear(g.COLOR_BUFFER_BIT)}
      for(let i=0;i<N;i++){
        const y=(i+.5)/N,a=i*2.39996+.4,r=Math.sqrt(1-y*y),d=[r*cos(a),y,r*sin(a)],M=ortho(d,bounds[0],bounds[1]);
        g.disable(g.BLEND);g.enable(g.DEPTH_TEST);depthPass(m,skyMap,M,false,1);
        g.bindFramebuffer(g.FRAMEBUFFER,volumeFB);g.viewport(0,0,VX,VZ);g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);
        g.useProgram(volumeP.p);g.bindVertexArray(empty);g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,skyMap.t);
        g.uniform1i(volumeP.u.map,10);g.uniformMatrix4fv(volumeP.u.light,false,M);g.uniform3fv(volumeP.u.dir,d);g.uniform1f(volumeP.u.weight,1/N);
        for(let k=0;k<VY;k++){g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,volume,0,k);g.uniform1f(volumeP.u.layer,(k+.5)/VY);g.drawArrays(g.TRIANGLES,0,3)}
      }
      volumeOwner=m;g.disable(g.BLEND);g.enable(g.DEPTH_TEST)
    }
    if(m.hd.stamp!==stamp||mapOwner!==m){
      m.hd.stamp=stamp;mapOwner=m;
      m.hd.L1=ortho(dir,bounds[0],bounds[1]);m.hd.L2=ortho(dir,wide[0],wide[1]);
      g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.3,2);
      depthPass(m,nearMap,m.hd.L1,true,0);depthPass(m,farMap,m.hd.L2,false,0);
      g.disable(g.POLYGON_OFFSET_FILL)
    }
  }
  let volumeOwner=null,mapOwner=null;
  const targets=new Map();
  function target(w,h){
    const key=w+'x'+h;if(targets.has(key)){const t=targets.get(key);targets.delete(key);targets.set(key,t);return t}
    while(targets.size>2){const [k,t]=targets.entries().next().value;t.free();targets.delete(k)}
    const samples=Math.min(LIGERO?2:4,g.getParameter(g.MAX_SAMPLES)),A=g.createFramebuffer(),B=g.createFramebuffer(),C=g.createFramebuffer(),rc=g.createRenderbuffer(),rd=g.createRenderbuffer();
    g.bindRenderbuffer(g.RENDERBUFFER,rc);g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,g.RGBA8,w,h);
    g.bindRenderbuffer(g.RENDERBUFFER,rd);g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,g.DEPTH24_STENCIL8,w,h);
    g.bindFramebuffer(g.FRAMEBUFFER,A);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,rc);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_STENCIL_ATTACHMENT,g.RENDERBUFFER,rd);
    const color=texture2D(w,h,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE),depth=texture2D(w,h,g.DEPTH24_STENCIL8,g.DEPTH_STENCIL,g.UNSIGNED_INT_24_8,g.NEAREST),ao=texture2D(w,h,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER,B);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,color,0);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_STENCIL_ATTACHMENT,g.TEXTURE_2D,depth,0);
    g.bindFramebuffer(g.FRAMEBUFFER,C);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,ao,0);
    const t={A,B,C,color,depth,ao,free(){[A,B,C].forEach(x=>g.deleteFramebuffer(x));[rc,rd].forEach(x=>g.deleteRenderbuffer(x));[color,depth,ao].forEach(x=>g.deleteTexture(x))}};
    targets.set(key,t);return t
  }
  function uniforms(P,cam,m,dir,near){
    const {x,y,z,R,U,F,scale,w,h,cy}=cam,u=P.u;g.useProgram(P.p);
    const v3=(n,a)=>u[n]&&g.uniform3fv(u[n],a),f=(n,a)=>u[n]&&g.uniform1f(u[n],a),i=(n,a)=>u[n]&&g.uniform1i(u[n],a);
    v3('eye',[x,y,z]);v3('rt',R);v3('up',U);v3('forward',F);v3('lens',[scale*2/w,scale*2/h,1-2*cy/h]);f('frontClip',near);
    const e=clamp(dir[1],0,1),low=clamp((e-.02)/.38,0,1),grey=weather===1;
    const power=grey?.30:clamp(e*9,0,1)*mix(2.0,3.25,low);
    v3('sun',dir);v3('sunColor',grey?[.30,.30,.30]:[power,power*mix(.62,.925,low),power*mix(.30,.80,low)]);
    v3('skyZenith',grey?[.62,.68,.76]:[mix(.17,.20,low),mix(.25,.37,low),mix(.42,.72,low)]);
    v3('skyHorizon',grey?[.80,.84,.88]:[mix(.78,.66,low),mix(.60,.78,low),mix(.48,.92,low)]);
    f('night',Number(weather===2));f('lampsOn',Number(weather===2||crowd&&weather===1));f('overcast',Number(grey));f('current',Number(m.year===2026));f('terrain',Number(!!survey&&m.year===2026));
    f('exposure',weather===2?.92:grey?.78:.58);f('quality',quality&&(calidad3d.realismo||!ciclo)?1:0);f('clock',sceneTime);f('blade',0);f('strength',grey?.2:weather===2?.28:.62);
    i('surfaces',4);i('paint',5);i('aerial',6);i('signs',7);i('sunNear',8);i('ambient',9);i('sunFar',10);
    f('indoor',Number(!!m.indoor));f('pane',0);f('maqueta',Number(!cam.near&&!m.indoor));
    if(m.indoor){f('exposure',.82);f('lampsOn',1);const R=Object.values(SALAS);
      if(u.roomBox){g.uniform4fv(u.roomBox,R.flatMap(r=>r.box));g.uniform4fv(u.roomLight,R.flatMap(r=>r.luz));g.uniform4fv(u.roomTone,R.flatMap(r=>[...r.tono,r.k]));g.uniform1fv(u.roomTop,R.map(r=>r.h))}}
    if(u.lightNear)g.uniformMatrix4fv(u.lightNear,false,m.hd.L1);if(u.lightFar)g.uniformMatrix4fv(u.lightFar,false,m.hd.L2)
  }
  return {
    free(m){if(m.hd){g.deleteBuffer(m.hd.b);g.deleteVertexArray(m.hd.vao);g.deleteTexture(m.hd.paint);for(const s of m.hd.sets){g.deleteBuffer(s.ib);s.sv.forEach(v=>g.deleteVertexArray(v))}if(m.hd.gv){g.deleteBuffer(m.hd.gb);g.deleteVertexArray(m.hd.gv)}if(m.hd.patch){g.deleteBuffer(m.hd.patch);g.deleteVertexArray(m.hd.pv)}delete m.hd;if(volumeOwner===m)volumeOwner=null;if(mapOwner===m)mapOwner=null}},
    render(cam,parts,aerialImage){
      let dir=weather===2?[.12,.985,-.12]:sunVector();
      if(dir[1]<.035){dir[1]=.035}
      const L=Math.hypot(...dir);dir=dir.map(k=>k/L);
      const {w,h}=cam,far=Math.hypot(cam.x,cam.y,cam.z);
      const near=far>3000?1000:far>480?35:Math.abs(cam.y)>55?6:.12;
      const T=target(w,h);
      g.clearColor(0,0,0,0);
      for(const [m,l,r] of parts){
        shared(m,aerialImage);
        if(m.dirtyFigures){const [a,b]=range(m);g.bindBuffer(g.ARRAY_BUFFER,m.hd.b);
          if(b>a)g.bufferSubData(g.ARRAY_BUFFER,a*4,m.v,a-(m.base||0),b-a);const c=m.walkers[0].first;g.bufferSubData(g.ARRAY_BUFFER,c*4,m.v,c-(m.base||0),m.count-c);m.dirtyFigures=null}
        if(m.indoor)dir=[.16,.982,.10];else if(volumeOwner&&volumeOwner!==m)m.hd.volume=false;
        light(m,dir);
        g.bindFramebuffer(g.FRAMEBUFFER,T.A);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
        g.clearColor(0,0,0,0);g.clearStencil(0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
        g.activeTexture(g.TEXTURE8);g.bindTexture(g.TEXTURE_2D,nearMap.t);g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,farMap.t);g.activeTexture(g.TEXTURE9);g.bindTexture(g.TEXTURE_3D,volume);
        uniforms(main,cam,m,dir,near);g.bindVertexArray(m.hd.vao);scenery(m,cam);
        const grass=m.year>1922&&!m.indoor?sward(cam,m):null;
        if(grass&&grass.size){
          if(!m.hd.patch){m.hd.patch=g.createBuffer();m.hd.pv=g.createVertexArray();g.bindVertexArray(m.hd.pv);g.bindBuffer(g.ARRAY_BUFFER,m.hd.patch);g.bufferData(g.ARRAY_BUFFER,grass.data.byteLength,g.DYNAMIC_DRAW);vertexLayout(m.hd.patch);grass.newData=true}
          g.bindVertexArray(m.hd.pv);g.bindBuffer(g.ARRAY_BUFFER,m.hd.patch);
          if(grass.newData){g.bufferSubData(g.ARRAY_BUFFER,0,grass.data,0,grass.size);grass.newData=false}
          g.uniform1f(main.u.blade,m.year===2026?1:.3);g.drawArrays(g.TRIANGLES,0,grass.size/8)
        }
        for(const set of m.hd.sets){
          uniforms(seatP,cam,m,dir,near);g.uniform1f(seatP.u.kindSet,set.person);g.uniform3fv(seatP.u.mine,typeof miAsiento!=='undefined'&&miAsiento?miAsiento:[0,-99,0]);
          const lots=[[],[],[],[]],k=h/cam.scale,fine=calidad3d.realismo,[A,B,C]=set.person?fine?[6,14,42]:[2.5,7,18]:crowd?fine?[3,8,24]:[1,3,10]:fine?[9,22,62]:[3,8,26];
          for(const s of set.groups){
            if(!seen(cam,...s.c,s.r))continue;
            if(Math.max(.1,Math.hypot(s.c[0]-cam.x,s.c[1]-cam.y,s.c[2]-cam.z)-s.r)*k>=C){lots[2].push(s);continue}
            for(const q of s.parts){const e=Math.max(.1,Math.hypot(q.c[0]-cam.x,q.c[1]-cam.y,q.c[2]-cam.z)-q.r+1)*k;lots[e<A?0:e<B?3:e<C?1:2].push(q)}
          }
          lots.forEach((x,j)=>{if(x.length)seatsAt(set,j,x)})
        }
        // Moving people cast a crisp projected shadow on the turf or path.
        if(m.glass&&m.glass.length){
          if(!m.hd.gv){m.hd.gb=g.createBuffer();m.hd.gv=g.createVertexArray();g.bindVertexArray(m.hd.gv);g.bindBuffer(g.ARRAY_BUFFER,m.hd.gb);g.bufferData(g.ARRAY_BUFFER,m.glass,g.STATIC_DRAW);vertexLayout(m.hd.gb)}
          uniforms(main,cam,m,dir,near);g.uniform1f(main.u.pane,1);g.bindVertexArray(m.hd.gv);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false);
          g.drawArrays(g.TRIANGLES,0,m.glass.length/8);g.depthMask(true);g.disable(g.BLEND)
        }
        const [a,b,c,e]=range(m);
        g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.enable(g.STENCIL_TEST);g.stencilFunc(g.EQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.INCR);g.depthMask(false);
        uniforms(flatP,cam,m,dir,near);g.bindVertexArray(m.hd.vao);
        if(b>a){g.uniform1f(flatP.u.level,.128);g.drawArrays(g.TRIANGLES,a/8,(b-a)/8)}
        if(m.year!==2026&&e>c){g.uniform1f(flatP.u.level,.03);g.drawArrays(g.TRIANGLES,c/8,(e-c)/8)}
        else if(e>c){g.uniform1f(flatP.u.level,.075);g.drawArrays(g.TRIANGLES,c/8,(e-c)/8)}
        g.disable(g.STENCIL_TEST);g.disable(g.BLEND);g.depthMask(true);
        g.bindFramebuffer(g.READ_FRAMEBUFFER,T.A);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.B);
        g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT,g.NEAREST);
        g.disable(g.DEPTH_TEST);g.bindVertexArray(empty);
        const useAO=calidad3d.realismo||quality&&!ciclo||ritmo.nivel<2;
        g.activeTexture(g.TEXTURE11);g.bindTexture(g.TEXTURE_2D,T.depth);
        if(useAO){
          g.bindFramebuffer(g.FRAMEBUFFER,T.C);g.viewport(0,0,w,h);g.useProgram(aoP.p);
          g.uniform1i(aoP.u.depth,11);g.uniform3fv(aoP.u.lens,[cam.scale*2/w,cam.scale*2/h,1-2*cam.cy/h]);g.uniform2f(aoP.u.size,w,h);g.uniform1f(aoP.u.frontClip,near);g.uniform1f(aoP.u.radius,m.indoor?.62:far>140?4:1.15);
          g.drawArrays(g.TRIANGLES,0,3)
        }
        g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.enable(g.SCISSOR_TEST);g.scissor(l,0,r-l,h);
        g.useProgram(mixP.p);g.activeTexture(g.TEXTURE8);g.bindTexture(g.TEXTURE_2D,T.color);g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,T.ao);
        g.uniform1i(mixP.u.image,8);g.uniform1i(mixP.u.ao,10);g.uniform1i(mixP.u.depth,11);g.uniform2f(mixP.u.size,w,h);g.uniform1f(mixP.u.useAO,Number(useAO));
        g.drawArrays(g.TRIANGLES,0,3)
      }
      g.bindVertexArray(null);g.disable(g.SCISSOR_TEST);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
    }
  }
}

