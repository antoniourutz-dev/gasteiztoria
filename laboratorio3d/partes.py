"""Use overlapping bbox queries instead of trusting a silently truncated WFS page."""
from fuentes import *
from collections import Counter
import os
ROOT='https://geo.araba.eus/WFS_Katastroa?SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=WFS_Katastroa:'
def parts_request(name,bounds):
    key=name+'-'+'-'.join(map(str,bounds))+'.xml'
    url=ROOT+name+'&SRSNAME=EPSG:25830&BBOX='+','.join(map(str,bounds))+',EPSG:25830'
    fetch((key,url))
    return key,url
def pieces():
    shapes={}
    links={}
    for x in range(526250,527151,250):
        for y in range(4743000,4744501,250):
            box=(x,y,x+250,y+250)
            if sh.box(*box).disjoint(sh.union_all(list(districts().values()))):continue
            yield box
def members(name):
    seen=set()
    for box in pieces():
        key,url=parts_request(name,box)
        root=xml.parse(RAW/key)
        items=root.findall('.//{*}'+name)
        if len(items)>=1998 or root.getroot().tag.split('}')[-1]!='FeatureCollection':raise ValueError(key)
        for t in items:
            code=t.findtext('{*}OBJECTID')
            if code in seen:continue
            seen.add(code)
            rings=[]
            for polygon in t.findall('.//{*}Polygon'):
                coords=[np.fromstring(a.text,sep=' ').reshape(-1,2)for a in polygon.findall('.//{*}posList')]
                if coords:rings.extend(polygon_list(sh.make_valid(sh.Polygon(coords[0],coords[1:]))))
            if rings:yield (t.findtext('{*}REF_CATASTRAL'),sh.union_all(rings),t.findtext('{*}TXALTURA')or t.findtext('{*}IMG'),code)
if __name__=='__main__':
    for name in ['Altuerak_Alturas','Eraikinak_Edificios']:
        with ThreadPoolExecutor(4)as pool:list(pool.map(lambda p:parts_request(name,p),pieces()))
        a=list(members(name));print(name,len(a),Counter(i[2]for i in a).most_common(14)if name.startswith('Alt')else a[0])
