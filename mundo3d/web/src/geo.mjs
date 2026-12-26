// Paso entre los tres encuadres de la web. El paseo a pie está en metros ETRS89 / UTM 30N:
// x = este − 526728,165 y z = 4744113,050 − norte. El atlas usa la proporción de sus planos.
const EAST = 526728.1653238231,
  NORTH = 4744113.050241958;
const A = 9314.800627062014,
  B = -35.99256933624819,
  C = 35.0805652807021,
  D = 9015.963936041362,
  E = -4440.649530118226,
  F = -4755.553762549423;
export function walkToAtlas(x, z) {
  const p = x - E,
    q = z - F,
    det = A * D - C * B;
  return [((D * p - C * q) / det - 0.48) * 9300, ((A * q - B * p) / det - 0.53) * 9040];
}
export function atlasToWalk(x, z) {
  const u = 0.48 + x / 9300,
    v = 0.53 + z / 9040;
  return [A * u + C * v + E, B * u + D * v + F];
}
// Proyección transversa de Mercator, huso 30, con el desarrollo de Krüger: error por debajo del milímetro.
const a = 6378137,
  f = 1 / 298.257222101,
  n = f / (2 - f),
  K = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64) * 0.9996,
  ecc = (2 * Math.sqrt(n)) / (1 + n),
  alpha = [n / 2 - (2 * n ** 2) / 3 + (5 * n ** 3) / 16, (13 * n ** 2) / 48 - (3 * n ** 3) / 5, (61 * n ** 3) / 240];
export function gpsToWalk(lat, lon) {
  const phi = (lat * Math.PI) / 180,
    lambda = ((lon + 3) * Math.PI) / 180;
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - ecc * Math.atanh(ecc * Math.sin(phi)));
  const xi = Math.atan2(t, Math.cos(lambda)),
    eta = Math.atanh(Math.sin(lambda) / Math.hypot(1, t));
  let x = eta,
    y = xi;
  alpha.forEach((k, i) => {
    const j = 2 * (i + 1);
    x += k * Math.cos(j * xi) * Math.sinh(j * eta);
    y += k * Math.sin(j * xi) * Math.cosh(j * eta);
  });
  return [500000 + K * x - EAST, NORTH - K * y];
}
// Convergencia de meridianos: el norte de la cuadrícula frente al geográfico, en radianes.
export const gridTurn = (lat, lon) => Math.atan(Math.tan(((lon + 3) * Math.PI) / 180) * Math.sin((lat * Math.PI) / 180));
