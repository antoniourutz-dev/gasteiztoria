/* A compact two-sided mesh renderer. World coordinates in metres, Y up.
   One vertex format and sun map for both the hardware and software paths. */
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)), PI=Math.PI, sin=Math.sin,cos=Math.cos,
      mix=(a,b,t)=>a+(b-a)*t, SZ=1536, RES=2.58, AX=1.09, AZ=-.73, TEXT=2048;
function cameraAt(pos,yaw,pitch,fov,w,h,offset=0){
  const [x,y,z]=pos,R=[cos(yaw),0,-sin(yaw)],U=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],F=[-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)];
  const scale=h*.5/Math.tan(fov*.5),cy=h*.5+offset;
  function project(p){
    let a=p[0]-x,b=p[1]-y,c=p[2]-z,d=a*F[0]+b*F[1]+c*F[2];
    return [w*.5+(a*R[0]+c*R[2])*scale/d,cy-(a*U[0]+b*U[1]+c*U[2])*scale/d,d]
  }
  return {x,y,z,R,U,F,w,h,cy,scale,project}
}
// A second, projected copy of the players stays on the grass. Use the
// exact pitch UVs even where boots pass over a chalk line. The buffer
// tail is only drawn at runtime, never part of the exported mesh.
function setShadows(m){
  if(!m.dirtyFigures&&m.illumination===weather)return;
  const start=m.actors[0]?.first??m.walkers[0].first,end=m.actors.at(-1)?.end??start;
  const a=m.v,angle=[1,.49,.135][weather],intensity=[.60,.79,.78][weather];
  const ax=angle*AX,az=angle*AZ;
  let j=m.count;
  for(let i=start;i<end;i+=8){
    const y=a[i+1]-.12,x=a[i]+ax*y,z=a[i+2]+az*y;
    a[j++]=x;a[j++]=.123;a[j++]=z;
    a[j++]=1011.98+17.31*x;a[j++]=674.435+17.31*z;
    a[j++]=235*intensity;a[j++]=248*intensity;a[j++]=255*intensity
  }
  const earth=m.year<=1930?[184,164,129]:[194,183,162];
  for(let i=m.walkers[0].first;i<m.count;i+=8){
    const y=a[i+1]-.02,x=a[i]+ax*y,z=a[i+2]+az*y;
    a[j++]=x;a[j++]=.025;a[j++]=z;
    a[j++]=tagUV(6,x/grain[6]);a[j++]=z/grain[6];
    a[j++]=earth[0]*intensity;a[j++]=earth[1]*intensity;a[j++]=earth[2]*intensity
  }
  m.illumination=weather;m.dirtyFigures=[start,j]
}
function bakeShadow(m){
  // Orthographic raster of the highest surface along each sun ray.
  let d=m.sun=new Float32Array(SZ*SZ);d.fill(-50);
  let a=m.v;
  const first=m.actors[0]?.first,last=m.actors.at(-1)?.end;
  for(let i=0;i<m.walkers[0].first;i+=24){
    if(i===first)i=last;
    if(i>=m.count)break;
    const index=materialOf(a[i+3]),alpha=index===8||index===9;
    if(index===10||index===21||index===15||index===16)continue;
    const ha=a[i+1],hb=a[i+9],hc=a[i+17];if(ha<.14&&hb<.14&&hc<.14)continue;
    let x=(a[i]+AX*ha)*RES+SZ/2,y=(a[i+2]+95+AZ*ha)*RES+SZ/2,
        u=(a[i+8]+AX*hb)*RES+SZ/2,v=(a[i+10]+95+AZ*hb)*RES+SZ/2,
        p=(a[i+16]+AX*hc)*RES+SZ/2,q=(a[i+18]+95+AZ*hc)*RES+SZ/2;
    let det=(u-x)*(q-y)-(v-y)*(p-x); if(Math.abs(det)<.01)continue;
    let l=Math.max(0,Math.ceil(Math.min(x,u,p))),r=Math.min(SZ-1,Math.floor(Math.max(x,u,p))),
    t=Math.max(0,Math.ceil(Math.min(y,v,q))),b=Math.min(SZ-1,Math.floor(Math.max(y,v,q)));
    if(l>r||t>b)continue;
    const du=(q-y)/det,eu=(x-p)/det,dv=(y-v)/det,ev=(u-x)/det;
    for(let j=t;j<=b;j++){
      let m1=(l-x)*du+(j-y)*eu,m2=(l-x)*dv+(j-y)*ev,k=j*SZ+l;
      for(let f=l;f<=r;f++,k++,m1+=du,m2+=dv)if(m1>=0&&m2>=0&&m1+m2<=1){
        if(alpha&&pixels[index]){
          let u=unpackUV(index,a[i+3]+(a[i+11]-a[i+3])*m1+(a[i+19]-a[i+3])*m2);
          let v=a[i+4]+(a[i+12]-a[i+4])*m1+(a[i+20]-a[i+4])*m2;
          if((pixels[index][(Math.floor(512*u)&511)+512*(Math.floor(512*v)&511)]>>>24)<116)continue
        }
        let e=ha+(hb-ha)*m1+(hc-ha)*m2;if(e>d[k])d[k]=e
      }
    }
  }
}
// The grass is anchored to metre coordinates, so it remains stable when
// walking. Only build the tufts within a few metres of an eye-level camera.
// The painted pitch underneath supplies the colour at every blade root.
function mapaCesped(m,q){
  let c=m.atlas;
  if(q<1){c=document.createElement('canvas');c.width=2020*q;c.height=1344*q;c.getContext('2d').drawImage(m.atlas,0,0,2020,1344,0,0,c.width,c.height)}
  return {q,map:new Uint32Array(c.getContext('2d').getImageData(0,0,2020*q,1344*q).data.buffer)}
}
function sward(cam,m){
  if(m.year===1922||!cam.near||cam.y>3.7||Math.abs(cam.x)>58||Math.abs(cam.z)>39)return null;
  const X=Math.round(cam.x*1.6)/1.6,Z=Math.round(cam.z*1.6)/1.6;
  let cache=m.tufts;
  if(cache&&cache.x===X&&cache.z===Z)return cache;
  if(!cache){
    const q=m.pradera||mapaCesped(m,1);
    cache=m.tufts={data:new Float32Array(24*40200),...q}
  }
  cache.x=X;cache.z=Z;
  const {map:grass,q}=cache,W=2020*q,a=cache.data,old=m.year<1974,open=m.year<1998;
  const span=5.1,step=.056;
  let n=0;
  for(let ix=Math.floor((X-span)/step);ix<=(X+span)/step;ix++){
    const u=ix*step;if(Math.abs(u)>55)continue;
    for(let iz=Math.floor((Z-span)/step);iz<=(Z+span)/step;iz++){
      const v=iz*step;if(Math.abs(v)>35.02)continue;
      let d2=(u-X)**2+(v-Z)**2;
      if(d2>25.4)continue;
      let code=Math.imul(ix,135007631)^Math.imul(iz,76554713);
      code=Math.imul(code^code>>>16,0x45d9f3b);
      const h=(code>>>20)/4096;
      if(h<d2*.025)continue;
      const x=u+((code>>>12)&255)*.000216,z=v+(code&255)*.000216;
      const p=grass[((1011.98+17.31*x)*q|0)+((674.435+17.31*z)*q|0)*W];
      const chalk=(p&255)>196;
      const height=(old?.067:open?.049:.036)*(.51+.76*h)*Math.min(1,(25.4-d2)*.094);
      if(height<.005)continue;
      const t=((code>>>8)&255)*.02454;
      const bend=(old?.42:.31)*height*(Math.floor(x/5.25)%2===0?1:-1);
      const dx=cos(t)*.0057,dz=sin(t)*.0057;
      const lum=(.79+(code&63)*.006)*(m.year===2026?1.12:1)*(chalk?1.17:1);
      let r=(p&255)*lum,b=(p>>>16&255)*lum,g=(p>>>8&255)*lum;
      function blade(x,z,w,d,x1,z1,k){
        a[n++]=x-w;a[n++]=.1195;a[n++]=z-d;a[n++]=-1;a[n++]=-1;
        a[n++]=r*k;a[n++]=g*k;a[n++]=b*k;
        a[n++]=x+w;a[n++]=.1195;a[n++]=z+d;a[n++]=-1;a[n++]=-1;
        a[n++]=r*k;a[n++]=g*k;a[n++]=b*k;
        a[n++]=x+x1;a[n++]=.12+height*k;a[n++]=z+z1;a[n++]=-1;a[n++]=-1;
        a[n++]=r*1.11;a[n++]=g*1.13;a[n++]=b*1.06
      }
      blade(x,z,dx,dz,bend+dz,dx*1.72,.962);
      if(code&8)blade(x+.012,z-.006,-dz,dx,bend-2*dz,-dx,.834)
    }
  }
  cache.size=n;cache.newData=true;return cache
}
function makeGL(canvas){
  let g=canvas.getContext('webgl2',{alpha:true,antialias:!TACTIL,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!g)return;
  const prog=g.createProgram();
  function shader(t,s){
    let a=g.createShader(t);g.shaderSource(a,s);g.compileShader(a);
    if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a));
    g.attachShader(prog,a);
  }
  shader(g.VERTEX_SHADER,`#version 300 es
    precision highp float;
    layout(location=0) in vec3 p;
    layout(location=1) in vec2 uv;
    layout(location=2) in vec3 col;
    uniform vec3 eye,rt,up,forward,lens;
    uniform float frontClip,clock;
    out vec3 tint,wp;
    out vec2 tex;flat out float slot;
    void main(){
      vec3 pos=p;
      slot=uv.x< -1024.?floor(-uv.x/1024.):0.;
      if(clock>0.){
        if(slot==21.||slot==8.||slot==9.||slot==10.){
          float bend=slot==21.?(.055*max(0.,p.y-.1)):(slot==10.?.013:.081);
          float gust=sin(dot(p.xz,vec2(.73,.204))-clock*1.78)+.43*sin(p.z*1.89-clock*3.4);
          pos.xz+=bend*gust*vec2(1.,.32)*(1.-smoothstep(.06,1.,uv.y));
        }
        if(slot==0.&&uv.x>1024.&&uv.y>1800.){
          float shift=.018*sin(clock*1.85+1.3*p.x+.47*p.z);
          pos.y+=shift;pos.x+=shift*.83;
        }
      }
      vec3 a=pos-eye;float d=dot(a,forward);
      gl_Position=vec4(dot(a,rt)*lens.x,dot(a,up)*lens.y+d*lens.z,d+frontClip*(d/15000.-1.),d);
      tint=col/255.;tex=slot>0.?vec2(-uv.x-slot*1024.-512.,uv.y):uv/2048.;wp=p;
    }`);
  shader(g.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    precision highp sampler2D;
    in vec3 tint,wp;
    in vec2 tex; flat in float slot;
    uniform highp sampler2DArray surfaces;
    uniform float overcast,walking,night,clock;
    uniform vec3 eye;
    uniform sampler2D paint,shade,aerial;
    uniform float current,terrain;
    out vec4 c;
    void main(){
      vec3 clr=tint;
      float dist=length(eye-wp);
      if(slot>0.){
        vec4 t=texture(surfaces,vec3(tex,slot-1.));
        if(t.a<.32)discard;
        clr*=t.rgb*((slot>=8.&&slot<=10.||slot==21.)?1.:1.51);
      }else if(tex.x>0.){
        vec4 t=texture(paint,tex);if(t.a<.36)discard;clr*=t.rgb;
        if(wp.y<.15&&tex.y<.654&&tex.x<.986&&abs(wp.z)<38.6&&abs(wp.x)<58.1){
          vec3 blades=texture(surfaces,vec3(wp.xz*.454,12.)).rgb;
          if(current>.5){
            vec3 fibre=texture(surfaces,vec3((wp.xz*mat2(.91,.42,-.42,.91))*1.29,12.)).rgb;
            float mottling=texture(surfaces,vec3(wp.xz*.067,0.)).g;
            blades=mix(blades,fibre*1.04,.36)*clamp(.895+.16*mottling,.91,1.1);
          }
          clr*=mix(vec3(1.),blades*1.51,.94);
        }else if(wp.y<.01&&tex.y>.66){
          vec3 ground=texture(surfaces,vec3(wp.xz*.271,clr.g>clr.r?0.:5.)).rgb;
          clr*=ground*1.49;
        }
      }
      if((abs(wp.y-.247)<.0008||abs(wp.y-.219)<.0008)&&slot==0.&&tint.b>.8&&tint.r<.52){
        float crease=sin(wp.x*6.6+wp.z*8.9+clock*1.12)+.52*cos(13.9*wp.z-1.6*clock+wp.x*4.);
        float ripple=cos(17.7*wp.x-11.3*wp.z+clock*1.41+crease);
        vec3 n=normalize(vec3(.047*crease,1.,.092*ripple));
        vec3 e=normalize(eye-wp);
        float fres=.055+.68*pow(1.-clamp(dot(n,e),0.,1.),4.);
        vec3 sky=mix(vec3(.45,.695,.84),vec3(.69,.78,.825),overcast);
        float spark=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-1.09,1.,.73)))),64.);
        clr=mix(clr*vec3(.67,.89,.97),sky,fres)+(.039*ripple+.034*crease)+spark*.84*(1.-overcast);
      }
      if(night>.5){
        vec2 side=abs(wp.xz);
        float edge=max(side.x-54.,side.y-35.);
        float bowl=smoothstep(-1.,26.,edge);
        float brightness=clamp(1.05-.89*bowl-.022*wp.y,.102,1.);
        float field=1.-smoothstep(-2.,5.,edge);
        float light=brightness*.74+.14+.12*field;
        if(wp.y<.2)light+=field*.065*(cos(wp.z*.146)+cos(wp.x*.108));
        if(wp.y>14.&&wp.y<30.&&clr.r>.68&&clr.g>.68&&abs(edge)<11.&&slot==0.&&(clr.r>clr.b*1.065||(current>.5&&abs(side.y-37.34)<.11&&wp.y>17.35)))light=1.84;
        if(slot==18.)light+=.27;
        if(edge<5.&&wp.y<1.42&&tex.y>.655&&tex.x>.49)light+=.37;
        if(wp.y>2.&&edge>26.)light*=.68;
        if(slot==15.||slot==16.)light+=.185;
        clr*=mix(vec3(.64,.77,1.12),vec3(.99,1.083,1.10),brightness)*light;
        float mist=clamp((dist-20.)*.001,0.,.51);
        c=vec4(mix(clr,vec3(.095,.137,.219),mist),1.);
        return;
      }
      vec2 px=(wp.xz+vec2(0.,95.)+wp.y*vec2(${AX},${AZ}))*${RES}+vec2(${SZ/2}.0);
      vec2 f=fract(px);ivec2 i=ivec2(floor(px));
      float b=wp.y+((slot==3.||slot==4.||slot==12.)?.49:.19);
      float o=1.-mix(mix(step(b,texelFetch(shade,i,0).r),step(b,texelFetch(shade,i+ivec2(1,0),0).r),f.x),
                     mix(step(b,texelFetch(shade,i+ivec2(0,1),0).r),step(b,texelFetch(shade,i+ivec2(1,1),0).r),f.x),f.y);
      vec3 sun=mix(vec3(1.10,1.02,.92),vec3(.945,.965,1.02),overcast);
      vec3 sh=mix(vec3(.52,.595,.72),vec3(.745,.797,.85),overcast);
      vec3 light=mix(sh,sun,o);
      float depth=walking*clamp((dist-8.)*.00121,0.,.59);
      vec3 haze=mix(vec3(.90,.892,.797),vec3(.783,.855,.914),overcast);
      clr=clr*light;
      if(current>.5){
        if(terrain>.5 && wp.y==0. && tex.y>.659){
          // ETRS89 crop of 640 x 540 m. +x points west, +z north.
          vec2 pos=(vec2(307.28,159.71)+vec2(-.9928*wp.x+.1197*wp.z,-.1197*wp.x-.9928*wp.z))/vec2(640.,540.);
          vec2 edge=min(pos,1.-pos);
          float amt=smoothstep(.002,.04,min(edge.x,edge.y))*smoothstep(44.,135.,eye.y);
          vec3 survey=texture(aerial,clamp(pos,0.,1.)).rgb;
          clr=mix(clr,survey*(.94+.14*o),amt*.89);
        }
        if(walking>.5){
          vec2 side=abs(wp.xz);
          float inset=max(side.x-56.,side.y-37.);
          if(side.x<83.&&side.y<64.){
            // Diffuse bounce from the pitch and reduced skylight at the
            // rear of the terraces, with a tighter shadow at deck edges.
            float recess=smoothstep(.5,26.,inset)*(1.-smoothstep(14.,17.8,wp.y));
            clr*=1.-recess*(.25-.09*overcast);
            if(wp.y<.14)clr*=1.-.33*smoothstep(-1.32,.82,inset);
            if(wp.y<3.1&&wp.z< -35.35&&wp.z> -40.&&side.x<1.78){
              float mouth=clamp((wp.z+39.9)/4.3,0.,1.);
              clr*=.51+.61*mouth;
              clr+=vec3(.01,.019,.042)*mouth;
            }
            if(slot==15.||slot==16.)clr+=vec3(.028,.052,.079)*(1.-.53*recess);
            if(wp.y<.14&&inset<0.&&tex.y<.654&&tex.x>0.){
              clr*=vec3(1.055,1.12,1.012);
              clr+=vec3(.022,.035,.01)*o;
            }
            if(wp.y>16.&&inset>2.&&slot==0.)clr*=.925;
          }
          depth*=.61;
          vec3 ray=normalize(wp-eye);
          float glint=pow(max(0.,dot(ray,normalize(vec3(-1.09,1.,.73)))),12.);
          clr+=glint*vec3(.09,.073,.048)*(1.-overcast);
          clr=clamp((clr-.41)*1.063+.415,0.,1.);
        }
      }
      c=vec4(mix(clr,haze,depth),1.);
    }`);
  g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
  g.useProgram(prog);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clearColor(0,0,0,0);
  const an=g.getExtension('EXT_texture_filter_anisotropic');
  const un=n=>g.getUniformLocation(prog,n);
  const three=(n,v)=>g.uniform3fv(un(n),v);
  function tex(k,data){
    g.activeTexture(g.TEXTURE0+k);
    let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    if(k===0){
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,data);g.generateMipmap(g.TEXTURE_2D);
      if(an)g.texParameterf(g.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    }else{
      g.texImage2D(g.TEXTURE_2D,0,g.R32F,SZ,SZ,0,g.RED,g.FLOAT,data);
      for(let key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.NEAREST);
    }
    return t;
  }
  g.uniform1i(un('paint'),0);g.uniform1i(un('shade'),1);
  let texSet,geoTexture;
  g.uniform1i(un('aerial'),3);
  function survey(m){
    if(m.year===2026&&basePhoto&&!geoTexture){
      g.activeTexture(g.TEXTURE3);
      geoTexture=g.createTexture();g.bindTexture(g.TEXTURE_2D,geoTexture);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,basePhoto);g.generateMipmap(g.TEXTURE_2D);
      for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
    }
    g.uniform1f(un('current'),Number(m.year===2026));
    g.uniform1f(un('terrain'),Number(!!geoTexture))
  }
  function bind(m){
    if(!texSet){
      texSet=g.createTexture();g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D_ARRAY,texSet);
      g.texStorage3D(g.TEXTURE_2D_ARRAY,10,g.RGBA8,512,512,finishes.length-1);
      for(let j=1;j<finishes.length;j++)g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,j-1,512,512,1,g.RGBA,g.UNSIGNED_BYTE,films[j]);
      g.generateMipmap(g.TEXTURE_2D_ARRAY);
      g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
      if(an)g.texParameterf(g.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
      g.uniform1i(un('surfaces'),2);
    }
    if(!m.gpu){
      let b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,m.v,g.STATIC_DRAW);
      m.gpu={b,t:tex(0,m.atlas),s:tex(1,m.sun)};
    }
    let {b,t,s}=m.gpu;g.bindBuffer(g.ARRAY_BUFFER,b);
    if(m.dirtyFigures){
      const [first,end]=m.dirtyFigures;
      g.bufferSubData(g.ARRAY_BUFFER,first*4,m.v,first,end-first);
      m.dirtyFigures=null
    }
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,s);
    for(let [k,len,off] of [[0,3,0],[1,2,12],[2,3,20]]){
      g.enableVertexAttribArray(k);g.vertexAttribPointer(k,len,g.FLOAT,false,32,off)
    }
  }
  return {
    free(m){if(m.gpu){if(m.gpu.patch)g.deleteBuffer(m.gpu.patch);g.deleteBuffer(m.gpu.b);g.deleteTexture(m.gpu.t);g.deleteTexture(m.gpu.s);delete m.gpu}},
    render(cam,parts){
      const {x,y,z,R,U,F,scale,w,h,cy}=cam;
      g.uniform1f(un('clock'),sceneTime);g.uniform1f(un('night'),Number(weather===2));g.uniform1f(un('overcast'),Number(weather===1));g.uniform1f(un('walking'),Number(cam.near||false));
      g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
      g.uniform1f(un('frontClip'),Math.hypot(x,y,z)>3000?1000:Math.hypot(x,y,z)>480?35:Math.abs(y)>55?6:.22);three('eye',[x,y,z]);three('rt',R);three('up',U);three('forward',F);three('lens',[scale*2/w,scale*2/h,1-2*cy/h]);
      g.enable(g.SCISSOR_TEST);
      for(let [m,l,r] of parts){
        setShadows(m);bind(m);survey(m);g.scissor(l,0,r-l,h);g.drawArrays(g.TRIANGLES,0,m.v.length/8);
        const grass=sward(cam,m);
        if(grass&&grass.size){
          if(!m.gpu.patch){
            m.gpu.patch=g.createBuffer();
            g.bindBuffer(g.ARRAY_BUFFER,m.gpu.patch);
            g.bufferData(g.ARRAY_BUFFER,grass.data.byteLength,g.DYNAMIC_DRAW);
            grass.newData=true
          }else g.bindBuffer(g.ARRAY_BUFFER,m.gpu.patch);
          if(grass.newData){
            g.bufferSubData(g.ARRAY_BUFFER,0,grass.data,0,grass.size);grass.newData=false
          }
          for(let [k,len,off] of [[0,3,0],[1,2,12],[2,3,20]])g.vertexAttribPointer(k,len,g.FLOAT,false,32,off);
          g.drawArrays(g.TRIANGLES,0,grass.size/8)
        }
      }
    }
  }
}
// Consecutive triangles in the static model usually belong to the same
// bench, tree or building. Reject entire off-camera groups before clipping.
// Dynamic range bounds are never reused for players or pedestrians.
const blockStep=24*72;
function staticBounds(m){
  const A=m.v,limit=m.actors[0]?.first??m.walkers[0].first;
  const n=Math.floor(limit/blockStep),table=new Float32Array(4*n);
  for(let k=0;k<n;k++){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=k*blockStep;i<(k+1)*blockStep;i+=8){
      x0=Math.min(x0,A[i]);x1=Math.max(x1,A[i]);
      y0=Math.min(y0,A[i+1]);y1=Math.max(y1,A[i+1]);
      z0=Math.min(z0,A[i+2]);z1=Math.max(z1,A[i+2])
    }
    const i=k*4;
    table[i]=(x0+x1)/2;table[i+1]=(y0+y1)/2;table[i+2]=(z0+z1)/2;
    table[i+3]=.5*Math.hypot(x1-x0,y1-y0,z1-z0)+.035
  }
  return table
}
function makeCPU(canvas){
  let ctx=canvas.getContext('2d'),img,depth,color,aerialMap,plate=null;
  // Only reduce the pitch part of the atlas. This retains continuous
  // markings when an oblique pixel covers several decimetres of lawn.
  function mipmaps(m){
    let out=m.lawn=[m.map],w=TEXT;
    for(let n=1;n<6;n++){
      const src=out[n-1],d=w/2,dst=new Uint32Array(d*d);
      for(let j=0;j<d*.663;j++)for(let i=0;i<d;i++){
        let o=2*(j*w+i),a=src[o],b=src[o+1],e=src[o+w],f=src[o+w+1];
        const rb=((a&16711935)+(b&16711935)+(e&16711935)+(f&16711935)+131074)>>>2;
        const g=((a&65280)+(b&65280)+(e&65280)+(f&65280)+512)>>>2;
        dst[j*d+i]=0xff000000|(rb&16711935)|(g&65280)
      }
      w=d;out.push(dst)
    }
  }
  function draw(cam,m,L,H){
    const {x,y,z,R,U,F,w,h,cy,scale}=cam,sm=m.sun;let A=m.v;
    if(!m.map){const a=m.atlas.getContext('2d').getImageData(0,0,TEXT,TEXT);m.map=new Uint32Array(a.data.buffer)}
    let map=m.map;
    const now=m.year===2026,geo=now&&basePhoto&&cam.y>50;
    if(geo&&!aerialMap){
      const c=document.createElement('canvas');c.width=1920;c.height=1620;
      const g=c.getContext('2d');g.drawImage(basePhoto,0,0,1920,1620);
      aerialMap=new Uint32Array(g.getImageData(0,0,1920,1620).data.buffer)
    }
    if(!m.lawn)mipmaps(m);
    const step=17.31/(scale*Math.max(1.05,Math.abs(y-.12)));
    const ao=clamp((y-50)/100,0,1)*.84;
    const P=new Float64Array(9*8),C=new Float64Array(9*8);
    let red,green,blue,texture,slot,tile,mask,detail,water;
    const near=!!cam.near,
      sunR=weather?.945:1.1,sunG=weather?.965:1.02,sunB=weather?1.02:.92,
      shR=weather?.20:.58,shG=weather?.168:.425,shB=weather?.17:.2;
    const skyR=weather?200:229,skyG=weather?218:227,skyB=weather?233:203;
    function triangle(i,j,k){
      if(P[i+1]>P[j+1]){let tmp=i;i=j;j=tmp}
      if(P[i+1]>P[k+1]){let tmp=i;i=k;k=tmp}
      if(P[j+1]>P[k+1]){let tmp=k;k=j;j=tmp}
      let xa=P[i],ya=P[i+1],xb=P[j],yb=P[j+1],xc=P[k],yc=P[k+1];
      let top=Math.max(Math.ceil(ya),0),btm=Math.min(Math.ceil(yc),h);
      if(top>=btm||Math.max(xa,xb,xc)<L||Math.min(xa,xb,xc)>=H)return;
      let X1=xb-xa,X2=xc-xa,Y1=yb-ya,Y2=yc-ya,det=X1*Y2-X2*Y1;
      if(Math.abs(det)<.008)return;
      const du=Y2/det,dv=-Y1/det,eu=-X2/det,ev=X1/det;
      const da=P[i+2],ua=P[i+3],va=P[i+4],sa=P[i+5],ta=P[i+6],ha=P[i+7];
      let db=P[j+2]-da,ub=P[j+3]-ua,vb=P[j+4]-va,sb=P[j+5]-sa,tb=P[j+6]-ta,hb=P[j+7]-ha;
      let dc=P[k+2]-da,uc=P[k+3]-ua,vc=P[k+4]-va,sc=P[k+5]-sa,tc=P[k+6]-ta,hc=P[k+7]-ha;
      const dd=du*db+dv*dc,dx=du*ub+dv*uc,dy=du*vb+dv*vc,ds=du*sb+dv*sc,dt=du*tb+dv*tc,dh=du*hb+dv*hc;
      let ab=X1/Y1,ac=X2/Y2,bc=(xc-xb)/(yc-yb);
      for(let row=top;row<btm;row++){
        const f=row-ya,r1=xa+f*ac,r2=row<yb?xa+ab*f:xb+bc*(row-yb);
        let left=Math.max(L,Math.ceil(Math.min(r1,r2))),end=Math.min(H,Math.ceil(Math.max(r1,r2)));
        if(left>=end)continue;
        let a=(left-xa)*du+f*eu,b=(left-xa)*dv+f*ev,q=da+db*a+dc*b,
            u=ua+ub*a+uc*b,v=va+vb*a+vc*b,s=sa+sb*a+sc*b,t=ta+tb*a+tc*b,mh=ha+hb*a+hc*b;
        let n=row*w+left;
        for(let l=left;l<end;l++,q+=dd,u+=dx,v+=dy,s+=ds,t+=dt,mh+=dh,n++){
          if(depth[n]>q)continue;

          let iz=1/q,ss=s*iz,tt=t*iz,sx=ss|0,sy=tt|0,a0=sy*SZ+sx,yy=mh*iz+((slot===3||slot===4||slot===12)?.49:.19);
          let fs=ss-sx,ft=tt-sy,shade=((sm[a0]>yy?1-fs:0)+(sm[a0+1]>yy?fs:0))*(1-ft)+((sm[a0+SZ]>yy?1-fs:0)+(sm[a0+SZ+1]>yy?fs:0))*ft;
          let r=red,g=green,bv=blue;
          if(tile){
            const uu=unpackUV(slot,u*iz),vv=v*iz;
            const tx=tile[(Math.floor(512*uu)&511)+512*(Math.floor(512*vv)&511)];
            if((tx>>>24)<85)continue;
            const mix=mask?1/255:1/168;
            r*=(tx&255)*mix;g*=((tx>>8)&255)*mix;bv*=((tx>>16)&255)*mix
          }else if(texture){
            let cc;
            if(detail===1){
              const d=iz*iz*step;
              let level=d<2?0:d<6?1:d<16?2:d<37?3:d<89?4:5;
              const a=u*iz,b=v*iz;
              cc=m.lawn[level][(b>>level)*(TEXT>>level)+(a>>level)];
              if(level>0&&d>8){
                // Keep the longitudinal lines sharp at shallow grazing angles.
                let q=map[(b|0)*TEXT+(a|0)];
                let ax=(a-1011.98)/17.31;
                if((Math.abs(ax)<.12||Math.abs(Math.abs(ax)-52.5)<.12)&&Math.abs(b-674.435)<588.55)cc=q
              }
            }else cc=map[((v*iz)|0)*TEXT+((u*iz)|0)];
            if((cc>>>24)<92)continue;
            r*=(cc&255)/255;g*=((cc>>8)&255)/255;bv*=((cc>>16)&255)/255;
          }
          if(detail&&iz<160){
            let fac=detail===1?.454:.271,xx=(ss-SZ*.5)/RES-AX*(yy-.19),zz=(tt-SZ*.5)/RES-95-AZ*(yy-.19);
            const d=pixels[detail===1?13:g>r?1:6];
            if(d){
              let m=d[(Math.floor(xx*fac*512)&511)+512*(Math.floor(zz*fac*512)&511)];
              let factor=1+(((m>>8)&255)-167)*.0053*Math.min(1,21/iz);
              r*=factor;g*=factor;bv*=factor
            }
          }
          if(water){
            const ay=mh*iz;
            const tx=(ss-SZ*.5)/RES-AX*ay,tz=(tt-SZ*.5)/RES-95-AZ*ay;
            const t=typeof sceneTime==="undefined"?0:sceneTime;
            const wave=sin(tx*6.6+tz*8.9+t*1.12)+.52*cos(tz*13.9+tx*4-t*1.6);
            const ripple=cos(17.7*tx-11.3*tz+t*1.41+wave);
            const light=wave*9+ripple*10,reflect=.055+.68*clamp(1-(y-ay)/iz+.09*ripple,0,1)**4;
            r=mix(r*.67,weather?176:114,reflect)+light;
            g=mix(g*.89,weather?199:177,reflect)+light;
            bv=mix(bv*.97,214,reflect)+light
          }
          depth[n]=q;
          let fog=near?Math.min(.59,Math.max(0,(iz-8)*(now?.00074:.00121))):0;
          if(weather===2){
            const ay=mh*iz;
            const ax=Math.abs((ss-SZ*.5)/RES-AX*ay),az=Math.abs((tt-SZ*.5)/RES-95-AZ*ay);
            let edge=Math.max(ax-54,az-35),k=clamp((edge+1)/27,0,1);
            k=k*k*(3-2*k);
            const intensity=clamp(1.05-.89*k-.022*ay,.102,1);
            let light=.74*intensity+.14+.12*clamp((5-edge)/7,0,1);
            if(ay<.2&&edge<0)light+=.061*(cos(az*.146)+cos(ax*.108));
            if(ay>14&&ay<30&&r>170&&g>170&&Math.abs(edge)<11&&!slot&&(r>bv*1.065||now&&Math.abs(az-37.34)<.11&&ay>17.35))light=1.84;
            if(slot===18)light+=.27;
            if(edge<5&&ay<1.42&&v*iz>1340&&u*iz>1010)light+=.37;
            if(ay>2&&edge>26)light*=.68;
            if(slot===15||slot===16)light+=.185;
            fog=clamp((iz-20)*.001,0,.51);
            r=r*light*(.64+.35*intensity)*(1-fog)+24*fog;
            g=g*light*(.77+.313*intensity)*(1-fog)+35*fog;
            bv=bv*light*(1.12-.02*intensity)*(1-fog)+56*fog;
          }else{
          r=r*(sunR-shR*shade)*(1-fog)+skyR*fog;
          g=g*(sunG-shG*shade)*(1-fog)+skyG*fog;
          bv=bv*(sunB-shB*shade)*(1-fog)+skyB*fog;
          }
          if(now&&detail===1){r*=1.108;g*=1.179;bv*=1.013}
          if(geo&&detail===2){
            const xx=(ss-SZ*.5)/RES,zz=(tt-SZ*.5)/RES-95;
            const u=3*(307.28-.9928*xx+.1197*zz),v=3*(159.71-.1197*xx-.9928*zz);
            if(u>0&&v>0&&u<1920&&v<1620){
              const c=aerialMap[(v|0)*1920+(u|0)],t=ao*Math.min(1,Math.min(u,v,1920-u,1620-v)/50),q=t*(1.07-.14*shade);
              r=r*(1-t)+(c&255)*q;g=g*(1-t)+((c>>8)&255)*q;bv=bv*(1-t)+((c>>16)&255)*q
            }
          }
          color[n]=0xff000000|Math.min(255,r)|Math.min(255,g)<<8|Math.min(255,bv)<<16;
        }
      }
    }
    // A tripod view is geometrically invariant except for the players.
    const reuse=(m.posed||m.strolling)&&L===0&&H===w;
    const start=reuse?(m.strolling?m.walkers[0].first:m.actors[0].first):0,end=reuse?(m.strolling?m.count:m.actors.at(-1).end):0;
    const key=reuse?[m.year,m.roof,...F,...R,x,y,z,w,h,cy,scale,weather,start].join('/'):null;
    const hit=key&&plate&&plate.key===key;
    if(hit){color.set(plate.color);depth.set(plate.depth)}
    else if(!reuse)plate=null;
    const blocks=m.boxes??=staticBounds(m);
    const horizontal=(w/2+2)/scale,vertical=(Math.max(cy,h-cy)+2)/scale;
    const hx=Math.hypot(1,horizontal),hy=Math.hypot(1,vertical);
    const lastBlock=blocks.length*blockStep/4;
    const renderRange=(start,end)=>{
    const limit=A===m.v?lastBlock:0;
    for(let i=start;i<end;i+=24){
      if(i<limit&&i%blockStep===0){
        const j=4*(i/blockStep),X=blocks[j]-x,Y=blocks[j+1]-y,Z=blocks[j+2]-z,r=blocks[j+3];
        const d=F[0]*X+F[1]*Y+F[2]*Z;
        if(d+r<0||Math.abs(R[0]*X+R[2]*Z)>d*horizontal+hx*r||
           Math.abs(U[0]*X+U[1]*Y+U[2]*Z)>d*vertical+hy*r){
          i+=blockStep-24;continue
        }
      }
      let inside=0;
      for(let p=0;p<24;p+=8){
        const ax=A[i+p]-x,ay=A[i+p+1]-y,az=A[i+p+2]-z;
        const d=F[0]*ax+F[1]*ay+F[2]*az;
        if(d>=.09)inside++;
        C[p]=R[0]*ax+R[2]*az;C[p+1]=U[0]*ax+U[1]*ay+U[2]*az;C[p+2]=d;
        C[p+3]=A[i+p+3];C[p+4]=A[i+p+4];
        C[p+5]=(A[i+p]+AX*A[i+p+1])*RES+SZ/2;C[p+6]=(A[i+p+2]+95+AZ*A[i+p+1])*RES+SZ/2;C[p+7]=A[i+p+1]
      }
      if(!inside)continue;
      let from=0,to=24;
      if(inside<3){
        from=to=24;
        for(let p=0;p<24;p+=8){
          let last=(p+16)%24,b=C[last+2],a=C[p+2];
          if((a>=.09)!=(b>=.09)){
            const f=(.09-b)/(a-b);
            for(let u=0;u<8;u++)C[to++]=C[last+u]+f*(C[p+u]-C[last+u]);
          }
          if(a>=.09)for(let u=0;u<8;u++)C[to++]=C[p+u];
        }
      }
      for(let t=from;t<to;t+=8){
        const q=1/C[t+2];
        P[t]=w*.5+C[t]*q*scale;P[t+1]=cy-C[t+1]*q*scale;P[t+2]=q;
        for(let u=3;u<8;u++)P[t+u]=C[t+u]*q;
      }
      red=A[i+5];green=A[i+6];blue=A[i+7];texture=A[i+3]>0;
      slot=materialOf(A[i+3]);tile=pixels[slot];mask=slot>=8&&slot<=10||slot===21;
      water=blue>204&&red<133&&slot===0&&
        (Math.abs(A[i+1]-.247)<.0008||Math.abs(A[i+1]-.219)<.0008);
      detail=texture&&A[i+1]<.14&&A[i+9]<.14&&A[i+17]<.14?(A[i+1]===0?2:1):0;
      if(now&&near&&Math.abs(A[i])<83&&Math.abs(A[i+2])<64&&A[i+1]<16){
        const inset=Math.max(Math.abs(A[i])-56,Math.abs(A[i+2])-37);
        let f=1-.21*clamp(inset/25,0,1);
        if(slot===15||slot===16)f*=1.13;
        if(slot===19)f*=.54+.6*clamp((A[i+2]+39.9)/4.3,0,1);
        red*=f;green*=f;blue*=f
      }
      triangle(from,from+8,from+16);if(to-from>24)triangle(from,from+16,from+24);
    }
    };
    function details(){
      const grass=sward(cam,m);
      if(grass&&grass.size){A=grass.data;renderRange(0,grass.size);A=m.v}
    }
    if(!hit){
      if(reuse){
        renderRange(0,start);renderRange(end,m.count);details();
        if(!plate||plate.color.length!==color.length)plate={color:new Uint32Array(color.length),depth:new Float32Array(depth.length)};
        plate.key=key;plate.color.set(color);plate.depth.set(depth)
      }else {renderRange(0,m.count);details()}
    }
    if(reuse)renderRange(start,end);
    if(m.count<m.v.length){
      setShadows(m);renderRange(m.count,m.v.length);m.dirtyFigures=null
    }
  }
  return {soft:true,free(){plate=null},render(cam,parts){
    const {w,h}=cam;
    if(!img||img.width!==w||img.height!==h){img=ctx.createImageData(w,h);color=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h)}
    depth.fill(0);color.fill(0);
    for(let [m,l,r] of parts)draw(cam,m,l,r);
    ctx.putImageData(img,0,0)
  }}
}

