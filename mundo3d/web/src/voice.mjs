// Pública por diseño. La política de Storage solo permite escuchar las 56 copias enumeradas.
const key = "sb_publishable_USopGmel8SEMUckG1DoXTA_2-O0fQQk";
const host = "https://awdajwrzxceqazmaorxc.supabase.co/storage/v1";
const tracks = {
  "defensa/00-presentacion.mp3": "freetours/web-v1/defensa-00-presentacion-8722790286.mp3",
  "defensa/01-muralla.mp3": "freetours/web-v1/defensa-01-muralla-eb77185546.mp3",
  "defensa/02-correria.mp3": "freetours/web-v1/defensa-02-correria-f03e27133c.mp3",
  "defensa/03-catedral-vieja.mp3": "freetours/web-v1/defensa-03-catedral-vieja-c32d1f2273.mp3",
  "defensa/04-juderia.mp3": "freetours/web-v1/defensa-04-juderia-aa0da81264.mp3",
  "defensa/05-san-miguel.mp3": "freetours/web-v1/defensa-05-san-miguel-80d73da070.mp3",
  "defensa/06-san-vicente.mp3": "freetours/web-v1/defensa-06-san-vicente-682fed869f.mp3",
  "defensa/07-muralla-hoy.mp3": "freetours/web-v1/defensa-07-muralla-hoy-7e338fbf09.mp3",
  "almendra/00-presentacion-grave-final.mp3":
    "freetours/web-v1/almendra-00-presentacion-2f31589755.mp3",
  "almendra/01-hallazgos-grave.mp3": "freetours/web-v1/almendra-01-hallazgos-d3affefed4.mp3",
  "almendra/02-muralla-grave.mp3": "freetours/web-v1/almendra-02-muralla-5360fe5a5e.mp3",
  "almendra/03-herreria-grave.mp3": "freetours/web-v1/almendra-03-herreria-ad03f7914b.mp3",
  "almendra/04-juderia-grave.mp3": "freetours/web-v1/almendra-04-juderia-1ce6e5f9f9.mp3",
  "almendra/05-catedral-vieja-grave.mp3": "freetours/web-v1/almendra-05-catedral-vieja-3c7281f5ca.mp3",
  "almendra/06-san-vicente-grave.mp3": "freetours/web-v1/almendra-06-san-vicente-31ad4e4513.mp3",
  "almendra/07-arquillos-grave.mp3": "freetours/web-v1/almendra-07-arquillos-7132e97f01.mp3",
  "almendra/08-dato-grave.mp3": "freetours/web-v1/almendra-08-dato-34d10df2ed.mp3",
  "almendra/09-catedral-nueva-grave.mp3": "freetours/web-v1/almendra-09-catedral-nueva-72086bc009.mp3",
  "almendra/10-virgen-blanca-grave.mp3": "freetours/web-v1/almendra-10-virgen-blanca-51c9c04196.mp3",
  "episodes/01.mp3": "freetours/web-v1/episodes-01-0d7902991b.mp3",
  "episodes/02.mp3": "freetours/web-v1/episodes-02-1333b2c021.mp3",
  "episodes/03.mp3": "freetours/web-v1/episodes-03-e8e5adcb41.mp3",
  "episodes/04.mp3": "freetours/web-v1/episodes-04-4c86c6f503.mp3",
  "episodes/05.mp3": "freetours/web-v1/episodes-05-b12dc30efb.mp3",
  "episodes/06.mp3": "freetours/web-v1/episodes-06-59857c8642.mp3",
  "episodes/07.mp3": "freetours/web-v1/episodes-07-96715246d4.mp3",
  "episodes/08.mp3": "freetours/web-v1/episodes-08-041d442503.mp3",
  "episodes/09.mp3": "freetours/web-v1/episodes-09-ffa423ae55.mp3",
  "episodes/10.mp3": "freetours/web-v1/episodes-10-0702c6c3ad.mp3",
  "episodes/11.mp3": "freetours/web-v1/episodes-11-e53554f037.mp3",
  "episodes/12.mp3": "freetours/web-v1/episodes-12-551e267832.mp3",
  "episodes/13.mp3": "freetours/web-v1/episodes-13-3f3ca1e95d.mp3",
  "episodes/14.mp3": "freetours/web-v1/episodes-14-b1a944ae0f.mp3",
  "episodes/15.mp3": "freetours/web-v1/episodes-15-e7794f75cc.mp3",
  "episodes/16.mp3": "freetours/web-v1/episodes-16-864bec81f8.mp3",
  "episodes/17.mp3": "freetours/web-v1/episodes-17-4d0838526f.mp3",
  "episodes/18.mp3": "freetours/web-v1/episodes-18-ec32100833.mp3",
  "episodes/19.mp3": "freetours/web-v1/episodes-19-4bf1137b29.mp3",
  "episodes/20.mp3": "freetours/web-v1/episodes-20-452c4b72b8.mp3",
  "episodes/21.mp3": "freetours/web-v1/episodes-21-73b2e48561.mp3",
  "episodes/22.mp3": "freetours/web-v1/episodes-22-c89616de7e.mp3",
  "episodes/23.mp3": "freetours/web-v1/episodes-23-bc02c733e0.mp3",
  "episodes/24.mp3": "freetours/web-v1/episodes-24-6aa7c01e1d.mp3",
  "episodes/25.mp3": "freetours/web-v1/episodes-25-7b534c02a2.mp3",
  "episodes/26.mp3": "freetours/web-v1/episodes-26-55d9b49506.mp3",
  "episodes/27.mp3": "freetours/web-v1/episodes-27-4ac9333918.mp3",
  "episodes/28.mp3": "freetours/web-v1/episodes-28-b5151aa502.mp3",
  "freetours/colina/01-muestra.mp3": "freetours/web-v1/freetours-colina-01-muestra-cda36d417b.mp3",
  "freetours/colina/02-muestra.mp3": "freetours/web-v1/freetours-colina-02-muestra-8f17ca47c7.mp3",
  "freetours/colina/03-muestra.mp3": "freetours/web-v1/freetours-colina-03-muestra-00547d52eb.mp3",
  "freetours/cordon/01-muestra.mp3": "freetours/web-v1/freetours-cordon-01-muestra-fd48b2a06b.mp3",
  "freetours/cordon/02-muestra.mp3": "freetours/web-v1/freetours-cordon-02-muestra-1cf2eaba94.mp3",
  "freetours/cordon/03-muestra.mp3": "freetours/web-v1/freetours-cordon-03-muestra-974b67f0e7.mp3",
  "freetours/plaza/01-muestra.mp3": "freetours/web-v1/freetours-plaza-01-muestra-1d374ff369.mp3",
  "freetours/plaza/02-muestra.mp3": "freetours/web-v1/freetours-plaza-02-muestra-1ce779ddbc.mp3",
  "freetours/plaza/03-muestra.mp3": "freetours/web-v1/freetours-plaza-03-muestra-a1702202b6.mp3",
};
const cache = new Map();
export async function voiceURL(track, force = false) {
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
}
