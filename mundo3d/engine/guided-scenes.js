function cordonGuide(dt, t) {
  const list = [
    [0, 6, 2, 1, 0],
    [9, 6, 23, 0, 0],
    [18.5, 6, 3, 0, 1],
    [27.2, 6, 3, 0, 1],
    [34.04, 5, 14, 0, 0],
    [40, 5, 21, 2, 0],
    [46.55, 5, 14, 1, 0],
    [52.55, 5, 2, 0, 0],
    [61.27, 6, 3, 0, 0],
    [66.21, 6, 3, 0, 1],
    [73.22],
  ];
  let k = clamp(
      list.findLastIndex((a) => a[0] <= t),
      0,
      9,
    ),
    [when, n, j, m, room] = list[k],
    span = list[k + 1][0] - when;
  let u = fraction((t - when) / span);
  u = 0.82 * u + 0.18 * tween(u);
  let cut = nodeAt !== k + 100;
  if (cut) {
    turningPage = true;
    nodeAt = k + 100;
    setEra(n, j);
    if (room) enterHall(1, true);
    rideType = m;
    walk.classList.toggle("riding", !!m);
    if (m && player.mode == 2) setMode(0, cam);
    if (!room && guidedView != null && m == 0) setMode(guidedView, cam);
    if (k == 8) setMode(2, cam);
    if (k == 9 && guidedView != null) home.mode = guidedView;
    gameLabels();
    rail();
    turningPage = false;
    $("wNote").hidden = true;
    hint.hidden = true;
    if (!k) note("WASD para tomar el control · La historia seguirá sonando", 3400);
  }
  let v = ride(j, u),
    tr = ride(j, 1),
    start = ride(j, 0),
    length = hypot(start.x - tr.x, start.z - tr.z);
  let h = 0.0;
  if (k == 0) {
    v = ride(j, 0.48 + u * 1.04);
    v.x += 0.85;
    v.a -= 0.47 * sin(u * PI);
    length *= 1.04;
  }
  if (k == 2) v = position([0.11, 2.4 - 2.24 * u, 0.021 + 0.42 * u, 0.18 + 1.289 * tween(1.34 * u)]);
  if (k == 3)
    v = position([-0.81, 2.32 - 3.49 * u, 0.13 + 0.346 * sin(u * PI), 0.012 + 0.136 * sin(u * PI)]);
  if (k == 4) v.a += 0.413 * sin(u * PI);
  if (k == 5) {
    v = ride(j, 0.388 + 1.08 * u);
    v.x += 1.25;
    v.a += 0.415 * sin(u * PI);
    length *= 1.08;
  }
  if (k == 6) v.a += 0.44 * sin(u * PI);
  if (k == 7) v.a += 0.168 * sin(u * PI);
  if (k == 8) {
    v = ride(j, 0.368 + 0.609 * u);
    v.p = 0.194 + 0.341 * u;
    v.a += 0.484;
  }
  if (k == 9) v = position([-0.29, 3.54 - 3.37 * u, 0.119 * cos(PI * u), 0.12 + 0.857 * tween(u)]);
  player.pitch = k == 1 ? -0.036 : -0.158;
  if (cut || abs(evalStep - t) > 1) {
    player.face = atan2(tr.x - start.x, start.z - tr.z);
    player.boom = null;
    player.pace = 0;
  } else h = actorStep(player, dt, v.x - cam.x, v.z - cam.z, false);
  if (m) {
    speedNow = length / span;
    axle = length * u;
  }
  cam = v;
  evalStep = t;
  return h;
}

