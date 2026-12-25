"""Extend the public, bilingual static catalogue. No network access or draft readers."""
import ast
import reading
import discovery
from collections import defaultdict
from html import escape as h, unescape
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from build_records import MODEL_STORIES, ORIGIN, ROUTES, frame, model_url
from check_record_pages import Document

LANGS=('es','eu')
LABELS={
    'stories':('Historias','Istorioak'), 'events':('Efemérides','Efemerideak'),
    'notebooks':('Cuadernos','Koadernoak'), 'walks':('Paseos','Ibilaldiak'),
    'councils':('Concejos','Kontzejuak')}
COUNTS={'stories':113,'events':51,'notebooks':7,'walks':9,'councils':61}


def page(family,lang,slug=''):
    if slug and not re.fullmatch('[a-z0-9-]+',slug):
        raise ValueError('Invalid slug: '+slug)
    return ROUTES[family][lang]+('/'+slug if slug else '')


def a(url,text):
    if not (url.startswith('/') or url.startswith('https://') or url.startswith('http://')):
        raise ValueError('Unexpected link '+url)
    return f'<a href="{h(url)}">{h(text)}</a>'


def para(s):
    if not isinstance(s,str) or not s.strip(): raise ValueError('Missing paragraph')
    return '<p>'+h(s)+'</p>'


def social(html,lang,path,title,intro,kind,image=''):
    entity={'@context':'https://schema.org','@type':kind,'name':title,
            'url':ORIGIN+path,'inLanguage':lang,'description':intro}
    if kind=='Article': entity['headline']=title
    if image: entity['image']=ORIGIN+'/'+image
    raw=json.dumps(entity,ensure_ascii=False).replace('<',r'\u003c')
    return html.replace('</head>',f'<script type="application/ld+json">{raw}</script>\n</head>')


def sources(refs,lang):
    if not refs: return ''
    return '<h2>'+('Fuentes' if lang=='es' else 'Iturriak')+'</h2><ul>'+''.join(
        '<li>'+a(url,label)+'</li>' for url,label in dict(refs).items())+'</ul>'


def dive(data,lang):
    body=para(data['socioHistorical'][lang])+para(data['cartographic'][lang])
    for r in data.get('primaryExcerpts',[]):
        if r.get('ready') is True:
            body+='<blockquote>'+para(r['quote'][lang])+'<cite>'+h(r['citation'][lang])+'</cite></blockquote>'
    body+=sources([(r['url'],r['label'][lang]) for r in data['sources']],lang)
    for r in data.get('bibliography',[]):
        if r.get('ready') is True:
            body+='<p class="note">'+h(r['citation'][lang])+'</p>'
    return body


def notebook(book,chapter,lang,main,places):
    target=chapter['href'][1:]
    body=para(chapter['summary'][lang])
    if target=='atlasa':
        for s in book['route']['stops']:
            body+='<h2>'+h(s['title'][lang])+'</h2>'+para(s['story'][lang])+para(s['look'][lang])
            body+=a(s['source']['url'],s['source']['label'][lang])+dive(s['deepDive'],lang)
    elif target=='jauziak':
        for j in book['urbanJumps']:
            body+='<h2>'+h(j['title'][lang])+'</h2>'+para(j['summary'][lang])
            for link in j['links']:
                href=link['href']
                if href.startswith('#'): href='/?lang='+lang+href
                else: href='/'+href.replace('mapa.html?', 'mapa?lang='+lang+'&')
                body+=a(href,link['label'][lang])+' '
    elif target=='historia':
        body+=dive(book['story1181']['deepDive'],lang)
    elif target=='industria':
        for key in ('zaramaga','ariznabarra','fabrica-michelin'):
            item=places[key]
            body+='<h2>'+a(page('records',lang,key),item['name'][lang])+'</h2>'
            body+=para(item['desc' if key=='fabrica-michelin' else 'context'][lang])
    else:
        section=main.split('class="wrap readingGuide" id="'+target+'">',1)[1].split('</section>',1)[0]
        lines=re.findall(r'<p data-es="([^"]+)">([^<]+)</p>',section)
        steps=re.findall(r'<h3>[^<]*<a href="([^"]+)"[^>]*><span data-es="([^"]+)">([^<]+)</span>',section)
        if (len(lines),len(steps))!=(4,3): raise ValueError('Review notebook '+target)
        body+=para(unescape(lines[0][lang=='eu']))
        for step,words in zip(steps,lines[1:]):
            href=unescape(step[0])
            if href.startswith('#'): href='/?lang='+lang+href
            body+='<h2>'+a(href,unescape(step[1+(lang=='eu')]))+'</h2>'+para(unescape(words[lang=='eu']))
    return body


