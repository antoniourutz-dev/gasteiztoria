const reportMap = new Map(geo.B.map((b) => [b.i, b]));
async function artisanal(create) {
  let a = create(512, 512),
    c = a.getContext("2d");
  c.fillStyle = "#153544";
  c.fillRect(0, 0, 512, 512);
  c.font = "bold 34px Georgia";
  c.fillStyle = c.strokeStyle = "#fff6df";
  c.textAlign = "center";
  c.lineWidth = 1.5;
  for (let i = 0; i < 100; i++) {
    let x = (i % 10) * 51,
      y = floor(i / 10) * 51;
    c.strokeRect(x + 3, y + 3, 45, 45);
    c.fillText(String(i), x + 25.5, y + 37, 40);
  }
  upload(70, a);
  a = create(512, 512);
  c = a.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "#234d53";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = c.strokeStyle = "#ffedc5";
  c.textAlign = "center";
  c.lineWidth = 2;
  c.scale(1, 0.5);
  [
    "CUCHILLERÍA",
    "HERRERÍA",
    "ZAPATERÍA",
    "CORRERÍA",
    "PINTORERÍA",
    "SANTA MARÍA",
    "SANTO DOMINGO",
    "LAS ESCUELAS",
  ].forEach((n, j) => {
    c.strokeRect(4, 4 + j * 64, 503, 56);
    c.font = "bold 43px Georgia";
    c.fillText(n, 256, j * 64 + 49, 488);
  });
  c.resetTransform();
  c.fillStyle = "#413026";
  c.fillRect(0, 256, 512, 256);
  c.fillStyle = "#eddbb6";
  c.font = "bold 29px Georgia";
  c.fillText("ULTRAMARINOS", 368, 285, 254);
  c.font = "bold 36px Georgia";
  c.fillText("O C H O A", 368, 319, 253);
  c.font = "bold 26px Georgia";
  c.fillText("CIMA", 108, 385);
  upload(71, a);
  const art = refs.find((r) => r.id === "tienda-34816");
  if (art) {
    const im = new Image();
    im.src = art.src;
    try {
      await im.decode();
      c.drawImage(im, 33, 144, 332, 791, 3, 262, 103, 244);
      c.drawImage(im, 386, 167, 297, 732, 111, 262, 103, 244);
      upload(71, a);
      need = true;
    } catch {
      /* El comercio conserva su rótulo si la foto no está disponible. */
    }
  }
}
function plaque(u, w, base) {
  let num = parseInt(u.a.split(",")[1]);
  if (!num || num > 99 || epoch < 8) return;
  function sign(W, H, x, y, t, u, v, du, dv) {
    let a = [x - W / 2, y, 0.294],
      b = [x + W / 2, y, 0.294],
      c = [x + W / 2, y + H, 0.294],
      d = [x - W / 2, y + H, 0.294];
    for (let q of [
      [a, b, c],
      [a, c, d],
    ]) {
      for (let p of q) vertex(p, u + (p == b || p == c ? du : 0), v + (p == a || p == b ? dv : 0));
      buf[ptr++] = 0xe2ddd1;
      buf[ptr++] = t;
    }
    box(x, y, 0.238, W + 0.03, H, 0.102, 0xf7deba);
  }
  sign(
    0.265,
    0.247,
    w / 2 - 0.37,
    min(2.42, base - 0.5),
    70,
    ((num % 10) * 51 + 1) / 512,
    (floor(num / 10) * 51 + 1) / 512,
    49 / 512,
    49 / 512,
  );
  let i = [
    "Cuchillería",
    "Herrería",
    "Zapatería",
    "Correría",
    "Pintorería",
    "Santa María",
    "Santo Domingo",
    "Las Escuelas",
  ].indexOf(u.a.split(",")[0]);
  if (i >= 0 && (num < 3 || num % 12 === 0 || u.id == 66779) && w > 3.1)
    sign(2.09, 0.285, 0, base + 0.051, 71, 0.002, (64 * i + 1) / 1024, 0.996, 0.0605);
}
function availableShape(u, n = epoch) {
  let year = u.d[0];
  return (
    ((!!u.manual || !!u.study?.lower) && (year ? +dates[n] >= year : n >= 8)) ||
    (!!u.relief && u.s != "revisar" && (year ? +dates[n] >= year : n >= 8))
  );
}
function planOf(u, w, h, use = true) {
  let manual = use && u.manual,
    scan = use && u.relief,
    A = u.d[5] || [],
    n = manual?.[0]?.length || (use && u.d[1]) || max(1, min(6, Math.round((h - 3.52) / 3.12)));
  if (!manual && ((h - 3) / n < 2.09 || (h - 3) / n > 4.91)) n = max(1, Math.round((h - 3.35) / 3.11));
  const foot = use && geo.survey[u.id]?.p;
  const measured = foot ? clamp(1 - foot * 0.001, 0.18, 0.35) * h : 3.47;
  const base = min(h * 0.49, max(2.65, min(4.43, scan ? scan.g * h * 0.8 + measured * 0.2 : measured))),
    usable = h - base - 0.28;
  if (manual && usable / n < 1.92) n = max(1, floor(usable / 1.92));
  const step = usable / n;
  let rows = [];
  for (let j = 0; j < n; j++) {
    const spec = manual && manual[0][j],
      located = scan?.rows?.[j + 1] || [],
      std =
        A.length > 0 &&
        A.length <= w / 1.36 &&
        w / A.length < 4.96 &&
        A.every((a, k) => a * w > 0.61 && (1 - a) * w > 0.61 && (!k || w * (a - A[k - 1]) > 1.31));
    let trust =
      use &&
      located.length &&
      (!std || (abs(located.length - A.length) < 2 && !(located.length === 1 && A.length == 2))) &&
      located.every(
        ([a, wd], k) =>
          a * w > 0.62 && (1 - a) * w > 0.62 && wd < 0.66 && (!k || w * (a - located[k - 1][0]) > 1.39),
      );
    let count = spec
      ? spec.length
      : trust
        ? located.length
        : std && use
          ? A.length
          : max(1, Math.round(w / (use ? 2.91 : 2.55)));
    if (w / count < 1.06) count = max(1, floor(w / 1.06));
    let row = [];
    for (let k = 0; k < count; k++) {
      let match = trust && located.length === count ? located[k] : null;
      let a = std && use && A.length == count ? A[k] : (k + 0.5) / count;
      if (match) a = a * 0.34 + match[0] * 0.66;
      if (manual && u.offsets?.length === count) a = u.offsets[k];
      let wd = match ? match[1] * w : (w / count) * 0.495;
      let kind = spec
        ? spec[k]
        : use && match && match[3] && wd > 2.42
          ? "M"
          : use && match && match[3]
            ? "B"
            : !use && epoch < 7
              ? "V"
              : (u.id + 13 * j + k) % 7 < 4 && j < 2
                ? "B"
                : "V";
      let width = min(
        min(a, 1 - a) * w * 1.72,
        (w / count) * 0.78,
        max(0.79, min(kind == "M" ? 2.15 : 1.55, wd)),
      );
      let high =
        step *
        (kind == "V" ? (match ? min(0.64, match[2] * 0.8) : 0.555) : kind == "M" ? 0.896 : 0.734);
      let y = base + step * j + (kind == "V" ? 0.235 : kind == "M" ? 0.025 : 0.081) * step;
      row.push([k, (a - 0.5) * w, y, width, high, kind]);
    }
    rows.push(row);
  }
  if (use && manual) readStoreys(u, rows, w, base, step);
  return { rows, base, n, step };
}
function inset(X, y, W, H, kind, trim, shut, detail, variant) {
  joinery(X, y, W, H, kind, trim, detail);
  if (kind == "M") {
    let z = 0.88,
      w = W + 0.28;
    box(X, y - 0.09, 0.46, w, H + 0.12, 0.84, trim, 6);
    panel(X, y, 0.894, w - 0.145, H - 0.137, white, 42, true);
    for (let s of [-1, 1])
      at(X + s * (w / 2 + 0.011), 0.48, s * half, () =>
        panel(0, y + 0.04, 0, 0.62, H - 0.21, white, 42, true),
      );
    for (let i = -2; i <= 2; i++) box(X + (i * (w - 0.12)) / 4, y, 0.912, 0.05, H, 0.08, shut, 6);
    for (let j of [0.03, 0.366, 0.787, 1])
      box(X, y + H * j - 0.044, 0.902, w + 0.12, 0.071, 0.122, trim, 6);
    for (let h of [y - 0.17, y + H]) box(X, h, 0.48, w + 0.28, 0.125, 1.08, stone, 9);
    return;
  }
  const face = kind === "B";
  windowF(X, y, 0.105, W, H, trim, shut, 1, face, epoch >= 14);
  if (!detail) return;
  for (let s of [-1, 1]) {
    box(X + s * (W + 0.26) * 0.5, y - 0.1, 0.105, 0.119, H + 0.196, 0.195, stone, 9);
    if (!face && variant % 3 == 1 && W > 1.11) {
      let u = X + s * W * 0.79;
      box(u, y, 0.142, W * 0.41, H, 0.093, shut, 6);
      for (let i = 1; i < 12; i++) panel(u, y + (i * H) / 12, 0.211, W * 0.39, 0.031, tone(shut, 0.72));
    }
    if (face) {
      let u = X + s * (W * 0.38);
      tr([u, y - 0.16, 0.037], [u, y - 0.46, 0.037], [u, y - 0.16, 0.644], 0xbfaf92);
      for (let i = 1; i <= 5; i++) {
        let a = (PI * (i - 1)) / 5,
          b = (i * PI) / 5;
        let v = X + s * W * 0.31;
        beam(
          [v + 0.118 * cos(a), y + 0.5 + 0.14 * sin(a), 0.8],
          [v + 0.118 * cos(b), y + 0.5 + 0.14 * sin(b), 0.8],
          0.011,
          iron,
          4,
        );
      }
    }
  }
  box(X, y + H + 0.037, 0.171, W + 0.46, 0.138, 0.26, stone, 9);
  box(X, y + H + 0.168, 0.209, W + 0.59, 0.068, 0.36, stone, 9);
  box(X, y, 0.153, 0.045, H, 0.046, trim);
  for (let j of [0.37, 0.69]) box(X, y + j * H, 0.163, W, 0.033, 0.036, trim);
}
function vestibule(w, base, course, r, shade, hue, near) {
  let count = course.length,
    ground = r.relief?.rows?.[0],
    x = (r.manual ? r.manual[2] % 2 : r.id % 2) ? -0.227 : 0.215;
  let side = Math.sign(x);
  if (ground?.length && ground.length < 5) {
    let choice = ground.reduce((p, q) => (abs(p[1] * w - 1.6) < abs(q[1] * w - 1.6) ? p : q));
    x = choice[0] - 0.5;
  }
  if (w < 3.65) x = 0;
  x = max(-w / 2 + 0.91, min(w / 2 - 0.91, x * w));
  let woodColor = hue,
    ht = min(2.91, base - 0.31),
    width = min(1.76, w * 0.41);
  if (epoch < 8 || r.id % 3 === 0) {
    door(x, width, ht, epoch < 7, woodColor, 0.157);
  } else {
    box(x, -0.29, 0.115, width + 0.39, ht + 0.5, 0.2, stone, 9);
    panel(x, -0.2, 0.23, width, ht + 0.2, woodColor, 6);
    for (let s of [-1, 1]) {
      let X = x + s * width * 0.244;
      panel(X, 0.246, 0.242, width * 0.433, 0.48, tone(hue, 0.69), 6);
      panel(X, 0.839, 0.245, width * 0.413, ht - 1.34, white, 40, true);
      if (near) {
        for (let j of [-0.135, 0, 0.135]) box(X + j * width, 0.83, 0.26, 0.02, ht - 1.33, 0.034, iron);
        ball(x + s * 0.116, 1.13, 0.321, 0.047, 0.052, 0.04, brass);
      }
    }
    panel(x, ht - 0.41, 0.242, width - 0.11, 0.328, white, 41, true);
    box(x, 0, 0.22, width + 0.36, 0.118, 0.41, stone, 9);
  }
  for (let [, u, , W] of course)
    if (abs(u - x) > width * 0.5 + W * 0.46 + 0.29) {
      windowF(u, 0.79, 0.112, min(W, 1.61), min(1.72, base - 1.21), woodColor, wood, 1);
      for (let j = -2; j <= 2; j++)
        box(u + 0.145 * j, 0.767, 0.209, 0.029, min(1.81, base - 1.12), 0.036, iron);
    }
}
function modelFront(u, w, h, D, force = false, real = null) {
  let use = force || availableShape(u),
    scan = use && u.relief,
    manual = use && u.manual;
  if (!force && (D > 46 || w < 2.46 || h < 5 || epoch < 7 || u.s === "revisar")) return false;
  if (force && u.id === 67843) {
    corcuera(w, h, false, true, true);
    return true;
  }
  if (force && u.id === 66886) {
    cordonFront(w, h, true);
    return true;
  }
  const plan = planOf(u, w, h, use),
    { n, step, rows } = plan,
    base = real ? real.base : plan.base,
    close = D < 19,
    detail = D < 30;
  seed = u.id * 1391;
  let wall = manual
    ? manual[1]
    : use
      ? tint(u.d[4])
      : pick([0xd1bb93, 0xe6c398, 0xc58a63, 0xe8c892, 0xcfb695]);
  let trim = pick([0x52382b, 0x77523e, 0x364b44, 0xd4c4a6, 0x704438]),
    shut = pick([0x854d38, 0x3f5846, 0x453636, 0x6f5842, 0xcebb95]);
  if (use) ({ wall, trim, shut } = facadeMaterials(u, wall, trim, shut));
  let plaster = pick([64, 16, 19, 66, 64, 65]);
  if (use && u.study) {
    if (u.study.finish === "s") {
      plaster = 9;
      wall = blendPaint(wall, stone, 0.34);
    }
    if (u.study.finish === "b") plaster = 10;
  }
  const lowOnly = use && u.study?.lower && !u.study.top.length && u.study.quality !== "i";
  if (lowOnly && h < 6.85) {
    panel(0, -1.3, 0.051, w, h + 1.31, wall, plaster);
    box(0, h - 0.19, 0.226, w + 0.18, 0.202, 0.673, wood, 18);
    insetPortal(u, w, min(h - 0.16, 4.32), trim, close);
    return true;
  }
  panel(0, -1.3, 0.051, w, base + 1.31, real ? blendPaint(0xd2cbc0, real.color, 0.4) : stone, u.id % 4 ? 9 : 7);
  if (!real) panel(0, base, 0.058, w, h - base, wall, plaster);
  box(0, base - 0.155, 0.113, w, 0.168, 0.294, stone, 9);
  if (!real) box(0, h - 0.149, 0.24, w + 0.13, 0.185, 0.74, wood, 18);
  for (let j = 0; j < (real ? 0 : n); j++) {
    if ((u.id + j) % 3 === 0) box(0, base + j * step, 0.102, w, 0.108, 0.216, stone, 9);
    for (let [k, x, y, W, H, kind] of rows[j]) {
      if (!detail) windowF(x, y, 0.12, W, H, trim, shut, 0);
      else inset(x, y, W, H, kind, trim, shut, close, u.id + k);
    }
  }
  if (!real) for (let s of [-1, 1]) box(s * (w - 0.133) * 0.5, base, 0.086, 0.128, h - base, 0.127, stone, 9);
  if (detail) {
    if (!real) for (let i = 0.27; i < w; i += 0.57) box(i - w / 2, h - 0.31, 0.29, 0.102, 0.164, 0.561, wood, 18);
    let u0 = w / 2 - 0.105;
    beam([u0, 0, 0.239], [u0, (real ? base : h) - 0.167, 0.239], 0.055, 0x57534c, 7);
    for (let j = 0.38; j < (real ? base : h); j += 2.63) box(u0, j, 0.252, 0.14, 0.037, 0.13, iron);
    if (epoch >= 8 && (u.id % 3 === 0 || u.id == 66779)) hanging(-w / 2 + 0.175, 3.54, 0.12);
    plaque(u, w, base);
  }
  if (close && !real && ptr < 276000 * 17) stoneworkDetail(w, h, base, u.id, trim);
  if (use && detail && !real) mouldings(u, w, h, base, rows, close, trim);
  if (!force && epoch === 12 && u.id === 67724 && w > 4.5 && base > 2.7) {
    ochoa(w, base);
    return true;
  }
  if (use && detail && insetPortal(u, w, base, trim, close)) return true;
  if (use && detail && surveyedShops(u, w, base, trim)) return true;
  if (
    manual &&
    (force || u.study?.lower || geo.survey[u.id]?.lower || u.id === 66779 || u.id === 66778) &&
    catalogueDoor(u, w, base, trim)
  )
    return true;
  let retail =
    !force &&
    w > 3.8 &&
    epoch >= 8 &&
    base > 3.05 &&
    ((manual && manual[2] === 1) || u.id % 4 === 0 || (epoch >= 13 && u.id % 4 < 3) || [66779, 66780, 66778, 66885].includes(u.id));
  if (retail) {
    let index = epoch > 13 ? pick([12, 14, 13, 15, 0, 4]) : manual ? manual[3] : u.id % 10;
    at(0, 0.147, 0, () => shop(w, index));
    if (close) {
      for (let i = 0; i < 3; i++)
        box(w * 0.21, 0.54 + i * 0.49, 0.368, w * 0.342, 0.045, 0.147, wood, 6);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++) {
          let x = w * (0.065 + 0.071 * i),
            y = 0.594 + j * 0.49;
          if (index === 0 || index == 12) ball(x, y + 0.094, 0.368, 0.122, 0.082, 0.071, 0xc08a44, 6);
          else
            form(
              x,
              0.364,
              [
                [y, 0.065],
                [y + 0.197, 0.067],
                [y + 0.246, 0.023],
                [y + 0.295, 0.023],
                [y + 0.3, 0],
              ],
              pick([0x70442f, 0x365438, 0xad8755, 0xa58b77]),
              7,
            );
        }
    }
  } else vestibule(w, base, rows[0], u, wall, trim, detail);
  return true;
}
function prepareFront(u, draw = true) {
  epoch = 15;
  ptr = 0;
  baseX = baseZ = 0;
  transform = [0, 0, 1, 0, 0, 1];
  blocks = [];
  bulbList = [];
  seed = u.id;
  let h = max(
    6.7,
    min(
      33,
      u.d[2] || (u.d[1] || u.manual?.[0]?.length || u.relief?.rows?.length - 1 || 3) * 3.05 + 3.46,
    ),
  );
  if (u.study?.lower && !u.study.top.length && u.study.quality !== "i") h = 4.02;
  let w = max(2.94, min(44, u.d[3] || u.relief?.w || max(2, u.d[5]?.length || 3) * 2.65));
  if (u.manual) {
    const steps = u.manual[0].length;
    if ((h - 3.1) / steps < 2.1 || (h - 3.1) / steps > 4.61) h = 3.48 + 3.03 * steps;
    const bays = max(...u.manual[0].map((r) => r.length));
    if (!u.d[3] && !u.relief?.w) w = clamp(bays * 2.91, 3.8, 43);
    w = max(w, 1.16 * bays);
  }
  box(0, 0, -1.301, w, h, 2.6, stone, 9);
  modelFront(u, w, h, 0, true);
  box(0, h, -0.989, w + 0.23, 0.156, 3.21, 0x774e36, 11);
  floorQ(0, 0, -0.013, 142, 142, white, 2);
  solid = ptr / 17;
  if (draw) {
    engine.climate(-0.63, 1.24, 0, 1, 0.21, 0.11, 0, 0, 0, 1, 0, 1312);
    engine.lightSource(0, 0, 0, 0);
    engine.bake(solid, 0, 0);
  }
  return { h, w };
}
function drawFront({ w, h }, W, H, yaw = -0.29, zoom = 1, shift = 0, pan = 0) {
  let f = 0.916 * W,
    r = (max((h * f) / H, (w * f) / W) * 1.13 + 1.6) / zoom;
  wakeClassic();
  engine.draw(
    solid,
    W,
    H,
    r * sin(yaw) + pan * w * cos(yaw),
    h * (0.5 + shift),
    r * cos(yaw) - pan * w * sin(yaw),
    cos(-yaw),
    sin(-yaw),
    1,
    0,
    f,
    1,
  );
  return new Uint8ClampedArray(mem, engine.buffer(), W * H * 4);
}
const lowerLevel = {
  66785: "WDDDWW",
  66784: "SSDDW",
  66783: "SD",
  66782: "DS",
  66781: "WD",
  66780: "SD",
  66779: "DDS",
  66778: "SDD",
  66777: "AGD",
  66776: "SD",
  66775: "SD",
  66774: "DWDSS",
  66801: "SD",
  66872: "SDW",
  66873: "WDW",
  66874: "WDW",
  66875: "D",
  66879: "SD",
  66880: "SD",
  66881: "SD",
  66882: "SDD",
  66883: "SD",
  66884: "SD",
  66885: "SD",
  66887: "WDW",
  66951: "DWDWW",
  67054: "DSD",
  67055: "SD",
  67060: "SD",
  67080: "SD",
  67085: "SD",
  67529: "DWDWW",
  67530: "DSD",
  67535: "SDS",
  67553: "WD",
  67587: "SD",
  67592: "GD",
  67667: "DWS",
  67670: "SDS",
  67677: "ADW",
  67709: "DW",
  67738: "SDW",
  67794: "GSDSS",
  67838: "DA",
  67839: "D",
  67843: "D",
  67859: "DW",
  67864: "D",
  67881: "SDD",
};
function catalogueDoor(u, w, base, trim) {
  let plan = lowerLevel[u.id];
  if (!plan) return false;
  let margins = u.id === 66779 ? [0.073, 0.322, 0.628, 0.897] : null;
  let span = (w * 0.84) / plan.length;
  for (let j = 0; j < plan.length; j++) {
    let a = margins ? margins[j] * w : 0.08 * w + j * span,
      b = margins ? margins[j + 1] * w : 0.08 * w + (j + 1) * span;
    let x = (a + b - w) * 0.5,
      d = b - a - 0.097,
      H = base - 0.38;
    const type = plan[j],
      h = type === "W" ? min(1.74, H - 0.7) : H,
      y = H - h;
    if (type === "A") {
      door(x, min(d, 2.77), h, false, trim, 0.159);
      continue;
    }
    box(x, y - 0.05, 0.104, d + 0.146, h + 0.117, 0.144, 0xffdbac, 9);
    panel(x, y, 0.19, d, h, trim, 6);
    if (type === "G") {
      for (let p = 0; p < h - 0.112; p += 0.119) panel(x, p, 0.208, d - 0.07, 0.109, 0x646358, 17);
      continue;
    }
    let sash = type == "W" || type == "S";
    let pieces = sash ? max(1, Math.round(d / 1.26)) : 2;
    for (let k = 0; k < pieces; k++) {
      let l = d / pieces,
        dx = x - 0.5 * d + (k + 0.5) * l;
      panel(dx, y + 0.15 * h, 0.221, l - 0.099, h * 0.63, white, 40, true);
      if (!sash) {
        panel(dx, y + 0.136, 0.217, l - 0.119, 0.29 * h, tone(trim, 0.67), 6);
        box(dx, y + 0.25 * h, 0.231, l - 0.16, 0.062, 0.032, trim, 6);
        ball(x + (k ? 1 : -1) * 0.063, 0.993, 0.271, 0.027, 0.039, 0.037, brass, 7);
      }
      if (type == "W")
        for (let b = 1; b < 6; b++)
          box(dx + ((b - 3) * l) / 6, y + 0.031, 0.252, 0.029, h - 0.069, 0.029, iron);
      panel(dx, y + h * 0.803, 0.212, l - 0.081, h * 0.167, white, 41, true);
    }
    for (let s of [-1, 1]) box(x + s * (d / 2 - 0.022), y, 0.223, 0.057, h, 0.056, trim, 6);
    box(x, y, 0.227, d + 0.03, 0.07, 0.17, stone, 9);
  }
  return true;
}
