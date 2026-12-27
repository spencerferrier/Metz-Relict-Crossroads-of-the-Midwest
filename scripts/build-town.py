# Build the town model for the interactive crossroads plate (Session 2): every street, lot and
# building on one time axis, so the six renderings come from the same records.
# Inputs: the 1.5 ft LiDAR DEM (EPSG:2965), today's building outlines (OpenStreetMap, converted to
# local feet E/N of the Metz corner), and the 1880 plat geometry in pixels (same reading as build-geo.py).
# Output: src/cases/metz/geo/town.json, in plate meters: x east, z south, origin at the plate centre.
#
# Time model. Each feature has spans [from, to, state], years, "to" exclusive.
#   solid    standing, on a record of that year (plat, aerial, map, photo, today)
#   probable standing by inference (a later record, a reported date)
#   unknown  may or may not stand: no record either way (drawn as a dashed wireframe)
# After its last span a feature with "gone": true is drawn only when "show what's gone" is on.
#
# Run from metz-interactive: python3 -I scripts/build-town.py ../data/metz-dem-1.5ft-in-east-spcs.tif data/osm/osm-buildings-local.json data/osm/osm-roads-local.json
import json, sys, math
import numpy as np, rasterio
from scipy.ndimage import gaussian_filter, map_coordinates

FT = 0.3048
CX, CY = 554664.1845, 2320410.7092
E0, N0, SIZE = 330.0, 130.0, 1700.0
STEP_M = 2.0
NOW = 2027  # exclusive end of "today"

A, B, TX, TY = 1.59908, 0.03035, -844.6917, 2557.2356
def plat(x, y): return (A * x + B * y + TX, B * x - A * y + TY)
def P(E, N): return [round((E - E0) * FT, 2), round(-(N - N0) * FT, 2)]
def pp(x, y): return P(*plat(x, y))
def rect(x0, y0, x1, y1): return [pp(x0, y0), pp(x1, y0), pp(x1, y1), pp(x0, y1), pp(x0, y0)]
def seg(x0, y0, x1, y1): return [pp(x0, y0), pp(x1, y1)]
HALF_FT = SIZE / 2
def inside(E, N, m=0): return abs(E - E0) < HALF_FT - m and abs(N - N0) < HALF_FT - m

# ---------- terrain (same as build-geo.py) ----------
src = rasterio.open(sys.argv[1])
z = gaussian_filter(src.read(1).astype(float), 1.2)
T = src.transform
half = SIZE * FT / 2
n = int(round(2 * half / STEP_M)) + 1
xs = np.linspace(-half, half, n)
X, Z = np.meshgrid(xs, xs)
E = E0 + X / FT
N = N0 - Z / FT
cols = (CX + E - T.c) / T.a
rows = (T.f - (CY + N)) / -T.e
elev = map_coordinates(z, [rows, cols], order=1) * FT
dem = {"nx": n, "nz": n, "step": STEP_M, "min": round(float(elev.min()), 3),
       "z": [round(float(v), 2) for v in elev.ravel()]}

# ---------- plat layers ----------
TOP = 960
P54, P80 = 1854, 1880   # Original Town surveyed 1854; the additions first recorded on the 1880 plat
layers = []
def layer(id, kind, geom, spans, gone=False, label=None):
    layers.append({"id": id, "kind": kind, "geom": geom, "spans": spans, "gone": gone, **({"label": label} if label else {})})

# section and township lines before the village (dashed survey lines): the corner the village grew on
xW, xE = -HALF_FT + E0, HALF_FT + E0
layer("survey_tl", "survey", [[P(xW + 10, 0), P(xE - 10, 0)]], [[1835, P54, "solid"]])
layer("survey_sl", "survey", [[P(0, N0 - HALF_FT + 10), P(0, N0 + HALF_FT - 10)]], [[1835, P54, "solid"]])

