# Build the geometry for the 1880 crossroads plate (rendering C).
# Inputs: the 1.5 ft LiDAR DEM in Indiana East state plane feet (EPSG:2965) and the plat
# geometry below, read in pixels from the 1880 Beers plat screenshot (1206 x 2622, x right, y down).
# Output: src/cases/metz/geo/plate-c.json, in plate meters: x east, z south, origin at the plate centre.
# Run from the metz-interactive folder: python3 -I scripts/build-geo.py ../data/metz-dem-1.5ft-in-east-spcs.tif
import json, sys
import numpy as np, rasterio
from scipy.ndimage import gaussian_filter, map_coordinates

FT = 0.3048
# The Metz corner (E Metz Rd x S 800 E) in EPSG:2965, the local origin of metz-georef.md.
CX, CY = 554664.1845, 2320410.7092
# Plate frame in local feet (E, N of the corner).
E0, N0, SIZE = 330.0, 130.0, 1700.0
STEP_M = 2.0

# Plat px -> local ft. Helmert refit in Session 1 (see metz-georef.md, section 2).
A, B, TX, TY = 1.59908, 0.03035, -844.6917, 2557.2356
def plat(x, y):
    return (A * x + B * y + TX, B * x - A * y + TY)

def P(E, N):
    return [round((E - E0) * FT, 2), round(-(N - N0) * FT, 2)]

def pp(x, y):
    return P(*plat(x, y))

def rect(x0, y0, x1, y1):
    return [pp(x0, y0), pp(x1, y0), pp(x1, y1), pp(x0, y1), pp(x0, y0)]

def seg(x0, y0, x1, y1):
    return [pp(x0, y0), pp(x1, y1)]

# ---------- terrain ----------
src = rasterio.open(sys.argv[1])
z = gaussian_filter(src.read(1).astype(float), 1.2)
T = src.transform
half = SIZE * FT / 2
n = int(round(2 * half / STEP_M)) + 1
xs = np.linspace(-half, half, n)
zs = np.linspace(-half, half, n)   # z south positive: row 0 is the back (north) edge
X, Z = np.meshgrid(xs, zs)
E = E0 + X / FT
N = N0 - Z / FT
cols = (CX + E - T.c) / T.a
rows = (T.f - (CY + N)) / -T.e
elev = map_coordinates(z, [rows, cols], order=1) * FT
dem = {"nx": n, "nz": n, "step": STEP_M, "min": round(float(elev.min()), 3),
       "z": [round(float(v), 2) for v in elev.ravel()]}

# ---------- plat (px) ----------
TOP, BOT = 960, 2030  # plate north edge (about y 960 at N 1000) and the plat frame's south line
streets = {
    "main": rect(60, 1586, 1450, 1626),        # carried past the plat frame (349 to 988) as on the township maps
    "ns_north": rect(483, TOP - 40, 521, 1586),
    "centre": rect(482, 1626, 513, 2120),      # carried south of the plat frame (2030) as on the township map
    "washington": rect(355, 1355, 818, 1393),
    "water": rect(779, 1393, 818, 1586),
    "mill": rect(513, 1820, 852, 1843),
}
alleys = {
    "orig_alley": rect(355, 1485, 779, 1493),
    "orig_lane": rect(650, 1393, 655, 1586),
    "ferrier_lane": rect(683, 1626, 691, 1820),
    "ferrier_alley": rect(514, 1720, 852, 1728),
    "goodale_strip": rect(524, 1125, 737, 1156),
    "goodale_lane": rect(620, 1062, 627, 1352),
    "goodale_alley": rect(524, 1252, 737, 1262),
}
# blocks: outline per addition (lot rows)
blocks = {
    "original": [rect(355, 1393, 483, 1485), rect(355, 1493, 483, 1586), rect(521, 1393, 650, 1485), rect(521, 1493, 650, 1586),
                 rect(655, 1393, 779, 1485), rect(655, 1493, 779, 1586)],
    "goodale": [rect(524, 1062, 620, 1125), rect(627, 1062, 737, 1125), rect(524, 1156, 620, 1252), rect(627, 1156, 737, 1252),
                rect(524, 1262, 620, 1352), rect(627, 1262, 725, 1352)],
    "ferrier": [rect(514, 1626, 683, 1720), rect(691, 1626, 852, 1720), rect(514, 1728, 683, 1820), rect(691, 1728, 852, 1820)],
    "barcalow": [rect(513, 1843, 776, 1936), rect(513, 1936, 776, 2030)],
}
lotlines = []
def vlines(xs_, y0, y1):
    for x in xs_: lotlines.append(seg(x, y0, x, y1))
