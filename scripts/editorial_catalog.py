"""Extract the catalog into normalized, immutable draft editions. Run from the repository root."""
from pathlib import Path
import hashlib, json, math, re, subprocess, collections, sys
from psycopg.types.json import Jsonb
from psycopg import sql
from build_egunez import articles

def encode(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',',':')).encode()

def digest(obj):
    return hashlib.sha256(encode(obj)).hexdigest()

def load(path):
    return json.loads(Path(path).read_text())

def literal(file, name):
    # Read only the named array in a trusted distribution template.
    text = Path('dist/'+file+'.js').read_text()
    value = re.search(r'const '+name+r'\s*=\s*(\[.*?\]);',text,re.S).group(1)
    code = "const vm=require('node:vm');console.log(JSON.stringify(vm.runInNewContext(require('fs').readFileSync(0,'utf8'),{}, {timeout:1500})))"
    return json.loads(subprocess.check_output(['node','-e',code],input=value.encode()))

def coords(xy):
    x,y = xy
    return (math.degrees((x*12690.421950433-303568.25139325694)/6378137),
            math.degrees(math.atan(math.sinh((5295561.814012188-y*12327.838466134)/6378137))))

class Catalog:
    def __init__(self):
        self.data = collections.defaultdict(dict)
        self.translations, self.links, self.media = [], [], []

    def add(self,kind,key,record):
        if not key or key in self.data[kind]:
            raise ValueError((kind,key))
        def split(v,path=()):
            if isinstance(v,dict):
                if set(v)=={'es','eu'} and all(isinstance(s,str) for s in v.values()):
                    for lang in ['es','eu']:
                        self.translations.append((kind,key,json.dumps(path),lang,v[lang]))
                    return {'es':None,'eu':None}
                return {k:split(x,path+(k,)) for k,x in v.items()}
            if isinstance(v,list):
                return [split(x,path+(i,)) for i,x in enumerate(v)]
            return v
        self.data[kind][key]=split(record)

    def link(self,k,id,field,t,target,i=0):
        self.links.append((k,id,field,i,t,target))

    def extract(self):
        add,link=self.add,self.link
        city='dist/city/'
        h=load(city+'history-layers.json')
        for id,(url,name,*rest) in h['sources'].items():
            add('source',id,dict(url=url,name=name,extra=rest))
        for g in h['phases']:
            features=g.pop('features')
            add('phase',g['id'],g)
            for i,f in enumerate(features):
                id=f['id']
                add('place',id,f)
                link('phase',g['id'],'features','place',id,i)
                for j,source in enumerate([f.get('source'),f.get('source2'),*f.get('moreSources',[])]):
                    if source:link('place',id,'sources','source',source,j)
        photo=load(city+'photos.json')
        for key,name in photo['areas'].items():add('zone',key,dict(name=name))
        for p in photo['photos']:
            add('photo',p['id'],p)
            if p['group'] in photo['areas']:link('photo',p['id'],'zone','zone',p['group'])
        for place,ids in photo['featurePhotos'].items():
            for i,id in enumerate(ids):link('place',place,'photos','photo',id,i)
        for f in load('dist/murals.json'):add('mural',f['id'],f)
        for f in load('dist/neighborhoods.json'):add('district',f['key'],f)
        def location(k,id,p,i=0):
            if p.startswith('foto/'):link(k,id,'photograph','photo',p[5:],i)
            elif p.startswith('barrio/'):link(k,id,'district','boundary',p[7:],i)
            else:link(k,id,'location','place',p,i)
        for p in load(city+'barrios.json'):add('boundary',p[1],dict(name=dict(es=p[1],eu=p[0]),shape=p[2:]))
        for p in load(city+'places.json'):
            add('street',digest(p)[:24],dict(name=dict(eu=p[0],es=p[1]),anchor=p[2:4],style=p[4:]))
        for f in load(city+'street-history.json'):add('street_name',f['id'],f)
        for k,f in load(city+'cathedral-stories.json').items():add('comparison',k,f)
        add('route','trenico',load(city+'trenico.json'))
        osm=load(city+'osm-centro.json')
        for name,table in [('buildings','building'),('roads','road'),('points','poi')]:
            for x in osm.pop(name):
                key=digest(x)
                if key in self.data[table]:key+='-'+str(len(self.data[table]))
                add(table,key,dict(geometry=x))
        add('geodata','osm',osm)
        for r in load('editorial/memory.json'):
            key=r.get('place') or r['atlasId']
            add('memory',key,r)
            if r.get('place'):location('memory',key,key)
        for r in load('editorial/stories.json'):
            id=r['id']
            add('story',id,dict(series='illustrated',**r))
            for i,v in enumerate(r['places']):location('story',id,v,i)
            for i,v in enumerate(r['photos']):
                if v in self.data['photo']:link('story',id,'photos','photo',v,i)
            link('story',id,'related','story',r['related'])
        parallel={'judimendi','pilota','vesa','geltokia','abastos','autobusa','casino'}
        for name in ['ehun','series','kaleak']:
            it=iter(Path('editorial/'+name+'.txt').read_text().splitlines())
            for line in it:
                v=line.split('|')
                if line.startswith('#'):
                    g=v[0][1:]
                    add('collection',g,dict(title=dict(es=v[1],eu=v[2]),series=name))
                    continue
                row=dict(series=name,collection=g)
                if name=='kaleak':
                    id='street/'+v[0]
                    row.update(photo=v[1],place=v[2],name=dict(es=v[3],eu=v[4]),alias=v[0] in parallel)
                    link('story',id,'photos','photo',v[1])
                    if v[2]!='-':location('story',id,v[2])
                    for field in ('title','lead','body','look'):
                        a,b=next(it).split('|')
                        row[field]=dict(es=a,eu=b)
                    if v[0]=='espetxea':
                        row['sections']=[dict(zip(('es','eu'),l.split('|'))) for l in Path('editorial/garayo.txt').read_text().splitlines()]
                else:
                    id='vg-'+v[0]
                    extra=name=='series'
                    row.update(place=v[int(extra)],year=v[1+int(extra)])
                    location('story',id,row['place'])
                    fields=('title','lead','body','end') if extra else ('title','lead','end')
                    for i,field in enumerate(fields):
                        n=2+int(extra)+2*i
                        row[field]=dict(es=v[n],eu=v[n+1])
                    if extra:row.update(citation=v[11],urls=v[12:])
                add('story',id,row)
                link('story',id,'collection','collection',g)
        for e in articles():
            id=e['key']
            story=e['story']
            if story not in self.data['story']:story='street/'+story
            link('event',id,'reading','story',story)
            if id in ('juderia','verde'):location('event',id,'juderia' if id=='juderia' else 'capital-verde')
            add('event',id,e)
            if e.get('image'):
                add('clipping',id,{k:e[k] for k in ('image','printed','page','name','url')})
                link('event',id,'publication','clipping',id)
        c=load('dist/cuadernos.json')
        for n in c.pop('chapters'):add('notebook',n['id'],n)
        for x in c['route'].pop('stops'):add('notebook_stop',x['id'],x)
        for key,v in c.items():add('notebook_section',key,dict(value=v))
        for w in literal('walks','walks'):
            id=w['id']
            stops=w.pop('stops')
            add('walk',id,w)
            link('walk',id,'cover','photo',w['cover'])
            for i,(place,es,eu) in enumerate(stops):
                key=id+'/'+place
                add('walk_stop',key,dict(text=dict(es=es,eu=eu)))
                link('walk',id,'stop','walk_stop',key,i)
                location('walk_stop',key,place)
        for name,uid,es,eu in literal('rural','places'):
            council='Artatza-Foronda · Legarda · Mandojana' if name in ('Artatza-Foronda','Legarda','Mandojana') else name
            if council not in self.data['council']:add('council',council,dict(name=council))
            add('locality',name,dict(uid=uid,description=dict(es=es,eu=eu)))
            link('locality',name,'council','council',council)
        for id,a,b,c,d in literal('ehun','questions'):
            add('curiosity',id,dict(question=dict(es=a,eu=b),answer=dict(es=c,eu=d)))
            link('curiosity',id,'story','story',id if id in self.data['story'] else 'street/'+id)
        for id,date,name,a,b,issues in literal('ehun','press'):
            add('press',id,dict(date=date,name=name,title=dict(es=a,eu=b),issues=issues))
            link('press',id,'story','story',id if id in self.data['story'] else 'street/'+id)
        for r in literal('visits','stops'):add('trip',r['id'],r)
        for r in literal('accessions','accessions'):add('exhibition',r['image'],r)
        for k,id,field,i,t,target in self.links:
            if target not in self.data[t]:raise ValueError((k,id,field,t,target))
        for path in sorted(Path('dist').rglob('*')):
            if path.suffix not in {'.webp','.jpg','.png','.jpeg'}:continue
            rel=path.relative_to('dist').as_posix()
            sha=hashlib.sha256(path.read_bytes()).hexdigest()
            author=ref=license=url=None
            bucket='gasteiz-cartography'
            if rel.startswith('city/photos/'):
                p=next(p for p in photo['photos'] if p['id']==path.stem)
                bucket='gasteiz-photos'
                author,ref,license,url=p['author'],p['ref'],'CC BY-NC-SA 4.0','https://photo.araba.eus/s/photoaraba/item/'+str(p['archive'])
            elif rel.startswith('hemeroteka/') or rel=='cronica-1880.jpg':
                bucket='gasteiz-press'
                clip=next(c for c in self.data['clipping'].values() if c['image']==rel)
                author,ref,url=clip['name'],clip['printed']+' p.'+str(clip['page']),clip['url']
            elif rel=='florida-archivo.webp':
                bucket='gasteiz-photos'
                author,ref,license,url='Lorenzo Elorza','ATHA-BAR-PV-006-064','CC BY 4.0','https://photo.araba.eus/s/photoaraba/item/94268'
            self.media.append((rel,bucket,sha,path.stat().st_size,author,ref,license,url,False))
        return self

    def edition(self):
        return digest([[(k,list(v.items())) for k,v in self.data.items()],self.translations,self.links,self.media])

    def upload(self,db):
        # One transaction for a new edition. Existing editions are compared, never overwritten.
        release=self.edition()
        with db.transaction(), db.cursor() as cur:
            cur.execute('set local search_path=gasteiz_editorial,pg_catalog')
            cur.execute('insert into edition(id) values (%s) on conflict do nothing returning id',(release,))
            if cur.fetchone():
                def copy(table,cols,values):
                    cmd=sql.SQL('copy {} ('+cols+') from stdin').format(sql.Identifier(table))
                    with cur.copy(cmd) as cp:
                        for v in values:cp.write_row((release,*v))
                copy('entity','edition,kind,slug,ordinal',((k,id,i) for k,t in self.data.items() for i,id in enumerate(t)))
                for k,t in self.data.items():
                    def stream():
                        for id,r in t.items():
                            xy=r.get('anchor') if isinstance(r,dict) else None
                            lon,lat=coords(xy) if xy else (None,None)
                            if k=='place' and not (-3<lon<-2 and 42<lat<44):raise ValueError(id)
                            yield id,Jsonb(r),lon,lat,r['day'] if k=='event' else None
                    copy(k,'edition,slug,attributes,longitude,latitude,on_date',stream())
                copy('translation','edition,kind,slug,field,lang,body',self.translations)
                copy('relation','edition,subject_type,subject,predicate,position,target_type,target',self.links)
                copy('media','edition,path,bucket,digest,bytes,author,signature,license,source_url,cleared',self.media)
            for k,items in self.data.items():
                cmd=sql.SQL('select slug,attributes from {} join entity using (edition,kind,slug) where edition=%s order by ordinal').format(sql.Identifier(k))
                if cur.execute(cmd,(release,)).fetchall()!=list(items.items()):raise ValueError(k)
            for q,expected in [
                ('kind,slug,field,lang,body from translation',self.translations),
                ('subject_type,subject,predicate,position,target_type,target from relation',self.links),
                ('path,bucket,digest,bytes,author,signature,license,source_url,cleared from media',self.media)]:
                if sorted(cur.execute('select '+q+' where edition=%s',(release,)).fetchall())!=sorted(expected):
                    raise ValueError(q)
        return release

