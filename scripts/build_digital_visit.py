"""Generate the scoped, bilingual digital visit and its public search/return data."""
from html import escape as h
import json
from pathlib import Path
import re
from urllib.parse import urlencode, urlsplit

from build_records import ORIGIN, ROUTES, frame

LANGS = ('es', 'eu')
VISIT = {'es': '/es/vitoria-en-10-minutos', 'eu': '/eu/gasteiz-10-minutuan'}
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
DATA = Path(__file__).resolve().parents[1] / 'editorial/digital-visit.json'
IDS = ('santa-maria', 'palacios', 'arquillos', 'florida-tren', 'zaramaga-salburua')


def pair(value):
    if not isinstance(value, dict) or set(value) != set(LANGS):
        raise ValueError('Digital visit requires ES/EU')
    if not all(isinstance(s, str) and s.strip() for s in value.values()):
        raise ValueError('Empty digital visit text')
    return value


def load():
    data = json.loads(DATA.read_text())
    pair(data['titles']); pair(data['intro'])
    if data['id'] != 'gasteiz10' or tuple(s['id'] for s in data['stops']) != IDS:
        raise ValueError('Digital visit must have five stable stops in order')
    for s in data['stops']:
        pair(s['title']); pair(s['body'])
        if not s['links'] or not s['sources']:
            raise ValueError('Missing visit links or sources: '+s['id'])
        for a in s['links']:
            pair(a['label'])
            if a['family'] not in {'records', 'notebooks', 'walks'} or not SLUG.fullmatch(a['id']):
                raise ValueError('Invalid visit link')
        for ref in s['sources']:
            pair(ref['label'])
            for location in (ref['url'],ref.get('urlEu',ref['url'])):
                url = urlsplit(location)
                if url.scheme != 'https' or not url.netloc or url.username or url.password:
                    raise ValueError('Unknown visit source')
    return data


def ref(record_path, route, stop):
    return record_path + '?' + urlencode({'recorrido': route, 'parada': stop})


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))


def generate(out, records, walks, social):
    data = load()
    ROUTES['digital_visit'] = VISIT
    # The return allowlist is derived from the links and record IDs already being published.
    contexts = {data['id']: {}}
    for lang in LANGS:
        es = lang == 'es'
        t = lambda a, b: a if es else b
        chunks = []
        for i, stop in enumerate(data['stops']):
            stop_id = stop['id']
            targets = []
            allowed = []
            for item in stop['links']:
                path = ROUTES[item['family']][lang] + '/' + item['id']
                if not (out / (path.lstrip('/')+'.html')).is_file():
                    raise ValueError('Digital visit destination missing: '+path)
                if item['family'] == 'records':
                    allowed.append(item['id'])
                    path = ref(path, data['id'], stop_id)
                targets.append(f'<a href="{h(path)}">{h(item["label"][lang])}</a>')
            contexts[data['id']][stop_id] = dict(ids=allowed,
                paths={l: VISIT[l] for l in LANGS}, anchor=stop_id, number=i+1)
            heading = h(stop['title'][lang])
            progress = t(f'Parada {i+1} de 5', f'{i+1}. geldialdia (5etik)')
            foot = []
            if i:
                foot.append(f'<a href="#{IDS[i-1]}">{t("Anterior","Aurrekoa")}</a>')
            if i < 4:
                foot.append(f'<a class="visit-next" href="#{IDS[i+1]}">{t("Siguiente","Hurrengoa")}</a>')
            else:
                foot.append(f'<a class="visit-next" href="/?lang={lang}#buscar-ficha">{t("Ahora busca tu barrio","Orain bilatu zure auzoa")}</a>')
            sources=''.join(f'<li><a href="{h(x.get("urlEu",x["url"]) if not es else x["url"])}">{h(x["label"][lang])}</a></li>'
                            for x in stop['sources'])
            chunks.append(f'<section class="digital-stop" id="{stop_id}" data-stop><p class="visit-count">{progress}</p>'
                          f'<h2 tabindex="-1">{heading}</h2><p>{h(stop["body"][lang])}</p>'
                          f'<div class="visit-related">{"".join(targets)}</div>'
                          f'<details class="visit-sources"><summary>{t("Fuentes","Iturriak")}</summary><ul>{sources}</ul></details>'
                          f'<nav class="stop-controls" aria-label="{t("Controles de parada","Geldialdiko kontrolak")}">{"".join(foot)}</nav></section>')
        title, intro = data['titles'][lang], data['intro'][lang]
        trail = ''.join(f'<li><a href="#{s["id"]}">{h(s["title"][lang])}</a></li>' for s in data['stops'])
        body = (f'<article class="digital-route" data-digital-route><a href="/?lang={lang}">← Gasteiztoria</a>'
                f'<header class="visit-intro"><p class="visit-kicker">{t("Visita digital","Bisita digitala")}</p>'
                f'<h1>{h(title)}</h1><p>{h(intro)}</p>'
                f'<a class="visit-next" href="#{IDS[0]}">{t("Empezar el recorrido","Hasi ibilbidea")}</a>'
                f'<a data-continue hidden>{t("Retomar visita","Jarraitu bisitarekin")}</a></header>'
                f'<nav class="visit-trail" aria-label="{t("Paradas","Geldialdiak")}"><ol>{trail}</ol></nav>'
                +''.join(chunks)+'</article>')
        image=f'visit-share-{lang}.png'
        if not (out/image).is_file():
            raise ValueError('Missing original visit sharing artwork')
        html=frame(lang,'',title,intro,body,image,family='digital_visit')
        html=html.replace('</head>','<link rel="stylesheet" href="/oleada10.css"><script defer src="/digital-visit.js"></script>\n</head>')
        html=social(html,lang,VISIT[lang],title,intro,'WebPage',image)
        dest=out/(VISIT[lang].lstrip('/')+'.html')
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(html)
    for walk in walks:
        walk_id=walk['id']
        if walk_id in contexts:
            raise ValueError('Conflicting digital and physical visit IDs')
        contexts[walk_id]={f'parada-{i}':dict(ids=[stop[0]],paths={l:ROUTES['walks'][l]+'/'+walk_id for l in LANGS},
                    anchor=f'parada-{i}',number=i) for i,stop in enumerate(walk['stops'],1)}
    write_json(out/'route-context.json',contexts)
    def texts(row,key):
        value=row.get(key,{})
        return {l:value.get(l,'') if isinstance(value,dict) and isinstance(value.get(l,''),str) else '' for l in LANGS}
    write_json(out/'record-search.json',[
        dict(id=k,name=pair(r['name']),summary=texts(r,'desc'),period=texts(r,'period'),
             context=texts(r,'context'),category=r.get('category','')) for k,r in records.items()
    ])
    # Keep the canonical and explicit collection back-link intact on direct record visits.
    for lang in LANGS:
        for record_id in records:
            path=out/(ROUTES['records'][lang].lstrip('/')+'/'+record_id+'.html')
            html=path.read_text()
            if 'src="/route-return.js"' not in html:
                html=html.replace('</head>','<script defer src="/route-return.js"></script>\n</head>',1)
                path.write_text(html)
    return VISIT
