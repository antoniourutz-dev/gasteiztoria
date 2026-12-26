// Posición y orientación sobre un paso transitable del modelo peatonal.
// La planta y la escala del visor aéreo son distintas.
const arrivals = [
  null,
  [18.45, -132, 3.04, 0.04],
  [-47.8, -66, -0.5, 0.1],
  [-132.2, -103.99, -2.914, 0.1],
  [266.97, 113.31, -0.209, 0.09],
  [25, -132, -0.49, 0.282],
  [80, 129, 2.37, 0.22],
  [50, 304, -0.164, 0.096],
  [-23.5, 731.7, 3.14, 0.03],
  [-331.5, 389.5, 0, 0.15],
  [-53, 307, 0.51, 0.157],
];
const defenceArrivals = [
  null,
  [-47.8, -66, -0.91, 0.132],
  [-131.8, 121.55, -2.87, 0.084],
  [25, -132, -0.49, 0.282],
  [266.97, 113.31, -0.209, 0.09],
  [48, 212, -1.45, 0.19],
  [80, 129, 2.37, 0.22],
  [-49.05, -67.12, -1.12, 0.123],
];
await boot();
export function enter(stop) {
  if (!ready) throw Error("No se pudo cargar la ciudad");
  walking();
  if (stop) arrive(stop, false);
  hudAt = performance.now();
  if (navigator.userActivation?.hasBeenActive) wakeSound();
}
export { aerial };
export function restoreSound() {
  if (sound && audio) audio.resume();
}

// El cambio de siglo ocurre en el motor peatonal. Solo avanzamos por suelo
// comprobado en la escena de destino. El visitante puede tomar el control.
let approach = null;
export function whenArrived() {
  if (!approach) return Promise.resolve();
  return new Promise((resolve) => {
    approach.resolve = resolve;
  });
}
export function endApproach() {
  approach?.resolve?.();
  approach = null;
}
export function pauseApproach(on) {
  if (approach) approach.paused = on;
}
export function startGuide() {
  if (wd.open) wd.close();
  if (story) endListen();
  stopTour();
  releaseMouse();
  reset();
  if (sound && audio) audio.suspend();
  if (compact) toggleHUD();
}
export function arrive(stop, walkIn = true) {
  endApproach();
  const defence = stop.tour === "defensa";
  const pos = (defence ? defenceArrivals : arrivals)[stop.n];
  locate(pos, fromYear(stop.era_idx));
  player.pitch = defence ? pos[3] * 0.54 : [5, 6, 7, 9].includes(stop.n) ? 0.075 : -0.095;
  hint.hidden = true;
  if (!walkIn || reduced) {
    flash = false;
    return;
  }
  const ax = sin(cam.a),
    az = -cos(cam.a);
  let metres = 0;
  for (let d = 0.12; d < 2.8; d += 0.12) {
    if (!openAt(cam.x - ax * d, cam.z - az * d)) break;
    metres = d;
  }
  if (metres < 0.59) return;
  approach = { x: cam.x, z: cam.z, ax, az, metres, t: 0, paused: false };
  cam.x -= ax * metres;
  cam.z -= az * metres;
}
function approachStep(dt) {
  const a = approach;
  if (a.paused) return 0;
  a.t += dt;
  const u = fraction((a.t - 0.22) / (a.metres / 1.26 + 0.5)),
    left = a.metres * (1 - u * u * (3 - 2 * u));
  const vx = a.x - a.ax * left - cam.x,
    vz = a.z - a.az * left - cam.z;
  cam.x += vx;
  cam.z += vz;
  if (u === 1) endApproach();
  return actorStep(player, dt, vx, vz, false);
}
// Acceso para las pruebas automáticas y para medir el rendimiento.
if (lightQuery.has("prueba"))
  window.PASEO = {
    get cam() {
      return cam;
    },
    get photo() {
      return sunPass?.photo || null;
    },
    get outskirts() {
      return sunPass?.outskirts || null;
    },
    get people() {
      return people;
    },
    get counts() {
      return { solid, people: ptr / 17 - solid, epoch, w: cvs.width, h: cvs.height, light: cvs.dataset.light };
    },
    env,
    player,
    go(x, z, a, p = 0.05, n = epoch) {
      locate([x, z, a, p], n);
      need = true;
    },
    mode(m) {
      setMode(m, cam);
      spawnAt(cam);
      need = true;
    },
    build(n = epoch) {
      const t = performance.now();
      build(n, cam);
      return performance.now() - t;
    },
    frame(w, h, t = 1) {
      const a = performance.now();
      playFrame(cam, t, w, h, 0, 0.016, true);
      return performance.now() - a;
    },
    // Coste de la gente en el procesador, sin contar la tarjeta gráfica.
    crowd(n = 20) {
      const eye = { ...cam, body: false, actor: cam };
      const a = performance.now();
      for (let i = 0; i < n; i++) {
        ptr = solid * 17;
        animate(eye, 1 + i * 0.016);
      }
      return { ms: (performance.now() - a) / n, triangles: ptr / 17 - solid };
    },
    openAt,
    walks,
  };
