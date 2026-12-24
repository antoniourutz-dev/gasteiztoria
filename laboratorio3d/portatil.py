from pathlib import Path
import base64,json,sys
p=Path(sys.argv[1])
html=(p/'index.html').read_text()
css=(p/'estilo.css').read_text()
def encode(f):return base64.b64encode(f.read_bytes()).decode('ascii')
for f in p.glob('*.woff2'):
 css=css.replace('./'+f.name,'data:font/woff2;base64,'+encode(f))
html=html.replace('<link rel="stylesheet" href="./estilo.css">','<style>'+css+'</style>')
bundle=(p/'visor.js').read_text().replace('</script','<\\/script')
pack={f.relative_to(p/'tiles').as_posix():encode(f)for f in sorted((p/'tiles').rglob('*'))if f.is_file()and f.parent==p/'tiles' and (f.suffix in ('.z','.json')or f.name=='suelo.glb')}
assert len(pack)==20
license='\n'.join(f.read_text()for f in sorted(p.glob('*LICENSE.txt')))
html=html.replace('<script type="module" src="./visor.js"></script>','<script type="text/plain" id="licencias">'+license+'</script><script>window.GASTEIZ_OFFLINE='+json.dumps(pack)+'</script><script type="module">'+bundle+'</script>')
out=Path(sys.argv[2])
out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html)
print(out.stat().st_size)
