import { createResolver } from "./storage.mjs";

// Only the guided routes can request a stop.
const tracks = {
  "defensa/00-presentacion.mp3": "freetours/web-v1/defensa-00-presentacion-8722790286.mp3",
  "defensa/01-muralla.mp3": "freetours/web-v1/defensa-01-muralla-eb77185546.mp3",
  "defensa/02-correria.mp3": "freetours/web-v1/defensa-02-correria-f03e27133c.mp3",
  "defensa/03-catedral-vieja.mp3": "freetours/web-v1/defensa-03-catedral-vieja-c32d1f2273.mp3",
  "defensa/04-juderia.mp3": "freetours/web-v1/defensa-04-juderia-aa0da81264.mp3",
  "defensa/05-san-miguel.mp3": "freetours/web-v1/defensa-05-san-miguel-80d73da070.mp3",
  "defensa/06-san-vicente.mp3": "freetours/web-v1/defensa-06-san-vicente-682fed869f.mp3",
  "defensa/07-muralla-hoy.mp3": "freetours/web-v1/defensa-07-muralla-hoy-7e338fbf09.mp3",
  "almendra/00-presentacion-grave-final.mp3": "freetours/web-v1/almendra-00-presentacion-2f31589755.mp3",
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
  "freetours/colina/01-muestra.mp3": "freetours/web-v1/freetours-colina-01-muestra-cda36d417b.mp3",
  "freetours/colina/02-muestra.mp3": "freetours/web-v1/freetours-colina-02-muestra-8f17ca47c7.mp3",
  "freetours/colina/03-muestra.mp3": "freetours/web-v1/freetours-colina-03-muestra-00547d52eb.mp3",
  "freetours/cordon/01-muestra.mp3": "freetours/web-v1/freetours-cordon-01-muestra-fd48b2a06b.mp3",
  "freetours/cordon/02-muestra.mp3": "freetours/web-v1/freetours-cordon-02-muestra-1cf2eaba94.mp3",
  "freetours/cordon/03-muestra.mp3": "freetours/web-v1/freetours-cordon-03-muestra-974b67f0e7.mp3",
  "freetours/plaza/01-muestra.mp3": "freetours/web-v1/freetours-plaza-01-muestra-1d374ff369.mp3",
  "freetours/plaza/02-muestra.mp3": "freetours/web-v1/freetours-plaza-02-muestra-1ce779ddbc.mp3",
  "freetours/plaza/03-muestra.mp3": "freetours/web-v1/freetours-plaza-03-muestra-a1702202b6.mp3"
};
export const voiceURL = createResolver(tracks);
