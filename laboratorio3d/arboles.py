from fuentes import *
import shapefile,py7zr,re
def inventory(footprints,cloud):
    fetch(('arboles.7z','https://www.vitoria-gasteiz.org/docs/j34/catalogo/02/44/arboladourbano26.7z'))
    stem='arboladourbano26'
    with py7zr.SevenZipFile(RAW/'arboles.7z')as f:
        f.extract(path=OUT,targets=[stem+'.'+k for k in ('shp','dbf','shx','cpg','prj')])
    assert pyproj.CRS.from_wkt((OUT/(stem+'.prj')).read_text()).to_epsg()==25830
    def mid(tag,default):
        a=list(map(int,re.findall('[0-9]+',tag)))
        return round(sum(a)/len(a),1)if a else default
    zone=sh.union_all(list(districts().values()))
    tree=sh.STRtree(footprints)
    buf=[];omit=Counter()
    with shapefile.Reader(str(OUT/(stem+'.shp')))as f:
        for s in f.iterShapeRecords(bbox=zone.bounds):
            if not s.shape.points:continue
            x,y=s.shape.points[0]
            if not sh.contains_xy(zone,x,y):continue
            t=s.record
            if t.PRESENCIA!='SI':omit['sin presencia confirmada']+=1;continue
            if len(tree.query(sh.Point(x,y),predicate='intersects')):omit['solape']+=1;continue
            buf.append([round(10*(x-526750)),round(10*(4743800-y)),round(10*(cloud.ground(x,y)-510)),
              round(10*min(24,max(2,mid(t.ALTUR_TOTA,6)))),round(10*min(14,max(1.2,mid(t.DIAME_COPA,4))))])
    print('Árboles',len(buf),omit)
    return sorted(buf)
