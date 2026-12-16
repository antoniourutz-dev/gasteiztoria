"""Build the public Desaparecidos collection from one reviewed Oposik revision."""
import hashlib
import json
from pathlib import Path
from editorial_quality import minimum

from build_calendar import fetch
from build_publication import pair, replace_once

VERSION = 'memory-es-eu-01'
# SHA-256 of the reviewed slug -> ordered URLs mapping, including page fragments.
SOURCE_DIGEST = 'c31459d5202a36b6201808ce9d567cf574211535379b887122bf48dcb8da02ee'

OLD_HOME = """      if(entry.source){
        const a = document.createElement('a');
        a.href = entry.source;
        a.textContent = entry.source ? (eu?'Iturria ↗':'Fuente ↗') : (eu?'Ikusi atlasean →':'Situar en el atlas →');
        section.append(a);
      }"""
NEW_HOME = """      const refs = document.createElement('div');
      entry.sources.forEach((url,i)=>{
        const a = document.createElement('a');
        a.href = url;
        a.textContent = memoryCitation(url, i, lang)+' ↗';
        refs.append(a, document.createElement('br'));
      });
      section.append(refs);"""
CITATION = """
function memoryCitation(url, index, lang){
  const domain = new URL(url).hostname.replace(/^www[.]/,'');
  const name = {
    'vitoria-gasteiz.org':lang==='es'?'Ayuntamiento':'Udala',
    'blogs.vitoria-gasteiz.org':lang==='es'?'Prensa municipal':'Udal prentsa',
    'euskadi.eus':lang==='es'?'Gobierno Vasco':'Eusko Jaurlaritza',
    'recordandovitoria.wordpress.com':'Recordando Vitoria',
    'vitoriaenfotos.blogspot.com':'Vitoria en fotos',
    'euskaltzaindia.eus':'Euskaltzaindia',
    'eusko-ikaskuntza.eus':'Eusko Ikaskuntza',
    'photo.araba.eus':'Photo Araba',
    'catedralvitoria.com':'Santa María',
    'catedralvitoria.eus':'Santa María'
  }[domain] || domain;
  const page = new URL(url).hash.split('#page=')[1];
  return (index+1)+'. '+name+(page?' · PDF '+page:'');
}
"""


def publish(out, rows):
    data = out / 'memory.js'
    prefix, raw = data.read_text().split('=', 1)
    items = json.loads(raw.strip().rstrip(';'))
    edits = {r['slug']: r['value'] for r in rows}
    keys = [entry.get('place') or entry['atlasId'] for entry in items]
    if len(items) != 19 or len(rows) != 19 or len(edits) != 19 or set(keys) != set(edits):
        raise ValueError('Unexpected memory release')
    urls = {k: v['sources'] for k, v in edits.items()}
    if hashlib.sha256(json.dumps(urls, sort_keys=True).encode()).hexdigest() != SOURCE_DIGEST:
        raise ValueError('Unreviewed memory references')
    stats = []
    for key, entry in zip(keys, items):
        value = pair(edits[key]['text'])
        scores = {lang: len(value[lang].split()) for lang in ('es', 'eu')}
        if any(n < minimum(100, lang) for lang, n in scores.items()) or value['es'] == value['eu']:
            raise ValueError('Incomplete memory text for ' + key)
        entry.update(text=value, source=urls[key][0], sources=urls[key])
        stats.append(dict(id=key, words=scores, references=len(urls[key])))

    app = out / 'app.js'
    home = replace_once(app.read_text(), OLD_HOME, NEW_HOME)
    atlas = out / 'atlas-02.html'
    code = replace_once(atlas.read_text(), """ if(e.history){
  for(const paragraph""", """ if(e.memory){
  info.append(tag('p',txt(e.memory.text),'historyText'));
  if(e.history && e.note)info.append(tag('small',t('Mapa y fotografía · ','Mapa eta argazkia · ')+txt(e.note),'mapNote'));
 }else if(e.history){
  for(const paragraph""")
    for part in ("'p',txt(!story", "'h3',t('La historia del lugar'"):
        start = "info.append(tag(" + part
        code = replace_once(code, 'if(!e.history)' + start, 'if(!e.history&&!e.memory)' + start)
    code = replace_once(code, """   if(e.memory?.source&&![e.source,e.source2].some(k=>historyData.sources[k]?.[0]===e.memory.source))
    link(t('Fuente documental','Dokumentu iturria'),e.memory.source);""", '')
    related = ' if(!district)rows(districts.filter(d=>inside(e.anchor,d.ring)));'
    code = replace_once(code, related, """ if(e.memory){
  info.append(tag('h3',t('Fuentes','Iturriak')));
  e.memory.sources.forEach((url,i)=>link(memoryCitation(url,i,lang),url));
 }
""" + related)
    # The municipal PDF is also cited outside the memory collection.
    for path in (out / 'city/history-layers.json', out / 'kaleak-data.js'):
        current = urls['plaza-fueros'][-1]
        old = current.replace('/adjuntos/', '/')
        path.write_text(replace_once(path.read_text(), old, current))
    data.write_text(prefix + '= ' + json.dumps(items, ensure_ascii=False, indent=2) + ';\n' + CITATION)
    atlas.write_text(code)
    app.write_text(home)
    manifest = out / 'origen-publicacion.json'
    report = json.loads(manifest.read_text())
    report['memory'] = dict(edition=VERSION, items=stats)
    manifest.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print('Oposik memory:', len(stats), 'bilingual places', sum(s['references'] for s in stats), 'references')


if __name__ == '__main__':
    publish(Path('site-output'), fetch('gasteiz_publication_patch', VERSION))
