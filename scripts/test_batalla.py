"""Comprobaciones del documental de la batalla de Vitoria ya publicado en una carpeta temporal."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import tempfile
import unittest

import build_batalla as b


class Ids(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []

    def handle_starttag(self, tag, attrs):
        self.ids += [v for k, v in attrs if k == 'id']


class Batalla(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.temp.name)
        cls.base = b.publish(cls.out)
        cls.script = json.loads((b.SOURCE / 'guion.json').read_text())
        cls.pages = {l: (cls.out / (b.URL[l].lstrip('/') + '.html')).read_text() for l in b.LANGS}

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def test_los_dos_idiomas_dicen_lo_mismo(self):
        shots = [s for c in self.script['capitulos'] for s in c['planos']]
        for lang, page in self.pages.items():
            self.assertNotIn('{{', page)
            for shot in shots:
                self.assertIn(b.h(shot[lang]), page)
        ids = {}
        for lang, page in self.pages.items():
            parser = Ids()
            parser.feed(page)
            self.assertEqual(len(parser.ids), len(set(parser.ids)))
            ids[lang] = parser.ids
        self.assertEqual(ids['es'], ids['eu'])

    def test_el_reloj_no_retrocede_dentro_de_un_capitulo(self):
        for chapter in self.script['capitulos']:
            hours = [h for s in chapter['planos'] for h in s['hora']]
            self.assertEqual(hours, sorted(hours), chapter['id'])

    def test_archivos_y_politica_de_seguridad(self):
        for page in self.pages.values():
            for url in re.findall(r'(?:src|href)="(/3d-assets/[^"]+)"', page):
                self.assertTrue((self.out / url.lstrip('/')).is_file(), url)
        code = (self.out / self.base.strip('/') / 'batalla.js').read_text()
        self.assertNotRegex(code, r'new Function\(|\beval\(')

    def test_duracion_de_un_mp3(self):
        # 100 tramas MPEG-1 capa III a 128 kb/s y 44.100 Hz: 2,61 s.
        file = self.out / 'prueba.mp3'
        file.write_bytes((b'\xff\xfb\x90\x00' + bytes(413)) * 100)
        self.assertAlmostEqual(b.seconds(file), 2.61, places=2)


if __name__ == '__main__':
    unittest.main()
