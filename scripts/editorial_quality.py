"""Editorial gate for one reconstructed edition. All counts exclude credits and headings."""
import json,sys
from pathlib import Path

def measure(root):
    root=Path(root)
    read=lambda name:json.loads((root/name).read_text())
    layers=read('dist/city/history-layers.json')
    places={f['id']:f for p in layers['phases'] for f in p['features']}
    rows=[]
    def add(kind,key,limit,*pairs):
        counts=[]
        for lang in ('es','eu'):
            parts=[x[lang] for x in pairs]
            counts.append(sum(len((' '.join(v) if isinstance(v,list) else v).split()) for v in parts))
        rows.append((kind,key,*counts,limit))
    for f in places.values():add('place',f['id'],150,f.get('history',{'es':'','eu':''}))
    for f in read('editorial/memory.json'):add('memory',f.get('place') or f['atlasId'],100,f['text'])
    for f in read('editorial/stories.json'):add('illustrated',f['id'],150,*(f[k] for k in ('lead','first','second','detail')))
    for f in read('consumer-inputs.json')['events']:add('event',f['key'],65,f['body'])
    for kind in ('ehun','series','kaleak'):
        it=iter((root/'editorial'/(kind+'.txt')).read_text().splitlines())
        def pair(v,n):return {'es':v[n],'eu':v[n+1]}
        for line in it:
            if line.startswith('#'):continue
            v=line.split('|')
            if kind=='ehun':
                add(kind,v[0],150,pair(v,4),places[v[0]]['desc'],pair(v,6))
            elif kind=='series':add(kind,v[0],150,*(pair(v,n) for n in (5,7,9)))
            else:
                next(it)
                add(kind,v[0],150,*(pair(next(it).split('|'),0) for i in range(3)))
    if len({r[:2] for r in rows})!=len(rows):raise ValueError('Duplicate catalog key')
    return rows

def pending(root):
    return [r for r in measure(root) if min(r[2:4])<r[4]]

if __name__=='__main__':
    missing=pending(sys.argv[1])
    print(json.dumps(missing,ensure_ascii=False,indent=2))
    sys.exit(bool(missing))
