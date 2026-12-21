// Dos ámbitos interpretativos fuera del levantamiento del casco.
// Coordenadas locales en metros. Las fachadas y andamios son evocaciones.
function annex() {
  if (epoch === 9 && baseZ > 600) return 8;
  if (epoch === 11 && baseX < -289 && baseZ > 325) return 9;
  return 0;
}
// Calle de la Estación. Miradores y toldos interpretados a partir de la
// postal de 1911, ES.01059.AHPA.POS.02768. La escena representa 1888.
function shopCanopy(x, w, j) {
  const color = [0x6a6e53, 0x985938, 0xad8750, 0x506365][j % 4];
  for (let i = 0; i < 15; i++) {
    let l = x - w * 0.5 + (w * i) / 15,
      r = l + w / 15;
    const fabric = i % 2 ? color : 0xe9d8b8;
    quad([l, 3.54, 5.25], [r, 3.54, 5.25], [r, 2.77, 6.91], [l, 2.77, 6.91], fabric, 62);
    panel((l + r) * 0.5, 2.6, 6.91, r - l, 0.171, fabric, 62);
    tr([l, 2.604, 6.91], [r, 2.604, 6.91], [(l + r) / 2, 2.54, 6.91], fabric, 62);
  }
  for (let s of [-1, 1]) {
    const X = x + s * (w * 0.5 - 0.043);
    beam([X, 2.03, 5.2], [X, 2.74, 6.88], 0.026, iron, 6);
  }
}
function oriel(x, h, color) {
  for (let q = 4; q < h - 1; q += 3) {
    box(x, q - 0.21, 5.51, 2.08, 0.23, 1.05, color, 6);
    box(x, q + 0.01, 5.53, 1.96, 0.52, 0.96, color, 6);
    for (let i = -1; i <= 1; i++) {
      let k = x + i * 0.612;
      panel(k, q + 0.53, 6.006, 0.572, 2.06, white, i === 1 ? 41 : 40, true);
      for (let y of [0.46, 2.02, 2.59]) box(k, q + y, 6.02, 0.62, 0.067, 0.088, color, 6);
      for (let d of [-1, 1]) box(k + d * 0.295, q + 0.029, 6.021, 0.052, 2.63, 0.068, color, 6);
      panel(k, q + 0.118, 6.013, 0.456, 0.241, tone(color, 1.25), 6);
    }
    for (const s of [-1, 1]) {
      at(x + s * 0.954, 5.54, s * half, () => {
        panel(0, q + 0.53, 0.011, 0.83, 2.06, white, 40, true);
        for (let d of [-1, 0, 1]) box(d * 0.44, q + 0.49, 0.02, 0.062, 2.19, 0.075, color, 6);
        box(0, q + 2.02, 0.02, 0.89, 0.059, 0.068, color, 6);
      });
    }
    box(x, q + 2.64, 5.53, 2.147, 0.17, 1.18, color, 6);
  }
  for (let s of [-1, 1]) beam([x + s * 0.74, 3.27, 5.08], [x + s * 0.74, 3.81, 5.93], 0.086, color, 6);
}
function tenement(x, z, a, j) {
  const plaster = [0xd5be98, 0xb49675, 0xe5d7b4, 0xc0ad9a, 0xd7b588][j % 5];
  const trim = [0x4c4940, 0x474f4c, 0x764331][j % 3];
  let h = 10.4 + (j % 3) * 3;
  at(x, z, a, () => {
    box(0, 0, 0, 11.98, h, 10, plaster, 8, true);
    roof(12, 10, h, 2);
    box(-3, h + 1, 0, 1.1, 2.1, 1, stone, 10);
    box(0, 0, 5, 11.98, 3.6, 0.19, stone, 9);
    for (let q of [3.6, h - 0.44, h - 0.1]) box(0, q, 5, 12, 0.19, 0.59, 0xeee1c6, 9);
    for (let i of [-4.3, -1.45, 1.45, 4.3]) {
      panel(i, 0.04, 5.13, 2.06, 2.49, trim, 6);
      arch(i, 2.4, 5.21, 2.09, 0.93, 0.19, 0xe1d7bc, 9, false, 0x413730);
      if (i !== 1.45) windowF(i, 0.44, 5.19, 1.72, 1.82, trim, plaster, 1);
      if (epoch === 9 && j % 3 !== 0 && i === (j % 2 ? 4.3 : -4.3)) {
        oriel(i, h, j % 2 ? 0xd4c4a3 : trim);
        continue;
      }
      for (let q = 4; q < h - 1; q += 3)
        windowF(i, q, 5.09, 1.3, 1.98, trim, plaster, 2, q === 4 || (j % 2 === 1 && abs(i) < 2));
    }
    if (epoch === 9 && j % 4) {
      shopCanopy(-2.87, 5.46, j);
      if (j % 2) shopCanopy(2.87, 5.46, j);
    }
  });
}
function ensanche() {
  const station = annex() === 8;
  seed = station ? 1888 : 1932;
  atGrade(station ? -23.5 : -331.5, station ? 731.7 : 389.5, 0, () => {
    if (station) {
      for (const s of [-1, 1]) {
        box(s * 6.7, 0, 0, 3.35, 0.098, 114, 0xcec2ac, 3);
        for (let i = -5; i < 4; i++) tenement(13.4 * s, i * 12, -half * s, i + 6 + (s + 1));
        for (let i = -4; i <= 3; i++) {
          lamp(s * 5.45, 14 * i + 2);
          if (i % 2 !== 0) tree(5.4 * s, 14 * i + 7, 7.3);
        }
      }
      for (let i = -2; i <= 2; i++) tenement(i * 12, -70, 0, i + 4);
      at(0, 60, PI, () => {
        let h = 8.9;
        box(0, 0, 0, 42, 5, 9, 0xc09168, 10, true);
        roof(42, 9, 5, 1.8);
        box(0, 0, 0, 15, h, 11, 0xd6b993, 9, true);
        roof(15, 11, h, 2.7);
        for (let x = -18; x <= 18; x += 3) {
          let z = abs(x) <= 6 ? 5.55 : 4.55;
          panel(x, 0.1, z, 1.8, 2.8, 0x3f3c35, 6);
          arch(x, 2.9, z + 0.05, 1.8, 1, 0.2, 0xf1dfb8, 9, false, 0x425057);
          if (z > 5) windowF(x, 5.1, z, 1.3, 2, wood, stone, 2);
        }
        box(0, 4.1, 6.65, 22, 0.17, 4.8, iron);
        for (let i = -10; i <= 10; i += 4) {
          beam([i, 0, 8.7], [i, 4.15, 8.7], 0.07, iron);
          for (let s of [-1, 1]) beam([i, 3, 8.7], [i + s, 4.1, 8.7], 0.046, iron);
        }
      });
    } else {
      for (let j = 0; j < 7; j++) {
        tenement(12 * j - 36, 37, PI, j);
        for (const s of [-1, 1]) tenement(46 * s, 12 * j - 42, -s * half, j + 2);
      }
      for (let i = -3; i <= 3; i++) {
        let x = i * 6.6;
        let h = abs(i) < 2 ? 12 : 8.6;
        box(x, 0, -29, 6.6, h, 20, 0xd9cdb6, 9, true);
        for (let y of [0.5, 2.6, h - 0.55]) box(x, y, -19, 6.62, 0.35, 0.8, 0xbfae8f, 9);
        goth(x, 3, -18.72, 3.72, h - 3.7);
        for (let s of [-1, 1]) {
          box(x + 3.1 * s, 0, -18.4, 0.86, h + 1.6, 2.4, stone, 9);
          box(x + 3.1 * s, h + 1.6, -18.4, 0.59, 1.3, 1.8, stone, 9);
        }
        for (let k = 0; k < 4; k++) box(x - 2 + k * 1.17, h, -20, 1.14, 0.57, 1.3, stone, 9);
      }
      for (let i = -5; i <= 2; i++) {
        const x = i * 3;
        beam([x, 0, -15], [x, 15, -15], 0.09, wood, 6, 0.09, 6);
        for (let y = 3; y <= 15; y += 3) {
          box(x + 1.5, y, -16, 3.08, 0.14, 1.97, wood, 6);
          beam([x, y - 3, -15], [x + 3, y, -15], 0.065, wood);
          beam([x, y + 0.8, -15], [x + 3, y + 0.8, -15], 0.055, wood);
        }
      }
      for (let j = 0; j < 13; j++)
        box(9 + (j % 5) * 1.25, floor(j / 5) * 0.57, -9, 1.2, 0.56, 1, stone, 9, true);
      for (let s of [-1, 1])
        for (let i = -2; i < 3; i++) {
          tree(s * 25, i * 9, 8 + rnd() * 3);
          lamp(s * 19, i * 12 + 4);
        }
    }
  });
}
