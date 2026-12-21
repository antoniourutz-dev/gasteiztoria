/* Uso opcional con Playwright en una compilación de desarrollo local.
   Solo este proceso obtiene el método de renderizado. El navegador del
   visitante carga una lámina WebP sin importar el motor de calle. */
const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path");
function createMarker() {
  const tile = document.createElement("canvas"),
    sheet = document.createElement("canvas");
  const w = 100,
    h = 150,
    scale = 3,
    W = w * scale,
    H = h * scale;
  tile.width = W;
  tile.height = H;
  const years = [0, 3, 5, 6, 7, 9, 11, 15];
  sheet.width = w * 9;
  sheet.height = h * years.length;
  const a = tile.getContext("2d"),
    b = sheet.getContext("2d");
  b.imageSmoothingQuality = "high";
  Object.assign(player, { persona: 0, palette: 0, run: 0, twist: 0, air: 0, impact: 0, wave: 0 });
  env.weather = 0;
  transform = [0, 0, 1, 0, 0, 1];
  blocks = [];
  bulbList = [];
  engine.climate(-0.47, 1.18, 0, 1, 0.12, 0.43, 0, 0, 0, 1, 0, 1300);
  engine.lightSource(0, 0, 0, 0);
  // Dos fondos planos para obtener la cobertura real de la silueta,
  // conservando íntegros pelo, sombras y accesorios.
  function frame(bg, i) {
    ptr = 0;
    panel(0, -2, -1.34, 9, 9, bg);
    engine.bake(ptr / 17, 0, 0);
    at(0, 0, i ? 2.16 : 2.55, () => costume(player.phase / 5.5, { x: 0, z: 0, preview: true }), 0.012);
    engine.draw(ptr / 17, W, H, 0, 0.958, 2.52, 1, 0, 1, 0, H * 1.117, 1);
    return new Uint8ClampedArray(mem, engine.buffer(), W * H * 4).slice();
  }
  for (const [j, n] of years.entries()) {
    epoch = n;
    for (let i = 0; i < 9; i++) {
      player.phase = i ? ((i - 1) * Math.PI) / 4 : 0;
      player.pace = i ? 0.79 : 0;
      const front = frame(0x205492, i),
        back = frame(0xf6d750, i);
      let count = 0;
      for (let k = 0; k < front.length; k += 4) {
        if (Math.abs(front[k] - back[k]) > 16) {
          front[k + 3] = 0;
          continue;
        }
        count++;
        front[k + 3] = 255;
      }
      if (count < W * H * 0.08 || count > W * H * 0.57) throw Error("Fondo inválido " + count);
      a.putImageData(new ImageData(front, W, H), 0, 0);
      b.drawImage(tile, i * w, j * h, w, h);
    }
  }
  return sheet.toDataURL("image/webp", 0.84);
}
async function run() {
  const base = "http://127.0.0.1:" + Number(process.env.PORT || 8080);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const p = await browser.newPage({ serviceWorkers: "block" });
    await p.route(base + "/3d-assets/*/world.mjs", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()) + "\nwindow.generateLocalSheet=" + createMarker.toString(),
      });
    });
    await p.goto(base + "/3d.html?lang=es", { waitUntil: "domcontentloaded" });
    await p.click("#walkBack");
    await p.waitForFunction(() => window.generateLocalSheet !== undefined, null, { timeout: 90000 });
    const result = await p.evaluate(() => window.generateLocalSheet());
    if (!result.startsWith("data:image/webp;base64,")) throw Error("Formato de imagen incorrecto");
    fs.writeFileSync(
      path.join(__dirname, "../web/data/guia.webp"),
      Buffer.from(result.split(",")[1], "base64"),
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
