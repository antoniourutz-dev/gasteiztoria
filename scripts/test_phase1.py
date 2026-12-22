#!/usr/bin/env python3
"""Phase 1 regression tests: 3D performance, native WASM/WebP, EU/ES parity, ecosystem links, and Atlas lazy OSM."""
from __future__ import annotations

import gzip
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ASSETS = DIST / '3d-assets'
sys.path.insert(0, str(ROOT / 'scripts'))


def load_js_expr(script_path: Path, return_expr: str):
    out = subprocess.check_output(
        [
            'node',
            '-e',
            (
                "const fs=require('fs'),window={};"
                "const fn=new Function('window',fs.readFileSync(process.argv[1],'utf8')+'\\nreturn ('+process.argv[2]+');');"
                "console.log(JSON.stringify(fn(window)));"
            ),
            str(script_path),
            return_expr,
        ],
        text=True,
    )
    return json.loads(out)


class Phase1Tests(unittest.TestCase):
    def test_legacy_base64_bundles_removed_and_native_assets_valid(self):
        for obsolete in (
            '3d-photos-v1-1.js',
            '3d-photos-v1-2.js',
            '3d-photos-v1-3.js',
            '3d-photos-v1-4.js',
            '3d-photos-v1-5.js',
            '3d-wasm-v1.js',
        ):
            self.assertFalse((DIST / obsolete).exists(), f'Obsolete bundle still exists: {obsolete}')

        wasm_path = ASSETS / 'engine-v1.wasm'
        self.assertTrue(wasm_path.is_file())
        wasm_bytes = wasm_path.read_bytes()
        self.assertTrue(wasm_bytes.startswith(b'\x00asm'), 'Invalid WASM magic header')
        self.assertLess(len(wasm_bytes), 50_000)

        photos = sorted((ASSETS / 'photos').glob('*.webp'))
        self.assertEqual(len(photos), 46)
        for photo in photos:
            head = photo.read_bytes()[:12]
            self.assertEqual(head[:4], b'RIFF', f'Invalid RIFF header: {photo.name}')
            self.assertEqual(head[8:12], b'WEBP', f'Invalid WEBP header: {photo.name}')

    def test_3d_html_payload_streaming_and_syntax(self):
        html_path = DIST / '3d.html'
        raw = html_path.read_bytes()
        html = raw.decode('utf-8')
        self.assertLess(len(raw), 80_000, 'dist/3d.html should not embed Base64 fonts or assets')
        self.assertNotIn('data:font/woff2;base64,', html)
        self.assertNotIn('data:image/webp;base64,', html)
        self.assertNotIn('3d-photos-v1-', html)
        self.assertNotIn('3d-wasm-v1.js', html)

        for marker in (
            '/fonts/dm-sans-latin-wght-normal.woff2',
            '/fonts/newsreader-latin-standard-normal.woff2',
            '/3d-assets/i18n-v1.js',
            '/3d-assets/engine-v1.wasm',
            'WebAssembly.instantiateStreaming',
            '/3d-assets/photos/',
            'id="langEu"',
            'id="langEs"',
            '/es/fichas/',
            '/eu/fitxak/',
            '/es/documentos/',
            '/eu/dokumentuak/',
        ):
            self.assertIn(marker, html)

        # Total initial gzipped payload must stay under 300 KB
        total_gz = sum(
            len(gzip.compress(p.read_bytes(), compresslevel=9))
            for p in (html_path, DIST / '3d-view.css', DIST / '3d-data-v1.js', ASSETS / 'i18n-v1.js', ASSETS / 'engine-v1.wasm')
        )
        self.assertLess(total_gz, 300_000, f'Initial /3d gzipped bundle too large: {total_gz} bytes')

        # Inline script passes node --check
        scripts = re.findall(r'<script>(.*?)</script>', html, re.S)
        self.assertEqual(len(scripts), 1)
        with tempfile.NamedTemporaryFile('w', suffix='.js', encoding='utf-8') as tf:
            tf.write(scripts[0])
            tf.flush()
            subprocess.run(['node', '--check', tf.name], check=True)

    def test_i18n_dictionary_parity_and_ecosystem_integrity(self):
        i18n_path = ASSETS / 'i18n-v1.js'
        subprocess.run(['node', '--check', str(i18n_path)], check=True)
        i18n = load_js_expr(i18n_path, 'window.G3D_I18N')

        # 46 photoKeys match actual webp files on disk
        disk_keys = sorted(p.stem for p in (ASSETS / 'photos').glob('*.webp'))
        self.assertEqual(sorted(i18n['photoKeys']), disk_keys)

        # 15 eras in EU
        self.assertEqual(len(i18n['erasEu']), 15)
        for era in i18n['erasEu']:
            self.assertEqual(len(era), 4)
            self.assertTrue(all(isinstance(s, str) and s.strip() for s in era))

        # All 33 G.F landmarks translated and backed by real static records in history-layers.json
        gf_keys = load_js_expr(DIST / '3d-data-v1.js', 'Object.keys(G.F)')
        hl = json.loads((DIST / 'city/history-layers.json').read_text(encoding='utf-8'))
        hl_ids = {f['id'] for ph in hl['phases'] for f in ph['features']}
        self.assertEqual(set(i18n['placesEu'].keys()), set(gf_keys))
        for k in gf_keys:
            self.assertIn(k, hl_ids, f'3D landmark missing from history-layers.json: {k}')
            entry = i18n['placesEu'][k]
            self.assertEqual(len(entry), 3)
            self.assertTrue(all(isinstance(s, str) and s.strip() for s in entry))

        # 7 archive docs in EU
        self.assertEqual(len(i18n['docsEu']), 7)

        # All eraDocs slugs exist in editorial/relatos-documentales.json and cover all 20 stories
        relatos = json.loads((ROOT / 'editorial/relatos-documentales.json').read_text(encoding='utf-8'))
        valid_slugs = {item['slug'] for item in relatos['items']}
        linked_slugs = set()
        for era_idx, rows in i18n['eraDocs'].items():
            self.assertTrue(0 <= int(era_idx) <= 14)
            for slug, es_title, eu_title, yr in rows:
                self.assertIn(slug, valid_slugs, f'Unknown documentary slug in eraDocs: {slug}')
                self.assertTrue(es_title.strip() and eu_title.strip() and yr.strip())
                linked_slugs.add(slug)
        self.assertEqual(linked_slugs, valid_slugs, 'All 20 documentary stories should be linked from /3d eras')

        # UI dictionary ES/EU exact key parity
        self.assertEqual(set(i18n['ui']['es'].keys()), set(i18n['ui']['eu'].keys()))
        for lang in ('es', 'eu'):
            for k, v in i18n['ui'][lang].items():
                if isinstance(v, list):
                    self.assertTrue(len(v) > 0 and all(s.strip() for s in v), f'Empty list {lang}.{k}')
                else:
                    self.assertTrue(isinstance(v, str) and v.strip(), f'Empty string {lang}.{k}')

    def test_sitewide_3d_links_preserve_language(self):
        idx = (DIST / 'index.html').read_text(encoding='utf-8')
        self.assertIn('data-lang-es-href="/3d?lang=es" href="/3d?lang=eu"', idx)

        nf = (DIST / '404.html').read_text(encoding='utf-8')
        self.assertIn('data-es-href="/3d?lang=es" href="/3d?lang=eu"', nf)

        bd = (ROOT / 'scripts/build_documentos.py').read_text(encoding='utf-8')
        self.assertIn('href="/3d?lang={lang}"', bd)

    def test_atlas_lazy_osm_and_syntax(self):
        html = (DIST / 'atlas-02.html').read_text(encoding='utf-8')
        self.assertIn("const ensureOsm=()=>osmPromise||(osmPromise=read('osm-centro')", html)
        self.assertNotIn("const osmReady=read('osm-centro')", html)
        self.assertNotIn('osmReady.then(', html)
        scripts = re.findall(r'<script>(.*?)</script>', html, re.S)
        self.assertGreaterEqual(len(scripts), 1)
        with tempfile.NamedTemporaryFile('w', suffix='.js', encoding='utf-8') as tf:
            tf.write(scripts[-1])
            tf.flush()
            subprocess.run(['node', '--check', tf.name], check=True)

    def test_vercel_caching_and_static_build_copies_3d_assets(self):
        cfg = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))
        sources = {h['source'] for h in cfg['headers']}
        self.assertIn('/3d-assets/(.*)', sources)
        self.assertIn('/3d-data-v1.js', sources)

        import reference_edition
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            reference_edition.build_static(DIST, out)
            self.assertTrue((out / '3d-assets/engine-v1.wasm').is_file())
            self.assertTrue((out / '3d-assets/i18n-v1.js').is_file())
            self.assertEqual(len(list((out / '3d-assets/photos').glob('*.webp'))), 46)


if __name__ == '__main__':
    unittest.main(verbosity=2)