# streets. Survivors run to today; the rest are traced to 1880 and not found after.
STAY = lambda a: [[a, ROADS, "solid"]]   # the platted street, drawn at full width until today's roads take over
ROADS = 1886   # after the plat years, streets are drawn on today's road lines (OSM), at traveled width; a drawing choice, no date is found
FATE = lambda a: [[a, a + 1, "solid"], [a + 1, 1994, "unknown"]]
layer("main", "street", [rect(60, 1586, 1450, 1626)], STAY(P54), label="main")
layer("ns_north", "street", [rect(483, TOP - 40, 521, 1586)], STAY(P54), label="ns")
layer("washington_e", "street", [rect(483, 1355, 818, 1393)], STAY(P54), label="washington")
layer("washington_w", "street", [rect(355, 1355, 483, 1393)], FATE(P54), gone=True)
layer("water", "street", [rect(779, 1393, 818, 1586)], STAY(P54), label="water")
layer("centre", "street", [rect(482, 1626, 513, 2120)], STAY(P80), label="centre")
layer("mill", "street", [rect(513, 1820, 852, 1843)], STAY(P80), label="mill")
layer("ferrier_lane", "street", [rect(683, 1626, 691, 1820)], STAY(P80))
# today's roads (OpenStreetMap centerlines in local ft), drawn at a traveled width as quads per segment.
# The plat gave street rights of way about 66 ft wide; the roads run inside them, so buildings set near the
# lot line no longer sit "in" the street.
WID = {"Metz Road": 22, "South 800 E": 20, "East 207 South": 16}   # unnamed lanes 12
def road_quads(pts, wft):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy)
        if L < 1: continue
        ux, uy = dx / L, dy / L; nx, ny = -uy * wft / 2, ux * wft / 2; e = wft / 2
        a0, a1 = (x0 - ux * e, y0 - uy * e), (x1 + ux * e, y1 + uy * e)
        out.append([P(a0[0] - nx, a0[1] - ny), P(a0[0] + nx, a0[1] + ny), P(a1[0] + nx, a1[1] + ny), P(a1[0] - nx, a1[1] - ny), P(a0[0] - nx, a0[1] - ny)])   # same winding as the plat rects
    return out
def clip_pts(pts):
    # densify long segments that cross the plate edge so the road reaches it
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) // 40))
        for k in range(n): 
            x, y = x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n
            if inside(x, y, -20): out.append((x, y))
    if pts and inside(*pts[-1], -20): out.append(tuple(pts[-1]))
    return out
for k, r in enumerate(json.load(open(sys.argv[3]))):
    pts = clip_pts(r["pts"])
    if len(pts) < 2: continue
    layer(f"road_{k}", "street", road_quads(pts, WID.get(r["name"], 12)), [[ROADS, NOW, "solid"]])

# alleys and lanes: traced on the plat, gone today
layer("orig_alley", "alley", [rect(355, 1485, 779, 1493), rect(650, 1393, 655, 1586)], FATE(P54), gone=True)
layer("goodale_alleys", "alley", [rect(524, 1125, 737, 1156), rect(620, 1062, 627, 1352), rect(524, 1252, 737, 1262)], FATE(P80), gone=True)
layer("ferrier_alley", "alley", [rect(514, 1720, 852, 1728)], FATE(P80), gone=True)

# lots: the blocks stay as ground; the lot lines read as traces after the plat years
LOTS = lambda a: [[a, NOW, "solid"]]
layer("blocks_original", "block", [rect(355, 1393, 483, 1485), rect(355, 1493, 483, 1586), rect(521, 1393, 650, 1485), rect(521, 1493, 650, 1586),
      rect(655, 1393, 779, 1485), rect(655, 1493, 779, 1586)], LOTS(P54), label="original")
layer("blocks_goodale", "block", [rect(524, 1062, 620, 1125), rect(627, 1062, 737, 1125), rect(524, 1156, 620, 1252), rect(627, 1156, 737, 1252),
      rect(524, 1262, 620, 1352), rect(627, 1262, 725, 1352)], LOTS(P80), label="goodale")
layer("blocks_ferrier", "block", [rect(514, 1626, 683, 1720), rect(691, 1626, 852, 1720), rect(514, 1728, 683, 1820), rect(691, 1728, 852, 1820)], LOTS(P80), label="ferrier")
layer("blocks_barcalow", "block", [rect(513, 1843, 776, 1936), rect(513, 1936, 776, 2030)], LOTS(P80), label="barcalow")
def lines_ot():
    out = []
    for (y0, y1) in ((1393, 1485), (1493, 1586)):
        out += [seg(x, y0, x, y1) for x in [387, 419, 451, 553, 585, 618, 686, 717, 748]]
    return out
