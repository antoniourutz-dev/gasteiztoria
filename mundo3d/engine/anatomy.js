const models = faces.map((v) =>
  v.map(([a, b]) => [new Int16Array(a.buffer), new Uint16Array(b.buffer)]),
);
// Los puntos del arco superciliar se proyectan sobre la malla de cada rostro al cargar el modelo.
function projectBrow([positions, triangles], x, y) {
  let z = -Infinity;
  for (let i = 0; i < triangles.length; i += 3) {
    let a = triangles[i] * 5,
      b = triangles[i + 1] * 5,
      c = triangles[i + 2] * 5;
    const dx = x * 20000 - positions[a],
      dy = y * 20000 - positions[a + 1],
      ux = positions[b] - positions[a],
      uy = positions[b + 1] - positions[a + 1],
      vx = positions[c] - positions[a],
      vy = positions[c + 1] - positions[a + 1],
      det = ux * vy - uy * vx;
    if (!det) continue;
    const u = (dx * vy - dy * vx) / det,
      v = (ux * dy - uy * dx) / det;
    if (u >= 0 && v >= 0 && u + v <= 1)
      z = max(z, (1 - u - v) * positions[a + 2] + u * positions[b + 2] + v * positions[c + 2]);
  }
  return Number.isFinite(z) ? z * 0.00005 + 0.0012 : 0.096;
}
const facialDetails = models.map(([skin, eyes], id) => {
  let tip = 0;
  for (let k = 0; k < eyes[0].length; k += 5)
    if (eyes[0][k] > 0 && (eyes[0][tip] <= 0 || eyes[0][k + 2] > eyes[0][tip + 2])) tip = k;
  let eye = [0, 1, 2].map((j) => eyes[0][tip + j] * 0.00005);
  const brow = Array.from({ length: 10 }, (_, i) => {
    let u = i / 9,
      x = 0.011 + u * 0.044,
      y = 0.1265 + 0.007 * sin(u * PI * 0.97) - 0.002 * u + (id % 2) * 0.0018;
    return [
      x,
      y,
      projectBrow(skin, x, y),
      (0.0024 + 0.0006 * cos(PI * u)) * (1 - 0.65 * u ** 4) * (id % 2 ? 0.8 : 1),
    ];
  });
  return { eye, brow };
});
function eyesAndBrows(id, pitch, width, blink, expression) {
  const { eye, brow } = facialDetails[id],
    color = [0x56352a, 0x563729, 0x726057, 0x7d6757, 0x30201c, 0x37221c][id];
  const co = cos(pitch),
    si = sin(pitch);
  for (const side of [-1, 1]) {
    const pos = ([x, y, z]) => {
      if (y > 0.122) y += expression.brow;
      return [x * side * width, y * co - z * si, z * co + y * si];
    };
    for (let i = 1; i < brow.length; i++) {
      let l = brow[i - 1],
        r = brow[i];
      beam(pos(l), pos(r), l[3], tone(color, 1 + i * 0.019), 4, r[3]);
    }
    if (blink < 0.4) {
      let [x, y, z] = pos([
        eye[0] + (0.013 * expression.yaw - 0.0019) * side,
        eye[1] + 0.0017 + 0.013 * expression.up,
        eye[2] + 0.00026,
      ]);
      ball(x, y, z, 0.00098, 0.00098, 0.0008, 0xffecd4, 4);
    }
  }
}

