"""Empaquetar la salida original del exportador glTF de Blender sin alterar la geometría."""
from pathlib import Path
import base64,zlib,sys,json
raw=Path(sys.argv[1]).read_bytes()
assert raw[:4]==b'glTF'
doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
expected={o['id'] for o in json.loads(Path(__file__).with_name('hitos.json').read_text()) if not o.get('propio')}
assert expected=={o['name'] for o in doc['nodes']}
assert all('COLOR_0' in m['primitives'][0]['attributes'] for m in doc['meshes'])
Path(sys.argv[2]).write_bytes(base64.b64encode(zlib.compress(raw,9))+b'\n')
