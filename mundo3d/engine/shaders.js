// Sombreadores del paseo a pie. Unidades en metros y luz en valores lineales.
// El cielo, la luz directa y la luz ambiente salen del mismo modelo atmosférico,
// así que la hora y el tiempo cambian a la vez el cielo, las sombras y el color.
const glslCommon = `
 const float PI=3.14159265;
 float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float interleaved(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 vec2 toEquirect(vec3 v){return vec2(.5+atan(v.x,-v.z)*.15915494,.5-asin(clamp(v.y,-1.,1.))*.31830989);}
 vec3 fromEquirect(vec2 p){float a=(p.x-.5)*6.2831853,b=(.5-p.y)*PI;return vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));}
`;
const glslFull = `out vec2 uv;
 void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,.999999,1.);}`;

// Dispersión simple de Rayleigh y Mie integrada a lo largo del rayo.
const glslAir = `${glslCommon}
 in vec2 uv;out vec4 color;
 uniform vec3 sun;uniform float turbid;
 const float R0=6360e3,R1=6420e3;
 const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);
 vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
 void main(){
  vec3 d=fromEquirect(uv);
  d.y=max(d.y,-.04);d=normalize(d);
  vec3 o=vec3(0.,R0+520.,0.);
  float far=hit(o,d,R1).y;vec2 g=hit(o,d,R0);if(g.x>0.)far=min(far,g.x);
  float BM=21e-6*turbid,mu=dot(d,sun),mm=.76;
  float pr=3./(16.*PI)*(1.+mu*mu);
  float pm=3./(8.*PI)*((1.-mm*mm)*(1.+mu*mu))/((2.+mm*mm)*pow(1.+mm*mm-2.*mm*mu,1.5));
  vec3 sr=vec3(0.),sm=vec3(0.);float dr=0.,dm=0.,seg=far/20.;
  for(int i=0;i<20;i++){
   vec3 p=o+d*seg*(float(i)+.5);float h=length(p)-R0;
   float hr=exp(-h/7994.)*seg,hm=exp(-h/1200.)*seg;dr+=hr;dm+=hm;
   float L=hit(p,sun,R1).y/8.,lr=0.,lm=0.;bool dark=false;
   for(int j=0;j<8;j++){vec3 q=p+sun*L*(float(j)+.5);float hh=length(q)-R0;if(hh<0.){dark=true;break;}lr+=exp(-hh/7994.)*L;lm+=exp(-hh/1200.)*L;}
   if(dark)continue;
   vec3 a=exp(-(BR*(dr+lr)+BM*1.1*(dm+lm)));sr+=a*hr;sm+=a*hm;
  }
  // La segunda dispersión se aproxima con una fracción isótropa de la primera.
  color=vec4(20.*(sr*BR*(pr+.028)+sm*BM*(pm+.012)),1.);
 }`;

// Cielo visible: aire, nubes, sol, luna, estrellas y el perfil real de los montes.
const glslSky = `${glslCommon}
 uniform sampler2D air,noise,skyline;
 uniform vec3 sun,moon,sunColor;
 uniform vec4 weather; // cobertura, densidad, niebla, noche
 uniform vec3 fogColor;
 uniform float time;
 float puff(vec2 p){
  float a=texture(noise,p*.031).r*.56+texture(noise,p*.093+.37).g*.27+texture(noise,p*.27+.11).r*.12+texture(noise,p*.71).b*.05;
  return a;
 }
 float cloudDensity(vec2 p,float cover){return smoothstep(1.-cover,1.-cover+.30,puff(p));}
 vec4 clouds(vec3 v){
  if(v.y<.015)return vec4(0.);
  vec2 p=v.xz/(v.y+.085)*2.1+vec2(time*.012,time*.0045);
  float cover=weather.x,d=cloudDensity(p,cover);
  if(d<.004)return vec4(0.);
  vec2 s=sun.xz/(max(sun.y,.12)+.2);
  float shade=0.;
  for(int i=1;i<5;i++)shade+=cloudDensity(p+s*float(i)*.16,cover);
  float mu=max(dot(v,sun),0.);
  float beer=exp(-shade*(.55+weather.y*.75)),edge=pow(mu,12.)*(1.-d)*2.2;
  vec3 ambient=textureLod(air,vec2(.5,.12),0.).rgb*.75+textureLod(air,toEquirect(normalize(vec3(v.x,.12,v.z))),0.).rgb*.42;
  vec3 c=sunColor*(beer*.092+edge*.10)*(1.-.62*weather.y)+ambient*(1.18-.55*d*weather.y);
  float grey=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(grey)*vec3(.96,1.,1.05),weather.y*.75);
  return vec4(c,d*smoothstep(.015,.13,v.y)*(.80+.2*weather.y));
 }
 vec3 skyLight(vec3 v,bool detail){
  vec3 c=textureLod(air,toEquirect(v),0.).rgb;
  float night=weather.w;
  c+=vec3(.0022,.0036,.0078)*night*(1.4-max(v.y,0.));
  if(detail&&night>.02&&v.y>0.){
   vec2 q=toEquirect(v)*vec2(900.,450.);vec2 f=fract(q)-.5;float h=hash12(floor(q));
   c+=vec3(.9,.95,1.1)*smoothstep(.986,1.,h)*exp(-dot(f,f)*26.)*night*.075*(.7+.3*sin(time*2.+h*900.))*smoothstep(0.,.22,v.y);
   float m=dot(v,moon);
   c+=vec3(.86,.93,1.)*night*(smoothstep(.99984,.99989,m)*.9+pow(max(m,0.),900.)*.035+pow(max(m,0.),60.)*.004);
  }
  if(detail){float m=dot(v,sun);c+=sunColor*(smoothstep(.99988,.99994,m)*26.+pow(max(m,0.),2200.)*.8)*step(-.03,v.y);}
  vec4 k=clouds(v);
  c=mix(c,k.rgb,k.a);
  if(detail){
   vec2 e=toEquirect(v);float ridge=texture(skyline,vec2(e.x,.5)).r*.25;
   float el=asin(clamp(v.y,-1.,1.));
   if(el<ridge){
    vec3 haze=textureLod(air,toEquirect(normalize(vec3(v.x,.035,v.z))),0.).rgb;
    float depth=smoothstep(0.,.12,ridge);
    vec3 land=mix(vec3(.05,.065,.045),vec3(.055,.07,.085),.5)*(sunColor*.09*max(.25,sun.y)+haze*.9);
    c=mix(haze*vec3(.86,.93,1.),land,.30+.22*depth);
   }
  }
  c=mix(c,fogColor,min(1.,weather.z*1.25)*(1.-smoothstep(-.02,.75,v.y)*(1.-.9*weather.z)));
  return c;
 }`;
const glslSkyBake = `${glslSky}
 in vec2 uv;out vec4 color;
 void main(){vec3 v=fromEquirect(uv);vec3 up=vec3(v.x,abs(v.y),v.z);vec3 c=skyLight(normalize(max(up,vec3(-1.,.004,-1.))),false);
 // Por debajo del horizonte, el reflejo cálido del suelo.
 if(v.y<0.)c=mix(c*.55,c*vec3(.30,.25,.20)+sunColor*max(sun.y,0.)*vec3(.030,.024,.018),smoothstep(0.,-.22,v.y));
 color=vec4(min(c,vec3(12.)),1.);}`;
