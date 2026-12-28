"""Reúne lo preparado en los archivos que lee la página.

  python3 batalla3d/empaquetar.py CARPETA_DE_TRABAJO   (después de suelo.py)
"""
import concurrent.futures as cf
import gzip
import json
import sys
from pathlib import Path

import cv2
import numpy as np

from marco import NX, NZ, TESELA, X0, Z0
from suelo import FINAS, RES

DATOS = Path(__file__).resolve().parent / 'datos'


def main(cache):
    c = cv2.imread(str(cache / 'color.png'))
    t = TESELA // RES
    webp = lambda f, im, q: cv2.imwrite(str(DATOS / f), im, [cv2.IMWRITE_WEBP_QUALITY, q])
    with cf.ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda a: webp(f'suelo-{a[0]}-{a[1]}.webp', c[a[1] * t:(a[1] + 1) * t, a[0] * t:(a[0] + 1) * t], 62), FINAS))
    webp('suelo.webp', cv2.resize(c, (512 * NX, 512 * NZ), interpolation=cv2.INTER_AREA), 78)
    d = np.load(cache / 'suelo.npz')
    p = np.round((d['p'] - [X0, Z0]) * 2).astype('<u2')
    orden = np.lexsort((p[:, 0], p[:, 1] // 256))
    p = p[orden]
    crudo = b''.join(np.diff(p[:, k].astype(np.int32), prepend=0).astype('<i2').view(np.uint8).reshape(-1, 2).T.tobytes() for k in (0, 1))
    (DATOS / 'arboles.bin').write_bytes(gzip.compress(crudo + d['tono'][orden].astype(np.uint8).tobytes(), 9, mtime=0))
    casas = [[round(v, 1) for v in f[:4]] + [round(f[4], 2), f[5]] for f in json.load(open(cache / 'casas.json'))]
    json.dump({'finas': FINAS, 'rio': json.load(open(cache / 'rio.json'))[::2], 'caminos': json.load(open(cache / 'caminos.json')),
               'puentes': json.load(open(cache / 'puentes.json')), 'casas': casas, 'arboles': len(p)},
              open(DATOS / 'mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print({f.name: f.stat().st_size // 1024 for f in sorted(DATOS.iterdir())}, len(casas))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
