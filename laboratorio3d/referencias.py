"""Extraer el catálogo histórico ya traducido, sin ejecutar el código del atlas."""
import json,re,sys
from pathlib import Path
src=Path(sys.argv[1]).parent
decoder=json.JSONDecoder()
def read(file,marker):
    return decoder.raw_decode((src/file).read_text().split(marker,1)[1])[0]
data=read('3d-data-v1.js','const G=')['S']
eu=read('3d-assets/i18n-v1.js','window.G3D_I18N=')['sourcesEu']
extra=(src/'3d.html').read_text().split('Object.assign(G.S,{',1)[1].split('});',1)[0]
for k,url,title in re.findall(r"(\w+):\['([^']+)','([^']+)'\]",extra):
    data[k]=[url,title]
assert len(data)>=21
rows=[]
for k,(url,title) in data.items():
    if url.startswith('/'):url='https://gasteiztoria.vercel.app'+url
    assert url.startswith(('https://','http://')) and '"' not in url,url
    rows.append([url,title,eu.get(k,title)])
Path(sys.argv[2],'referencias.json').write_text(json.dumps(rows,ensure_ascii=False))
