import re
# Build the two plate levels that pull back from the crossroads (Session 3):
#   hinterland: 5 km square around Metz on the 1 m LiDAR (USGS 3DEP 2017), sampled at 20 m
#   county: Steuben County, drawn flat (no relief at this scale)
# Lines and areas: Census TIGER 2024 (roads, linear and area water, county subdivisions, places, rails).
# Sites: local feet E/N of the Metz corner, from the case profile and metz-buildings.csv.
# Output: src/cases/metz/geo/hinterland.json and county.json, plate meters, x east, z south.
# Usage: python3 -I scripts/build-levels.py <dem-1m-utm16.tif> <tiger dir> <places shp> <rails shp>
import json, sys
import numpy as np, rasterio, shapefile, pyproj
from shapely.geometry import shape, box, mapping, Point, LineString
from shapely.ops import unary_union, transform as shp_transform
from scipy.ndimage import gaussian_filter, map_coordinates

DEM, TIG, PLACES, RAILS = sys.argv[1:5]
to_utm = pyproj.Transformer.from_crs(4269, 26916, always_xy=True).transform
spcs_utm = pyproj.Transformer.from_crs(2965, 26916, always_xy=True).transform
CX_SP, CY_SP = 554664.1845, 2320410.7092
def local_ft_to_utm(E, N): return spcs_utm(CX_SP + E, CY_SP + N)
NOW = 2027

def read(name):
    r = shapefile.Reader(f"{TIG}/{name}")
    return [(shp_transform(to_utm, shape(s.__geo_interface__)), rec.as_dict()) for s, rec in zip(r.shapes(), r.records())]

