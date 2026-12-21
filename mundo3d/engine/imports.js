const {
  resetAtlas,
  eras,
  docs,
  $,
  icon,
  clamp,
  click,
  maps,
  loadMap,
  drawLayers,
  stop,
  change,
  comparison,
} = window.GT;
import { lanes, closestLane, along, periodNote, sources } from "./src/cantones.mjs";
import { voiceURL } from "./src/voice.mjs";

import { world } from "./src/assets.mjs";
import { createTour } from "./src/freetours.mjs";
const {
  binary,
  geo,
  heads,
  faces,
  books,
  jacket,
  roomsArt,
  artists,
  refs,
  tracings,
  periPhotos,
  portraits,
  surfaces,
  cards,
  tours,
} = await world();