def lines_add():
    out = []
    out += [seg(x, 1262, x, 1352) for x in [556, 588, 660, 692]]
    out += [seg(x, 1156, x, 1252) for x in [663, 695, 728]] + [seg(524, y, 620, y) for y in [1191, 1222]]
    out += [seg(x, 1062, x, 1125) for x in [665, 698, 728]] + [seg(524, 1096, 620, 1096)]
    out += [seg(x, 1626, x, 1720) for x in [552, 584, 615, 649, 725, 756, 788, 818]]
    out += [seg(x, 1728, x, 1820) for x in [613, 647, 720, 754, 786, 816]] + [seg(514, y, 613, y) for y in [1761, 1791]]
    out += [seg(x, 1843, x, 2030) for x in [557, 590, 621, 651, 684, 721, 752]]
    return out
layer("lotlines_original", "lotline", lines_ot(), [[P54, NOW, "solid"]])
layer("lotlines_additions", "lotline", lines_add(), [[P80, NOW, "solid"]])
layer("tracts", "tract", [rect(352, TOP, 483, 1355), rect(526, TOP, 741, 1062),
      [pp(741, TOP), pp(988, TOP), pp(988, 1586), pp(818, 1586), pp(818, 1355), pp(741, 1355), pp(741, TOP)],
      rect(349, 1626, 400, 2030), rect(400, 1626, 482, 1725), rect(385, 1844, 482, 1936), rect(852, 1626, 972, 1833), rect(776, 1843, 972, 2030),
      seg(526, 908, 741, 908), seg(526, 985, 741, 985)], [[P80, P80 + 1, "solid"]])

labels = {k: pp(*v) for k, v in {
    "original": (605, 1540), "goodale": (630, 1200), "ferrier": (600, 1690), "barcalow": (645, 1940),
    "washington": (640, 1374), "main": (700, 1606), "mill": (580, 1831), "water": (798, 1470), "centre": (497, 1900), "ns": (502, 1150),
}.items()}

# ---------- buildings ----------
buildings = []
def bld(id, text, spans, *, at=None, ring=None, form=None, h=None, roof="gable", turn=0.0, gone=True, extra=None, kind=None):
    b = {"id": id, "text": text, "spans": spans, "gone": gone, "roof": roof}
    if at is not None: b["at"] = at
    if ring is not None: b["ring"] = ring
    if form is not None: b["form"] = form
    if h is not None: b["h"] = h
    if turn: b["turn"] = turn
    if kind: b["kind"] = kind
    if extra: b.update(extra)
    buildings.append(b)

# 1880 plat symbols: solid in 1880 (the plat), unknown until the 1994 aerial, which shows none of them
# except where a later building stands on the site.
SYM = {"M12": (451, 1406), "M14": (737, 1332), "M15": (468, 1573), "M16": (464, 1640), "M17": (888, 1918),
       "gaskill_h": (367, 1652), "fast_h": (465, 1861), "wood_h": (867, 1645), "dean_h": (561, 1024)}
HALF_PI = math.pi / 2
# SCHEMATIC forms, feet: width, length, eave, ridge (not found in any record)
FORMS = {"house": [22, 30, 12, 20], "hotel": [32, 44, 22, 31], "store": [24, 48, 20, 28],
         "school": [26, 36, 12, 21], "sawmill": [26, 64, 10, 16]}
bld("M14", "school1880", [[1880, 1881, "solid"], [1881, 1922, "probable"]], at=pp(*SYM["M14"]), form=FORMS["school"], turn=HALF_PI)
bld("M15", "hotel1880", [[1880, 1886, "solid"], [1886, 1938, "probable"]], at=pp(*SYM["M15"]), form=FORMS["hotel"])
bld("M16", "store1880", [[1880, 1886, "solid"], [1886, 1890, "probable"]], at=pp(*SYM["M16"]), form=FORMS["store"], turn=HALF_PI)
bld("M17", "sawmill", [[1880, 1886, "solid"]], at=pp(*SYM["M17"]), form=FORMS["sawmill"], turn=HALF_PI, extra={"stack": 40})
for k in ["gaskill_h", "wood_h", "dean_h"]:
    bld(k, k, [[1880, 1881, "solid"], [1881, 1925 if k == "gaskill_h" else 1938, "probable"]], at=pp(*SYM[k]), form=FORMS["house"])

