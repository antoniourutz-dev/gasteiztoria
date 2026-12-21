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
function eyesAndBrows(id, pitch, width, blink) {
  const { eye, brow } = facialDetails[id],
    color = [0x56352a, 0x563729, 0x726057, 0x7d6757, 0x30201c, 0x37221c][id];
  const co = cos(pitch),
    si = sin(pitch);
  for (const side of [-1, 1]) {
    const pos = ([x, y, z]) => [x * side * width, y * co - z * si, z * co + y * si];
    for (let i = 1; i < brow.length; i++) {
      let l = brow[i - 1],
        r = brow[i];
      beam(pos(l), pos(r), l[3], tone(color, 1 + i * 0.019), 4, r[3]);
    }
    if (blink < 0.4) {
      let [x, y, z] = pos([eye[0] - 0.0019 * side, eye[1] + 0.0017, eye[2] + 0.00026]);
      ball(x, y, z, 0.00098, 0.00098, 0.0008, 0xffecd4, 4);
    }
  }
}

function skinLayer(mesh, id, tint, yaw, pitch, fit = 1, blink = 0, hair = false) {
  let [v, f] = mesh,
    m = transform,
    n = v.length / 5;
  let co = cos(pitch),
    si = sin(pitch),
    A = cos(yaw) * m[2] - sin(yaw) * m[3],
    B = cos(yaw) * m[3] + sin(yaw) * m[2];
  let P = new Float32Array(v.length);
  for (let i = 0; i < v.length; i += 5) {
    let x = v[i] * 0.00005 * fit,
      y = v[i + 1] * 0.00005,
      z = v[i + 2] * 0.00005;
    if (blink > 0 && z > 0.065 && abs(y - 0.114) < 0.022 && abs(x) > 0.012 && abs(x) < 0.055)
      y += blink * (0.112 - y) * 0.83;
    if (hair && z > 0.048 && y > 0.038 && y < 0.218) {
      let push = fraction((z - 0.048) * 20) * fraction((0.218 - y) * 16);
      x += (x < 0 ? -1 : 1) * 0.055 * push * fraction((0.085 - abs(x)) / 0.06);
      y += 0.041 * push;
    }
    if (hair) {
      if (y > 0.164) y = 0.164 + (y - 0.164) * 0.78;
      if (z > 0.073 && y > 0.067) y += 0.026 * fraction((z - 0.073) * 36) * fraction((0.205 - y) * 18);
    }
    let h = y * co - z * si,
      l = z * co + y * si;
    P[i] = m[0] + x * A + l * B;
    P[i + 1] = m[4] + h * m[5];
    P[i + 2] = m[1] + l * A - x * B;
    P[i + 3] = v[i + 3] * 0.00005;
    P[i + 4] = v[i + 4] * 0.00005;
  }
  for (let i = 0; i < f.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      let k = f[i + j] * 5;
      arr[ptr++] = P[k];
      arr[ptr++] = P[k + 1];
      arr[ptr++] = P[k + 2];
      arr[ptr++] = P[k + 3];
      arr[ptr++] = P[k + 4];
    }
    buf[ptr++] = tint;
    buf[ptr++] = id;
  }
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
  let pitch = 0.071 * sin(phase + t * 1.35) + (p.job ? 0.122 + 0.1 * cos(t * 1.52) : 0);
  let width = 0.953 + 0.083 * p.offset;
  let blink = fraction(1 - abs(((t + phase) % 4.15) - 0.094) * 10);
  let tint = pickTint(p);
  skinLayer(m[0], 49 + ind, tint, 0, pitch, width, blink);
  skinLayer(m[1], 61, 0xd7d3ce, 0, pitch, width, blink);
  eyesAndBrows(ind, pitch, width, blink);
  let gray = ind == 2 || ind === 3;
  skinLayer(
    m[2],
    55 + ind,
    gray ? 0xffead5 : p.i % 4 == 0 ? 0x71533d : 0xa59486,
    0,
    pitch,
    width,
    0,
    true,
  );
  let hat = env.weather == 3 || (env.weather == 2 && epoch < 8);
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
  } else if (f && epoch < 12) {
    let cloth = p.i % 3 == 0 ? 0xc5ac87 : 0xe6dfcb;
    if (i % 3 || old) {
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
        tone(p.col, 1.34),
        14,
        62,
      );
  } else if (mid || hat || i % 4 == 0) {
    if (mid && i % 3 == 1 && epoch <= 11)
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
        p.col,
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
function palm(D, s, skin, pose) {
  let [x, y, z] = D;
  ball(x, y - 0.039, z, 0.035, 0.057, 0.044, skin, 9);
  let i = 0;
  for (; i < 4; i++) {
    let b = z - 0.025 + i * 0.016,
      pt = [x - s * 0.008, y - 0.078, b];
    beam(
      pt,
      [x - s * (pose ? 0.036 : 0.021), y - 0.113 + abs(1 - i) * 0.006, b + 0.008],
      0.009,
      skin,
      6,
      0.007,
    );
  }
  beam(
    [x - s * 0.019, y - 0.029, z + 0.025],
    [x - s * 0.046, y - 0.071, z + 0.035],
    0.015,
    skin,
    6,
    0.011,
  );
}
function drape(x, z, rows, color, N = 16, folds = 0, t = 62) {
  let p;
  for (let [y, rx, rz = rx, off = 0, tilt = 0] of rows) {
    let r = [];
    for (let i = 0; i <= N; i++) {
      let a = (i * ring) / N,
        twist = tilt * sin(a),
        factor = 1 + folds * (0.55 * cos(7 * a + 0.6 * y) + 0.45 * sin(11 * a - 2 * y));
      r.push([x + rx * sin(a) * factor, y + twist, z + off + rz * cos(a) * factor]);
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
              0.089 * cos(((i * ring) / N) * 7 + 0.74 * a[1]) +
              0.048 * sin(((i * ring) / N) * 13 - a[1] * 3),
          );
          buf[ptr++] = t;
        }
        st(a, b, c);
        st(a, c, d);
      }
    p = r;
  }
}
function sleeves(a, b, r1, r2, c, second = false) {
  let u = second
      ? [0, 0.09, 0.16, 0.28, 0.66, 0.72, 0.81, 0.92, 1]
      : [0, 0.13, 0.24, 0.46, 0.74, 0.806, 0.88, 0.93, 1],
    p = second
      ? [1, 1.05, 0.961, 1.02, 1.12, 0.976, 1.05, 0.937, 0.926]
      : [0.86, 1.035, 1.06, 1.01, 1.034, 0.962, 1.08, 1.085, 0.94];
  let prev = a,
    r = r1 * p[0];
  for (let i = 1; i < u.length; i++) {
    let pt = b.map((k, j) => mixAt(a[j], k, u[i])),
      R = mixAt(r1, r2, u[i]) * p[i];
    beam(prev, pt, r, tone(c, i % 3 == 0 ? 0.971 : 1.025), 14, R, 62);
    r = R;
    prev = pt;
  }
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