const glslSkyView = `${glslSky}
 uniform vec3 rightAxis,upAxis,forward;uniform vec2 scale;
 in vec2 uv;out vec4 color;
 void main(){vec2 p=uv*2.-1.;color=vec4(min(skyLight(normalize(forward+rightAxis*p.x/scale.x+upAxis*p.y/scale.y),true),vec3(60.)),1.);}`;

const glslVertex = `
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 coord;
 layout(location=2) in uint packedColor;
 layout(location=3) in vec4 bent;
 uniform vec3 eye,rightAxis,upAxis,forward;
 uniform vec2 scale;
 uniform mat3 cascade;uniform vec3 cascadeCentre;
 uniform bool depthOnly;uniform float time,gale;
 out vec2 uv;out vec3 pos;out vec3 soft;
 flat out int id;flat out vec3 tint;
 void main(){
  pos=point;uv=coord;id=int(packedColor>>24);soft=bent.xyz*step(.5,bent.w);
  if(id==44){
   float k=time*1.7+pos.x*.7+pos.z*.9;
   pos+=vec3(sin(k),.35*sin(k*1.7+pos.y),cos(k*.83))*(.012+.05*gale);
  }
  tint=vec3((packedColor>>16)&255u,(packedColor>>8)&255u,packedColor&255u)/255.;
  vec3 d=pos-eye;float z=dot(d,forward);
  gl_Position=depthOnly?vec4(cascade*(pos-cascadeCentre),1.):
   vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00012-.12,z);
 }`;
const glslDepth = `precision highp sampler2DArray;
 uniform sampler2DArray albedo;in vec2 uv;in vec3 pos;in vec3 soft;flat in int id;flat in vec3 tint;
 void main(){if(id==44&&texture(albedo,vec3(uv,44.)).a<.4)discard;}`;

// Luz, sombras y cielo de todo lo que se dibuja en la escena: calles, fachadas reales y alrededores.
const glslScene = `${glslCommon}
 precision highp sampler2DArray;precision highp sampler2DArrayShadow;
 uniform sampler2DArray albedo,relief,topView;
 uniform sampler2DArrayShadow shadow;
 uniform sampler2D ambientSky,noise,lamps,lastColor,lastDepth,ground;uniform sampler2D paving,pavingKind;uniform vec4 pavingGrid;
 uniform vec3 eye,light,lightColor,lampColor,fogColor,bounce,forward,rightAxis,upAxis;
 uniform vec2 scale;
 uniform mat3 cascades[4];uniform vec3 centres[4];uniform vec4 reach;
 uniform vec4 weather;     // cobertura, densidad, niebla, noche
 uniform vec4 surfaceState;// mojado, nieve, lluvia activa, época
 uniform vec4 contacts[27];uniform int contactCount;
 uniform vec4 lampGrid;    // origen x,z, celda, número
 uniform vec4 groundGrid;  // origen x,z, paso, ancho
 uniform float time,quality,ambientScale;
 uniform vec3 pastRight,pastUp,pastForward,pastEye;uniform vec2 pastScale;uniform float hasPast;
 uniform int indoors;
 in vec2 uv;in vec3 pos;in vec3 soft;
 flat in vec3 tint;flat in int id;
 out vec4 pixel;
 #ifdef FOTO
 uniform sampler2D photo;uniform float kind;// material que presta su grano: 9 sillería, 16 revoco
 #endif
 float groundAt(vec2 p){vec2 q=(p-groundGrid.xy)/groundGrid.z;return texture(ground,(q+.5)/vec2(textureSize(ground,0))).r;}
 vec3 shadowPoint(int k,vec3 p){return .5+.5*cascades[k]*(p-centres[k]);}
 float cascadeLight(int k,vec3 N,float soften){
  float texel=2.*reach[k]/float(textureSize(shadow,0).x);
  float slope=1.-clamp(dot(N,light),0.,1.);
  vec3 p=shadowPoint(k,pos+N*texel*(1.1+1.9*slope)+light*texel*.6);
  float r=1./float(textureSize(shadow,0).x);
  float turn=interleaved(gl_FragCoord.xy)*6.2831853,lit=0.;
  if(quality<.5){
   for(int y=0;y<2;y++)for(int x=0;x<2;x++)lit+=texture(shadow,vec4(p.xy+(vec2(x,y)-.5)*r*1.2,float(k),p.z));
   return lit*.25;
  }
  // Penumbra según la distancia al objeto que proyecta la sombra.
  float near=0.,count=0.;
  for(int i=0;i<7;i++){
   float a=turn+float(i)*2.39996,d=sqrt((float(i)+.5)/7.);
   float z=textureLod(topView,vec3(p.xy+vec2(cos(a),sin(a))*d*r*(k==0?9.:4.),float(k)),0.).r;
   if(z<p.z){near+=z;count++;}
  }
  if(count<.5)return 1.;
  float gap=(p.z-near/count)*230.;
  float wide=clamp(gap*.0062*soften/texel,.8,k==0?11.:4.5);
  for(int i=0;i<14;i++){
   float a=turn+float(i)*2.39996,d=sqrt((float(i)+.5)/14.);
   lit+=texture(shadow,vec4(p.xy+vec2(cos(a),sin(a))*d*r*wide,float(k),p.z));
  }
  return lit/14.;
 }
 float sunVisible(vec3 N){
  float soften=1.+3.*weather.x;
  for(int k=0;k<3;k++){
   vec3 p=abs(cascades[k]*(pos-centres[k]));
   float m=max(p.x,p.y);
   if(m<.97&&p.z<1.){
    float a=cascadeLight(k,N,soften);
    float blend=smoothstep(.84,.97,m);
    if(blend>0.&&k<2)a=mix(a,cascadeLight(k+1,N,soften),blend);
    else if(blend>0.)a=mix(a,1.,blend);
    return a;
   }
  }
  return 1.;
 }
 // Mapa de alturas visto desde arriba: indica qué está a cubierto y cuánto cielo se ve.
 float roofAbove(vec2 q){
  vec3 p=shadowPoint(3,vec3(q.x,centres[3].y,q.y));
  if(max(abs(p.x-.5),abs(p.y-.5))>.495)return -1e3;
  return centres[3].y+(.5-textureLod(topView,vec3(p.xy,3.),0.).r)*2.*reach.w;
 }
 float skyVisible(vec3 N,out float covered){
  vec2 out2=pos.xz+N.xz*.22;
  vec2 rag=(vec2(texture(noise,pos.xz*.31).g,texture(noise,pos.zx*.29+.5).g)-.5)*.9;
  covered=.5*(smoothstep(.25,.7,roofAbove(out2)-pos.y)+smoothstep(.25,.7,roofAbove(out2+(N.y>.5?rag:vec2(0.)))-pos.y));
  float open=0.,total=0.,turn=interleaved(gl_FragCoord.yx)*1.2566;
  int count=quality<.5?5:8;
  for(int i=0;i<8;i++){
   if(i>=count)break;
   float a=turn+float(i)*6.2831853/float(count);vec2 d=vec2(cos(a),sin(a));
   float w=max(.12,dot(d,N.xz)+.55+.45*N.y);
   float tall=0.;
   for(int j=0;j<2;j++){
    float r=j==0?1.7+turn:6.5+turn*2.;
    float h=roofAbove(out2+d*r)-pos.y;
    tall=max(tall,h/r);
   }
   open+=w*(1.-tall/sqrt(1.+tall*tall));total+=w;
  }
  return mix(open/total,open/total*.42,covered);
 }
 float smith(float x,float k){return x/(x*(1.-k)+k);}
 vec3 lobe(vec3 base,vec3 f0,float rough,vec3 N,vec3 V,vec3 L,float wrap){
  vec3 H=normalize(L+V);float nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
  float a=max(rough*rough,.0016),a2=a*a,d=nh*nh*(a2-1.)+1.;
  float D=a2/(PI*d*d),k=(rough+1.)*(rough+1.)*.125;
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
  float soft2=max((dot(N,L)+wrap)/((1.+wrap)*(1.+wrap)),0.);
  return (1.-F)*base/PI*soft2+F*min(D*smith(nv,k)*smith(max(nl,1e-3),k)/max(4.*nv,.02),30.)*step(1e-4,nl);
 }
 vec3 skyAlong(vec3 v,float rough){return textureLod(ambientSky,toEquirect(v),rough*5.5).rgb*ambientScale;}
 // Recorre el mapa de cubiertas en la dirección reflejada: devuelve 0 si la tapa un edificio.
 float openAlong(vec3 p,vec3 r){
  float t=.7+.5*interleaved(gl_FragCoord.xy),k=quality<.5?1.95:1.52;
  for(int i=0;i<11;i++){vec3 q=p+r*t;if(q.y>centres[3].y+34.)return 1.;float h=roofAbove(q.xz);if(h>q.y&&t>.9)return smoothstep(0.,1.4,q.y-h+.7);t*=k;if(t>62.)break;}
  return 1.;
 }
 vec4 screenReflection(vec3 p,vec3 r){
  if(hasPast<.5)return vec4(0.);
  float t=.12,last=0.;
  float j=interleaved(gl_FragCoord.xy);
  for(int i=0;i<18;i++){
   t*=1.36+.06*j;vec3 q=p+r*t-pastEye;float z=dot(q,pastForward);if(z<.1)return vec4(0.);
   vec2 s=vec2(dot(q,pastRight),dot(q,pastUp))*pastScale/z*.5+.5;
   if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return vec4(0.);
   float raw=textureLod(lastDepth,s,0.).r*2.-1.,scene=.12/(1.00012-raw);
   if(z>scene&&z-scene<.25+t*.45){
    vec2 e=smoothstep(vec2(0.),vec2(.12),s)*smoothstep(vec2(0.),vec2(.12),1.-s);
    return vec4(textureLod(lastColor,s,0.).rgb,e.x*e.y*step(raw,.99999));
   }
   last=t;
  }
  return vec4(0.);
 }
 // El aire que hay hasta el punto: calima, niebla y resplandor del sol.
 vec3 throughAir(vec3 color,vec3 toward,float dist){
  float air=1.-exp(-dist*(.00105+weather.z*weather.z*.055)*exp(-max(pos.y-eye.y,0.)*.012));
  vec3 far=skyAlong(normalize(vec3(toward.x,.05,toward.z)),.45)/max(ambientScale,.01);
  far=mix(far,fogColor,weather.z);
  far+=lightColor*pow(max(dot(toward,light),0.),9.)*.022*(1.-weather.z*.6);
  return mix(color,far,air);
 }`;
