"""Focused tests for the static monument-guide build; no network or private input."""
from copy import deepcopy
from html import escape
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from build_monument_guides import PILOT_IDS, SECTIONS, atlas_anchor, load_guides, validate_guide
from build_records import BASE, ORIGIN, publish_records
from check_record_pages import Document, check


BOUNDS = 'const b3857=[-303568.25139325694,5283233.975546054,-290877.8294428238,5295561.814012188];'


def pair(es, eu=None):
    return {'es': es, 'eu': eu if eu is not None else es}


def specimen():
    guide = {
        'summary': pair('Resumen ficticio <legible>', 'Fikziozko laburpena <irakurgarria>'),
        'summaryRefs': ['archivo'],
        'sources': {
            'archivo': dict(url='https://example.org/archivo', label=pair('Archivo', 'Artxiboa'), locator=pair('p. 7', '7. or.')),
            'cotejo': dict(url='https://example.org/cotejo', label=pair('Cotejo', 'Alderaketa'), locator=pair('p. 2', '2. or.')),
        },
        'sections': {},
        'pin': dict(lat=42.848180, lon=-2.670590, refs=['cotejo']),
        'related': [
            dict(label=pair('Ver relato', 'Ikusi istorioa'),
                 path=pair('/istorioak/ficticio-es', '/istorioak/ficticio-eu')),
        ],
    }
    for sid in SECTIONS:
        guide['sections'][sid] = [
            dict(id=f'bloque-{sid}-{i}', kind='documented', title=pair('Detalle', 'Xehetasuna'),
                 text=pair(['Texto ficticio.'], ['Fikziozko testua.']), refs=['archivo'])
            for i in range(3 if sid in ('mirar', 'pruebas') else 1)
        ]
    guide['sections']['pruebas'][1]['kind'] = 'memory-press'
    guide['sections']['pruebas'][2]['kind'] = 'legend'
    guide['sections']['cronologia'][0]['date'] = {
        'certainty': 'disputed',
        'variants': [
            dict(label=pair('Siglo XIII', 'XIII. mendea'), refs=['archivo']),
            dict(label=pair('Siglo XV', 'XV. mendea'), refs=['cotejo']),
        ],
    }
    for sid, certainty, label in [
        ('origen', 'approximate', pair('Hacia 1400', '1400 inguruan')),
        ('construccion', 'exact', pair('1885', '1885')),
        ('usos', 'unknown', None),
    ]:
        date = dict(certainty=certainty)
        if label:
            date['label'] = label
        guide['sections'][sid][0]['date'] = date
    return guide


def fixture(out):
    ids = sorted(PILOT_IDS | {'olabe'})
    public_dir = out / 'city'
    public_dir.mkdir()
    (out / 'istorioak').mkdir()
    for lang in BASE:
        (out / f'istorioak/ficticio-{lang}.html').write_text('<p>Fixture</p>', encoding='utf-8')
    (out / 'atlas-02.html').write_text(BOUNDS, encoding='utf-8')
    (out / 'index.html').write_text(
        '<html><head></head><body><nav id="navigation">Base</nav><noscript></noscript>'
        '<a class="gt-index-link" id="namesIndex">Names</a>'
        '<script defer src="museum.js"></script></body></html>', encoding='utf-8'
    )
    atlas = {
        'sources': {'archive': ['https://example.org/matriz', pair('Original')]},
        'phases': [dict(id='medieval', name=pair('Medieval', 'Erdi Aroa'), features=[
            dict(id=pid, name=pair(pid), period=pair('Periodo', 'Garaia'), source='archive',
                 note=pair('Nota', 'Oharra'), look=pair('Mira', 'Begiratu'), anchor=[.5, .5],
                 desc=pair('Descripción anterior', 'Aurreko azalpena'),
                 history=pair(['Texto anterior'], ['Aurreko testua']))
            for pid in ids
        ])],
    }
    (public_dir / 'history-layers.json').write_text(json.dumps(atlas), encoding='utf-8')
    (public_dir / 'photos.json').write_text('{"photos":[],"featurePhotos":{}}', encoding='utf-8')
    (out / 'origen-publicacion.json').write_text(
        json.dumps(dict(photos=[], historicalRecords={'totalPublished':len(ids)}, texts={'edition':'fixture'})),
        encoding='utf-8',
    )
    return ids


