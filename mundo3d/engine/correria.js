// Correría 14. La vista SCH.PC.23326 muestra el lateral y la escalera.
// El frente estrecho se interpreta con la ficha 67843. Las cotas del lateral
// son proporciones, no un levantamiento de los sillares ni de la heráldica.
const corcueraSteps = 21;
function pavementAt(x, z) {
  const y = grade(x, z);
  if (inside || epoch < 7 || x < -37 || x > -21 || z < 189 || z > 199) return y;
  const edge = reportMap.get(553556829).p;
  const [a, b] = edge[3],
    [c, d] = edge[4];
  const w = hypot(c - a, d - b),
    u = (c - a) / w,
    v = (d - b) / w;
  const along = (x - a) * u + (z - b) * v,
    cross = (z - b) * u - (x - a) * v;
  if (along < w * 0.36 || along >= w || cross < 0.105 || cross > 3.27) return y;
  const run = (w * 0.64) / corcueraSteps;
  const t = w * 0.36 + (floor((along - w * 0.36) / run) + 0.5) * run;
  const lateral = 0.421 + floor((cross - 0.105) / 0.633) * 0.633;
  return grade(a + t * u - lateral * v, b + t * v + lateral * u) + 0.087;
}
function corcuera(w, h, longSide, near, studioView = false) {
  const cut = h * 0.478,
    ashlar = 0xb5a089,
    plaster = epoch < 13 ? 0xe1d6be : 0xc78766;
  panel(0, -2.5, 0.047, w, cut + 2.5, ashlar, 9);
  panel(0, cut, 0.046, w, h - cut, plaster, 16);
  box(0, cut - 0.124, 0.144, w, 0.154, 0.298, 0x9a836b, 9);
  box(0, h - 0.19, 0.277, w + 0.19, 0.179, 0.88, 0x553624, 6);
  box(0, h - 0.09, 0.376, w + 0.26, 0.12, 1, 0x885644, 11);
  if (near) {
    for (let i = 0.28; i < w; i += 0.51) {
      box(i - w * 0.5, h - 0.34, 0.377, 0.119, 0.172, 0.72, wood, 6);
      box(i - w * 0.5, h - 0.398, 0.594, 0.138, 0.093, 0.173, 0x644333, 6);
    }
    for (const dir of [-1, 1])
      for (let y = cut; y < h - 0.55; y += 0.48)
        box(dir * (w * 0.5 - 0.158), y, 0.065, 0.315, 0.465, 0.092, 0xc0ad96, 9);
  }
  function opening(x, y, width, height, balcony = false, barred = false) {
    const timber = 0x46342a;
    const frame = y < cut ? 0x9c866e : 0xc9bda5;
    panel(x, y - 0.126, 0.119, width + 0.32, height + 0.254, frame, 9);
    panel(x, y, 0.132, width, height, 0x352e28);
    panel(x, y + 0.048, 0.141, width - 0.082, height - 0.104, barred ? 0x554133 : 0xb5b0a7, 41, true);
    for (let s of [-1, 1])
      box(x + s * (width * 0.5 + 0.086), y - 0.07, 0.122, 0.163, height + 0.133, 0.154, frame, 9);
    box(x, y + height, 0.14, width + 0.41, 0.175, 0.21, frame, 9);
    box(x, y - 0.104, 0.18, width + 0.36, 0.117, 0.354, frame, 9);
    if (!near) return;
    for (const p of [-0.47, 0, 0.47]) box(x + width * p, y, 0.169, 0.054, height, 0.054, timber, 6);
    for (const p of [0.02, 0.34, 0.65, 0.96]) box(x, y + p * height, 0.16, width, 0.047, 0.045, timber);
    if (barred) {
      for (let j = 1; j < 10; j++) box(x + (j / 10 - 0.5) * width, y, 0.225, 0.026, height, 0.03, iron);
      for (const p of [0.21, 0.78]) box(x, y + p * height, 0.239, width, 0.038, 0.03, iron);
    }
    if (!balcony) return;
    const widthB = width + 0.47;
    box(x, y - 0.144, 0.413, widthB + 0.084, 0.131, 0.74, 0x806d5d, 9);
    for (const k of [0.047, 0.78, 0.915]) box(x, y + k, 0.747, widthB, 0.044, 0.036, iron);
    for (let i = -6; i <= 6; i++) {
      const X = x + (widthB * i) / 12;
      box(X, y, 0.75, 0.023, 0.93, 0.023, iron);
      if (!(i % 2)) {
        for (let l of [0.19, 0.61]) ball(X, y + l, 0.752, 0.034, 0.057, 0.032, iron, 5);
      }
    }
    for (let s of [-1, 1]) {
      const X = x + widthB * 0.5 * s;
      box(X, y + 0.914, 0.466, 0.041, 0.045, 0.58, iron);
      for (let i = 1; i < 5; i++) box(X, y, 0.165 + i * 0.121, 0.028, 0.91, 0.028, iron);
      beam(
        [x + s * widthB * 0.33, y - 0.52, 0.11],
        [x + s * widthB * 0.33, y - 0.12, 0.62],
        0.034,
        iron,
        6,
      );
    }
  }
  if (!longSide) {
    const width = min(2.58, w * 0.47);
    door(-0.05 * w, width, min(cut - 0.47, 3.54), false, 0x5c3926, 0.227);
    opening(-w * 0.058, cut - 0.19 * h, 1.37, 1.99, true);
    opening(-w * 0.055, cut + 0.092 * h, 1.18, 1.61);
    opening(-w * 0.05, h - 2.27, 0.83, 1.03, false, true);
    return;
  }
  const face = (u) => (u - 0.5) * w;
  const level = (x, z) => {
    const m = transform;
    return grade(m[0] + x * m[2] + z * m[3], m[1] + z * m[2] - x * m[3]) - m[4];
  };
  for (const u of [0.259, 0.593, 0.804, 0.946]) {
    let x = face(u);
    opening(x, level(x, 0.1) + 0.86, u === 0.259 ? 1.44 : 1.04, 1.21, false, true);
  }
  for (const [u, b] of [
    [0.132, true],
    [0.503, false],
    [0.673, true],
    [0.873, false],
  ]) {
    opening(face(u), cut - (b ? 2.54 : 2.17), b ? 1.29 : 0.94, b ? 2.14 : 1.56, b);
  }
  for (const [u, b] of [
    [0.201, true],
    [0.533, true],
    [0.733, false],
    [0.93, true],
  ]) {
    opening(face(u), cut + (b ? 0.47 : 1.15), 1.18, b ? 2.31 : 1.64, b);
  }
  for (let n = 0; n < 7; n++) opening(face(0.162 + 0.124 * n), h - 2.05, 0.81, 0.95);
  if (!near) return;
  // Escudo en relieve. Sin inventar cuarteles ni inscripciones ilegibles.
  const X = face(0.312),
    Y = cut - 2.68;
  box(X, Y, 0.15, 1.11, 1.91, 0.198, 0x877363, 9);
  for (let side of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 7;
      ball(
        X + side * (0.383 + 0.085 * sin(a * 3)),
        Y + 0.141 + k * 0.22,
        0.292,
        0.134,
        0.144,
        0.123,
        tone(ashlar, 0.78 + 0.07 * cos(a * 3)),
        7,
      );
    }
    beam([X + side * 0.31, Y + 1.38, 0.359], [X + side * 0.303, Y + 0.65, 0.359], 0.042, ashlar, 7);
    beam([X + side * 0.303, Y + 0.65, 0.359], [X, Y + 0.372, 0.359], 0.043, ashlar, 7);
  }
  box(X, Y + 0.66, 0.299, 0.55, 0.72, 0.127, 0xa18b72, 9);
  box(X, Y + 1.34, 0.353, 0.74, 0.087, 0.134, ashlar, 9);
  for (let k = -2; k <= 2; k++)
    ball(X + k * 0.147, Y + 1.631 + 0.082 * cos(k), 0.363, 0.11, 0.143, 0.103, ashlar, 7);
  // Bajante acodada bajo la imposta.
  const dx = face(0.188);
  for (const [a, b] of [
    [
      [dx, level(dx, 0.2), 0.281],
      [dx, cut - 0.43, 0.281],
    ],
    [
      [dx, cut - 0.43, 0.281],
      [dx + 0.46, cut + 0.16, 0.281],
    ],
    [
      [dx + 0.46, cut + 0.16, 0.281],
      [dx + 0.46, h - 0.23, 0.281],
    ],
  ])
    beam(a, b, 0.061, 0x57524b, 9);
  for (let k = 0.22; k < h - 0.3; k += 1.92)
    box(dx + (k > cut ? 0.46 : 0), k, 0.26, 0.179, 0.057, 0.181, iron);
  if (!studioView) {
    // Escalones cortos adaptados al relieve, sin añadir barreras de colisión.
    const run = (w * 0.64) / corcueraSteps;
    for (let k = 0; k < corcueraSteps; k++) {
      const x = face(0.36) + (k + 0.5) * run;
      for (let i = 0; i < 5; i++) {
        const z = 0.421 + i * 0.633,
          y = level(x, z) + 0.087;
        box(x, y - 0.251, z, run + 0.009, 0.251, 0.635, 0xb7aa95, 9);
        box(x - run * 0.46, y - 0.066, z, 0.063, 0.069, 0.635, 0xd7cbb4, 9);
      }
    }
  }
}

