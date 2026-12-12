"""Generate private PostgreSQL seed SQL on stdout from a GASTEIZ-01C SQLite snapshot."""
import sqlite3,sys
from pathlib import Path
db=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
db.row_factory=sqlite3.Row
if db.execute('pragma foreign_key_check').fetchall():
    raise ValueError('Invalid foreign keys')
def value(v):
    if v is None:return 'NULL'
    if isinstance(v,(int,float)):return str(v)
    if '\x00' in v:raise ValueError('Invalid text')
    return "'"+v.replace("'","''")+"'"
print('SET LOCAL standard_conforming_strings=on;')
for t,cols in {
 'source':'id,title,url,revision,sha256,rights',
 'entity':'id,kind',
 'revision':'entity,source,section,lang,title,body',
 'location':'entity,source,locator,accuracy,geom',
 'atlas_link':'entity,atlas_id,relation,meters',
 'claim':'entity,source,locator,statement,year_start,year_end,confidence'
}.items():
    values=[]
    for row in db.execute('select * from '+t):
        args=[value(row[k]) if k!='geom' else 'gasteiz_gis.st_setsrid(gasteiz_gis.st_makepoint(%s,%s),4326)'%(value(float(row['lon'])),value(float(row['lat']))) for k in cols.split(',')]
        values.append('('+','.join(args)+')')
    if values:print('INSERT INTO gasteiz_private.'+t+' ('+cols+') VALUES '+',\n'.join(values)+' ON CONFLICT DO NOTHING;')
