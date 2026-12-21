"""Phase 0 regression tests: UI fixes, SEO/JSON-LD/sitemap, security headers, and build-pipeline compatibility."""
import json
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
sys.path.insert(0, str(ROOT / 'scripts'))

import build_documentos
import build_records
import reference_edition
import sanitize_public_output


class Phase0Tests(unittest.TestCase):
    def test_robots_and_404_exist(self):
        robots = (DIST / 'robots.txt').read_text(encoding='utf-8')
        self.assertIn('User-agent: *', robots)
        self.assertIn('Sitemap: https://gasteiztoria.vercel.app/sitemap.xml', robots)

        not_found = (DIST / '404.html').read_text(encoding='utf-8')
        self.assertIn('HTTP 404', not_found)
        self.assertIn('data-es=', not_found)
        self.assertIn('/atlas-02', not_found)
        self.assertIn('/3d', not_found)

    def test_3d_metadata_header_and_atlas_link(self):
        html = (DIST / '3d.html').read_text(encoding='utf-8')
        for marker in (
            'rel="icon"',
            'name="description"',
            'rel="canonical"',
            'property="og:title"',
            'property="og:image"',
            'name="twitter:card"',
            'application/ld+json',
            'class="site-nav"',
            "@media(max-width:1080px)",
            "'/atlas-02?lang='+lang+'&right='",
        ):
            self.assertIn(marker, html)
        self.assertNotIn('mapa.html', html)

    def test_homepage_portals_clean_structure(self):
        html = (DIST / 'index.html').read_text(encoding='utf-8')
        portals_block = html.split('<div class="portals">', 1)[1].split('</div>', 1)[0]
        self.assertNotIn('<p', portals_block)
        self.assertIn('<div class="portalsNotes">', html)
        self.assertIn('<img src="cronica-1880.jpg" alt="">', portals_block)

    def test_atlas_metadata_and_lazy_catalog_rpc(self):
        html = (DIST / 'atlas-02.html').read_text(encoding='utf-8')
        for marker in ('name="description"', 'property="og:title"', 'property="og:image"', 'rel="canonical"'):
            self.assertIn(marker, html)
        # Verify atlas-catalog.js makes zero network requests when ?revision is absent.
        probe = """
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
class E{constructor(t){this.tag=t;this.children=[];this.style={};this.classList={add(){},remove(){}}}
setAttribute(){} append(...a){this.children.push(...a)} prepend(...a){this.children.unshift(...a)}
replaceChildren(...a){this.children=a} add(x){this.append(x)} scrollIntoView(){}}
let calls=0;
const el=t=>new E(t),ctx={lang:'es',URLSearchParams,URL,AbortSignal,location:{search:'?lang=es'},
setTimeout,clearTimeout,window:{addEventListener(){}},Option:E,document:{createElement:el,querySelectorAll:()=>[]},
MutationObserver:class{observe(){}},$:()=>el('div'),frame:el('div'),placeQuery:el('input'),placeResults:el('ul'),
allPlaces:[],fetch:async()=>{calls++;return {ok:true,json:async()=>[]}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/atlas-catalog.js','utf8'),ctx);
ctx.mountCatalog({stage:el('main'),panel(){},clean:s=>s});
assert.equal(calls,0,'Public Atlas load must not call Supabase RPC');
"""
        res = subprocess.run(['node', '-e', probe], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, res.stderr)

    def test_vercel_security_headers(self):
        cfg = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))
        global_rule = next(r for r in cfg['headers'] if r['source'] == '/(.*)')
        header_map = {h['key']: h['value'] for h in global_rule['headers']}
        for required in (
            'X-Content-Type-Options',
            'Referrer-Policy',
            'X-Frame-Options',
            'Strict-Transport-Security',
            'Permissions-Policy',
            'Content-Security-Policy',
        ):
            self.assertIn(required, header_map)
        self.assertIn("'wasm-unsafe-eval'", header_map['Content-Security-Policy'])
        self.assertIn('https://www.geo.euskadi.eus', header_map['Content-Security-Policy'])

    def test_reference_edition_and_pipeline_markers(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            reference_edition.build_static(DIST, out)
            self.assertTrue((out / 'robots.txt').is_file())
            self.assertTrue((out / '404.html').is_file())
            index_html = (out / 'index.html').read_text(encoding='utf-8')
            for marker in (
                '<script defer src="app.js">',
                '<nav id="navigation"',
                '<script defer src="museum.js">',
                '<noscript>',
                '<section class="wrap invitation"',
                '<p id="notebookProgress"',
                '<span id="guidePosition"></span>',
                '<footer>',
                'https://centrodedescargas.cnig.es/CentroDescargas/detalleArchivo?sec=10899618',
            ):
                self.assertEqual(index_html.count(marker), 1, f'Broken index.html marker: {marker}')

            atlas_html = (out / 'atlas-02.html').read_text(encoding='utf-8')
            for marker in (
                '<link rel="stylesheet" href="atlas-ui.css">',
                'document.documentElement.lang=lang;',
                "if(sharedCamera)q.set('v',params.get('v'));",
                '</script></body></html>',
                'const partial=new Set(Object.keys(coverage));',
                '+p.raw.ref))',
            ):
                self.assertEqual(atlas_html.count(marker), 1, f'Broken atlas-02.html marker: {marker}')

            # Verify post-build sanitizer removes all TODO fields cleanly.
            removed = sanitize_public_output.sanitize(out)
            self.assertGreater(removed, 0)
            self.assertNotIn('TODO:', (out / 'cuadernos.json').read_text(encoding='utf-8'))

    def test_documentos_jsonld_and_sitemap_extension(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            out.mkdir()
            (out / '3d.html').write_text('<!doctype html><html></html>', encoding='utf-8')
            (out / 'atlas-02.html').write_text('<!doctype html><html></html>', encoding='utf-8')
            ns = 'http://www.sitemaps.org/schemas/sitemap/0.9'
            (out / 'sitemap.xml').write_text(
                f'<?xml version="1.0" encoding="utf-8"?><urlset xmlns="{ns}"></urlset>',
                encoding='utf-8',
            )
            build_documentos.generate(out)
            sample = (out / 'es/documentos/la-factura-que-nos-dio-nombre.html').read_text(encoding='utf-8')
            self.assertIn('application/ld+json', sample)
            self.assertIn('BreadcrumbList', sample)
            self.assertIn('"@type": "Article"', sample)

            tree = ET.parse(out / 'sitemap.xml')
            locs = {el.text for el in tree.getroot().findall(f'{{{ns}}}url/{{{ns}}}loc')}
            self.assertEqual(len(locs), 44)  # 2 indexes + 40 stories + /atlas-02 + /3d
            self.assertIn(build_records.ORIGIN + '/es/documentos', locs)
            self.assertIn(build_records.ORIGIN + '/eu/dokumentuak', locs)
            self.assertIn(build_records.ORIGIN + '/3d', locs)
            self.assertIn(build_records.ORIGIN + '/atlas-02', locs)

    def test_record_jsonld_with_geo(self):
        phase = {'id': 'medieval', 'name': {'es': 'Edad Media', 'eu': 'Erdi Aroa'}}
        row = {
            'id': 'catedral-vieja',
            'name': {'es': 'Catedral de Santa María', 'eu': 'Santa Maria katedrala'},
            'period': {'es': 's. XIII–XIV', 'eu': 'XIII–XIV. m.'},
            'anchor': [0.5, 0.5],
            'look': {'es': 'Mira el pórtico.', 'eu': 'Begiratu atariari.'},
            'note': {'es': 'Referencia exacta.', 'eu': 'Erreferentzia zehatza.'},
            'history': {'es': ['Historia documentada.'], 'eu': ['Dokumentatutako historia.']},
            'source': 'src1',
        }
        sources = {'src1': ('https://www.catedralvitoria.eus/', {'es': 'Fundación', 'eu': 'Fundazioa'})}
        html = build_records.record('es', phase, row, sources, None, '')
        self.assertIn('LandmarksOrHistoricalBuildings', html)
        self.assertIn('GeoCoordinates', html)
        self.assertIn('BreadcrumbList', html)
        self.assertIn('og:locale', html)
        self.assertIn('twitter:card', html)


if __name__ == '__main__':
    unittest.main()
