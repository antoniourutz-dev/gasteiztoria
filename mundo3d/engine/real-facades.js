// Fachadas reales de Vitoria-Gasteiz, enderezadas por mundo3d/tools/fachadas.py a partir de la malla de 2026 de
// geoEuskadi. Cada cara a la calle lleva su imagen, con miradores y balcones como cuerpos salientes; los bajos
// cercanos los construye el motor. Una lámina general cubre toda la ciudad y las finas llegan al acercarse.
const REAL_SINCE = 7, // 1812: desde aquí sirven los colores medidos y las iglesias que no han cambiado
  REAL_FROM = 9, // 1888: y las fachadas de los edificios que ya existían
  // Cada iglesia, desde que tuvo la torre que hoy se ve.
  REAL_CHURCH = { 41719168: 7, 45571520: 9, 41719930: 9, 458682752: 10 },
  REAL_GAP = 0.05, // separación del plano del edificio
  REAL_LOW = 58, // hasta aquí el bajo lo dibuja el motor
  // En una calle más estrecha la foto aérea ve mal los pisos bajos: allí construye el motor, con el color medido.
  REAL_STREET = 8.5,
  REAL_OUTER = 0.45, // la Plaza Nueva del motor sobresale del plano
  // Portadas que ya están modeladas pieza a pieza: San Miguel, El Portalón y el palacio de Escoriaza-Esquível.
  REAL_MODELLED = { 45571520: [15], 41575218: [3], 553556829: [0, 3] };
const glslPhotoVertex = `
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 coord;
 layout(location=2) in vec3 bent;
 uniform vec3 eye,rightAxis,upAxis,forward;
 uniform vec2 scale;uniform vec4 sheet;
 uniform mat3 cascade;uniform vec3 cascadeCentre;uniform bool depthOnly;
 out vec2 uv;out vec3 pos;out vec3 soft;
 flat out int id;flat out vec3 tint;
 void main(){
  pos=point;uv=coord*sheet.xy+sheet.zw;id=99;soft=bent;tint=vec3(1.);
  vec3 d=pos-eye;float z=dot(d,forward);
  gl_Position=depthOnly?vec4(cascade*(pos-cascadeCentre),1.):
   vec4(scale*vec2(dot(d,rightAxis),dot(d,upAxis)),z*1.00012-.12,z);
 }`;
const glslPhotoDepth = `uniform sampler2D photo;in vec2 uv;in vec3 pos;in vec3 soft;flat in int id;flat in vec3 tint;
 void main(){if(texture(photo,uv).a<.5)discard;}`;
const realWanted = () => epoch >= REAL_SINCE && !inside && !annex() && !lightQuery.has("sinfotos");

// realReady: ya se puede pintar la ciudad entera. realBuilt: la escena se ha construido contando con ello.
let realReady = false,
  realBuilt = false,
  marksBuilt = 0,
  marksLoading = 0;
// Las iglesias no caben en un plano: llevan su volumen, recortado de la misma malla.
const realMarks = new Set();
const realTable = new Map();
const realMark = (id) => realBuilt && realMarks.has(id) && epoch >= REAL_CHURCH[id];
const realFrom = (b) => max(REAL_FROM, b.e || 0);
const realFace = (b, k) => (realBuilt && epoch >= realFrom(b) ? realTable.get(b.i)?.[k] : undefined);
const realHue = (b, k) => (realBuilt ? realTable.get(b.i)?.[k]?.color : undefined);
const realOf = (b, k) => {
  const f = realFace(b, k);
  return f && f.open >= REAL_STREET ? f : undefined;
};
// El alero medido manda sobre la altura del plano: el de la mayoría de los metros de fachada.
function realHeight(b) {
  const list = realBuilt && epoch >= realFrom(b) && realTable.get(b.i);
  if (!list) return 0;
  const all = Object.values(list).sort((p, q) => p.eave - q.eave),
    half = all.reduce((s, f) => s + f.w, 0) / 2;
  let s = 0;
  for (const f of all) if ((s += f.w) >= half) return f.eave;
}

