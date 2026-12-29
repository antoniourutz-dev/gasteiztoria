"""Comprobaciones del documental de la batalla de Vitoria ya publicado en una carpeta temporal."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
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

    def test_imagenes_de_todos_los_planos(self):
        datos = self.out / self.base.strip('/') / 'datos'
        imagenes = [datos / 'actos' / 'portada.webp']
        for c in self.script['capitulos']:
            imagenes.append(datos / 'actos' / (c['id'] + '.webp'))
            for p in c['planos']:
                imagenes.append(datos / 'planos' / (p['id'] + '.webp'))
                if 'inserto' in p:
                    imagenes.append(datos / 'actos' / (p['inserto'] + '.webp'))
        for imagen in imagenes:
            with self.subTest(imagen=imagen.name):
                data = imagen.read_bytes()
                self.assertEqual(data[:4] + data[8:12], b'RIFFWEBP')
                self.assertEqual(int.from_bytes(data[4:8], 'little') + 8, len(data))

    def test_subtitulos_integros_y_sin_solapamientos(self):
        bundle = self.out / 'pelicula.cjs'
        subprocess.run([b.MODULES / '.bin/esbuild', b.SOURCE / 'web/pelicula.mjs',
                        '--bundle', '--platform=node', '--format=cjs', '--log-level=error',
                        f'--alias:three={b.MODULES}/three', f'--alias:suncalc={b.MODULES}/suncalc',
                        f'--outfile={bundle}'], check=True)
        code = """
            const {pelicula} = require(process.argv[1])
            const guion = require(process.argv[2])
            const assert = require('node:assert/strict')
            const es = pelicula(guion, 'es'), eu = pelicula(guion, 'eu')
            assert.equal(es.total, eu.total)
            for (const [lang, film] of [['es', es], ['eu', eu]]) {
                for (const p of film.planos) {
                    assert.equal(p.textos.map(t => t.x).join(' '), p[lang], p.id)
                    let fin = p.intro
                    for (const {x, a, b} of p.textos) {
                        assert.ok(x.length <= 80 && fin <= a && a < b && b <= p.dur, p.id)
                        fin = b
                    }
                }
            }
        """
        subprocess.run(['node', '-e', code, bundle, b.SOURCE / 'guion.json'], check=True)

    def test_primera_persona_planos_cercanos_y_sonidos(self):
        bundle = self.out / 'lugares.cjs'
        entrada = ("export {PUESTOS} from './web/dentro.mjs';export {ordenes} from './web/ordenes.mjs';"
                   "export {FICHEROS} from './web/sonido.mjs'")
        subprocess.run([b.MODULES / '.bin/esbuild', '--bundle', '--platform=node', '--format=cjs',
                        '--log-level=error', f'--alias:three={b.MODULES}/three',
                        f'--alias:suncalc={b.MODULES}/suncalc', f'--outfile={bundle}'],
                       input=entrada, text=True, cwd=b.SOURCE, check=True)
        datos = json.loads(subprocess.run(
            ['node', '-e', 'const {PUESTOS,ordenes,FICHEROS}=require(process.argv[1]);'
             'console.log(JSON.stringify([PUESTOS,ordenes.map(o=>o.id),FICHEROS]))', bundle],
            check=True, capture_output=True, text=True).stdout)
        puestos, unidades, sonidos = datos
        self.assertEqual(len({p['id'] for p in puestos}), 7)
        for p in puestos:
            self.assertIn(p['u'], unidades)
            self.assertTrue(4.5 <= p['hora'] <= 20.6)
            for lang in b.LANGS:
                self.assertTrue(all(p[lang]) and len(p[lang]) == 2)
        for c in self.script['capitulos']:
            for p in c['planos']:
                for camara in p['camara']:
                    if 'u' in camara:
                        self.assertIn(camara['u'], unidades, p['id'])
        for nombre in sonidos:
            data = (self.out / self.base.strip('/') / 'datos/sonido' / (nombre + '.mp3')).read_bytes()
            self.assertGreater(len(data), 2000, nombre)

    def test_duracion_de_un_mp3(self):
        # 100 tramas MPEG-1 capa III a 128 kb/s y 44.100 Hz: 2,61 s.
        file = self.out / 'prueba.mp3'
        file.write_bytes((b'\xff\xfb\x90\x00' + bytes(413)) * 100)
        self.assertAlmostEqual(b.seconds(file), 2.61, places=2)


if __name__ == '__main__':
    unittest.main()
