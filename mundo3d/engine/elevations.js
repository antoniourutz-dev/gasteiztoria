// Cada perfil depende de su ficha, con el alzado separado de la interpretación de materiales.
function applySurvey() {
  for (const unit of geo.U) {
    const record = geo.survey[unit.id];
    if (!record) continue;
    if (record.reading) {
      const [top, lower, paint, finish, quality] = record.reading;
      unit.study = { top, lower, paint, finish, quality };
      if (top.length) unit.manual = [top, paint, 0, 0];
      if (lower) lowerLevel[unit.id] = lower;
    }
    if (record.upper && !unit.manual) {
      unit.manual = [record.upper, record.paint, 0, 0];
      lowerLevel[unit.id] = record.lower;
    }
  }
}
function blendPaint(a, b, t) {
  const channel = (shift) => Math.round(mixAt((a >> shift) & 255, (b >> shift) & 255, t));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
function facadeMaterials(u, wall, trim, shut) {
  const s = geo.survey[u.id];
  if (!s?.photo) return { wall, trim, shut };
  const r = (s.light >> 16) & 255,
    g = (s.light >> 8) & 255,
    b = s.light & 255;
  const clay = r - g > 42 && r - b > 33,
    cool = b > g + 15 && b > r - 7;
  const tint = clay ? 0xd89a73 : cool ? 0xbdbaaa : 0xe9d4af;
  const joinery = clay ? 0x664337 : cool ? 0x354746 : 0x493a2c;
  const key = blendPaint(joinery, s.dark, 0.26);
  return {
    wall: blendPaint(wall, tint, u.manual ? 0.08 : 0.35),
    trim: blendPaint(trim, key, 0.64),
    shut: blendPaint(shut, key, 0.48),
  };
}
function surveyedShops(u, w, base, woodColor) {
  const s = geo.survey[u.id];
  if (!s?.g?.length || s.g.length > 5 || w < 3.75 || u.manual) return false;
  const bays = s.g
    .map(([cx, b]) => [(cx / 1000 - 0.5) * w, (b * w) / 1000])
    .filter(([x, b]) => b > 0.76 && b < 3.8 && abs(x) + b / 2 < w / 2 - 0.16);
  if (
    bays.length < 2 ||
    bays.some(([x, b], i) => i && x - b / 2 < bays[i - 1][0] + bays[i - 1][1] / 2 + 0.17)
  )
    return false;
  let primary = bays.reduce((a, b) => (abs(a[1] - 1.37) < abs(b[1] - 1.37) ? a : b));
  const head = min(3.21, base - 0.34);
  for (const bay of bays) {
    const [x, width] = bay;
    box(x, head, 0.176, width + 0.29, 0.16, 0.29, 0xcebb9c, 9);
    if (bay === primary) {
      door(x, width, head - 0.02, false, woodColor, 0.14);
      continue;
    }
    const y = width > 1.8 ? 0.41 : 0.88;
    windowF(x, y, 0.155, width - 0.06, head - y - 0.05, woodColor, woodColor, 1, false, epoch >= 14);
    if (y > 0.7 && epoch < 13)
      for (let k = 0.14; k < width - 0.06; k += 0.18)
        panel(x - width * 0.5 + k, y, 0.246, 0.024, head - y, iron);
  }
  return true;
}
function mouldings(u, w, h, base, rows, detail, trim) {
  const s = geo.survey[u.id];
  if (!s?.drawing || ptr > 267000 * 17) return;
  const rich = s.h >= 5,
    colour = rich ? 0xdac6a7 : 0xd9ccb8;
  const depth = 0.11 + min(0.19, (s.c || 115) * 0.00072);
  // Alero con vuelo y sombra, cabezas de viga y remate de las jambas.
  box(0, h - 0.41, 0.15, w, 0.088, 0.29, colour, 9);
  if (rich) box(0, h - 0.34, 0.15, w + 0.06, 0.117, 0.18 + depth, 0xa68b70, 9);
  panel(0, base - 0.33, 0.085, w, 0.185, 0x897865, 9);
  if (!detail) return;
  for (const row of rows)
    for (const [, x, y, b, d, kind] of row) {
      if (kind === "M" || ptr > 272000 * 17) continue;
      const top = y + d;
      panel(x, top + 0.035, 0.174, b + 0.34, 0.085, tone(colour, 0.63), 9);
      if (rich || s.ink > 134) {
        box(x, top + 0.096, 0.166, b + 0.43, 0.114, 0.31, colour, 9);
        box(x, top + 0.195, 0.19, b + 0.52, 0.063, 0.355, 0xeee1c6, 9);
      }
      if (kind === "B") {
        for (let side of [-1, 1]) {
          const a = x + side * b * 0.39;
          beam([a, y - 0.49, 0.2], [a, y - 0.19, 0.76], 0.031, iron, 5);
          box(a, y - 0.38, 0.191, 0.107, 0.24, 0.21, trim, 6);
        }
      }
    }
}
// Casas y talleres anteriores al primer alzado conservado. Este detalle
// depende del ancho y el uso de la parcela, no presupone continuidad del edificio.
function earlyProjection(w, h, base, step, n, keys, D) {
  if (D > 29 || epoch < 2 || h - base < 1.6 || ptr > 259000 * 17) return;
  let woodTone = epoch < 5 ? 0x71503a : 0x6a4830;
  const count = Math.max(2, Math.round(w / 0.64));
  for (let j = 0; j < count; j++) {
    let x = w * ((j + 0.5) / count - 0.5);
    box(x, base - 0.18, 0.25, 0.13, 0.19, 0.59, woodTone, 6);
    if (D < 18 && j % 2 === 0)
      beam([x, base - 0.72, 0.082], [x, base - 0.175, 0.413], 0.071, woodTone, 5, 0.088, 6);
  }
  box(0, base - 0.016, 0.209, w, 0.18, 0.39, 0x79523a, 18);
  for (let j = 0; j < n; j++) {
    const y = base + step * j;
    for (const a of keys) {
      const x = (a - 0.5) * w,
        ww = min(1.29, (w / keys.length) * 0.47, 2 * (w * 0.5 - abs(x)) - 0.28);
      if (ww < 0.56) continue;
      const sill = y + step * (epoch < 6 ? 0.2975 : 0.23);
      box(x, sill - 0.153, 0.215, ww + 0.36, 0.108, 0.41, woodTone, 6);
      box(x, y + step * 0.806, 0.15, ww + 0.3, 0.107, 0.28, woodTone, 6);
      if (D < 17)
        for (let side of [-1, 1]) {
          const u = x + side * ww * 0.47;
          panel(u, sill, 0.235, 0.066, step * (epoch < 6 ? 0.41 : 0.54), woodTone, 6);
          if (epoch < 6 && ww > 0.95 && w / keys.length > 2.42)
            at(u, 0.218, side * 1.03, () => {
              box(0, sill, 0.156, 0.064, 0.4 * step, 0.358, 0x886141, 6);
              for (let l of [0.08, 0.32])
                box(0, sill + step * l, 0.18, 0.079, 0.047, 0.369, 0x573f2e, 6);
            });
        }
    }
  }
}
function stonePortal(cx, y, z, w, h) {
  // Intradós, dovelas y hojas de madera decoradas.
  for (const s of [-1, 1]) {
    const X = cx + s * w * 0.5;
    for (let k = 0; k < 8; k++)
      box(
        X,
        y + (k * h) / 8,
        z,
        0.259,
        h / 8 - 0.012,
        0.311,
        tone(0xe4ccaa, 0.89 + 0.12 * cos(k * 4.3)),
        9,
      );
    for (const a of [0.18, 0.47, 0.77]) {
      const d = w * 0.38;
      box(cx + s * (w * 0.48 - d / 2), y + h * a, z - 0.028, d, 0.054, 0.072, 0x332a23);
      for (let b = 0; b < 5; b++)
        ball(
          cx + s * (w * 0.436 - b * 0.152),
          y + h * a + 0.032,
          z + 0.01,
          0.019,
          0.018,
          0.019,
          0x9a784f,
          5,
        );
    }
    ball(cx + s * 0.155, y + h * 0.38, z + 0.015, 0.045, 0.045, 0.044, brass, 8);
  }
}

// Soluciones tipológicas, independientes del PERI contemporáneo.
function workshopBay(x, y, w, h, variant, close, ground = false) {
  const oak = [0x724933, 0x76513b, 0x634436, 0x705038][variant % 4];
  // Alternar usos por parcela sin repetir módulos en todos los portales.
  variant = Math.imul(variant ^ (variant >>> 15), 0x45d9f3b) >>> 0;
  const counter = ground && variant % 7 < 3 && epoch >= 3;
  const covered = !counter && variant % 4 === 0;
  if (!counter) {
    y += h * 0.125;
    h *= 0.75;
    w *= 0.87;
  }
  panel(x, y, 0.111, w, h, covered ? oak : 0x241d19, covered ? 6 : 0);
  if (!close) return;
  for (let s of [-1, 1]) box(x + s * (w + 0.07) * 0.5, y - 0.08, 0.15, 0.092, h + 0.14, 0.12, oak, 6);
  box(x, y + h, 0.155, w + 0.25, 0.115, 0.189, oak, 18);
  box(x, y - 0.086, 0.155, w + 0.23, 0.088, 0.23, oak, 18);
  if (covered) {
    for (let i of [0.21, 0.78]) panel(x, y + h * i, 0.138, w, 0.055, 0x403837);
    for (let j = 1; j <= 4; j++) panel(x + (j / 5 - 0.5) * w, y, 0.124, 0.014, h, 0x291f16);
  } else if (counter) {
    box(x, y - 0.093, 0.388, w + 0.215, 0.088, 0.695, oak, 18);
    for (let s of [-1, 1])
      beam([x + s * w * 0.365, y - 0.457, 0.116], [x + s * w * 0.365, y - 0.086, 0.624], 0.045, oak, 5);
    const wide = w / 2 + 0.088;
    quad(
      [x - wide, y + h, 0.218],
      [x + wide, y + h, 0.218],
      [x + wide, y + h - 0.264, 0.984],
      [x - wide, y + h - 0.264, 0.984],
      oak,
      6,
    );
    for (let s of [-1, 1])
      beam(
        [x + s * w * 0.446, y + h - 0.61, 0.189],
        [x + s * w * 0.446, y + h - 0.27, 0.93],
        0.026,
        oak,
        6,
      );
    if (variant % 2)
      for (let k = 0; k < 2 + (variant % 3); k++) {
        const dyes = [0x9a4935, 0xc79253, 0x395252, 0xd1b994];
        box(
          x + w * 0.052,
          y + k * 0.079,
          0.428,
          w * (0.74 - 0.04 * k),
          0.075,
          0.375,
          dyes[(k + (variant >>> 4)) % 4],
          62,
        );
      }
    else
      for (let k = -1; k <= (variant % 5 ? 1 : 0); k++) {
        const dy = h * (0.136 + 0.042 * (variant % 3) + 0.022 * k);
        form(
          x + w * 0.237 * k,
          0.411,
          [
            [y, 0.071],
            [y + 0.048, 0.094],
            [y + dy * 0.57, 0.135],
            [y + dy, 0.057],
            [y + dy + 0.052, 0.066],
          ],
          k ? 0xac6845 : 0x7f4e2a,
          9,
        );
      }
  } else {
    if (w > 0.81) box(x, y, 0.136, 0.053, h, 0.073, oak, 6);
    if (variant % 5 === 1) panel(x, y + h * 0.51, 0.141, w, 0.043, oak, 6);
    if (ground) for (let i = -2; i <= 2; i++) panel(x + w * 0.163 * i, y, 0.184, 0.023, h, 0x453832);
  }
}