# today's outlines (OpenStreetMap). Read against the April 1994 aerial: seen = a building stands on the
# outline in 1994; new = no building there in 1994; the rest could not be read (outside the 1994 view or unclear).
osm = json.load(open(sys.argv[2]))
SEEN94 = {1, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 28, 29, 35, 36, 37, 38, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59}
NEW94 = {34}   # no building on the outline in 1994; built date not found
# Read against the 1951 aerial (about 2.4 ft per pixel): a roof shows on the outline. Most houses sit under trees
# at that scale, so an outline missing here is unclear, not absent.
SEEN51 = {5, 9, 10, 11, 12, 14, 49, 50}
# Read against Spencer's 1960s view of the core (about 0.9 ft per pixel, year not given). It shows two houses (M66, M67)
# that neither the 1960 air photos nor the 1961 field check behind the second USGS sheet show, so it is taken as 1962.
V60 = 1962
SEEN60 = {3, 4, 13, 15, 16, 19, 20}
# The two USGS 1:24,000 sheets, fitted by ten road junctions and road edges each: Metz, surveyed 1938 (17 ft rms), and
# Edon, air photos 1960 and field check 1961 (11 ft rms). Building squares are symbols pushed back from the road casings,
# so each was matched to today's outline by side of road and order. A building on both sheets stood in 1951.
MAP38 = {4, 6, 7, 9, 11, 15, 16, 18, 19, 20, 21, 25, 26, 30, 35, 49, 50, 51, 52, 55, 56, 57, 61}
# osm54 is a metal garage in the street photographs, so the 1938 and 1960 symbol there is a building before it (M104).
MAP60 = {3, 5, 14, 24, 38, 41, 45}   # on the 1960 sheet and not on the 1938 one
NAMED = {1: "M12", 2: "M47", 7: "M56", 9: "M48", 10: "M48w", 40: "M54", 58: "M53", 59: "M40"}
# Build years judged from Spencer's street photographs (images of 2019 to 2024): form, windows, porch. Each is a guess good to
# perhaps fifteen years, and the house is drawn pale from that year until the 1938 survey records it.
EST = {50: 1890, 51: 1885, 11: 1890, 16: 1890, 18: 1885, 56: 1890, 57: 1890, 12: 1900, 21: 1905, 35: 1905, 52: 1910, 55: 1915, 7: 1890}
NOVIEW = {4, 6, 15, 20, 25, 26, 30, 49}   # on the 1938 sheet, no clear photograph: pale from 1910, the middle of 1880 to 1938
def obb(ring):
    pts = np.array(ring[:-1] if ring[0] == ring[-1] else ring, float)
    best = None
    for i in range(len(pts)):
        d = pts[(i + 1) % len(pts)] - pts[i]
        a = math.atan2(d[1], d[0])
        c, s = math.cos(a), math.sin(a)
        r = pts @ np.array([[c, s], [-s, c]]).T
        w, l = np.ptp(r[:, 0]), np.ptp(r[:, 1])
        if best is None or w * l < best[0]:
            ctr = np.array([(r[:, 0].max() + r[:, 0].min()) / 2, (r[:, 1].max() + r[:, 1].min()) / 2])
            cc, ss = math.cos(a), math.sin(a)
            centre = np.array([ctr[0] * cc - ctr[1] * ss, ctr[0] * ss + ctr[1] * cc])
            best = (w * l, w, l, a, centre)
    return best[1:]
