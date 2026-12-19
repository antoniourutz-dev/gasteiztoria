"""Narrative edition gates, with a synthetic bilingual guide."""
from copy import deepcopy
from html.parser import HTMLParser
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import build_monument_guides as guides


def bi(value):
    return {'es': value, 'eu': value}


def block(bid, text):
    return dict(id=bid, kind='documented', title=bi(bid), text=bi(text), refs=['test'])


def edition():
    front = ['El ejemplo muestra un edificio con un arco visible y varias ventanas.',
             'Busca los materiales originales y la forma de la entrada desde la plaza.',
             'Mira la diferencia entre las dos fachadas antes de recorrer los detalles de sus diferentes etapas constructivas.']
    long = [' '.join(['relato'] * 80) + '.' for _ in range(4)]
    item = {
        'summary': bi('Texto legado'),
        'summaryRefs': ['test'],
        'sources': {'test': {'url': 'https://example.org/es', 'urlEu': 'https://example.org/eu',
                             'label': bi('Fuente'), 'locator': bi('Página 3')}},
        'pin': dict(lat=42.85, lon=-2.67, refs=['test']),
        'sections': {name: [block(f'{name}-{i}', ['detalle']) for i in range(3 if name == 'mirar' else 1)]
                     for name in guides.SECTIONS},
        'narrative': {
            'front': block('front', front), 'story': block('story', long),
            'visit': {'parts': [block('visita', ['paso'])], 'people': [block('persona', ['persona'])],
                      'documents': ['test']},
            'around': {'places': [dict(id='plaza', label=bi('Plaza'), text=bi('En la plaza.'), refs=['test'])],
                       'next': 'plaza'},
        },
    }
    return {slug: deepcopy(item) for slug in guides.PILOT_IDS}


class Anchors(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.hrefs = []

    def handle_starttag(self, tag, attrib):
        attrs = dict(attrib)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if 'href' in attrs:
            self.hrefs.append(attrs['href'])


class NarrativeTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.out = Path(self.temp.name)
        self.path = self.out / 'monument-guides.json'
        self.ids = guides.PILOT_IDS | {'plaza'}
        self.data = edition()
        self.guide = self.data['catedral-vieja']

    def load(self):
        self.path.write_text(json.dumps(self.data), encoding='utf-8')
        return guides.load_guides(self.out, self.ids, self.path)

    def test_complete_bilingual_layers_and_links(self):
        self.load()
        for lang, link in [('es', '/es/fichas/plaza'), ('eu', '/eu/fitxak/plaza')]:
            page = guides.render_summary(lang, self.guide) + guides.render_sections(lang, self.guide)
            parsed = Anchors()
            parsed.feed(page)
            self.assertTrue(all(k in parsed.ids for k, _ in guides.LAYERS))
            self.assertTrue(all(h[1:] in parsed.ids for h in parsed.hrefs if h.startswith('#')))
            self.assertEqual(len(parsed.ids), len(set(parsed.ids)))
            self.assertIn(link, parsed.hrefs)
            self.assertIn('https://example.org/' + lang, parsed.hrefs)

    def test_legacy_allowed_but_partial_rejected(self):
        self.guide.pop('narrative')
        with self.assertRaisesRegex(ValueError, 'tres guías'):
            self.load()
        for guide in self.data.values():
            guide.pop('narrative', None)
        self.assertIn('Texto legado', guides.render_summary('es', self.load()['catedral-vieja']))

    def test_nearby_requires_catalogue_and_no_duration(self):
        entry = self.guide['narrative']['around']['places'][0]
        entry['id'] = 'ausente'
        with self.assertRaisesRegex(ValueError, 'ficha cercana'):
            self.load()
        entry['id'] = 'plaza'
        entry['text']['eu'] = 'Hamar minutura.'
        with self.assertRaisesRegex(ValueError, 'medición'):
            self.load()

    def test_blocks_private_link_and_missing_sources(self):
        self.guide['sources']['test']['urlEu'] = 'https://docs.google.com/document/d/private'
        with self.assertRaisesRegex(ValueError, 'privados'):
            self.load()
        self.guide['sources']['test']['urlEu'] = 'https://example.org/eu'
        self.guide['narrative']['visit']['documents'] = ['ausente']
        with self.assertRaisesRegex(ValueError, 'fuente ausente'):
            self.load()

    def test_compact_euskara_story_is_valid_but_short_opening_is_not(self):
        self.guide['narrative']['story']['text']['eu'] = [' '.join(['hitz'] * 233)]
        self.load()
        self.guide['narrative']['front']['text']['eu'] = [' '.join(['hitz'] * 50)]
        with self.assertRaisesRegex(ValueError, 'tres frases'):
            self.load()