def hlines(ys_, x0, x1):
    for y in ys_: lotlines.append(seg(x0, y, x1, y))
for (y0, y1) in ((1393, 1485), (1493, 1586)):
    vlines([387, 419, 451, 553, 585, 618, 686, 717, 748], y0, y1)
vlines([556, 588], 1262, 1352); vlines([660, 692], 1262, 1352)
vlines([663, 695, 728], 1156, 1252); hlines([1191, 1222], 524, 620)
vlines([665, 698, 728], 1062, 1125); hlines([1096], 524, 620)
vlines([552, 584, 615, 649, 725, 756, 788, 818], 1626, 1720)
vlines([613, 647, 720, 754, 786, 816], 1728, 1820); hlines([1761, 1791], 514, 613)
vlines([557, 590, 621, 651, 684, 721, 752], 1843, 2030)
tracts = {
    "rakestraw": rect(352, TOP, 483, 1355),
    "tracts_col": rect(526, TOP, 741, 1062),
    "barron": [pp(741, TOP), pp(988, TOP), pp(988, 1586), pp(818, 1586), pp(818, 1355), pp(741, 1355), pp(741, TOP)],
    "gaskill": rect(349, 1626, 400, 2030),
    "pettit": rect(400, 1626, 482, 1725),
    "fast": rect(385, 1844, 482, 1936),
    "wood": rect(852, 1626, 972, 1833),
    "sawmill": rect(776, 1843, 972, 2030),
}
tract_lines = [seg(526, 908, 741, 908), seg(526, 985, 741, 985), seg(526, 831, 741, 831)]
# building symbols drawn on the plat (px centres)
symbols = {
    "M12": (451, 1406),   # Disciples Ch., Original Town lots 15 and 16
    "M14": (737, 1332),   # School
    "M15": (468, 1573),   # Hotel, lot 9
    "M16": (464, 1640),   # Store & P.O.
    "M17": (888, 1918),   # W. Ferrier Steam Saw Mill
    "gaskill_h": (367, 1652),
    "fast_h": (465, 1861),
    "wood_h": (867, 1645),
    "dean_h": (561, 1024),
    "hand_h": (559, 941),
}
labels = {
    "original": (605, 1540), "goodale": (630, 1200), "ferrier": (680, 1690), "barcalow": (645, 1940),
    "washington": (430, 1374), "main": (900, 1606), "mill": (580, 1831), "water": (798, 1470), "centre": (497, 1760),
}
out = {
    "frame": {"E0": E0, "N0": N0, "size_ft": SIZE, "units": "m", "x": "east", "z": "south"},
    "transform": {"a": A, "b": B, "tx": TX, "ty": TY},
    "dem": dem,
    "streets": streets, "alleys": alleys, "blocks": blocks, "lotlines": lotlines,
    "tracts": tracts, "tract_lines": tract_lines,
    "symbols": {k: pp(*v) for k, v in symbols.items()},
    "symbols_local_ft": {k: [round(c) for c in plat(*v)] for k, v in symbols.items()},
    "labels": {k: pp(*v) for k, v in labels.items()},
}
json.dump(out, open("src/cases/metz/geo/plate-c.json", "w"))
print("grid", n, "x", n, "elev m", round(float(elev.min()), 2), round(float(elev.max()), 2))
print(json.dumps(out["symbols_local_ft"]))
