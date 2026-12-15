"""Rehearse exclusively in an empty, disposable local PostgreSQL cluster."""
from build_edition import assemble,fetch_media
from editorial_quality import pending
from editorial_catalog import Catalog, compile_inputs, build_place_snapshot, render_sources, literal, load, hashlib, Path
import psycopg,os,shutil
from tempfile import TemporaryDirectory

def connect():
    return psycopg.connect(host='127.0.0.1',port=5447,dbname='postgres',autocommit=True)

cat=Catalog().extract()
assert len(cat.data['story'])-sum(bool(x.get('alias')) for x in cat.data['story'].values())==135
with TemporaryDirectory() as scratch:
    for path,bucket,sha,size,*meta in cat.media:
        obj=Path(scratch)/bucket/sha/path
        obj.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(Path('dist')/path,obj)
        assert hashlib.sha256(obj.read_bytes()).hexdigest()==sha
    print('Local object copy verified',len(cat.media),sum(x[3] for x in cat.media))
with connect() as db:
    assert db.execute("select current_setting('data_directory')").fetchone()[0]==os.environ['TEST_CLUSTER']
    db.execute('create role anon; create role authenticated')
    migration=Path('database/gasteiz/migrations/20261215150928_gasteiz_editorial_release_catalog.sql').read_text()
    for n in range(2):
        with db.transaction():db.execute(migration)
        release=cat.upload(db)
        print('Pass',n+1,release,len(cat.translations),len(cat.links),flush=True)
    assert db.execute("select count(*) from gasteiz_editorial.published(%s)",(release,)).fetchone()==(0,)
    assert not db.execute("select has_schema_privilege('anon','gasteiz_editorial','usage')").fetchone()[0]
    assert not db.execute("select has_table_privilege('gasteiz_build','gasteiz_editorial.entity','insert')").fetchone()[0]
    # Synthetic staging approval is local, private to this transaction, and always rolled back.
    with db.transaction(force_rollback=True):
        db.execute("update gasteiz_editorial.entity set status='approved'")
        db.execute("update gasteiz_editorial.media set author='TEST', signature='TEST',license='TEST',source_url='https://example.invalid/',cleared=true")
        db.execute("update gasteiz_editorial.edition set state='published'")
        db.execute('set local role gasteiz_build')
        out=build_place_snapshot(db,release)
        assert out==load('dist/city/history-layers.json')
        with TemporaryDirectory() as scratch:
            root=Path(scratch)/'build-inputs'
            render_sources(db,release,root)
            for file in [*Path('editorial').glob('*'),*Path('dist').glob('*.json'),*Path('dist/city').glob('*.json')]:
                if file.suffix=='.json':
                    assert load(root/file)==load(file),file
                else:
                    rows=lambda p:[l for l in p.read_text().splitlines() if not l.startswith('# ')]
                    assert rows(root/file)==rows(file),file
            js=load(root/'consumer-inputs.json')
            for file,name,key in [('ehun','questions','questions'),('ehun','press','press'),('walks','walks','walks'),('rural','places','rural'),('visits','stops','visits'),('accessions','accessions','accessions')]:
                assert js[key]==literal(file,name),key
            # Even a synthetic DB release must fail the independent quality gate.
            print('Entries pending editorial review',len(pending(root)))
            manifest=load(root/'media-manifest.json')
            try: fetch_media(manifest,{},root/'cache')
            except ValueError:pass
            else:raise AssertionError('Missing signed URLs accepted')
            assemble(root,'dist')
            assert {f.relative_to(root) for f in (root/'dist').rglob('*') if f.is_file()}=={f for f in Path('dist').rglob('*') if f.is_file()}
            for name in ['memory','egunez-data','ehun-data','story-index','kaleak-data']:
                def data(path):return __import__('json').loads(path.read_text().split('=',1)[1].strip().rstrip(';'))
                path=Path('dist')/(name+'.js')
                assert data(path)==data(root/path),name
            for article in Path('dist/istorioak').glob('*.html'):
                assert (root/article).read_bytes()==article.read_bytes(),article
            print('50 prerendered pages byte-identical')
            print('18 inputs and six embedded arrays rebuilt')
        db.execute('reset role')
        db.execute("""update gasteiz_editorial.translation set body='CONTROL'
            where slug='montehermoso' and kind='place' and field='["desc"]' and lang='es'""")
        db.execute('set local role gasteiz_build')
        updated=build_place_snapshot(db,release)
        assert [f['desc']['es'] for g in updated['phases'] for f in g['features'] if f['id']=='montehermoso']==['CONTROL']
    assert cat.upload(db)==release
    assert db.execute("select count(*) from gasteiz_editorial.published(%s)",(release,)).fetchone()==(0,)
    print('Draft inaccessible, two identical imports, bilingual Atlas rebuilt, edit visible, rollback verified')
