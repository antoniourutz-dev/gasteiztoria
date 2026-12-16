"""Read a pinned release of public calendar entries from Oposik. Never fall back on failure."""
import json,re,time
from datetime import date
from pathlib import Path
from editorial_quality import minimum
from urllib.request import Request,HTTPRedirectHandler,build_opener
from urllib.parse import urlsplit

VERSION='calendar-20261215-01'
KEYS=set('memoria martxoak arriaga kalea alboka francia lakua aerodromo juderia estreno gran samaniego batalla tranvia verde premio relevo'.split())
URL='https://gmwgwttwzkgyljevddul.supabase.co/rest/v1/rpc/gasteiz_calendar_release'
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None

def fetch(resource="gasteiz_calendar_release",version=VERSION):
    if resource not in {"gasteiz_photo_references","gasteiz_calendar_release","gasteiz_publication_patch"}:raise ValueError("Unknown reader")
    # The browser's existing publishable identifier is sufficient. No service key.
    client=Path('dist/atlas-catalog.js').read_text()
    public_id=re.search(r"const apiKey='(sb_publishable_[A-Za-z0-9_-]+)'",client)
    if not public_id:raise ValueError('Missing public project configuration')
    req=Request(URL.rsplit('/',1)[0]+'/'+resource,data=json.dumps({'version_id':version}).encode(),
                headers={'content-type':'application/json','apikey':public_id[1]})
    for i in range(3):
        try:
            with build_opener(NoRedirect).open(req,timeout=12) as r:
                if r.status!=200:raise ValueError('Calendar unavailable')
                return json.loads(r.read(250000))
        except Exception:
            if i==2:raise RuntimeError('Oposik release unavailable') from None
            time.sleep(1+i)

def apply_release(out,rows):
    if len(rows)!=len(KEYS) or {r['key'] for r in rows}!=KEYS:raise ValueError('Wrong event release')
    p=out/'egunez-data.js'
    intro,data=p.read_text().split('=',1)
    catalog=json.loads(data.strip().rstrip(';'))
    by_key={r['key']:i for i,r in enumerate(catalog)}
    if len(catalog)!=len(by_key) or not KEYS<=by_key.keys():raise ValueError('Invalid calendar')
    for r in rows:
        if set(r)!={'key','day','topic','story','title','body','name','url'}:raise ValueError('Unexpected field')
        prev=catalog[by_key[r['key']]]
        if prev.get('printed') or prev.get('image'):raise ValueError('Separate clipping review required')
        if any(prev[k]!=r[k] for k in ('key','day','topic','story')):raise ValueError('Changed historical relationship')
        if date.fromisoformat(r['day']).isoformat()!=r['day']:raise ValueError('Invalid day')
        link=urlsplit(r['url'])
        if link.scheme!='https' or link.netloc not in {'www.boe.es','www.euskaltzaindia.eus',
          'www.vitoria-gasteiz.org','blogs.vitoria-gasteiz.org','www.eusko-ikaskuntza.eus','www.euskadi.eus'}:
            raise ValueError('Review source origin')
        for field in ('title','body'):
            if set(r[field])!={'es','eu'}:raise ValueError('Incomplete translation')
            for lang, txt in r[field].items():
                if not txt.strip() or any(sign in txt for sign in '<>') or field=='body' and len(txt.split())<minimum(65, lang):
                    raise ValueError('Editorial review required')
        catalog[by_key[r['key']]]=dict(r,release=VERSION)
    p.write_text(intro+'= '+json.dumps(catalog,ensure_ascii=False,indent=2)+';\n')
    print('Oposik',VERSION,len(rows),'entries from approved edition')

if __name__=='__main__':
    apply_release(Path('site-output'),fetch())
