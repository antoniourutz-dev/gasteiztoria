// The software rasterizer remains available if a GPU is absent and for weather particles,
// light sources at night and rooms. Both paths consume the same scene in metres.
const sunTextures = new Map();
let sunPass = null,
  lightMode = 0,
  glDisabled = false;
function keepSurface(id, c) {
  if (glDisabled) return;
  if (sunPass?.upload) sunPass.upload(id, c);
  else sunTextures.set(id, c);
}
const lightSwitch = $("lightMode");
try {
  lightMode = clamp(Math.round(Number(localStorage.getItem("gt-light-v1")) || 0), 0, 2);
} catch {}
if (new URLSearchParams(location.search).get("luz") === "pbr") lightMode = 1;
function lightCaption() {
  const text = glDisabled ? "Clásica · sin GPU" : ["Automática", "Física · PBR", "Clásica"][lightMode];
  if (text !== lightSwitch.textContent) lightSwitch.textContent = text;
  lightSwitch.disabled = glDisabled;
  lightSwitch.title =
    "La luz física se aplica al exterior diurno con sol, nubes y niebla. Con lluvia, nieve o luces nocturnas se usa el motor clásico.";
}
lightCaption();
lightSwitch.onclick = () => {
  lightMode = (lightMode + 1) % 3;
  try {
    localStorage.setItem("gt-light-v1", lightMode);
  } catch {}
  lightCaption();
  need = true;
};
function sunFrame(cam, w, h, f) {
  const active = !(
    inside ||
    env.weather === 2 ||
    env.weather === 3 ||
    env.hour < 7.15 ||
    env.hour > 19.87 ||
    glDisabled ||
    lightMode === 2
  );
  if (active) {
    try {
      if (!sunPass || (sunPass.deferred && lightMode === 1)) sunPass = createSunPass(sunPass?.context);
      if (lightMode === 1 || !sunPass.software) {
        const c = sunPass.draw(cam, w, h, f);
        if (cvs.dataset.light !== "pbr") cvs.dataset.light = "pbr";
        return c;
      }
    } catch (error) {
      glDisabled = true;
      sunPass = null;
      sunTextures.clear();
      lightCaption();
      console.warn("Luz clásica", error.message);
    }
  }
  if (cvs.dataset.light !== "classic") cvs.dataset.light = "classic";
  return null;
}
function createSunPass(existing) {
  const canvas = existing?.canvas || document.createElement("canvas");
  const g =
    existing ||
    canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: true,
      powerPreference: "high-performance",
    });
  if (!g) throw Error("WebGL 2");
  const debug = g.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!debug &&
    /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  if (software && lightMode !== 1) return { software, deferred: true, context: g };
  const size = coarse || software ? 256 : 512,
    shadowSize = coarse || software ? 1024 : 2048;
  function link(vs, fs) {
    const p = g.createProgram();
    for (const [type, src] of [
      [g.VERTEX_SHADER, vs],
      [g.FRAGMENT_SHADER, fs],
    ]) {
      const shader = g.createShader(type);
      g.shaderSource(shader, "#version 300 es\nprecision highp float; precision highp int;\n" + src);
      g.compileShader(shader);
      if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(shader));
      g.attachShader(p, shader);
      g.deleteShader(shader);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    return p;
  }
  const worldVS = `
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 coord;
 layout(location=2) in uint packedColor;
 uniform vec3 eye, rightAxis, upAxis, forward;
 uniform vec2 scale;
 uniform mat3 sun;
 uniform vec3 centre;
 uniform bool depthOnly;
 out vec2 uv;
 out vec3 pos;
 flat out int id;
 flat out vec3 tint;
 void main(){
  pos=point;uv=coord;id=int(packedColor>>24);
  tint=vec3((packedColor>>16)&255u,(packedColor>>8)&255u,packedColor&255u)/255.;
  vec3 d=point-eye;
  float z=dot(d,forward);
  gl_Position=depthOnly?vec4(sun*(point-centre),1.):
   vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00034-.09,z);
 }`;
  const shader = link(
    worldVS,
    `
 precision highp sampler2DArray;
 precision highp sampler2DShadow;
 uniform sampler2DArray albedo;
 uniform sampler2DShadow shadow;
 uniform vec3 eye,centre,light;
 uniform mat3 sun;
 uniform float clouds,gold,haze;
 uniform vec4 contacts[9];
 uniform int contactCount;
 in vec2 uv;
 in vec3 pos;
 flat in vec3 tint;
 flat in int id;
 out vec4 pixel;
 const float pi=3.14159265;
 float visible(vec3 N){
    vec3 p=.5+.5*sun*(pos+N*.021-centre);
    float fade=smoothstep(.417,.50,max(abs(p.x-.5),abs(p.y-.5)));
    if(fade>=1.)return .85;
    p.z-=.00017+.00036*(1.-clamp(dot(N,light),0.,1.));
    float t=.83/float(textureSize(shadow,0).x);
    float lit=0.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)
     lit+=texture(shadow,p+vec3(float(x)*t,float(y)*t,0.));
    return mix(lit/9.,.85,fade);
 }
 float smith(float x,float k){return x/(x*(1.-k)+k);}
 vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
  bool mineral=id>0&&id<23, skin=id>=49&&id<=54, glass=id>=40&&id<=43;
  vec4 tex=texture(albedo,vec3(uv,float(id)));
  if(id==44&&tex.a<.42)discard;
  vec3 base=tint;
  if(mineral||id>=24&&id<=44||id>=49&&id<=69||id>=70)
     base*=tex.rgb*(mineral?1.39:skin?1.16:id==62?1.52:1.13);
  base=pow(clamp(base,vec3(.008),vec3(.97)),vec3(2.2));
  vec3 dp=dFdx(pos),dq=dFdy(pos);
  vec3 N=normalize(cross(dp,dq));
  vec3 V=normalize(eye-pos),H=normalize(light+V);
  float distanceToEye=length(eye-pos);
  float shadowing=visible(N);
  // Surface-gradient bump in world units. Mip selection suppresses subpixel detail.
  float amplitude=(id==16||id==19||id==20)?.009:(id==6||id==17||id==18)?.013:.042;
  float height=tex.a*amplitude;
  float du=dFdx(height),dv=dFdy(height);
  if(mineral){
    vec3 a=cross(dq,N),b=cross(N,dp);
    float det=dot(dp,a);
    vec3 slope=(du*a+dv*b)*sign(det)/max(abs(det),1e-10);
    N=normalize(N-slope*(1.-smoothstep(8.,34.,distanceToEye)));
    base*=.80+.35*tex.a;
  }
  float rough=glass?.21:skin?.58:mineral?clamp(.88-tex.a*.28,.49,.95):.81;
  float nv=max(dot(N,V),.01),nl=max(dot(N,light),0.),nh=max(dot(N,H),.0),vh=max(dot(V,H),.0);
  // Cook–Torrance BRDF. GGX distribution, Smith masking, dielectric Schlick Fresnel.
  float a2=rough*rough*rough*rough;
  float d=nh*nh*(a2-1.)+1., D=a2/(pi*d*d);
  float k=(rough+1.)*(rough+1.)*.125;
  float F=.04+.96*pow(1.-vh,5.);
  float spec=D*smith(nv,k)*smith(nl,k)*F/max(4.*nl*nv,.001);
  vec3 direct=((1.-F)*base/pi+spec)*nl*shadowing*(1.-clouds);
  vec3 sunlight=mix(vec3(3.65,3.43,3.08),vec3(3.84,2.52,1.58),gold);
  vec3 hemi=mix(vec3(.31,.245,.204),vec3(.51,.632,.805),N.y*.5+.5);
  vec3 color=direct*sunlight + base*(hemi+.21*clouds);
  if(glass)color+=vec3(.16,.23,.31)*(.15+.65*pow(1.-nv,3.));
  if(skin)color+=base*vec3(.18,.10,.079);
  if(N.y>.23&&distanceToEye<21.){
    float occ=0.;
    for(int i=0;i<9;i++){
      if(i>=contactCount)break;
      vec3 offset=pos-contacts[i].xyz;
      float rr=dot(offset.xz,offset.xz);
      float ao=i<2?exp(-rr*62.)+.28*exp(-rr*7.):exp(-rr*6.2);
      occ+=contacts[i].w*ao*(1.-smoothstep(.06,.32,abs(offset.y)));
    }
    color*=1.-min(.73,occ);
  }
  color=mix(color,vec3(.85,.839,.79),1.-exp(-distanceToEye*(.00125+haze*.022)));
  pixel=vec4(pow(film(color),vec3(1./2.2)),1.);
 }`,
  );
  const shadowProgram = link(
    worldVS,
    `precision highp sampler2DArray;
 uniform sampler2DArray albedo; in vec2 uv;flat in int id;
 void main(){if(id==44&&texture(albedo,vec3(uv,44.)).a<.45)discard;}`,
  );
  const skyProgram = link(
    `out vec2 p;
 void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,.999999,1.);}`,
    `uniform vec3 rightAxis,upAxis,forward;
 uniform vec2 scale;uniform sampler2D sky; uniform float clouds,gold; in vec2 p;out vec4 color;
 void main(){vec3 v=normalize(forward+rightAxis*p.x/scale.x+upAxis*p.y/scale.y);
 vec3 c=texture(sky,vec2(.5+atan(v.x,-v.z)*.15915494,.5-asin(v.y)*.31830989)).rgb;
 color=vec4(mix(c*vec3(1.11,1.09,1.15-gold*.18),vec3(.74,.768,.79),clouds*.82),1.);}`,
  );
  const tex = g.createTexture(),
    sky = g.createTexture(),
    shadow = g.createTexture();
  const bank = g.TEXTURE_2D_ARRAY,
    flat = g.TEXTURE_2D;
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(bank, tex);
  g.texStorage3D(bank, Math.log2(size) + 1, g.RGBA8, size, size, 72);
  g.texParameteri(bank, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  const aniso = g.getExtension("EXT_texture_filter_anisotropic");
  if (aniso && !software)
    g.texParameterf(
      bank,
      aniso.TEXTURE_MAX_ANISOTROPY_EXT,
      min(4, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
    );
  let mip = false;
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = size;
  const c = tmp.getContext("2d", { willReadFrequently: true });
  function uploadLayer(id, img) {
    if (id === -1) {
      g.activeTexture(g.TEXTURE1);
      g.bindTexture(flat, sky);
      g.texImage2D(flat, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, img);
      g.generateMipmap(flat);
      return;
    }
    c.clearRect(0, 0, size, size);
    c.drawImage(img, 0, 0, size, size);
    const bytes = c.getImageData(0, 0, size, size).data;
    if (id > 0 && id <= 22) {
      // Relative heights from the existing diffuse photograph, never survey measurements.
      for (let i = 0; i < bytes.length; i += 4)
        bytes[i + 3] = clamp(
          (bytes[i] * 0.26 + bytes[i + 1] * 0.65 + bytes[i + 2] * 0.09 - 104) * 1.76 + 113,
          0,
          255,
        );
    }
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(bank, tex);
    g.texSubImage3D(bank, 0, 0, 0, id, size, size, 1, g.RGBA, g.UNSIGNED_BYTE, bytes);
    mip = true;
  }
  for (const [id, img] of sunTextures) uploadLayer(id, img);
  sunTextures.clear();
  g.activeTexture(g.TEXTURE2);
  g.bindTexture(flat, shadow);
  g.texStorage2D(flat, 1, g.DEPTH_COMPONENT24, shadowSize, shadowSize);
  g.texParameteri(flat, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
  g.texParameteri(flat, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
  for (const key of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(flat, key, g.LINEAR);
  const fb = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, fb);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, flat, shadow, 0);
  g.drawBuffers([g.NONE]);
  g.readBuffer(g.NONE);
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE || g.getError())
    throw Error("Memoria de texturas");
  const staticVBO = g.createBuffer(),
    peopleVBO = g.createBuffer();
  let revision = -1,
    tmpVerts = new Float32Array(0),
    tmpInts;
  function packet(buffer, a, b, dynamic) {
    const count = (b - a) * 18;
    if (tmpVerts.length < count) {
      tmpVerts = new Float32Array(count);
      tmpInts = new Uint32Array(tmpVerts.buffer);
    }
    let o = 0;
    for (let i = a * 17; i < b * 17; i += 17) {
      const info = buf[i + 15] | (buf[i + 16] << 24);
      for (let j = i; j < i + 15; j += 5) {
        tmpVerts[o++] = arr[j];
        tmpVerts[o++] = arr[j + 1];
        tmpVerts[o++] = arr[j + 2];
        tmpVerts[o++] = arr[j + 3];
        tmpVerts[o++] = arr[j + 4];
        tmpInts[o++] = info;
      }
    }
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    if (count)
      g.bufferData(g.ARRAY_BUFFER, tmpVerts, dynamic ? g.STREAM_DRAW : g.STATIC_DRAW, 0, count);
  }
  const loc = (p, name) => g.getUniformLocation(p, name);
  function draw(cam, w, h, f) {
    if (g.isContextLost()) throw Error("Contexto interrumpido");
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (mip) {
      g.activeTexture(g.TEXTURE0);
      g.generateMipmap(bank);
      mip = false;
    }
    if (revision !== staticVersion) {
      packet(staticVBO, 0, solid, false);
      revision = staticVersion;
    }
    const end = ptr / 17;
    packet(peopleVBO, solid, end, true);
    const a = cam.a,
      b = cam.p;
    const eye = [cam.x, grade(cam.x, cam.z) + (cam.y || 1.64), cam.z];
    const q = ((env.hour - 7) * PI) / 13,
      cloud = env.weather === 0 ? 0 : env.strength * 0.9;
    const v = [cos(q), max(0.26, sin(q) * 1.52), 0.15 + 0.73 * sin(q)];
    const len = hypot(...v),
      [x, y, z] = v.map((n) => n / len),
      m = hypot(x, z);
    const radius = 32;
    const matrix = [
      z / (m * radius),
      (-x * y) / (m * radius),
      -x / 114,
      0,
      m / radius,
      -y / 114,
      -x / (m * radius),
      (-y * z) / (m * radius),
      -z / 114,
    ];
    function view(p) {
      g.uniform3f(loc(p, "rightAxis"), cos(a), 0, sin(a));
      g.uniform3f(loc(p, "upAxis"), -sin(a) * sin(b), cos(b), cos(a) * sin(b));
      g.uniform3f(loc(p, "forward"), sin(a) * cos(b), sin(b), -cos(a) * cos(b));
      g.uniform2f(loc(p, "scale"), (2 * f) / w, (2 * f) / h);
      g.uniform1f(loc(p, "clouds"), cloud);
      g.uniform1f(loc(p, "gold"), fraction(1 - abs(sin(q) - 0.09) * 1.69));
    }
    function geometry(p, depth) {
      g.useProgram(p);
      g.uniform1i(loc(p, "depthOnly"), Number(depth));
      g.uniform1i(loc(p, "albedo"), 0);
      g.uniform3f(loc(p, "centre"), baseX, grade(baseX, baseZ) + 4, baseZ);
      g.uniformMatrix3fv(loc(p, "sun"), false, matrix);
      if (!depth) {
        view(p);
        const anchors = [];
        for (let i = 0; i < 2; i++) {
          const foot = cam.body && !rideType ? contactFeet[i] : null;
          if (foot)
            anchors.push(
              foot[0],
              pavementAt(foot[0], foot[1]),
              foot[1],
              foot[2] * 0.49 * (1 - fraction(player.air * 3)),
            );
          else anchors.push(0, 0, 0, 0);
        }
        if (cam.body && cam.actor)
          anchors.push(cam.actor.x, pavementAt(cam.actor.x, cam.actor.z), cam.actor.z, 0.22);
        anchors.push(...closePedestrians);
        g.uniform1i(loc(p, "contactCount"), anchors.length / 4);
        g.uniform4fv(loc(p, "contacts[0]"), anchors);
        g.uniform1i(loc(p, "shadow"), 2);
        g.uniform3fv(loc(p, "eye"), eye);
        g.uniform3f(loc(p, "light"), x, y, z);
        g.uniform1f(loc(p, "haze"), env.weather === 4 ? env.strength : 0);
      }
      for (const i of [0, 1, 2]) g.enableVertexAttribArray(i);
      for (const [buffer, n] of [
        [staticVBO, solid],
        [peopleVBO, end - solid],
      ]) {
        if (n === 0) continue;
        g.bindBuffer(g.ARRAY_BUFFER, buffer);
        g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0);
        g.vertexAttribPointer(1, 2, g.FLOAT, false, 24, 12);
        g.vertexAttribIPointer(2, 1, g.UNSIGNED_INT, 24, 20);
        g.drawArrays(g.TRIANGLES, 0, n * 3);
      }
    }
    g.enable(g.DEPTH_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.viewport(0, 0, shadowSize, shadowSize);
    g.clear(g.DEPTH_BUFFER_BIT);
    geometry(shadowProgram, true);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, w, h);
    g.clear(g.DEPTH_BUFFER_BIT | g.COLOR_BUFFER_BIT);
    geometry(shader, false);
    g.useProgram(skyProgram);
    view(skyProgram);
    g.uniform1i(loc(skyProgram, "sky"), 1);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (g.getError()) throw Error("Error WebGL");
    return canvas;
  }
  return { draw, upload: uploadLayer, software };
}