def unpack(r,fields):
    for path,lang,value in fields or []:
        node=r
        for key in json.loads(path):node=node[key]
        node[lang]=value
    return r

def build_place_snapshot(db,release):
    # The generated JSON is a build output. There is no fallback to a local editorial source.
    data=collections.defaultdict(dict)
    with db.cursor() as c:
        for k,id,attrs,texts,links in c.execute(
                'select kind,slug,attributes,translations,links from gasteiz_editorial.published(%s) order by kind,ordinal',(release,)):
            if k in ('phase','place','source'):
                data[k][id]=(unpack(attrs,texts),links)
    if not data['place']:raise ValueError('Edition unavailable')
    phases=[]
    for phase,links in data['phase'].values():
        phase['features']=[data['place'][target][0] for field,i,t,target in links if field=='features']
        phases.append(phase)
    return dict(phases=phases,sources={id:[s['url'],s['name'],*s['extra']] for id,(s,_) in data['source'].items()})

def render_sources(db,release,output):
    """Produce disposable build inputs from a published edition without reading local catalog files."""
    data=collections.defaultdict(dict)
    links=collections.defaultdict(list)
    for k,id,ordinal,r,fields,edges in db.execute(
            'select * from gasteiz_editorial.published(%s) order by kind,ordinal',(release,)):
        data[k][id]=unpack(r,fields)
        links[k,id]=edges or []
    if not data['event'] or not data['story']:raise ValueError('No published edition')
    output=Path(output)
    output.mkdir(exist_ok=False)
    def put(name,value):
        p=output/name
        p.parent.mkdir(exist_ok=True,parents=True)
        p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
    put('dist/city/history-layers.json',build_place_snapshot(db,release))
    put('dist/city/photos.json',dict(areas={k:v['name'] for k,v in data['zone'].items()},
        photos=list(data['photo'].values()),
        featurePhotos={k:[v for p,i,t,v in links['place',k] if p=='photos'] for k in data['place']
                       if any(x[0]=='photos' for x in links['place',k])}))
    for k,path in [('mural','dist/murals'),('district','dist/neighborhoods'),('memory','editorial/memory'),('street_name','dist/city/street-history')]:
        put(path+'.json',list(data[k].values()))
    put('dist/city/barrios.json',[[x['name']['eu'],x['name']['es'],*x['shape']] for x in data['boundary'].values()])
    put('dist/city/places.json',[[x['name']['eu'],x['name']['es'],*x['anchor'],*x['style']] for x in data['street'].values()])
    put('dist/city/cathedral-stories.json',data['comparison'])
    put('dist/city/trenico.json',data['route']['trenico'])
    put('dist/city/osm-centro.json',{**data['geodata']['osm'],**{name:[r['geometry'] for r in data[table].values()]
        for name,table in [('buildings','building'),('roads','road'),('points','poi')]}})
    book={k:r['value'] for k,r in data['notebook_section'].items()}
    book['chapters']=list(data['notebook'].values())
    book['route']['stops']=list(data['notebook_stop'].values())
    put('dist/cuadernos.json',book)
    pair=lambda v:[v['es'],v['eu']]
    def plain(name,rows):
        if any(any('|' in str(s) or '\n' in str(s) for s in r) for r in rows):
            raise ValueError('Invalid pipe-delimited fields')
        (output/'editorial'/name).write_text(''.join('|'.join(map(str,r))+'\n' for r in rows))
    put('editorial/stories.json',[{a:b for a,b in v.items() if a!='series'} for v in data['story'].values()
                                   if v['series']=='illustrated'])
    plain('garayo.txt',[pair(r) for r in data['story']['street/espetxea']['sections']])
    for name in ['kaleak','ehun','series']:
        lines=[]
        for g,group in data['collection'].items():
            if group['series']!=name:continue
            lines.append(['#'+g,*pair(group['title'])])
            for id,r in data['story'].items():
                if r.get('collection')!=g:continue
                if name=='kaleak':
                    lines.append([id[7:],r['photo'],r['place'],*pair(r['name'])])
                    lines.extend(pair(r[k]) for k in ('title','lead','body','look'))
                elif name=='series':
                    lines.append([id[3:],r['place'],r['year'],*pair(r['title']),*pair(r['lead']),
                                  *pair(r['body']),*pair(r['end']),r['citation'],*r['urls']])
                else:lines.append([r['place'],r['year'],*pair(r['title']),*pair(r['lead']),*pair(r['end'])])
        plain(name+'.txt',lines)
    plain('egunez.txt',[[e['day'],e['topic'],e['story'],e['key'],*pair(e['title']),*pair(e['body'])] for e in data['event'].values()])
    walks=[]
    for k,v in data['walk'].items():
        stops=[key for p,i,t,key in links['walk',k] if p=='stop']
        walks.append({**v,'stops':[[links['walk_stop',key][0][3],*pair(data['walk_stop'][key]['text'])] for key in stops]})
    put('consumer-inputs.json',dict(events=list(data['event'].values()),walks=walks,visits=list(data['trip'].values()),press=[
        [k,v['date'],v['name'],*pair(v['title']),v['issues']] for k,v in data['press'].items()],
        questions=[[k,*pair(v['question']),*pair(v['answer'])] for k,v in data['curiosity'].items()],
        accessions=list(data['exhibition'].values()),
        rural=[[name,r['uid'],*pair(r['description'])] for name,r in data['locality'].items()]))
    put('media-manifest.json',data['media'])

