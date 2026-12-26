function soundToggle(chosen = true) {
  if (!audio)
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      mixBus = audio.createGain();
      mixBus.connect(audio.destination);
      let length = audio.sampleRate * 3,
        B = audio.createBuffer(1, length, audio.sampleRate),
        v = B.getChannelData(0);
      for (let i = 0; i < length; i++) v[i] = Math.random() * 2 - 1;
      let wind = audio.createBufferSource(),
        l = audio.createBiquadFilter(),
        g = audio.createGain();
      wind.buffer = B;
      wind.loop = true;
      l.type = "lowpass";
      l.frequency.value = 415;
      g.gain.value = 0.093;
      wind.connect(l);
      l.connect(g);
      g.connect(mixBus);
      wind.start();
      amb = B;
      airFilter = l;
      airVolume = g;
      weatherUI(true);
    } catch (e) {
      note("El navegador no permite audio en esta sesión.");
      return;
    }
  sound = !sound;
  if (chosen) {
    soundWanted = sound;
    try {
      localStorage.setItem("gt-sound-v1", sound ? "1" : "0");
    } catch {}
  }
  audio.resume();
  mixBus.gain.setTargetAtTime(sound ? 1 : 0, audio.currentTime, chosen ? 0.04 : 0.9);
  $("wSound").innerHTML = sound ? volume : mute;
  $("wSound").setAttribute("aria-pressed", String(sound));
  $("wSound").ariaLabel = $("wSound").title = sound ? "Silenciar ambiente" : "Activar sonido ambiente";
  ambient();
  if (sound && chosen) bell(392, 0.061);
}
function selectPlace() {
  if (laneHere) return laneDetails(laneHere.lane);
  if (inside) leaveHall();
  directory();
}
function resident() {
  if (inside) {
    roomInfo();
    return;
  }
  let [person, job, story] = stories[epoch];
  modal(
    dates[epoch] + " · Relato de ficción",
    person + " · " + job.toLowerCase(),
    "<h3>" +
      daily[epoch] +
      "</h3><blockquote>«" +
      story +
      '»</blockquote><div class="wrap">' +
      button("wFind", "Ir a su encuentro", true) +
      ("speechSynthesis" in window ? button("wSpeak", volume + " Escuchar") : "") +
      '</div><p class="foot" id="wVoiceFoot">Personaje y texto inventados para esta recreación. La lectura utiliza una voz sintética del navegador, si está disponible.</p>',
  );
  click("wFind", meetLife);
  if ($("wSpeak"))
    click("wSpeak", () => {
      let synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        return;
      }
      let local = synth
        .getVoices()
        .filter((v) => v.localService && v.lang.toLowerCase().startsWith("es"));
      if (!local.length) {
        $("wVoiceFoot").textContent =
          "Este navegador no ofrece una voz local en español. Puedes leer el relato completo aquí.";
        return;
      }
      voice = new SpeechSynthesisUtterance(story);
      voice.lang = "es-ES";
      voice.voice = local.find((v) => v.lang == "es-ES") || local[0];
      voice.rate = 0.93;
      voice.onstart = () => {
        if ($("wSpeak")) $("wSpeak").textContent = "Detener";
      };
      voice.onend = () => {
        if ($("wSpeak")) $("wSpeak").innerHTML = volume + " Escuchar";
      };
      voice.onerror = () => {
        if ($("wVoiceFoot")) $("wVoiceFoot").textContent = "La voz local no está disponible.";
      };
      synth.speak(voice);
    });
}
function archiveWalk(j) {
  if (j === undefined)
    j = useful.slice().sort((a, b) => {
      let K = (i) => hypot(geo.gallery[i][0] - cam.x, geo.gallery[i][1] - cam.z);
      return K(a) - K(b);
    })[0];
  let v = refs[j],
    index = useful.indexOf(j),
    a = (u, s) => '<a target="_blank" rel="noopener" href="' + u + '">' + s + "</a>",
    n = v.id === "tienda-34816" ? 12 : epochOf(v),
    q = geo.gallery[j];
  let focus = { 0: 9, 1: 10, 3: 6, 4: 12, 6: 7, 8: 7, 9: 7, 20: 11, 21: 13, 22: 6, 23: 9, 26: 15 }[j];
  let desc =
    v.id === "correria-14"
      ? "La reja baja, los balcones, el escudo y el alero guían la recreación del lateral. Las medidas y la talla se interpretan."
      : v.id === "tienda-34816"
        ? "En 1956 se recrea la vitrina de dos paños y las pilas de tabletas. El portal elegido en esta esquina es aproximado."
        : [6, 8, 9].includes(j)
          ? "Los cinco ventanales y la marquesina sirven de referencia para el mercado derribado en 1975."
          : j == 3
            ? "La postal permite comparar el quiosco y la fachada del Ayuntamiento."
            : j === 0
              ? "La fotografía ayuda a situar la arquería, el arbolado y la entrada desde la plaza."
              : "";
  modal(
    "Archivo fotográfico · " + (index + 1) + " de " + useful.length,
    v.title.es,
    '<p class="foot">' +
      v.date.es +
      " · " +
      v.author +
      '</p><img class="archivePhoto" alt="' +
      v.title.es +
      '" src="' +
      v.src +
      '"><div class="wrap">' +
      button("wBefore", icon("prev") + " Anterior") +
      button("wAfter", "Siguiente " + icon("next")) +
      button("photoHere", "Visitar el entorno · " + dates[n], true) +
      "</div><p>" +
      v.caption.es +
      " " +
      desc +
      '</p><p class="foot">' +
      v.precision.es +
      ' La visita utiliza un punto próximo y una de las 16 épocas. No reproduce el encuadre exacto.</p><div class="wrap">' +
      button("showArchive", "Todas las fotos") +
      button("photoPlan", "Ver en plano") +
      button("wProof", "Fuentes y método") +
      '</div><p class="foot">' +
      (v.ref.includes("AHPA")
        ? "Archivo Histórico Provincial de Álava"
        : "Archivo del Territorio Histórico de Álava") +
      " · " +
      v.ref +
      " · " +
      a("https://photo.araba.eus/s/photoaraba/item/" + v.archive, "Photo Araba") +
      " · " +
      a("https://creativecommons.org/licenses/by-nc-sa/4.0/", "CC BY-NC-SA 4.0") +
      "</p>",
  );
  click("wBefore", () => archiveWalk(useful[(index - 1 + useful.length) % useful.length]));
  click("wAfter", () => archiveWalk(useful[(index + 1) % useful.length]));
  click("wProof", proof);
  click("showArchive", () => directory(3));
  click("photoPlan", () => mapRoom(q));
  click("photoHere", () =>
    v.id === "correria-14"
      ? visitPhoto("corcuera", n)
      : v.id === "tienda-34816"
        ? visitPhoto("ochoa")
        : locate(
            focus == null ? [...q, 0.016, 0.18] : walks[focus][2],
            n,
            "Entorno de la foto · " + dates[n],
          ),
  );
}
function proof() {
  modal(
    "Cómo se ha reconstruido",
    "Fuentes y límites",
    '<p>El paseo abarca el casco y parte de sus accesos. Usa 879 contornos con ficha o traza propia, 687 edificios más del catastro para completar las manzanas de alrededor, 93 nombres de vías y plazas, y el terreno de geoEuskadi. Más allá se ven los edificios del resto de Vitoria con su planta, su altura medida y su año de construcción. Los que se derribaron antes de hoy no constan en el catastro y faltan. Los campos, los setos y las ventanas lejanas son interpretados. Los árboles de hoy proceden de OpenStreetMap, © colaboradores de OpenStreetMap, ODbL. Los escenarios de la calle de la Estación y de la Catedral Nueva son ámbitos independientes. Las obras y los andamios son interpretaciones. El mapa de 1848 orienta la extensión de las manzanas exteriores. La vista aérea general conserva el atlas anterior, con una escala y un detalle distintos.</p><h3>De dónde sale lo que ves en 2025</h3><p>Las fachadas de plazas y calles anchas, y las iglesias de Santa María, San Miguel, San Vicente y San Pedro, proceden del modelo 3D fotográfico de Vitoria de 2026 de geoEuskadi. Cada fachada se ha enderezado sobre su contorno del catastro, a 5 cm por punto, y se le ha quitado la sombra del día del vuelo. El alero, los miradores y los balcones se han medido en ese modelo. Las calzadas y el dibujo de las plazas salen de la ortofoto verdadera de 2025. Desde el aire no se ven bien los bajos ni las calles estrechas: puertas, escaparates y rótulos son interpretados, igual que las fachadas de las calles de menos de 8,5 m, que solo toman del modelo el color y la altura.</p><p>Entre 1888 y 1991, los edificios que ya existían muestran su fachada actual, porque no se conoce la de cada año. Los demás son interpretaciones.</p><h3>Qué sabemos de cada fachada</h3><p>El PERI de 2006 reúne 817 fichas en 48 manzanas. Hay 778 ubicaciones propuestas en 566 contornos, algunas con varias casas. Doce requieren revisar la distancia entre el portal y el borde. Otras 39 fichas carecen de posición. Los colores de las fotos, la lectura automática de cotas y los ejes de huecos sirven de guía. Las 817 fichas se pueden examinar por separado. Se han cotejado 805 pares de foto y dibujo. Las otras doce fichas solo incluyen uno de los dos recursos. Las lecturas parciales o interpretativas se indican por separado. El análisis detectó huecos en una o más plantas altas en 768 fichas. Para la composición se distinguen ventanas, balcones, miradores y huecos de planta baja. El color es una estimación a partir de las fotos. Los huecos dudosos, los tejados, los locales y sus rótulos se interpretan. No se han determinado las fechas de todas las fotos del catálogo. El comparador incluye miniaturas del recuadro fotográfico de 815 fichas municipales como apoyo al estudio. Los 807 dibujos de referencia son extractos reducidos y pasados a blanco y negro de la segunda página de las fichas del Ayuntamiento. Consulta el PDF original para comprobar el detalle. El paseo agrupa algunas casas y ajusta la geometría a la manzana. El modelo individual representa una interpretación de la ficha de 2006, independiente del año del paseo.</p><p>Las épocas antiguas se apoyan en datos arqueológicos y fases aproximadas de expansión. La aldea, la muralla, el parcelario anterior a las fotografías, los comercios, los personajes y sus relatos son interpretaciones. Las escenas de trabajo permanecen disponibles a cualquier hora. La iluminación sigue un día simulado, sin predicción meteorológica ni cálculo astronómico histórico. Se mantienen los nombres actuales para orientarse. Las imágenes de archivo ilustran lugares y detalles. La cámara puede diferir en posición y fecha.</p><p>Los portales de San Francisco y el claustro siguen la planta publicada por Emilio de Apráiz a escala aproximada. El convento desaparece entre las escenas de 1911 y 1932. El antiguo mercado desaparece entre 1956 y 1977. Los interiores y las esculturas no están restituidos en detalle.</p><h3>Cartografía y datos</h3><a target="_blank" rel="noopener" href="https://www.vitoria-gasteiz.org/wb021/was/we001Action.do?idioma=es&amp;accionWe001=adjunto&amp;nombre=68063.pdf">Plano municipal de manzanas · PERI 2006</a><a target="_blank" rel="noopener" href="https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&amp;uid=u421b6e5f_1550a2b29e5__7dfb">Ayuntamiento · PERI del Casco Medieval, 2006</a><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL 1.0</a><a href="https://www.geo.euskadi.eus/" target="_blank" rel="noopener">Gobierno Vasco / Eusko Jaurlaritza · geoEuskadi · Portales, modelos de terreno y superficie LiDAR de 1 m, modelo 3D fotográfico de 2026 y ortofoto verdadera de 2025</a><p class="foot">Relieve suavizado a 3 m. Planos de Coello y Casañal, Biblioteca del IGN · CNIG. Vuelos y ortofotos de la Diputación Foral de Álava, IGN y Gobierno Vasco.</p><h3>Documentos consultados</h3><a target="_blank" rel="noopener" href="https://www.coam.org/media/Default%20Files/fundacion/biblioteca/revista-arquitectura-100/1946-1958/docs/revista-articulos/revista-nacional-arquitectura-1949-n92-pag333-341.pdf#page=2">Emilio de Apráiz · El convento de San Francisco en Vitoria, 1949. Plano y fotografías</a><a href="https://www.euskaltzaindia.eus/dok/iker_jagon_tegiak/72671-01.pdf#page=232" target="_blank" rel="noopener">Euskaltzaindia · Toponimia de Vitoria. Plaza de Abastos y San Francisco</a><a target="_blank" rel="noopener" href="https://www.euskadi.eus/gobierno-vasco/-/es/patrimonio-cultural/casa-del-cordon/">Gobierno Vasco · Casa del Cordón</a><a target="_blank" rel="noopener" href="https://github.com/antoniourutz-dev/gasteiztoria/blob/main/CREDITOS.md">Atlas Gasteiztoria · Fuentes y licencias</a><p class="foot">Fotos de Photo Araba conservadas en formato WebP para uso no comercial. Cada ficha incluye autor y licencia CC BY-NC-SA 4.0. El atlas aéreo incluye sus créditos cartográficos.</p><h3>Materiales del modelo</h3><p class="foot">Texturas y cielo de <a href="https://polyhaven.com/" target="_blank" rel="noopener">Poly Haven</a>, CC0. ' +
      artists +
      '. Rostros, ojos, pelo y piel a partir de HM08, <a href="https://github.com/makehumancommunity/mpfb2" target="_blank" rel="noopener">MPFB</a> y <a href="https://static.makehumancommunity.org/assets/assetpacks.html" target="_blank" rel="noopener">MakeHuman Community</a>, CC0. Data Collection AB, Joel Palmius y Jonas Hauquier. Sonidos sintetizados para el paseo.</p><div class="wrap">' +
      button("wProofGo", "Volver al archivo") +
      "</div>",
  );
  click("wProofGo", () => archiveWalk());
}
function help() {
  modal(
    "Orientación · " + dates[epoch],
    "Caminar por Vitoria",
    '<div class="walkGrid"><div><h3>Controla a tu personaje</h3><p>Arrastra la escena para mirar. Para caminar usa W, A, S y D. Las flechas ↑ ↓ avanzan y retroceden. Con ← → giras. Mantén Mayús para ir más rápido. Salta con Espacio y saluda con G. Arrastra para girar la cámara o usa L para mirar con el ratón libre. Pulsa Esc para soltarlo. La rueda acerca o aleja la vista.</p><p><b>V</b> cambia entre seguimiento, hombro y primera persona. <b>Q</b> cambia de lado, <b>R</b> centra la vista y <b>H</b> oculta los controles. <b>C</b> abre el vestuario. En un paso estrecho, la cámara se acerca y puede pasar a los ojos del personaje unos instantes.</p><p>El botón de la hora o la tecla T abre el clima. Pulsa el título de la actividad bajo el nombre de la ciudad para visitar a un vecino. Con E puedes leer su relato. En el móvil mueve el mando circular con el pulgar izquierdo y arrastra el paisaje con el derecho. El botón del corredor activa la carrera. La flecha permite saltar. En el mapa puedes marcar el destino y seguir su dirección a pie.</p><p>Usa la barra inferior para cambiar de época. Y abre los freetours. N abre los episodios. P inicia o pausa la narración. B abre Mundo abierto. J monta a caballo, K permite conducir el carruaje e I sirve para bajar, entrar o salir. U muestra los horarios de los vecinos. Con un mando estándar, mueve los dos sticks para caminar y mirar, corre con el gatillo derecho y usa A para saltar, X para saludar e Y para cambiar la cámara. Elige <b>Explorar</b> para saltar a otra calle o pulsa <b>Pódcast</b> para elegir un episodio.</p><p>Bajo el mapa aparece una dirección cercana en la dirección de tu mirada. Púlsala para consultar su ficha. M abre el buscador y F abre la ficha. Pulsa el mapa para elegir un destino. La cámara abre el archivo de fotografías.</p></div><div><canvas width="520" height="594" id="wMini"></canvas><p class="foot">Pulsa el plano para ampliar, comparar fechas y elegir tu destino.</p></div></div>' +
      button("wToStops", "Lugares", true) +
      button("wSources", "Fuentes y método") +
      button("wFreeze", still ? "Reanudar movimiento" : "Pausar habitantes") +
      button("wQual", hiRes ? "Calidad automática" : "Alta resolución"),
  );
  click("wToStops", selectPlace);
  click("wSources", proof);
  click("wFreeze", () => {
    still = !still;
    need = true;
    wd.close();
  });
  click("wQual", () => {
    hiRes = !hiRes;
    need = true;
    wd.close();
  });
  let c = $("wMini").getContext("2d");
  paintMap(c, cam.x, cam.z, 2.4, -1);
  $("wMini").onclick = () => mapRoom();
}
function identify() {
  if (inside) return;
  let { x, z } = cam;
  spot = -1;
  if (epoch < 2 && hypot(x - 18, z + 134) < 50) spot = 0;
  if (epoch >= 4 && epoch <= 10 && x > 125 && x < 207 && z > 235 && z < 320) spot = z > 265 ? 5 : 4;
  if (epoch >= 7 && abs(x - 40) < 32 && abs(z - 295) < 32) spot = 6;
  if (x > 182 && x < 250 && z > 351 && z < 435) spot = epoch >= 14 ? 8 : 7;
  let title = nameOf(spot, epoch);
  if ($("wPlace").textContent !== title) $("wPlace").textContent = title;
}
function reset() {
  keys.clear();
  viewHold = null;
  backTime = 0;
  resetStride();
  drag = joy = null;
  joyX = joyY = 0;
  $("wNub").style.transform = "none";
}
function action() {
  wander();
  selectedHome = null;
  if (route >= 0 || pause >= 0) stopTour();
  hint.hidden = true;
  lastAction = performance.now();
  need = true;
}