def rect(E0, E1, N0, N1): return [P(E0, N0), P(E1, N0), P(E1, N1), P(E0, N1), P(E0, N0)]
kept = 0
for i, b in enumerate(osm):
    Ec, Nc = b["c"]
    if not inside(Ec, Nc, 25): continue
    tag = b["tags"].get("building", "yes"); lv = b["tags"].get("building:levels")
    w, l, ang, c = obb(b["ring"])          # w along ang (local ft, counterclockwise from east)
    ring = [P(E, N) for E, N in b["ring"]]
    key = NAMED.get(i)
    if i == 1:   # the Christian church, split by the church history (1993): body 1864, steeple and entry 1901, 20 x 50 ft north addition 1956
        Es = [E for E, N in b["ring"]]; Ns = [N for E, N in b["ring"]]
        e0, e1, ntop = min(Es), max(Es), max(Ns)
        nmain = min(N for N in Ns if N > min(Ns) + 5)   # south wall of the main block; the lowest N is the entry projection
        nadd = ntop - 20
        sp = [[1864, 1880, "probable"], [1880, 1881, "solid"], [1881, 1938, "probable"], [1938, NOW, "solid"]]
        body = rect(e0, e1, nmain, nadd)
        bld("M12", "M12", sp, ring=body, h=0, roof="church", gone=False,
            extra={"obb": {"c": P((e0 + e1) / 2, (nmain + nadd) / 2), "w": round((e1 - e0) * FT, 2), "l": round((nadd - nmain) * FT, 2), "ang": 0.0}, "seen94": True, "osm": b["id"]})
        tw0, tw1, tn0 = e1 - 20, e1, min(Ns)
        bld("M12t", "M12t", [[1901, 1951, "probable"], [1951, NOW, "solid"]], ring=rect(tw0, tw1, tn0, nmain), h=0, roof="tower", gone=False,
            extra={"obb": {"c": P((tw0 + tw1) / 2, (tn0 + nmain) / 2), "w": round((tw1 - tw0) * FT, 2), "l": round((nmain - tn0) * FT, 2), "ang": 0.0}})
        bld("M12a", "M12a", [[1956, NOW, "solid"]], ring=rect(e0, e1, nadd, ntop), h=16, roof="gable", gone=False,
            extra={"obb": {"c": P((e0 + e1) / 2, (nadd + ntop) / 2), "w": round((e1 - e0) * FT, 2), "l": round((ntop - nadd) * FT, 2), "ang": 0.0}})
        kept += 1
        continue
    if i == 59:   # the 1915-16 school: the south building, flat roofs behind parapets (postcard; cover of Metz School Memoirs)
        spans = [[1916, NOW, "solid"]]; h, roof = 23, "gable"
    elif i == 58:  # the gym, behind the school: a long pitched roof (Metz School Memoirs); the north arm of the L on the 1938 sheet
        # added in 1936 (Morley 1956, 46); the 1922 yearbook says the teams had no gym and used the auditorium
        spans = [[1936, NOW, "solid"]]; h, roof = 26, "gable"
    elif i == 1:   # the Christian church: building 1864 (reported); on the 1880 plat; today's form
        spans = [[1864, 1880, "probable"], [1880, 1881, "solid"], [1881, 1938, "probable"], [1938, NOW, "solid"]]; h, roof = None, "church"
    elif i == 2:   # firehouse: today's building from the 2003 view
        spans = [[2003, NOW, "solid"]]; h, roof = 20, "flat"
    elif i == 40:
        spans = [[2020, NOW, "solid"]]; h, roof = 18, "gable"
    elif i in NEW94:
        spans = [[2025, NOW, "solid"]]; h, roof = 14, "gable"
    elif i in MAP38:
        f = EST.get(i, 1910 if i in NOVIEW else None)
        spans = ([[f, 1938, "probable"]] if f else []) + [[1938, NOW, "solid"]]; h, roof = None, None
    elif i in SEEN51:
        spans = [[1951, NOW, "solid"]]; h, roof = None, None
    elif i in MAP60:
        spans = [[1951, 1960, "probable"], [1960, NOW, "solid"]]; h, roof = None, None
    elif i in SEEN60:
        spans = [[V60, NOW, "solid"]]; h, roof = None, None
    elif i in SEEN94:   # on neither sheet: not drawn in 1951
        spans = [[V60, 1994, "probable"], [1994, NOW, "solid"]]; h, roof = None, None
    else:
        spans = [[2025, NOW, "solid"]]; h, roof = None, None
    if i == 12: spans = [[1900, 1951, "probable"], [1951, NOW, "solid"]]
    if i == 9: spans = [[1902, 1938, "probable"], [1938, NOW, "solid"]]   # the 1902 newspaper walk puts the hotel on this corner; reported to be the old store or hotel; on the 1938 sheet
    # forms read from Street View (Spencer's walk through Metz, 2023 and 2024 images; heights schematic)
    SV = {9: ("hip", 30),       # Metz Apartments: two tall frame stories under a flared hipped roof
          10: ("flat", 14),     # one-story orange brick storefront with a parapet, attached to the apartments
          12: ("flat", 17),     # weathered board building with a flat false front, east of a frame house on the south side of Main
          52: ("gambrel", 24),  # two-story gambrel-roofed house at the corner of Main and 193 S
          35: ("gable", 20),    # one-and-a-half-story house with a metal roof
          2: ("gable", 22)}     # firehouse: two-bay pole building with an older gabled bay on its north side
    if i in SV: roof, h = SV[i]
    if h is None:
        h = {"2": 24, "1": 14}.get(lv, {"garage": 11, "shed": 9, "house": 20, "church": 0}.get(tag, 14))
    if roof is None:
        roof = "gable" if tag in ("house", "garage", "shed") or lv else "flat"
        if tag == "yes" and not lv: roof = "gable"
    text = key or ("osm_" + ("house" if tag in ("house", "apartments") else "garage" if tag in ("garage", "shed") else "building"))
    bld(key or f"osm{i}", text, spans, ring=ring, h=h, roof=roof, gone=False,
        extra={"obb": {"c": P(*c), "w": round(w * FT, 2), "l": round(l * FT, 2), "ang": round(ang, 4)},
               **({"est": EST[i]} if i in EST else {}), "seen94": i in SEEN94, "seen51": i in SEEN51, "seen60": i in SEEN60, "map38": i in MAP38, "map60": i in MAP60, "osm": b["id"]})
    kept += 1

