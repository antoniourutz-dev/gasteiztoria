"""Encuadre de la batalla: metros de EPSG:25830 respecto a (526750, 4743800), X al este y Z al sur."""
import numpy as np
import pyproj

X0, Z0 = -16384, -9216          # esquina noroeste
TESELA, NX, NZ = 4096, 6, 5     # 24.576 × 20.480 m en 6 × 5 teselas
PASO = 16                       # malla de cotas
W, H = TESELA * NX // PASO + 1, TESELA * NZ // PASO + 1
GEO = pyproj.Transformer.from_crs(4326, 25830, always_xy=True).transform
MERC = pyproj.Transformer.from_crs(25830, 3857, always_xy=True).transform


def metros(lon, lat):
    x, y = GEO(lon, lat)
    return np.asarray(x) - 526750, 4743800 - np.asarray(y)
