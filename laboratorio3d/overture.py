"""Read only column chunks from overlapping Overture row groups, via reproducible HTTPS ranges."""
from pathlib import Path
import io,urllib.request as req,time
import pyarrow.parquet as pq,pyarrow.compute as pc,pyarrow as pa
import shapely
cache=Path('raw/overture')
cache.mkdir(parents=True,exist_ok=True)
class Ranges(io.RawIOBase):
 def __init__(self,url,size):
  super().__init__();self.url=url;self.size=size;self.offset=0
 def readable(self):return True
 def seekable(self):return True
 def tell(self):return self.offset
 def seek(self,offset,whence=0):
  self.offset=[0,self.offset,self.size][whence]+offset
  return self.offset
 def read(self,n=-1):
  a=self.offset;b=self.size if n<0 else min(self.size,a+n)
  if b<=a:return b''
  p=cache/(self.url.split('/')[-1]+'.'+str(a)+'-'+str(b))
  if not p.exists():
   for trial in range(3):
    try:
     with req.urlopen(req.Request(self.url,headers={'Range':f'bytes={a}-{b-1}'}),timeout=48)as r:
      if r.status!=206 or not r.headers.get('Content-Range','').startswith(f'bytes {a}-{b-1}/'):raise ValueError((r.status,r.headers.get('Content-Range')))
      buf=r.read()
      if len(buf)!=b-a:raise ValueError('incomplete')
      p.write_bytes(buf)
     break
    except Exception:
     if trial==2:raise
     time.sleep(2)
  self.offset=b
  return p.read_bytes()
zone=shapely.box(-2.679,42.84,-2.667,42.854)
records=[]
for asset in pq.read_table('raw/stac.parquet').to_pylist():
 if asset['collection']!='building' or not shapely.from_wkb(asset['geometry']).intersects(zone):continue
 info=asset['assets']['aws'];f=Ranges(info['href'],info['file:size'])
 file=pq.ParquetFile(f);print('num groups',file.num_row_groups,file.schema_arrow.names,flush=True)
 for i in range(file.num_row_groups):
  group=file.metadata.row_group(i)
  stats={group.column(j).path_in_schema:group.column(j).statistics for j in range(group.num_columns)}
  if stats['bbox.xmin'].min>zone.bounds[2]or stats['bbox.xmax'].max<zone.bounds[0]or stats['bbox.ymin'].min>zone.bounds[3]or stats['bbox.ymax'].max<zone.bounds[1]:continue
  print('candidate',i,flush=True)
  table=file.read_row_group(i,columns=['geometry','height','roof_shape','num_floors'],use_threads=False)
  records.append(table.filter(pa.array(shapely.intersects(shapely.from_wkb(table['geometry'].to_numpy()),zone))))
assert records
pq.write_table(pa.concat_tables(records),'raw/over.parquet')
