// real: ficha de la fachada fotografiada; entonces aquí solo se construyen el bajo y el alero.
function decorate(b, w, h, D, u, k, real, hue) {
  seed = Math.imul(u ? u.id : b.i + k * 41, 1973) >>> 0;
  let [age, storeys, cn, front, rgb, axes] = u?.d || [],
    early = epoch < 7,
    modern = epoch >= 13,
    late = epoch >= 9;
  let known = !!u && u.s != "revisar" && (age ? Number(dates[epoch]) >= age : epoch >= 8);
  const timber = early || b.i == 41575218 || b.i == 42093735,
    stonework = [42093735, 45783803, 440231255, 45690004, 41719931].includes(b.i);
  if (heritage(b, k, w, h, D, u)) return true;
  if (churchT[b.i]) {
    if (w < 3) return;
    let n = max(1, Math.round(w / 5.3)),
      v = w / n;
    for (let j = 0; j < n; j++) {
      let x = (j + 0.5) * v - w / 2;
      if (D < 78) {
        box(x - v * 0.46, -1, 0.27, 0.68, h * 0.94 + 1, 0.83, stone, 9);
        if (D < 48) goth(x, h * 0.48, 0.18, min(1.96, v * 0.46), h * 0.39);
        else panel(x, h * 0.45, 0.09, 1.69, h * 0.38, white, 43, true);
        if (((j == floor(n / 2) && w > 6) || (u && j == 0)) && D < 44) {
          let ww = min(3.21, v * 0.63);
          door(x, ww, ww * 1.52, true, wood);
          for (let q = 0; q < 3; q++)
            arch(
              x,
              ww * 0.75,
              0.29 + q * 0.067,
              ww + 0.44 + q * 0.36,
              ww * 0.78 + q * 0.19,
              0.19,
              stone,
              9,
              true,
            );
        }
      } else panel(x, h * 0.48, 0.05, 1.68, h * 0.3, white, 43, true);
    }
    return;
  }
  if (b.i === 578911086 && u && epoch >= 6 && w > 9) {
    cordonFront(w, h, D < 36);
    return;
  }
  if (u && modelFront(u, w, h, D, false, real)) return;
  if (real && D > REAL_LOW * 2.4) return;
  if (recent(b, real)) {
    recentFront(b, w, h, D, k, real, hue);
    return;
  }
  let detailed = D < 29,
    mid = D < 56,
    shade = hue ?? tint(known ? rgb : []),
    shut = pick([0x625338, 0x4d6357, 0x64392c, 0x786242, 0x53402d, 0x466064]),
    trim = timber ? 0x75533a : 0xdfd2ba,
    base = real ? real.base : min(3.63, h * 0.48);
  if (w < 2.1 || h < 3.65) return;
  let n = max(
      1,
      min(
        b.y === undefined ? 7 : 24,
        known && storeys && h / (storeys + 1) > 2.13 && h / (storeys + 1) < 4.8
          ? storeys
          : Math.round((h - base) / 2.94),
      ),
    ),
    step = (h - base - 0.26) / n;
  if (known && cn && abs(cn - h) < 1.9 && cn < h && cn > base + 2.25 * n) step = (cn - base - 0.17) / n;
  let cols = max(1, Math.round(w / (early ? 2.36 : 2.73))),
    keys =
      known &&
      axes?.length &&
      w / axes.length < 4.8 &&
      axes[0] * w > 0.61 &&
      (1 - axes.at(-1)) * w > 0.61 &&
      axes.every((a, j) => !j || (a - axes[j - 1]) * w > 1.33)
        ? axes
        : Array.from({ length: cols }, (_, i) => (i + 0.5) / cols);
  let gap = w / keys.length;
  panel(0, -1.2, 0.015, w, base + 1.22, real ? blendPaint(0xd2cbc0, real.color, 0.4) : stonework || early ? 0xd8b996 : 0xe9dbc6, early ? 7 : 9);
  if (!real) panel(
    0,
    base,
    0.028,
    w,
    h - base + 0.015,
    stonework ? stone : shade,
    stonework ? 9 : timber ? 4 : 16,
  );
  if (mid && real) box(0, base - 0.13, 0.06, w, 0.13, 0.2, stone, 9);
  else if (mid) {
    box(0, h - 0.2, 0.17, w + 0.06, 0.17, 0.48, wood, 18);
    if (detailed)
      for (let i = 0.18; i < w; i += 0.63) box(i - w / 2, h - 0.37, 0.23, 0.09, 0.19, 0.41, wood, 6);
    if (timber)
      for (let j = 0; j <= keys.length; j++) {
        let x = j * gap - w / 2;
        box(x, base, 0.092, 0.146, h - base, 0.15, wood, 6);
        if (detailed && j < keys.length)
          beam([x, base + 0.69, 0.175], [x + 0.72, base, 0.175], 0.077, wood, 4);
      }
    if (!timber)
      for (let s of [-1, 1]) box(s * (w - 0.24) * 0.5, base, 0.083, 0.24, h - base, 0.13, stone, 9);
    for (let j = 0; j < n; j++)
      if (timber || j == 0 || j == n - 1)
        box(0, base + j * step, 0.123, w, 0.14, 0.245, timber ? wood : 0xd9cbb7, timber ? 18 : 9);
  }
  const bal = (!early && rnd() < 0.86) || (epoch === 6 && rnd() < 0.19),
    framed = known && age > 1840 && age < 1940 && keys.length >= 2 && rnd() > 0.47;
  for (let j = 0; j < (real ? 0 : n); j++)
    for (let l = 0; l < keys.length; l++) {
      let x = (keys[l] - 0.5) * w,
        balc = bal && (j == 0 || (j == 1 && n >= 3)),
        hh = step * (balc ? 0.72 : 0.54),
        y = base + j * step + step * (balc ? 0.09 : 0.23),
        ww = min(1.29, gap * 0.47, 2 * (w * 0.5 - abs(x)) - 0.28);
      if (epoch < 6 && !stonework) {
        workshopBay(x, y, ww, hh, (b.i + l + j * 7) >>> 0, detailed);
        continue;
      }
      if (framed && l == 0 && j < n - 1 && mid) {
        box(x, y - 0.27, 0.3, ww + 0.64, step, 0.55, trim, 6);
        panel(x, y - 0.07, 0.605, ww + 0.44, step - 0.41, white, 42, true);
        for (let q of [-1, 0, 1])
          box(x + q * ww * 0.47, y - 0.075, 0.621, 0.062, step - 0.37, 0.081, shut, 6);
        box(x, y + step - 0.34, 0.32, ww + 0.76, 0.16, 0.71, trim, 6);
      } else if (detailed)
        windowF(
          x,
          y,
          0.136,
          ww,
          hh,
          trim,
          shut,
          gap > 2.31 && l > 0 && j < n - 1 ? 2 : 1,
          balc,
          modern,
        );
      else panel(x, y, 0.114, ww, hh, white, modern ? 42 : 40, true);
    }
  if (early && !stonework) earlyProjection(w, h, base, step, n, keys, D);
  if (!mid) {
    panel(0, 0.015, 0.07, 1.34, 2.52, wood, 6);
    return;
  }
  let store = late && rnd() < (modern ? 0.8 : 0.5) && w > 3.78 && w < 10 && base > (real ? 2.6 : 3.08);
  if (b.i == 41575218 && w >= 7) {
    door(0, min(4, w * 0.56), 3.49, false, 0x4b3226);
    for (let i of [-1, 1]) windowF(i * w * 0.39, 1.03, 0.09, 1.1, 1.6, trim, shut, 1);
    return;
  }
  if (store) shop(w, epoch >= 14 ? pick([12, 13, 14, 15, 4, 0]) : floor(rnd() * 10));
  else {
    let side = keys.length > 1 && w > 3.54 ? pick([-1, 1]) : 0,
      X = side < 0 ? keys[0] - 0.5 : side > 0 ? keys.at(-1) - 0.5 : 0;
    let sz = min(1.82, w * 0.53, max(1.02, w * (1 - 2 * abs(X)) - 0.43));
    if (detailed) door(w * X, sz, min(3.12, base - 0.29), early, shut);
    else panel(w * X, 0, 0.104, sz, 2.58, shut, 6);
    for (let ax of keys) {
      let x = (ax - 0.5) * w;
      if (abs(x - w * X) < 1.57) continue;
      if (epoch < 6 && !stonework) {
        workshopBay(
          x,
          0.931,
          min(gap * 0.68, 1.93),
          min(1.58, base - 1.22),
          (b.i + floor(ax * 137)) >>> 0,
          detailed && ptr < 265000 * 17,
          true,
        );
        continue;
      }
      windowF(
        x,
        0.83,
        0.116,
        min(gap * 0.54, 1.58),
        min(1.61, base - 0.98),
        trim,
        shut,
        detailed ? 1 : 0,
      );
      if (detailed) for (let i = -2; i <= 2; i++) panel(x + i * 0.18, 0.83, 0.19, 0.022, 1.57, iron);
    }
  }
  if (detailed && w > 3.8) {
    if (epoch >= 8) {
      let X = w / 2 - 0.16;
      if (!real) beam([X, 0, 0.187], [X, h - 0.2, 0.187], 0.054, 0x615b51, 6);
      if ((b.i + k) % 3 === 0) hanging(X - 0.23, 3.47, 0.18);
    } else if (rnd() < 0.29) barrel(w / 2 - 0.64, 0.56);
  }
}
// A lo lejos basta un hueco por ventana: sin ellos las casas parecían cajas en blanco.
function farWindows(b, y, top, only) {
  if (distanceFrom(b.x, b.z) - b.r > 330) return;
  for (const [k] of b.f) {
    if ((only !== undefined && k !== only) || realOf(b, k)) continue;
    const A = b.p[k],
      C = b.p[(k + 1) % b.p.length],
      w = hypot(C[0] - A[0], C[1] - A[1]),
      x = (A[0] + C[0]) / 2,
      z = (A[1] + C[1]) / 2;
    // Solo las caras vueltas hacia quien mira.
    if (w < 3 || (baseX - x) * (A[1] - C[1]) + (baseZ - z) * (C[0] - A[0]) < 0) continue;
    const floors = max(1, Math.round((top - y - 1) / 3.1)),
      step = (top - y - 0.6) / floors,
      columns = max(1, Math.round(w / 2.9));
    at(x, z, atan2(A[1] - C[1], C[0] - A[0]), () => {
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < columns; i++)
          panel(((i + 0.5) / columns - 0.5) * w, y + j * step + 0.8, 0.09, 1.05, step * 0.56, white, 40, true);
    });
  }
}
function building(b, D) {
  let q = b.p,
    church = churchT[b.i],
    H = b.h,
    y = grade(b.x, b.z),
    a = b.i;
  if (church && realMark(a)) return;
  seed = b.i * 57;
  if (!church && epoch < 7)
    H = min(
      b.h,
      epoch < 4
        ? 5.44 + rnd() * 1.7
        : epoch == 4
          ? 6.33 + rnd() * 2.2
          : epoch == 5
            ? 8.23 + rnd() * 2.1
            : 9.55 + rnd() * 2.5,
    );
  if (church && epoch < 5) H = min(H, 8.5 + (epoch - 2) * 3.35);
  // Con `y`, edificio del catastro con año y altura medida: mundo3d/tools/alrededores.py.
  const dated = b.y !== undefined;
  if (epoch >= 7 && epoch <= 8 && !church && !dated) H = min(H, 14.2);
  if (epoch >= 9 && !church) {
    let heights = b.f
      .flatMap((f) => f[1])
      .map((e) => geo.U[e[1]])
      .filter(
        (r) =>
          r.s != "revisar" &&
          r.d[2] &&
          abs(r.d[2] - H) < 4 &&
          (!r.d[0] || r.d[0] <= Number(dates[epoch])),
      )
      .map((r) => r.d[2]);
    if (heights.length) H = heights.reduce((s, n) => s + n, 0) / heights.length;
  }
  if (a == 578911086 && epoch >= 6) H = 15.3;
  // Antes de la obra actual había casas más bajas en el mismo solar.
  if (epoch >= 7 && epoch < b.e) H = min(H, 9.5 + (b.i % 7) * 0.8);
  const eave = realHeight(b);
  // Cuerpos sueltos del plano que en la malla no son un edificio aparte.
  if (realBuilt && epoch >= REAL_FROM && !eave && !church && b.r < 4 && b.h > 7) return;
  if (eave) H = eave - y;
  let top = y + max(H, 3.9),
    col = church ? stone : pick(dated && b.y > 1950 ? [0xb58a6d, 0xd6c6ab, 0xc4a183, 0xdcd3c2, 0xa87a5e] : [0xd7cec0, 0xcebba8, 0xcfc8b2, 0xdfc79c, 0xbeb9ac]),
    mat = church || (a === 553556829 && epoch >= 7) ? 9 : epoch < 6 ? 7 : 16;
  const flat = dated && !b.n;
  let apex = [b.x, top + (church ? 4.7 : flat ? 0.12 : 2.1), b.z];
  for (let k = 0; k < q.length; k++) {
    let A = q[k],
      C = q[(k + 1) % q.length],
      B = [A[0], top, A[1]],
      F = [C[0], top, C[1]],
      base = min(grade(...A), grade(...C), y) - 2;
    const real = realOf(b, k);
    if (!real) quad([A[0], base, A[1]], [C[0], base, C[1]], F, B, realHue(b, k) ?? (eave ? realColour(b, col) : col), mat);
    else if (real.eave < top - 0.25)
      quad([A[0], real.eave - 0.1, A[1]], [C[0], real.eave - 0.1, C[1]], F, B, real.color, 16);
    tr(B, F, apex, flat ? 0xaaa59b : 0xd18c66, flat ? 16 : epoch <= 2 ? 12 : 11);
  }
  if (D > 100 && !church) {
    if (D > 1e2 && epoch >= 5) farWindows(b, y, top);
    return;
  }
  for (let [k, units] of b.f) {
    const real = realOf(b, k);
    if (real && !real.low) continue;
    let A = q[k],
      C = q[(k + 1) % q.length],
      dx = C[0] - A[0],
      dz = C[1] - A[1],
      w = hypot(dx, dz),
      a = atan2(-dz, dx);
    if (distSegment(baseX, baseZ, A, C) > sq(church ? 119 : 91)) {
      if (!church && epoch >= 5) farWindows(b, y, top, k);
      continue;
    }
    let parts = units.length ? units : [[0.5, -1]];
    if (!units.length && !church && w > 12 && b.i != 41575218)
      parts = Array.from({ length: Math.round(w / 7) }, (_, j) => [(j + 0.5) / Math.round(w / 7), -1]);
    let split = [0];
    for (let j = 1; j < parts.length; j++) {
      let [r, i] = parts[j - 1],
        [s, l] = parts[j],
        p = (r + s) * 0.5;
      if (units.length && s - r > 0.035) {
        let t = geo.U[i].d[3],
          v = geo.U[l].d[3];
        if (t && v && epoch >= 8) p = 0.52 * p + 0.48 * (r + ((s - r) * t) / (t + v));
      }
      split.push(
        max(
          split[j - 1] + min(2 / w, 1 / parts.length),
          min(1 - (parts.length - j) * min(2 / w, 1 / parts.length), p),
        ),
      );
    }
    split.push(1);
    for (let j = 0; j < parts.length; j++) {
      let t = (split[j] + split[j + 1]) * 0.5,
        x = A[0] + dx * t,
        z = A[1] + dz * t,
        f = grade(x, z),
        width = (split[j + 1] - split[j]) * w,
        d = distanceFrom(x, z);
      if (d > 99 || width < 1.6) continue;
      if (real) real.base = clamp(real.low - f, 1.9, 5.8);
      at(x, z, a, () => decorate(b, width, top - f, d, geo.U[parts[j][1]], k + j, real, realHue(b, k)), f);
    }
  }
  if (church && epoch >= 5) {
    let [x, z, r] = church;
    if (a != 41719930 || epoch >= 9) atGrade(x, z, -0.11, () => tower(0, 0), r);
  }
}
function epochWall() {
  let path = geo.zones[0];
  for (let k = 1; k < path.length; k++) {
    let a = path[k - 1],
      b = path[k],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      w = hypot(dx, dz),
      n = Math.ceil(w / 2.6);
    for (let j = 0; j < n; j++) {
      let x = a[0] + (dx * (j + 0.5)) / n,
        z = a[1] + (dz * (j + 0.5)) / n;
      if (
        distanceFrom(x, z) > 137 ||
        (zone(x, z) & 3) >= 2 ||
        polys.some((b) => contains(b, x, z, 1.35))
      )
        continue;
      atGrade(x, z, atan2(-dz, dx), () => {
        let H = j == 0 ? 7 : 4.9;
        box(0, -1.47, 0, w / n + 0.02, H + 1.47, 1.5, stone, 7, true);
        for (let i of [-0.25, 0.25]) box((w * i) / n, H, 0, 0.68, 0.67, 1.51, stone, 7);
      });
    }
  }
}
// Muro, enlosado del borde y balaustrada de una terraza.
function terrace(t) {
  const up = (x) => t.level[0] + t.level[1] * (x - t.level[2]);
  for (let j = 1; j < t.edge.length; j++) {
    const [A, C] = [t.edge[j - 1], t.edge[j]],
      w = hypot(C[0] - A[0], C[1] - A[1]),
      ex = (C[0] - A[0]) / w,
      ez = (C[1] - A[1]) / w,
      back = t.back,
      y0 = up(A[0]),
      y1 = up(C[0]);
    quad([A[0], t.foot - 2, A[1]], [C[0], t.foot - 2, C[1]], [C[0], y1, C[1]], [A[0], y0, A[1]], 0xcfc5b4, 9);
    quad(
      [A[0], y0 + 0.02, A[1]],
      [C[0], y1 + 0.02, C[1]],
      [C[0] + ez * back, y1 + 0.02, C[1] - ex * back],
      [A[0] + ez * back, y0 + 0.02, A[1] - ex * back],
      0xc6cace,
      epoch >= 14 ? 3 : 2,
    );
    if (distanceFrom((A[0] + C[0]) / 2, (A[1] + C[1]) / 2) > 130) continue;
    const near = distanceFrom((A[0] + C[0]) / 2, (A[1] + C[1]) / 2) - w / 2 < 45;
    at(A[0] + ex * (w / 2), A[1] + ez * (w / 2), atan2(-ez, ex), () => {
      const rise = (x) => (y0 + y1) / 2 + ((y1 - y0) * x) / w,
        n = Math.round(w / 4.6);
      for (let i = 0; i <= n; i++) {
        const x = (i / n - 0.5) * w,
          y = rise(x);
        box(x, y, -0.22, 0.5, 1.12, 0.5, stone, 9);
        box(x, y + 1.12, -0.22, 0.62, 0.13, 0.62, stone, 9);
        ball(x, y + 1.44, -0.22, 0.2, 0.22, 0.2, 0xcfc4b2, 7);
        if (i === n) break;
        const m = x + w / n / 2,
          q = rise(m);
        box(m, q, -0.22, w / n - 0.5, 0.2, 0.34, stone, 9);
        box(m, q + 0.9, -0.22, w / n - 0.5, 0.16, 0.36, stone, 9);
        const k = near ? 11 : 0;
        for (let l = 0; l < k; l++) box(x + 0.42 + (l * (w / n - 0.84)) / (k - 1), q + 0.2, -0.22, 0.13, 0.7, 0.13, stone, 9);
        if (!near) panel(m, q + 0.2, -0.2, w / n - 0.5, 0.7, 0x8d867a, 9);
      }
    });
  }
}
function surroundings() {
  for (const t of geo.terraces) if (epoch >= t.t && distanceFrom(t.edge[0][0] + 20, t.edge[0][1]) < 170) terrace(t);
  if (epoch < 2 && distanceFrom(18, -134) < 148) atGrade(18, -134, 0, village);
  if (epoch >= 2 && epoch <= 5) epochWall();
  if (epoch === 15) recoveredGarden();
  if (epoch >= 7 && distanceFrom(40, 295) < 124) atGrade(40, 295, -0.116, square);
  if (epoch >= 4 && epoch <= 10 && distanceFrom(167, 275) < 159)
    at(121, 221, 0, convent, terrain(166, 275), 1.85);
  if (epoch >= 10 && epoch <= 12 && distanceFrom(215, 396) < 140) {
    at(190, 258, 0, market, grade(215, 379), 1.54);
    for (let i of [-1, 1]) {
      atGrade(216 + i * 11, 372, PI, () => stall(0, 0, 0, i == 1 ? 0x993c2c : 0x5c7846));
      atGrade(216 + i * 7, 372, 0, () => lamp(0, 0));
    }
  } else if (epoch >= 14 && distanceFrom(215, 397) < 118) {
    atGrade(216, 399, -0.12, () => {
      for (let j = 0; j < 7; j++)
        box(0, -0.8, 12 + j * 0.89, 36 + j * 1.6, 1 + j * 0.29, 0.94, 0xcca185, 9, true);
      for (let i of [-1, 1])
        for (let j = 0; j < 5; j++)
          box(i * (17 + j * 0.89), -0.9, 0, 0.96, 1.2 + j * 0.25, 24, 0xd5a39a, 9, true);
    });
  }
  if (epoch >= 11 && distanceFrom(-36, 279) < 115) {
    atGrade(-36, 279, -0.19, () => {
      for (let i = 0; i < 5; i++)
        box(0, -1 + i * 0.36, 0, 7 - i * 0.59, 1.39, 7 - i * 0.59, stone, 9, true);
      box(0, 1.7, 0, 3.8, 4, 3.8, stone, 9);
      box(0, 5.67, 0, 4.52, 0.46, 4.52, stone, 9);
      box(0, 6.12, 0, 2.1, 3.92, 2.1, stone, 9);
      box(0, 10, 0, 2.73, 0.42, 2.73, stone, 9);
      for (let j = 0; j < 8; j++)
        at(0, 0, (j * PI) / 4, () => {
          form(
            0,
            2.26,
            [
              [1.54, 0.48],
              [2.5, 0.34],
              [3.3, 0.46],
              [3.69, 0.13],
            ],
            0x625e51,
            8,
          );
          ball(0, 3.8, 2.26, 0.205, 0.28, 0.21, 0x544d42, 7);
        });
      form(
        0,
        0,
        [
          [10.42, 0.84],
          [11.8, 0.47],
          [12.72, 0.59],
          [13, 0.24],
        ],
        0x626055,
        10,
      );
      ball(0, 13.2, 0, 0.28, 0.37, 0.31, 0x595749);
      for (let i of [-1, 1]) beam([i * 0.41, 12.53, 0], [i * 1.22, 13.32, 0], 0.17, 0x565947);
    });
  }
  if (epoch >= 9 && epoch <= 11 && distanceFrom(40, 295) < 71)
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++)
        atGrade(40 + s * 22, 282 + j * 8, -s * half, () => stall(0, 0, 0, j % 2 ? 0xa47648 : 0x8c4335));
  if (epoch >= 4 && distanceFrom(173, 112) < 76) {
    let x = 177.8,
      z = 120;
    atGrade(x, z, -1.34, () => {
      if (epoch < 12) cart(0, 0, 0);
      else bike(0, 0, 0, 0x526862);
    });
  }
  let greens = 0;
  if (epoch >= 8 && epoch <= 12 && distanceFrom(20, -145) < 91)
    for (let j of [9, 20, 31, 42]) atGrade(j, -148, 0, () => tree(0, 0, 9));
  if (epoch >= 8)
    for (let [x, z] of geo.trees)
      if (!besideGarden(x, z) && distanceFrom(x, z) < 73 && greens++ < 35 && openAt(x, z))
        atGrade(x, z, 0, () => tree(0, 0, 5.9 + rnd() * 3.6));
  for (let i = floor(baseX / 14) - 8; i <= floor(baseX / 14) + 8; i++)
    for (let j = floor(baseZ / 14) - 8; j <= floor(baseZ / 14) + 8; j++) {
      seed = 32113 * i + 573 * j;
      let x = i * 14 + rnd() * 12,
        z = j * 14 + rnd() * 12;
      if (
        (epoch < 2 || epoch < zone(x, z) >> 2) &&
        distanceFrom(x, z) < 100 &&
        hypot(x - 18, z + 134) > 34 &&
        openAt(x, z) &&
        (zone(x, z) & 3) < 2 &&
        rnd() < 0.59
      )
        atGrade(x, z, 0, () => tree(0, 0, 4 + rnd() * 6));
    }
}

