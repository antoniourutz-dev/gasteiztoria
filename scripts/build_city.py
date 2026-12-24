"""Publish the compact, checked twin. The four source GLB series stay in staging."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'laboratorio3d'
WEB = ROOT / 'mundo3d' / 'web'
HITOS = {'santa': 'catedral-vieja', 'pedro': 'san-pedro', 'miguel': 'san-miguel',
         'vicente': 'san-vicente', 'blanca': 'virgen-blanca', 'plaza': 'plaza-nueva',
         'arquillos': 'arquillos', 'estacion': 'estacion'}
# Coverage of the model, not an administrative classification.
OUTSIDE = set('catedral-nueva zaramaga ariznabarra abetxuko fabrica-michelin salburua zabalgana ataria artium'.split())


def places():
    def read(name, marker):
        raw = (ROOT / 'dist' / name).read_text().split(marker, 1)[1]
        return json.JSONDecoder().raw_decode(raw)[0]
    src = read('3d-data-v1.js', 'const G=')
    eu = read('3d-assets/i18n-v1.js', 'window.G3D_I18N=')['placesEu']
    city = json.loads((WEB / 'data/city.json').read_text())
    (a, b), (c, d), (e, f) = city['matrix']
    east, north = city['origin']
    # Inverse of the registration in build_world.atlas_survey.
    result = {}
    for key, (title, x, z, desc, source, date) in src['F'].items():
        u, v = .48 + x/9300, .53 + z/9040
        pos = [round(a*u+c*v+e+east-526750, 1), round(b*u+d*v+f+4743800-north, 1)]
        result[key] = dict(es=[title, desc, date], eu=eu[key], pos=pos,
                           local=key not in OUTSIDE, source=source)
    if len(result) != 33 or not OUTSIDE <= result.keys():
        raise ValueError('Revisar el catálogo y su cobertura')
    routes = {}
    for name, count in [('almendra', 10), ('defensa', 7)]:
        stops = json.loads((WEB / ('data/'+name+'.json')).read_text())['paradas']
        keys = []
        for n, p in enumerate(stops, 1):
            k = 'muralla' if p['id'] == 'muralla-hoy' else p['id']
            if p['n'] != n or [p['x'], p['z']] != src['F'][k][1:3]:
                raise ValueError(f'Coordenadas de {name} {n}')
            keys.append(k)
        if len(keys) != count:
            raise ValueError(name)
        routes[name] = keys
    return json.dumps(dict(places=result, routes=routes, models=HITOS), ensure_ascii=False,
                      separators=(',', ':')).encode()


def publish(output):
    page = (output / '3d.html').read_text()
    path = re.search(r'src="(/3d-assets/paseo-[0-9a-f]{12}/)app.mjs"', page)
    if not path or 'id="openCity"' not in page:
        raise ValueError('Ejecutar build_world antes de build_city')
    walk = path[1]
    for name in ['src/voice.mjs', 'data/defensa.json', 'data/almendra.json']:
        if not (output / walk[1:] / name).is_file():
            raise ValueError(name)
    with tempfile.TemporaryDirectory() as temp:
        stage = Path(temp)
        subprocess.run(['sh', LAB / 'build.sh', stage], check=True)
        subprocess.run(['node', LAB / 'verificar.mjs', stage / 'tiles'], check=True)
        files = {f.name: f.read_bytes() for f in stage.glob('*LICENSE.txt')}
        files['visor.js'] = (stage / 'visor.js').read_bytes()
        files['estilo.css'] = (stage / 'estilo.css').read_bytes().replace(b'./', b'/fonts/')
        files['estilo.css'] += (LAB / 'web/portal.css').read_bytes()
        for f in (stage / 'tiles').iterdir():
            if f.is_file() and (f.suffix in ('.z', '.json') or f.name == 'suelo.glb'):
                files['tiles/' + (f.stem+'.bin' if f.suffix == '.z' else f.name)] = f.read_bytes()
        if sum(k.endswith('.bin') for k in files) != 14:
            raise ValueError('Faltan sectores o monumentos')
        files['lugares.json'] = places()
        html = (stage / 'index.html').read_text()
    signature = hashlib.sha256()
    for name, data in sorted(files.items()):
        signature.update(name.encode())
        signature.update(hashlib.sha256(data).digest())
    base = '3d-assets/ciudad-' + signature.hexdigest()[:16]
    for name, data in files.items():
        dest = output / base / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    html = (html.replace('<head>', f'<head><base href="/{base}/">')
            .replace('<body>', f'<body data-walk="{walk}">')
            .replace('href="data:,"', 'href="/favicon.svg"')
            .replace('<!-- portal -->', (LAB / 'web/portal.html').read_text())
            .replace('<!-- sello -->', '<a href="/?lang=es" id="inicio">')
            .replace('<!-- fin-sello -->', '</a>'))
    if html.count('id="inicio"') != 1 or html.count('id="visitas"') != 1:
        raise ValueError('Comprobar el enlace entre la portada y los dos motores')
    (output / 'ciudad-3d.html').write_text(html)
    # Front-page templates are checksum-locked until the final assembly.
    for name in ['index.html', 'inicio-es.html']:
        front = output / name
        home, n = re.subn(r'<a class="enter-world"[^>]+>', lambda m: m[0].replace('/3d?lang=', '/ciudad-3d?lang='), front.read_text())
        if n != 1 or '/ciudad-3d?lang=' not in home:
            raise ValueError(f'Comprobar el acceso principal {name}')
        front.write_text(home)
    for slug in json.loads(files['lugares.json'])['places']:
        for folder in ('es/fichas', 'eu/fitxak'):
            if not (output / folder / (slug + '.html')).is_file():
                raise ValueError(f'Ficha inaccesible {folder}/{slug}')
    # The offline editorial build does not publish the WebGL route.
    search = output / 'global-search-index.json'
    data = json.loads(search.read_text())
    row = ['route', 'ciudad-3d', 'Mundo 3D · Casco Medieval y Ensanche',
           '3D mundua · Alde Zaharra eta Zabalgunea',
           'Monumentos, luz solar y freetours', 'Monumentuak, eguzki argia eta freetourrak',
           '/ciudad-3d?lang=es', '/ciudad-3d?lang=eu', 'ciudad 3d hiri casco viejo a pie oinez']
    data['items'] = [r for r in data['items'] if r[:2] != row[:2]] + [row]
    data['count'] = len(data['items'])
    search.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    sitemap = output / 'sitemap.xml'
    xml = sitemap.read_text()
    url = '<url><loc>https://gasteiztoria.vercel.app/ciudad-3d</loc></url>'
    if url not in xml:
        sitemap.write_text(xml.replace('</urlset>', url + '</urlset>'))
    print(base, len(files), 'assets,', sum(map(len, files.values())), 'bytes')


if __name__ == '__main__':
    publish(Path(sys.argv[1]))
