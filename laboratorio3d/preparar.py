"""Nivel intermedio. Conserva un registro por cuerpo independiente con codificación métrica en decímetros."""
from medidas import *
import base64,zlib
from arboles import inventory
HERE=Path(__file__).resolve().parent
X,Y=526750,4743800
def plan(g):
    return [[u for x,y in list(r.coords)[:-1] for u in (round((x-X)*10), round((Y-y)*10))]for r in [g.exterior,*g.interiors]]
def axis(g):
    p=list(g.minimum_rotated_rectangle.exterior.coords)
    a,b=max(zip(p,p[1:]),key=lambda v:math.dist(*v))
    return round(math.atan2(a[0]-b[0],a[1]-b[1])*10000)
def clean(g):
    return sorted(polygon_list(sh.make_valid(sh.set_precision(g,0.1).simplify(.12))),key=lambda a:(-a.area,a.bounds))
def split(g,parts):
    rest=g
    # Subdivisiones de la misma referencia. Las alturas más específicas se procesan primero.
    for poly,code,oid in sorted(parts,key=lambda x:(-storeys(x[1]or ''),x[2])):
        area=rest.intersection(poly)
        if area.area<2:continue
        for p in clean(area):
            if p.area>=2:yield p,code or ''
        rest=rest.difference(poly)
    for p in clean(rest):
        if p.area>max(1.5,min(g.area*.025,5)):yield p,''
def save(dataset):
    s=json.dumps(dataset,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    return base64.b64encode(zlib.compress(s,9)).decode()+'\n'
def generate():
    data,rows,cloud,byref=analyse()
    special=json.loads((HERE/'decisiones.json').read_text())
    assert sum(r['anio']>0 and r['plantas']>0 for r in data)>=.90*len(rows)
    assert {r['ref']:r['rotulos']for r in rows if r['fuente']=='revisar'}==special
    from comprobar import match
    # Vincular una ficha solo a un cuerpo, el de mayor área. Nunca convertir en medición el alero inferido.
    peri={}
    for hit in sorted(match(data),key=lambda r:(r[4],-r[1])):
        if hit[4]>=.90 and 0<hit[5]<=2005:
            peri[hit[0]]=hit
    results=[];totals=Counter()
    for b in sorted(data,key=lambda d:d['ref']):
        ref,year,zone,g=b['ref'],b['anio'],b['zona'],b['geom']
        pt=g.representative_point()
        tile=f'{math.floor((pt.x-X+175)/350)+2}_{math.floor((Y-pt.y+175)/350)+3}'
        blocks=[]
        if ref in special:
            pieces=[(g,special[ref])]
        else:
            pieces=list(split(g,byref[ref]))
            if not pieces:pieces=[(g,'')]
        largest=max(pieces,key=lambda pt:pt[0].area)[0]
        for p,t in pieces:
            m=cloud.measure(p,False)
            floors=storeys(t) or b['plantas']
            base=m['mdt']
            if ref in special:
                mode='rasante'
                height=0
            elif reliable(m,p,year):
                mode='lidar'
                height=m['h']
            elif floors:
                mode='plantas'
                height=floors*(3 if zone=='CASCO VIEJO' else 3.2)
            else:
                full=cloud.measure(g)
                assert reliable(full,g,year),ref
                mode='envolvente'
                height=full['p95']-base
            # Inferir la clase de pendiente. No se asigna a una pieza baja el P95 de su medianera.
            if mode=='lidar' and floors and height>floors*4.5+5 and m['p95']-m['mediana']>4 and m['mediana']-base<floors*4.4:
                height=floors*(3 if zone=='CASCO VIEJO' else 3.2)
                mode='plantas'
            historic=zone=='CASCO VIEJO' and floors>=3 and b['uso']=='residential' and 0<year<2005
            flat=height<3.65 or (mode=='lidar' and m['disp']<(.65 if historic else 1.17)) or (mode=='plantas' and (year>=1960 or floors<2))
            style=0 if flat else (2 if m['disp']>4.5 else 1)
            spread=max(.0,m['disp'])
            # La planta bajo cubierta añade altura al faldón. P95-P05 omite las colas.
            apron=(2.8 if 'C' in t.split('+') else 2.1) if historic else 1.2
            if mode=='lidar' and spread<1.65:apron=1.2
            ridge=0 if flat else min(4,.30*height,max(apron,spread*(1.07 if historic else .9) if mode=='lidar' else 2.45),p.minimum_rotated_rectangle.length*.098)
            facade=None
            if ref in peri and p is largest and mode=='lidar' and not flat:
                _,fid,address,h,*_=peri[ref]
                if -1.5<height-h<6.5:
                    ridge=max(.65,min(.32*height,4.7,height-h))
                    facade=[fid,address,h]
            blocks.append([plan(p),round((base-510)*10),round(height*10),round(ridge*10),axis(p),mode,style,floors,t,round(spread*10),m['puntos'],facade])
            totals[mode]+=1
        assert blocks and all(v[5] for v in blocks)
        results.append([ref,tile,year,zone=='ENSANCHE',b['uso'],blocks])
    masks=sh.union_all(list(districts().values()))
    # Terreno continuo. Recorte en el límite oficial con un pequeño margen de apoyo para muros del perímetro.
    limit=masks.union(sh.union_all([b['geom'] for b in data])).buffer(5).simplify(.85)
    terrain=[]
    for i in range(-39,36):
        for j in range(-55,64):
            a,c=X+12.5*i,Y+12.5*j
            square=sh.box(a,c,a+12.5,c+12.5)
            if square.disjoint(limit):continue
            for poly in polygon_list(square.intersection(limit)):
                if poly.area<.1:continue
                ring=plan(poly)
                terrain.append([[u for k in range(0,len(r),2)for u in (r[k],r[k+1],round((cloud.ground(X+r[k]*.1,Y-r[k+1]*.1)-510)*10))] for r in ring])
    print('Sólidos y superficies',totals,'terreno',len(terrain))
    trees=inventory([b['geom'] for b in data],cloud)
    packed=save({'edificios':results,'terreno':terrain,'arboles':trees})
    print('Tamaño intermedio',len(packed))
    (OUT/'ciudad.deflate64').write_text(packed)
    (OUT/'base.json').write_text(json.dumps(results))
if __name__=='__main__':generate()
