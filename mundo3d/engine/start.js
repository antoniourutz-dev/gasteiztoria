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
  [57, 275, -2.37, 0.1],
  [-23.5, 731.7, 3.14, 0.03],
  [-331.5, 389.5, 0, 0.15],
  [-53, 307, 0.51, 0.157],
];
await boot();
export function enter(stop) {
  if (!ready) throw Error("No se pudo cargar la ciudad");
  walking();
  if (stop) {
    locate(arrivals[stop.n], fromYear(stop.era_idx));
    player.pitch = [5, 6, 9].includes(stop.n) ? 0.075 : -0.095;
    hint.hidden = true;
  }
}
export { aerial };
export function restoreSound() {
  if (sound && audio) audio.resume();
}
