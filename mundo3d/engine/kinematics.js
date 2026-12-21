// La fase se mide en ciclos de dos pasos. Durante el apoyo, la velocidad
// longitudinal del pie en el marco del cuerpo compensa el avance del cuerpo.
function strideLength(run, slope) {
  return (1.51 + 1.21 * run) * (1 - min(0.28, 0.65 * abs(slope)));
}
function footCycle(phase, sign, length, amount, run, slope) {
  const u = (phase / ring + (sign === 1 ? 0 : 0.5) + 1) % 1,
    stance = 0.515 - 0.184 * run;
  const airborne = u >= stance,
    q = airborne ? (u - stance) / (1 - stance) : u / stance;
  const extent = 0.5 * stance * length * amount;
  let flight = airborne ? sin(PI * q) * amount : 0;
  let reach = airborne ? -cos(PI * q) : 1 - 2 * q;
  const roll = airborne
    ? flight * (0.18 + 0.26 * run + 0.19 * cos(PI * q)) +
      amount * (0.27 * tween(1 - q * 2.7) - 0.12 * tween((q - 0.65) / 0.35))
    : amount * (0.27 * tween((q - 0.75) * 4) - 0.12 * tween(1 - q * 5));
  const lift = flight * (0.081 + 0.163 * run + 0.18 * abs(slope)) + max(0.195 * roll, -0.1 * roll);
  return { z: reach * extent, flight, lift, roll };
}
// Two-link analytic IK. The pole is a direction in actor space. For unreachable
// targets keep contact, extending the segments in proportion to their lengths.
function hingePoint(a, b, pole, upper, lower) {
  const d = b.map((x, j) => x - a[j]),
    L = hypot(...d);
  if (L < 1e-6) return [a[0], a[1] - upper, a[2]];
  const axis = d.map((x) => x / L);
  const projection = pole[0] * axis[0] + pole[1] * axis[1] + pole[2] * axis[2];
  const normal = pole.map((x, j) => x - projection * axis[j]);
  const m = hypot(...normal);
  if (m < 1e-5) return hingePoint(a, b, abs(axis[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], upper, lower);
  const along =
    L >= upper + lower
      ? (L * upper) / (upper + lower)
      : (L * L + upper * upper - lower * lower) / (2 * L);
  const radius = sqrt(max(0, upper * upper - along * along)) / m;
  return a.map((x, j) => x + axis[j] * along + normal[j] * radius);
}
function elbowPoint(a, d, s, wave) {
  return hingePoint(a, d, [s * (0.33 + 1.12 * wave), -0.27, -1 + 0.65 * wave], 0.284, 0.253);
}
function trouserLeg(thigh, knee, ankle, color, wide, hem, n) {
  function shape(a, b, profile) {
    let prev = a,
      r = profile[0][1];
    for (let i = 1; i < profile.length; i++) {
      const [f, radius, shade] = profile[i],
        pt = a.map((v, j) => mixAt(v, b[j], f));
      beam(prev, pt, r, tone(color, shade), n, radius, 62);
      prev = pt;
      r = radius;
    }
  }
  shape(thigh, knee, [
    [0, wide],
    [0.28, wide * 1.03, 1],
    [0.75, 0.081, 0.98],
    [1, 0.074, 0.92],
  ]);
  ball(...knee, 0.075, 0.076, 0.078, color, n);
  shape(knee, ankle, [
    [0, 0.073],
    [0.31, 0.079, 0.99],
    [0.74, hem * 0.98, 0.95],
    [0.94, hem * 1.07, 0.97],
    [1, hem, 0.87],
  ]);
}
// Rotate the actual sole about its ankle, including laces. Local +z points forward.
function rollShoe(start, angle) {
  if (abs(angle) < 0.001) return;
  const m = transform,
    c = cos(angle),
    s = sin(angle);
  for (let i = start; i < ptr; i += 17)
    for (let j of [i, i + 5, i + 10]) {
      const z = ((arr[j] - m[0]) * m[3] + (arr[j + 2] - m[1]) * m[2]) / m[5];
      const y = arr[j + 1] - m[4],
        delta = (y * s + z * (c - 1)) / m[5];
      arr[j] += delta * m[3];
      arr[j + 2] += delta * m[2];
      arr[j + 1] = m[4] + y * c - z * s;
    }
}
function paceCitizen(p, x, z, t, g) {
  let l = p.lastFoot,
    dt = l ? t - l.t : 0;
  if (!l || dt < 0 || dt > 0.55) {
    p.lastFoot = { x, z, t, phase: g % ring, amount: p.len ? 1 : 0 };
  } else if (dt > 0) {
    const distance = hypot(x - l.x, z - l.z) / p.scale;
    const stride = (1.34 + 0.1 * p.offset) * (1 - min(0.27, 0.63 * abs(p.slope)));
    l.phase = (l.phase + (ring * min(distance, dt * 2.35)) / stride) % ring;
    l.amount = ease(l.amount, p.len ? fraction(distance / (dt * 0.65)) : 0, 14, dt);
    l.x = x;
    l.z = z;
    l.t = t;
  }
  return p.lastFoot.phase;
}
function handPose(B, D, s, skin, grip, wave) {
  const unit = (v) => {
    let k = hypot(...v) || 1;
    return v.map((x) => x / k);
  };
  const cross3 = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const axis = unit(D.map((v, j) => v - B[j]));
  const forward = unit([axis[0] * 0.78, axis[1] - 0.21 * (1 - wave), axis[2] * 0.74]);
  const out = unit(cross3(forward, [-s * (1 - wave), 0, wave]));
  const palm = unit(cross3(out, forward));
  const pt = (a, b, c) => D.map((v, i) => v + forward[i] * a + out[i] * b * -s + palm[i] * c);
  // Four metacarpals spread from the wrist into the knuckles.
  for (let i = 0; i < 4; i++) {
    const dx = (1.5 - i) * 0.0185,
      reach = [0.082, 0.086, 0.081, 0.073][i],
      len = [0.072, 0.081, 0.076, 0.061][i];
    let last = pt(reach, dx, 0.004 * abs(i - 1));
    beam(pt(-0.008, dx * 0.62, 0), last, 0.0175, skin, 7, 0.013);
    let x = reach,
      y = 0.004 * abs(i - 1);
    const bend = (grip ? 1 : 0.32 + i * 0.075) * (1 - wave);
    for (let j = 0; j < 3; j++) {
      const angle = bend * [0.91, 2.1, 2.91][j] + 0.04;
      const link = len * [0.46, 0.32, 0.22][j];
      x += link * cos(angle);
      y += link * sin(angle);
      let next = pt(x, dx * (1 + ((0.05 + 0.32 * wave) * (j + 1)) / 3), y);
      beam(last, next, 0.01 - j * 0.0011, skin, 6, 0.009 - j * 0.0011);
      last = next;
    }
  }
  let root = pt(0.029, 0.021, 0.011),
    mid = pt(0.056, 0.044 + 0.014 * wave, 0.023);
  beam(root, mid, 0.022, skin, 7, 0.0145);
  beam(
    mid,
    pt(0.086, 0.042 + 0.032 * wave - (grip ? 0.02 : 0), grip ? 0.049 : 0.032),
    0.0145,
    skin,
    7,
    0.01,
  );
}
function braidTemples(color, t, pace) {
  for (const s of [-1, 1])
    for (let thread = 0; thread < 3; thread++) {
      let last;
      for (let j = 0; j <= 15; j++) {
        let f = j / 15,
          a = (thread * ring) / 3 + f * 10.4,
          r = 0.009 - 0.003 * f;
        let p = [
          s * (0.095 + 0.006 * sin(PI * f) - 0.009 * f * f + r * cos(a)),
          0.154 - 0.131 * f,
          0.059 - 0.029 * f * f + r * sin(a) + 0.008 * f * pace * sin(6 * t + s),
        ];
        if (j)
          beam(last, p, 0.013 - f * 0.006, tone(color, 0.81 + thread * 0.12), 6, 0.0125 - f * 0.006);
        last = p;
      }
    }
}