# Lost buildings traced from the 1960s view (local ft, E and N of the corner), checked against 1951 and 1994.
def rect(E0, E1, N0, N1): return [P(E0, N0), P(E1, N0), P(E1, N1), P(E0, N1), P(E0, N0)]
LOST = [  # id, ring, height, roof, spans
    ("M62", rect(30, 62, -95, -14), 26, "flat", [[1897, 1938, "probable"], [1938, 1994, "solid"]]),    # hardware by the 1902 order (1897 directory); on both sheets; SE corner block, west section: a mass in 1951, clear in the 1960s, gone by Apr 1994
    ("M63", rect(62, 95, -95, -14), 26, "flat", [[1897, 1938, "probable"], [1938, 1994, "solid"]]),   # SE corner block, east section
    ("M64", rect(98, 131, 50, 98), 16, "flat", [[1902, 1951, "probable"], [1951, 1994, "solid"]]),     # NE row, east of the storefront: a roof in 1951 and the 1960s, gone by 1994
    ("M65", rect(206, 272, -251, -205), 18, "flat", [[V60, 1995, "solid"]]),  # light-roofed building east of the lane: 1960s; a roof on the site in 1994; not standing today
    ("M66", rect(-57, -24, -355, -332), 20, "gable", [[V60, 1970, "solid"]]), # house west of S 800 E: open ground in 1951, a house in the 1960s, not standing today
]
for k, ring, h, roof, spans in LOST:
    xs = [p[0] for p in ring[:-1]]; zs = [p[1] for p in ring[:-1]]
    bld(k, k, spans, ring=ring, h=h, roof=roof,
        extra={"obb": {"c": [round(sum(xs) / 4, 2), round(sum(zs) / 4, 2)], "w": round(max(xs) - min(xs), 2), "l": round(max(zs) - min(zs), 2), "ang": 0.0}})

# The ball field backstop, remembered by Spencer Ferrier from the 1990s at the corner of the school lane and Main Street. Metz had a
# baseball team by 1921 (yearbooks of 1922, 1952 and 1953), so it is drawn pale before the 1980s. Position good to about 30 ft.
# ang is the way it faces, northeast across the open field. First and last years not found.
bx, bz = P(512, 62)
bld("M105", "M105", [[1950, 1980, "probable"], [1980, 2000, "solid"]], ring=[[round(bx + a, 2), round(bz + b, 2)] for a, b in ((-4, -4), (4, -4), (4, 4), (-4, 4), (-4, -4))],
    h=17, roof="backstop", extra={"obb": {"c": [round(bx, 2), round(bz, 2)], "w": 2.1, "l": 8.4, "ang": 0.7854}})

# Mapped buildings with no outline today, placed from the two sheets (local ft). A symbol gives a position, not a size, so
# they take the schematic forms used for the 1880 plat symbols. Each position is corrected by the offset of the matched
# symbols beside it; good to about 25 ft. After the 1961 field check their fate is not found, except where noted.
OUTB = [24, 34, 9, 16]
BOTH = [[1938, 1962, "solid"], [1962, 1970, "probable"]]
GONE51 = [[1938, 1951, "solid"]]                  # on the 1938 sheet; open ground in 1951 and absent in 1960
ONLY60 = [[1951, 1960, "probable"], [1960, 1962, "solid"], [1962, 1970, "probable"]]
MAPPED = [  # id, E, N, form, house on a north-south street, spans
    ("M60", 220, -43, "house", False, BOTH), ("M83", -200, 68, "house", False, BOTH), ("M84", -70, 190, "house", True, GONE51),
    ("M85", -351, 48, "out", True, BOTH), ("M86", -61, -319, "house", True, GONE51), ("M88", 219, 435, "house", False, BOTH),
    ("M89", 346, 456, "out", True, BOTH), ("M90", 28, 688, "house", True, BOTH), ("M91", 25, 789, "house", True, BOTH),
    ("M92", 23, 872, "house", True, BOTH), ("M93", 15, 946, "house", True, [[1938, 1951, "solid"], [1951, 1960, "probable"]]),
    ("M94", 778, 127, "house", False, BOTH), ("M95", 910, 125, "house", False, GONE51), ("M96", 424, -43, "house", False, BOTH),
    ("M97", 496, -40, "house", False, BOTH), ("M98", 236, -278, "house", False, BOTH), ("M99", 142, -393, "house", False, BOTH),
    ("M100", 340, -376, "house", False, BOTH), ("M101", -302, 316, "out", False, ONLY60), ("M102", -458, -146, "out", False, ONLY60),
    ("M103", 1120, 250, "out", False, ONLY60), ("M104", 38, 224, "house", False, [[1938, 1962, "solid"]])]