const glslSurface = `${glslScene}
 void main(){
  bool mineral=id>0&&id<23,skin=id>=49&&id<=54,glass=id>=40&&id<=43||id==45||id==46,leaf=id==44,cloth=id==62||id==20,locks=id>=55&&id<=60,mane=locks||id==63;
  bool grassy=id==13||id==15,earth=id==14;
  float dist=length(eye-pos);
  vec3 dp=dFdx(pos),dq=dFdy(pos),V=(eye-pos)/dist;
  vec3 G=cross(dp,dq);G=dot(G,G)>0.?normalize(G):vec3(0.,1.,0.);
  if(dot(G,V)<0.)G=-G;
  vec3 N=G;
  if(dot(soft,soft)>.1){N=normalize(soft);if(dot(N,G)<0.)N=-N;N=normalize(N+V*max(0.,.04-dot(N,V)));}
  bool floorLike=mineral&&G.y>.72;
  vec2 st=uv;
  vec4 tex=vec4(1.);
  float grain=1.;
  #ifdef FOTO
  tex=texture(photo,st);if(tex.a<.5)discard;
  // La foto llega a 5 cm por punto: de cerca se apoya en el grano y el relieve del material.
  bool side=abs(G.x)>abs(G.z);
  vec2 wall=(abs(G.y)>.7?pos.xz:side?pos.zy:pos.xy)/(kind<10.?2.7:2.3);
  float seen=dot(pow(tex.rgb,vec3(2.2)),vec3(.3,.59,.11)),close=1.-smoothstep(5.,30.,dist);
  float pane=kind<10.||abs(G.y)>.3?0.:1.-smoothstep(.022,.07,seen);
  tex.a=mix(.5,texture(albedo,vec3(wall,kind)).a,close);
  grain=mix(1.,.78+.44*texture(albedo,vec3(wall,kind)).a,close*(1.-pane)*(kind<10.?1.:.6));
  #else
  if(mineral||id>=24){
   tex=texture(albedo,vec3(st,float(id)));
   if(mineral){
    // Una segunda muestra girada rompe la repetición de la fotografía.
    float mask=texture(noise,(floorLike?pos.xz:vec2(pos.x+pos.z,pos.y))*.043).r;
    vec2 other=mat2(.7986,.6018,-.6018,.7986)*st*(floorLike?.83:1.)+.37;
    bool woven=id==6||id==10||id==11||id==17||id==18||id==9||id==16&&!floorLike;
    if(!woven)tex=mix(tex,texture(albedo,vec3(other,float(id))),smoothstep(.44,.56,mask));
    if(dist<13.){
     vec4 fine=texture(albedo,vec3(st*5.3,float(id)));
     grain=mix(1.,.74+.52*fine.a,(1.-smoothstep(3.,13.,dist))*(id==16||id==19?.45:floorLike?.85:.6));
    }
   }
  }
  #endif
  // Un ramillete visto de canto se estira en rayas: se borra según se pone de perfil.
  if(leaf){float a=tex.a*smoothstep(.08,.34,abs(dot(normalize(cross(dFdx(pos),dFdy(pos))),normalize(pos-eye))));a=clamp((a-.42)/max(fwidth(a),.05)+.5,0.,1.);if(a<.04)discard;pixel.a=a;}
  // Los mechones están recortados en la fotografía: lo transparente no se dibuja.
  if(locks){float a=clamp((tex.a-.45)/max(fwidth(tex.a),.05)+.5,0.,1.);if(a<.04)discard;pixel.a=a;}
  vec3 base=tint;
  if(mane){
   // El color es el de cada persona; la fotografía o el ruido solo ponen las hebras.
   float usual=id==55?.10:id==56||id==58?.59:id==57?.24:id==59?.14:.22;
   float strand=locks?dot(tex.rgb,vec3(.3,.59,.11))/usual:.55+.55*texture(noise,vec2(st.x*7.,st.y*.45)).r+.35*texture(noise,vec2(st.x*19.,st.y*.9+.3)).r;
   base*=mix(1.,clamp(strand,.35,1.8),.62*(1.-smoothstep(9.,24.,dist)));
  }else if(mineral||id>=24)base*=tex.rgb*(mineral?1.36:skin?1.12:cloth?1.45:leaf?1.25:1.1);
  base=pow(clamp(base,vec3(.004),vec3(.96)),vec3(2.2))*grain;
  base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,mineral?mix(.80,.62,step(8.5,surfaceState.w)):.86);
  #ifndef FOTO
  // Suelo de hoy: color, dibujo y calzadas de la ortofoto; el grano lo sigue poniendo el material.
  float soft0=1.;
  if(pavingGrid.z>0.&&floorLike&&indoors==0&&(id<4||id==13)){
   vec2 q=(pos.xz-pavingGrid.xy)*pavingGrid.zw;
   if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
    vec3 real=pow(texture(paving,q).rgb,vec3(2.2));
    // Metros hacia dentro de la calzada y del césped, según el plano; el bordillo sigue la línea.
    vec2 zone=(texture(pavingKind,q).rg-.50196)*7.97;float rim=(texture(noise,pos.xz*.41).g-.5);
    float crisp=max(fwidth(zone.x),.02),lawn=smoothstep(-.12,.12,zone.y+rim*.7),road=(1.-lawn)*clamp(zone.x/crisp+.5,0.,1.);
    float curb=(1.-lawn)*clamp((.16-abs(zone.x+.16))/crisp+.5,0.,1.);
    float grey=dot(real,vec3(.3,.59,.11));
    real=mix(real,mix(vec3(.082,.083,.086),vec3(grey),smoothstep(.16,.34,grey)*.8+.2),road);
    real=mix(real,vec3(.075,.105,.032)*(.7+.9*texture(noise,pos.xz*.021).g)+real*.18,lawn);
    vec4 leaves=texture(albedo,vec3(pos.xz/5.4,13.));
    float usual=dot(pow(textureLod(albedo,vec3(st,float(id)),9.).rgb*1.36*tint,vec3(2.2)),vec3(.3,.59,.11));
    float own=clamp(dot(base,vec3(.3,.59,.11))/max(usual,.01),.35,1.8);
    own=mix(own,.72+.56*hash12(floor(pos.xz*150.)),road*(1.-smoothstep(3.,14.,dist)));
    own=mix(own,mix(1.,.8+.4*texture(noise,pos.xz*.6).r,.8),road*smoothstep(3.,14.,dist));
    own=mix(own,.35+1.3*leaves.g,lawn);
    base=mix(vec3(dot(real,vec3(.3,.59,.11))),real,1.15)*own;
    base=mix(base,vec3(.36,.35,.33)*(.82+.36*hash12(floor(pos.xz*90.)))*mix(.55,1.,smoothstep(0.,.05,abs(fract((pos.x+pos.z)*.62)-.5))),curb);
    base*=1.-.45*road*exp(-max(zone.x,0.)*9.);
    soft0=1.-max(max(road,lawn),curb);
   }
  }
  #endif
  #ifdef FOTO
  base=pow(clamp(tex.rgb,vec3(.004),vec3(.97)),vec3(2.2))*grain;
  base=max(mix(vec3(seen),base,1.28),vec3(.002))*pow(clamp(seen,.01,1.)/.24,.24);
  #endif
  // Normal del relieve, con su base tangente deducida de la posición y la textura.
  float bump=0.,cavity=1.;
  #ifdef FOTO
  if(close>0.&&pane<1.&&abs(G.y)<.7){
   vec2 n=texture(relief,vec3(wall,kind)).xy*2.-1.;
   N=normalize(N-((side?vec3(0.,0.,1.):vec3(1.,0.,0.))*n.x+vec3(0.,1.,0.)*n.y)*close*(1.-pane)*(kind<10.?.8:.4));
  }
  #endif
  if(mineral&&dist<60.){
   vec2 du=dFdx(st),dv=dFdy(st);
   vec3 a=cross(dq,G),b=cross(G,dp);
   vec3 T=a*du.x+b*dv.x,B=a*du.y+b*dv.y;
   float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
   vec4 r=texture(relief,vec3(st,float(id)));
   vec2 n=(r.xy*2.-1.);
   if(dist<9.)n+=(texture(relief,vec3(st*5.3,float(id))).xy*2.-1.)*.34*(1.-smoothstep(3.,9.,dist));
   #ifndef FOTO
   n*=soft0;
   #endif
   bump=(1.-smoothstep(26.,60.,dist))*(id==16||id==19||id==20?.55:grassy?1.2:id==9?.62:1.);
   N=normalize(N-(T*n.x+B*n.y)*inv*bump);
   cavity=mix(1.,r.z,.75*(1.-smoothstep(22.,60.,dist)));
   #ifndef FOTO
   cavity=mix(1.,cavity,soft0);
   #endif
  }else if(cloth&&dist<22.){
   // Pliegues amplios y arrugas: la normal sigue la pendiente de un ruido estirado hacia abajo.
   vec2 w=st*vec2(210.,210.),q=st*vec2(1.35,.55),e=vec2(.012,0.);float f=(1.-smoothstep(1.5,7.,dist))*(1.-smoothstep(.4,1.4,max(fwidth(w.x),fwidth(w.y)))),far=1.-smoothstep(9.,22.,dist);
   float h=texture(noise,q).r+.26*texture(noise,q*2.7+.3).r,hx=texture(noise,q+e.xy).r+.26*texture(noise,(q+e.xy)*2.7+.3).r,hy=texture(noise,q+e.yx).r+.26*texture(noise,(q+e.yx)*2.7+.3).r;
   vec2 du=dFdx(st),dv=dFdy(st);vec3 a=cross(dq,N),b=cross(N,dp);vec3 T=a*du.x+b*dv.x,B=a*du.y+b*dv.y;
   float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
   N=normalize(N+(T*(h-hx)+B*(h-hy)*.6)*inv*2.6*far);if(dot(N,V)<.02)N=normalize(N+V*(.04-dot(N,V)));
   base*=mix(1.,.62+.62*smoothstep(.38,.9,h),far)*(1.+.08*f*(sin(w.x)*sin(w.y)));
   base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,.80);
  }
  float rough=glass?.08:skin?.52:mineral?clamp(.93-tex.a*.22,.5,.96):leaf?.62:cloth?.92:mane?.78:.55;
  if(id==9||id==1||id==21||id==2||id==3)rough-=.08;
  if(id==6||id==17||id==18)rough=.68;
  vec3 f0=vec3(.04);
  #ifdef FOTO
  // Lo muy oscuro de una fachada son cristales: reflejan el cielo, cada hoja un poco girada.
  rough=mix(kind<10.?.88:.84,.09,pane);
  vec2 leafCell=floor(vec2(side?pos.z:pos.x,pos.y)/vec2(.62,1.3));
  if(pane>0.)N=normalize(mix(N,G+(vec3(hash12(leafCell),hash12(leafCell+7.),hash12(leafCell+19.))-.5)*.05,pane));
  #endif
  // Suelo y fachada: manchas de uso, humedad junto al suelo y musgo en las épocas antiguas.
  float covered=0.,sky=1.;
  if(indoors==0)sky=dist<reach.w*.98?skyVisible(G,covered):.62;
  else sky=.0;
  float height=indoors==0?pos.y-groundAt(pos.xz):1.;
  if(mineral&&indoors==0){
   float wide=texture(noise,pos.xz*.017+pos.y*.013).r,mid=texture(noise,vec2(pos.x+pos.z,pos.y*.45)*.11).g;
   if(floorLike){
    base*=mix(vec3(.80,.77,.73),vec3(1.12),wide);
    if(surfaceState.w<8.&&!grassy){float mud=smoothstep(.50,.66,texture(noise,pos.xz*.063).g+.10*tex.a);base=mix(base,vec3(.105,.078,.052)*(.7+.6*tex.a),mud*.55);cavity=mix(cavity,1.,mud*.5);}
   }else if(G.y<.4){
    float foot=exp(-max(height,0.)*1.65);
    float streak=texture(noise,vec2((pos.x+pos.z)*.55,pos.y*.035)).g;
    base*=mix(1.,.60+.28*mid,foot*.75);
    base*=mix(1.,.80+.30*streak,.75);
    if(surfaceState.w<9.)base=mix(base,base*vec3(.62,.76,.42),foot*smoothstep(.46,.72,mid)*.6);
   }else if(id==11||id==12){
    float age=texture(noise,pos.xz*.21).r;base*=mix(vec3(.62,.60,.56),vec3(1.12,1.04,.98),age);
   }
  }
  if(grassy&&floorLike){float d=texture(noise,pos.xz*.09).r;base*=mix(vec3(.74,.86,.60),vec3(1.16,1.08,.74),d);}
  float wet=surfaceState.x*(1.-covered),puddle=0.;
  if(wet>.01&&!skin&&!glass){
   float porous=mineral?.62:.25;
   if(floorLike){
    float low=1.-tex.a,pool=texture(noise,pos.xz*.052).r*.62+texture(noise,pos.xz*.19).g*.38;
    puddle=(1.-smoothstep(.44,.60,pool+.14*(1.-low)))*smoothstep(.30,.9,wet)*smoothstep(.90,.985,G.y);
   }
   base*=mix(vec3(1.),vec3(.50,.51,.54)+.2*(1.-porous),wet*.9*smoothstep(-.35,.5,G.y+.35));
   rough=mix(rough,.30,wet*.72*smoothstep(-.2,.6,G.y+.25));
   if(puddle>.01){
    vec3 W=vec3(0.,1.,0.);
    if(surfaceState.z>.01){
     for(int i=0;i<3;i++){
      vec2 q=pos.xz*(2.6+float(i)*1.1)+float(i)*7.3,c=floor(q);float h=hash12(c+floor(time*1.6+hash12(c)*9.)*17.);
      float age=fract(time*1.6+hash12(c)*9.);vec2 o=fract(q)-.5-(vec2(h,fract(h*17.))-.5)*.5;float l=length(o);
      W.xz+=o/max(l,.01)*sin((l-age*.55)*46.)*exp(-abs(l-age*.55)*20.)*(1.-age)*.20*surfaceState.z;
     }
    }
    N=normalize(mix(N,W,puddle));rough=mix(rough,.035,puddle);base*=mix(1.,.55,puddle);cavity=mix(cavity,1.,puddle);
   }
  }
  float snow=surfaceState.y*(1.-covered)*(dot(soft,soft)>.1&&!floorLike&&!leaf?.12:1.);
  if(snow>.01&&!glass&&!skin){
   float lay=smoothstep(.28,.72,G.y*.9+.2*(texture(noise,pos.xz*.23).r-.5)+(leaf?.4:0.))*smoothstep(.02,.5,snow+.25*(tex.a-.5));
   if(floorLike)lay*=mix(1.,.74,smoothstep(.45,.6,texture(noise,pos.xz*.12+.4).g));
   base=mix(base,vec3(.80,.84,.90),lay*.94);rough=mix(rough,.78,lay);N=normalize(mix(N,G,lay*.72));cavity=mix(cavity,1.,lay*.7);
  }
  if(!glass){vec3 nx=dFdx(N),ny=dFdy(N);float a2=rough*rough;a2=sqrt(a2*a2+min(.55*(dot(nx,nx)+dot(ny,ny)),.30));rough=sqrt(min(a2,1.));}
  float emissive=0.;vec3 glow=vec3(0.);
  if(glass){
   float cols=id==42?4.:id==45?1.:2.,rows=id>43?1.:4.;
   vec2 c=abs(fract(st*vec2(cols,rows)+.5)-.5)/vec2(cols,rows);
   bool bar=id<43&&min(c.x-.0137,c.y-.0098)<0.;
   vec2 du=dFdx(st),dv=dFdy(st);float det=du.x*dv.y-du.y*dv.x;
   vec3 origin=abs(det)>1e-12?pos-((dp*dv.y-dq*du.y)*st.x+(dq*du.x-dp*dv.x)*st.y)/det:pos;
   float who=hash12(floor(origin.xz*1.7+.31)+floor(origin.y*1.3+.17)*7.);
   if(bar){rough=.6;base=id==42?vec3(.55,.53,.48):vec3(.05,.036,.026);if(id==41)base*=1.4;}
   else{
    float curtain=step(who,.52)*smoothstep(.24+.2*who,.20+.2*who,min(st.x,1.-st.x))*(id==43?0.:1.);
    base=id==43?tex.rgb*tex.rgb*.35:mix(vec3(.012,.014,.016),vec3(.42,.38,.31)*(.8+.2*sin(st.x*90.)),curtain*.55);
    // Cada cristal antiguo queda algo desviado.
    vec2 pane=floor(st*vec2(cols,rows));float w=id==42||id>43?.004:.022;
    N=normalize(N+(vec3(hash12(pane+who*31.),hash12(pane+who*77.),hash12(pane+who*13.))-.5)*w*2.);
    float on=id==41||id==45?1.:id==43?.35:step(id==46?.62:.80,who);
    emissive=on*smoothstep(.15,.75,weather.w)*(id==43?.6:1.);
    glow=(id==43?tex.rgb*tex.rgb*1.6:mix(vec3(1.,.55,.21),vec3(1.,.72,.42),step(11.,surfaceState.w))*(.55+.45*smoothstep(1.,.1,st.y)))*lampColor.g*.55*(.55+.8*curtain+.5*who);
    rough=.06;f0=vec3(.045);
    if(id==45&&abs(det)>1e-12){
     // Interior del local: la vista entra por el cristal y toca suelo, techo, costados o estanterías del fondo.
     vec3 across=(dp*dv.y-dq*du.y)/det,rise=(dq*du.x-dp*dv.x)/det;vec2 size=vec2(length(across),length(rise));
     vec3 ray=vec3(dot(-V,across)/size.x,dot(-V,rise)/size.y,max(dot(V,G),.02));
     vec3 room=vec3(max(size.x,3.2),max(size.y,2.7),3.2+1.6*who),from=vec3(st*size+vec2((room.x-size.x)*.5,.15),0.);
     vec3 reachable=(mix(vec3(0.),room,step(0.,ray))-from)/(abs(ray)*sign(ray)+1e-5);
     float t=min(reachable.x,min(reachable.y,reachable.z));vec3 hit=from+ray*t;
     vec3 seen=vec3(.42,.39,.34);float lamp=.5;
     if(t==reachable.z){
      vec2 shelf=vec2(hit.x/.34,hit.y/.42);float goods=hash12(floor(shelf)+who*37.);
      seen=mix(vec3(.36,.33,.29),.12+.55*vec3(goods,fract(goods*7.3),fract(goods*13.7)),step(.18,fract(shelf.y))*step(.12,fract(shelf.x))*step(.35,who)*step(hit.y,2.1));
     }else if(t==reachable.y)seen=ray.y>0.?mix(vec3(.55),vec3(5.),step(.72,fract(hit.z*.8))*step(.35,fract(hit.x*.6))):vec3(.20,.17,.14);
     else seen=vec3(.40,.37,.33)*(.75+.25*step(.2,fract(hit.y/.42)));
     base=vec3(.012);glow=seen*mix(vec3(1.,.86,.68),vec3(1.),fract(who*9.))*exp(-t*.16)*(.05*dot(skyAlong(vec3(0.,1.,0.),1.),vec3(.33))+lampColor.g*.32*smoothstep(.15,.75,weather.w));
     emissive=1.;
    }
   }
  }
  #ifdef FOTO
  {vec2 room=floor(vec2(side?pos.z:pos.x,pos.y)/vec2(2.4,3.1));float who=hash12(room+.37);
  emissive=pane*step(.62,who)*smoothstep(.15,.75,weather.w);glow=mix(vec3(1.,.62,.3),vec3(1.,.8,.55),fract(who*17.))*lampColor.g*(.25+.5*fract(who*31.));}
  #endif
  if(id==47){glow=lampColor*1.9;emissive=smoothstep(.05,.5,weather.w);base*=.6;}
  float nv=max(dot(N,V),.02);
  // Luz directa del sol o de la luna.
  float visible=dot(G,light)>-.15||leaf||skin||dot(soft,soft)>.1?(indoors==1?1.:sunVisible(G)):0.;
  float wrap=skin?.30:cloth?.12:leaf?.35:0.;
  #ifdef FOTO
  wrap=.06;
  #endif
  vec3 color=lobe(base,f0,rough,N,V,light,wrap)*lightColor*visible*mix(1.,cavity,.5);
  if(skin)color+=base*vec3(.5,.10,.05)*lightColor*visible*max(0.,.22-abs(dot(N,light)-.06))*.35;
  if(mane){
   // El brillo del pelo corre atravesado a la hebra, no como en una superficie lisa.
   vec3 T=normalize(vec3(0.,1.,0.)-N*N.y+vec3(0.,0.,1e-3));float th=dot(T,normalize(light+V)),up=dot(T,normalize(vec3(0.,1.,0.)+V));
   color+=(base*.9+.012)*(lightColor*visible*pow(max(1.-th*th,0.),24.)*.5*smoothstep(-.1,.4,dot(N,light))+skyAlong(N,1.)*pow(max(1.-up*up,0.),14.)*.18);
  }
  if(leaf)color+=base*vec3(1.1,1.15,.35)*lightColor*visible*pow(max(dot(-V,light),0.),2.)*.22;
  if(cloth)color+=base*lightColor*visible*pow(1.-nv,4.)*.10;
  // Luz del cielo según la parte visible y rebote del pavimento soleado.
  if(indoors==0){
   vec3 fill=skyAlong(normalize(N+vec3(0.,.28,0.)),1.)*sky*1.06;
   float low=clamp(.55-.55*N.y,0.,1.);
   fill+=bounce*(.30+low)*(1.-covered*.35)*exp(-max(height,0.)*.055)*mix(.35,1.,sky);
   // La parte del cielo tapada la ocupan fachadas que también devuelven luz.
   vec3 walls=(skyAlong(vec3(0.,1.,0.),1.)*.56+bounce*1.55)*vec3(1.05,1.,.93);
   fill+=walls*(1.-sky)*mix(1.,.5,covered);
   if(leaf)fill*=vec3(1.02,1.12,.62);
   color+=base*fill*cavity;
   vec3 R=reflect(-V,N);R.y=max(R.y,.02);
   vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
   vec3 mirror=skyAlong(R,rough);
   float blocked=mix(sky,1.,puddle);
   if(glass||puddle>.12){float open=openAlong(pos+G*.3,R);mirror=mix(walls*mix(.45,.9,interleaved(floor(R.xz*9.))),mirror,open);blocked=1.;}
   if(puddle>.12||(wet>.3&&floorLike&&dist<30.)){vec4 s=screenReflection(pos+G*.02,R);mirror=mix(mirror,s.rgb,s.a);blocked=mix(blocked,1.,s.a);}
   // Lo casi negro suele ser un hueco: no devuelve el azul del cielo.
   if(!glass&&puddle<.12)blocked*=mix(smoothstep(0.,.045,dot(base,vec3(.333))),1.,wet*.8);
   #ifdef FOTO
   blocked=mix(blocked,sky,pane);
   #endif
   if(leaf)blocked*=.2;
   color+=F*mirror*blocked*mix(1.,.0,rough*rough*rough*.8);
  }else{
   color+=base*mix(vec3(.10,.078,.058),vec3(.21,.19,.17),N.y*.5+.5)*cavity*ambientScale;
  }
  // Faroles, velas y lámparas: hasta ocho por celda del suelo.
  if((weather.w>.02||indoors==1)&&lampGrid.w>.5){
   ivec2 cell=ivec2(floor((pos.xz-lampGrid.xy)/lampGrid.z));int n=textureSize(lamps,0).y;
   if(cell.x>=0&&cell.y>=0&&cell.x<n&&cell.y<n){
    float on=indoors==1?1.:smoothstep(.12,.7,weather.w);
    for(int i=0;i<8;i++){
     vec4 L=texelFetch(lamps,ivec2(cell.x*8+i,cell.y),0);if(L.w<=0.)break;
     vec3 to=L.xyz-pos;float r2=dot(to,to);if(r2>196.)continue;
     float win=1.-r2/196.,h=hash12(L.xz*3.1);
     float flick=surfaceState.w<10.?.86+.10*sin(time*(9.+4.*h)+h*40.)+.06*sin(time*23.*(1.+h)):1.;
     vec3 l=to/sqrt(r2+1e-4);
     color+=lobe(base,f0,max(rough,.18),N,V,l,max(wrap,.1))*lampColor*L.w*flick*on*win*win/(r2+.22)*mix(.45,1.,smoothstep(-.1,.4,dot(G,l)))*cavity;
    }
   }
  }
  // Contacto de los pies con el suelo.
  if(G.y>.23&&dist<21.){
   float occ=0.;
   for(int i=0;i<27;i++){
    if(i>=contactCount)break;
    vec3 o=pos-contacts[i].xyz;float rr=dot(o.xz,o.xz);if(rr>1.4)continue;
    occ+=contacts[i].w*(i<2?exp(-rr*62.)+.28*exp(-rr*7.):exp(-rr*7.))*(1.-smoothstep(.06,.32,abs(o.y)));
   }
   color*=1.-min(.72,occ);
  }
  color+=glow*emissive;
  if(indoors==0){
   color=throughAir(color,-V,dist);
  }
  pixel.rgb=min(max(color,vec3(0.)),vec3(48.));if(!leaf&&!locks)pixel.a=1.;
 }`;

