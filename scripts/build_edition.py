"""Build into a fresh destination. No client keys, local fallback or in-place publication."""
import argparse, hashlib, json, os, re, shutil, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit, unquote
from urllib.request import build_opener, HTTPRedirectHandler
from editorial_catalog import render_sources, compile_inputs, load

ORIGIN='gmwgwttwzkgyljevddul.supabase.co'
BUCKETS={'gasteiz-cartography','gasteiz-photos','gasteiz-press'}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None

def fetch_media(manifest,urls,cache):
    """Server-side, expiring URLs, restricted to one authorized object per path."""
    if not manifest or set(urls)!=set(manifest):raise ValueError('Incomplete object inventory')
    def download(path):
        row=manifest[path]
        u=urlsplit(urls[path])
        if row['bucket'] not in BUCKETS or row.get('cleared') is not True:raise ValueError('Media held')
        if u.scheme!='https' or u.netloc!=ORIGIN or not u.query.startswith('token=') or u.fragment:
            raise ValueError('Invalid storage origin')
        prefix='/storage/v1/object/sign/'+row['bucket']+'/'
        actual=unquote(u.path)
        if not re.fullmatch(re.escape(prefix)+r'[a-f0-9]{40}/'+re.escape(path),actual):
            raise ValueError('Wrong versioned object path')
        target=cache/path
        if '..' in Path(path).parts or Path(path).is_absolute() or '\\' in path:raise ValueError('Unsafe path')
        try:
            with build_opener(NoRedirect).open(urls[path],timeout=40) as stream:
                data=stream.read(row['bytes']+1)
        except Exception:
            raise RuntimeError('Storage download unavailable') from None
        if len(data)!=row['bytes'] or hashlib.sha256(data).hexdigest()!=row['digest']:
            raise ValueError('Object mismatch')
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(data)
    with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(download,manifest))

def assemble(root,cache):
    compile_inputs(root,cache)
    # Only the interface, fonts and vendor files are templates. Never copy old generated data.
    generated={'memory.js','story-index.js','kaleak-data.js','ehun-data.js','egunez-data.js',
               'ehun.js','walks.js','rural.js','visits.js','accessions.js'}
    for src in Path('dist').rglob('*'):
        if not src.is_file() or src.is_symlink():continue
        rel=src.relative_to('dist')
        if rel.parts[0]=='istorioak' or src.name in generated:continue
        if src.suffix not in {'.woff2','.js','.css','.svg','.html','.txt'}:continue
        if src.suffix=='.txt' and not src.name.endswith('LICENSE.txt'):continue
        out=root/src
        if out.exists():raise ValueError('Unexpected collision')
        out.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(src,out)
    out=root/'dist'
    if not all((out/k).is_file() for k in generated|{'index.html','atlas-02.html'}):raise ValueError('Incomplete client')
    return out

def build(release,target):
    import psycopg
    target=Path(target).absolute()
    if target.exists() or not re.fullmatch('[a-f0-9]{64}',release):raise ValueError('Invalid destination or edition')
    if os.environ.get('PGHOST')!='db.'+ORIGIN:raise ValueError('Expected Oposik direct connection')
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        root=Path(tmp)/'export'
        with psycopg.connect(sslmode='verify-full',connect_timeout=10) as db:
            db.execute('set transaction isolation level repeatable read read only')
            who,allowed,elevated=db.execute("""select current_user,pg_has_role(current_user,'gasteiz_build','member'),
                (select rolsuper or rolbypassrls from pg_roles where rolname=current_user)""").fetchone()
            if not allowed or elevated or who in ('postgres','service_role','supabase_admin'):
                raise RuntimeError('Expected dedicated build reader')
            db.execute('set local role gasteiz_build')
            render_sources(db,release,root)
        from editorial_quality import pending
        if pending(root):raise ValueError('Unresolved editorial minimums')
        cache=Path(tmp)/'objects'
        fetch_media(load(root/'media-manifest.json'),json.load(sys.stdin),cache)
        result=assemble(root,cache)
        result.rename(target)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('edition')
    p.add_argument('output')
    args=p.parse_args()
    build(args.edition,args.output)
