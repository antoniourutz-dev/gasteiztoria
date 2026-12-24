"""Trazas contemporáneas. Atribución y redistribución ODbL 1.0, © OpenStreetMap contributors.
Se mantienen separadas del catastro. Python 3.12 en el directorio de trabajo de las fuentes.
"""
from fuentes import RAW,districts,xml,pyproj,sh,json
from shapely.ops import linemerge
wgs=pyproj.Transformer.from_crs(4326,25830,always_xy=True).transform
mask=sh.union_all(list(districts().values()))
seen=set();roads=[];rails=[];path=[]
sizes=dict(primary=8,secondary=7,tertiary=6,residential=5,unclassified=5,service=3,living_street=4,pedestrian=4,steps=2,footway=1.6)
def coords(geom):
    return [[round(x-526750,1),round(4743800-y,1)] for x,y in geom.simplify(.65).coords]
for name in ['osm1.xml','osm2.xml']:
    root=xml.parse(RAW/name)
    pts={n.get('id'):wgs(float(n.get('lon')),float(n.get('lat'))) for n in root.findall('node')}
    for w in root.findall('way'):
        key=w.get('id')
        if key in seen:continue
        seen.add(key)
        t={a.get('k'):a.get('v')for a in w.findall('tag')}
        rail=t.get('railway')=='tram'
        width=sizes.get(t.get('highway'))
        if not rail and (not width or t.get('footway')in ('sidewalk','crossing')):continue
        if t.get('area')=='yes' or t.get('tunnel')=='yes' or t.get('layer','0').startswith('-'):continue
        line=sh.LineString([pts[q.get('ref')]for q in w.findall('nd')])
        shape=mask.intersection(line)
        for seg in getattr(shape,'geoms',[shape]):
            if seg.length<2 or seg.geom_type!='LineString':continue
            if rail:
                rails.append(coords(seg))
                if line.coords[0][0]<line.coords[-1][0]:path.append(seg)
            else:roads.append([width,coords(seg)])
longest=max(sh.get_parts(linemerge(path)),key=lambda g:g.length)
print(len(roads),len(rails),longest.length)
open('calles.json','w').write(json.dumps(dict(vias=roads,rieles=rails,ruta=coords(longest),credito='© OpenStreetMap contributors · ODbL 1.0'),separators=(',',':'),ensure_ascii=False))