const glslRain = `
 layout(location=0) in vec2 corner;
 uniform vec3 eye,rightAxis,upAxis,forward;uniform vec2 scale;uniform float time;uniform vec4 fall;// tipo, viento x, viento z, cantidad
 out vec2 q;out float fade;out vec3 at;
 float h(float n){return fract(sin(n*78.233)*43758.5453);}
 void main(){
  float i=float(gl_InstanceID);vec3 size=vec3(18.,11.,18.);
  bool snow=fall.x>2.5;
  float speed=snow?.95+.5*h(i+.7):8.6+2.*h(i+.7);
  vec3 p=vec3(h(i),h(i+.31),h(i+.57))*size;
  vec3 v=vec3(fall.y,-speed,fall.z);
  p+=v*time;if(snow)p+=vec3(sin(time*1.3+i),0.,cos(time*1.1+i*2.))*.35;
  p=mod(p-eye+size*.5,size)-size*.5+eye;at=p;
  vec3 d=p-eye;float z=dot(d,forward);
  vec3 dir=normalize(v),side=normalize(cross(dir,normalize(d)));
  vec3 w=snow?p+(rightAxis*corner.x+upAxis*corner.y)*(.012+.012*h(i+.9)):p+side*corner.x*(.0022+.0011*z)+dir*corner.y*.19;
  d=w-eye;z=dot(d,forward);q=corner;
  fade=smoothstep(.3,1.3,z)*(1.-smoothstep(size.x*.32,size.x*.5,length(d)));
  gl_Position=vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00012-.12,z);
 }`;