// En el espacio local de la cabeza las sombras suaves no parpadean al girar.
// La malla y los UV proceden de cada uno de los seis retratos.
const headCache = new WeakMap();
function prepareHead(mesh, id) {
  const [v, f] = mesh,
    light = new Float32Array(f.length / 3).fill(1);
  if (id >= 49 && id < 55) {
    const male = (id - 49) % 2 === 0;
    for (let i = 0; i < f.length; i += 3) {
      const center = (k) => (v[5 * f[i] + k] + v[5 * f[i + 1] + k] + v[5 * f[i + 2] + k]) / 60000;
      let x = abs(center(0)),
        y = center(1),
        z = center(2);
      const front = fraction((z - 0.025) * 22);
      const falloff = (a, b, w, h) => Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2));
      const orbit = falloff(0.034, 0.12, 0.028, 0.016),
        cheek = falloff(0.05, 0.085, 0.025, 0.023);
      const beard = male
        ? fraction((0.055 + x * 0.36 - y) * 56) * (1 - falloff(0.002, 0.047, 0.03, 0.013))
        : 0;
      light[i / 3] =
        1 -
        0.195 * fraction((0.039 - y) * 27) -
        0.082 * fraction((x - 0.055) * 35) +
        front *
          (0.047 * cheek -
            0.153 * orbit -
            0.092 * falloff(0, 0.072, 0.02, 0.008) -
            0.09 * beard -
            0.09 * fraction((y - 0.14) * 28) -
            0.11 * falloff(0.025, 0.147, 0.079, 0.018) -
            0.069 * falloff(0.022, 0.048, 0.015, 0.006) +
            0.042 * falloff(0.009, 0.082, 0.01, 0.018));
    }
  }
  // Los pesos se calculan una sola vez por retrato, antes de rotar la cabeza.
  const shapes = id >= 49 && id < 55 ? new Float32Array(v.length) : null;
  if (shapes) {
    const [ex, ey] = facialDetails[id - 49].eye;
    for (let i = 0; i < v.length; i += 5) {
      const x = abs(v[i] / 20000),
        y = v[i + 1] / 20000,
        z = v[i + 2] / 20000;
      if (z < 0.037) continue;
      const front = tween((z - 0.037) / 0.034);
      const weight = (a, b, w, h) => front * Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2));
      shapes[i] = front * tween((0.023 - abs(x - ex)) / 0.009) * tween((0.019 - abs(y - ey)) / 0.012);
      shapes[i + 1] = weight(0.021, 0.048, 0.014, 0.011);
      shapes[i + 2] = weight(0.047, 0.079, 0.023, 0.021);
      shapes[i + 3] = front * tween((0.049 - y) / 0.011) * tween((0.067 - x) / 0.035);
      shapes[i + 4] = weight(ex, 0.133, 0.035, 0.01);
    }
  }
  // Normales de la malla, soldando los vértices duplicados por la costura de la textura.
  const weld = new Map(),
    share = new Uint32Array(v.length / 5),
    ways = new Float32Array(v.length / 5 * 3);
  for (let i = 0; i < share.length; i++) {
    const key = v[i * 5] + "," + v[i * 5 + 1] + "," + v[i * 5 + 2];
    if (!weld.has(key)) weld.set(key, i);
    share[i] = weld.get(key);
  }
  for (let i = 0; i < f.length; i += 3) {
    const [a, b, c] = [f[i] * 5, f[i + 1] * 5, f[i + 2] * 5];
    const ux = v[b] - v[a],
      uy = v[b + 1] - v[a + 1],
      uz = v[b + 2] - v[a + 2],
      wx = v[c] - v[a],
      wy = v[c + 1] - v[a + 1],
      wz = v[c + 2] - v[a + 2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) ways[share[f[i + j]] * 3 + k] += n[k] * 1e-6;
  }
  for (let i = 0; i < share.length; i++)
    for (let k = 0; k < 3; k++) ways[i * 3 + k] = ways[share[i] * 3 + k];
  const data = { light, shapes, points: new Float32Array(v.length), ways, turned: new Uint32Array(share.length) };
  headCache.set(mesh, data);
  return data;
}
// Con luz calculada el pelo lleva su propio material y el color de cada persona.
const lit = () => !inside && gpuReady();
const maneMaterial = () => (lit() ? 63 : 62);
function skinLayer(mesh, id, tint, yaw, pitch, fit = 1, blink = 0, hair = false, expression = null) {
  let [v, f] = mesh,
    m = transform,
    n = v.length / 5;
  let co = cos(pitch),
    si = sin(pitch),
    A = cos(yaw) * m[2] - sin(yaw) * m[3],
    B = cos(yaw) * m[3] + sin(yaw) * m[2];
  let { points: P, light, shapes, ways, turned } = headCache.get(mesh) || prepareHead(mesh, id);
  for (let i = 0; i < turned.length; i++) {
    const X = ways[i * 3],
      Y = ways[i * 3 + 1],
      Z = ways[i * 3 + 2],
      h = Y * co - Z * si,
      l = Z * co + Y * si,
      nx = X * A + l * B,
      nz = l * A - X * B,
      ny = h * m[5],
      k = 511 / (sqrt(nx * nx + ny * ny + nz * nz) || 1);
    turned[i] = ((nx * k) & 1023) | (((ny * k) & 1023) << 10) | (((nz * k) & 1023) << 20) | 0x40000000;
  }
  for (let i = 0; i < v.length; i += 5) {
    let x = v[i] * 0.00005 * fit,
      y = v[i + 1] * 0.00005,
      z = v[i + 2] * 0.00005;
    if (expression && shapes) {
      const w = shapes[i],
        corner = shapes[i + 1],
        cheek = shapes[i + 2],
        jaw = shapes[i + 3],
        brow = shapes[i + 4];
      const { smile, open, shape } = expression;
      // Morfología individual. Conservamos la posición de las órbitas y los párpados.
      x *= 1 + shape[0] * jaw + shape[1] * cheek;
      y += shape[2] * jaw;
      const nose =
        fraction((z - 0.086) * 49) *
        fraction((0.019 - abs(x)) * 90) *
        fraction((0.026 - abs(y - 0.087)) * 74);
      z += shape[3] * nose + shape[4] * cheek + 0.0013 * jaw * shape[0];
      y +=
        w * (0.1118 - y) * blink +
        smile * (0.0038 * corner + 0.0019 * cheek) -
        open * 0.0039 * jaw +
        expression.brow * brow;
      x += smile * corner * 0.0027 * (x > 0 ? 1 : -1);
      z += 0.0016 * smile * (cheek - corner) - open * 0.0009 * jaw + 0.0011 * w * blink;
    } else if (expression && id === 61) {
      // Rotate the eyeball around its own centre without flattening the iris.
      const pivot = (x > 0 ? 1 : -1) * expression.center,
        dx = x - pivot,
        dz = z - 0.077,
        dy = y - 0.114;
      x = pivot + dx * expression.c + dz * expression.s;
      const depth = dz * expression.c - dx * expression.s;
      y = 0.114 + dy * expression.cu + depth * expression.su;
      z = 0.077 + depth * expression.cu - dy * expression.su - 0.0045 * blink;
    }
    // Sin transparencia, los mechones de la frente se apartaban para no tapar la cara.
    if (hair && !lit() && z > 0.048 && y > 0.038 && y < 0.218) {
      let push = fraction((z - 0.048) * 20) * fraction((0.218 - y) * 16);
      x += (x < 0 ? -1 : 1) * 0.055 * push * fraction((0.085 - abs(x)) / 0.06);
      y += 0.041 * push;
    }
    if (hair && !lit()) {
      if (y > 0.164) y = 0.164 + (y - 0.164) * 0.78;
      if (z > 0.073 && y > 0.067) y += 0.026 * fraction((z - 0.073) * 36) * fraction((0.205 - y) * 18);
    }
    if (hair && epoch < 11 && y > 0.141) {
      const underHat = fraction((y - 0.141) * 28);
      x *= 1 - 0.15 * underHat;
      z *= 1 - 0.16 * underHat;
      y -= 0.016 * underHat;
    }
    let h = y * co - z * si,
      l = z * co + y * si;
    P[i] = m[0] + x * A + l * B;
    P[i + 1] = m[4] + h * m[5];
    P[i + 2] = m[1] + l * A - x * B;
    P[i + 3] = v[i + 3] * 0.00005;
    P[i + 4] = v[i + 4] * 0.00005;
  }
  // El flequillo ladeado de la media melena es de hoy: antes la frente queda despejada.
  const parted = hair && lit() && epoch < 12 && (id === 56 || id === 58);
  for (let i = 0; i < f.length; i += 3) {
    if (parted) {
      const [a, b, c] = [f[i] * 5, f[i + 1] * 5, f[i + 2] * 5];
      if (v[a + 2] + v[b + 2] + v[c + 2] > 3300 && v[a + 1] + v[b + 1] + v[c + 1] < 9900) continue;
    }
    const at = (ptr / 17) * 3;
    for (let j = 0; j < 3; j++) {
      let k = f[i + j] * 5;
      bends[at + j] = turned[f[i + j]];
      arr[ptr++] = P[k];
      arr[ptr++] = P[k + 1];
      arr[ptr++] = P[k + 2];
      arr[ptr++] = P[k + 3];
      arr[ptr++] = P[k + 4];
    }
    buf[ptr++] = light[i / 3] === 1 ? tint : tone(tint, light[i / 3]);
    buf[ptr++] = id;
  }
}
function portraitMotion(ind, t, phase, tint, pitch, width, smile, talking, moving) {
  const time = t + phase,
    period = 3.63 + 0.59 * sin(phase * 4.2);
  const dt = (time + period) % period;
  const blink = dt < 0.072 ? tween(dt / 0.072) : tween((0.207 - dt) / 0.135);
  // Salto breve de mirada y fijación prolongada entre dos puntos de atención.
  const n = floor(time / 1.82),
    s = tween((time / 1.82 - n) * 24);
  const yaw =
    mixAt(sin(n * 2.7 + phase), sin((n + 1) * 2.7 + phase), s) * (moving ? 0.068 : 0.14) * (1 - smile);
  const up = 0.045 * sin(n + phase) * (1 - smile);
  const expression = {
    shape: [
      0.093 * sin(phase * 3.4),
      0.065 * cos(phase * 5.2),
      0.0035 * sin(phase * 2.7),
      0.006 * cos(phase * 1.28),
      0.0025 * sin(phase * 3.7),
    ],
    center: facialDetails[ind].eye[0] * width,
    yaw,
    up,
    c: cos(yaw),
    s: sin(yaw),
    cu: cos(up),
    su: sin(up),
    smile,
    brow: 0.0025 * smile + 0.0008 * sin(time * 1.72) - 0.0018 * blink,
    open: talking ? 0.5 + 0.33 * sin(time * 17) + 0.17 * sin(time * 26) : smile * 0.35,
  };
  const m = models[ind];
  skinLayer(m[0], 49 + ind, tint, 0, pitch, width, blink, false, expression);
  skinLayer(m[1], 61, 0xd7d3ce, 0, pitch, width, blink, false, expression);
  eyesAndBrows(ind, pitch, width, blink, expression);
}
function faceId(p) {
  let index = p.female ? 1 : 0;
  if (p.role == 1) return 2;
  if (p.role == 0) return index + ([1, 3, 7, 9, 12].includes(epoch) ? 2 : 0);
  if (p.offset < 0.24) index += 2;
  if (epoch >= 12 && p.offset > 0.86) index += 4;
  return index;
}
function detailedHead(p, t, f, old, mid, walk, aim) {
  const ind = faceId(p),
    m = models[ind],
    i = p.i,
    phase = i * 2.35 + p.offset * 6;
  let pitch =
    (p.role === 4 ? 0.168 : p.role === 8 ? 0.106 : 0) +
    0.045 * sin(phase + t * 1.35) +
    (p.job ? 0.122 + 0.1 * cos(t * 1.52) : 0);
  let width = 0.953 + 0.083 * p.offset;
  const greet = p.response == null ? 0 : t - p.response;
  const smile = tween(min(greet, 1.9 - greet) * 3.1);
  const talking = !walk && p.role === 6 && sin(t * 1.6 + phase) > 0.12;
  pitch += smile * 0.036 * sin(6.7 * greet);
  portraitMotion(ind, t, phase, pickTint(p), pitch, width, smile, talking, walk);
  let gray = ind == 2 || ind === 3;
  const mane = gray ? [0x877e72, 0x9c9384, 0x6d645a][i % 3] : p.hair;
  skinLayer(
    m[2],
    55 + ind,
    lit() ? mane : gray ? 0xffead5 : p.i % 4 == 0 ? 0x71533d : 0xa59486,
    0,
    pitch,
    width,
    0,
    true,
  );
  let hat = env.weather == 3 || (env.weather == 2 && epoch < 8);
  const dress = attire(p);
  // La malla del peinado solo cubre la frente y la coronilla: la nuca se cierra aquí.
  drape(
    0,
    -0.012,
    [
      [f ? 0.012 : 0.038, 0.058, 0.036, -0.054],
      [0.07, 0.081, 0.056, -0.045],
      [0.105, 0.089, 0.067, -0.037],
      [0.15, 0.091, 0.087, -0.016],
      [0.19, 0.087, 0.095, -0.006],
      [0.224, 0.066, 0.075, -0.004],
      [0.24, 0, 0, -0.004],
    ],
    lit() ? mane : gray ? 0x8f8a84 : p.i % 4 == 0 ? 0x2c211a : 0x392d25,
    lit() ? 22 : 14,
    0.012,
    maneMaterial(),
  );
  if (p.role == 1 && epoch < 8) {
    form(
      0,
      -0.021,
      [
        [0.071, 0.114, 0.125],
        [0.134, 0.124, 0.129],
        [0.208, 0.113, 0.141],
        [0.267, 0.056, 0.075],
        [0.273, 0],
      ],
      0x684d39,
      13,
      62,
    );
  } else if (dress.cloche) {
    form(
      0,
      0.004,
      [
        [0.112, 0.121, 0.138],
        [0.124, 0.116, 0.131],
        [0.166, 0.108, 0.122],
        [0.214, 0.101, 0.114],
        [0.248, 0.066, 0.079],
        [0.257, 0],
      ],
      tone(dress.coat, 0.9),
      20,
      62,
    );
  } else if (f && epoch < 11) {
    let cloth = epoch >= 7 ? [0x3a3634, 0x6a5a4c, 0xcfc6b4, 0x4a4f5a][i % 4] : dress.linen;
    if (i % 5 || old) {
      form(
        0,
        -0.009,
        [
          [0.146, 0.102, 0.107],
          [0.184, 0.114, 0.124],
          [0.222, 0.097, 0.113],
          [0.247, 0.044, 0.061],
          [0.247, 0],
        ],
        cloth,
        16,
        62,
      );
      ball(0, 0.122, -0.099, 0.095, 0.086, 0.073, cloth, 11);
    } else if (mid) {
      form(
        0,
        0.007,
        [
          [0.152, 0.174, 0.159],
          [0.161, 0.171, 0.16],
          [0.17, 0.109, 0.114],
          [0.213, 0.097, 0.109],
          [0.244, 0.065, 0.09],
          [0.254, 0],
        ],
        0x553735,
        18,
      );
      form(
        0,
        0.007,
        [
          [0.174, 0.11, 0.117],
          [0.193, 0.107, 0.116],
        ],
        0xbea377,
        18,
      );
    }
  } else if (old) {
    if (i % 2 || hat)
      form(
        0,
        0.005,
        [
          [0.155, 0.111, 0.117],
          [0.198, 0.113, 0.128],
          [0.239, 0.101, 0.116],
          [0.283, 0.048, 0.095, -0.038],
          [0.29, 0],
        ],
        tone(dress.coat, 0.92),
        14,
        62,
      );
  } else if (!f && (dress.beret || dress.topper || hat)) {
    if (dress.topper)
      form(
        0,
        0,
        [
          [0.169, 0.175, 0.19],
          [0.179, 0.177, 0.19],
          [0.187, 0.111, 0.118],
          [0.286, 0.102, 0.11],
          [0.292, 0],
        ],
        0x302a2b,
        17,
      );
    else if (epoch >= 13)
      form(
        0,
        0,
        [
          [0.158, 0.113, 0.119],
          [0.184, 0.114, 0.12],
          [0.238, 0.078, 0.092],
          [0.25, 0],
        ],
        tone(dress.coat, 0.85),
        14,
        62,
      );
    else
      form(
        0,
        0,
        [
          [0.157, 0.101, 0.115],
          [0.176, 0.126, 0.133, 0.008],
          [0.211, 0.148, 0.156],
          [0.237, 0.119, 0.13],
          [0.256, 0.08, 0.102],
          [0.266, 0],
        ],
        0x28282a,
        16,
      );
  }
}
function pickTint(p) {
  return tone(0xc9b7ac, 0.95 + p.offset * 0.12);
}
function drape(x, z, rows, color, N = 16, folds = 0, t = 62) {
  let p, before;
  const slopes = profileSlope(rows);
  rows.forEach(([y, rx, rz = rx, off = 0, tilt = 0], row) => {
    let r = [],
      way = [];
    for (let i = 0; i <= N; i++) {
      let a = (i * ring) / N,
        twist = tilt * sin(a),
        factor = 1 + folds * (0.55 * cos(7 * a + 0.6 * y) + 0.45 * sin(11 * a - 2 * y));
      r.push([x + rx * sin(a) * factor, y + twist, z + off + rz * cos(a) * factor]);
      // El pliegue inclina la normal en el sentido contrario a su derivada.
      const turn = folds * (-3.85 * sin(7 * a + 0.6 * y) + 4.95 * cos(11 * a - 2 * y));
      way.push([sin(a) * rz - turn * cos(a) * rx, 0, cos(a) * rx + turn * sin(a) * rz]);
    }
    if (p)
      for (let i = 0; i < N; i++) {
        let a = p[i],
          b = p[i + 1],
          c = r[i + 1],
          d = r[i];
        function st(u, v, w) {
          for (let [q, h] of [
            [u, 0],
            [v, 1],
            [w, 2],
          ])
            vertex(q, ((q === a || q === d ? i : i + 1) * 1.6) / N, -q[1] * 1.23);
          buf[ptr++] = tone(
            color,
            1.016 +
              pleat(0.089) * cos(((i * ring) / N) * 7 + 0.74 * a[1]) +
              pleat(0.048) * sin(((i * ring) / N) * 13 - a[1] * 3),
          );
          buf[ptr++] = t;
        }
        const at = (ptr / 17) * 3,
          low = slopes[row - 1][1],
          high = slopes[row][0],
          size = max(rx, rz, 0.01);
        const lean = ([X, , Z], [h, v]) => [X * h, v * size, Z * h];
        const corners = [
          lean(before[i], low),
          lean(before[i + 1], low),
          lean(way[i + 1], high),
          lean(way[i], high),
        ];
        [0, 1, 2, 0, 2, 3].forEach((k, j) => bend(at + j, corners[k]));
        st(a, b, c);
        st(a, c, d);
      }
    p = r;
    before = way;
  });
}
function sleeves(a, b, r1, r2, c, second = false) {
  // Sección perpendicular al brazo, incluso al saludar o sujetar las riendas.
  const vec = b.map((x, j) => x - a[j]),
    L = hypot(...vec);
  if (L < 0.0001) return;
  const [x, y, z] = vec.map((n) => n / L),
    R = hypot(y, z);
  const u = R > 0.0001 ? [0, -z / R, y / R] : [0, 1, 0];
  const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
  const rows = second
    ? [
        // El codo se cierra en redondo dentro de la manga de arriba.
        [(-0.9 * r1) / L, 0.05],
        [(-0.7 * r1) / L, 0.66],
        [(-0.35 * r1) / L, 0.92],
        [0, 1],
        [0.06, 1.08],
        [0.14, 0.984],
        [0.23, 1.045],
        [0.39, 1.055],
        [0.54, 1.09],
        [0.65, 1.13],
        [0.716, 0.973],
        [0.76, 1.04],
        [0.82, 0.964],
        [0.94, 0.97],
        [1, 0.93],
      ]
    : [
        // El hombro se cierra en redondo con la misma tela de la manga.
        [(-0.78 * r1) / L, 0.05],
        [(-0.69 * r1) / L, 0.42],
        [(-0.44 * r1) / L, 0.71],
        [(-0.1 * r1) / L, 0.88],
        [0.1, 0.98],
        [0.17, 1.03],
        [0.24, 1.065],
        [0.32, 1.04],
        [0.48, 1.013],
        [0.61, 1.055],
        [0.72, 1.038],
        [0.77, 0.963],
        [0.84, 1.1],
        [0.89, 1.045],
        [0.925, 1.093],
        [1, 1],
      ];
  const radius = ([d, factor]) => mixAt(r1, r2, d) * factor;
  let prev,
    before,
    last = 0;
  rows.forEach(([d, factor], row) => {
    const next = [],
      way = [],
      low = rows[max(0, row - 1)],
      high = rows[min(rows.length - 1, row + 1)],
      // La normal acompaña el perfil, así la manga no se parte en anillos.
      slope = clamp((radius(high) - radius(low)) / ((high[0] - low[0]) * L), -6, 6) * (d < 0 ? 1 : 0.55);
    for (let i = 0; i <= 16; i++) {
      const angle = (i * ring) / 16;
      const t = d + 0.038 * sin(PI * max(0, d)) * cos(angle + 4 * d);
      const rad =
        mixAt(r1, r2, t) *
        factor *
        (1 + 0.035 * sin(5 * angle + 3 * t) + 0.024 * cos(3 * angle - 5 * t));
      const out = u.map((q, k) => q * sin(angle) + v[k] * cos(angle));
      next.push(a.map((q, k) => q + t * vec[k] + rad * out[k]));
      way.push(out.map((q, k) => q - (slope * vec[k]) / L));
    }
    if (prev)
      clothStrip(
        prev,
        next,
        (k) => tone(c, (0.94 + pleat(0.056) * sin(k * ring * 5 + d * 3)) * (factor < 1 && d > 0 ? 1 - pleat(0.11) : 1)),
        0.67,
        last * 0.41,
        d * 0.41,
        62,
        lit() ? [before, way] : null,
      );
    prev = next;
    before = way;
    last = d;
  });
}
function kerchief(b, coat, linen, old) {
  const t = old ? 0x724935 : tone(coat, 0.6);
  for (let s of [-1, 1]) {
    let xx = s * 0.053;
    let points = [
      [0.066, 1.504, 0.061],
      [0.119, 1.465, 0.099],
      [0.181, 1.432, 0.093],
      [0.238, 1.402, 0.078],
      [0.289, 1.358, 0.048],
      [0.292, 1.333, 0.058],
    ];
    for (let i = 0; i < points.length - 1; i++) {
      let flip = points[i],
        B = points[i + 1];
      const p = (a) => [a[0] * s, a[1] + b, a[2]];
      let U = [xx, 1.212 + b, 0.175],
        V = [0, 1.279 + b, 0.172];
      tr(p(flip), p(B), U, tone(t, i % 2 ? 1 : 1.25));
      tr(U, V, p(flip), t);
    }
    for (let i = 0; i < 4; i++)
      beam(
        [s * (0.215 + i * 0.025), 1.389 + b - i * 0.016, 0.101],
        [s * 0.011, 1.241 + b - i * 0.018, 0.178],
        0.009,
        tone(t, 1.1 + i * 0.086),
        6,
        0.005,
        62,
      );
    beam([s * 0.066, 1.491 + b, 0.059], [s * 0.114, 1.424 + b, 0.132], 0.019, linen, 7, 0.017, 62);
    beam([s * 0.114, 1.424 + b, 0.132], [0, 1.302 + b, 0.179], 0.017, linen, 8, 0.014, 62);
  }
  for (let i = 0; i < 5; i++) ball(0, 1.126 + b + 0.044 * i, 0.158, 0.008, 0.009, 0.009, brass, 5);
  ball(0, 1.293 + b, 0.188, 0.021, 0.022, 0.014, brass, 9);
  ball(0, 1.293 + b, 0.2, 0.012, 0.014, 0.006, 0x235354, 8);
}
