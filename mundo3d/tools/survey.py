"""Measure PERI sheets, retaining the inputs and separate visual readings.
Run manually with Pillow and NumPy after changing sources. No raster is produced.
"""
import json
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "web/data"
def runs(b):
    edges = np.flatnonzero(np.diff(np.r_[False,b,False]))
    return list(zip(edges[::2], edges[1::2]))

def elevation(image):
    # Reject page margins, frame lines and isolated notes before measuring openings.
    ink = np.asarray(image.convert("L")) < 162
    h,w=ink.shape
    ink[ink.sum(axis=1)>w*.84] = False
    ink[:int(.04*h)]=False
    ink[-max(2,int(h*.033)):]=False
    idx=np.where(ink.sum(axis=0)>max(4,h*.036))[0]
    idx=idx[(idx>2)&(idx<w-3)]
    if len(idx)<6:return {}
    left,right=idx[0],idx[-1]
    wall=ink[:,left:right+1]
    idx=np.where(wall.sum(axis=1)>=max(2,wall.shape[1]*.031))[0]
    if len(idx)<6:return {}
    wall=wall[idx[0]:idx[-1]+1]
    h,w=wall.shape
    score=np.mean(wall,axis=1)
    bars=[int((a+b)*500/h) for a,b in runs(score>.72)]
    cornice=next((x for x in bars if 65<x<310),140)
    plinth=next((x for x in reversed(bars) if 580<x<827),762)
    if plinth-cornice<390:plinth=762
    bottom=wall[int(h*(plinth/1000+.035)):int(h*.988)]
    dark=bottom.mean(axis=0)
    # Strong verticals define the jambs. Only use spans that form a plausible opening.
    jambs=[float((a+b)*.5/w) for a,b in runs(dark>.46)]
    ground=[]
    for a,b in zip(jambs,jambs[1:]):
        if .025<a<b<.975 and .076<b-a<.53:
            mid=dark[int(a*w)+1:int(b*w)]
            if len(mid) and np.mean(mid)>.02:
                ground.append([round(500*(a+b)),round(1000*(b-a))])
    return {"g":ground[:7],"p":plinth,"c":cornice,"h":len(bars),"ink":int(1000*wall.mean())}

def colours(image):
    # The scans show whole streets in varying light. Collect a conservative
    # palette from the centre of each photo, not a claim about original pigments.
    a=np.asarray(image.convert("RGB"),dtype=float)
    mask=(a.max(axis=-1)<245)&(a.mean(axis=-1)>27)
    y,x=np.where(mask)
    if not len(x):return {}
    crop=a[mask & (np.abs(np.indices(mask.shape)[1]-np.median(x)) < max(np.ptp(x)*.28,3))]
    if len(crop)<36:return {}
    q=np.quantile(crop,[.18,.71],axis=0)
    def packed(c):return int(c[0])*65536+int(c[1])*256+int(c[2])
    return {"light":packed(q[1]),"dark":packed(q[0])}

def main():
    sheets={}
    for name in sorted((ROOT/'packs').glob('*.pack')):
        if not name.name.startswith(('tracings','periPhotos')):continue
        with ZipFile(name) as z:
            for file in z.namelist():
                key=int(Path(file).stem)
                with Image.open(BytesIO(z.read(file))) as im:
                    row=sheets.setdefault(key,{})
                    if file.startswith('tracings/'):
                        row['drawing']=True
                        row.update(elevation(im))
                    else:
                        row['photo']=True
                        row.update(colours(im))
    city=json.loads((DATA/'city.json').read_text())
    rows={u['id']:sheets.get(u['id'],{}) for u in city['U']}
    assert len(rows)==len(city['U'])
    for line in (ROOT/'tools/alzados.tsv').read_text().splitlines():
        if line.startswith('#') or not line:continue
        ident,upper,lower,paint=line.split()
        record=rows[int(ident)]
        assert "upper" not in record and record.get('drawing') and record.get('photo'),ident
        record.update(upper=upper.split('/'),lower=lower,paint=int(paint,16))
    # New readings keep the part actually visible separate from missing storeys.
    # Combine the observed finish with the individual highlight and dark values.
    palette = dict(a="d4a36a", c="e7d2ab", r="b86650", s="c6b499", p="daa48d",
                   w="e7decb", t="be805f", g="a7a49b", b="b4745e", m="ab8b6a")
    done = {u['id'] for u in city['U'] if u.get("manual") or rows[u['id']].get("upper")}
    for line in (ROOT/'tools/lecturas.tsv').read_text().splitlines():
        if line.startswith('#') or not line: continue
        key, top, lower, finish, quality = line.split()
        key=int(key)
        assert key not in done and quality in ('l','p','i','f','d'), key
        done.add(key)
        record=rows[key]
        assert bool(record.get('photo'))==(quality!='d'), key
        assert bool(record.get('drawing'))==(quality!='f'), key
        top=[] if top=='-' else top.split('/')
        lower='' if lower=='-' else lower
        assert all(r and not set(r)-set("VBM") for r in top) and not set(lower)-set("DWASG"),key
        rgb = int(palette[finish],16)
        light = record.get("light",rgb)
        def shade(k):
            source = (rgb >> k)&255
            value = (light >> k)&255
            return round(.81*source + .19*min(250,max(source-62,value+30)))
        paint = (shade(16)<<16) + (shade(8)<<8) + shade(0)
        record.update(reading=[top,lower,paint,finish,quality])
    assert done == set(rows)
    for k in ['photo','drawing','light','g','upper']:
        print(k,sum(bool(v.get(k)) for v in rows.values()))
    print('both',sum(bool(v.get('photo') and v.get('drawing')) for v in rows.values()))
    (DATA/'survey.json').write_text(json.dumps(rows,sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main()
