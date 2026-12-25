#!/usr/bin/env python3
"""Phase 3 regression & excellence tests:
- «La Biografía de tu Esquina» (/esquina) assets, syntax, WCAG structure, sitemap & search index
- Semáforo Historiográfico WCAG 2.2 AA/AAA contrast ratios
- Calibrated 3D <-> 2D <-> WGS84 spatial bridge (< 1 m error across all 33 landmarks)
- Interactive Documentos que hicieron la ciudad (40 pages), 620 enhanced fichas, and 18 PWA offline walks
- PWA manifest.webmanifest & Service Worker (sw.js)
"""
from __future__ import annotations

import html as html_lib
import json
import math
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sys.path.insert(0, str(ROOT / 'scripts'))

import build_local
import test_phase2


class Phase3Tests(unittest.TestCase):
    def test_esquina_pwa_assets_and_js_syntax(self):
        for rel in (
            'esquina.html',
            'esquina.css',
            'esquina.js',
            'evidence.js',
            'sw.js',
            'manifest.webmanifest',
        ):
            self.assertTrue((DIST / rel).is_file(), f'Missing Phase 3 asset: dist/{rel}')

        for js_rel in ('esquina.js', 'evidence.js', 'sw.js', 'atlas-ui.js'):
            subprocess.run(['node', '--check', str(DIST / js_rel)], check=True)

        manifest = json.loads((DIST / 'manifest.webmanifest').read_text(encoding='utf-8'))
        self.assertEqual(manifest['display'], 'standalone')
        self.assertTrue(manifest['name'])
        self.assertTrue(manifest['icons'])
        shortcut_urls = {s['url'] for s in manifest.get('shortcuts', [])}
        self.assertIn('/esquina?lang=es', shortcut_urls)
        self.assertIn('/3d?lang=es', shortcut_urls)
        self.assertIn('/atlas-02?lang=es', shortcut_urls)

        vercel = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))
        sources = {rule['source'] for rule in vercel.get('headers', [])}
        self.assertIn('/sw.js', sources)
        self.assertIn('/manifest.webmanifest', sources)

    def test_semaforo_historiografico_wcag_contrast(self):
        # Verify all Semáforo Historiográfico pills & Phase 3 action buttons exceed WCAG 2.2 AA (>= 4.5:1)
        pairs = [
            ('#134235', '#e4efe9', 7.0),  # Documented badge
            ('#5c3b07', '#f7ebd4', 7.0),  # Memory/Press badge
            ('#6e2c14', '#f6e4dc', 7.0),  # Interpretation badge
            ('#fffdf5', '#122722', 12.0), # Copy-cite button
            ('#ffffff', '#174636', 7.0),  # Offline walk CTA
            ('#124034', '#e5ede9', 7.0),  # Barrio pill in /esquina
        ]
        for fg, bg, minimum in pairs:
            ratio = test_phase2.contrast_ratio(fg, bg)
            self.assertGreaterEqual(ratio, minimum, f'Contrast {fg} on {bg} is {ratio:.2f} < {minimum}')

    def test_3d_2d_coordinate_calibration_and_bridge(self):
        raw_3d = (DIST / '3d-data-v1.js').read_text(encoding='utf-8')
        g_data = json.JSONDecoder().raw_decode(raw_3d.split('=', 1)[1].lstrip())[0]
        layers = json.loads((DIST / 'city/history-layers.json').read_text(encoding='utf-8'))
        anchors = {f['id']: f['anchor'] for p in layers['phases'] for f in p['features'] if 'anchor' in f}

        residuals_m = []
        for fid, row in g_data['F'].items():
            if fid not in anchors:
                continue
            x, z = row[1], row[2]
            u_pred = 0.48 + x / 9300.0
            v_pred = 0.53 + z / 9040.0
            u_true, v_true = anchors[fid]
            err_m = math.hypot((u_pred - u_true) * 9304.0, (v_pred - v_true) * 9038.0)
            residuals_m.append((fid, err_m))

        self.assertGreaterEqual(len(residuals_m), 30)
        max_id, max_err = max(residuals_m, key=lambda x: x[1])
        self.assertLess(max_err, 1.0, f'3D<->2D transform residual too high on {max_id}: {max_err:.3f} m')

        html_3d = (DIST / '3d.html').read_text(encoding='utf-8')
        for marker in ('xzToUv', 'uvToXz', 'xzToAtlasUrl', 'xzToEsquinaUrl', 'applyInitialFocus', 'manifest.webmanifest'):
            self.assertIn(marker, html_3d, f'Missing spatial bridge marker {marker} in dist/3d.html')

        html_atlas = (DIST / 'atlas-02.html').read_text(encoding='utf-8')
        self.assertIn('manifest.webmanifest', html_atlas)
        self.assertIn('/esquina?', html_atlas)
        self.assertIn('/3d?', html_atlas)

    def test_full_build_phase3_deliverables_and_offline_integrity(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            build_local.build_local(out)

            # 1. /esquina in output, sitemap, and global search index + WCAG audit
            esquina_html = (out / 'esquina.html').read_text(encoding='utf-8')
            aud = test_phase2.A11yAuditor()
            aud.feed(esquina_html)
            aud.close()
            self.assertEqual(aud.h1_count, 1)
            self.assertTrue(aud.has_header and aud.has_main and aud.has_skip)
            self.assertEqual(aud.imgs_missing_alt, [])
            self.assertEqual(aud.buttons_missing_name, [])
            self.assertIn('/tokens.css', [link.split('?')[0] for link in aud.links])

            sitemap = (out / 'sitemap.xml').read_text(encoding='utf-8')
            self.assertIn('/esquina</loc>', sitemap)

            idx = json.loads((out / 'global-search-index.json').read_text(encoding='utf-8'))
            self.assertTrue(any(r[0] == 'route' and r[1] == 'esquina' for r in idx['items']))

            # The base release is deliberately kept separate from the atlas supplement.
            calendar = json.loads((out / 'egunez-data.js').read_text().split('=',1)[1].strip().rstrip(';'))
            self.assertEqual(len({e['key'] for e in calendar}), 51)
            self.assertEqual(len({e['day'][5:] for e in calendar}), 45)
            new = [e for e in calendar if e.get('release') == 'atlas-20261223']
            self.assertEqual(len(new),20)
            for lang,folder,streets,memory in [('es','efemerides','callejero-historico','memoria-fotografica'),
                                                ('eu','efemerideak','kale-izendegi-historikoa','argazki-memoria')]:
                self.assertEqual((out/lang/(streets+'.html')).read_text().count('data-street='),10)
                self.assertEqual((out/lang/(memory+'.html')).read_text().count('class="reading-plate"'),5)
                for e in new:
                    page = html_lib.unescape((out/lang/folder/(e['key']+'.html')).read_text())
                    self.assertIn(e['title'][lang],page)
                    self.assertIn(e['url'],page)
                    self.assertIn('place='+e['record']+'&left='+e['year']+'&right=2025&compare=1',page)
            for year in ('1970','1998'):
                self.assertTrue((out/'city'/(year+'.webp')).is_file())
                self.assertEqual(len(list((out/'city/detail'/year).glob('*.webp'))),25)
            # 2. All 620 historical record pages have Semáforo Historiográfico, Cómo sabemos esto, citation, 3D & Esquina
            record_count = 0
            for lang, folder in (('es', out / 'es/fichas'), ('eu', out / 'eu/fitxak')):
                files = sorted(folder.glob('*.html'))
                self.assertEqual(len(files), 310, f'Expected 310 {lang} records')
                for fp in files:
                    raw = fp.read_text(encoding='utf-8')
                    self.assertIn('gt-traffic is-documented', raw, fp.name)
                    self.assertIn('details class="gt-evidence"', raw, fp.name)
                    self.assertIn('data-copy-cite="', raw, fp.name)
                    self.assertIn(f'/3d?lang={lang}&amp;era=', raw, fp.name)
                    self.assertIn(f'/esquina?lang={lang}&amp;place={fp.stem}', raw, fp.name)
                    self.assertIn('/evidence.js', raw, fp.name)
                    self.assertIn('/manifest.webmanifest', raw, fp.name)
                    record_count += 1
            self.assertEqual(record_count, 620)

            # 3. All 40 interactive documentary chronicle pages have Chronicle bar, 3D CTA, Evidence & prev/next nav
            doc_count = 0
            for lang, folder in (('es', out / 'es/documentos'), ('eu', out / 'eu/dokumentuak')):
                files = sorted(folder.glob('*.html'))
                self.assertEqual(len(files), 20, f'Expected 20 {lang} documentary chronicles')
                for fp in files:
                    raw = fp.read_text(encoding='utf-8')
                    self.assertIn('class="gt-chronicle-bar"', raw, fp.name)
                    self.assertIn('gt-traffic is-documented', raw, fp.name)
                    self.assertIn(f'/3d?lang={lang}&amp;era=', raw, fp.name)
                    self.assertIn(f'/atlas-02?lang={lang}', raw, fp.name)
                    self.assertIn('details class="gt-evidence"', raw, fp.name)
                    self.assertIn('data-copy-cite="', raw, fp.name)
                    self.assertIn('class="gt-chronicle-nav"', raw, fp.name)
                    doc_count += 1
            self.assertEqual(doc_count, 40)

            # 4. All 18 walk pages have PWA offline save button with 100% valid cached target URLs
            walk_count = 0
            for lang, folder in (('es', out / 'es/paseos'), ('eu', out / 'eu/ibilaldiak')):
                files = sorted(folder.glob('*.html'))
                self.assertEqual(len(files), 9, f'Expected 9 {lang} walks')
                for fp in files:
                    raw = fp.read_text(encoding='utf-8')
                    self.assertIn('data-offline-walk', raw, fp.name)
                    m = re.search(r'data-offline-urls="([^"]+)"', raw)
                    self.assertIsNotNone(m, f'Missing data-offline-urls in {fp.name}')
                    urls = json.loads(html_lib.unescape(m.group(1)))
                    self.assertGreaterEqual(len(urls), 8, fp.name)
                    for u in urls:
                        path = urlsplit(u).path.lstrip('/')
                        exists = (out / path).is_file() or (out / (path + '.html')).is_file()
                        self.assertTrue(exists, f'Broken offline cache URL {u} in {fp.name}')
                    walk_count += 1
            self.assertEqual(walk_count, 18)


if __name__ == '__main__':
    unittest.main(verbosity=2)