def publish(out, *, story_total=138):
    def read(path):return (out/path).read_text()
    def rows(file):
        return json.JSONDecoder().raw_decode(read(file).split('=',1)[1].lstrip())[0]
    def file(path): return out/(path.lstrip('/')+'.html')
    def put(path,html):
        dest=file(path)
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_text(html)

    main=read('index.html')
    manifest=json.loads(read('origen-publicacion.json'))
    approved={p['path']:p for p in manifest['photos']}
    records={r['id']:r for ph in json.loads(read('city/history-layers.json'))['phases'] for r in ph['features']}
    book=json.loads(read('cuadernos.json'))
    album=rows('story-index.js')
    events=rows('egunez-data.js')
    import atlas_memory
    atlas_memory.extend(out,events,records,manifest)
    # The seven shorter views of illustrated subjects stay in the original reader.
    duplicate=set(ast.literal_eval(read('ehun.js').split('const duplicate=new Set(',1)[1].split(');',1)[0]))
    families={name:rows(name+'-data.js') for name in ('kaleak','ehun')}
    stories=[r for family in families for g in families[family] for r in g['items']
             if family!='kaleak' or r['id'] not in duplicate]
    if len(set(r['id'] for r in stories+album))!=story_total: raise ValueError('Story index drift')
    from city_stories import extend
    additions=extend(out,families['ehun'],records,approved)
    reading.story_notes(out,families,records)
    stories=additions+stories
    discovery.catalogue(out,records,album,stories,families)
    story_total+=len(additions)
    # Parse literal arrays as data, without executing JS.
    raw=read('walks.js').split('const walks=',1)[1].strip().rstrip(';')
    walks=ast.literal_eval(re.sub(r'([{,])(id|cover|name|es|eu|stops):',r"\1'\2':",raw))
    rural=read('rural.js')
    villages=json.JSONDecoder().raw_decode(rural.split('const places=',1)[1].lstrip())[0]
    shared=ast.literal_eval(rural.split('const shared=',1)[1].split(';',1)[0])
    councils=defaultdict(list)
    for village in villages:
        name=village[0]
        councils[' · '.join(shared) if name in shared else name].append(village)
    if len(villages)!=63 or len(councils)!=61 or sum(len(w['stops']) for w in walks)!=37:
        raise ValueError('Review public directory')
    pairs=[{lang:page('records',lang,key) for lang in LANGS} for key in ['',*records]]
    seen=set()
    for lang in LANGS:
        eu=lang=='eu'
        def t(es,basque):return basque if eu else es
        library=defaultdict(list)
        def make(kind,key,title,intro,content,original,photo=None,view=None):
            path=page(kind,lang,key)
            if path in seen:raise ValueError('Duplicate page '+path)
            seen.add(path)
            heading=LABELS[kind][eu]
            library[kind].append((path,title))
            if not eu:pairs.append({l:page(kind,l,key) for l in LANGS})
            image=''
            figure=''
            if view:
                image=view['path']
                figure=reading.figure(view,lang,lazy=False)
            if photo:
                candidate='city/photos/'+photo+'.webp'
                meta=approved.get(candidate)
                if meta and meta['license']=='CC BY-NC-SA 4.0' and (out/candidate).is_file():
                    image=candidate
                    figure=reading.figure(reading.photograph(meta,pictures[photo]),lang,lazy=False)
                else:raise ValueError('Missing photograph '+photo)
            model=MODEL_STORIES.get(key) if kind=='stories' else None
            three=' · '+a(model_url(model,lang),t('Recorrer el modelo 3D','Ibili 3D ereduan')+' →') if model else ''
            content=('<article>'+a(page(kind,lang),'← '+heading)+'<h1>'+h(title)+'</h1>'
                     +a(original,t('Abrir en la aplicación','Ireki aplikazioan')+' →')+three+figure+content+'</article>')
            intro=' '.join(intro.split())
            if len(intro)>165:intro=intro[:162].rsplit(' ',1)[0]+'…'
            html=frame(lang,key,title,intro,content,image,family=kind)
            if kind=='walks':
                html=html.replace('</head>','<script defer src="/route-return.js"></script>\n</head>')
            put(path,social(html,lang,path,title,intro,'Article' if kind in ('stories','events') else 'WebPage',image))
        pictures={p['id']:p for p in json.loads(read('city/photos.json'))['photos']}
        app='/?lang='+lang
        for story in album:
            paths={l:'/istorioak/'+story['id']+'-'+l for l in LANGS}
            if not eu:pairs.append(paths)
            path=paths[lang]
            title=story['title'][lang]
            library['stories'].append((path,title))
            html=file(path).read_text()
            meta=Document(html)
            image=meta.select('meta',property='og:image')[0]['content'].removeprefix(ORIGIN+'/')
            if image not in approved:
                html=re.sub(r'<meta property="og:image"[^>]*>','',html)
                image=''
            html=re.sub(r'<link rel="alternate"[^>]*>','',html)
            links=''.join(f'<link rel="alternate" hreflang="{l}" href="{ORIGIN}{url}">' for l,url in paths.items())
            links+=f'<link rel="canonical" href="{ORIGIN}{path}"><meta property="og:url" content="{ORIGIN}{path}">'
            html=html.replace('</head>',links+'</head>')
            put(path,social(html,lang,path,title,meta.select('meta',name='description')[0]['content'],'Article',image))
        for s in stories:
            key=s['id']
            body=para(s['lead'][lang])+para(s['body'][lang])
            if s.get('end'):
                for e in events:
                    if e['story']==key and e['key']!='estreno':
                        body+='<h2>'+a(page('events',lang,e['key']),e['title'][lang])+'</h2>'+para(e['body'][lang])
                body+=para(s['end'][lang])
            for i,section in enumerate(s.get('sections',[])):
                body+=('<h2>'+h(section[lang])+'</h2>' if i in (0,3,6) else para(section[lang]))
            body+=''.join(reading.figure(p,lang) for p in s.get('gallery',[]))
            body+='<aside>'+para(s['look'][lang])+'</aside>'+reading.originals(s,lang)
            if s.get('reading'):
                block=s['reading']
                body+='<h2>'+h(block['title'][lang])+'</h2>'+para(block['text'][lang])
            if s.get('further') and s['further']['id']!=s['place']:
                body+=para(t('Para comparar','Alderatzeko'))+a(page('records',lang,s['further']['id']),s['further']['name'][lang])
            if s['place'] in records:
                body+=a(page('records',lang,s['place']),records[s['place']]['name'][lang])
            body+=sources([(u,urlsplit(u).hostname) for u in s['links']],lang)
            if s.get('citation'): body+=para(s['citation'])
            make('stories',key,s['title'][lang],s['lead'][lang],body,app+'#kaleak/'+key,s.get('photo'),s.get('view'))
        for event in events:
            key=event['key']
            date=event['day']
            body=f'<p class="era"><time datetime="{date}">{date}</time></p>'+para(event['body'][lang])
            label=event['name']
            if event.get('printed'):
                label+=' · '+event['printed']+' · '+t('p. '+str(event['page']),str(event['page'])+'. or.')
            refs=[(event['url'],label)]
            if event.get('second'):refs.append((event['second'],urlsplit(event['second']).hostname))
            body+=sources(refs,lang)
            if key in ('ajuria','aranza'):
                body+='<p>'+a(page('memory',lang)+'#arados',t('Los arados, la trilladora y las fábricas','Goldeak, gari-jotzeko makina eta fabrikak')+' →')+'</p>'
            view=None
            if event.get('record'):
                r=records[event['record']]
                body+='<p>'+a(page('records',lang,r['id']),r['name'][lang]+' →')+'</p>'
                if event.get('year'):
                    year=event['year']
                    url=f'/atlas-02?lang={lang}&place={r["id"]}&left={year}&right=2025&compare=1'
                    body+='<p>'+a(url,t('Comparar en el atlas','Alderatu atlasean')+' · '+year+' / 2025')+'</p>'
                    # A map tile is not a photograph of the event.
                    view=next((p for p in r.get('gallery',[]) if p.get('source')==event['url']),None)
            make('events',key,event['title'][lang],event['body'][lang],body,app+'&dia='+key+'#egunez',view=view)
        for c in book['chapters']:
            if c['status']=='available':
                make('notebooks',c['id'],c['title'][lang],c['summary'][lang],notebook(book,c,lang,main,records),app+c['href'])
        for w in walks:
            from build_digital_visit import ref
            offline_urls=[page('walks',lang,w['id']),'/tokens.css','/records.css','/evidence.js','/global-search.js']
            body='<ol>'
            for i, stop in enumerate(w['stops'],1):
                key=stop[0]
                anchor=f'parada-{i}'
                stop_url=page('records',lang,key)
                offline_urls.append(stop_url)
                body+=f'<li id="{anchor}">'+a(ref(stop_url,w['id'],anchor),records[key]['name'][lang])+para(stop[1+eu])+'</li>'
            body+='</ol>'
            stops_n=len(w['stops'])
            idle_label=t(f'Guardar este paseo sin conexión ({stops_n} paradas)',f'Gorde ibilaldi hau konexiorik gabe ({stops_n} geldialdi)')
            saved_label=t(f'Paseo guardado sin conexión ({stops_n} paradas) ✓',f'Ibilaldia gordeta konexiorik gabe ({stops_n} geldialdi) ✓')
            offline_desc=t('Descarga esta ruta y todas sus fichas en tu móvil para consultarla caminando por la calle sin gastar datos.',
                           'Deskargatu ibilbide hau eta haren fitxa guztiak mugikorrean, kalean zehar daturik gastatu gabe kontsultatzeko.')
            offline_card=(
                f'<section class="gt-offline-card" aria-label="{h(t("Modo sin conexión","Konexiorik gabeko modua"))}">'
                f'<p>{h(offline_desc)}</p>'
                f'<button type="button" class="gt-offline-btn" data-offline-walk aria-pressed="false" '
                f'data-offline-urls="{h(json.dumps(offline_urls))}" '
                f'data-idle-label="{h(idle_label)}" data-saved-label="{h(saved_label)}">{h(idle_label)}</button>'
                f'<span class="gt-offline-status" role="status" aria-live="polite"></span>'
                f'</section>'
            )
            make('walks',w['id'],w['name'][lang],w['stops'][0][1+eu],offline_card+body,
                 '/atlas-02?lang='+lang+'&walk='+w['id']+'&place='+w['stops'][0][0],w['cover'])
        for name,localities in councils.items():
            slug=re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode().lower()).strip('-')
            body=''
            for local,uid,es,basque in localities:
                if len(localities)>1:body+='<h2>'+h(local)+'</h2>'
                label=t('Ficha municipal','Udal fitxa')
                body+=para(t(es,basque))+a('https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma='+lang+'&uid='+uid,label+' · '+local)
            make('councils',slug,name,name+' · '+localities[0][2+eu],body,app+'#rural/'+localities[0][1])
        for kind,titles in LABELS.items():
            title=titles[eu]
            links=library[kind]
            expected=story_total if kind=='stories' else COUNTS[kind]
            if len(links)!=expected:raise ValueError(kind)
            if not eu:pairs.append({l:page(kind,l) for l in LANGS})
            path=page(kind,lang)
            intro=title+' · '+str(len(links))+' · Gasteiztoria'
            body='<h1>'+title+'</h1><ul class="directory">'+''.join('<li>'+a(url,label)+'</li>' for url,label in links)+'</ul>'
            if kind=='stories':
                body=body.replace('</h1>','</h1>'+discovery.shell('story',lang))
            put(path,social(frame(lang,'',title,intro,body,family=kind),lang,path,title,intro,'CollectionPage'))

    from build_digital_visit import generate
    pairs.append(generate(out,records,walks,social))

    import memory_pages
    pairs.extend(memory_pages.publish(out,records,put,social))
    from build_timeline import timeline
    pairs.append(ROUTES['timeline'])
    for lang in LANGS:
        title,intro,body=timeline(out,lang,stories,album,events,manifest)
        path=page('timeline',lang)
        html=frame(lang,'',title,intro,body,family='timeline')
        html=html.replace('</head>','<script defer src="/chronology.js"></script></head>')
        put(path,social(html,lang,path,title,intro,'CollectionPage'))

    # Native links work without JS and do not change the hash readers, saved
    # positions, completed notebooks or walk navigation.
    indexes=''
    for lang in LANGS:
        links=[a(page(kind,lang),labels[lang=='eu']) for kind,labels in LABELS.items()]
        indexes+=f'<div class="directory-{lang}" lang="{lang}">' + ' '.join(links)+'</div>'
    if main.count('<!-- collection indexes -->')!=1: raise ValueError('Review footer')
    main=main.replace('<!-- collection indexes -->',indexes)
    # Keep saved walks. Request matching JS/data even on a returning PWA visit.
    def version_assets(html):
        for name in ('egunez-data.js','egunez.js','atlas-search.js','place-search.js','discover.js'):
            html=html.replace(name+'"',name+'?v=20261223"')
        return html
    (out/'index.html').write_text(version_assets(main))
    atlas_file=out/'atlas-02.html'
    atlas_file.write_text(version_assets(atlas_file.read_text()).replace('?v=310', '?v=310-20261223'))

    namespace='http://www.sitemaps.org/schemas/sitemap/0.9'
    xhtml='http://www.w3.org/1999/xhtml'
    ET.register_namespace('',namespace)
    ET.register_namespace('xhtml',xhtml)
    root=ET.Element('{'+namespace+'}urlset')
    locations=set()
    for pair in pairs:
        for lang,path in pair.items():
            if path in locations or not file(path).is_file() or '?' in path or '#' in path: raise ValueError(path)
            locations.add(path)
            source=file(path).read_text()
            html=Document(source)
            if not html.select('html',lang=lang) or not html.select('h1'):raise ValueError(path)
            canonical,=html.select('link',rel='canonical')
            if canonical['href']!=ORIGIN+path:raise ValueError('Canonical '+path)
            if path not in (page('records',lang),) and not path.startswith(page('records',lang)+'/'):
                if not html.select('script',type='application/ld+json') or 'TODO:' in source:raise ValueError(path)
            url=ET.SubElement(root,'{'+namespace+'}url')
            ET.SubElement(url,'{'+namespace+'}loc').text=ORIGIN+path
            for l,other in pair.items():
                hreflang,=html.select('link',rel='alternate',hreflang=l)
                if hreflang['href']!=ORIGIN+other:raise ValueError('Alternate '+path)
                ET.SubElement(url,'{'+xhtml+'}link',rel='alternate',hreflang=l,href=ORIGIN+other)
    ET.ElementTree(root).write(out/'sitemap.xml',encoding='utf-8',xml_declaration=True)
    manifest['collectionPages']=dict(newEntriesPerLanguage={**COUNTS, "stories":len(stories)},illustratedExisting=len(album),
        indexesPerLanguage=len(LABELS),sitemapURLs=len(locations),walkStops=sum(len(w['stops']) for w in walks),
        villages=len(villages),digitalVisitStops=5)
    (out/'origen-publicacion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print('Published routes',manifest['collectionPages'])


if __name__=='__main__':
    publish(Path('site-output'))
