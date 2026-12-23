"""Add an opt-in stage player to the existing Atlas, with its own 2025 reference."""
import json
import shutil
from pathlib import Path
from build_records import ROUTES


def publish(out):
    def data(name):return json.loads((out/name).read_text())
    phases=data('city/history-layers.json')['phases']
    assets={m['path']:m for m in data('origen-publicacion.json')['cartography']['files']}
    base=assets['city/2025.webp']
    for path in [base['path']]+[f'city/detail/2025/{i}-{j}.webp' for i in range(5) for j in range(5)]:
        if (not (out/path).is_file() or assets[path]['license']!='CC BY 3.0'
                or assets[path]['credit']!=base['credit'] or assets[path]['year']!='2025'):
            raise ValueError('Review reference '+path)
    if [p['id'] for p in phases]!=['origenes','medieval','neoclasica','ensanche','industrial','reciente']:
        raise ValueError('Review period sequence')
    settings=dict(ids=[p['id'] for p in phases],timeline=ROUTES['timeline'],
                  credit=base['credit'],source=base['source'],license=base['license'])
    src=Path(__file__).parent
    shutil.copyfile(src/'evolution.css',out/'evolution.css')
    js=(src/'evolution.js').read_text().replace('/*EDITION*/',json.dumps(settings,ensure_ascii=False))
    (out/'evolution.js').write_text(js)
    atlas=out/'atlas-02.html'
    html=atlas.read_text()
    for mark,replacement in [
        ('<link rel="stylesheet" href="atlas-ui.css">','<link rel="stylesheet" href="atlas-ui.css?v=20261223-2"><link rel="stylesheet" href="/evolution.css">'),
        ("document.documentElement.lang=lang;", """document.documentElement.lang=lang;
const evolution=params.get('evolution');
if(evolution){
 for(const key of ['compare','place','walk','revision','q','v','view'])params.delete(key);
 params.set('right','2025');params.set('pins','0');params.set('layer','off');
 $('hd').checked=false;
}"""),
        ("if(sharedCamera)q.set('v',params.get('v'));","""if(evolution)q.set('evolution',ready?theme:evolution);
 if(sharedCamera)q.set('v',params.get('v'));"""),
        ('</script></body></html>','</script><script src="/evolution.js"></script></body></html>')]:
        if html.count(mark)!=1:raise ValueError('Atlas changed '+mark)
        html=html.replace(mark,replacement)
    atlas.write_text(html)


if __name__=='__main__':
    publish(Path('site-output'))
