function paintMap(c, x, z, s, layer = -1, small = false, point = null, selected = null) {
  let w = c.canvas.width,
    h = c.canvas.height;
  c.save();
  c.fillStyle = small ? "#152c2c" : "#f1e9d8";
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(s, s);
  c.translate(-x, -z);
  let path = (l) => {
    c.beginPath();
    for (let p of l) c.lineTo(...p);
  };
  if (layer >= 0 && maps[layer]) {
    let M = geo.warp[layer] || geo.matrix;
    c.save();
    c.transform(M[0][0], M[0][1], M[1][0], M[1][1], M[2][0], M[2][1]);
    drawLayers(c, layer);
    c.restore();
  } else {
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = small ? "#41544d" : "#fffdf7";
    c.lineWidth = small ? 3.5 : 5;
    for (let [n, l] of geo.R) {
      if (small && hypot(l[0][0] - x, l[0][1] - z) > 270) continue;
      path(l);
      c.stroke();
    }
    c.fillStyle = small ? "#bcb9a0" : "#b4b3a5";
    for (let b of active) {
      if (abs(b.x - x) > w / (2 * s) + b.r || abs(b.z - z) > h / (2 * s) + b.r) continue;
      path(b.p);
      c.fillStyle = churchT[b.i] ? (small ? "#f7d392" : "#b9824a") : small ? "#9ca99d" : "#a7a99a";
      c.fill();
    }
    c.fillStyle = small ? "#e1ba7d" : "#a27046";
    if (epoch >= 4 && epoch <= 10) {
      c.fillRect(134, 244, 64, 21);
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 4;
      c.strokeRect(146, 268, 39, 39);
    }
    if (epoch >= 10 && epoch <= 12) c.fillRect(198, 378, 36, 37);
    if (epoch < 2)
      for (let i = 0; i < 6; i++)
        for (let d of [-1, 1]) c.fillRect(14 + d * 10, -162 + i * 10.67, 8, 6);
    if (!small) {
      c.lineWidth = 3.5 / s;
      c.textAlign = "center";
      c.font = "bold " + 16 / s + "px DM";
      c.strokeStyle = "#fffaeb";
      c.fillStyle = "#203832";
      for (let [X, Z, label] of labels) {
        if (
          s < 1.6 &&
          ![
            "Santa María",
            "Plaza Nueva",
            "Burullería",
            "San Vicente",
            "San Pedro",
            "Herrería",
            "Pintorería",
            "Fueros",
          ].includes(label)
        )
          continue;
        c.strokeText(label, X, Z);
        c.fillText(label, X, Z);
      }
    }
  }
  if (layer === -1 && !annex() && !inside) {
    c.strokeStyle = small ? "#ffcd79" : "#9d4b28";
    c.lineWidth = (small ? 2.45 : 3.2) / s;
    for (const lane of lanes)
      if (epoch >= lane.first) {
        path(lane.points);
        c.stroke();
      }
  }
  if (layer === -2) {
    c.lineWidth = 1.65 / s;
    c.textAlign = "center";
    c.font = "bold " + 17 / s + "px DM";
    c.lineJoin = "round";
    for (let b of geo.peri) {
      path(b.p);
      c.fillStyle = b.m == selected ? "#ca53279e" : ["#d18a4899", "#307b7677", "#829d4599"][b.z];
      c.fill();
      c.strokeStyle = ["#a85327", "#326e62", "#60763b"][b.z];
      c.stroke();
    }
    for (let b of geo.peri) {
      if (b.m === "W" && b.p.length > 13) continue;
      c.lineWidth = 4 / s;
      c.strokeStyle = "#fffbf0";
      c.strokeText(b.m, ...b.c);
      c.fillStyle = "#192e26";
      c.fillText(b.m, ...b.c);
    }
  }
  freeTour.paint(c, s);
  if (waypoint) {
    let dx = waypoint[0] - x,
      dz = waypoint[1] - z,
      f = small ? min(1, (w * 0.41) / s / max(0.01, hypot(dx, dz))) : 1;
    let X = x + dx * f,
      Z = z + dz * f;
    c.beginPath();
    c.arc(X, Z, (small ? 10 : 7) / s, 0, ring);
    c.fillStyle = "#ff752a";
    c.fill();
    c.strokeStyle = "#fff5d5";
    c.lineWidth = 2 / s;
    c.stroke();
  }
  if (point) {
    c.strokeStyle = "#fef4d4";
    c.fillStyle = "#bb522e";
    c.lineWidth = 3 / s;
    c.beginPath();
    c.arc(...point, 9 / s, 0, ring);
    c.fill();
    c.stroke();
  }
  c.translate(cam.x, cam.z);
  c.save();
  c.rotate(cam.a);
  if (small) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 42 / s, -2.16, -0.98);
    c.closePath();
    c.fillStyle = "#f9df9466";
    c.fill();
  }
  c.restore();
  c.rotate(player.mode == 2 ? cam.a : player.face);
  c.scale(1 / s, 1 / s);
  c.fillStyle = small ? "#ffcd72" : "#ae4028";
  c.strokeStyle = small ? "#263531" : "#fff7dd";
  c.lineWidth = 3;
  path([
    [0, -17],
    [-11, 12],
    [0, 7],
    [11, 12],
    [0, -17],
  ]);
  c.stroke();
  c.fill();
  c.restore();
}
function mapRoom(q = null, j = -1) {
  modal(
    "Mapa a pie · " + dates[epoch],
    "Calles y planos",
    '<div class="pills"><select id="layerSel" aria-label="Elegir plano"><option value="-1">Modelo de ' +
      dates[epoch] +
      '</option><option value="-2">Manzanas · PERI 2006</option>' +
      docs.map((d, i) => '<option value="' + i + '">' + d[1] + " · " + d[2] + "</option>").join("") +
      '</select><button id="outM" aria-label="Alejar">−</button><button id="inM" aria-label="Acercar">+</button><button id="centerM">Mi posición</button></div><canvas id="mapCanvas" width="1000" height="760"></canvas><div class="pills">' +
      button("markM", "Marcar destino", true) +
      button("arriveM", "Ir directamente") +
      (waypoint ? button("clearM", "Quitar marca") : "") +
      button("backM", j >= 0 ? "Volver a la ficha" : "Buscar una dirección") +
      button("allM", "Casco completo") +
      '</div><p class="foot" id="attr"></p>',
  );
  let c = $("mapCanvas"),
    layer = j >= 0 ? -2 : -1,
    scale = q ? 4 : 1.75,
    X = q ? q[0] : cam.x,
    Z = q ? q[1] : cam.z,
    point = q,
    origin;
  function draw() {
    paintMap(c.getContext("2d"), X, Z, scale, layer, false, point, j >= 0 ? geo.U[j].m : null);
    $("arriveM").disabled = $("markM").disabled = !point;
    $("attr").textContent =
      "Arrastra para mover el plano y pulsa para fijar el destino. La flecha indica hacia dónde caminas. La marca naranja indica tu destino. Los nombres de las calles son los actuales. " +
      (layer === -2
        ? "Manzanas según el Ayuntamiento de Vitoria-Gasteiz · PERI 2006. Ajuste aproximado sobre OpenStreetMap."
        : layer < 0
          ? "© OpenStreetMap contributors · geoEuskadi · recreación interpretativa."
          : docs[layer][2] +
            " · " +
            docs[layer][3] +
            ". Ajuste geográfico aproximado. Las líneas de las calles pueden diferir en varios metros. La visita mantiene el año elegido.");
  }
  $("layerSel").value = String(layer);
  function zoom(f) {
    scale = max(0.78, min(13, scale * f));
    draw();
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    origin = [e.clientX, e.clientY, X, Z];
  };
  c.onpointermove = (e) => {
    if (!origin) return;
    let r = 1000 / c.clientWidth / scale;
    X = origin[2] + (origin[0] - e.clientX) * r;
    Z = origin[3] + (origin[1] - e.clientY) * r;
    draw();
  };
  c.onpointerup = (e) => {
    if (origin && hypot(origin[0] - e.clientX, origin[1] - e.clientY) < 6) {
      let r = c.getBoundingClientRect();
      point = [
        X + (((e.clientX - r.left) / r.width - 0.5) * 1000) / scale,
        Z + (((e.clientY - r.top) / r.height - 0.5) * 760) / scale,
      ];
      if (!openAt(...point, false)) {
        point = null;
        draw();
        $("attr").textContent =
          "Ese punto queda fuera del área de paseo. Pulsa «Casco completo» para volver.";
      } else draw();
    }
    origin = null;
  };
  c.onpointercancel = () => (origin = null);
  c.onwheel = (e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.27 : 0.785);
  };
  $("layerSel").onchange = async (e) => {
    layer = +e.target.value;
    if (layer >= 0) await loadMap(layer);
    draw();
  };
  click("inM", () => zoom(1.47));
  click("outM", () => zoom(0.68));
  click("centerM", () => {
    X = cam.x;
    Z = cam.z;
    scale = 3;
    draw();
  });
  click("allM", () => {
    X = 82;
    Z = -10;
    scale = 0.8;
    draw();
  });
  click("markM", () => {
    if (point) markHere(point);
  });
  if ($("clearM"))
    click("clearM", () => {
      clearMark();
      mapRoom(q, j);
    });
  click("arriveM", () => {
    if (point) locate([...point, cam.a, 0.15], epoch, "Punto del plano");
  });
  click("backM", () => (j >= 0 ? property(j) : directory()));
  draw();
}
function updateGuide() {
  rail();
  laneHUD();
  if (inside) return;
  let c = $("locator");
  paintMap(c.getContext("2d"), cam.x, cam.z, 1.76, -1, true);
  let closest = 99,
    id = -1;
  for (let j = 0; j < geo.U.length; j++) {
    let r = geo.U[j];
    if (!r.at) continue;
    let x = r.q[0] - cam.x,
      z = r.q[1] - cam.z,
      d = hypot(x, z),
      cosine = (x * sin(cam.a) - z * cos(cam.a)) / (d || 1);
    if (d > 22 || cosine < 0.47 || d + 10 * (1 - cosine) >= closest) continue;
    id = j;
    closest = d + 10 * (1 - cosine);
  }
  front = selectedHome ?? id;
  let el = $("readFront");
  if (laneHere && epoch < 4) {
    front = -1;
    el.textContent = "Abrir el plano ↗";
  } else if (epoch < 4 && hypot(cam.x - 18, cam.z + 134) > 66) {
    front = -2;
    el.textContent = epoch < 2 ? "Ir a la aldea ↗" : "Volver a la colina ↗";
  } else if (front >= 0 && epoch >= 4) el.textContent = geo.U[front].a + "  ↗";
  else {
    front = -1;
    el.textContent = "Explorar el plano ↗";
  }
}
function readBuilding() {
  if (inside) {
    roomInfo();
    return;
  }
  if (front === -2) jump(epoch < 2 ? 0 : 1);
  else if (front >= 0) property(front);
  else mapRoom();
}
click("readFront", readBuilding);
click("navCircle", () => mapRoom());

