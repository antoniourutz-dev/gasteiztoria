#!/usr/bin/env node
/* Imágenes que llevan el logotipo y no pueden usar el SVG: el icono del móvil y
   las tarjetas para compartir. Se ejecuta a mano si cambia dist/logo.svg.

     node scripts/build_logo_images.cjs   (necesita playwright) */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const dist = join(__dirname, '..', 'dist');
const inline = (file, type) => `data:${type};base64,${readFileSync(join(dist, file)).toString('base64')}`;
const logo = inline('logo.svg', 'image/svg+xml');
const icon = inline('favicon.svg', 'image/svg+xml');
const face = (family, file, weight) =>
  `@font-face{font-family:${family};src:url(${inline('fonts/' + file, 'font/woff2')});font-weight:${weight}}`;
const css = face('Newsreader', 'newsreader-latin-standard-normal.woff2', '200 800') +
  face('DM', 'dm-sans-latin-wght-normal.woff2', '100 1000') + '*{box-sizing:border-box}body{margin:0;background:#f8f6ef}';

// El emblema ocupa el 60 % del lado: cabe en el recorte redondo de Android.
const square = (side) => `<style>${css}body{display:grid;place-items:center;height:${side}px}</style><img src="${icon}" width="${side * 0.6}">`;
const visit = (title, line) => `<style>${css}
body{height:630px;padding:62px 78px;border-top:18px solid #184038;color:#184038;position:relative}
h1{margin:62px 0 0;font:540 112px/1.02 Newsreader;letter-spacing:-.04em}
p{position:absolute;left:78px;bottom:74px;margin:0;font:700 25px DM;letter-spacing:.04em;color:#8b462f}
svg{position:absolute;right:104px;top:84px}</style>
<img src="${logo}" width="378" height="70"><h1>${title}</h1><p>${line}</p>
<svg width="340" height="420" viewBox="0 0 340 420" fill="none" stroke-width="9"><path stroke="#a55233" d="m30 390 80-82-31-112 161-23 78-159"/>
<g fill="#f8f6ef" stroke="#184038" stroke-width="7"><circle cx="30" cy="390" r="14"/><circle cx="110" cy="308" r="14"/><circle cx="79" cy="196" r="14"/><circle cx="240" cy="173" r="14"/><circle cx="318" cy="18" r="14"/></g></svg>`;

const images = [
  ['icono-180.png', 180, 180, square(180)],
  ['icono-512.png', 512, 512, square(512)],
  ['visit-share-es.png', 1200, 630, visit('Vitoria en<br>10 minutos', 'VISITA DIGITAL · CINCO PARADAS')],
  ['visit-share-eu.png', 1200, 630, visit('Gasteiz<br>10 minutuan', 'BISITA DIGITALA · BOST GELDIALDI')],
];
(async () => {
  const browser = await chromium.launch();
  for (const [name, width, height, html] of images) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(dist, name) });
    await page.close();
  }
  await browser.close();
})();
