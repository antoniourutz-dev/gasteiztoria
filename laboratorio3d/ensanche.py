from contraste import *
from urllib.parse import urljoin
def audit():
    links={canon(k):t for k,g,t,oid in members('Eraikinak_Edificios')if t}
    rows=json.loads((OUT/'base.json').read_text())
    pool=[]
    for ref,_,year,south,_,blocks in rows:
        if south and 0<year<2005 and ref in links:
            p=shape(max(blocks,key=lambda b:shape(b[0]).area)[0])
            if p.area>=85:pool.append((round(p.centroid.y),round(p.centroid.x),ref))
    sample=sorted(pool)
    def photo(t):
        y,x,ref=t
        url=links[ref]
        try:
            fetch((ref+'.html',url))
            u=re.search(r'src="([^"]*foto.ashx[^"]+)"',(RAW/(ref+'.html')).read_bytes().decode('latin1'),re.I)
            fetch((ref+'.jpg',urljoin(url,u[1].replace('\\','%5C').replace('&amp;','&'))))
        except Exception as e:print(ref,str(e)[:80])
        return (ref,url,x,y)
    with ThreadPoolExecutor(3)as workers:
        points=list(workers.map(photo,[sample[round((i+.5)*len(sample)/10)]for i in range(10)]))
    (OUT/'ensanche.json').write_text(json.dumps(points))
if __name__=='__main__':audit()