const glslDrop = `precision highp sampler2DArray;
 uniform sampler2DArray topView;uniform mat3 cascades[4];uniform vec3 centres[4];uniform vec4 reach;
 uniform vec3 fogColor,lightColor;uniform vec4 fall;in vec2 q;in float fade;in vec3 at;out vec4 color;
 void main(){
  vec3 p=.5+.5*cascades[3]*(vec3(at.x,centres[3].y,at.z)-centres[3]);
  if(centres[3].y+(.5-textureLod(topView,vec3(p.xy,3.),0.).r)*2.*reach.w>at.y+.1)discard;
  float a=fall.x>2.5?smoothstep(1.,.1,length(q)):(1.-q.x*q.x)*smoothstep(1.,.3,abs(q.y));
  color=vec4(fogColor*(fall.x>2.5?1.5:1.25)+lightColor*.02,a*fade*(fall.x>2.5?.85:.30));
 }`;

// Matas de hierba en los terrenos sin edificar: una instancia por mata, siete hojas cada una.
const glslGrass = `${glslCommon}
 precision highp sampler2DArrayShadow;
 layout(location=0) in vec3 blade;layout(location=1) in vec4 tuft;
 uniform sampler2DArrayShadow shadow;uniform sampler2D noise;
 uniform vec3 eye,rightAxis,upAxis,forward,light;uniform vec2 scale;uniform float time,gale;
 uniform mat3 cascades[4];uniform vec3 centres[4];
 out float tip;out vec3 at;out float lit;out float kind;out vec3 way;
 void main(){
  float h=hash12(tuft.xz*7.1),n=blade.z,a=n*2.4+h*6.28;kind=h;
  float tall=tuft.w*(.62+.55*fract(n*.37+h)),wide=.012+.010*h;tip=blade.y;
  vec2 dir=vec2(cos(a),sin(a));
  vec3 p=tuft.xyz+vec3(dir.x,0.,dir.y)*(.03+.09*fract(n*.61+h));
  float wave=sin(time*1.9+tuft.x*.55+tuft.z*.4)*.5+sin(time*3.7+tuft.x*1.7)*.22;
  vec2 lean=dir*(.24+.3*fract(n*.83+h*3.))+vec2(.8,.5)*wave*(.18+.5*gale);
  p.xz+=lean*tip*tip*tall;p.y+=tall*tip*(1.-.18*tip);
  p+=vec3(-dir.y,0.,dir.x)*blade.x*wide*(1.-tip*.85);
  vec3 d=p-eye;float z=dot(d,forward);at=p;way=normalize(vec3(dir.x*.5,1.,dir.y*.5));
  int k=length(d.xz)<reachNear?0:1;
  vec3 s=.5+.5*cascades[k]*(tuft.xyz+vec3(0.,tall*.6,0.)-centres[k]);
  lit=any(greaterThan(abs(s-.5),vec3(.49)))?1.:texture(shadow,vec4(s.xy,float(k),s.z-.0006));
  gl_Position=vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00012-.12,z);
 }`.replace("reachNear", "8.");
