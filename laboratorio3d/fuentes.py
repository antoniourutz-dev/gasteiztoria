"""Instantánea reproducible en EPSG:25830. Los originales nunca se reescriben."""
import json, sys, shutil, hashlib, urllib.request, time
from pathlib import Path
from zipfile import ZipFile
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import numpy as np
from lxml import etree as xml
import shapely as sh
import pyproj
from shapely.ops import transform
RAW = Path('raw')
OUT = Path('salida')
RAW.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)
GEO = 'https://www.geo.euskadi.eus/lidar/DatosDescarga/'
CATA = 'https://geo.araba.eus/deskargak/INSPIRE/BU/GML/25830/BU_25830_GML.zip'
BARRIOS = 'https://www.vitoria-gasteiz.org/docs/j34/catalogo/01/87/BarriosSep2019.json'
URLS = {'araba.zip': CATA, 'barrios.json': BARRIOS,
    'idx.zip': GEO+'LIDAR/LIDAR_2017_ETRS89/HOJAS_LAS_LIDAR_2017_ETRS89.zip',
    'stac.parquet': 'https://stac.overturemaps.org/2026-12-16.0/collections.parquet'}
for x in (5260,5265,5270):
    for y in (47430,47435,47440,47445):
        fn=f'{x}-{y}.laz'
        URLS[fn]= GEO+'LIDAR/LIDAR_2017_ETRS89/112/'+fn
for n,bbox in enumerate(('-2.679,42.840,-2.667,42.8471','-2.679,42.8471,-2.667,42.854'),1):
    URLS[f'osm{n}.xml']='https://api.openstreetmap.org/api/0.6/map?bbox='+bbox
URLS['mdt_112_5_8.zip']=GEO+'MDE/MAX_ACTUALIDAD/MDT_LIDAR_2017_ETRS89/MDT/H0112/mdt_112_5_8.zip'
URLS['mds_112_5_8.zip']=GEO+'MDE/HISTORICOS/MDE_LIDAR_2012_ETRS89/MDS/H0112/mds_112_5_8.zip'
def fetch(pair):
    fn,url=pair
    dest=RAW/fn
    if dest.exists():return
    temp=dest.with_suffix(dest.suffix+'.tmp')
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=100) as r,temp.open('wb') as f:shutil.copyfileobj(r,f)
            temp.rename(dest)
            return
        except Exception:
            if i==2:raise
            time.sleep(i+2)
def districts():
    data=json.loads((RAW/'barrios.json').read_text())
    assert data['spatialReference']['wkid']==25830
    return {f['attributes']['TEXTO']:sh.Polygon(f['geometry']['rings'][0],f['geometry']['rings'][1:]) for f in data['features'] if f['attributes']['BARRIO'] in (1,2)}
def district(geom,zones):
    if geom.is_empty:return
    pt=geom.representative_point()
    return next((k for k,p in zones.items() if p.covers(pt)),None)
def polygon_list(p):
    if p.geom_type=='Polygon':return [p] if not p.is_empty else []
    return [s for q in getattr(p,'geoms',[]) for s in polygon_list(q)]
def buildings():
    areas=districts()
    with ZipFile(RAW/'araba.zip')as src,src.open('ES.AFA.BU.0159_25830.gml')as stream:
        for _,el in xml.iterparse(stream,events=('end',),tag='{*}Building'):
            rings=[np.fromstring(a.text,sep=' ').reshape(-1,2)for a in el.findall('.//{*}posList')]
            if not rings or not (526100<rings[0][0][0]<527400 and 4742800<rings[0][0][1]<4744800):
                el.clear()
                continue
            poly=sh.Polygon(rings[0],rings[1:])
            repaired=not poly.is_valid
            if repaired:poly=sh.union_all(polygon_list(sh.make_valid(poly)))
            z=district(poly,areas)
            if z:
                year=el.findtext('.//{*}dateOfConstruction//{*}anyPoint') or ''
                use=el.find('.//{*}CurrentUse/{*}currentUse')
                record=dict(ref=el.findtext('.//{*}reference'),zona=z,geom=poly,
                        plantas=int(el.findtext('.//{*}numberOfFloorsAboveGround')or 0),
                        anio=int(year[:4] or 0),
                        uso=use.get('{http://www.w3.org/1999/xlink}title') if use is not None else None,
                        precision=el.findtext('.//{*}horizontalGeometryEstimatedAccuracy'),reparada=repaired)
                yield record
            el.clear()
def contrast():
    import pyarrow.parquet as pq
    to_utm=pyproj.Transformer.from_crs(4326,25830,always_xy=True).transform
    areas=districts()
    osm={}
    for name in ['osm1.xml','osm2.xml']:
        root=xml.parse(RAW/name)
        nodes={n.get('id'):(float(n.get('lon')),float(n.get('lat'))) for n in root.findall('node')}
        for w in root.findall('way'):
            t={a.get('k'):a.get('v') for a in w.findall('tag')}
            if t.get('building','no')=='no':continue
            pts=[nodes[q.get('ref')]for q in w.findall('nd')]
            if len(pts)<4 or pts[0]!=pts[-1]:continue
            geom=transform(to_utm,sh.Polygon(pts))
            if district(geom,areas):osm[w.get('id')]=t
    ov=[v for v in pq.read_table(RAW/'over.parquet').to_pylist() if district(transform(to_utm,sh.from_wkb(v['geometry'])),areas)]
    def stat(items,cols):return [len(items)]+[sum(v.get(k) is not None and v.get(k)!='' for v in items) for k in cols]
    return dict(osm=stat(osm.values(),['height','roof:shape','building:levels']),overture=stat(ov,['height','roof_shape','num_floors']))
if __name__=='__main__':
    with ThreadPoolExecutor(4)as pool:list(pool.map(fetch,URLS.items()))
    if not (RAW/'over.parquet').is_file():
        import overture
    data=list(buildings())
    for z in [*districts(),None]:
        d=[r for r in data if z is None or r['zona']==z]
        print(z,len(d),{k:sum(bool(i[k])for i in d) for k in ('plantas','anio','uso','reparada')},sum(bool(i['plantas'] and i['anio']) for i in d))
    print(Counter(r['precision']for r in data),Counter(r['uso']for r in data),Counter(r['anio']for r in data).most_common(10))
    print(contrast())
