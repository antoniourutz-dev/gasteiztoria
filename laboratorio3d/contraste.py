"""Control de altura con MDS 2012 independiente y coherencia de alero con PERI."""
from medidas import *
HERE=Path(__file__).resolve().parent
def shape(rings):
    a=[np.array(r).reshape(-1,2)*[.1,-.1]+[526750,4743800]for r in rings]
    return sh.Polygon(a[0],a[1:])
def check(name='muestra'):
    dem12=dem('mds')
    rows={r[0]:r[-1]for r in json.loads((OUT/'base.json').read_text())}
    n=0
    for i,(ref,fid,address,corn,overlap,year,floors,x,y,*_) in enumerate(json.loads((HERE/(name+'.json')).read_text()),1):
        block=max(rows[ref],key=lambda b:shape(b[0]).area)
        rings,b,h,r,ang,mode,kind,nf,label,*_=block
        p=shape(rings)
        a,c,d,e=map(math.floor,p.bounds)
        ys,xs=np.mgrid[c:e+1,a:d+1]
        q=sh.contains_xy(p,xs+.5,ys+.5)
        z95=np.quantile(dem12[4744599-ys[q],xs[q]-526250],.95)
        error=(b+h)/10+510-z95
        eave=(h-r)/10
        ok=abs(error)<=2 and abs(eave-corn)<=2 and kind!=0
        n+=int(ok)
        print(f'|{i}|{address}|{fid}|{corn:.2f}|{eave:.1f}|{z95:.1f}|{(b+h)/10+510:.1f}|{kind}|{"sí" if ok else "revisar"}|')
    print(n)
    assert n>=18, "Revisar el modelo antes de avanzar"
if __name__=='__main__':check();check('reserva')