class GuideBuildTest(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.out = Path(self.temp.name)
        self.ids = fixture(self.out)
        self.guides = {slug: specimen() for slug in sorted(PILOT_IDS)}
        self.edition = self.out / 'monument-guides.json'

    def write_edition(self):
        self.edition.write_text(json.dumps(self.guides), encoding='utf-8')

    def test_build_three_guides_in_same_routes(self):
        (self.out / 'city/candidate.webp').write_bytes(b'synthetic asset, not delivered')
        self.guides['casa-cordon']['image'] = dict(
            path='city/candidate.webp', source='https://example.org/imagen',
            credit='Archivo ficticio', ref='IM-001', license='CC0 1.0',
            alt=pair('Vista del edificio', 'Eraikinaren ikuspegia'),
            caption=pair('Vista de prueba', 'Probako ikuspegia'),
        )
        self.write_edition()
        (self.out / 'route-return.js').write_text('// fixture', encoding='utf-8')
        with patch('build_records.load_guides', lambda out, ids: load_guides(out, ids, self.edition)):
            publish_records(self.out, {}, {'es':{},'eu':{}})
        check(self.out)
        for lang, base in BASE.items():
            for slug in self.ids:
                raw = (self.out / (base.lstrip('/') + '/' + slug + '.html')).read_text(encoding='utf-8')
                doc = Document(raw)
                self.assertEqual(doc.select('link', rel='canonical')[0]['href'], ORIGIN + base + '/' + slug)
                self.assertTrue(doc.select('article', **{'data-record-id':slug}))
                self.assertTrue(doc.select('a', **{'data-record-back':None, 'href':base}))
                self.assertTrue(doc.select('script', src='/route-return.js'))
                self.assertEqual(bool(doc.select('h2', id='resumen')), slug in PILOT_IDS)
                if slug in PILOT_IDS:
                    self.assertTrue(doc.select('article', **{'class': 'monument-guide'}))
                    self.assertLess(raw.index('id="resumen"'), raw.index('class="atlas-btn"'))
                    self.assertNotIn('<legible>', raw)
                    self.assertIn(escape(self.guides[slug]['summary'][lang]), raw)
                    self.assertTrue(doc.select('a', href='#fuente-archivo'))
                    self.assertTrue(doc.select('h3', id='bloque-cronologia-0'))
                    labels = ('Datación discutida', 'Hecho documentado', 'Memoria y prensa', 'Leyenda') if lang=='es' else (
                        'Eztabaidatutako data', 'Dokumentatutako gertakaria', 'Oroimena eta prentsa', 'Kondaira')
                    for label in labels:
                        self.assertIn(label, raw)
                    self.assertNotIn('Texto anterior', raw)
                if slug == 'casa-cordon':
                    self.assertTrue(doc.select('meta', property='og:image', content=ORIGIN+'/city/candidate.webp'))
                    self.assertTrue(doc.select('a', rel='license', href='https://creativecommons.org/publicdomain/zero/1.0/'))
                else:
                    self.assertFalse(doc.select('meta', property='og:image'))
        atlas = json.loads((self.out / 'city/history-layers.json').read_text())
        rows = {r['id']:r for p in atlas['phases'] for r in p['features']}
        self.assertEqual(rows['casa-cordon']['anchor'], atlas_anchor(specimen()['pin'], BOUNDS, 'fixture'))
        self.assertEqual(rows['olabe']['history']['es'], ['Texto anterior'])
        self.assertEqual(rows['olabe']['anchor'], [.5,.5])

    def test_missing_edition_preserves_records_and_no_route_script(self):
        self.assertEqual(load_guides(self.out, self.ids, self.edition), {})
        with patch('build_records.load_guides', return_value={}):
            publish_records(self.out, {}, {'es':{},'eu':{}})
        doc = Document((self.out / 'es/fichas/catedral-vieja.html').read_text())
        self.assertFalse(doc.select('script', src='/route-return.js'))
        self.assertFalse(doc.select('h2', id='resumen'))
        check(self.out)

    def test_rejects_partially_populated_edition(self):
        self.guides.pop('montehermoso')
        self.write_edition()
        with self.assertRaisesRegex(ValueError, 'campos incompletos'):
            load_guides(self.out, self.ids, self.edition)

    def test_rejects_duplicate_edition_keys(self):
        self.edition.write_text('{"casa-cordon":{},"casa-cordon":{}}')
        with self.assertRaisesRegex(ValueError, 'clave JSON duplicada'):
            load_guides(self.out, self.ids, self.edition)

    def test_rejects_wrong_pilot_id(self):
        with self.assertRaisesRegex(ValueError, 'fuera del piloto'):
            validate_guide(specimen(), 'olabe', set(self.ids), self.out)

    def test_rejects_missing_language(self):
        guide = specimen()
        guide['sections']['origen'][0]['text'].pop('eu')
        with self.assertRaisesRegex(ValueError, 'campos incompletos'):
            validate_guide(guide, 'casa-cordon', set(self.ids), self.out)

    def test_rejects_duplicate_block_anchor(self):
        guide = specimen()
        guide['sections']['usos'][0]['id'] = guide['sections']['origen'][0]['id']
        with self.assertRaisesRegex(ValueError, 'ID de bloque repetido'):
            validate_guide(guide, 'casa-cordon', set(self.ids), self.out)

    def test_rejects_missing_source(self):
        guide = specimen()
        guide['sections']['usos'][0]['refs'] = ['ausente']
        with self.assertRaisesRegex(ValueError, 'referencia de fuente'):
            validate_guide(guide, 'casa-cordon', set(self.ids), self.out)

    def test_rejects_disputed_date_without_independent_versions(self):
        for variants in [
            [dict(label=pair('Siglo XIII'), refs=['archivo'])],
            [dict(label=pair('Siglo XIII'), refs=['archivo']), dict(label=pair('Siglo XV'), refs=['archivo'])],
        ]:
            guide = specimen()
            guide['sections']['cronologia'][0]['date']['variants'] = deepcopy(variants)
            with self.assertRaisesRegex(ValueError, 'al menos dos'):
                validate_guide(guide, 'casa-cordon', set(self.ids), self.out)

    def test_rejects_image_without_license(self):
        guide = specimen()
        (self.out / 'city/candidate.webp').write_bytes(b'fake')
        guide['image'] = dict(path='city/candidate.webp', source='https://example.org/imagen', credit='Archivo',
                              ref='IM-2', alt=pair('Fachada'), caption=pair('Fachada'))
        with self.assertRaisesRegex(ValueError, 'campos incompletos'):
            validate_guide(guide, 'casa-cordon', set(self.ids), self.out)

    def test_rejects_pin_outside_local_atlas(self):
        with self.assertRaisesRegex(ValueError, 'fuera de la cobertura'):
            atlas_anchor(dict(lat=42, lon=-2), BOUNDS, 'fixture')

    def test_rejects_bad_related_links(self):
        for path in ['//example.org/page', '/es/fichas/ausente', '/eu/fitxak/olabe']:
            guide = specimen()
            guide['related'][0]['path']['es'] = path
            with self.assertRaisesRegex(ValueError, 'destino'):
                validate_guide(guide, 'casa-cordon', set(self.ids), self.out)


if __name__ == '__main__':
    unittest.main()
