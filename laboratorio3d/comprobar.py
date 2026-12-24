from medidas import *
import json
ROOT=Path(__file__).resolve().parents[1]
# Los datos PERI se leen directamente del repositorio.
rows={r['ref']:r for r in csv.DictReader(open(OUT/'auditoria.csv'))}
def match(geo):
    city=json.load(open(ROOT/'mundo3d/web/data/city.json'))
    photos={name for z in (ROOT/'mundo3d/packs').glob('periPhotos*.pack')for name in ZipFile(z).namelist()}
    X,Y=city['origin']
    street={b['i']:sh.Polygon([(X+x,Y-z) for x,z in b['p']])for b in city['B']}
    tree=sh.STRtree([b['geom'] for b in geo])
    readings=[]
    for u in city['U']:
        if not (u.get('i')in street and u['s']!='revisar' and u['d'][2]):continue
        p=street[u['i']]
        if not p.is_valid:p=p.buffer(0)
        for k in tree.query(p):
            e=geo[k];g=e['geom']
            iou=p.intersection(g).area/p.union(g).area
            if iou>.63 and 'periPhotos/'+str(u['id'])+'.webp' in photos:
                readings.append((e['ref'],u['id'],u['a'],u['d'][2],round(iou,2),e['anio'],e['plantas'],round(g.centroid.x),round(g.centroid.y),rows[e['ref']]['h'],rows[e['ref']]['disp']))
    return readings
if __name__=='__main__':
    geo=list(buildings())
    data=match(geo)

    pool=sorted([r for r in data if r[4]>=.9 and 0<r[5]<=2005 and 2<r[6]<9],key=lambda r:r[8])
    seen=set()
    for name,offset in [('muestra',.5),('reserva',.1)]:
        chosen=[]
        for k in range(20):
            i=round((k+offset)*len(pool)/20)
            while pool[i][0] in seen:i+=1
            r=pool[i]
            seen.add(r[0]);chosen.append(r)
        print(name,len(pool))
        (OUT/(name+'.json')).write_text(json.dumps(chosen))
