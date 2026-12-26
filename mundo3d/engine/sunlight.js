// Motor de luz del paseo. Usa la misma escena en metros que el motor clásico en WebAssembly,
// que sigue disponible para equipos sin tarjeta gráfica.
let sunPass = null,
  lightMode = 0,
  glDisabled = false;
const lightQuery = new URLSearchParams(location.search);
function keepSurface(id, img) {
  if (!glDisabled) sunPass?.upload?.(id, img);
}
const lightSwitch = $("lightMode");
try {
  lightMode = clamp(Math.round(Number(localStorage.getItem("gt-light-v1")) || 0), 0, 2);
} catch {}
if (lightQuery.get("luz") === "pbr") lightMode = 1;
function lightCaption() {
  const text = glDisabled ? "Clásica · sin GPU" : ["Automática", "Realista", "Clásica"][lightMode];
  if (text !== lightSwitch.textContent) lightSwitch.textContent = text;
  lightSwitch.disabled = glDisabled;
  lightSwitch.title =
    "La luz realista calcula cielo, sombras, lluvia y faroles con la tarjeta gráfica. La clásica funciona en cualquier equipo.";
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
// Prepara el motor gráfico la primera vez y dice si se puede usar en este momento.
function gpuReady() {
  if (glDisabled || lightMode === 2) return false;
  try {
    if (!sunPass || (sunPass.deferred && lightMode === 1)) sunPass = createSunPass(sunPass?.context);
    return !sunPass.deferred;
  } catch (error) {
    dropLight(error);
    return false;
  }
}
function dropLight(error) {
  glDisabled = true;
  sunPass = null;
  lightCaption();
  console.warn("Luz clásica", error.message);
}
function sunFrame(cam, w, h, f, time = 0) {
  if (!inside && gpuReady()) {
    try {
      const c = sunPass.draw(cam, w, h, f, time);
      if (cvs.dataset.light !== "pbr") cvs.dataset.light = "pbr";
      return c;
    } catch (error) {
      dropLight(error);
      if (bakePending) setClimate(time, true);
    }
  }
  if (cvs.dataset.light !== "classic") cvs.dataset.light = "classic";
  return null;
}
// Ruido repetible para nubes, manchas y charcos.
function lightNoise(size = 256) {
  const out = new Uint8Array(size * size * 4);
  const layer = (periods, salt) => {
    const v = new Float32Array(size * size);
    let amp = 1;
    for (const p of periods) {
      const g = new Float32Array(p * p);
      let s = (salt * 7919 + p * 104729) >>> 0;
      for (let i = 0; i < g.length; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        g[i] = s / 4294967296;
      }
      for (let y = 0, i = 0; y < size; y++) {
        const fy = (y / size) * p,
          y0 = floor(fy),
          ty = fy - y0,
          sy = ty * ty * (3 - 2 * ty),
          a = y0 * p,
          b = ((y0 + 1) % p) * p;
        for (let x = 0; x < size; x++, i++) {
          const fx = (x / size) * p,
            x0 = floor(fx),
            tx = fx - x0,
            sx = tx * tx * (3 - 2 * tx),
            x1 = (x0 + 1) % p;
          const top = g[a + x0] + (g[a + x1] - g[a + x0]) * sx,
            low = g[b + x0] + (g[b + x1] - g[b + x0]) * sx;
          v[i] += amp * (top + (low - top) * sy);
        }
      }
      amp *= 0.54;
    }
    let mean = 0,
      dev = 0;
    for (const n of v) mean += n;
    mean /= v.length;
    for (const n of v) dev += (n - mean) ** 2;
    dev = sqrt(dev / v.length);
    return v.map((n) => clamp(0.5 + ((n - mean) / dev) * 0.18, 0, 1));
  };
  const channels = [
    layer([5, 10, 20, 40, 80], 3),
    layer([9, 18, 36, 72, 128], 11),
    layer([32, 64, 128], 23),
    layer([128, 256], 41),
  ];
  for (let i = 0; i < size * size; i++)
    for (let k = 0; k < 4; k++) out[i * 4 + k] = channels[k][i] * 255;
  return out;
}
// Color del sol tras atravesar la atmósfera, con los mismos coeficientes que el cielo.
function sunTransmittance(y, turbid) {
  const beta = [5.8e-6, 13.5e-6, 33.1e-6],
    R = 6360e3,
    n = 24;
  const b = (R + 520) * y,
    L = -b + sqrt(b * b - (R + 520) ** 2 + 6420e3 ** 2);
  let r = 0,
    m = 0;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) ** 2 * L,
      dt = ((2 * (i + 0.5)) / n / n) * L;
    const h = max(0, sqrt((R + 520) ** 2 + 2 * b * t + t * t) - R);
    r += Math.exp(-h / 7994) * dt;
    m += Math.exp(-h / 1200) * dt;
  }
  return beta.map((k) => Math.exp(-(k * r + 21e-6 * turbid * 1.1 * m)));
}
function createSunPass(existing) {
  const canvas = existing?.canvas || document.createElement("canvas");
  const g =
    existing ||
    canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
    });
  if (!g) throw Error("WebGL 2");
  const debug = g.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!debug &&
    /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  if (software && lightMode !== 1) return { software, deferred: true, context: g };
  if (!g.getExtension("EXT_color_buffer_float") && !g.getExtension("EXT_color_buffer_half_float"))
    throw Error("Sin color de alto rango");
  g.getExtension("OES_texture_float_linear");
  const wish = lightQuery.get("calidad");
  const light = wish === "baja" || (coarse && wish !== "alta");
  const size = light ? 256 : 512,
    shadowSize = light ? 1024 : 2048,
    samples = min(
      wish === "prueba" ? 0 : light ? 2 : 4,
      g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES)?.[0] || 0,
    );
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
    const u = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) {
      const { name, type } = g.getActiveUniform(p, i);
      u[name.replace("[0]", "")] = [g.getUniformLocation(p, name), type];
    }
    return { p, u };
  }
  function use({ p, u }, values) {
    g.useProgram(p);
    for (const key in values) {
      if (!u[key]) continue;
      const [at, type] = u[key],
        v = values[key];
      if (type === g.FLOAT) g.uniform1f(at, v);
      else if (type === g.FLOAT_VEC2) g.uniform2fv(at, v);
      else if (type === g.FLOAT_VEC3) g.uniform3fv(at, v);
      else if (type === g.FLOAT_VEC4) g.uniform4fv(at, v);
      else if (type === g.FLOAT_MAT3) g.uniformMatrix3fv(at, false, v);
      else g.uniform1i(at, v);
    }
  }
  const pass = {
    surface: link(glslVertex, glslSurface),
    depth: link(glslVertex, glslDepth),
    air: link(glslFull, glslAir),
    skyBake: link(glslFull, glslSkyBake),
    skyView: link(glslFull, glslSkyView),
    rain: link(glslRain, glslDrop),
    grass: link(glslGrass, glslBlade),
    shade: link(glslFull, glslShade),
    shadeBlur: link(glslFull, glslShadeBlur),
    down: link(glslFull, glslDown),
    up: link(glslFull, glslUp),
    adapt: link(
      glslFull,
      `uniform sampler2D source,before;uniform float rate;out vec4 color;
       void main(){color=mix(texelFetch(before,ivec2(0),0),textureLod(source,vec2(.5),0.),rate);}`,
    ),
    final: link(glslFull, glslFinal),
  };
  const flat = g.TEXTURE_2D,
    bank = g.TEXTURE_2D_ARRAY;
  const photo = createRealFacades(g, link, light);
  const outskirts = createOutskirts(g, link, light);
  let photoOn = false,
    farOn = false;
  function texture(target, unit, filter, wrap = g.CLAMP_TO_EDGE) {
    const t = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(target, t);
    g.texParameteri(target, g.TEXTURE_MIN_FILTER, filter);
    g.texParameteri(target, g.TEXTURE_MAG_FILTER, filter === g.NEAREST ? g.NEAREST : g.LINEAR);
    g.texParameteri(target, g.TEXTURE_WRAP_S, wrap);
    g.texParameteri(target, g.TEXTURE_WRAP_T, wrap);
    return t;
  }
  const bind = (unit, target, t) => {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(target, t);
  };
  // Unidades fijas: 0 color, 1 relieve, 2 sombras, 3 las mismas sin comparar, 4 cielo, 5 ruido,
  // 6 faroles, 7 suelo, 8 aire, 9 horizonte, 10-15 imagen.
  const levels = Math.log2(size) + 1;
  const albedo = texture(bank, 0, g.LINEAR_MIPMAP_LINEAR, g.REPEAT);
  g.texStorage3D(bank, levels, g.RGBA8, size, size, 72);
  const relief2 = texture(bank, 1, g.LINEAR_MIPMAP_LINEAR, g.REPEAT);
  g.texStorage3D(bank, levels, g.RGBA8, size, size, 23);
  const aniso = g.getExtension("EXT_texture_filter_anisotropic");
  if (aniso)
    for (const t of [albedo, relief2]) {
      bind(0, bank, t);
      g.texParameterf(
        bank,
        aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        min(light ? 4 : 8, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    }
  let mip = false;
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = size;
  const c = tmp.getContext("2d", { willReadFrequently: true });
  function uploadLayer(id, img) {
    if (id === -1) return;
    c.clearRect(0, 0, size, size);
    c.drawImage(img, 0, 0, size, size);
    const bytes = c.getImageData(0, 0, size, size).data;
    if (id > 0 && id <= 22) {
      // Alturas relativas deducidas de la fotografía. No son medidas de campo.
      const h = new Float32Array(size * size);
      for (let i = 0; i < h.length; i++)
        h[i] = clamp(
          ((bytes[i * 4] * 0.26 + bytes[i * 4 + 1] * 0.65 + bytes[i * 4 + 2] * 0.09 - 104) * 1.76 + 113) /
            255,
          0,
          1,
        );
      const n = new Uint8Array(bytes.length),
        k = size - 1,
        force = ((id === 6 || id === 17 || id === 18 ? 2 : id === 16 || id === 19 ? 1.5 : 3.1) * size) / 512;
      for (let y = 0, i = 0; y < size; y++)
        for (let x = 0; x < size; x++, i++) {
          const v = (a, b) => h[((y + b) & k) * size + ((x + a) & k)];
          const dx =
              v(1, 0) * 2 + v(1, 1) + v(1, -1) - v(-1, 0) * 2 - v(-1, 1) - v(-1, -1) + v(3, 0) - v(-3, 0),
            dy =
              v(0, 1) * 2 + v(1, 1) + v(-1, 1) - v(0, -1) * 2 - v(1, -1) - v(-1, -1) + v(0, 3) - v(0, -3);
          const around = (v(4, 0) + v(-4, 0) + v(0, 4) + v(0, -4) + v(8, 3) + v(-8, -3)) / 6;
          n[i * 4] = clamp(127.5 + dx * force * 26, 0, 255);
          n[i * 4 + 1] = clamp(127.5 + dy * force * 26, 0, 255);
          n[i * 4 + 2] = clamp(255 * (1 - max(0, around - h[i]) * 1.9), 60, 255);
          n[i * 4 + 3] = 255;
          bytes[i * 4 + 3] = h[i] * 255;
        }
      bind(1, bank, relief2);
      g.texSubImage3D(bank, 0, 0, 0, id, size, size, 1, g.RGBA, g.UNSIGNED_BYTE, n);
    }
    bind(0, bank, albedo);
    g.texSubImage3D(bank, 0, 0, 0, id, size, size, 1, g.RGBA, g.UNSIGNED_BYTE, bytes);
    mip = true;
  }
  for (const [id, x] of surfaceStore) uploadLayer(id, x.img);

  const shadow = texture(bank, 2, g.NEAREST);
  g.texStorage3D(bank, 1, g.DEPTH_COMPONENT24, shadowSize, shadowSize, 4);
  bind(3, bank, shadow);
  const compare = g.createSampler();
  for (const key of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.samplerParameteri(compare, key, g.LINEAR);
  for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
    g.samplerParameteri(compare, key, g.CLAMP_TO_EDGE);
  g.samplerParameteri(compare, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
  g.samplerParameteri(compare, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
  g.bindSampler(2, compare);
  const shadowFB = [0, 1, 2, 3].map((k) => {
    const fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, shadow, 0, k);
    g.drawBuffers([g.NONE]);
    g.readBuffer(g.NONE);
    return fb;
  });
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE || g.getError())
    throw Error("Memoria de sombras");

  const noise = texture(flat, 5, g.LINEAR_MIPMAP_LINEAR, g.REPEAT);
  g.texImage2D(flat, 0, g.RGBA8, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, lightNoise());
  g.generateMipmap(flat);
  const lampSize = 40;
  const lampTex = texture(flat, 6, g.NEAREST);
  g.texStorage2D(flat, 1, g.RGBA16F, lampSize * 8, lampSize);
  const groundTex = texture(flat, 7, g.LINEAR);
  g.texStorage2D(flat, 1, g.R16F, 333, 366);
  function target(w, h, format, unit, filter = g.LINEAR, wrap = g.CLAMP_TO_EDGE, mips = 1) {
    const t = texture(flat, unit, mips > 1 ? g.LINEAR_MIPMAP_LINEAR : filter, wrap);
    g.texStorage2D(flat, mips, format, w, h);
    const fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, flat, t, 0);
    return { t, fb, w, h };
  }
  const air = target(256, 128, g.RGBA16F, 8),
    ambient = target(128, 64, g.RGBA16F, 4, g.LINEAR, g.CLAMP_TO_EDGE, 7);
  for (const [unit, t] of [
    [8, air.t],
    [4, ambient.t],
  ]) {
    bind(unit, flat, t);
    g.texParameteri(flat, g.TEXTURE_WRAP_S, g.REPEAT);
  }
  const skyline = texture(flat, 9, g.LINEAR);
  g.texParameteri(flat, g.TEXTURE_WRAP_S, g.REPEAT);
  g.texImage2D(flat, 0, g.R8, horizon.length, 1, 0, g.RED, g.UNSIGNED_BYTE, horizon);

  // Las imágenes intermedias cambian con el tamaño de la ventana.
  let frame = null;
  function release(x) {
    if (!x) return;
    g.deleteFramebuffer(x.fb);
    if (x.t) g.deleteTexture(x.t);
    if (x.d) g.deleteTexture(x.d);
  }
  function resize(w, h) {
    if (frame) {
      for (const x of [...frame.pair, frame.shadeA, frame.shadeB, ...frame.bloom]) release(x);
      g.deleteFramebuffer(frame.fb);
      for (const r of frame.rb) g.deleteRenderbuffer(r);
    }
    const pair = [0, 1].map(() => {
      const x = target(w, h, g.RGBA16F, 10);
      x.d = texture(flat, 11, g.NEAREST);
      g.texStorage2D(flat, 1, g.DEPTH_COMPONENT24, w, h);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, flat, x.d, 0);
      return x;
    });
    let fb = null,
      rb = [];
    if (samples) {
      fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      rb = [
        [g.COLOR_ATTACHMENT0, g.RGBA16F],
        [g.DEPTH_ATTACHMENT, g.DEPTH_COMPONENT24],
      ].map(([slot, format]) => {
        const r = g.createRenderbuffer();
        g.bindRenderbuffer(g.RENDERBUFFER, r);
        g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, format, w, h);
        g.framebufferRenderbuffer(g.FRAMEBUFFER, slot, g.RENDERBUFFER, r);
        return r;
      });
    }
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw Error("Memoria de imagen");
    const W = Math.ceil(w / 2),
      H = Math.ceil(h / 2);
    const bloom = [];
    for (let x = W, y = H, i = 0; i < 6 && min(x, y) > 5; i++, x = Math.ceil(x / 2), y = Math.ceil(y / 2))
      bloom.push(target(x, y, g.RGBA16F, 12));
    frame = {
      w,
      h,
      pair,
      fb,
      rb,
      bloom,
      shadeA: target(W, H, g.RGBA16F, 13, g.NEAREST),
      shadeB: target(W, H, g.RGBA16F, 13),
      turn: 0,
      past: null,
    };
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  const mean = [0, 1].map(() => target(1, 1, g.RGBA16F, 14, g.NEAREST));
  let meanTurn = 0,
    meanReady = false,
    meanTime = 0;

  // Geometría: posición, textura, color, normal suave. Bloques con caja para descartar lo no visible.
  const staticVBO = g.createBuffer(),
    peopleVBO = g.createBuffer(),
    empty = g.createVertexArray();
  const chunk = 640;
  let revision = -1,
    chunks = new Float32Array(0),
    tmpVerts = new Float32Array(0),
    tmpInts;
  function vaoFor(buffer) {
    const v = g.createVertexArray();
    g.bindVertexArray(v);
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    for (const i of [0, 1, 2, 3]) g.enableVertexAttribArray(i);
    g.vertexAttribPointer(0, 3, g.FLOAT, false, 28, 0);
    g.vertexAttribPointer(1, 2, g.FLOAT, false, 28, 12);
    g.vertexAttribIPointer(2, 1, g.UNSIGNED_INT, 28, 20);
    g.vertexAttribPointer(3, 4, g.INT_2_10_10_10_REV, true, 28, 24);
    g.bindVertexArray(null);
    return v;
  }
  const staticVAO = vaoFor(staticVBO),
    peopleVAO = vaoFor(peopleVBO);
  function packet(buffer, a, b, dynamic) {
    const count = (b - a) * 21;
    if (tmpVerts.length < count) {
      tmpVerts = new Float32Array(Math.ceil(count * 1.2));
      tmpInts = new Uint32Array(tmpVerts.buffer);
    }
    let o = 0,
      n = a * 3;
    for (let i = a * 17; i < b * 17; i += 17) {
      const info = (buf[i + 15] & 0xffffff) | (buf[i + 16] << 24);
      for (let j = i; j < i + 15; j += 5) {
        tmpVerts[o++] = arr[j];
        tmpVerts[o++] = arr[j + 1];
        tmpVerts[o++] = arr[j + 2];
        tmpVerts[o++] = arr[j + 3];
        tmpVerts[o++] = arr[j + 4];
        tmpInts[o++] = info;
        tmpInts[o++] = bends[n++];
      }
    }
    if (!dynamic) {
      const total = Math.ceil((b - a) / chunk);
      chunks = new Float32Array(total * 6);
      for (let k = 0; k < total; k++) {
        const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (let i = k * chunk * 21, end = min(count, i + chunk * 21); i < end; i += 7)
          for (let q = 0; q < 3; q++) {
            const v = tmpVerts[i + q];
            if (v < B[q]) B[q] = v;
            if (v > B[q + 3]) B[q + 3] = v;
          }
        chunks.set(B, k * 6);
      }
    }
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    if (count)
      g.bufferData(g.ARRAY_BUFFER, tmpVerts, dynamic ? g.STREAM_DRAW : g.STATIC_DRAW, 0, count);
  }
  // Dibuja solo los bloques que pasan la prueba, uniendo los consecutivos.
  function drawStatic(test) {
    g.bindVertexArray(staticVAO);
    const total = chunks.length / 6;
    let from = -1;
    for (let k = 0; k <= total; k++) {
      const on = k < total && test(k * 6);
      if (on && from < 0) from = k;
      if (!on && from >= 0) {
        g.drawArrays(g.TRIANGLES, from * chunk * 3, (min(k * chunk, solid) - from * chunk) * 3);
        from = -1;
      }
    }
  }
  function drawPeople(n, skip = 0) {
    if (n <= skip) return;
    g.bindVertexArray(peopleVAO);
    g.drawArrays(g.TRIANGLES, skip * 3, (n - skip) * 3);
  }
  function lampsNow() {
    const cell = 7,
      ox = baseX - (lampSize * cell) / 2,
      oz = baseZ - (lampSize * cell) / 2;
    const data = new Float32Array(lampSize * lampSize * 32),
      fill = new Uint8Array(lampSize * lampSize);
    const near = bulbList.slice().sort((a, b) => b[3] - a[3]);
    for (const [x, y, z, p] of near) {
      const x0 = max(0, floor((x - 11 - ox) / cell)),
        x1 = min(lampSize - 1, floor((x + 11 - ox) / cell)),
        z0 = max(0, floor((z - 11 - oz) / cell)),
        z1 = min(lampSize - 1, floor((z + 11 - oz) / cell));
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const k = j * lampSize + i,
            d = hypot(ox + (i + 0.5) * cell - x, oz + (j + 0.5) * cell - z);
          if (d > 15) continue;
          if (fill[k] < 8) data.set([x, y, z, p], (k * 8 + fill[k]++) * 4);
          else {
            // Conserva las ocho luces más cercanas de cada celda.
            let far = 0,
              at = -1;
            for (let q = 0; q < 8; q++) {
              const a = (k * 8 + q) * 4,
                e = hypot(ox + (i + 0.5) * cell - data[a], oz + (j + 0.5) * cell - data[a + 2]);
              if (e > far) {
                far = e;
                at = a;
              }
            }
            if (d < far) data.set([x, y, z, p], at);
          }
        }
    }
    bind(6, flat, lampTex);
    g.texSubImage2D(flat, 0, 0, 0, lampSize * 8, lampSize, g.RGBA, g.FLOAT, data);
    return [ox, oz, cell, bulbList.length];
  }
  let groundKey = "",
    lampGrid = [0, 0, 7, 0],
    skyKey = "",
    shadowKey = "",
    sunState = null;
  const cascades = new Float32Array(36),
    centres = new Float32Array(12),
    reach = light ? [9, 34, 130, 64] : [12, 42, 140, 64];
  function groundNow() {
    const key = epoch + "/" + annex();
    if (key === groundKey) return;
    groundKey = key;
    const h = new Float32Array(333 * 366);
    for (let j = 0, i = 0; j < 366; j++)
      for (let k = 0; k < 333; k++) h[i++] = grade(-425.5 + k * 3, -534.5 + j * 3);
    bind(7, flat, groundTex);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
    g.texSubImage2D(flat, 0, 0, 0, 333, 366, g.RED, g.FLOAT, h);
  }
  const norm = (v) => {
    const l = hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  function setCascade(k, L, centre, half, depth) {
    const m = hypot(L[0], L[2]) || 1e-6;
    let r = [L[2] / m, 0, -L[0] / m],
      u;
    if (abs(L[1]) > 0.9999) {
      r = [1, 0, 0];
      u = [0, 0, 1];
    } else u = [(-L[0] * L[1]) / m, m, (-L[2] * L[1]) / m];
    // El centro se ajusta al téxel para que la sombra no tiemble al andar.
    const texel = (2 * half) / shadowSize,
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const a = Math.round(dot(centre, r) / texel) * texel,
      b = Math.round(dot(centre, u) / texel) * texel,
      d = dot(centre, L);
    const C = [0, 1, 2].map((i) => r[i] * a + u[i] * b + L[i] * d);
    cascades.set(
      [
        r[0] / half,
        u[0] / half,
        -L[0] / depth,
        r[1] / half,
        u[1] / half,
        -L[1] / depth,
        r[2] / half,
        u[2] / half,
        -L[2] / depth,
      ],
      k * 9,
    );
    centres.set(C, k * 3);
  }
  function drawCascade(k, people, time, gale) {
    g.bindFramebuffer(g.FRAMEBUFFER, shadowFB[k]);
    g.viewport(0, 0, shadowSize, shadowSize);
    g.clear(g.DEPTH_BUFFER_BIT);
    use(pass.depth, {
      depthOnly: 1,
      albedo: 0,
      cascade: cascades.subarray(k * 9, k * 9 + 9),
      cascadeCentre: centres.subarray(k * 3, k * 3 + 3),
      time,
      gale,
    });
    const M = cascades.subarray(k * 9, k * 9 + 9),
      C = centres.subarray(k * 3, k * 3 + 3);
    drawStatic((i) => {
      const x = (chunks[i] + chunks[i + 3]) / 2 - C[0],
        y = (chunks[i + 1] + chunks[i + 4]) / 2 - C[1],
        z = (chunks[i + 2] + chunks[i + 5]) / 2 - C[2],
        X = (chunks[i + 3] - chunks[i]) / 2,
        Y = (chunks[i + 4] - chunks[i + 1]) / 2,
        Z = (chunks[i + 5] - chunks[i + 2]) / 2;
      for (const j of [0, 1])
        if (
          abs(M[j] * x + M[j + 3] * y + M[j + 6] * z) >
          1 + abs(M[j]) * X + abs(M[j + 3]) * Y + abs(M[j + 6]) * Z
        )
          return false;
      return true;
    });
    if (people) drawPeople(people);
    if (farOn && k) outskirts.depth(use, M, C);
    if (photoOn) {
      use(photo.depth, { photo: 12, depthOnly: 1, cascade: M, cascadeCentre: C });
      photo.draw(photo.depth.u, (n) => {
        const x = n.b[0] - C[0],
          y = n.b[1] - C[1],
          z = n.b[2] - C[2];
        return [0, 1].every(
          (j) =>
            abs(M[j] * x + M[j + 3] * y + M[j + 6] * z) <=
            1 + abs(M[j]) * n.b[3] + abs(M[j + 3]) * n.b[4] + abs(M[j + 6]) * n.b[5],
        );
      });
    }
  }
  const screen = (fb, w, h) => {
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.viewport(0, 0, w, h);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  // Estado del cielo a partir de la hora y del tiempo elegidos.
  function skyState(time) {
    const { hour, weather, strength: s } = env;
    const q = ((hour - 7) * PI) / 13,
      up = sin(q);
    const sun = env.sun || norm([cos(q), up * 1.52 - 0.02, 0.15 + 0.73 * max(up, 0)]),
      moon = norm([-0.52, 0.72, 0.46]);
    const cover = [0.4, 0.5 + 0.25 * s, 0.86 + 0.3 * s, 0.86 + 0.3 * s, 0.55][weather],
      density = [0.05, 0.25 + 0.3 * s, 0.62 + 0.3 * s, 0.5 + 0.2 * s, 0.4][weather],
      fog = weather === 4 ? 0.3 + 0.62 * s : weather === 3 ? 0.18 * s : weather === 2 ? 0.14 * s : 0;
    const turbid = 0.55 + (weather === 0 ? 0 : 0.5) + (weather === 4 ? 1.2 : 0);
    const night = tween((0.1 - sun[1]) / 0.24);
    const T = sun[1] > -0.03 ? sunTransmittance(max(sun[1], 0.012), turbid) : [0, 0, 0];
    const full = T.map((x) => 20 * x * tween((sun[1] + 0.03) / 0.09));
    // Con nubes cerradas casi toda la luz llega ya difusa.
    const pass2 = [1, 0.82 - 0.62 * s, 0.05, 0.07, 0.3 - 0.27 * s][weather];
    const day = sun[1] > 0.02;
    const direct = day ? full.map((x) => x * pass2) : [0.15, 0.21, 0.32].map((x) => x * night * pass2);
    return {
      sun,
      moon,
      light: day ? norm([sun[0], max(sun[1], 0.075), sun[2]]) : moon,
      full,
      direct,
      weather: [cover, density, fog, night],
      turbid,
      night,
      key: [hour.toFixed(2), weather, s.toFixed(2), env.sun ? env.sun.map((x) => x.toFixed(3)) : ""].join("/"),
    };
  }
  function bakeSky(state, time) {
    g.bindVertexArray(empty);
    g.disable(g.DEPTH_TEST);
    use(pass.air, { sun: state.sun, turbid: state.turbid });
    screen(air.fb, air.w, air.h);
    const px = new Float32Array(4);
    // Color medio del horizonte: es el que toma la niebla.
    const a = Math.atan2(state.sun[0], -state.sun[2]) / ring + 0.5;
    const mean3 = [0, 0, 0];
    for (const [x, y, k] of [
      [a + 0.25, 0.43, 0.45],
      [a + 0.5, 0.4, 0.35],
      [a, 0.36, 0.2],
    ]) {
      g.readPixels(floor((x % 1) * 256), floor(y * 128), 1, 1, g.RGBA, g.FLOAT, px);
      for (let i = 0; i < 3; i++) mean3[i] += px[i] * k;
    }
    const lum = mean3[0] * 0.3 + mean3[1] * 0.59 + mean3[2] * 0.11;
    const E = state.full.reduce((s, x) => s + x, 0) / 3;
    state.fog = mean3.map((x) => (x * 0.35 + lum * 0.65) * 1.05 + E * 0.018 * max(state.sun[1], 0.1));
    for (let i = 0; i < 3; i++) state.fog[i] += [0.004, 0.0056, 0.0085][i] * state.night;
    use(pass.skyBake, skyUniforms(state, time));
    screen(ambient.fb, ambient.w, ambient.h);
    bind(4, flat, ambient.t);
    g.generateMipmap(flat);
  }
  function skyUniforms(state, time) {
    return {
      air: 8,
      noise: 5,
      skyline: 9,
      sun: state.sun,
      moon: state.moon,
      sunColor: state.full,
      weather: state.weather,
      fogColor: state.fog,
      time: time + env.hour * 40,
    };
  }
  function draw(cam, w, h, f, time) {
    if (g.isContextLost()) throw Error("Contexto interrumpido");
    if (!frame || frame.w !== w || frame.h !== h) resize(w, h);
    if (mip) {
      for (const [unit, t] of [
        [0, albedo],
        [1, relief2],
      ]) {
        bind(unit, bank, t);
        g.generateMipmap(bank);
      }
      mip = false;
    }
    bind(0, bank, albedo);
    bind(1, bank, relief2);
    if (photo.lawns !== lawnSeen && revision === staticVersion) grassNow();
    let fresh = false;
    if (revision !== staticVersion) {
      packet(staticVBO, 0, solid, false);
      revision = staticVersion;
      lampGrid = lampsNow();
      groundNow();
      grassNow();
      fresh = true;
    }
    const end = ptr / 17,
      crowd = end - solid;
    packet(peopleVBO, solid, end, true);
    const a = cam.a,
      b = cam.p,
      eye = [cam.x, grade(cam.x, cam.z) + (cam.y || 1.64), cam.z];
    const state = skyState(time);
    const skyNow = state.key + "/" + floor(time / 20);
    if (skyNow !== skyKey) {
      bakeSky(state, time);
      sunState = state;
      skyKey = skyNow;
    }
    state.fog = sunState.fog;
    const L = state.light,
      gale = env.weather === 2 ? 0.4 + 0.6 * env.strength : env.weather === 3 ? 0.3 : 0.12;
    const forward = [sin(a) * cos(b), sin(b), -cos(a) * cos(b)],
      level = [cos(a), 0, sin(a)],
      plumb = [-sin(a) * sin(b), cos(b), cos(a) * sin(b)],
      // El móvil puede ir inclinado: la imagen gira con él.
      tilt = cam.roll || 0,
      right = level.map((v, i) => v * cos(tilt) - plumb[i] * sin(tilt)),
      upward = plumb.map((v, i) => v * cos(tilt) + level[i] * sin(tilt)),
      scale = [(2 * f) / w, (2 * f) / h];
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    g.disable(g.BLEND);
    const planes = [
      norm([0, 1, 2].map((i) => forward[i] + right[i] * scale[0])),
      norm([0, 1, 2].map((i) => forward[i] - right[i] * scale[0])),
      norm([0, 1, 2].map((i) => forward[i] + upward[i] * scale[1])),
      norm([0, 1, 2].map((i) => forward[i] - upward[i] * scale[1])),
    ];
    const shown = photoOn;
    photoOn = realWanted() && photo.choose(eye, f, planes);
    if (photoOn !== shown) {
      $("wCredit").hidden = !photoOn;
      if (epoch < REAL_SINCE) photo.empty();
    }
    const near = farOn;
    farOn = outskirts.ready;
    if (farOn !== near) fresh = true;
    // Las sombras lejanas y el mapa de cubiertas solo cambian con la escena o con el sol.
    const key = L.map((x) => x.toFixed(3)).join() + staticVersion + "/" + (photoOn ? photo.revision : 0);
    if (fresh || key !== shadowKey) {
      shadowKey = key;
      const base = [baseX, grade(baseX, baseZ) + 4, baseZ];
      setCascade(1, L, base, reach[1], 115);
      setCascade(2, L, base, reach[2], 190);
      setCascade(3, [0, 1, 0], base, reach[3], reach[3]);
      for (const k of [1, 2, 3]) drawCascade(k, 0, time, gale);
    }
    const lead = reach[0] * 0.62;
    setCascade(0, L, [eye[0] + sin(a) * lead, eye[1], eye[2] - cos(a) * lead], reach[0], 115);
    drawCascade(0, crowd, time, gale);

    // Imagen principal.
    const now = frame.pair[frame.turn],
      past = frame.pair[1 - frame.turn];
    bind(10, flat, past.t);
    bind(11, flat, past.d);
    g.bindFramebuffer(g.FRAMEBUFFER, frame.fb || now.fb);
    g.viewport(0, 0, w, h);
    g.clearDepth(1);
    g.clear(g.DEPTH_BUFFER_BIT | g.COLOR_BUFFER_BIT);
    const view = { eye, rightAxis: right, upAxis: upward, forward, scale };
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
      else anchors.push(0, -1e3, 0, 0);
    }
    if (cam.body && cam.actor)
      anchors.push(cam.actor.x, pavementAt(cam.actor.x, cam.actor.z), cam.actor.z, 0.22);
    anchors.push(...closePedestrians);
    anchors.length = min(anchors.length, 108);
    const sunHeight = max(state.sun[1], 0),
      wet = env.weather === 2 ? 0.55 + 0.45 * env.strength : 0,
      snow = env.weather === 3 ? 0.45 + 0.55 * env.strength : 0;
    const electric = epoch >= 10;
    const look = {
      paving: 13,
      pavingKind: 14,
      pavingGrid: photo.ground(13),
      ...view,
      depthOnly: 0,
      albedo: 0,
      relief: 1,
      shadow: 2,
      topView: 3,
      ambientSky: 4,
      noise: 5,
      lamps: 6,
      ground: 7,
      lastColor: 10,
      lastDepth: 11,
      time,
      gale,
      cascades,
      centres,
      reach,
      light: L,
      lightColor: state.direct,
      bounce: state.full.map(
        (x, i) =>
          (x * (0.25 + 0.75 * sunHeight) * [0.21, 0.175, 0.14][i] * 0.34 * [1, 0.7, 0.3, 0.3, 0.5][env.weather]) / PI,
      ),
      lampColor: electric ? [3, 1.85, 0.95] : [2.9, 1.36, 0.46],
      fogColor: state.fog,
      weather: state.weather,
      surfaceState: [wet, snow, env.weather === 2 ? env.strength : 0, epoch],
      contacts: new Float32Array(anchors),
      contactCount: anchors.length / 4,
      lampGrid,
      groundGrid: [-425.5, -534.5, 3, 333],
      quality: light ? 0 : 1,
      ambientScale: 1.45,
      hasPast: frame.past ? 1 : 0,
      ...(frame.past || {}),
      indoors: 0,
    };
    use(pass.surface, look);
    if (samples) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);
    drawStatic((i) => {
      for (const p of planes) {
        const x = (p[0] > 0 ? chunks[i + 3] : chunks[i]) - eye[0],
          y = (p[1] > 0 ? chunks[i + 4] : chunks[i + 1]) - eye[1],
          z = (p[2] > 0 ? chunks[i + 5] : chunks[i + 2]) - eye[2];
        if (p[0] * x + p[1] * y + p[2] * z < 0) return false;
      }
      return true;
    });
    drawPeople(crowd, ownShadow);
    g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    if (photoOn) {
      use(photo.program, { ...look, photo: 12 });
      photo.draw(photo.program.u, (n) => !photo.outside(n));
    }
    if (farOn) outskirts.draw(use, look, planes, eye);
    if (tufts) {
      g.bindVertexArray(grassVAO);
      use(pass.grass, {
        ...view,
        shadow: 2,
        noise: 5,
        ambientSky: 4,
        light: L,
        lightColor: state.direct,
        fogColor: state.fog,
        weather: state.weather,
        surfaceState: [wet, snow, 0, epoch],
        ambientScale: 1.45,
        cascades,
        centres,
        time,
        gale,
      });
      g.drawArraysInstanced(g.TRIANGLES, 0, blades.length / 3, tufts);
    }
    g.bindVertexArray(empty);
    g.depthMask(false);
    use(pass.skyView, { ...view, ...skyUniforms(state, time) });
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (env.weather === 2 || env.weather === 3) {
      const snowing = env.weather === 3;
      g.enable(g.BLEND);
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      g.bindVertexArray(dropVAO);
      use(pass.rain, {
        ...view,
        time,
        topView: 3,
        cascades,
        centres,
        reach,
        fogColor: state.fog,
        lightColor: state.direct,
        fall: [env.weather, snowing ? 0.5 : 1.1, snowing ? 0.25 : 0.5, env.strength],
      });
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, floor((light ? 1400 : 3600) * (0.35 + 0.65 * env.strength)));
      g.disable(g.BLEND);
      g.bindVertexArray(empty);
    }
    g.depthMask(true);
    g.disable(g.DEPTH_TEST);
    if (frame.fb) {
      g.bindFramebuffer(g.READ_FRAMEBUFFER, frame.fb);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, now.fb);
      g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST);
      g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]);
    }
    frame.past = { pastEye: eye, pastRight: right, pastUp: upward, pastForward: forward, pastScale: scale };
    frame.turn = 1 - frame.turn;

    // Oclusión de contacto, halo de las luces, adaptación de la vista y revelado.
    bind(10, flat, now.t);
    bind(11, flat, now.d);
    const { shadeA, shadeB, bloom } = frame;
    use(pass.shade, { depth: 11, scale, reachAO: 0.62 });
    screen(shadeA.fb, shadeA.w, shadeA.h);
    for (const [from, to, axis] of [
      [shadeA, shadeB, [1.4 / shadeA.w, 0]],
      [shadeB, shadeA, [0, 1.4 / shadeA.h]],
    ]) {
      bind(13, flat, from.t);
      use(pass.shadeBlur, { source: 13, axis });
      screen(to.fb, to.w, to.h);
    }
    for (let i = 0; i < bloom.length; i++) {
      bind(12, flat, i ? bloom[i - 1].t : now.t);
      use(pass.down, { source: 12, first: i ? 0 : 1 });
      screen(bloom[i].fb, bloom[i].w, bloom[i].h);
    }
    const last = bloom.at(-1);
    bind(12, flat, last.t);
    bind(14, flat, mean[meanTurn].t);
    const dt = clamp(time - meanTime, 0.016, 0.5);
    use(pass.adapt, { source: 12, before: 14, rate: meanReady && !software ? 1 - Math.exp(-dt * 1.9) : 1 });
    meanTurn = 1 - meanTurn;
    screen(mean[meanTurn].fb, 1, 1);
    meanReady = true;
    meanTime = time;
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    for (let i = bloom.length - 1; i > 0; i--) {
      bind(12, flat, bloom[i].t);
      use(pass.up, { source: 12, strength: 0.82 });
      screen(bloom[i - 1].fb, bloom[i - 1].w, bloom[i - 1].h);
    }
    g.disable(g.BLEND);
    // Halo final muy suave: la suma de niveles pesa alrededor del 4 % de la imagen.
    bind(12, flat, bloom[0].t);
    bind(13, flat, shadeA.t);
    bind(14, flat, mean[meanTurn].t);
    const s = state.sun,
      depth = s[0] * forward[0] + s[1] * forward[1] + s[2] * forward[2];
    const on = [
      (((s[0] * right[0] + s[1] * right[1] + s[2] * right[2]) / max(depth, 0.01)) * scale[0]) / 2 + 0.5,
      (((s[0] * upward[0] + s[1] * upward[1] + s[2] * upward[2]) / max(depth, 0.01)) * scale[1]) / 2 + 0.5,
      depth > 0.2 && s[1] > 0 && env.weather < 2 ? tween((depth - 0.2) / 0.5) * (1 - 0.6 * state.weather[1]) : 0,
    ];
    use(pass.final, {
      scene: 10,
      shade: 13,
      bloom: 12,
      mean: 14,
      depth: 11,
      sunOnScreen: on,
      rayColor: state.direct.map((x) => x * 0.42),
      grade0: [1.0, 0.995, 0.985],
      look: [1, 1.06, 0.2, 0.014],
      halo: state.night > 0.3 ? 0.05 : 0.028,
      time,
      night: state.night,
    });
    screen(null, w, h);
    g.bindVertexArray(null);
    if (software && g.getError()) throw Error("Error WebGL");
    return canvas;
  }
  // Hojas de una mata: tiras de tres tramos.
  const blades = [];
  for (let n = 0; n < (light ? 4 : 7); n++)
    for (const [a, b] of [
      [0, 0.45],
      [0.45, 1],
    ])
      blades.push(-1, a, n, 1, a, n, 1, b, n, -1, a, n, 1, b, n, -1, b, n);
  const bladeVBO = g.createBuffer(),
    tuftVBO = g.createBuffer(),
    grassVAO = g.createVertexArray();
  let tufts = 0,
    lawnSeen = false;
  g.bindVertexArray(grassVAO);
  g.bindBuffer(g.ARRAY_BUFFER, bladeVBO);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(blades), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
  g.bindBuffer(g.ARRAY_BUFFER, tuftVBO);
  g.enableVertexAttribArray(1);
  g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0);
  g.vertexAttribDivisor(1, 1);
  g.bindVertexArray(null);
  function grassNow() {
    const data = [],
      R = light ? 18 : 30,
      gap = light ? 0.36 : 0.23;
    lawnSeen = photo.lawns;
    const lawns = lawnSeen && [-R, -R / 2, 0, R / 2, R].some((i) => [-R, -R / 2, 0, R / 2, R].some((j) => photo.lawn(baseX + i, baseZ + j)));
    if (!annex() && (lawns || openField(baseX, baseZ, R))) {
      const near = polys.filter((b) => distanceFrom(b.x, b.z) < b.r + R);
      for (let i = floor((baseX - R) / gap); i < (baseX + R) / gap; i++)
        for (let j = floor((baseZ - R) / gap); j < (baseZ + R) / gap; j++) {
          const h = fraction(abs(sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1),
            k = abs(sin(i * 39.346 + j * 11.135) * 23421.631) % 1;
          const x = (i + h) * gap,
            z = (j + k) * gap,
            d = distanceFrom(x, z);
          if (d > R || h * 1.15 < d / R - 0.35 || !(wild(x, z) || (lawns && photo.lawn(x, z)))) continue;
          if (near.some((b) => contains(b, x, z, 0.1)) || blocks.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]))
            continue;
          data.push(x, grade(x, z) - 0.02, z, (0.08 + 0.16 * h * k + (h > 0.96 ? 0.18 : 0)) * (1 - 0.35 * (d / R)));
        }
    }
    tufts = data.length / 4;
    g.bindBuffer(g.ARRAY_BUFFER, tuftVBO);
    if (tufts) g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW);
  }
  const dropVBO = g.createBuffer(),
    dropVAO = g.createVertexArray();
  g.bindVertexArray(dropVAO);
  g.bindBuffer(g.ARRAY_BUFFER, dropVBO);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindVertexArray(null);
  return { draw, upload: uploadLayer, software, context: g, photo, outskirts };
}