const glslBlade = `${glslCommon}
 uniform sampler2D ambientSky,noise;uniform vec3 eye,light,lightColor,fogColor;uniform vec4 weather,surfaceState;uniform float ambientScale;
 in float tip,lit,kind;in vec3 at,way;out vec4 color;
 void main(){
  float dry=smoothstep(.35,.72,texture(noise,at.xz*.05).r+.3*(kind-.5));
  vec3 base=mix(vec3(.095,.125,.032),vec3(.22,.18,.075),dry)*(.62+.85*tip);
  base=mix(base,vec3(.75,.8,.86),surfaceState.y*smoothstep(.35,.9,tip)*.8);
  vec3 V=normalize(eye-at);float d=length(eye-at);
  vec3 c=base*textureLod(ambientSky,toEquirect(way),5.).rgb*ambientScale*(.45+.55*tip);
  c+=base/PI*lightColor*lit*(max(dot(way,light),0.)*.8+.55*pow(max(dot(-V,light),0.),3.)*tip);
  vec3 far=textureLod(ambientSky,toEquirect(normalize(vec3(-V.x,.05,-V.z))),2.5).rgb;
  c=mix(c,mix(far,fogColor,weather.z),1.-exp(-d*(.00105+weather.z*weather.z*.055)));
  color=vec4(c,1.);
 }`;