def compile_inputs(root,media_root):
    """Build pages from an empty, reconstructed catalog and an independent object cache."""
    import shutil
    root=Path(root)
    if (root/'scripts').exists():raise ValueError('Not a fresh export')
    manifest=load(root/'media-manifest.json')
    for path,item in manifest.items():
        parts=Path(path)
        if parts.is_absolute() or '..' in parts.parts or parts.suffix not in ('.webp','.png','.jpg','.jpeg'):
            raise ValueError('Invalid media path')
        obj=Path(media_root)/parts
        if hashlib.sha256(obj.read_bytes()).hexdigest()!=item['digest']:raise ValueError(path)
        out=root/'dist'/parts
        out.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(obj,out)
    (root/'scripts').mkdir()
    (root/'dist/istorioak').mkdir()
    for name in ('egunez','stories','kaleak','ehun'):
        p=Path('scripts/build_'+name+'.py')
        shutil.copyfile(p,root/p)
    # No source or publication fallback to the local calendar.
    (root/'scripts/build_egunez.py').write_text("""from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
def articles():
    return json.loads((root/'consumer-inputs.json').read_text())['events']
if __name__ == '__main__':
    (root/'dist/egunez-data.js').write_text('// Generated by scripts/build_egunez.py\\nconst egunezData = '+json.dumps(articles(),indent=2,ensure_ascii=False)+';\\n')
""")
    # Compile the six arrays from the edition, retaining only the UI template around them.
    values=load(root/'consumer-inputs.json')
    for file,name,key in [('ehun','questions','questions'),('ehun','press','press'),('walks','walks','walks'),('rural','places','rural'),('visits','stops','visits'),('accessions','accessions','accessions')]:
        target=root/'dist'/(file+'.js')
        raw=(target if target.exists() else Path('dist')/target.name).read_text()
        value=json.dumps(values[key],ensure_ascii=True)
        out,n=re.subn(r'const '+name+r'\s*=\s*\[.*?\];',lambda m:'const '+name+'='+value+';',raw,flags=re.S)
        if n!=1:raise ValueError(name)
        target.write_text(out)
    for name in ('egunez','stories','kaleak','ehun'):
        subprocess.run([sys.executable,'scripts/build_'+name+'.py'],check=True,cwd=root)
    if len(list((root/'dist/istorioak').glob('*.html')))!=50:raise ValueError('Story count')
