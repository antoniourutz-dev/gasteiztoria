from fuentes import *
from concurrent.futures import ThreadPoolExecutor
TURNOS={1932:174,1957:1,1968:104,2017:79,2025:191}
ORTO='https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export'
def flight(year,layer):
    path=f'vuelo-{year}.jpg'
    url=ORTO+f'?bbox=526250,4743000,527250,4744600&bboxSR=25830&imageSR=25830&size=2000,3200&format=jpg&f=image&layers=show:{layer}'
    fetch((path,url))
    print(path,(RAW/path).stat().st_size)
if __name__=='__main__':
    with ThreadPoolExecutor(3)as pool:list(pool.map(lambda p:flight(*p),[(t,k)for t,k in TURNOS.items() if k]))
