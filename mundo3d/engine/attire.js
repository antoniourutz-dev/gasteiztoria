// Ropa de calle según la época. Los colores salen de tintes documentados en cada periodo
// (lana sin teñir, rubia, gualda y pastel antes del XIX; índigo y negro después), sin llegar
// a señalar a una persona real. Cada vecino conserva los suyos mientras dura la visita.
const periodDress = [
  // IX a XIII: lana parda, gris y ocre, algún rojo o azul apagado.
  { to: 4, coat: [0x7d6a52, 0x8d7b62, 0x5f5140, 0x74503c, 0x6a6a5a, 0x86703f, 0x55636b, 0x7a4636], linen: [0xcfc2a6, 0xbfb196, 0xd6cbb2], leg: [0x5b4a39, 0x6d604e, 0x4a4338] },
  // 1431: más tintes de ciudad.
  { to: 5, coat: [0x5a4634, 0x6f3b2e, 0x3f5161, 0x7b6538, 0x55593f, 0x4a3f3c, 0x80694c], linen: [0xd8cdb4, 0xc7baa0], leg: [0x3f3a35, 0x5b4436, 0x4c5450] },
  // 1600: negros y pardos.
  { to: 6, coat: [0x2d2a29, 0x3a322c, 0x4d3a2c, 0x3c3f3a, 0x552f28, 0x2f3740], linen: [0xe0d8c6, 0xd2c7b0], leg: [0x2c2826, 0x40352d, 0x373b3a] },
  // XIX: índigo, negro, paño gris y pana.
  { to: 9, coat: [0x26303d, 0x2b2927, 0x47423b, 0x3a3440, 0x54412f, 0x34423f, 0x3d4a5c, 0x4e2f2c], linen: [0xe0d9ca, 0xcfc4b0, 0xd8d3c8], leg: [0x2b2c30, 0x3d3a36, 0x4a4238] },
  { to: 11, coat: [0x2c2e34, 0x3b3835, 0x4c4a45, 0x2f3b45, 0x54483b, 0x42363a, 0x5c5a52], linen: [0xe3ddd0, 0xd5cfc4], leg: [0x2d2e33, 0x3b3937, 0x46423c] },
  { to: 12, coat: [0x3a4048, 0x5d574c, 0x44403d, 0x6d6250, 0x3c4a45, 0x59393a, 0x75705f, 0x2f343c], linen: [0xe8e4da, 0xd9d6cf], leg: [0x33363c, 0x4a4843, 0x3e3a37] },
  { to: 13, coat: [0x6b4a30, 0x3f4f3e, 0x7a5a34, 0x3b4b63, 0x6a3a31, 0x8a7a5c, 0x4a4440], linen: [0xd9d2c2, 0xc89d5f, 0xa9b4b8], leg: [0x34445c, 0x4b4336, 0x2c3442] },
  { to: 14, coat: [0x35506b, 0x5b3d58, 0x3f5e55, 0x7a7468, 0x2d3037, 0x8c5a3c, 0x44608a], linen: [0xe6e6e2, 0xc9d3da, 0xb8544a], leg: [0x3c5170, 0x2b2f38, 0x56616c] },
  { to: 15, coat: [0x23272e, 0x4b555f, 0x6d6a60, 0x2e4238, 0x8b8577, 0x3a4a63, 0x9a5b3f, 0x1c1e22], linen: [0xe9e9e6, 0xbfc7cb, 0x2a2d33], leg: [0x2f3f57, 0x1f2227, 0x4a4d50] },
];
const attireCache = new WeakMap();
function attire(p) {
  let known = attireCache.get(p);
  if (known?.epoch === epoch) return known;
  const set = periodDress.find((w) => epoch <= w.to),
    n = abs(Math.imul(p.i + 7, 40503) ^ floor(p.offset * 9973)),
    of = (list, k) => list[(n >> k) % list.length];
  const f = p.female,
    chef = p.role === 2;
  known = {
    epoch,
    coat: of(set.coat, 2),
    linen: of(set.linen, 5),
    leg: f && epoch >= 11 && epoch < 14 ? 0xa98670 : of(set.leg, 7),
    // Altura del bajo de la falda sobre el suelo, en metros.
    hem: !f ? null : epoch <= 9 ? 0.112 : epoch === 10 ? 0.16 : epoch === 11 ? 0.3 : epoch === 12 ? 0.44 : n % 5 === 0 ? (epoch === 13 ? 0.5 : 0.56) : null,
    apron: f && (chef || (epoch < 11 ? n % 3 > 0 : epoch < 13 && p.role >= 2 && n % 2 === 0)),
    shawl: f && epoch < 11,
    // Boina desde mediados del XIX; chistera solo de forma excepcional en el XIX.
    beret: !f && epoch >= 8 && epoch <= 12 && n % 6 !== 0,
    topper: !f && epoch >= 7 && epoch <= 9 && n % 11 === 0,
    cloche: f && epoch === 11 && n % 2 === 0,
    pack: epoch >= 14 && n % 4 === 0,
    belted: epoch < 8,
    modern: epoch >= 13,
    // El traje recto sustituye a la prenda ceñida desde principios del XX.
    straight: epoch >= 10 && !(f && epoch < 13),
  };
  attireCache.set(p, known);
  return known;
}
// Con luz calculada, los pliegues los dibuja la normal y no el tinte de cada franja.
const pleat = (x) => (inside || !gpuReady() ? x : x * 0.22);
