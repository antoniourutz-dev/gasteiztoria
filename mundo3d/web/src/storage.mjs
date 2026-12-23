// The publishable key is scoped by Storage policies. Each catalogue has its own allowlist.
const key = "sb_publishable_USopGmel8SEMUckG1DoXTA_2-O0fQQk";
const host = "https://awdajwrzxceqazmaorxc.supabase.co/storage/v1";
export function createResolver(tracks) {
  const cache = new Map();
  return async function voiceURL(track, force = false) {
    const name = tracks[track];
    if (!Object.hasOwn(tracks, track)) throw Error("Pista desconocida");
    const saved = cache.get(track);
    if (!force && saved?.until > Date.now()) return saved.url;
    const r = await fetch(host + "/object/sign/gasteiztoria-audio/" + name, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 3600 }),
      signal: AbortSignal.timeout(16000),
    });
    if (!r.ok) throw Error("No se pudo abrir la pista");
    const { signedURL } = await r.json();
    if (!signedURL?.startsWith("/object/sign/gasteiztoria-audio/" + name + "?"))
      throw Error("Enlace de audio incorrecto");
    const url = host + signedURL;
    cache.set(track, { url, until: Date.now() + 3300000 });
    return url;
  };
}
