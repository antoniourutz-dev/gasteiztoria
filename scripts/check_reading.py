"""Audit generated public HTML, including the no-script edition and image provenance."""
from pathlib import Path
import json
import sys
from check_record_pages import Document
from build_records import ROUTES


def check(out):
    index=json.loads((out/'discover.json').read_text())
    rows=index['rows']
    assert len({(r['kind'],r['id']) for r in rows})==len(rows)
    supplements=set()
    images=set()
    count=0
    for row in rows:
        kind,key=row['kind'],row['id']
        assert row['topics'] and set(row['topics']).issubset(index['topics']),key
        if row['image']:
            assert (out/row['image']).is_file(),row['image']
        for lang in ('es','eu'):
            route=(f'/istorioak/{key}-{lang}' if kind=='album' else ROUTES['records' if kind=='record' else 'stories'][lang]+'/'+key)
            page=out/(route[1:]+'.html')
            doc=Document(page.read_text())
            assert doc.select('html',lang=lang),page
            if kind=='album':
                continue
            plates=[i for i in doc.select('img') if i.get('src','').startswith(('/archivo/','/city/'))]
            assert plates,page
            for img in plates:
                src=img['src'].lstrip('/')
                assert img.get('alt') and (out/src).is_file() and (out/src).stat().st_size>0,(page,src)
                images.add(src)
                assert not src.startswith(('city/detail/1970/','city/detail/1998/')),src
                if src.startswith('archivo/'):
                    supplements.add(src)
                    assert doc.select('a',href='https://photo.araba.eus/s/photoaraba/item/'+Path(src).stem),src
            count+=1
    assert supplements=={p.relative_to(out).as_posix() for p in (out/'archivo').glob('*.jpg')}
    print('Reading audit:',count,'pages,',len(images),'distinct plate files,',len(supplements),'additional archive photographs')


if __name__=='__main__':
    check(Path(sys.argv[1]) if len(sys.argv)>1 else Path('site-output'))