const glslShade = `${glslCommon}
 uniform sampler2D depth;uniform vec2 scale;uniform float reachAO;in vec2 uv;out vec4 color;
 float far(vec2 p){float d=textureLod(depth,p,0.).r*2.-1.;return .12/max(1.00012-d,1e-6);}
 // Siempre en el centro de un punto del búfer: a media resolución la muestra caería justo entre dos y saldrían rayas.
 vec3 place(vec2 p){vec2 n=vec2(textureSize(depth,0));p=(floor(p*n+.001)+.5)/n;float z=far(p);return vec3((p*2.-1.)/scale*z,z);}
 void main(){
  vec2 t=1./vec2(textureSize(depth,0)),o=(floor(uv/t+.001)+.5)*t;
  vec3 P=place(o);if(P.z>90.){color=vec4(1.,P.z,0.,1.);return;}
  vec3 r=place(o+vec2(t.x,0.))-P,l=P-place(o-vec2(t.x,0.)),u=place(o+vec2(0.,t.y))-P,d=P-place(o-vec2(0.,t.y));
  vec3 a=abs(r.z)<abs(l.z)?r:l,b=abs(u.z)<abs(d.z)?u:d;vec3 N=normalize(cross(b,a));if(N.z>0.)N=-N;
  float turn=interleaved(gl_FragCoord.xy)*6.2831853,sum=0.,R=reachAO;
  vec2 radius=min(scale*.5*R/P.z,vec2(.16));
  const int n=14;
  for(int i=0;i<n;i++){
   float f=(float(i)+.5)/float(n),an=turn+float(i)*2.39996;
   vec3 q=place(o+vec2(cos(an),sin(an))*radius*f)-P;
   float dd=dot(q,q),v=dot(q,N)/sqrt(dd+1e-5);
   sum+=max(v-.09,0.)*(1.-smoothstep(R*R*.35,R*R*1.6,dd));
  }
  color=vec4(clamp(1.-sum/float(n)*2.6,0.,1.),P.z,0.,1.);
 }`;