FORMS["out"] = OUTB
# Homes before the 1938 survey (Spencer, 2026-12-23: superimpose homes where there is evidence of lots with homes). The rule: a
# platted lot carries a pale home from the years the village filled in if a later record marks a building on it. The start years are
# drawing choices: Main Street lots first, then the additions, all by 1880; the outlying tracts, where the plat marks only four
# houses, not before the late 1880s. EARLY extends the houses known only from the surveys; the H homes stand before a house that
# a photograph (or no photograph) dates later.
EARLY = {"M83": 1860, "M84": 1868, "M60": 1868, "M96": 1872, "M97": 1874, "M98": 1877, "M99": 1876, "M100": 1878, "M88": 1874,
         "M90": 1872, "M91": 1875, "M92": 1878, "M86": 1890, "M93": 1890, "M94": 1890, "M95": 1895, "M104": 1864}
from shapely.geometry import Polygon as SP
from shapely.ops import unary_union
STREETS = unary_union([SP(q).buffer(0) for l in layers if l["kind"] == "street" and not l["id"].startswith("road_") for q in l["geom"]])
ROT = math.atan2(B, A)
def quad(at, form, turn):
    w, l = form[0] * FT / 2, form[1] * FT / 2; a = ROT + turn; ca, sa = math.cos(a), math.sin(a)
    return SP([(at[0] + x * ca + z * sa, at[1] - x * sa + z * ca) for x, z in ((-w, -l), (w, -l), (w, l), (-w, l))])
def body(b): return SP(b["ring"]) if "ring" in b else quad(b["at"], b["form"], b.get("turn", 0))
def clear(at, form, turn, spans=None, gap=1.5):
    """the nearest spot clear of the platted streets (and, with spans, of the buildings standing in the same years)"""
    solid = STREETS
    if spans:
        a, z = spans[0][0], spans[-1][1]
        solid = unary_union([STREETS] + [body(b) for b in buildings if b["spans"][0][0] < z and b["spans"][-1][1] > a])
    for r in range(0, 60):
        for t in range(0, 360, 15) if r else (0,):
            q = [at[0] + r * 0.5 * math.cos(math.radians(t)), at[1] + r * 0.5 * math.sin(math.radians(t))]
            if quad(q, form, turn).buffer(gap).intersection(solid).is_empty:
                return [round(q[0], 2), round(q[1], 2)]
    raise SystemExit(f"no clear spot near {at}")
for k, Em, Nm, form, _along, spans in MAPPED:
    ew = Nm in (48, 456)   # these two lie along an east-west street
    if k in EARLY: spans = [[EARLY[k], 1938, "probable"]] + spans
    bld(k, k, spans, at=clear(P(Em, Nm), FORMS[form], HALF_PI if ew else 0.0), form=FORMS[form], turn=HALF_PI if ew else 0.0)
# the house southwest of the corner: on both sheets, a roof in 1994, and a red roof today that the outline data misses
r87 = rect(-235, -211, -148, -108)
bld("M87", "M87", [[1925, 1938, "probable"], [1938, NOW, "solid"]], ring=r87, h=20, roof="gable", gone=False,
    extra={"est": 1925, "obb": {"c": P(-223, -128), "w": round(24 * FT, 2), "l": round(40 * FT, 2), "ang": 0.0}})
