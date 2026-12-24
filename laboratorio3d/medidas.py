"""Cruce espacial en UTM 30N. No se asigna a un edificio posterior a 2017 la medida de su predecesor."""
from fuentes import *
from partes import members
import csv, re, laspy, rasterio, math
from collections import defaultdict
from scipy.spatial import cKDTree

def canon(a):
    return a[1:3]+a[3:7][-2:]+a[7:11]+a[11:14].strip().zfill(2)+a[14:].zfill(4)

def dem(name='mdt'):
    path=RAW/(name+'_112_5_8.zip')
    with rasterio.open('zip://'+str(path.resolve())+'!'+path.stem+'.asc') as r:
        window=rasterio.windows.from_bounds(526250,4743000,527250,4744600,r.transform)
        grid=r.read(1,window=window)
        assert grid.shape==(1600,1000) and r.res==(1.,1.)
        return grid
class Cloud:
    def __init__(self):
        blocks=[]
        for path in sorted(RAW.glob('*.laz')):
            with laspy.open(path)as reader:
                las=reader.read()
                cl=las.classification
                mask=((cl==2)|(cl==6))&(las.x>526230)&(las.x<527270)&(las.y>4742980)&(las.y<4744620)
                blocks.append(np.column_stack([np.asarray(a)[mask]for a in (las.x,las.y,las.z,cl)]))
        self.pts=np.concatenate(blocks)
        self.index=cKDTree(self.pts[:,:2])
        self.terrain=dem()
        assert self.terrain.min()>490 and self.terrain.max()<600
        print('LiDAR',len(self.pts),'MDT',self.terrain.min(),self.terrain.max(),flush=True)
    def ground(self,x,y):
        return float(self.terrain[math.floor(4744600-y),math.floor(x-526250)])
    def measure(self,geom,annulus=True):
        a,b,c,d=geom.bounds
        x,y=(a+c)*.5,(b+d)*.5
        p=self.pts[self.index.query_ball_point([x,y],math.hypot(c-a,d-b)*.5+(8 if annulus else 0))]
        in_poly=sh.contains_xy(geom,p[:,0],p[:,1])
        roof=p[in_poly&(p[:,3]==6),2]
        pt=geom.representative_point()
        mdt=self.ground(pt.x,pt.y)
        edge=[]
        if annulus:
            q=p[~in_poly&(p[:,3]==2)]
            edge=q[sh.contains_xy(geom.buffer(8),q[:,0],q[:,1]),2]
        ground=float(np.median(edge)) if len(edge)>4 else mdt
        p05,p50,p95=map(float,np.quantile(roof,[.05,.5,.95])) if len(roof) else (0.,0.,0.)
        h=round(p95-ground,2) if len(roof)else None
        return dict(mdt=round(mdt,2),cota=round(ground,2),suelo=len(edge),puntos=len(roof),
                    h=h,p95=round(p95,2),disp=round(p95-p05,2),mediana=round(p50,2))
def reliable(r,geometry,year):
    return (0<year<=2017 and r['puntos']>=max(6,geometry.area*.19) and 1.65<=r['h']<=95)
def storeys(t):
    nums={'I':1,'V':5,'X':10,'L':50}
    for piece in t.split('+'):
        if re.fullmatch('[IVXL]+',piece):
            return sum(nums[v]*(-1 if i+1<len(piece)and nums[piece[i+1]]>nums[v]else 1)for i,v in enumerate(piece))
    return 0
def analyse():
    data=list(buildings())
    byref=defaultdict(list)
    for k,g,t,oid in members('Altuerak_Alturas'):
        byref[canon(k)].append((g,t,oid))
    cloud=Cloud()
    out=[]
    for b in data:
        g=b['geom']
        r=cloud.measure(g)
        parts=byref[b['ref']]
        text=sorted(set(t or '' for _,t,_ in parts))
        floors=max([b['plantas']]+[storeys(t)for t in text])
        m=bool(reliable(r,g,b['anio']))
        src='lidar2017' if m else 'plantas' if floors else 'revisar'
        out.append({**{k:v for k,v in b.items() if k!='geom'},'area':round(g.area,2),
         **r,'partes':len(parts),'rotulos':' '.join(text),'fuente':src})
        if not floors or not b['anio']:print(out[-1],flush=True)
    with (OUT/'auditoria.csv').open('w',encoding='utf8',newline='')as f:
        writer=csv.DictWriter(f,fieldnames=out[0],lineterminator='\n')
        writer.writeheader()
        writer.writerows(out)
    print(Counter(r['fuente']for r in out),'sin partes',sum(not r['partes']for r in out))
    return data,out,cloud,byref
if __name__=='__main__':analyse()
