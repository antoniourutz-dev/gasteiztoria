const travellers = ["Martín", "Ane", "Joxe", "Maite", "Jon", "Nora"];
const colors = [
  ["Azul noche", 0x304656, 0x9c3d25, 0xe5cc9b],
  ["Granate", 0x703738, 0x293f4c, 0xeed6aa],
  ["Verde bosque", 0x24574d, 0xc08137, 0xf9dfaa],
  ["Ocre", 0xa86527, 0x25445d, 0xeac88b],
  ["Antracita", 0x31343f, 0x9b2f27, 0xffdbac],
];
function playerCostume(n) {
  return [
    "Túnica y capa corta",
    "Lana y lino",
    "Capa de camino",
    "Saya y capucha",
    "Sayo de aprendiz",
    "Cinturón de artesano",
    "Jubón y cuello de lino",
    "Abrigo de viaje",
    "Chaqueta de paño",
    "Traje de calle",
    "Ropa de domingo",
    "Chaqueta de lana",
    "Ropa de paseo",
    "Chaqueta de pana",
    "Cazadora y mochila",
    "Chaqueta urbana",
  ][n];
}
let contactFeet = [];
function drawPlayer(p, t) {
  contactFeet = [];
  let a = player;
  at(
    p.x,
    p.z,
    PI - a.face,
    () => costume(a.clock, p),
    grade(p.x, p.z) + 0.012 + a.air,
    a.persona % 2 ? 0.963 : a.persona == 4 ? 1.043 : 1.014,
  );
  engine.actor(
    p.x,
    p.z,
    ...contactFeet[0].slice(0, 2),
    ...contactFeet[1].slice(0, 2),
    contactFeet[0][2],
    contactFeet[1][2],
    1 - 0.8 * fraction(a.air * 1.5),
  );
}
function costume(t, body) {
  const a = player,
    n = epoch,
    persona = a.persona,
    f = !!(persona % 2),
    old = n < 7,
    modern = n >= 13,
    mid = !modern && !old,
    skirt = f && !modern && !body.mounted,
    wintry = env.weather == 3 || env.weather == 2,
    [, color, red, ivory] = colors[a.palette],
    coat = tone(color, (old ? 1.18 : 1.09) * (wintry ? 0.88 : 1)),
    skin = persona == 4 ? 0x86513a : persona === 2 || persona == 3 ? 0xaf7859 : 0xcf9873,
    leather = modern ? 0x46342d : 0x78442b,
    pants = modern ? 0x475873 : n < 6 ? 0x634f3f : n === 6 ? 0x64382d : 0x44464c;
  let w = a.pace,
    r = a.run,
    phase = a.phase,
    air = tween(a.air * 2.7),
    damp = w * (1 - air),
    jump = air * (a.vel > 0 ? 1 : 0.72),
    swing = sin(phase) * damp,
    side = cos(phase) * damp,
    inhale = 0.0055 * sin(t * 2.65),
    bob =
      (-0.016 * cos(2 * phase) - 0.004) * damp * (1 + r * 0.51) -
      0.036 * r -
      0.056 * jump -
      0.081 * sin(a.impact * PI),
    hip = 0.914 + bob,
    sw = 0.024 * side + 0.009 * sin(t * 1.72) * (1 - w),
    headTurn = 0.128 * sin(t * 1.35) * (1 - w) + 0.324 * a.twist;
  let legExt = 0.354 + 0.177 * r,
    heelLift = 0.122 + 0.189 * r,
    lean = 0.037 * w + 0.103 * r + 0.073 * jump,
    turn = 0.103 * swing + 0.164 * a.twist;
  for (let s of [-1, 1]) {
    let u = (phase / ring + (s === 1 ? 0 : 0.5)) % 1,
      push = 0.5 - 0.11 * r,
      swinging = u >= push,
      q = swinging ? (u - push) / (1 - push) : u / push;
    let flight = (swinging ? sin(PI * q) : 0) * damp,
      stepZ = (swinging ? -cos(PI * q) : 1 - 2 * q) * legExt * damp + s * (0.194 * air);
    let lateral = s * (0.096 - 0.019 * w),
      up = flight * heelLift + jump * (s > 0 ? 0.054 : 0.185);
    let X = body.x - lateral * cos(a.face) + stepZ * sin(a.face),
      Z = body.z - lateral * sin(a.face) - stepZ * cos(a.face);
    if (!body.preview) contactFeet.push([X, Z, fraction(1 - up * 5)]);
    let gradeDiff = body.preview ? 0 : max(-0.086, min(0.086, grade(X, Z) - grade(body.x, body.z)));
    let foot = [lateral, 0.097 + up + gradeDiff, stepZ],
      thigh = [sw + s * 0.094, hip + 0.013 * s * side, -0.016],
      h = thigh[1] - foot[1],
      L = hypot(h, stepZ + 0.016),
      bend = mixAt(0.025, sqrt(max(0.002, 0.441 * 0.441 - 0.25 * L * L)), max(w, air)),
      K = [
        (lateral + thigh[0]) * 0.5,
        (thigh[1] + foot[1]) * 0.5 + ((stepZ + 0.016) * bend) / L,
        (stepZ - 0.016) * 0.5 + (h * bend) / L,
      ];
    if (body.mounted) {
      let q = body.mounted == 2;
      lateral = s * (q ? 0.138 : 0.354);
      stepZ = q ? 0.502 : 0.11;
      K = [s * (q ? 0.135 : 0.338), q ? 0.861 : 0.661, q ? 0.416 : 0.26];
      foot = [lateral, q ? 0.443 : 0.232, stepZ];
      if (!q) {
        beam([s * 0.31, 0.784, 0.02], [lateral, 0.131, 0.118], 0.019, leather);
        box(lateral, 0.129, 0.143, 0.162, 0.026, 0.076, brass);
      }
    }
    if (!skirt || flight > 0) {
      beam(thigh, K, old ? 0.11 : 0.101, pants, 13, 0.077, 62);
      ball(K[0], K[1], K[2], 0.077, 0.081, 0.079, pants, 11);
      beam(K, foot, 0.078, pants, 13, modern ? 0.065 : 0.059, 62);
      if (mid || modern)
        for (let k of [0.1, 0.24, 0.68, 0.84]) {
          let A = foot.map((v, j) => mixAt(v, K[j], k)),
            B = foot.map((v, j) => mixAt(v, K[j], k + 0.06));
          beam(A, B, 0.073, tone(pants, 1.15), 11, 0.069, 62);
        }
    }
    let col = n < 7 ? 0x5b3827 : 0x392e2b;
    at(
      lateral,
      stepZ,
      s * 0.057,
      () => {
        let rise = flight * (0.11 + 0.28 * r) + jump * 0.19,
          id = ptr;
        form(
          0,
          0,
          [
            [-0.094, 0.067, 0.137, 0.037],
            [-0.066, 0.071, 0.149, 0.045],
            [-0.058, 0.072, 0.149, 0.046],
          ],
          modern ? 0xe1d6be : 0x211c1b,
          16,
        );
        form(
          0,
          0,
          [
            [-0.063, 0.07, 0.146, 0.044],
            [-0.022, 0.069, 0.156, 0.053],
            [0.004, 0.062, 0.105, 0.01],
            [0.057, 0.059, 0.067],
            [0.082, 0.054, 0.064],
          ],
          modern ? 0xcdc0a3 : col,
          16,
          20,
        );
        for (let j = 0; j < 4; j++)
          beam(
            [-0.038, 0.02 + 0.009 * j, 0.09 - j * 0.011],
            [0.038, 0.02 + 0.009 * j, 0.09 - j * 0.011],
            0.004,
            modern ? white : 0xb68b60,
            4,
          );
        if (rise > 0.01) {
          for (let i = id; i < ptr; i += 17)
            for (let j of [i, i + 5, i + 10]) {
              let m = transform,
                dx = arr[j] - m[0],
                dz = arr[j + 2] - m[1],
                loc = (dx * m[3] + dz * m[2]) / (m[5] * m[5]);
              arr[j + 1] -= loc * rise;
            }
        }
      },
      foot[1],
    );
    if (old || n == 7 || skirt) {
      let H = foot.map((v, j) => mixAt(v, K[j], 0.78));
      beam(foot, H, 0.066, col, 12, 0.079, 20);
      beam(
        H,
        H.map((v, j) => v + (j == 1 ? 0.032 : 0)),
        0.088,
        tone(col, 1.2),
        12,
        0.085,
        20,
      );
    }
  }
  if (skirt) {
    let ht = 0.151 + 0.068 * r + 0.026 * jump;
    drape(
      sw,
      0,
      [
        [ht, 0.325, 0.335 + 0.112 * w, 0.079 * swing, 0.018 * side],
        [ht + 0.041, 0.329, 0.342 + 0.113 * w, 0.074 * swing, 0.018 * side],
        [ht + 0.059, 0.33, 0.342 + 0.114 * w, 0.069 * swing],
        [0.44, 0.282, 0.294 + 0.079 * w, 0.017 * swing],
        [0.64 + bob, 0.23, 0.223 + 0.043 * w],
        [0.8 + bob, 0.197, 0.175],
        [0.957 + bob, 0.166, 0.146],
        [1.04 + bob, 0.144, 0.123],
      ],
      tone(coat, 0.87),
      52,
      0.117,
    );
    drape(
      sw,
      0,
      [
        [ht + 0.043, 0.334, 0.347 + 0.114 * w, 0.074 * swing, 0.018 * side],
        [ht + 0.068, 0.335, 0.348 + 0.116 * w, 0.07 * swing, 0.018 * side],
      ],
      tone(red, 1.18),
      52,
      0.108,
    );
  }
  let index = ptr;
  // Coat, pleats and lining, in hip-relative coordinates.
  at(
    sw,
    -0.008,
    0,
    () => {
      let end = old ? 0.633 : modern ? 0.845 : n <= 9 ? 0.68 : 0.794,
        waist = f ? 0.153 : 0.176;
      drape(
        0,
        0,
        [
          [end, 0.226, 0.199 + 0.032 * w, -0.016, 0.031 * swing],
          [end + 0.021, 0.227, 0.196 + 0.03 * w, -0.015, 0.026 * swing],
          [0.91, 0.198, 0.164],
          [0.993, waist + 0.006, 0.151],
          [1.047, waist, 0.148],
          [1.082, waist + 0.009, 0.148],
          [1.119, waist + 0.002, 0.141],
          [1.171, 0.192, 0.141],
          [1.271, 0.205, 0.152 + inhale, 0.009],
          [1.325, 0.226, 0.137 + inhale],
          [1.381, 0.238, 0.113],
          [1.429, 0.178, 0.102],
          [1.46, 0.103, 0.08],
        ],
        coat,
        42,
        0.038,
        62,
      );
      drape(
        0,
        0,
        [
          [end - 0.005, 0.23, 0.2 + 0.032 * w, -0.016, 0.03 * swing],
          [end + 0.019, 0.23, 0.2 + 0.032 * w, -0.016, 0.028 * swing],
        ],
        tone(coat, 0.74),
        38,
        0.037,
        62,
      );
      form(
        0,
        0,
        [
          [0.996, 0.191, 0.157],
          [1.015, 0.19, 0.155],
          [1.064, 0.189, 0.155],
        ],
        leather,
        26,
        20,
      );
      box(0, 1.006, 0.156, 0.088, 0.059, 0.014, brass);
      box(0, 1.016, 0.165, 0.058, 0.039, 0.013, leather);
      for (let k = 0; k < 6; k++)
        ball(0, 1.093 + k * 0.048, 0.153 + inhale, 0.012, 0.013, 0.012, brass, 6);
      beam([0, 1.391, 0], [0, 1.572, 0.014], 0.067, skin, 13, 0.059);
      for (let s of [-1, 1]) {
        let wave = a.wave > 0 && s == -1 ? tween(min(a.wave, 1.9 - a.wave) * 3.1) : 0;
        let b = -s * swing,
          handZ = b * (0.226 + 0.15 * r) + 0.06 + 0.18 * r,
          elZ = b * 0.13 - 0.058 - 0.057 * r,
          handH = 0.873 + abs(b) * 0.064 + r * (0.214 + 0.139 * b);
        let A = [s * 0.201, 1.363, -0.036 * s * swing],
          B = [s * (0.246 + 0.052 * jump + 0.019 * r), 1.095 + 0.069 * r + 0.06 * abs(swing), elZ],
          D = [s * (0.229 + 0.03 * w + 0.059 * r), handH, handZ];
        if (air > 0) {
          B[1] += jump * 0.175;
          D[1] += jump * 0.286;
          B[2] += s * 0.1 * jump;
          D[2] += s * 0.113 * jump;
        }
        if (body.mounted) {
          B = [s * 0.233, 1.116, 0.01];
          D = [s * 0.164, 1.142, 0.403];
        }
        if (wave > 0) {
          B = [mixAt(B[0], -0.432, wave), mixAt(B[1], 1.319, wave), 0.112];
          D = [mixAt(D[0], -0.415 + 0.079 * sin(a.wave * 15), wave), mixAt(D[1], 1.58, wave), 0.185];
        }
        let arm = n < 3 ? tone(ivory, 0.84) : coat;
        ball(A[0], 1.349, A[2], 0.081, 0.087, 0.104, arm, 14);
        sleeves(A, B, 0.084, 0.073, arm);
        sleeves(B, D, 0.077, 0.055, arm, true);
        let cuff = D.map((v, j) => mixAt(v, B[j], 0.161));
        beam(cuff, D, 0.061, tone(coat, 0.71), 11, 0.056, 62);
        if (wave > 0.42) {
          ball(D[0], D[1] + 0.045, D[2], 0.041, 0.066, 0.029, skin, 9);
          for (let j = 0; j < 4; j++)
            beam(
              [D[0] + (j - 1.5) * 0.017, D[1] + 0.08, D[2]],
              [D[0] + (j - 1.5) * 0.025, D[1] + 0.15 - 0.01 * abs(j - 1), D[2] + 0.01],
              0.008,
              skin,
              6,
            );
        } else palm(D, s, wintry ? 0x52382a : skin, r > 0.5);
      }
      if (n < 6 || (wintry && !modern)) {
        let long = n < 3 ? 0.714 : 0.911,
          tail = -0.087 * w - 0.038 * sin(t * 3.1) * w;
        // Split mantle hanging from the shoulders, with a wind-driven edge.
        let last = null;
        for (let k = 0; k < 10; k++) {
          let h = k / 9,
            y = 1.433 - (1.433 - long) * h,
            points = [];
          for (let j = 0; j <= 32; j++) {
            let u = j / 32 - 0.5,
              flutter = 0.032 * sin(u * 8.46 + t * 4.8) * w * h * h;
            let X = u * (0.422 + 0.31 * h) + 0.031 * sin(t * 3.28) * h * h * w,
              Y = y + 0.036 * u * sin(phase) * h + 0.031 * cos(13 * u) * h * h;
            let Z =
              -0.197 - 0.107 * h + u * u * 0.42 + 0.042 * cos(32 * u) * (0.4 + h) + tail * h + flutter;
            points.push([X, Y, Z]);
            if (last && j)
              quad(
                last[j - 1],
                last[j],
                points[j],
                points[j - 1],
                k === 9 ? ivory : k === 8 ? red : tone(coat, 1.41),
                62,
              );
          }
          last = points;
        }
        drape(
          0,
          0,
          [
            [1.31, 0.299, 0.185, -0.051],
            [1.343, 0.297, 0.191, -0.038],
            [1.412, 0.228, 0.151, -0.032],
            [1.477, 0.121, 0.121, -0.029],
          ],
          tone(coat, 1.15),
          28,
          0.08,
        );
        drape(
          0,
          -0.116,
          [
            [1.203, 0.053, 0.041, -0.052],
            [1.318, 0.16, 0.122, -0.02],
            [1.369, 0.154, 0.118],
            [1.45, 0.114, 0.091],
            [1.506, 0.081, 0.044],
          ],
          red,
          22,
          0.079,
        );
      }
      if (!modern) {
        if (mid) {
          // Center-back seam, stitched yoke and short walking vent.
          for (let s of [-1, 1]) {
            beam([s * 0.013, 1.33, -0.148], [s * 0.17, 1.315, -0.102], 0.006, tone(coat, 0.6), 5);
            beam([s * 0.012, 1.32, -0.148], [s * 0.012, 1.065, -0.151], 0.005, tone(coat, 0.66), 5);
            beam(
              [s * 0.012, 0.975, -0.167],
              [s * 0.048, end + 0.016, -0.228],
              0.005,
              tone(coat, 0.59),
              5,
            );
          }
        }
        for (let side of [-1, 1]) {
          let points = [
            [-0.169, 1.402, 0.104],
            [-0.137, 1.468, 0],
            [-0.139, 1.393, -0.126],
            [-0.063, 1.278, -0.18],
            [0.006, 1.181, -0.178],
            [0.095, 1.057, -0.174],
            [0.161, 0.973, -0.151],
            [0.191, 0.909, -0.12],
          ];
          let last;
          for (let j = 0; j < points.length; j++) {
            let [x, y, z] = points[j],
              v = [x, y, (side == 1 ? z : -z) + (side == 1 && n < 6 ? -0.083 : 0)];
            if (last) {
              beam(last, v, 0.027, leather, 8, 0.029, 20);
              let off = (p) => [p[0] - 0.013, p[1], p[2] - 0.023 * side];
              beam(off(last), off(v), 0.0025, 0xc79552, 4);
            }
            last = v;
          }
        }
        let bx = 0.103 + 0.017 * sin(t * 5) * w,
          bz = n < 6 ? -0.383 : -0.206,
          by = 0.769 + 0.031 * abs(swing);
        at(
          bx,
          bz,
          -0.24 + 0.093 * swing,
          () => {
            travellerBag(leather, ivory);
          },
          by,
        );
      } else {
        drape(
          0,
          -0.163,
          [
            [0.901, 0.089, 0.056],
            [0.94, 0.163, 0.116],
            [1.054, 0.175, 0.131],
            [1.328, 0.167, 0.119],
            [1.4, 0.155, 0.091],
            [1.433, 0.064, 0.06],
          ],
          tone(coat, 0.64),
          25,
          0.019,
          62,
        );
        box(0, 0.955, -0.296, 0.26, 0.148, 0.047, red, 20);
        box(0, 1.064, -0.323, 0.259, 0.013, 0.012, ivory);
        for (let s of [-1, 1])
          beam([s * 0.159, 1.42, 0.09], [s * 0.128, 1.037, 0.139], 0.029, 0x3e3028, 9, 0.022);
        box(0, 1.218, -0.297, 0.073, 0.052, 0.009, 0xc38647, 20);
      }
      drape(
        0,
        0,
        [
          [1.394, 0.138, 0.136],
          [1.411, 0.156, 0.141],
          [1.44, 0.129, 0.143],
          [1.47, 0.125, 0.129],
          [1.492, 0.096, 0.089],
        ],
        red,
        32,
        0.043,
        62,
      );
      drape(
        0,
        0,
        [
          [1.437, 0.133, 0.145],
          [1.449, 0.134, 0.145],
        ],
        tone(red, 1.19),
        36,
        0.042,
        62,
      );
      for (let i = 0; i < 2; i++) {
        let x = 0.043 + i * 0.044 + sin(t * 3 + i) * 0.009;
        let y = 1.173 + i * 0.061;
        let u = 0.033 + i * 0.042;
        let scarf = tone(red, i ? 1.13 : 1.28);
        quad(
          [x - 0.033, y, 0.172],
          [x + 0.033, y, 0.171],
          [u + 0.034, 1.332, 0.189],
          [u - 0.034, 1.332, 0.192],
          scarf,
          62,
        );
        quad(
          [u - 0.034, 1.332, 0.192],
          [u + 0.034, 1.332, 0.189],
          [0.095 + i * 0.032, 1.427, 0.126],
          [0.021 + i * 0.032, 1.427, 0.154],
          scarf,
          62,
        );
        for (let q = 0; q < 7; q++)
          beam(
            [x - 0.028 + 0.009 * q, y, 0.172],
            [x - 0.025 + 0.009 * q, y - 0.02 - 0.005 * cos(q), 0.176],
            0.0025,
            ivory,
            4,
          );
      }
      wovenScarf(t, w, swing, red, ivory, n < 6 || (wintry && !modern));
      if (n === 6 || n === 7)
        form(
          0,
          0,
          [
            [1.442, 0.159, 0.138],
            [1.501, 0.137, 0.127],
          ],
          ivory,
          21,
          62,
        );
      if (skirt && n < 8) kerchief(0, coat, ivory, true);
      at(
        0,
        0.015,
        headTurn,
        () => {
          let ind = persona,
            m = models[ind],
            blink = fraction(1 - abs(((t + 1.24) % 4.27) - 0.097) * 10),
            tint = 0xc6b4a7,
            pitch = 0.031 * sin(t * 1.41) + 0.039 * r;
          skinLayer(m[0], 49 + ind, tint, 0, pitch, 1, blink);
          skinLayer(m[1], 61, 0xd7d3ce, 0, pitch, 1, blink);
          skinLayer(m[2], 55 + ind, ind == 2 || ind === 3 ? 0xebd4bf : 0x806454, 0, pitch, 1, 0, true);
          eyesAndBrows(ind, pitch, 1, blink);
          let mane = [0x36241c, 0x543328, 0x969084, 0x9d8b7b, 0x211916, 0x282222][ind];
          if (!f) {
            for (let j = 0; j < 42; j++) {
              let a = 1.21 + (j * (ring - 2.42)) / 41;
              let strand = [
                0.088 * sin(a),
                0.073 + 0.019 * cos(a * 3) + 0.007 * cos(j * 1.4),
                0.102 * cos(a) - 0.014,
              ];
              beam(
                strand,
                [0.092 * sin(a - 0.09), 0.14, 0.109 * cos(a - 0.09) - 0.015],
                0.004,
                tone(mane, 1.17 + 0.28 * cos(j * 1.86)),
                5,
                0.01,
              );
            }
            for (let j = 0; j < 28; j++) {
              let a = 1.053 + (j * (ring - 2.106)) / 27,
                k = 0.052 + 0.051 * (1 + cos(a)) * 0.83 + 0.006 * sin(j * 77);
              let x = sin(a) * 0.087,
                z = cos(a) * 0.097 - 0.009;
              beam(
                [x, k, z],
                [x * 1.03, 0.185, z],
                0.011 + 0.002 * sin(j * 7.9),
                tone(mane, 1 + 0.18 * sin(12 * j)),
                7,
                0.018,
              );
            }
            form(
              0,
              -0.041,
              [
                [0.048, 0.052, 0.045, -0.009],
                [0.074, 0.079, 0.068, -0.002],
                [0.123, 0.094, 0.069],
                [0.17, 0.095, 0.085],
                [0.218, 0.066, 0.074],
                [0.23, 0],
              ],
              mane,
              23,
            );
          }
          if (n < 4) {
            form(
              0,
              -0.025,
              [
                [0.074, 0.12, 0.068, -0.057],
                [0.148, 0.125, 0.11, -0.03],
                [0.188, 0.121, 0.137],
                [0.255, 0.101, 0.108],
                [0.277, 0.056, 0.069],
                [0.286, 0],
              ],
              tone(coat, 1.16),
              19,
              62,
            );
            if (f) ball(0, 0.118, -0.132, 0.099, 0.098, 0.077, ivory, 13);
          } else if (n < 7) {
            form(
              0,
              0,
              [
                [0.165, 0.108, 0.122],
                [0.189, 0.137, 0.136],
                [0.253, 0.128, 0.116, -0.024],
                [0.318, 0.071, 0.067, -0.076],
                [0.345, 0, 0, -0.128],
              ],
              tone(coat, 1.51),
              20,
              62,
            );
            form(
              0,
              0,
              [
                [0.16, 0.116, 0.127],
                [0.185, 0.14, 0.138],
              ],
              red,
              22,
              62,
            );
          } else if (n <= 11 && (f || n === 7 || n === 8)) {
            form(
              0,
              0.001,
              [
                [0.16, 0.198, 0.195],
                [0.172, 0.198, 0.19],
                [0.179, 0.122, 0.129],
                [0.275, 0.106, 0.114],
                [0.292, 0.093, 0.099],
                [0.292, 0],
              ],
              tone(coat, 0.74),
              24,
              62,
            );
            form(
              0,
              0,
              [
                [0.184, 0.127, 0.131],
                [0.213, 0.124, 0.13],
              ],
              red,
              24,
              62,
            );
          } else if (n <= 13 || wintry) {
            form(
              0,
              0.008,
              [
                [0.151, 0.109, 0.125],
                [0.167, 0.13, 0.138],
                [0.193, 0.161, 0.161, 0.002, -0.008],
                [0.211, 0.148, 0.151, 0, -0.023],
                [0.24, 0.117, 0.127, 0.011, -0.023],
                [0.251, 0.046, 0.048],
                [0.254, 0],
              ],
              0x262a34,
              28,
              62,
            );
            beam([0, 0.243, 0], [0.008, 0.268, 0], 0.007, 0x28282c, 6);
          }
          if (f && n >= 4 && n < 13) ball(0, 0.109, -0.106, 0.084, 0.066, 0.076, 0x62452f, 15);
        },
        1.483 + inhale,
      );
    },
    bob,
  );
  // Lean into a turn or a sprint with the pelvis as the pivot.
  let m = transform,
    C = m[2] / m[5],
    S = m[3] / m[5],
    cx = m[0] + sw * m[2],
    cz = m[1] - sw * m[3];
  for (let i = index; i < ptr; i += 17)
    for (let j of [i, i + 5, i + 10]) {
      let dx = arr[j] - cx,
        dz = arr[j + 2] - cz,
        Y = arr[j + 1] - m[4] - hip * m[5],
        weight = fraction(Y / 0.52),
        X = dx * C - dz * S,
        Z = dx * S + dz * C;
      let q = turn * weight,
        ex = X + q * Z - 0.081 * a.twist * Y,
        ez = Z - q * X + lean * Y;
      arr[j] = cx + ex * C + ez * S;
      arr[j + 1] -= lean * Z * 0.38;
      arr[j + 2] = cz - ex * S + ez * C;
    }
}
