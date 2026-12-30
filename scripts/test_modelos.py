#!/usr/bin/env python3
"""Modelos 3D, copias ligeras de las fotos y versiones de CSS y JS."""
from __future__ import annotations

import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit

import build_local
import build_modelos
from build_records import MODEL_RECORDS, MODEL_STORIES, ROUTES, model_url
import reference_edition

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
LANGS = ('es', 'eu')


class ModelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / 'site-output'
        build_local.build_local(cls.out)
        assert (cls.out / "es/batalla-de-vitoria-1813.html").is_file()

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def html(self, address):
        return (self.out / (address.lstrip('/') + '.html')).read_text(encoding='utf-8')

    def exists(self, address):
        path = self.out / urlsplit(address).path.lstrip('/')
        return path.is_file() or path.with_name(path.name + '.html').is_file() or (path / 'index.html').is_file()

    def test_pages_exist_in_both_languages_and_link_each_other(self):
        for lang, other in (LANGS, LANGS[::-1]):
            pages = [ROUTES['modelos']] + [{l: model_url(key, l) for l in LANGS} for key in build_modelos.MODELS]
            for page in pages:
                html = self.html(page[lang])
                self.assertRegex(html, rf'<html[^>]*lang="{lang}"')
                self.assertIn(page[other], html)
                self.assertIn(f'<loc>https://gasteiztoria.vercel.app{page[lang]}</loc>',
                              (self.out / 'sitemap.xml').read_text(encoding='utf-8'))

    def test_every_local_resource_of_the_models_exists(self):
        for lang in LANGS:
            for address in [ROUTES['modelos'][lang], *(model_url(key, lang) for key in build_modelos.MODELS)]:
                for link in re.findall(r'(?:src|href)="(/[^"/][^"]*)"', self.html(address)):
                    # La portada y la ciudad en 3D se generan en otro paso de la publicación.
                    if urlsplit(link).path not in ('/', '/3d-assets/ciudad/'):
                        self.assertTrue(self.exists(link), f'{address} -> {link}')

    def test_old_city_address_leads_to_the_atlas(self):
        rules = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))['redirects']
        self.assertIn({'source': '/ciudad-3d', 'destination': '/3d?desde=ciudad', 'permanent': True}, rules)
        for page in self.out.rglob('*.html'):
            self.assertNotIn('"/ciudad-3d', page.read_text(encoding='utf-8'), page.name)

    def test_mendizorrotza_shares_one_episode_across_views(self):
        for lang in LANGS:
            model = self.html(model_url('mendizorrotza', lang))
            record = self.html(ROUTES['records'][lang] + '/estadio-mendizorrotza')
            story = self.html(ROUTES['stories'][lang] + '/vg-estadio-mendizorrotza')
            for html in (model, record, story):
                self.assertEqual(html.count('src="/podcast.mjs'), 1)
                self.assertIn('data-episode="31"', html)
                self.assertNotIn('episodes-31-', html)
            self.assertIn('data-episode="31"', model.split('</header>')[0])
            self.assertIn('data-episode="31"', model.split('class="dock"')[1])
            self.assertIn('Podcasta (ES)' if lang == 'eu' else 'Pódcast', model)

    def test_models_load_nothing_from_other_sites(self):
        for page in (self.out / 'es/modelos-3d').glob('*.html'):
            self.assertNotRegex(page.read_text(encoding='utf-8'), r'<(?:script|link rel="stylesheet"|img)[^>]*(?:src|href)="https?:')

    def test_every_archive_photo_has_its_copy_and_thumbnail(self):
        source = '\n'.join((ROOT / 'modelos3d/mendizorrotza/js' / f).read_text(encoding='utf-8')
                           for f in ('archivo.js', 'lugares.js'))
        stock = ROOT / 'modelos3d/mendizorrotza/fotos'
        used = set(re.findall(r"'([\w-]+)\.(?:jpg|png)'", source)) | set(re.findall(r"(?:galeria|pa|air)\('([\w-]+)'", source))
        used |= {'wide' + name for name in re.findall(r"wide\('(\w+)'", source)}
        self.assertGreater(len(used), 30)
        for name in used:
            for file in (f'{name}.webp', f'{name}-min.webp'):
                self.assertTrue((stock / file).is_file(), file)

    def test_buesa_eras_and_seat_layout(self):
        for lang in LANGS:
            page = self.html(model_url('buesa-arena', lang))
            for control in ('scene', 'chair', 'compare', 'timeline', 'photo', 'travel'):
                self.assertIn(f'id="{control}"', page)
            self.assertNotIn('data-episode="31"', page)
            self.assertEqual(page.count('src="/podcast.mjs'), 1)
            self.assertIn('data-episode="32"', page.split('</header>')[0])
            self.assertIn('data-episode="32"', page.split('class="dock"')[1])
            self.assertNotIn('episodes-32-', page)
            self.assertNotIn('speechSynthesis', build_modelos.script('buesa-arena', lang))
        src = ROOT / 'modelos3d/buesa-arena'
        js = '\n'.join((src / 'js' / f'{name}.js').read_text(encoding='utf-8')
                       for name in ('historia', 'grada'))
        subprocess.run(['node', '-'], input="const document={documentElement:{lang:'es'}};\n" + js + """
            const assert = require('node:assert/strict');
            const hasImage = id => assert(require('node:fs').existsSync(
                'modelos3d/buesa-arena/fotos/buesa-'+id+'.jpg'), id);
            photos.forEach(([id]) => hasImage(id));
            for (const epoch of epochs) {
                hasImage(epoch.air);
                assert(epoch.refs.every(i => sources[i]));
                const layout = makeLayout(epoch);
                assert.equal(layout.seats.length, epoch.capacity);
                assert.equal(new Set(layout.sections.map(s=>s.code)).size, layout.sections.length);
                assert(layout.sections.every(s => s.rows.every(r=>r.hueco?!r.places.length:r.places.length)));
                assert(layout.seats.every(s => s.p.every(Number.isFinite)));
                if(epoch.year === 2026) {
                    assert.equal(layout.levels.length,4);
                    assert.equal(layout.seats.length,15504);
                    for (const code of ['102','108','114','120','202','214','313a','413b','423a'])
                        assert(layout.sections.some(s=>s.code===code),code);
                }
            }
        """, cwd=ROOT, check=True, text=True, encoding='utf-8')

    def test_generated_scripts_are_valid(self):
        scripts = sorted((self.out / '3d-assets').glob('modelos-*/**/*.js'))
        self.assertTrue(scripts)
        for script in scripts:
            subprocess.run(['node', '--check', str(script)], check=True)

    def test_records_and_stories_lead_to_their_model(self):
        for lang, records in (('es', '/es/fichas/'), ('eu', '/eu/fitxak/')):
            for record, key in MODEL_RECORDS.items():
                self.assertIn(f'href="{model_url(key, lang)}"', self.html(records + record))
        for story, key in MODEL_STORIES.items():
            self.assertIn(f'href="{model_url(key, "es")}"', self.html('/es/historias/' + story))
        index = (self.out / 'index.html').read_text(encoding='utf-8')
        for key in build_modelos.MODELS:
            self.assertIn(f'data-lang-es-href="{model_url(key, "es")}" href="{model_url(key, "eu")}"', index)

    def test_styles_and_scripts_carry_a_version(self):
        for name in ('index.html', 'atlas-02.html', 'es/fichas/catedral-nueva.html'):
            html = (self.out / name).read_text(encoding='utf-8')
            for link in re.findall(r'<(?:script|link)\b[^>]*?\s(?:src|href)="([^":]+\.(?:css|js))"', html):
                self.assertTrue(link.startswith('/3d-assets/'), f'{name}: {link} has no version')

    def test_home_uses_light_images_that_exist(self):
        index = (DIST / 'index.html').read_text(encoding='utf-8')
        for image in re.findall(r'(?:src="|srcset="|, )([^" ]+\.webp)', index):
            self.assertTrue((DIST / image.lstrip('/')).is_file(), image)
        self.assertNotRegex(index, r'src="1888\.webp" alt=""')  # solo el comparador usa el plano entero

    def test_press_clipping_has_no_published_copy(self):
        # La miniatura de prensa se retira al publicar: no puede quedar otra con distinto nombre.
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            reference_edition.build_static(DIST, out)
            self.assertEqual([p.name for p in out.rglob('*cronica-1880*')], [])

    def test_service_worker_keeps_saved_walks(self):
        worker = (DIST / 'sw.js').read_text(encoding='utf-8')
        walks = re.search(r"WALKS_CACHE = '([^']+)'", worker)[1]
        self.assertIn(f"CACHE_NAME = '{walks}'", (DIST / 'evidence.js').read_text(encoding='utf-8'))
        self.assertRegex(worker, r'KEEP = \[[^\]]*WALKS_CACHE')
        rules = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))['headers']
        self.assertTrue(any('mini' in rule['source'] for rule in rules))


if __name__ == '__main__':
    unittest.main()
