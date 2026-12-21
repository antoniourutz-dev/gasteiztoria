export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const heading = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]);
export const length = (pts) => pts.slice(1).reduce((sum, p, i) => sum + distance(p, pts[i]), 0);
export function points(tour, index) {
  const stop = tour.stops[index];
  return [index ? tour.stops[index - 1].point : tour.start, ...(stop.via || []), stop.point];
}
export function sample(path, metres) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      d = distance(a, b);
    if (d > 0 && metres <= d)
      return [a[0] + ((b[0] - a[0]) * metres) / d, a[1] + ((b[1] - a[1]) * metres) / d];
    metres -= d;
  }
  return path.at(-1);
}
export function validate(tours) {
  const ids = new Set();
  const valid = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  for (const t of tours) {
    if (
      ids.has(t.id) ||
      !/^[-a-z0-9]{1,48}$/.test(t.id) ||
      !Number.isInteger(t.epoch) ||
      t.epoch < 0 ||
      t.epoch > 15 ||
      !t.stops?.length ||
      !valid(t.start)
    )
      throw Error("Ruta inválida " + t.id);
    ids.add(t.id);
    t.stops.forEach((s, i) => {
      if (
        !valid(s.look) ||
        !points(t, i).every(valid) ||
        !Number.isFinite(s.pitch) ||
        length(points(t, i)) < 0.1 ||
        !/^[-a-z0-9]{1,64}$/.test(s.clip)
      )
        throw Error(t.id + " · parada " + (i + 1));
    });
  }
  return tours;
}
