// Ventana al pasado: el móvil hace de ventana. La posición llega del GPS, la mirada de la brújula
// y el giroscopio, y aquí se dibuja la calle de la época elegida con esa misma cámara.
let lens = null;
export function openLens(x = cam.x, z = cam.z) {
  if (rideType) offHorse();
  if (inside) leaveHall(false);
  stopTour();
  reset();
  releaseMouse();
  if (wd.open) wd.close();
  setMode(2, cam);
  gameLabels();
  lens = { x, z, a: cam.a, p: 0, roll: 0, focal: 0, blend: 1, body: true };
  announced = epoch;
  reveal();
  walk.classList.add("lens");
  need = true;
}
export function closeLens() {
  if (!lens) return;
  lens = null;
  cam.roll = 0;
  cam.zoom = 1;
  cam.p = 0.066;
  env.sun = null;
  walk.classList.remove("lens");
  cvs.style.opacity = "";
  spawnAt(cam);
  need = true;
}
export function aimLens(v) {
  if (lens) Object.assign(lens, v);
}
export function lensYear(step = 0) {
  if (step) setEra(clamp(epoch + step, 0, 15));
  announced = epoch;
  return { year: dates[epoch], first: epoch === 0, last: epoch === 15, place: $("wPlace").textContent };
}
// El GPS de un móvil se equivoca entre cinco y quince metros. En una calle se corrige hacia su eje;
// en una plaza se respeta. Después se busca el hueco transitable más próximo.
export function lensSpot(x, z, error = 10) {
  let best = null,
    named = null;
  for (const [name, line] of geo.R)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i],
        dx = bx - ax,
        dz = bz - az,
        u = fraction(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)),
        X = ax + dx * u,
        Z = az + dz * u,
        d = hypot(x - X, z - Z);
      if (!best || d < best.d) best = { d, x: X, z: Z };
      if (name && (!named || d < named.d)) named = { d, name };
    }
  const within = x > -270 && x < 455 && z > -450 && z < 432;
  if (!within) return { within, name: named?.name, d: best?.d };
  const open = [0, 1, 2, 3].every((k) => openAt(x + 7 * cos((k * PI) / 2), z + 7 * sin((k * PI) / 2)));
  if (!open && best.d < clamp(error, 4, 14) + 4) {
    const keep = min(best.d, 1.4) / max(best.d, 0.01);
    x = best.x + (x - best.x) * keep;
    z = best.z + (z - best.z) * keep;
  }
  const spot = { x, z };
  safe(spot);
  return { within, x: spot.x, z: spot.z, name: named.d < 22 ? named.name : "", moved: hypot(spot.x - x, spot.z - z) };
}
// Sol de este momento en Vitoria-Gasteiz, o la luz de tarde del paseo si se prefiere ver de día.
export function lensLight(now = new Date()) {
  if (!now) {
    env.sun = null;
    env.hour = 17.2;
    need = true;
    return;
  }
  const day = now / 864e5 + 2440587.5 - 2451545,
    g = ((357.529 + 0.98560028 * day) * PI) / 180,
    l = ((280.459 + 0.98564736 * day + 1.915 * sin(g) + 0.02 * sin(2 * g)) * PI) / 180,
    e = (23.439 * PI) / 180,
    ra = atan2(cos(e) * sin(l), cos(l)),
    dec = Math.asin(sin(e) * sin(l)),
    lat = (42.849 * PI) / 180,
    H = ((280.46062 + 360.98564737 * day - 2.673) * PI) / 180 - ra;
  const up = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H),
    east = -cos(dec) * sin(H),
    north = cos(lat) * sin(dec) - sin(lat) * cos(dec) * cos(H);
  env.sun = [east, up, -north];
  // La hora del motor, que enciende faroles y ventanas, se ajusta a esa altura del sol.
  const noon = sin(lat) * sin(dec) + cos(lat) * cos(dec),
    k = Math.asin(clamp(up / max(noon, 0.3), -1, 1)) / PI;
  env.hour = up > -0.2 ? (east > 0 ? 7 + 13 * k : 20 - 13 * k) : 23.4;
  weatherUI(true);
  need = true;
}
export function lensPlan(canvas, x, z, scale, point) {
  paintMap(canvas.getContext("2d"), x, z, scale, -1, false, point);
}
export const lensFrame = () => cvs;
function lensTick(t, dt) {
  const L = lens,
    d = hypot(L.x - cam.x, L.z - cam.z);
  let moved = 0;
  if (d > 30) {
    cam.x = L.x;
    cam.z = L.z;
    build(epoch, cam);
  } else if (d > 0.02) {
    const k = 1 - Math.exp(-dt * 1.4);
    cam.x += (L.x - cam.x) * k;
    cam.z += (L.z - cam.z) * k;
    moved = d * k;
  }
  // Con la mano quieta se filtra el temblor; al girar deprisa se sigue sin retraso.
  const turn = lineAngle(cam.a, L.a),
    follow = (q) => 1 - Math.exp(-dt * (5 + 60 * min(1, abs(q) / 0.12)));
  cam.a += turn * follow(turn);
  cam.p += (L.p - cam.p) * follow(L.p - cam.p);
  cam.roll = (cam.roll || 0) + lineAngle(cam.roll || 0, L.roll) * follow(L.roll);
  tm += dt;
  if (t - lastMap > 400) {
    identify();
    lastMap = t;
  }
  if (!inside) nature(dt, 0);
  worldSound(tm);
  cvs.style.opacity = L.blend;
  // Mirando solo la cámara no se gasta batería en dibujar.
  if (L.blend < 0.02 && !need) return;
  if (!need && t - painted < (lensQuiet(turn, moved) ? 30 : 12)) return;
  const live = gpuReady(),
    r = innerWidth / innerHeight,
    pixels = (live ? 1100000 : 300000) * keepPace(t, t - painted) ** 2,
    height = max(2, min(Math.round(innerHeight * min(devicePixelRatio, 2)), Math.floor(sqrt(pixels / r)))),
    width = max(2, floor(height * r));
  if (width != cvs.width || height != cvs.height) {
    cvs.width = width;
    cvs.height = height;
  }
  cam.zoom = L.focal ? (L.focal * (height / innerHeight)) / max(width * 0.64, height * 0.84) : 1;
  const view = playFrame(cam, tm, width, height, 0, max(dt, 0.001), true);
  if (view instanceof HTMLCanvasElement) ctx.drawImage(view, 0, 0);
  else ctx.putImageData(new ImageData(view, width, height), 0, 0);
  painted = t;
  need = false;
  $("wBoot").hidden = true;
}
const lensQuiet = (turn, moved) => abs(turn) < 0.002 && moved < 0.002;