const glslShadeBlur = `uniform sampler2D source;uniform vec2 axis;in vec2 uv;out vec4 color;
 void main(){vec4 c=textureLod(source,uv,0.);float s=c.r*2.,w=2.;
 for(int i=-3;i<4;i++){if(i==0)continue;vec4 q=textureLod(source,uv+axis*float(i),0.);float k=max(0.,1.-abs(q.g-c.g)/(c.g*.03+.03))*(1.-abs(float(i))*.2);s+=q.r*k;w+=k;}
 color=vec4(s/w,c.g,0.,1.);}`;
const glslDown = `uniform sampler2D source;uniform float first;in vec2 uv;out vec4 color;
 vec3 g(vec2 p){vec3 c=textureLod(source,p,0.).rgb;if(first>.5){float l=dot(c,vec3(.25,.6,.15));c=min(c,vec3(24.));c/=1.+l*.10;}return c;}
 void main(){vec2 t=1./vec2(textureSize(source,0));
 vec3 c=g(uv)*.25+(g(uv+t*vec2(-1.,-1.))+g(uv+t*vec2(1.,-1.))+g(uv+t*vec2(-1.,1.))+g(uv+t))*.125
 +(g(uv+t*vec2(-2.,0.))+g(uv+t*vec2(2.,0.))+g(uv+t*vec2(0.,2.))+g(uv+t*vec2(0.,-2.)))*.0625;color=vec4(c,1.);}`;
const glslUp = `uniform sampler2D source;uniform float strength;in vec2 uv;out vec4 color;
 void main(){vec2 t=1./vec2(textureSize(source,0));vec3 c=textureLod(source,uv,0.).rgb*4.;
 c+=(textureLod(source,uv+t*vec2(1.,0.),0.).rgb+textureLod(source,uv-t*vec2(1.,0.),0.).rgb+textureLod(source,uv+t*vec2(0.,1.),0.).rgb+textureLod(source,uv-t*vec2(0.,1.),0.).rgb)*2.;
 c+=textureLod(source,uv+t,0.).rgb+textureLod(source,uv-t,0.).rgb+textureLod(source,uv+t*vec2(1.,-1.),0.).rgb+textureLod(source,uv+t*vec2(-1.,1.),0.).rgb;
 color=vec4(c/16.*strength,1.);}`;
const glslFinal = `${glslCommon}
 uniform sampler2D scene,shade,bloom,mean,depth;
 uniform vec3 sunOnScreen,rayColor,grade0;uniform vec4 look;// exposición, saturación, viñeta, grano
 uniform float time,night,halo;in vec2 uv;out vec4 color;
 vec3 agx(vec3 c){
  c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
  c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);
  vec3 x2=c*c,x4=x2*x2;
  c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  // Contraste moderado, próximo al de una fotografía.
  float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.22));c=l+(c-l)*look.y*1.18;
  c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;
  return clamp(c,0.,1.);
 }
 void main(){
  vec3 c=textureLod(scene,uv,0.).rgb;
  float d=textureLod(depth,uv,0.).r;
  float ao=d<.99999?textureLod(shade,uv,0.).r:1.;
  float l=dot(c,vec3(.3,.6,.1)),avg=max(dot(textureLod(mean,vec2(.5),0.).rgb,vec3(.3,.6,.1)),1e-4);
  // Microcontraste de la piedra y la madera. El límite relativo conserva las
  // siluetas contra el cielo y evita contornos brillantes en las farolas.
  if(d<.99999 && l>.001){
    vec2 px=1./vec2(textureSize(scene,0));
    vec3 vecinos=textureLod(scene,uv+vec2(px.x,0.),0.).rgb+textureLod(scene,uv-vec2(px.x,0.),0.).rgb
                +textureLod(scene,uv+vec2(0.,px.y),0.).rgb+textureLod(scene,uv-vec2(0.,px.y),0.).rgb;
    float delta=(l-.25*dot(vecinos,vec3(.3,.6,.1)))/(l+.015*avg);
    c*=1.+clamp(.24*delta,-.09,.09)*(1.-smoothstep(.3,1.,abs(delta)))*(1.-night*.6);
  }
  c*=mix(ao*ao,ao,smoothstep(avg*.6,avg*4.,l));
  c=mix(c,textureLod(bloom,uv,0.).rgb*.24,halo);
  if(sunOnScreen.z>.001){
   vec2 q=uv,s=(sunOnScreen.xy-uv)/26.;float r=0.,w=1.,j=interleaved(gl_FragCoord.xy);q+=s*j;
   for(int i=0;i<24;i++){r+=step(.99999,textureLod(depth,q,0.).r)*w;w*=.955;q+=s;}
   vec2 o=(sunOnScreen.xy-uv)*vec2(1.5,1.);
   c+=rayColor*r*.0085*sunOnScreen.z*exp(-dot(o,o)*2.1);
  }
  // La exposición sigue a la luz media como lo haría la vista, sin igualar noche y día.
  float e=look.x*mix(.56,.42,night)/pow(avg+.012*(1.-night)+.0045,mix(.80,.52,night));
  c=agx(c*e*grade0);
  c*=1.-look.z*smoothstep(.35,1.05,length((uv-.5)*vec2(1.12,1.)));
  c+=(hash12(gl_FragCoord.xy+fract(time)*61.)-.5)*look.w;
  color=vec4(c,1.);
 }`;