// Cara exterior de la Plaza Nueva: mira hacia fuera desde el centro de la plaza.
const outward = (f) => (f.x - 40) * f.out[0] + (f.z - 295) * f.out[1] > 0;
// El color medio de las caras vistas pinta las que la malla no ve: medianeras y patios.
function realColour(b, or) {
  const list = Object.values(realTable.get(b.i) || {});
  if (!list.length) return or;
  const all = list.reduce((s, f) => s + f.w, 0),
    mean = (shift) => Math.round(list.reduce((s, f) => s + ((f.color >> shift) & 255) * f.w, 0) / all);
  return (mean(16) << 16) | (mean(8) << 8) | mean(0);
}

function createRealFacades(g, link, light) {
  const program = link(glslPhotoVertex, "#define FOTO\n" + glslSurface),
    depth = link(glslPhotoVertex, glslPhotoDepth),
    aniso = g.getExtension("EXT_texture_filter_anisotropic"),
    limit = light ? 5 : 8,
    folder = "/3d-assets/paseo/data/fachadas/";
  let sheets = [],
    faces = [],
    side = 1,
    rows = 1,
    general = null,
    vao = null,
    indexBuffer = null,
    asked = false,
    version = -1,
    revision = 0,
    running = 0,
    turn = 0,
    list = [];
  function texture(image, levels) {
    const t = g.createTexture(),
      { width: w, height: h } = image;
    g.activeTexture(g.TEXTURE0 + 12);
    g.bindTexture(g.TEXTURE_2D, t);
    g.texStorage2D(g.TEXTURE_2D, levels, g.RGBA8, w, h);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, image);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
    if (aniso) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, light ? 4 : 12);
    image.close?.();
    return t;
  }
  // En el móvil, la copia a media resolución de mundo3d/tools/movil.py.
  async function picture(name) {
    const r = await fetch(folder + name + (light ? "-m.webp" : ".webp"));
    if (!r.ok) throw Error(name + " " + r.status);
    return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  }
  async function open() {
    asked = true;
    const [table, far] = await Promise.all([
      vao || fetch(folder + "fachadas.json").then((r) => r.json()),
      picture("lejos"),
    ]);
    if (g.isContextLost()) return;
    if (!vao) arrange(table);
    general = texture(far, 4);
    realReady = need = true;
  }
  function arrange(table) {
    side = table.lado;
    rows = (table.lejos[1] * side) / table.lejos[0];
    const byId = new Map(geo.B.map((b) => [b.i, b])),
      xyz = [],
      st = [],
      bent = [];
    sheets = table.hojas.map((facades, n) => {
      const sheet = { n, faces: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], state: 0, seen: 0, map: null };
      for (const row of facades) {
        const b = byId.get(row[0]);
        if (b && !churchT[b.i] && !REAL_MODELLED[b.i]?.includes(row[1])) sheet.faces.push(raise(b, row, table, sheet, xyz, st, bent));
      }
      sheet.b = [0, 1, 2].map((i) => (sheet.lo[i] + sheet.hi[i]) / 2);
      sheet.b.push(...[0, 1, 2].map((i) => (sheet.hi[i] - sheet.lo[i]) / 2));
      return sheet;
    });
    vao = g.createVertexArray();
    g.bindVertexArray(vao);
    [
      [Float32Array.from(xyz), 3, g.FLOAT, false],
      [Uint16Array.from(st), 2, g.UNSIGNED_SHORT, true],
      [Int8Array.from(bent), 4, g.BYTE, true],
    ].forEach(([data, size, type, unit], i) => {
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, i === 2 ? 3 : size, type, unit, i === 2 ? 4 : 0, 0);
    });
    indexBuffer = g.createBuffer();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, indexBuffer);
    g.bindVertexArray(null);
  }
  // Una fachada: el paño, partido por la línea del bajo, y sus cuerpos salientes con costados.
  function raise(b, [, k, x, y, W, H, top, eave, low, color, open, bodies], { paso: step, hoja: size }, sheet, xyz, st, bent) {
    const A = b.p[k],
      C = b.p[(k + 1) % b.p.length],
      w = hypot(C[0] - A[0], C[1] - A[1]),
      ex = (C[0] - A[0]) / w,
      ez = (C[1] - A[1]) / w,
      roof = top / 100,
      foot = roof - H * step,
      face = { b, k, w, x: (A[0] + C[0]) / 2, z: (A[1] + C[1]) / 2, eave: eave / 100, low: low / 100, color, open: open / 10, high: [], ground: [], out: [-ez, ex] },
      gap = squares.includes(b.i) ? REAL_OUTER : REAL_GAP;
    // u: metros desde A; v: altura; d: vuelo sobre el muro. s y t: punto de la imagen que le toca.
    const corner = (u, v, d, normal, s, t) => {
      const p = [A[0] + ex * u - ez * (d + gap), v, A[1] + ez * u + ex * (d + gap)];
      for (let i = 0; i < 3; i++) {
        sheet.lo[i] = min(sheet.lo[i], p[i]);
        sheet.hi[i] = max(sheet.hi[i], p[i]);
      }
      xyz.push(...p);
      st.push(((x + (clamp(s, 0, w) / w) * W) / size) * 65535, ((y + clamp((roof - t) / step, 0.5, H - 0.5)) / size) * 65535);
      bent.push(normal[0] * 127, normal[1] * 127, normal[2] * 127, 0);
      return xyz.length / 3 - 1;
    };
    // Cuatro esquinas en orden: abajo izquierda, abajo derecha, arriba derecha, arriba izquierda.
    const sheetOf = (into, normal, q) => {
      const [i, j, m, n] = q.map((c) => corner(c[0], c[1], c[2], normal, c[3] ?? c[0], c[4] ?? c[1]));
      into.push(i, j, m, i, m, n);
    };
    const front = [-ez, 0, ex],
      left = [-ex, 0, -ez],
      right = [ex, 0, ez],
      wall = (into, from, to) =>
        sheetOf(into, front, [
          [-gap, from, 0],
          [w + gap, from, 0],
          [w + gap, to, 0],
          [-gap, to, 0],
        ]);
    if (face.low) wall(face.ground, foot, face.low);
    wall(face.high, face.low || foot, roof);
    for (let i = 0; i < bodies.length; i += 6) {
      const [l, r0, r, t, d] = bodies.slice(i, i + 5).map((v) => v / 100),
        bottom = max(r0, face.low || foot),
        into = face.high;
      if (t - bottom < 0.3) continue;
      sheetOf(into, front, [[l, bottom, d], [r, bottom, d], [r, t, d], [l, t, d]]);
      // En los costados la imagen dobla la esquina: el acristalamiento sigue.
      const turn = min(d, (r - l) / 2);
      sheetOf(into, left, [[l, bottom, 0, l + turn], [l, bottom, d, l], [l, t, d, l], [l, t, 0, l + turn]]);
      sheetOf(into, right, [[r, bottom, d, r], [r, bottom, 0, r - turn], [r, t, 0, r - turn], [r, t, d, r]]);
      sheetOf(into, [0, 1, 0], [[l, t, d, l, t - 0.06], [r, t, d, r, t - 0.06], [r, t, 0, r, t - 0.1], [l, t, 0, l, t - 0.1]]);
      sheetOf(into, [0, -1, 0], [[l, bottom, 0, l, bottom + 0.1], [r, bottom, 0, r, bottom + 0.1], [r, bottom, d, r, bottom + 0.06], [l, bottom, d, l, bottom + 0.06]]);
    }
    let of = realTable.get(b.i);
    if (!of) realTable.set(b.i, (of = {}));
    return (of[k] = face);
  }
  // Qué fachadas tocan en esta época y desde dónde se ha construido la escena.
  function gather() {
    if (version === staticVersion) return;
    version = staticVersion;
    revision++;
    const all = [];
    for (const s of sheets) {
      s.start = all.length;
      for (const f of s.faces) {
        if (epoch < realFrom(f.b) || !availability(f.b) || f.open < REAL_STREET) continue;
        // La Plaza Nueva la levanta el motor, arcos incluidos; por fuera lleva sus fachadas.
        if (squares.includes(f.b.i)) {
          if (outward(f)) all.push(...f.high, ...(distanceFrom(f.x, f.z) - f.w / 2 > REAL_LOW * 2 ? f.ground : []));
          continue;
        }
        for (const i of f.high) all.push(i);
        // El bajo cercano lo hace el motor con sus puertas y escaparates.
        if (distanceFrom(f.x, f.z) - f.w / 2 > REAL_LOW) for (const i of f.ground) all.push(i);
      }
      s.count = all.length - s.start;
    }
    g.bindVertexArray(vao);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, Uint32Array.from(all), g.DYNAMIC_DRAW);
    g.bindVertexArray(null);
  }
  async function load(s) {
    running++;
    s.state = 1;
    try {
      const image = await picture(String(s.n).padStart(2, "0"));
      if (g.isContextLost()) return;
      s.map = texture(image, 6);
      s.state = 2;
      need = true;
    } catch (error) {
      console.warn("Lámina de fachadas", error.message);
      s.state = 3;
      setTimeout(() => (s.state = 0), 20000);
    }
    running--;
  }
  // Una iglesia: cabecera con origen, paso y cuentas; después posiciones, imagen, normales y triángulos.
  async function loadMark(m) {
    m.state = 1;
    marksLoading++;
    try {
      const [raw, image] = await Promise.all([
        m.vao || fetch(folder + "../hitos/" + m.id + ".bin").then((r) => {
          if (!r.ok) throw Error(m.id + " " + r.status);
          return r.arrayBuffer();
        }),
        picture("../hitos/" + m.id),
      ]);
      if (g.isContextLost()) throw Error("sin contexto");
      if (!m.vao) shape(m, raw);
      m.map = texture(image, 6);
      m.state = 2;
      realMarks.add(m.id);
      need = true;
    } catch (error) {
      console.warn("Iglesia", error.message);
      m.state = 3;
    }
    marksLoading--;
  }
  function shape(m, raw) {
    const [x, y, z, step] = new Float32Array(raw, 0, 4),
      [n, count] = new Uint32Array(raw, 16, 2),
      steps = new Uint16Array(raw, 24, n * 3),
      o = [x, y, z],
      xyz = new Float32Array(n * 3),
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n * 3; i++) {
      xyz[i] = o[i % 3] + steps[i] * step;
      hi[i % 3] = max(hi[i % 3], xyz[i]);
    }
    const at = 24 + n * 10,
      end = at + n * 3 + ((4 - ((n * 3) % 4)) % 4);
    m.vao = g.createVertexArray();
    g.bindVertexArray(m.vao);
    [
      [xyz, 3, g.FLOAT, false],
      [new Uint8Array(raw, 24 + n * 6, n * 4), 2, g.UNSIGNED_SHORT, true],
      [new Uint8Array(raw, at, n * 3), 3, g.BYTE, true],
    ].forEach(([data, size, type, unit], i) => {
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, size, type, unit, 0, 0);
    });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint8Array(raw, end, count * 2), g.STATIC_DRAW);
    g.bindVertexArray(null);
    m.count = count;
    m.b = [0, 1, 2].map((i) => (o[i] + hi[i]) / 2).concat([0, 1, 2].map((i) => (hi[i] - o[i]) / 2));
  }
  // El suelo de hoy, sacado de la ortofoto verdadera: color por punto, solo para la última época.
  // Junto a ella, el plano de calzadas y césped: un punto por metro, 128 en el borde y 32 por metro.
  const paving = { state: 0, map: null, kind: null, lawns: null, x: -290, z: -472, w: 764, h: 924 };
  async function loadPaving() {
    paving.state = 1;
    try {
      const [image, plan] = await Promise.all([
        picture("../suelo-2025"),
        fetch(folder + "../suelo-clases.webp").then(async (r) => createImageBitmap(await r.blob(), { colorSpaceConversion: "none" })),
      ]);
      if (g.isContextLost()) return;
      const sheet = document.createElement("canvas");
      sheet.width = plan.width;
      sheet.height = plan.height;
      const pen = sheet.getContext("2d", { willReadFrequently: true });
      pen.drawImage(plan, 0, 0);
      const px = pen.getImageData(0, 0, plan.width, plan.height).data;
      paving.lawns = Uint8Array.from({ length: plan.width * plan.height }, (_, i) => px[i * 4 + 1]);
      paving.kind = texture(plan, 1);
      paving.map = texture(image, 9);
      need = true;
    } catch (error) {
      console.warn("Suelo", error.message);
    }
    paving.state = 2;
  }
  const marks = Object.keys(churchT).map((id) => ({ id: +id, at: churchT[id], state: 0 }));
  function release(s) {
    g.deleteTexture(s.map);
    if (s.kind) g.deleteTexture(s.kind);
    s.map = s.kind = null;
    s.state = 0;
  }
  let planes = [],
    eye = [0, 0, 0];
  const outside = (s) =>
    planes.some((p) => {
      let d = 0;
      for (let i = 0; i < 3; i++) d += p[i] * (s.b[i] - eye[i]) + abs(p[i]) * s.b[i + 3];
      return d < 0;
    });
  function wanted() {
    const order = [];
    for (const s of sheets) {
      if (!s.count) continue;
      let near = 1e9;
      for (const f of s.faces) near = min(near, max(0, hypot(f.x - eye[0], f.z - eye[2]) - f.w / 2));
      s.near = near * (outside(s) ? 2.5 : 1);
      if (s.near < 150) order.push(s);
    }
    return order.sort((a, b) => a.near - b.near).slice(0, limit);
  }
  return {
    program,
    depth,
    outside,
    get revision() {
      return revision;
    },
    get lawns() {
      return epoch === 15 && !!paving.map;
    },
    get stats() {
      return { sheets: sheets.length, sharp: sheets.filter((s) => s.map).length, running, faces: sheets.reduce((n, s) => n + (s.count || 0), 0) / 6 };
    },
    // Devuelve si hoy se pisa el suelo de la ortofoto, ya enlazado en la unidad pedida.
    ground(unit) {
      if (epoch !== 15 || inside || annex() || lightQuery.has("sinfotos")) return [0, 0, 0, 0];
      if (!paving.state) loadPaving();
      if (!paving.map) return [0, 0, 0, 0];
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, paving.map);
      g.activeTexture(g.TEXTURE0 + unit + 1);
      g.bindTexture(g.TEXTURE_2D, paving.kind);
      return [paving.x, paving.z, 1 / paving.w, 1 / paving.h];
    },
    // Césped de hoy: la hierba crece también en los jardines, no solo en el campo.
    lawn(x, z) {
      if (epoch !== 15 || !paving.map) return false;
      const i = floor(x - paving.x),
        j = floor(z - paving.z);
      return i >= 0 && j >= 0 && i < paving.w && j < paving.h && paving.lawns[j * paving.w + i] > 134;
    },
    choose(from, _, sides) {
      if (!asked) open().catch((e) => console.warn("Fachadas reales", e.message));
      if (!general || !realBuilt) return false;
      eye = from;
      planes = sides;
      turn++;
      gather();
      const order = wanted();
      for (const s of order) {
        s.seen = turn;
        if (s.state === 0 && running < 3) load(s);
      }
      for (const m of marks)
        if (m.state === 0 && hypot(m.at[0] - from[0], m.at[1] - from[2]) < 420) loadMark(m);
      const kept = sheets.filter((s) => s.map).sort((a, b) => a.seen - b.seen);
      while (kept.length > (epoch < REAL_FROM ? 0 : limit)) release(kept.shift());
      if (epoch !== 15 && paving.map) release(paving);
      return true;
    },
    draw(u, test) {
      g.activeTexture(g.TEXTURE0 + 12);
      g.bindVertexArray(vao);
      if (u.kind) g.uniform1f(u.kind[0], 16);
      for (const s of sheets) {
        if (!s.count || (test && !test(s))) continue;
        g.bindTexture(g.TEXTURE_2D, s.map || general);
        if (s.map) g.uniform4f(u.sheet[0], 1, 1, 0, 0);
        else g.uniform4f(u.sheet[0], 1 / side, 1 / rows, (s.n % side) / side, Math.floor(s.n / side) / rows);
        g.drawElements(g.TRIANGLES, s.count, g.UNSIGNED_INT, s.start * 4);
      }
      g.uniform4f(u.sheet[0], 1, 1, 0, 0);
      if (u.kind) g.uniform1f(u.kind[0], 9);
      for (const m of marks) {
        if (m.state !== 2 || marksBuilt < realMarks.size || !realMark(m.id) || (test && !test(m))) continue;
        g.bindTexture(g.TEXTURE_2D, m.map);
        g.bindVertexArray(m.vao);
        g.drawElements(g.TRIANGLES, m.count, g.UNSIGNED_SHORT, 0);
      }
      g.bindVertexArray(null);
    },
    // Para las pruebas: espera a tener las láminas de la última mirada.
    async settle(ms = 20000) {
      const end = performance.now() + ms;
      do await new Promise((r) => setTimeout(r, 60));
      while ((!general || running || paving.state === 1 || marks.some((m) => m.state === 1) || wanted().some((s) => s.state < 2)) && performance.now() < end);
      need = true;
      return this.stats;
    },
    // Al salir a la vista aérea se sueltan las imágenes; la geometría se queda para la vuelta.
    empty() {
      for (const s of [...sheets, ...marks, paving]) if (s.map) release(s);
      g.deleteTexture(general);
      general = null;
      asked = false;
    },
  };
}
