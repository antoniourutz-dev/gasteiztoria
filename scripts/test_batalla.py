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
                imagenes.append(datos / 'planos' / (p.get('fondo', p['id']) + '.webp'))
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
            const voces = require(process.argv[3])
            const doc = pelicula(guion, 'es', voces, {}, voces)
            const eus = pelicula(guion, 'eu', {}, {}, voces)
            assert.equal(doc.total, eus.total)
            assert.equal(Math.floor(doc.total), 538)
            assert.equal(doc.planos.length, 38)
            for (const p of doc.planos) {
                assert.equal(p.voz.archivo, voces[p.id].archivo)
                assert.equal(p.textos[0].a, p.intro + p.voz.entrada)
                assert.ok(p.intro + p.voz.entrada + p.voz.segundos <= p.dur)
                assert.ok(!eus.planos.find(e => e.id === p.id).voz)
            }
            for (const [lang, film] of [['es', es], ['eu', eu], ['es', doc], ['eu', eus]]) {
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
        subprocess.run(['node', '-e', code, bundle, b.SOURCE / 'guion.json', b.SOURCE / 'locucion-es.json'], check=True)

    def test_orientacion_y_maniobras(self):
        bundle = self.out / 'orientacion.cjs'
        entrada = ("export {geografia,situacion,relato} from './web/campana.mjs';"
                   "export {proyeccion,tramo} from './web/carta.mjs';"
                   "export {pelicula} from './web/pelicula.mjs'")
        subprocess.run([b.MODULES / '.bin/esbuild', '--bundle', '--platform=node', '--format=cjs',
                        '--log-level=error', f'--alias:three={b.MODULES}/three',
                        f'--alias:suncalc={b.MODULES}/suncalc', f'--outfile={bundle}'],
                       input=entrada, text=True, cwd=b.SOURCE, check=True)
        code = """
            const assert = require('node:assert/strict')
            const {geografia,situacion,relato,proyeccion,tramo,pelicula} = require(process.argv[1])
            const guion = require('./guion.json'), voces = require('./locucion-es.json')
            const mapa = require('./datos/mapa.json')
            for (const eu of [false,true]) {
                const g = geografia(mapa,eu)
                const film = pelicula(guion,eu?'eu':'es',eu?{}:voces,{},voces)
                const cartas = film.planos.filter(p => p.carta)
                assert.deepEqual(cartas.map(p=>p.carta),['rio','columnas','flanco'])
                for (const p of film.planos) {
                    for (const t of p.textos) {
                        const e = situacion(p,t.a)
                        const completa = situacion(p,t.a,true)
                        assert.ok(relato(e.fase,eu).every(Boolean))
                        for (const id of [e.foco,...completa.otros]) {
                            const l = g.lugares[id]
                            assert.ok(l.n && Number.isFinite(l.x+l.z), p.id+' '+id)
                        }
                        for (const id of [...e.suelo,...completa.avance,...completa.marcha,
                                          ...completa.defensa,...completa.vias]) {
                            const r = g.rutas[id]
                            assert.ok(r.length>1 && r.every(([x,z])=>Number.isFinite(x+z)),id)
                        }
                        assert.deepEqual(situacion(p,t.a),e)
                    }
                }
                const [rio,plan,flanco] = cartas
                const pasos = p => p.textos.map(t=>situacion(p,t.a))
                assert.deepEqual(pasos(rio).map(e=>e.foco),
                                 ['Vitoria','Vitoria','rio','rio','pTrespuentes','pTrespuentes'])
                assert.deepEqual(pasos(plan).map(e=>e.avance.length),[1,1,2,4,4,4,4,4])
                assert.deepEqual(pasos(plan)[4].defensa,['primera','segunda','norte'])
                assert.deepEqual(pasos(flanco).map(e=>e.avance.length),[0,0,1,1,2,2,2])
                assert.equal(situacion(plan,0,true).avance.length,4)
                assert.equal(situacion(plan,0).avance.length,1)
                for (const [id,lugar] of [['kempt','Trespuentes'],['cuarta','Nanclares'],['tercera','Mendoza']]) {
                    const [,x,z] = mapa.puentes.find(([n])=>n===lugar)
                    assert.ok(g.rutas[id].some(([a,b])=>x===a&&z===b))
                }
                for (const [w,h] of [[178,116],[361,434],[755,350],[1310,728]]) {
                    const {xy,k} = proyeccion(w,h)
                    const pos = n => xy([g.lugares[n].x,g.lugares[n].z])
                    const v = pos('Vitoria'), t = pos('pTrespuentes')
                    assert.ok(pos('gamarra')[1]<v[1] && pos('puebla')[1]>v[1] && t[0]<v[0])
                    assert.equal(Math.round(Math.hypot(v[0]-t[0],v[1]-t[1])/k/1000),9)
                }
                assert.deepEqual(tramo([[0,0],[0,2],[4,2]],.5),[[0,0],[0,2],[1,2]])
            }
        """
        subprocess.run(['node', '-e', code, bundle], cwd=b.SOURCE, check=True)

    def test_montaje_y_personajes(self):
        bundle = self.out / 'montaje.cjs'
        entrada = ("export {MONTAJE} from './web/montaje.mjs';export {GENTE,GRUPOS,JUEGO} from './web/quien.mjs';"
                   "export {IDS} from './web/personajes.mjs';export {pelicula} from './web/pelicula.mjs'")
        subprocess.run([b.MODULES / '.bin/esbuild', '--bundle', '--platform=node', '--format=cjs',
                        '--log-level=error', f'--alias:three={b.MODULES}/three',
                        f'--alias:suncalc={b.MODULES}/suncalc', f'--outfile={bundle}'],
                       input=entrada, text=True, cwd=b.SOURCE, check=True)
        code = """
            const assert = require('node:assert/strict'), fs = require('node:fs')
            const {MONTAJE,GENTE,GRUPOS,JUEGO,IDS,pelicula} = require(process.argv[1])
            const guion = require('./guion.json'), voces = require('./locucion-es.json')
            const planos = guion.capitulos.flatMap(c=>c.planos)
            assert.deepEqual(Object.keys(JUEGO),guion.capitulos.map(c=>c.id))
            assert.deepEqual(GRUPOS.flatMap(g=>g[1]).sort(),[...IDS].sort())
            for (const id of IDS) for (const f of [`personajes/${id}.bin`,`personajes/${id}-cara.webp`,`retratos/${id}.webp`])
                assert.ok(fs.statSync('datos/'+f).size>1000,f)
            for (const g of Object.values(GENTE)) {
                assert.ok(g.corto.length===2 && g.es[1] && g.eu[1])
                if (g.plano) assert.ok(planos.some(p=>p.id===g.plano) && g.es.every(Boolean) && g.eu.every(Boolean))
            }
            for (const id of Object.keys(MONTAJE)) assert.ok(planos.some(p=>p.id===id),id)
            const cortes = eu => pelicula(guion,eu?'eu':'es',eu?{}:voces,{},voces).planos.map(p => {
                p.tomas.forEach((t,i) => {
                    assert.ok(t.a<t.b && (i ? t.a===p.tomas[i-1].b : t.a===0),p.id)
                    // Una toma dura lo bastante para leerla, y el rótulo cabe dentro.
                    assert.ok(t.b-Math.max(t.a,p.intro)>1.2,p.id+' '+(t.b-t.a))
                    for (const h of [t.ficha,...Object.keys(t.gente??{})]) if (h) assert.ok(GENTE[h],p.id+' '+h)
                    if (t.ficha) assert.ok(t.firma[0]>=t.a && t.firma[1]<=t.b && t.firma[1]-t.firma[0]>1,p.id+' '+t.firma)
                })
                return p.tomas.map(t=>t.a)
            })
            assert.deepEqual(cortes(false),cortes(true))
            // Cada frase en euskera sale a la vez que la suya en castellano.
            for (const p of planos) {
                assert.equal(p.palabrasEu.length,voces[p.id].frases.length,p.id)
                assert.equal(p.palabrasEu.reduce((a,b)=>a+b),p.eu.split(' ').length,p.id)
            }
        """
        subprocess.run(['node', '-e', code, bundle], cwd=b.SOURCE, check=True)

    def test_solo_voz_documental(self):
        manifest = b.voces(self.script)
        self.assertEqual(len(manifest['es']), 38)
        self.assertFalse(manifest['eu'])
        for page in self.pages.values():
            contents = re.search(r'<script type="application/json" id="audios">(.*?)</script>', page)
            self.assertEqual(json.loads(contents[1]), manifest)
            self.assertNotIn('episodes/', contents[1])
            self.assertNotIn('token=', contents[1])
        self.assertFalse(list((self.out / self.base.strip('/')).rglob('audio/*/*.mp3')))

    def test_reloj_de_locucion(self):
        code = """
            import assert from 'node:assert/strict'
            import {narrador} from './web/locucion.mjs'
            let audio, avisado, peticiones = 0
            globalThis.Audio = class {
                constructor(){ audio=this; this.readyState=4; this.paused=true }
                hasAttribute(k){ return !!this[k] }
                removeAttribute(k){ delete this[k] }
                getAttribute(k){ return this[k] }
                load(){}
                pause(){ this.paused=true }
                play(){ this.paused=false; return Promise.resolve() }
            }
            globalThis.fetch = async (url, opts) => {
                assert.ok(url.includes('/documentales/batalla-vitoria-1813/es/'))
                if(opts.method==='POST'){
                    peticiones++
                    return Response.json({signedURL:new URL(url).pathname.slice('/storage/v1'.length)+'?prueba'})
                }
                return new Response('voz',{headers:{'Content-Type':'audio/mpeg'}})
            }
            const planos = ['uno','dos','tres'].map((id,i)=>({
                id,ini:10*i,intro:0,voz:{archivo:id+'.mp3',entrada:1,segundos:8}
            }))
            const voz = narrador(planos, v=>{avisado=v})
            assert.equal(peticiones,0)
            voz.activar()
            voz.reloj(0,.1,1,0)
            await new Promise(resolve=>setImmediate(resolve))
            assert.equal(peticiones,2)
            assert.equal(voz.reloj(0,1.8,1,.9),1)
            assert.equal(audio.currentTime,0)
            assert.ok(voz.hablando)
            audio.currentTime=7.6
            assert.equal(voz.reloj(1,10.1,1,8.5),8.6)
            voz.pausa()
            assert.ok(audio.paused)
            voz.reloj(0,5.1,1.5,5)
            assert.equal(audio.currentTime,4)
            assert.equal(audio.playbackRate,1.5)
            voz.soltar()
            voz.reloj(1,11.3,1,10.9)
            assert.equal(audio.currentTime,0)
            assert.equal(peticiones,3)
            voz.salir()
            assert.ok(audio.paused && !audio.src && !avisado)
            globalThis.fetch=async ()=>{throw Error('sin conexión')}
            voz.reloj(2,20.1,1,20)
            await new Promise(resolve=>setImmediate(resolve))
            assert.equal(voz.reloj(2,21.3,1,21),21.3)
            assert.ok(avisado && voz.error && !voz.hablando)
            voz.salir()
        """
        subprocess.run(['node', '--input-type=module', '-e', code], cwd=b.SOURCE, check=True)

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
