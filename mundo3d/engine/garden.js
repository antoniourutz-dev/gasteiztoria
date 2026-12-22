// Recreación parcial del lienzo occidental, separada del recinto medieval.
// La restauración lombarda y la pasarela de madera son dos intervenciones distintas.
const besideGarden = (x, z) => epoch === 15 && z > -82 && z < -53 && x > -59 && x < -48;
function recoveredGarden() {
  if (distanceFrom(-55, -69) > 94) return;
  const direction = atan2(86.81, 9.68),
    offset = grade(-56, -70);
  for (let j = -7; j <= 7; j++) {
    const x = -56.2 + 1.86 * j * cos(direction),
      z = -70 - 1.86 * j * sin(direction);
    const h = grade(x, z),
      H = offset + 4.62 - h;
    atGrade(x, z, direction, () => {
      const tower = j === 4 || j === 5;
      const depth = tower ? 1.31 : 0.68,
        height = H + (tower ? 1.08 : 0);
      box(0, -2, 0, 1.867, height + 2, depth * 2, 0xc0ad94, 7, true);
      // Carry the stone texture over the joints of adjacent wall segments.
      const start = ptr;
      panel(0, -1, depth + 0.007, 1.866, height + 1, 0xc5b29c, 7);
      for (let a = start; a < ptr; a += 17)
        for (let k of [a, a + 5, a + 10]) {
          arr[k + 3] = ((j + 7) * 1.86) / 3.2 + arr[k + 3];
          arr[k + 4] += tower ? -0.3375 : 0;
        }
      box(0, height - 0.32, 0, 1.884, 0.3, depth * 2 + 0.116, 0xeed6aa, 9);
      box(0, height - 0.035, 0, 1.889, 0.12, depth * 2 + 0.21, 0xc6b18d, 8);
      // Arquería ciega bajo la cornisa de la reconstrucción contemporánea.
      for (const a of [-0.465, 0.465]) {
        const y = height - 1.05;
        for (let i = 0; i < 9; i++) {
          const t = (PI * i) / 9,
            T = t + PI / 9;
          const v = (ang, r) => [a + cos(ang) * r, y + sin(ang) * r, depth + 0.092];
          quad(v(t, 0.295), v(t, 0.43), v(T, 0.43), v(T, 0.295), i % 2 ? 0xd4bf9e : 0xe9d5af, 8);
        }
        box(a - 0.393, y - 0.22, depth, 0.162, 0.245, 0.21, 0xdfc9a9, 9);
        box(a - 0.393, y - 0.072, depth, 0.21, 0.089, 0.29, 0xf5ddb7, 9);
      }
      if (j % 2 === 0) box(-0.775, -1.4, depth, 0.29, height + 1.66, 0.25, 0xd4c19e, 9);
      if (j % 3 === 0) box(0.26, height - 2.22, depth + 0.012, 0.108, 0.54, 0.035, 0x443428);
      // Lower courses, recessed joints and an unbroken coping following the grade.
      for (let k = 0; k < 5; k++)
        for (let m = 0; m < 4; m++) {
          const wide = 0.465;
          box(
            -0.6975 + m * wide,
            k * 0.263 - 0.24,
            depth + 0.012,
            wide - 0.009,
            0.252,
            0.045 + 0.022 * cos(j * k + m),
            tone(0xcabba4, 0.93 + 0.085 * sin(7 * k + 3 * m + j)),
            9,
          );
        }
      box(0, -0.4, depth + 0.53, 1.862, 0.55, 0.91, 0x758045, 13, true);
      box(0, -0.24, depth + 1, 1.863, 0.43, 0.115, 0x8c8274, 8);
      // Deterministic clusters, independent of global scene generation order.
      const noise = (n) => 0.5 + 0.5 * sin(j * 77.1 + n * 14.73);
      for (let q = 0; q < 15; q++) {
        const a = -0.89 + q * 0.123,
          base = 0.13 + 0.067 * noise(q);
        const h = 0.16 + 0.25 * noise(q / 7),
          stem = depth + 0.73 + 0.09 * noise(q * 4.3);
        for (let dir of [-1, 1]) {
          const leaf = dir * (0.064 + 0.11 * noise(q * 0.13));
          tr(
            [a, base, stem],
            [a + leaf * 0.38, base + h * 0.6, stem - 0.025],
            [a + leaf, base + h, stem + 0.026],
            tone(0x78844b, 0.65 + noise(q) * 0.6),
          );
          tr(
            [a, base, stem],
            [a + leaf * 0.72, base + h * 0.46, stem + 0.043],
            [a + leaf, base + h, stem + 0.026],
            tone(0x546436, 0.75 + noise(q) * 0.58),
          );
        }
        if (noise(q * 3.1) < 0.47) {
          const lavender = noise(q * 8) < 0.6;
          const top = base + h + 0.12;
          beam([a, 0.2, stem], [a + 0.028, top, stem], 0.005, 0x4c5a36, 3);
          ball(
            a + 0.028,
            top,
            stem,
            0.024,
            lavender ? 0.073 : 0.031,
            0.026,
            lavender ? 0xa38bb1 : 0xeee7c2,
            4,
          );
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = -0.8 + i * 0.265;
        ball(
          a,
          0.162 + 0.025 * cos(i + j),
          depth + 0.39,
          0.255,
          0.19 + 0.113 * cos(j + i * 0.74),
          0.3,
          tone(i % 2 ? 0x465b29 : 0x606f39, 0.85 + 0.3 * noise(i + j)),
          7,
        );
      }
    });
  }
}