// Misma transformación por hoja que el plano del paseo, a la misma escala
// a ambos lados. El contorno de referencia siempre pertenece al modelo actual.
function plotHistory(j, back) {
  const u = geo.U[j],
    b = reportMap.get(u.i);
  const [x, z] = u.q || [b.x, b.z];
  const options = docs
    .map((d, i) => '<option value="' + i + '">' + d[1] + " · " + d[2] + "</option>")
    .join("");
  modal(
    "Archivo cartográfico · Manzana " + u.m,
    u.a,
    '<div class="pills"><select id="oldSheet" aria-label="Plano a la izquierda">' +
      options +
      '</select><select id="newSheet" aria-label="Plano a la derecha">' +
      options +
      "</select></div>" +
      '<canvas id="sheets" width="1000" height="510" style="display:block;width:100%;margin:12px auto 0;border-radius:12px;touch-action:pan-y" aria-label="Comparación de la manzana"></canvas>' +
      '<input aria-label="Deslizar la comparación" id="sheetsSplit" type="range" min="0" max="100" value="50" style="width:100%;margin:9px 0;accent-color:#934528">' +
      '<div class="wrap">' +
      button("layersOut", "Alejar") +
      button("layersIn", "Acercar") +
      button("traceBuilding", "Ocultar contorno") +
      button("plotBack", "Volver a la ficha", true) +
      "</div>" +
      '<p class="foot" id="sheetSource" aria-live="polite"></p><p class="foot">Desliza la línea para comparar. El punto indica la dirección aproximada y el borde dibuja el edificio del modelo actual. Puede reunir varias casas. Los planos antiguos tienen desajustes de escala y posición. Permiten interpretar la manzana, pero no determinan el alzado de un portal.</p>',
  );
  const canvas = $("sheets"),
    ctx = canvas.getContext("2d"),
    split = $("sheetsSplit"),
    fields = [$("oldSheet"), $("newSheet")],
    source = $("sheetSource");
  fields[1].value = "3";
  let scale = 4.2,
    outline = true,
    serial = 0;
  const sheets = fields.map(() => {
    const el = document.createElement("canvas");
    el.width = 1000;
    el.height = 510;
    return el;
  });
  function paint() {
    const boundary = 10 * split.value;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(k ? boundary : 0, 0, k ? 1000 - boundary : boundary, 510);
      ctx.clip();
      ctx.drawImage(sheets[k], 0, 0);
      if (outline && b) {
        ctx.beginPath();
        for (const [a, d] of b.p) ctx.lineTo(500 + (a - x) * scale, 255 + (d - z) * scale);
        ctx.closePath();
        ctx.fillStyle = "#a44c242e";
        ctx.fill();
        ctx.strokeStyle = "#fff6d8";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = "#963b1b";
        ctx.lineWidth = 2.7;
        ctx.stroke();
      }
      const left = k ? 848 : 18;
      ctx.fillStyle = "#102e2bee";
      ctx.fillRect(left, 18, 134, 46);
      ctx.fillStyle = "#fff9ee";
      ctx.font = "bold 25px Georgia";
      ctx.textAlign = "center";
      ctx.fillText(docs[+fields[k].value][1], left + 67, 49);
      ctx.restore();
    }
    ctx.fillStyle = "#fffbee";
    ctx.fillRect(boundary - 2, 0, 4, 510);
    ctx.strokeStyle = "#204840";
    ctx.strokeRect(boundary - 2, 0, 4, 510);
    ctx.beginPath();
    ctx.arc(500, 255, 7, 0, ring);
    ctx.fillStyle = "#963b1b";
    ctx.fill();
    ctx.strokeStyle = "#fff9ef";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#102e2bee";
    ctx.fillRect(22, 451, scale * 20 + 26, 45);
    ctx.fillStyle = "#fff9ee";
    ctx.fillRect(35, 483, scale * 20, 3);
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("20 m", 35 + scale * 10, 476);
  }
  async function refresh() {
    const id = ++serial;
    const layers = fields.map((f) => +f.value);
    source.textContent = "Cargando cartografía…";
    for (const a of sheets) {
      const c = a.getContext("2d");
      c.fillStyle = "#eee6d4";
      c.fillRect(0, 0, 1000, 510);
    }
    paint();
    await Promise.all(layers.map((i) => loadMap(i).catch(() => null)));
    if (id !== serial || !canvas.isConnected) return;
    const credits = [];
    for (const [k, i] of layers.entries()) {
      const c = sheets[k].getContext("2d");
      if (!maps[i]) {
        credits.push(docs[i][1] + " sin imagen disponible");
        continue;
      }
      const [a, d, e] = geo.warp[i] || geo.matrix;
      c.save();
      c.translate(500, 255);
      c.scale(scale, scale);
      c.translate(-x, -z);
      c.transform(...a, ...d, ...e);
      drawLayers(c, i);
      c.restore();
      credits.push(docs[i][1] + " · " + docs[i][3]);
    }
    source.textContent = credits.join("  /  ");
    paint();
  }
  for (const field of fields) field.onchange = refresh;
  split.oninput = paint;
  function slide(e) {
    const bounds = canvas.getBoundingClientRect();
    split.value = String(100 * fraction((e.clientX - bounds.left) / bounds.width));
    paint();
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    slide(e);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) slide(e);
  };
  click("layersIn", () => {
    scale = min(17, scale * 1.5);
    refresh();
  });
  click("layersOut", () => {
    scale = max(2.4, scale / 1.5);
    refresh();
  });
  click("traceBuilding", () => {
    outline = !outline;
    $("traceBuilding").textContent = outline ? "Ocultar contorno" : "Ver contorno";
    paint();
  });
  click("plotBack", () => property(j, back));
  refresh();
}
