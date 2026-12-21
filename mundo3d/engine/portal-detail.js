// Cada hueco ocupa su propio intervalo. Se cotejan anchura y posición con
// las líneas de jamba detectadas, sin forzar una simetría entre plantas.
function sectionsOf(u, letters, w, level) {
  const weights = { A: 1.9, S: 1.85, G: 2.22, D: 1, W: 1.06, V: 1, B: 1.13, M: 1.72 };
  const sum = Array.from(letters, (k) => weights[k]).reduce((a, b) => a + b, 0);
  const ground = level === 0;
  let trace = u.relief?.rows?.[level] || [];
  const shop = geo.survey[u.id]?.g;
  if (ground && shop?.length === letters.length)
    trace = shop.map(([x, width]) => [x * 0.001, width * 0.001]);
  const valid =
    trace.length === letters.length &&
    trace.every(
      ([a, width], i) =>
        a > 0.035 &&
        a < 0.965 &&
        width > 0.022 &&
        width < 0.97 &&
        (!i || a - trace[i - 1][0] > max(0.048, 0.36 / letters.length)),
    );
  let x = 0;
  const columns = Array.from(letters, (kind, j) => {
    const length = weights[kind] / sum;
    const predicted = x + length / 2;
    x += length;
    const [cx, wide] = valid ? trace[j] : [predicted, 0];
    let center = valid ? mixAt(predicted, cx, 0.79) : predicted;
    if (!ground && u.offsets?.length === letters.length) center = u.offsets[j];
    else if (!ground && !valid && u.d[5]?.length === letters.length)
      center = mixAt(predicted, u.d[5][j], 0.78);
    const ratio = kind === "M" ? 0.92 : ground ? 0.85 : 0.56;
    const expected = length * ratio;
    const width =
      wide > expected * 0.42 && wide < length * 1.16 ? mixAt(expected, wide, 0.68) : expected;
    return { center, width, kind };
  });
  // Nunca invadir la casa de al lado ni atravesar otro vano.
  return columns.map(({ center, width, kind }, j) => {
    const span =
      min(
        2 * center,
        2 * (1 - center),
        j ? center - columns[j - 1].center : 1,
        j + 1 < columns.length ? columns[j + 1].center - center : 1,
      ) * w;
    const maxWidth = { B: 1.71, M: 4.7, V: 1.85, D: 2.21, A: 3.37, W: 2.42, G: 5.63, S: 5.77 }[kind];
    const clearance = ground ? 0.14 : kind === "M" ? 0.55 : kind === "B" ? 0.68 : 0.33;
    const bay = min(
      width * w,
      maxWidth,
      span * (ground ? 0.89 : kind === "M" ? 0.91 : 0.77),
      max(0.44, span - clearance),
    );
    return { x: w * (center - 0.5), width: bay, kind };
  });
}
function readStoreys(u, rows, w, base, step) {
  for (let j = 0; j < rows.length; j++) {
    const line = rows[j];
    if (!line?.length) continue;
    const slots = sectionsOf(u, line.map((q) => q[5]).join(""), w, j + 1);
    if (slots.some((q) => !(q.width > 0.41))) continue;
    for (let k = 0; k < line.length; k++) {
      let { x, width, kind } = slots[k];
      line[k][1] = x;
      line[k][3] = width;
      if (kind === "M") {
        line[k][2] = base + step * j + 0.031 * step;
        line[k][4] = step * 0.908;
      }
    }
  }
}
function insetPortal(u, w, base, trim, close) {
  const spec = lowerLevel[u.id];
  if (!spec || u.id === 66779 || w / spec.length < 0.72) return false;
  const slots = sectionsOf(u, spec, w, 0);
  if (slots.some((q) => q.width < 0.56)) return false;
  const stoneColour = blendPaint(stone, geo.survey[u.id]?.light || 0xc5ac88, 0.22);
  for (const { x, width: span, kind } of slots) {
    const front = kind === "S",
      window = kind === "W";
    const y = window ? min(1.05, base * 0.305) : front ? 0.39 : 0;
    const top = min(3.69, base - 0.37),
      h = top - y;
    if (kind === "A") {
      door(x, min(span, max(1.1, (h - 0.51) * 1.57)), h, false, trim, 0.188);
      continue;
    }
    const frame = min(0.113, span * 0.084),
      width = span - 2 * frame;
    // Sombra bajo el dintel, jambas, umbral y dos escalones de carpintería.
    panel(x, y - 0.05, 0.108, span + 0.11, h + 0.16, 0x44332b, 6);
    box(x, top, 0.169, span + 0.17, 0.164, 0.243, stoneColour, 9);
    for (let sign of [-1, 1]) {
      box(x + (sign * (span - frame)) / 2, y - 0.09, 0.171, frame, h + 0.11, 0.239, stoneColour, 9);
      box(x + (sign * (width - 0.054)) / 2, y, 0.14, 0.054, h, 0.109, tone(trim, 0.94), 6);
    }
    box(x, y - 0.059, 0.185, span + 0.086, 0.102, 0.382, stoneColour, 9);
    panel(x, y, 0.124, width, h, tone(trim, 0.61), 6);
    if (kind === "G") {
      for (let i = 0; i < 14; i++)
        panel(
          x,
          y + (h * i) / 14 + 0.012,
          0.167,
          width - 0.059,
          h / 14 - 0.019,
          tone(trim, 1.35 + 0.09 * cos(i)),
          17,
        );
      box(x, y + 0.13, 0.184, width * 0.17, 0.052, 0.056, iron);
      continue;
    }
    const doorLeaf = kind === "D";
    let pieces = doorLeaf ? (width > 1.17 ? 2 : 1) : max(1, Math.round(width / 1.49));
    const lintel = top - (doorLeaf ? 0.44 : 0.37);
    panel(x, lintel, 0.146, width - 0.08, top - lintel - 0.03, white, 42, true);
    box(x, lintel - 0.034, 0.176, width, 0.076, 0.064, trim, 6);
    for (let j = 0; j < pieces; j++) {
      const L = width / pieces,
        mid = x - width / 2 + L * (j + 0.5);
      const sill = doorLeaf ? 0.816 : y + 0.101;
      const glass = lintel - sill - 0.097;
      panel(mid, sill, 0.151, L - 0.083, glass, white, front ? 40 : window ? 42 : 41, true);
      if (j) box(mid - L / 2, y, 0.174, 0.071, lintel - y, 0.084, trim, 6);
      if (doorLeaf) {
        box(mid, 0.06, 0.148, L - 0.018, 0.753, 0.069, trim, 6);
        panel(mid, 0.167, 0.187, L - 0.155, 0.47, tone(trim, 0.65), 6);
        panel(mid, 0.191, 0.192, L - 0.2, 0.412, tone(trim, 1.07), 6);
        if (close) {
          const key = mid + (pieces === 1 || j === 0 ? 1 : -1) * (0.5 * L - 0.107);
          box(key, 0.905, 0.204, 0.059, 0.243, 0.023, brass);
          ball(key, 1.092, 0.241, 0.035, 0.035, 0.047, brass, 8);
          for (const a of [-1, 1]) box(mid + a * L * 0.303, sill, 0.184, 0.023, glass, 0.037, trim);
        }
      } else if (window) {
        let rods = max(3, Math.floor(L / 0.18));
        for (let i = 1; i < rods; i++)
          box(mid - L / 2 + (i * L) / rods, sill - 0.049, 0.251, 0.022, glass + 0.091, 0.025, iron);
        for (let f of [0.15, 0.8]) box(mid, sill + glass * f, 0.252, L, 0.028, 0.034, iron);
      }
    }
    if (close) {
      for (let v = -1; v <= 1; v += 2)
        for (let y0 of [y + 0.101, top - 0.106])
          box(x + v * (width / 2 - 0.078), y0, 0.211, 0.041, 0.093, 0.027, iron);
      box(x, top + 0.168, 0.187, span + 0.283, 0.083, 0.386, tone(stoneColour, 1.08), 9);
      if (front && epoch < 14) {
        for (let j = 0; j < 2; j++) {
          let shelf = y + 0.11 + j * 0.47;
          box(x, shelf, 0.182, width - 0.106, 0.065, 0.132, wood, 18);
          for (let k = 0; k < Math.floor(width / 0.26) - 1; k++) {
            const d = x - width / 2 + 0.24 + 0.26 * k;
            const tint = [0xa66b32, 0x465546, 0xc0ad76, 0x914431][(k + j + u.id) % 4];
            form(
              d,
              0.192,
              [
                [shelf + 0.065, 0.072],
                [shelf + 0.255, 0.069],
                [shelf + 0.279, 0.048],
                [shelf + 0.319, 0.046],
              ],
              tint,
              7,
            );
          }
        }
      }
    }
  }
  return true;
}
function joinery(X, y, W, H, kind, trim, detail) {
  const bay = kind === "M";
  if (bay) {
    for (let d of [0.13, 0.38, 0.63, 0.85])
      for (let s of [-1, 1]) box(X + s * (W + 0.302) * 0.5, y, d, 0.063, H, 0.035, trim, 6);
    for (let i = 0; i <= 4; i++)
      box(X + (W + 0.23) * (i / 4 - 0.5), y + 0.029, 0.944, 0.041, H - 0.043, 0.052, trim, 6);
    for (let r of [0.22, 0.89]) box(X, y + H * r, 0.95, W + 0.28, 0.069, 0.083, tone(trim, 1.14), 6);
    if (detail)
      for (let sign of [-1, 1])
        beam(
          [X + sign * W * 0.35, y - 0.64, 0.14],
          [X + sign * W * 0.35, y - 0.139, 0.817],
          0.045,
          iron,
          6,
        );
  } else if (detail && W > 0.6) {
    box(X, y + H - 0.023, 0.172, W + 0.11, 0.032, 0.18, tone(trim, 0.61));
    for (let s of [-1, 1]) {
      box(X + s * (W / 2 - 0.028), y, 0.156, 0.037, H, 0.115, tone(trim, 0.84), 6);
      if (kind === "B")
        for (let j of [0.21, 0.78]) box(X + s * (W * 0.46), y + j, 0.796, 0.047, 0.067, 0.044, iron);
    }
  }
}

