"""Serie «Documentos que hicieron la ciudad»: relatos documentales ES/EU.

Genera el índice cronológico y una página por relato desde
editorial/relatos-documentales.json, con el mismo marco que el resto de
colecciones, y enlaza la serie desde «Vitoria en 10 minutos».
Orden de David 2026-12-20: directo a producción.
"""
import json
from html import escape as h
from pathlib import Path

from build_records import ORIGIN, ROUTES, frame

DATA = Path(__file__).resolve().parents[1] / 'editorial' / 'relatos-documentales.json'
ROUTES['documentos'] = {'es': '/es/documentos', 'eu': '/eu/dokumentuak'}
GUIDES = {'es': '/es/fichas/', 'eu': '/eu/fitxak/'}
VISIT = {'es': ('es/vitoria-en-10-minutos', 'Documentos que hicieron la ciudad',
                'Veinte documentos que cambiaron la ciudad, contados como historias.'),
         'eu': ('eu/gasteiz-10-minutuan', 'Hiriak egin zituzten dokumentuak',
                'Hiria aldatu zuten hogei dokumentu, istorio gisa kontatuta.')}


def load():
    data = json.loads(DATA.read_text())
    items = data['items']
    if len(items) != 20 or len({i['slug'] for i in items}) != 20:
        raise ValueError('Serie documental incompleta')
    for item in items:
        for lang in ('es', 'eu'):
            if not item['title'][lang].strip() or not item['paragraphs'][lang]:
                raise ValueError('Relato sin texto ' + item['slug'])
    return data


def put(out, path, html):
    file = out / (path.lstrip('/') + '.html')
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(html)


def generate(out):
    data = load()
    items = data['items']
    for lang in ('es', 'eu'):
        other = 'eu' if lang == 'es' else 'es'
        title = data['series']['title'][lang]
        intro = data['series']['intro'][lang]
        rows = ''.join(
            f'<li><span class="era">{h(i["years"])}</span> '
            f'<a href="{ROUTES["documentos"][lang]}/{i["slug"]}">{h(i["title"][lang])}</a></li>'
            for i in items)
        body = (f'<h1>{h(title)}</h1><p>{h(intro)}</p>'
                f'<ol class="directory">{rows}</ol>'
                f'<p><a href="/3d">{"Verlo en 3D: de aldea a ciudad" if lang == "es" else "Ikusi 3Dn: herrixkatik hirira"}</a></p>')
        put(out, ROUTES['documentos'][lang],
            frame(lang, '', title, intro, body, family='documentos'))
        for pos, item in enumerate(items):
            paras = ''.join(f'<p>{h(p)}</p>' for p in item['paragraphs'][lang])
            guides = ''
            if item['guides']:
                links = ' · '.join(
                    f'<a href="{GUIDES[lang]}{g["slug"]}">{h(g["name"][lang])}</a>'
                    for g in item['guides'])
                label = 'Delante del edificio' if lang == 'es' else 'Eraikinaren aurrean'
                guides = f'<p>{label}: {links}</p>'
            nav = []
            if pos:
                prev = items[pos - 1]
                nav.append(f'<a href="{ROUTES["documentos"][lang]}/{prev["slug"]}">'
                           f'← {h(prev["title"][lang])} ({h(prev["years"])})</a>')
            nav.append(f'<a href="{ROUTES["documentos"][lang]}">{h(title)}</a>')
            if pos + 1 < len(items):
                nxt = items[pos + 1]
                nav.append(f'<a href="{ROUTES["documentos"][lang]}/{nxt["slug"]}">'
                           f'{h(nxt["title"][lang])} ({h(nxt["years"])}) →</a>')
            body = (f'<p class="era">{h(item["years"])}</p>'
                    f'<h1>{h(item["title"][lang])}</h1>{paras}'
                    f'<p><small>{h(item["source"][lang])}</small></p>{guides}'
                    f'<nav aria-label="{h(title)}">{" · ".join(nav)}</nav>')
            summary = item['paragraphs'][lang][0]
            if len(summary) > 165:
                summary = summary[:162].rsplit(' ', 1)[0] + '…'
            put(out, ROUTES['documentos'][lang] + '/' + item['slug'],
                frame(lang, item['slug'], item['title'][lang], summary, body,
                      family='documentos'))
        # Entrada desde «Vitoria en 10 minutos» / «Gasteiz 10 minutuan».
        rel, label, text = VISIT[lang]
        page = out / (rel + '.html')
        html = page.read_text()
        if ROUTES['documentos'][lang] not in html:
            block = (f'<section><h2>{h(label)}</h2><p>{h(text)}</p>'
                     f'<p><a href="{ROUTES["documentos"][lang]}">{h(label)} →</a></p></section>')
            if html.count('</main>') != 1:
                raise ValueError('Plantilla de visita sin </main> único')
            page.write_text(html.replace('</main>', block + '</main>'))
    print('Documentos que hicieron la ciudad:', len(items), 'relatos ES/EU')


if __name__ == '__main__':
    generate(Path('site-output'))