function sceneGuide(dt) {
  if (!story || !escorted || audioEl.paused || lastSection < 0) return 0;
  let i = max(
      0,
      story.parts.findLastIndex((p) => p[2] <= audioEl.currentTime + 0.01),
    ),
    k = story.id,
    t = audioEl.currentTime,
    legs = suites[k],
    pair = legs[i % legs.length];
  if (k == 9 && t < 73.22 && !reduced) return cordonGuide(dt, t);
  let [j, n] = pair,
    p = story.parts[i],
    span = (story.parts[i + 1]?.[2] || story.duration) - p[2],
    sec = clamp(t - p[2], 0, span),
    u = sec / span;
  let room =
    { 9: { 4: 1 }, 2: { 1: 4 }, 4: { 6: 6 }, 5: { 7: 3 }, 13: { 6: 2 }, 10: { 1: 1 }, 28: { 4: 6 } }[
      k
    ]?.[i] || 0;
  let segment = u > 0.59 && span > 21 && !room ? 1 : 0,
    sid = i * 2 + segment,
    cut = nodeAt != sid;
  if (cut) {
    turningPage = true;
    nodeAt = sid;
    if (inside) leaveHall(false);
    rideType = 0;
    speedNow = 0;
    parked = null;
    if (room) n = clamp(n, rooms[room][2], rooms[room][3]);
    setEra(n, j);
    if (room) enterHall(room, true);
    $("wNote").hidden = true;
    hint.hidden = true;
    if (i == 0 && !segment)
      note(
        isContext(k)
          ? "Escena de contexto en Vitoria · El relato abarca otros lugares o fechas."
          : "Mira a tu alrededor · Al moverte seguirás escuchando en modo libre.",
        4700,
      );
    turningPage = false;
    evalStep = sec;
  }
  let q = sec - (segment ? 0.59 * span : 0),
    phase = fraction(q / (span * (segment ? 0.41 : 0.59)));
  let x = cam.x,
    z = cam.z,
    tr = ride(j, 1),
    start = ride(j, 0),
    length = hypot(start.x - tr.x, start.z - tr.z);
  let v = segment ? ride(j, 1) : ride(j, tween(min((sec * 0.92) / max(length, 5), 1)));
  if (room) {
    v = position([0.34 * sin(u * PI), 2.15 - 4.9 * tween(u), -0.71 * sin(u * ring), 0.12]);
    if (room == 1 || room == 6) {
      v = position([
        0.081 * sin(PI * u),
        2.48 - 2.2 * tween(min(1, u * 2)),
        0.32 * sin(u * PI),
        0.12 + 1.337 * tween(min(1, u * 3.1)) * (1 - tween((u - 0.61) / 0.39)),
      ]);
    } else v.p = 0.03 + 0.24 * sin(u * PI);
    player.pitch = -0.04 + 0.63 * sin(u * PI);
  } else {
    let sign = (i + j) % 2 == 0 ? 1 : -1;
    let sweep = segment ? -0.62 + 1.25 * tween(phase) : 0.18 * sin(phase * PI);
    if (!reduced) v.a += sign * sweep;
    v.p += 0.127 * sin(PI * phase);
    player.pitch = segment ? -0.04 + 0.21 * sin(PI * phase) : -0.155 + 0.105 * tween(phase);
  }
  let d = 0;
  if (openAt(v.x, v.z)) {
    if (cut || abs(evalStep - sec) > 1.1) {
      player.face = v.a;
      player.boom = null;
      player.pace = 0;
    } else d = actorStep(player, dt, v.x - x, v.z - z, false);
    cam = v;
  } else {
    cam.a = v.a;
    cam.p = v.p;
  }
  evalStep = sec;
  return d;
}
function isContext(n) {
  return [1, 6, 7, 12, 15, 16, 17, 18, 20, 22, 26, 27].includes(n);
}
function recommend() {
  if (inside) return rooms[inside][5];
  let closest = Array.from({ length: 16 }, (_, i) => [
    i,
    hypot(cam.x - walks[i][2][0], cam.z - walks[i][2][1]),
  ]).sort((a, b) => a[1] - b[1])[0][0];
  return epoch < 2 ? 2 : epoch < 5 ? 3 : [2, 3, 9, 9, 5, 5, 13, 18, 26, 4, 3, 3, 23, 11, 8, 28][closest];
}
