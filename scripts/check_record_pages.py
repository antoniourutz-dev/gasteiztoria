"""Check the HTML as received by a client with scripting disabled."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import json
from build_records import BASE, ORIGIN


class Document(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.nodes = []
        self.feed(raw)
        self.close()

    def select(self, tag, **where):
        return [attrs for name,attrs in self.nodes if name==tag and
                all(attrs.get(k)==v for k,v in where.items())]

    def handle_starttag(self, tag, attrs):
        self.nodes.append((tag, dict(attrs)))


def check(out):
    atlas = json.loads((out/'city/history-layers.json').read_text())
    records = {r['id']:r for p in atlas['phases'] for r in p['features']}
    manifest = json.loads((out/'origen-publicacion.json').read_text())
    assert manifest['recordPages']['pages']==2*len(records)
    for lang,path in BASE.items():
        folder=out/path.lstrip('/')
        assert {p.stem for p in folder.glob('*.html')}==set(records)
        index = Document(folder.with_suffix('.html').read_text())
        linked = [a['href'] for a in index.select('a') if a['href'].startswith(path+'/')]
        assert sorted(linked)==sorted(path+'/'+slug for slug in records)
        for slug,row in records.items():
            html = (folder/(slug+'.html')).read_text()
            doc = Document(html)
            assert doc.select('html',lang=lang) and len(doc.select('h1'))==1,slug
            assert '<h1>'+escape(row['name'][lang])+'</h1>' in html,slug
            assert '<title>'+escape(row['name'][lang])+' · Gasteiztoria</title>' in html,slug
            assert doc.select('meta',name='description')[0]['content'].strip(),slug
            canonical, = doc.select('link',rel='canonical')
            assert canonical['href']==ORIGIN+path+'/'+slug,slug
            for code,prefix in BASE.items():
                alternate, = doc.select('link',rel='alternate',hreflang=code)
                assert alternate['href']==ORIGIN+prefix+'/'+slug,slug
            assert all('<p>'+escape(p)+'</p>' in html for p in row['history'][lang]),slug
            assert doc.select('a',href=atlas['sources'][row['source']][0]),slug
            assert doc.select('a',href=BASE['eu' if lang=='es' else 'es']+'/'+slug),slug
            assert 'sourceMappingURL' not in html and 'service_role' not in html
        print(lang,len(records),'static records validated')


if __name__=='__main__':
    check(Path('site-output'))