// Reflejo estilizado de la calle opuesta, visillos y variaciones del vidrio.
// El ruido local no altera la semilla usada para organizar los edificios.
function glassPatina(c, j) {
  let key = 4711 + j;
  const random = () => {
    key = (Math.imul(key, 1664525) + 1013904223) >>> 0;
    return key / 4294967296;
  };
  c.save();
  for (let k = -1; k < 4; k++) {
    const x = k * 175 + 27 * j,
      y = 137 + 96 * random();
    c.fillStyle = j === 1 ? "#38201751" : "#211d2080";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 66, y - 46);
    c.lineTo(x + 175, y - 17);
    c.lineTo(x + 175, 530);
    c.lineTo(x, 530);
    c.fill();
    c.fillRect(x + 48, y - 61, 18, 47);
    for (let f = 0; f < 3; f++)
      for (let n = 0; n < 3; n++) {
        c.fillStyle = random() > 0.83 ? "#f1bc712a" : "#1013184a";
        c.fillRect(x + n * 51 + 14, y + f * 113 + 27, 24, 58);
      }
  }
  for (let side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 512, 0);
    c.scale(-side, 1);
    for (let k = 0; k < 98; k++) {
      const extent = k * (j === 2 ? 1.69 : 1.04),
        light = cos(k * 0.265);
      c.strokeStyle = "rgba(244,222,184," + (0.117 + 0.088 * light + (j === 2 ? 0.13 : 0)) + ")";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(extent, 0);
      c.bezierCurveTo(extent * 0.98, 169, extent * 0.44, 306, extent * 0.64, 352);
      c.lineTo(extent * 0.81, 516);
      c.stroke();
    }
    c.restore();
  }
  for (let i = 0; i < 1300; i++) {
    c.fillStyle = random() < 0.5 ? "#fff1c315" : "#08080c17";
    c.fillRect(random() * 512, random() * 512, random() * 1.8, random() * 6);
  }
  for (let i = 0; i < 9; i++) {
    const x = random() * 640;
    c.fillStyle = "rgba(213,226,228," + (0.023 + 0.042 * random()) + ")";
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + random() * 54, 0);
    c.lineTo(x - 131, 512);
    c.lineTo(x - 153, 512);
    c.fill();
  }
  c.restore();
}
