import { lanes, along, periodNote } from "./cantones.mjs";
// Inversa de la transformación afín de city.json. Los dos motores tienen orígenes distintos.
function mapPoint([x, z]) {
  const X = x + 4440.64953,
    Z = z + 4755.55376,
    D = 9314.800627 * 9015.963936 + 35.080565 * 35.992569;
  return window.G3D_BRIDGE.uvToXz(
    (9015.963936 * X - 35.080565 * Z) / D,
    (35.992569 * X + 9314.800627 * Z) / D,
  );
}
const paths = lanes.map((l) => {
  const pts = [];
  for (let d = 0; d < l.length; d += 4) pts.push(mapPoint(along(l, d)));
  return { pts: [...pts, mapPoint(l.points.at(-1))], center: mapPoint(along(l, l.length * 0.5)) };
});
// Paradas con acceso real en el modelo peatonal. El resto del fondo
// conserva su referencia cartográfica sin inventar una calle transitable.
const visits = {
  "plaza-nueva": [6, 7],
  "plaza-nueva-mercado-1970": [6, 7],
  "santa-maria": [9, 5],
  "santa-maria-mercado-navidad-1985": [9, 5],
  "portalon-1955": [10, 5],
  "correria-14": ["corcuera", 7, 14],
  "tienda-34816": ["ochoa", 11, 11],
  "virgen-blanca": [12, 5],
  "abastos-fachada-1963": [7, 9, 11],
  "abastos-lateral-1963": [7, 9, 11],
  "dato-1911": ["dato", 9, 9],
};
const detailPhotos = [
  "plaza-nueva",
  "plaza-nueva-mercado-1970",
  "florida-quiosco-1909",
  "florida-quiosco",
  "estacion",
  "andenes-estacion-norte-1951-59",
];
export function installDiscovery(atlas, enter) {
  const { $ } = atlas,
    stage = $("stage"),
    toggle = $("findCity"),
    tr = (es, eu) => (atlas.lang === "eu" ? eu : es);
  const pane = document.createElement("section"),
    layer = document.createElement("div"),
    viewer = document.createElement("dialog");
  pane.id = "discover";
  layer.id = "cityOverlay";
  viewer.id = "photoLight";
  pane.hidden = layer.hidden = true;
  stage.append(layer, pane, viewer);
  pane.innerHTML = `<div class="dhead"><button id="laneTab"></button><button id="photoTab"></button><button id="dClose">×</button></div>
 <div id="dBody">
 <div class="picker"><button id="dPrev">‹</button><select id="dSelect"></select><button id="dNext">›</button></div>
 <div class="dActions"><span id="dInfo"></span><button id="dVisit" hidden></button><button id="dAction"></button></div>
 <button id="dPhoto" hidden><img alt=""><span aria-hidden="true">⤢</span></button>
 <div id="dStory" aria-live="polite"></div><p id="dNote"></p>
 <a id="dAtlas"></a></div>`;
  viewer.innerHTML =
    '<div class="photoTitle"><b></b><button>×</button></div><img><p></p><small></small>';
  viewer.querySelector("button").onclick = () => viewer.close();
  viewer.onclick = (e) => {
    if (e.target === viewer) viewer.close();
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  layer.append(svg);
  let index = 0,
    photo = 0,
    catalog,
    photos = false,
    stamp = "",
    anim = 0;
  const name = (l) => (atlas.lang === "eu" ? l.eu : l.title);
  const marks = paths.map((path, i) => {
    const g = document.createElementNS(svg.namespaceURI, "g");
    const createLine = () => document.createElementNS(svg.namespaceURI, "polyline");
    g.append(createLine(), createLine());
    svg.append(g);
    const marker = document.createElement("button");
    marker.textContent = i + 1;
    marker.onclick = () => select(i);
    layer.append(marker);
    return { g, marker };
  });
  const target = document.createElement("button");
  target.className = "lensPin";
  target.innerHTML = atlas.icon("full");
  target.onclick = showPhoto;
  layer.append(target);
  const point = () =>
    photos ? window.G3D_BRIDGE.uvToXz(...catalog.photos[photo].anchor) : paths[index].center;
  function place() {
    const v = photos && visits[catalog.photos[photo].id];
    return v && atlas.year >= v[1] && atlas.year <= (v[2] ?? 14) ? v[0] : null;
  }
  function paint() {
    if (pane.hidden) return;
    if (atlas.split) {
      close();
      return;
    }
    if (stamp !== atlas.lang + atlas.year) content();
    function position(marker, center) {
      const [x, y] = atlas.project(...center, photos ? 13 : 3);
      marker.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
      marker.hidden =
        x < 10 || x > innerWidth - 10 || y < 62 || y > innerHeight - (innerHeight < 560 ? 112 : 158);
    }
    if (photos) {
      position(target, point());
      return;
    }
    marks.forEach(({ g, marker }, i) => {
      const available = atlas.year >= lanes[i].first;
      marker.hidden = !available;
      g.style.display = available ? "" : "none";
      if (!available) return;
      const pts = paths[i].pts
        .map((p) =>
          atlas
            .project(...p, 1.7)
            .map((v) => v.toFixed(1))
            .join(","),
        )
        .join(" ");
      for (const n of g.children) n.setAttribute("points", pts);
      position(marker, paths[i].center);
    });
  }
  function cancel() {
    cancelAnimationFrame(anim);
  }
  function focus(instant = false) {
    cancel();
    const [x, z] = point(),
      phone = innerWidth <= 700 && innerHeight > 540,
      from = atlas.cam,
      to = {
        x,
        z,
        angle: -0.41,
        tilt: 0.92,
        span: photos
          ? phone
            ? 490
            : 970
          : phone
            ? 555
            : Math.max(745, (innerWidth / innerHeight) * 524),
        px: phone ? 0.46 : 0.615,
        py: phone ? 0.56 : 0.44,
      };
    if (photos) {
      const id = catalog.photos[photo].id;
      if (detailPhotos.includes(id) || catalog.photos[photo].group === "centro") {
        to.span = phone ? 235 : 430;
        to.tilt = 0.68;
        if (
          id.startsWith("plaza-nueva") ||
          id.startsWith("florida-quiosco") ||
          id.includes("estacion-norte") ||
          id === "estacion"
        )
          to.span = phone ? 160 : 281;
      }
    }
    const start = performance.now(),
      fast = instant || matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick(now) {
      const t = fast ? 1 : Math.min(1, (now - start) / 650),
        u = t * t * (3 - 2 * t),
        view = {};
      for (const k in to) view[k] = from[k] + (to[k] - from[k]) * u;
      atlas.frame(view, t < 1);
      if (t < 1) anim = requestAnimationFrame(tick);
    }
    tick(start);
  }
  const entries = () => (photos ? catalog.photos : lanes);
  function syncLink() {
    const url = new URL(location.href);
    url.searchParams.delete("canton");
    url.searchParams.delete("foto");
    if (!pane.hidden)
      url.searchParams.set(
        photos ? "foto" : "canton",
        photos ? catalog.photos[photo].id : lanes[index].key,
      );
    if (url.href !== location.href) history.replaceState(null, "", url);
  }
  function select(i, instant = false) {
    const count = entries().length;
    i = (i + count) % count;
    atlas.stop();
    if (photos) {
      photo = i;
      const years = catalog.photos[photo].years;
      if (years) {
        const y = (years[0] + years[1]) / 2;
        const nearest = atlas.eras.reduce(
          (b, e, j) => (Math.abs(+e[0] - y) < Math.abs(+atlas.eras[b][0] - y) ? j : b),
          1,
        );
        if (nearest !== atlas.year) atlas.change(nearest);
      }
    } else index = i;
    syncLink();
    content();
    $("dBody").scrollTop = 0;
    focus(instant);
  }
  function showPhoto() {
    const p = catalog.photos[photo],
      lang = atlas.lang;
    viewer.querySelector("b").textContent = p.title[lang] + " · " + p.date[lang];
    const img = viewer.querySelector("img");
    img.src = $("dPhoto").firstChild.src;
    img.alt = p.title[lang];
    viewer.querySelector("p").textContent = p.caption[lang] + " " + p.precision[lang];
    viewer.querySelector("small").textContent = [p.author, p.ref].filter(Boolean).join(" · ");
    if (!viewer.open) viewer.showModal();
  }
  function content() {
    stamp = atlas.lang + atlas.year;
    const n = atlas.year,
      l = lanes[index],
      lang = atlas.lang,
      j = photos ? photo : index;
    $("dSelect").value = j;
    $("laneTab").setAttribute("aria-pressed", !photos);
    $("photoTab").setAttribute("aria-pressed", photos);
    $("dPhoto").hidden = !photos;
    target.hidden = !photos;
    svg.style.display = photos ? "none" : "block";
    const year = atlas.eras[n][0];
    marks.forEach(({ g, marker }, i) => {
      marker.hidden = photos;
      marker.title = marker.ariaLabel = name(lanes[i]);
      marker.classList.toggle("current", index === i);
      g.classList.toggle("current", index === i);
    });
    const button = $("dAction");
    $("dVisit").hidden = place() === null;
    $("dVisit").textContent = tr("A pie · ", "Oinez · ") + year + " →";
    $("dVisit").onclick = walk;
    if (photos) {
      const p = catalog.photos[j],
        img = $("dPhoto").firstChild;
      img.alt = p.title[lang];
      if (img.dataset.id !== p.id) {
        img.src = "/city/photos/" + p.id + ".webp";
        img.dataset.id = p.id;
      }
      $("dInfo").textContent = p.date[lang];
      button.textContent = tr("Ampliar", "Handitu");
      button.onclick = showPhoto;
      const title = document.createElement("b");
      title.textContent = p.title[lang];
      $("dStory").replaceChildren(title, p.caption[lang]);
      $("dNote").textContent = tr("Maqueta de ", "Maketa · ") + year + " · " + p.precision[lang];
    } else {
      $("dInfo").textContent = year + " · " + Math.round(l.length) + " m";
      button.textContent =
        tr("A pie", "Oinez") + (n < l.first ? " · " + atlas.eras[l.first][0] : "") + " →";
      button.onclick = walk;
      $("dStory").replaceChildren();
      const b = document.createElement("b");
      b.textContent = l.cross;
      $("dStory").append(
        b,
        n < l.first
          ? tr(
              "En esta época la población aún se concentra en la cima del cerro o en la otra ladera.",
              "Garai honetan herria muino gainean edo beste hegalean dago.",
            )
          : lang === "eu"
            ? l.storyEu
            : l.story,
      );
      $("dNote").textContent = periodNote(l, n, lang === "eu");
    }
    $("dAtlas").href = window.G3D_BRIDGE.xzToAtlasUrl(...point(), 530);
  }
  function options() {
    const sel = $("dSelect");
    sel.replaceChildren();
    const groups = new Map();
    entries().forEach((item, i) => {
      let parent = sel;
      if (photos) {
        if (!groups.has(item.group)) {
          parent = document.createElement("optgroup");
          parent.label = catalog.areas[item.group]?.[atlas.lang] || item.group;
          sel.append(parent);
          groups.set(item.group, parent);
        } else parent = groups.get(item.group);
      }
      parent.append(new Option(i + 1 + " · " + (photos ? item.title[atlas.lang] : name(item)), i));
    });
  }
  function labels() {
    toggle.lastElementChild.textContent = tr("Cantones y fotos", "Kantoiak eta argazkiak");
    toggle.title = toggle.ariaLabel = tr(
      "Cantones y fotografías históricas",
      "Kantoiak eta argazki historikoak",
    );
    pane.ariaLabel = toggle.title;
    $("laneTab").textContent = tr("Cantones", "Kantoiak") + " · " + lanes.length;
    $("photoTab").textContent =
      tr("Fotos", "Argazkiak") + (catalog ? " · " + catalog.photos.length : "");
    $("dClose").ariaLabel = viewer.querySelector("button").ariaLabel = tr("Cerrar", "Itxi");
    $("dPrev").ariaLabel = tr("Anterior", "Aurrekoa");
    $("dNext").ariaLabel = tr("Siguiente", "Hurrengoa");
    $("dSelect").ariaLabel = tr("Elegir lugar", "Aukeratu lekua");
    $("dPhoto").ariaLabel = target.ariaLabel = tr("Ampliar fotografía", "Handitu argazkia");
    $("dAtlas").textContent = tr("Situar en el atlas 2D ↗", "Ikusi 2D atlasean ↗");
    if (!pane.hidden) {
      options();
      content();
    }
  }
  function open(i = index, instant = false) {
    if (atlas.split) atlas.comparison(false);
    atlas.stop();
    photos = false;
    stage.classList.add("discovering");
    pane.hidden = layer.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    options();
    select(i, instant);
  }
  function close() {
    if (pane.hidden) return;
    cancel();
    stage.classList.remove("discovering");
    pane.hidden = layer.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    syncLink();
    atlas.refresh(false);
  }
  function walk() {
    if (!pane.hidden && !photos) {
      if (atlas.year < lanes[index].first) atlas.change(lanes[index].first);
      enter(index);
    } else if (!pane.hidden && place() !== null) enter({ spot: place() });
    else enter(null);
  }
  $("photoTab").onclick = () => loadPhotos();
  async function loadPhotos(preferred) {
    if (photos) return;
    $("photoTab").disabled = true;
    try {
      if (!catalog) {
        const data = await fetch("/city/photos.json");
        if (!data.ok) throw Error(data.status);
        catalog = await data.json();
        catalog.photos.sort(
          (a, b) =>
            Number(b.group === "centro") - Number(a.group === "centro") ||
            a.group.localeCompare(b.group),
        );
        photo = Math.max(
          0,
          catalog.photos.findIndex((p) => p.id === "plaza-nueva"),
        );
      }
      if (pane.hidden) return;
      if (preferred) {
        const spot = catalog.photos.findIndex((p) => p.id === preferred);
        if (spot >= 0) photo = spot;
      }
      photos = true;
      labels();
      select(photo);
    } catch {
      $("photoTab").textContent = tr("Reintentar fotos", "Saiatu berriro");
    } finally {
      $("photoTab").disabled = false;
    }
  }
  $("laneTab").onclick = () => open();
  $("dSelect").onchange = (e) => select(+e.target.value);
  $("dNext").onclick = () => select((photos ? photo : index) + 1);
  $("dPrev").onclick = () => select((photos ? photo : index) - 1);
  $("dPhoto").onclick = showPhoto;
  toggle.onclick = () => (pane.hidden ? open() : close());
  $("dClose").onclick = () => {
    close();
    toggle.focus();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !pane.hidden && !document.querySelector("dialog[open]"))
      $("dClose").click();
  });
  for (let type of ["pointerdown", "wheel"])
    stage.addEventListener(type, cancel, { passive: true, capture: true });
  window.addEventListener("gt-lang", labels);
  window.addEventListener("gt-return-canton", (e) => open(e.detail, true));
  atlas.onPaint = paint;
  labels();
  function restore() {
    const query = new URLSearchParams(location.search);
    const id = lanes.findIndex((l) => l.key === query.get("canton"));
    if (id >= 0) open(id, true);
    else if (query.has("foto")) {
      open(0, true);
      loadPhotos(query.get("foto"));
    }
  }
  return { close, walk, restore };
}