# the empty frame house on the 1880 Fast site: in the street photographs of 2023, in the 2017 lidar (roof about 23 ft up, sheds behind
# about 16 ft), and the "M67" roof of the 1960s view, which was these sheds and this house traced about 7 ft off
FASTSP = [[1880, 1881, "solid"], [1881, V60, "probable"], [V60, NOW, "solid"]]
for k, x0, x1, z0, z1, h in (("fast_h", -118.8, -110.4, 160.6, 169.0, 23), ("fast_s", -122.4, -117.5, 169.4, 178.6, 15)):
    bld(k, k, FASTSP if k == "fast_h" else FASTSP[2:], ring=[[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], h=h, roof="gable", gone=False,
        extra={"obb": {"c": [round((x0 + x1) / 2, 2), round((z0 + z1) / 2, 2)], "w": round(x1 - x0, 2), "l": round(z1 - z0, 2), "ang": 0.0}})
# Main Street shops with no later outline (Spencer, 2026-12-27: locate the businesses). The Steuben Republican of May 14, 1902 names the
# shops of East Main Street in order. South side, west to east: hardware (M62), Ferrier block (M63), meat (osm11), drugs (osm12), harness
# (M60, on the 1938 sheet; the Burch building was a grocery until 1942), then these four, which no 1938 symbol marks. North side: hotel
# (M48), general store in the Odd Fellows block, implements (M64). The order is recorded; the spots along the street are inferred.
FORMS["shop"] = [22, 38, 12, 19]; FORMS["block"] = [36, 54, 22, 28]
for k, Em, Nm, form, a, z in (("S01", 246, -46, "shop", 1897, 1938), ("S02", 270, -46, "shop", 1897, 1938), ("S03", 314, -46, "shop", 1897, 1938),
                              ("S04", 338, -46, "shop", 1897, 1938), ("S05", 77, 69, "block", 1902, 1951)):
    bld(k, k, [[a, z, "probable"]], at=P(Em, Nm), form=FORMS[form])
# homes on lots, each before the house that stands there later: outline number, first year
EARLIER = {49: 1856, 4: 1857, 50: 1858, 51: 1862, 55: 1864, 11: 1866, 52: 1866, 56: 1870, 57: 1870, 15: 1870, 35: 1870, 18: 1873,
           25: 1874, 26: 1875, 20: 1876, 30: 1877, 21: 1878, 61: 1879}
# homes from the rows of dwellings on the 1936 mail and school bus map that the 1938 survey does not place: x, z, first year
ROWS36 = [(-150.0, 15.0, 1862), (-141.0, 57.0, 1888), (-121.0, 84.0, 1888), (-120.0, 190.0, 1892)]
SHAPES = [[20, 28, 12, 20], [18, 26, 10, 18], [22, 30, 12, 21]]
byid = {b["id"]: b for b in buildings}; hn = 0
def home(text, at, a, z):
    global hn
    hn += 1; f = SHAPES[hn % 3]; sp = [[a, z, "probable"]]
    bld(f"H{hn:02d}", text, sp, at=clear(at, f, 0.0, sp, 1.0), form=f)
for i, a in sorted(EARLIER.items(), key=lambda t: t[1]):
    b = byid.get(f"osm{i}"); home("home", b["obb"]["c"], a, b["spans"][0][0])
for x, z, a in ROWS36: home("home36", [x, z], a, 1938)

# ---------- places off the plate (edge arrows), local ft direction and years ----------
arrows = [
    {"id": "angola", "dir": [-1, 0], "spans": [[1835, NOW, "solid"]]},
    {"id": "letcher", "dir": [0, -1], "spans": [[1841, 1854, "solid"]]},
    {"id": "ferrierstore", "dir": [1, 0], "spans": [[1849, 1873, "solid"]]},
    {"id": "ubchurch", "dir": [1, 0], "spans": [[1861, NOW, "solid"]]},
    {"id": "peppermill", "dir": [1, 0], "spans": [[1844, 1857, "solid"]]},
    {"id": "gristmill", "dir": [1, 0], "spans": [[1880, 1886, "solid"]]},
    {"id": "us20", "dir": [0, 1], "spans": [[1926, NOW, "solid"]]},
    {"id": "sjv", "dir": [-0.35, 1], "spans": [[1915, 1919, "solid"]]},   # St. Joseph Valley Railway, 1.5 mi north
    {"id": "tollroad", "dir": [0.6, 1], "spans": [[1956, NOW, "solid"]]},
]

out = {"frame": {"E0": E0, "N0": N0, "size_ft": SIZE, "units": "m", "x": "east", "z": "south", "now": NOW},
       "transform": {"a": A, "b": B}, "dem": dem, "layers": layers, "labels": labels,
       "buildings": buildings, "arrows": arrows, "corner": P(0, 0)}
json.dump(out, open("src/cases/metz/geo/town.json", "w"), separators=(",", ":"))
print("grid", n, "layers", len(layers), "buildings", len(buildings), "osm kept", kept)