def lines_of(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [list(g.coords)]
    if g.geom_type in ('MultiLineString', 'GeometryCollection'): return [c for p in g.geoms for c in lines_of(p)]
    if g.geom_type in ('Polygon',): return [list(g.exterior.coords)]
    if g.geom_type == 'MultiPolygon': return [list(p.exterior.coords) for p in g.geoms]
    return []

def polys_of(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if g.geom_type in ('MultiPolygon', 'GeometryCollection'): return [q for p in g.geoms for q in polys_of(p)]
    return []

roads = read('tl_2024_18151_roads.shp')
lwater = read('tl_2024_18151_linearwater.shp')
awater = read('tl_2024_18151_areawater.shp')
cousub = [(g, r) for g, r in read('tl_2024_18_cousub.shp') if r['COUNTYFP'] == '151']
county = unary_union([g for g, _ in cousub])

def plate(frame_box, cx, cy, simplify):
    P = lambda x, y: [round(x - cx, 1), round(-(y - cy), 1)]
    def pts(coords): return [P(x, y) for x, y, *_ in coords]
    def clip_lines(g): return [pts(c) for c in lines_of(g.intersection(frame_box).simplify(simplify)) if len(c) > 1]
    return P, pts, clip_lines

def road_class(r):
    n, m = (r['FULLNAME'] or ''), r['MTFCC']
    if m == 'S1100': return 'toll' if 'Toll' in n or 'I- 80' in n or 'I- 90' in n else 'interstate'
    if 'US Hwy 20' in n: return 'us20'
    if m == 'S1200': return 'state'
    return 'local'

def road_spans(cls, name):
    """Years each road class or named road appears (sources in the case profile, 'Road dates')."""
    n = name or ''
    if cls == 'us20': return [[1917, NOW, 'solid']]          # State Road 25 from 1917, signed US 20 in 1926
    if cls == 'toll': return [[1956, NOW, 'solid']]          # opened South Bend to the Ohio line Aug 16, 1956
    if cls == 'interstate': return [[1964, 1967, 'probable'], [1967, NOW, 'solid']]  # built in stages north of Auburn after Nov 1963; Angola to Michigan opened Nov 1967
    if cls == 'state':
        if re.search(r'Maumee St', n): return [[1917, NOW, 'solid']]                      # US 20 through Angola
        if re.search(r'Old US Hwy 27|State Rd 127|State Rd 427|Wayne St', n): return [[1918, NOW, 'solid']]  # old US 27: state road 1918, US 27 1926 to 1967
        if re.search(r'State Rd 120|Toledo St', n): return [[1937, NOW, 'solid']]        # SR 120 from 1937
        if re.search(r'(^|\s)State Rd 1$', n): return [[1930, NOW, 'solid']]             # SR 1 north segment, late 1920s to 1930 (reported)
        return [[2026, NOW, 'solid']]                                                    # other state roads: dates not found
    return None

ROAD_SPANS = {
    'us20': [[1917, NOW, 'solid']],            # State Road 25 from 1917, signed US 20 in 1926
    'toll': [[1956, NOW, 'solid']],            # opened Aug 16, 1956, South Bend to the Ohio line (reported)
    'interstate': [[1964, 1967, 'probable'], [1967, NOW, 'solid']],  # I-69, Angola to Michigan opened Nov 1967
    'state': [[2026, NOW, 'solid']],           # numbered state roads: dates not found
    'local': [[1880, NOW, 'solid']],           # the 1880 township maps draw the section-line roads
}

# St. Joseph Valley Railway, LaGrange through Angola to Columbia, Ohio: open to Columbia in 1915, abandoned in 1918
# (Indiana Historical Society, collection P 0676). The route is traced by hand (about 10 m) from the bank and cuts that
# show on the 2017 USGS 1 m elevation model, checked against the 1938 to 1942 USGS sheets. UTM 16N meters. West of
# Angola it is not traced, so it is not drawn there.
SJV = [(667680, 4612357), (669557, 4611736), (670167, 4611567), (670805, 4611391), (671640, 4611397), (672672, 4611431),
       (673583, 4611455), (674395, 4611500), (675351, 4611540), (676004, 4611576), (676763, 4611600), (677599, 4611634),
       (677987, 4611662), (678427, 4611682), (678927, 4611708), (679187, 4611772), (679387, 4611832), (679587, 4611852),
       (679997, 4611822), (680207, 4611786), (680667, 4611726), (680947, 4611702), (681067, 4611702), (681497, 4611826),
       (681727, 4611876), (681957, 4611866), (682177, 4611898), (682507, 4611906), (682877, 4611928)]
SJV_RUN, SJV_TRACE = [[1915, 1919, 'solid']], [[1919, NOW, 'solid']]
def sjv_lines(clip):
    g = LineString(SJV)
    return [{"cls": c, "pts": l, "spans": s, "name": "St. Joseph Valley Railway"} for c, s in (("rail", SJV_RUN), ("oldgrade", SJV_TRACE)) for l in clip(g)]

# ---------------- hinterland ----------------
src = rasterio.open(DEM)
b = src.bounds
HX, HY, HS = (b.left + b.right) / 2, (b.bottom + b.top) / 2, 5000.0
frame = box(HX - HS / 2, HY - HS / 2, HX + HS / 2, HY + HS / 2)
P, pts, clip = plate(frame, HX, HY, 3)
z = gaussian_filter(src.read(1).astype(float), 6)
STEP = 20.0
n = int(HS / STEP) + 1
xs = np.linspace(-HS / 2, HS / 2, n)
X, Z = np.meshgrid(xs, xs)
cols = (HX + X - src.transform.c) / src.transform.a
rows = (src.transform.f - (HY - Z)) / -src.transform.e
elev = map_coordinates(z, [rows, cols], order=1, mode='nearest')   # nearest at the edge, not zero
dem = {"nx": n, "nz": n, "step": STEP, "min": round(float(elev.min()), 2), "z": [round(float(v), 1) for v in elev.ravel()]}
lines = []
for g, r in roads:
    if not g.intersects(frame): continue
    c = road_class(r)
    for l in clip(g): lines.append({"cls": c, "pts": l, "spans": road_spans(c, r["FULLNAME"]) or ROAD_SPANS[c], "name": r['FULLNAME'] or ''})
for g, r in lwater:
    if not g.intersects(frame): continue
    for l in clip(g): lines.append({"cls": "stream", "pts": l, "spans": [[1835, NOW, 'solid']], "name": r['FULLNAME'] or ''})
for g, r in cousub:
    if r['NAME'] not in ('York', 'Richland', 'Otsego', 'Steuben', 'Clear Lake', 'Scott'): continue
    for l in clip(g.boundary): lines.append({"cls": "township", "pts": l, "spans": [[1835, NOW, 'solid']], "name": ''})
lines += sjv_lines(clip)
areas = []
for g, r in awater:
    gi = g.intersection(frame)
    for p in polys_of(gi):
        if p.area < 400: continue
        areas.append({"cls": "lake", "ring": pts(p.simplify(2).exterior.coords), "spans": [[2026, NOW, 'solid']] if (r['FULLNAME'] or '') == '' and p.area < 6000 else [[1835, NOW, 'solid']], "name": r['FULLNAME'] or ''})
# sites (local ft from the profile and the buildings table) and when each stood
SITES = [
    ("metz", (150, -100), [[1854, NOW, 'solid']], 'village'),
    ("peppermill", (4970, 10), [[1844, 1857, 'probable']], 'mill'),
    ("gristmill", (5012, 258), [[1880, 1886, 'solid']], 'mill'),
    ("ferrierstore", (2997, -34), [[1849, 1873, 'probable']], 'store'),
    ("letcher", (764, -4020), [[1841, 1854, 'probable']], 'store'),
    ("ubchurch", (2790, -607), [[1861, 1880, 'probable'], [1880, NOW, 'solid']], 'church'),
    ("schoolYork", (-512, 4854), [[1880, 1919, 'solid']], 'school'),
    ("schoolRichland", (1921, -4976), [[1880, 1919, 'solid']], 'school'),
]
sites = []
for sid, (E, N), spans, kind in SITES:
    x, y = local_ft_to_utm(E, N)
    sites.append({"id": sid, "at": P(x, y), "spans": spans, "kind": kind})
sites.append({"id": "sjv", "at": P(680667, 4611726), "spans": [[1915, NOW, "solid"]], "kind": "rail"})
names = {}
for l in lines:
    if l["cls"] == "stream" and l["name"] and "Highway" not in l["name"]:
        names.setdefault(l["name"], []).append(l["pts"])
labels = []
# one label per stream: TIGER gives some reaches two names on the same line, so prefer a full
# name (Creek, Ditch, Branch) and drop any label within 400 m of one already placed
WATERWORD = ('Creek', 'Ditch', 'Drain', 'Branch', 'River', 'Brook')
def full(nm): return nm.replace(' Crk', ' Creek').replace('West Br', 'West Branch').replace('Mc Kain', 'McKain')
cands = sorted(names.items(), key=lambda kv: (not any(w in full(kv[0]) for w in WATERWORD), -sum(len(x) for x in kv[1])))
for nm, ls in cands:
    longest = max(ls, key=len)
    at = longest[len(longest) // 2]
    if any(l["cls"] == "water" and ((l["at"][0] - at[0]) ** 2 + (l["at"][1] - at[1]) ** 2) ** 0.5 < 400 for l in labels):
        continue
    labels.append({"text": full(nm), "at": at, "cls": "water"})
us20 = [l for l in lines if l["cls"] == "us20"]
if us20:
    L = max(us20, key=len)["pts"]; labels.append({"text": "US 20", "at": L[len(L) // 3], "cls": "road", "spans": [[1926, NOW, "solid"]]})
toll = [l for l in lines if l["cls"] == "toll"]
if toll:
    L = max(toll, key=len)["pts"]; labels.append({"text": "Toll Road", "at": L[len(L) // 2], "cls": "road", "spans": ROAD_SPANS['toll']})
for g, r in cousub:
    if r['NAME'] in ('York', 'Richland'):
        c = g.intersection(frame).representative_point()
        labels.append({"text": f"{r['NAME']} Township", "at": P(c.x, c.y), "cls": "twp"})
hint = {"frame": {"size": HS, "units": "m", "cx": HX, "cy": HY, "now": NOW}, "dem": dem, "lines": lines, "areas": areas, "sites": sites, "labels": labels,
        "corner": P(*local_ft_to_utm(0, 0))}
json.dump(hint, open("src/cases/metz/geo/hinterland.json", "w"), separators=(",", ":"))
print("hinterland lines", len(lines), "areas", len(areas), "labels", len(labels))

# ---------------- county ----------------
minx, miny, maxx, maxy = county.bounds
CX, CY = (minx + maxx) / 2, (miny + maxy) / 2
size = max(maxx - minx, maxy - miny) * 1.06
cframe = county.buffer(30)
P, pts, clip = plate(cframe, CX, CY, 25)
lines = []
for g, r in roads:
    c = road_class(r)
    if c == 'local': continue
    for l in clip(g): lines.append({"cls": c, "pts": l, "spans": road_spans(c, r["FULLNAME"]) or ROAD_SPANS[c], "name": r['FULLNAME'] or ''})
for g, r in lwater:
    if r['MTFCC'] != 'H3010': continue
    for l in clip(g): lines.append({"cls": "stream", "pts": l, "spans": [[1835, NOW, 'solid']], "name": r['FULLNAME'] or ''})
for g, r in cousub:
    for l in clip(g.boundary): lines.append({"cls": "township", "pts": l, "spans": [[1835, NOW, 'solid']], "name": r['NAME']})
# rails today. The 1880 line (Fort Wayne, Jackson and Saginaw) ran through Angola, Pleasant Lake and Fremont:
# today's track through those three is drawn for it, as probable, from 1880.
rr = shapefile.Reader(RAILS)
towns = {}
pr = shapefile.Reader(PLACES)
for s, rec in zip(pr.shapes(), pr.records()):
    g = shp_transform(to_utm, shape(s.__geo_interface__))
    if g.intersects(county): towns[rec['NAME']] = (to_utm(float(rec['INTPTLON']), float(rec['INTPTLAT'])), rec['LSAD'])
fwjs_pts = [Point(*towns[t][0]) for t in ('Angola', 'Pleasant Lake', 'Fremont')]
bb = box(minx, miny, maxx, maxy)
for s, rec in zip(rr.shapes(), rr.records()):
    sb = s.bbox
    g0 = shape(s.__geo_interface__)
    if not g0.intersects(box(-85.25, 41.5, -84.78, 41.78)): continue
    g = shp_transform(to_utm, g0)
    if not g.intersects(county): continue
    near = sum(1 for p in fwjs_pts if g.distance(p) < 1500)
    y0, y1 = g.bounds[1], g.bounds[3]; x0, x1 = g.bounds[0], g.bounds[2]
    ns = (y1 - y0) > 1.5 * (x1 - x0)
    spans = [[1880, 2026, 'probable'], [2026, NOW, 'solid']] if near >= 1 and ns else [[2026, NOW, 'solid']]
    for l in clip(g): lines.append({"cls": "rail", "pts": l, "spans": spans, "name": rec['FULLNAME'] or ''})
areas = []
for g, r in awater:
    for p in polys_of(g.intersection(cframe)):
        if p.area < 60000: continue
        areas.append({"cls": "lake", "ring": pts(p.simplify(15).exterior.coords), "spans": [[1835, NOW, 'solid']], "name": r['FULLNAME'] or ''})
outline = [pts(p.exterior.coords) for p in polys_of(county.simplify(20))]
# the proposed southern line (1880 county map): position schematic, a straight line near the south edge
south = [P(minx + 800, miny + 2500), P(maxx - 400, miny + 2500)]
lines.append({"cls": "proposed", "pts": south, "spans": [[1880, 1881, 'unknown']], "name": ''})
TOWN_SPANS = {'Metz': [[1854, NOW, 'solid']], 'Angola': [[1835, NOW, 'solid']]}
sites, labels = [], []
for name in ('Metz', 'Angola', 'Hamilton', 'Fremont', 'Orland', 'Clear Lake', 'Hudson', 'Ashley', 'Pleasant Lake'):
    (x, y), lsad = towns[name]
    sp = TOWN_SPANS.get(name, [[1880, NOW, 'solid']])
    sites.append({"id": "town_" + name.replace(' ', ''), "at": P(x, y), "spans": sp, "kind": "seat" if name == 'Angola' else "metz" if name == 'Metz' else "town", "name": name})
lines += sjv_lines(clip)
sites.append({"id": "berlien", "at": P(676710, 4611599), "spans": SJV_RUN, "kind": "town", "name": "Berlien"})
labels.append({"text": "St. Joseph Valley Railway", "at": P(672672, 4611431), "cls": "road", "spans": SJV_RUN})
labels.append({"text": "Old railway grade", "at": P(672672, 4611431), "cls": "road", "spans": SJV_TRACE})
for g, r in cousub:
    c = g.representative_point()
    labels.append({"text": r['NAME'], "at": P(c.x, c.y), "cls": "twp"})
county_json = {"frame": {"size": size, "units": "m", "cx": CX, "cy": CY, "now": NOW}, "lines": lines, "areas": areas, "outline": outline,
               "sites": sites, "labels": labels, "south": south}
json.dump(county_json, open("src/cases/metz/geo/county.json", "w"), separators=(",", ":"))
print("county lines", len(lines), "areas", len(areas), "size m", round(size))
print("rails", sum(1 for l in lines if l['cls'] == 'rail'), "fwjs", sum(1 for l in lines if l['cls'] == 'rail' and l['spans'][0][0] == 1880))
