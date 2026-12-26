const player = {
  mode: 2,
  persona: 0,
  palette: 0,
  side: 1,
  range: 1,
  face: 0,
  pitch: -0.173,
  phase: 0,
  pace: 0,
  run: 0,
  vx: 0,
  vz: 0,
  dist: 0,
  vel: 0,
  air: 0,
  impact: 0,
  twist: 0,
  wave: 0,
  clock: 0,
  level: null,
  boom: null,
  carry: 0,
  lateral: 0.25,
  shrug: 0,
};
const views = ["Seguimiento", "Al hombro", "Primera persona"];
let sight = null,
  protect = [],
  staticVersion = 0,
  castVersion = -1;
function spawnAt(p, realign = true) {
  let a = player;
  if (realign) {
    a.face = p.a;
    a.pitch = -0.173;
  }
  a.boom = a.level = null;
  a.vx = a.vz = a.phase = a.vel = a.air = a.twist = a.run = a.pace = a.impact = a.wave = 0;
  a.lateral = a.side * (a.mode === 1 ? 0.49 : 0.25);
  a.carry = 0;
  sight = null;
}
function resetStride() {
  player.vx = player.vz = 0;
}
function setMode(mode, p) {
  let a = player;
  if (mode === 2 && a.mode !== 2) p.p = 0.066;
  else if (a.mode === 2) {
    a.face = p.a;
    a.pitch = -0.173;
  }
  if (mode !== 2) a.pitch = mode === 1 ? -0.083 : -0.173;
  a.mode = mode;
  a.boom = null;
  a.range = 1;
  p.zoom = 1;
}
function jumpUp() {
  let a = player;
  if (a.air > 0 || a.vel > 0 || a.impact > 0.5) return false;
  a.vel = 3.56;
  a.impact = 0;
  return true;
}
function moveAvatar(p, dx, dz) {
  const steps = max(1, Math.ceil(hypot(dx, dz) / 0.105));
  for (let j = 0; j < steps; j++) {
    const X = p.x + dx / steps,
      Z = p.z + dz / steps;
    if (openAt(X, Z)) {
      p.x = X;
      p.z = Z;
    } else if (openAt(X, p.z)) p.x = X;
    else if (openAt(p.x, Z)) p.z = Z;
  }
}
function actorStep(a, dt, dx, dz, slope) {
  const d = hypot(dx, dz),
    v = d / max(0.0001, dt),
    fall = a.air > 0;
  if (d > 0.00001) {
    let angle = atan2(dx, -dz),
      delta = lineAngle(a.face, angle);
    a.face += delta * (1 - Math.exp(-dt * (abs(delta) > 1.24 ? 17 : 11)));
    a.twist = ease(a.twist, max(-1, min(1, delta)), 11, dt);
  } else a.twist = ease(a.twist, 0, 9, dt);
  a.pace = ease(a.pace, fraction(v / 0.98), 20, dt);
  a.run = ease(a.run, fraction((v - 2.03) / 2.54), 10, dt);
  a.impact = max(0, a.impact - dt * 4.4);
  if (a.vel || fall) {
    a.air += dt * (a.vel - 4.905 * dt);
    a.vel -= 9.81 * dt;
    if (a.air <= 0) {
      a.air = a.vel = 0;
      a.impact = 1;
    }
  }
  a.phase +=
    ((d * ring) / (strideLength(a.run, slope) * actorScale(a.persona))) *
    (1 - 0.73 * fraction(a.air * 5));
  if (a.phase > ring) a.phase -= ring;
  a.dist += d;
  a.clock += dt;
  a.wave = max(0, a.wave - dt);
  return d;
}
function walkInput(p, dt, forward, strafe, axis, sprint, look, reduced = false) {
  let a = player,
    n = max(1, hypot(forward, strafe)),
    speed = (sprint ? 4.92 : 1.75) / n;
  let x = p.x,
    z = p.z;
  p.a += axis * dt * 1.86;
  let yaw = look ?? p.a;
  let vx = (sin(yaw) * forward + cos(yaw) * strafe) * speed,
    vz = (-cos(yaw) * forward + sin(yaw) * strafe) * speed;
  if (forward || strafe) {
    const slope = inclineAt(x, z, vx / speed, vz / speed);
    const factor = 1 - min(0.34, max(0, slope) * 1.31 + max(0, -slope) * 0.53);
    vx *= factor;
    vz *= factor;
  }
  if (a.air > 0.06) {
    vx = a.vx * 0.64 + vx * 0.36;
    vz = a.vz * 0.64 + vz * 0.36;
  }
  let steps = Math.ceil(dt / 0.025) || 1,
    d = dt / steps;
  for (let j = 0; j < steps; j++) {
    let k = forward || strafe ? 14 : 23;
    a.vx = ease(a.vx, vx, k, d);
    a.vz = ease(a.vz, vz, k, d);
    if (abs(a.vx) < 0.007) a.vx = 0;
    if (abs(a.vz) < 0.007) a.vz = 0;
    let X = p.x,
      Z = p.z;
    if (a.vx || a.vz) moveAvatar(p, a.vx * d, a.vz * d);
    actorStep(a, d, p.x - X, p.z - Z, inclineAt(p.x, p.z, sin(a.face), -cos(a.face)));
  }
  p.y = 1.64 + (reduced ? 0 : 0.021 * cos(a.phase * 2) * a.pace);
  return hypot(p.x - x, p.z - z);
}
// Cache bounds of groups of nearby static triangles. Intersect the actual scene, including shop fronts and porches.
function prepBoom() {
  protect.length = 0;
  castVersion = staticVersion;
  for (let i = 0; i < solid * 17; i += 17 * 40) {
    let hi = min(i + 17 * 40, solid * 17),
      x0 = 1e6,
      x1 = -1e6,
      y0 = 1e6,
      y1 = -1e6,
      z0 = 1e6,
      z1 = -1e6;
    for (let j = i; j < hi; j += 17) {
      let x = arr[j],
        y = arr[j + 1],
        z = arr[j + 2];
      x0 = min(x0, x, arr[j + 5], arr[j + 10]);
      x1 = max(x1, x, arr[j + 5], arr[j + 10]);
      z0 = min(z0, z, arr[j + 7], arr[j + 12]);
      z1 = max(z1, z, arr[j + 7], arr[j + 12]);
      y0 = min(y0, y, arr[j + 6], arr[j + 11]);
      y1 = max(y1, y, arr[j + 6], arr[j + 11]);
    }
    if (x1 > baseX - 23 && x0 < baseX + 23 && z1 > baseZ - 23 && z0 < baseZ + 23)
      protect.push({ i, hi, x0, x1, y0, y1, z0, z1 });
  }
}
function traceBoom(x, y, z, dx, dy, dz, limit = 1) {
  let X = x + dx,
    Y = y + dy,
    Z = z + dz,
    L = min(x, X),
    R = max(x, X),
    T = max(y, Y),
    B = min(y, Y),
    S = max(z, Z),
    N = min(z, Z);
  for (let b of protect) {
    if (b.x1 < L || b.x0 > R || b.y0 > T || b.y1 < B || b.z1 < N || b.z0 > S) continue;
    for (let j = b.i; j < b.hi; j += 17) {
      let v0 = arr[j],
        v1 = arr[j + 1],
        v2 = arr[j + 2],
        x1 = arr[j + 5],
        y1 = arr[j + 6],
        z1 = arr[j + 7],
        x2 = arr[j + 10],
        y2 = arr[j + 11],
        z2 = arr[j + 12];
      if (
        max(v0, x1, x2) < L ||
        min(v0, x1, x2) > R ||
        max(v1, y1, y2) < B ||
        min(v1, y1, y2) > T ||
        max(v2, z1, z2) < N ||
        min(v2, z1, z2) > S
      )
        continue;
      let a = x1 - v0,
        c = y1 - v1,
        d = z1 - v2,
        e = x2 - v0,
        f = y2 - v1,
        g = z2 - v2,
        u = dy * g - dz * f,
        v = dz * e - dx * g,
        w = dx * f - dy * e,
        det = a * u + c * v + d * w;
      if (abs(det) < 1e-8) continue;
      let A = x - v0,
        C = y - v1,
        D = z - v2,
        U = (A * u + C * v + D * w) / det;
      if (U < 0 || U > 1) continue;
      let q = C * d - D * c,
        r = D * a - A * d,
        s = A * c - C * a,
        V = (dx * q + dy * r + dz * s) / det;
      if (V < 0 || U + V > 1) continue;
      let dist = (e * q + f * r + g * s) / det;
      if (dist > 0 && dist < limit) limit = dist;
    }
  }
  return limit;
}
function frameEye(p, w, h, dt = 0.016, reduced = false, freeze = false) {
  if (distanceFrom(p.x, p.z) > 13.5) build(epoch, p);
  let a = player,
    base = grade(p.x, p.z),
    s = sin(p.a),
    c = cos(p.a);
  let highMount = rideType == 1 ? 0.692 : rideType ? 0.365 : 0;
  if (a.mode == 2) {
    // El balanceo del paso: dos subidas por zancada y un vaivén lateral de un centímetro.
    const gait = reduced || rideType || a.air > 0 ? 0 : a.pace,
      sway = gait * sin(a.phase) * (0.011 + a.run * 0.012);
    return {
      ...p,
      x: p.x + c * sway,
      z: p.z + s * sway,
      y:
        (rideType ? 1.64 + highMount : p.y || 1.64) +
        a.air +
        gait * cos(a.phase * 2) * (0.013 + a.run * 0.024) -
        (reduced ? 0 : a.impact * 0.043),
      zoom: (p.zoom || 1) * (1 - (reduced ? 0 : a.run * 0.05)),
      body: false,
    };
  }
  if (castVersion !== staticVersion) prepBoom();
  let over = a.mode === 1,
    scale = max((w * 0.64) / h, 0.84),
    lift = base;
  if (a.level == null || reduced || freeze) a.level = base;
  else a.level = ease(a.level, base, 14, dt);
  let jump = a.air * (reduced ? 0.86 : 0.61),
    k = over ? 0.53 : 1;
  let len =
    (rideType == 2
      ? over
        ? 3.4
        : 5.54
      : rideType
        ? over
          ? 2.45
          : 4.48
        : inside
          ? over
            ? 1.55
            : 2.79
          : over
            ? 1.89
            : 3.29) *
    min(scale, 1.58) *
    a.range *
    (over || w >= h ? 1 : 1.24);
  let pitch = a.pitch,
    soft = tween((pitch - 0.095) / 0.55);
  let focus = (over ? 1.442 : 1.201) + highMount + a.level + 0.297 * soft + jump;
  let lateral =
    (rideType == 2 ? 0.82 : over ? 0.49 : 0.258) *
    a.side *
    min(1, (w / h) * 0.98) *
    min(a.range, 1) *
    (0.99 - 0.8 * soft);
  if (freeze || reduced) a.lateral = lateral;
  else a.lateral = ease(a.lateral, lateral, 12, dt);
  let offset = a.lateral,
    back = len * cos(pitch),
    dy = -len * sin(pitch);
  let dx = -s * back + c * offset,
    dz = c * back + s * offset;
  let alt = grade(p.x + dx, p.z + dz);
  dy = max(dy, alt + 0.32 - focus);
  let full = hypot(dx, dz, dy);
  let limit = traceBoom(p.x, focus, p.z, dx, dy, dz);
  for (let side of [-0.119, 0.119]) {
    limit = traceBoom(p.x + side * c, focus, p.z + side * s, dx, dy, dz, limit);
    limit = traceBoom(p.x, focus + side, p.z, dx, dy, dz, limit);
  }
  let allowed = limit < 0.99999 ? max(0, limit * full - 0.179) : full;
  if (freeze || reduced || a.boom == null || allowed < a.boom) a.boom = allowed;
  else a.boom = ease(a.boom, allowed, 6.7, dt);
  let f = min(1, a.boom / full),
    squeeze = tween((1.24 - a.boom) / 0.66),
    y = focus + dy * f;
  let x = p.x + dx * f,
    z = p.z + dz * f;
  let one = a.boom < 0.82;
  if (one) {
    x = p.x;
    z = p.z;
    y = base + 1.603 + jump + highMount;
    pitch = max(pitch, -0.62);
  } else {
    // Preserve the vertical space above the head as the boom compresses.
    y += squeeze * 0.153;
    pitch += tween(1 - f) * 0.065;
  }
  return {
    x,
    z,
    y: y - grade(x, z),
    a: p.a,
    p: pitch,
    zoom: 1 - (reduced ? 0 : a.run * 0.063),
    body: !one,
    distance: a.boom,
  };
}
function playFrame(p, time, w, h, high = 1, dt = 0.016, reduced = false, freeze = false) {
  sight = frameEye(p, w, h, dt, reduced, freeze);
  sight.actor = p;
  return render(sight, time, w, h, high);
}