// La lámina de Photo Araba SCH.PC.20281-20283 se limita a la decoración
// gráfica del escaparate de 1955. Bastidor, acceso, profundidad y género en 3D.
function labelQuad(x, y, z, w, h, u, v, du, dv) {
  const a = [x - w / 2, y, z],
    b = [x + w / 2, y, z],
    c = [x + w / 2, y + h, z],
    d = [x - w / 2, y + h, z];
  for (const tri of [
    [a, b, c],
    [a, c, d],
  ]) {
    for (const p of tri)
      vertex(p, u + (p === b || p === c ? du : 0), v + (p === a || p === b ? dv : 0));
    buf[ptr++] = 0xf5ebda;
    buf[ptr++] = 71;
  }
}
function ochoa(w, base) {
  const trim = 0x493227,
    bright = 0xb49765,
    H = min(3.57, base - 0.17),
    span = min(6.6, w - 0.55);
  box(0, -0.52, 0.144, span, 0.88, 0.36, 0x695747, 9);
  box(0, 0.35, 0.139, span, H - 0.42, 0.35, trim, 6);
  box(0, H - 0.509, 0.368, span + 0.18, 0.455, 0.51, 0x442d22, 6);
  labelQuad(0, H - 0.49, 0.63, span - 0.22, 0.419, 0.443, 0.512, 0.551, 0.131);
  const mid = -span * 0.291,
    windowW = span * 0.365;
  const doorX = span * 0.019;
  for (let x of [mid, span * 0.302]) {
    panel(x, 0.398, 0.333, windowW, H - 1.014, 0x282320);
    for (let s of [-1, 1]) box(x + (s * windowW) / 2, 0.27, 0.39, 0.093, H - 0.75, 0.31, trim, 6);
    for (let y of [0.301, H - 0.67]) box(x, y, 0.427, windowW, 0.11, 0.348, trim, 6);
    for (let y of [0.399, H - 0.551]) box(x, y, 0.553, windowW, 0.025, 0.065, bright);
  }
  for (let n = 0; n < 2; n++) {
    labelQuad(
      mid + (n ? 1 : -1) * windowW * 0.25,
      0.419,
      0.369,
      windowW * 0.5 - 0.068,
      H - 1.096,
      0.008 + n * 0.211,
      0.514,
      0.198,
      0.473,
    );
  }
  box(mid, 0.382, 0.439, 0.081, H - 0.91, 0.218, trim, 6);
  for (let k = 0; k < 3; k++) {
    const y = 0.43 + 0.58 * k;
    box(span * 0.302, y, 0.429, windowW, 0.053, 0.31, trim, 6);
    for (let i = 0; i < 8; i++) {
      const x = span * 0.302 + (windowW * (i - 3.5)) / 8.7;
      if (k === 1) {
        form(
          x,
          0.44,
          [
            [y + 0.052, 0.066],
            [y + 0.319, 0.071],
            [y + 0.356, 0.033],
            [y + 0.463, 0.026],
          ],
          i % 2 ? 0x456047 : 0x684332,
          8,
        );
        box(x, y + 0.122, 0.503, 0.109, 0.12, 0.02, 0xd0b384);
      } else
        for (let j = 0; j < 3 + (i % 3); j++) {
          let dx = x + 0.013 * sin(j * 8 + i),
            dy = y + 0.062 + j * 0.081;
          box(dx, dy, 0.482, windowW * 0.1, 0.074, 0.19, [0xd2a562, 0xac4938, 0x97866a][(j + i) % 3]);
          box(dx, dy + 0.003, 0.578, windowW * 0.033, 0.069, 0.009, 0xe5cc92);
          box(dx, dy + 0.022, 0.587, windowW * 0.023, 0.022, 0.006, 0x85352a);
        }
    }
  }
  box(span * 0.302, 0.39, 0.457, 0.089, H - 0.95, 0.194, trim, 6);
  const dw = span * 0.168;
  box(doorX, -0.12, 0.353, dw, H - 0.45, 0.079, 0x6a4834, 6);
  panel(doorX, 0.85, 0.406, dw * 0.84, H - 1.62, 0x968872, 41, true);
  for (const j of [0.17, 0.72, 1.97]) box(doorX, j, 0.409, dw, 0.068, 0.052, trim, 6);
  box(doorX + dw * 0.321, 0.89, 0.475, 0.041, 0.41, 0.068, brass);
  box(doorX, -0.127, 0.356, dw + 0.21, 0.251, 0.652, stone, 9);
}