// Bajos exteriores de la Plaza Nueva, delante del muro que levanta square().
function outerFronts() {
  for (const i of squares)
    for (const f of Object.values(realTable.get(i) || {})) {
      if (!f.low || !outward(f) || distanceFrom(f.x, f.z) - f.w / 2 > REAL_LOW * 2) continue;
      const n = max(1, Math.round(f.w / 7)),
        turn = atan2(f.out[0], f.out[1]);
      for (let j = 0; j < n; j++) {
        const s = ((j + 0.5) / n - 0.5) * f.w,
          x = f.x + f.out[1] * s + f.out[0] * REAL_OUTER,
          z = f.z - f.out[0] * s + f.out[1] * REAL_OUTER,
          y = grade(x, z);
        f.base = clamp(f.low - y, 1.9, 5.8);
        at(x, z, turn, () => decorate(f.b, f.w / n, f.eave - y, distanceFrom(x, z), undefined, f.k * 7 + j, f, f.color), y);
      }
    }
}

// Volúmenes sencillos del resto del casco: cierran la vista de plazas y calles largas.
function farHouses() {
  for (const b of active) {
    const D = distanceFrom(b.x, b.z);
    if (D < b.r + 140 || D > 720 || squares.includes(b.i) || ptr > 330000 * 17) continue;
    building(b, 1e3);
    const church = churchT[b.i];
    if (church && !realMark(b.i) && epoch >= 5 && (b.i != 41719930 || epoch >= 9))
      atGrade(church[0], church[1], -0.11, () => tower(0, 0), church[2]);
  }
}
function build(n, cam = { x: 173, z: 113 }) {
  if (inside) return roomBuild();
  baseX = cam.x;
  baseZ = cam.z;
  loaded = true;
  epoch = n;
  realBuilt = realReady && realWanted();
  marksBuilt = realBuilt ? realMarks.size : 0;
  seed = 202;
  bulbList = [];
  blocks = [];
  people = [];
  bends.fill(0);
  ptr = 0;
  transform = [0, 0, 1, 0, 0, 1];
  active = geo.B.filter((b) => availability(b));
  polys = active.filter((b) => !squares.includes(b.i) && distanceFrom(b.x, b.z) < b.r + 140);
  if (annex()) active = polys = [];
  surface();
  if (annex()) ensanche();
  else {
    surroundings();
    alleyScenery();
  }
  cast();
  if (!annex()) villagers();
  let workAt = ptr / 17;
  if (!annex()) makeWork();
  engine.workarea(workAt, ptr / 17);
  let ordered = polys.map((b) => [b, distanceFrom(b.x, b.z) - b.r]).sort((a, b) => a[1] - b[1]);
  for (let [b, d] of ordered) if (ptr < 298000 * 17) building(b, d);
  if (realBuilt && epoch >= REAL_FROM && distanceFrom(40, 295) < 170) outerFronts();
  if (!annex() && gpuReady()) farHouses();
  solid = ptr / 17;
  staticVersion++;
  if (solid > 362000) throw Error("Escena excesiva " + solid);
  setClimate(0, true);
}
let ownShadow = 0;
function render(cam, time, w, h, high = 1) {
  if (!cam.actor && distanceFrom(cam.x, cam.z) > 13.5) build(epoch, cam);
  else if (!inside && realWanted() && realReady && (!realBuilt || (marksBuilt !== realMarks.size && !marksLoading))) build(epoch, { x: baseX, z: baseZ });
  if (!inside) setClimate(time);
  ptr = solid * 17;
  bends.fill(0, solid * 3);
  ownShadow = 0;
  if (rideType) {
    if (!cam.body) engine.actor(0, 0, 0, 0, 0, 0, 0, 0, 0);
    conveyance(cam.actor, time, rideType, player.face, cam.body, axle, speedNow);
  } else if (cam.body) drawPlayer(cam.actor, time);
  else if (cam.actor && !inside && gpuReady()) {
    // En primera persona no se ve el cuerpo, pero sí su sombra.
    player.face = cam.a;
    drawPlayer(cam.actor, time);
    ownShadow = ptr / 17 - solid;
  } else engine.actor(0, 0, 0, 0, 0, 0, 0, 0, 0);
  if (!inside && hitched() && hypot(cam.x - parked.x, cam.z - parked.z) < 39)
    conveyance(parked, time, parked.kind, parked.a, false);
  if (inside) roomMotion(cam, time);
  else animate(cam, time);
  if (ptr > arr.length) throw Error("capacity");
  let f = max(w * 0.64, h * 0.84) * (cam.zoom || 1);
  const lit = sunFrame(cam, w, h, f, time);
  if (lit) return lit;
  wakeClassic();
  engine.draw(
    ptr / 17,
    w,
    h,
    cam.x,
    grade(cam.x, cam.z) + (cam.y || 1.64),
    cam.z,
    cos(cam.a),
    sin(cam.a),
    cos(cam.p),
    sin(cam.p),
    f,
    high,
  );
  if (!inside) precipitation(time);
  return new Uint8ClampedArray(mem, engine.buffer(), w * h * 4);
}
