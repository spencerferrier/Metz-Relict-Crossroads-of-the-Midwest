# Build src/cases/metz/geo/cover.png, what covers the ground round the village in five periods, on a 10 m grid.
#   python3 scripts/build-cover.py <folder of USGS map PDFs> <ssurgo.geojson, UTM 16N> <cropland 2025 tif, UTM 16N>
# Mapped:        the woods of 1938 and 1961, from the green woodland tint on the USGS 1:24,000 maps. Metz (surveyed 1938) and
#                Clear Lake (1939) for the first, Edon and Clear Lake (both 1961) for the second. The 1961 orchard is on Edon.
#                Today's crops and hay are the USDA Cropland Data Layer for 2025. Wet ground is the USDA soil survey.
# Reconstructed: the woods of 1854 and 1880. No map of them was found. SHARE sets how much is wooded, from the federal census of
#                Steuben County. Improved land was 32,125 acres in 1850 and 66,365 in 1860, of about 197,700, so about 77 percent was
#                not yet cleared in 1854. SHARE takes 70, since part of that was open wet ground. In 1880 farms held 49,034 acres of
#                woodland, 27 percent of farmland and 25 percent of the county. These are county figures, not Metz ones.
#                Both keep every wood still standing in 1938. The land by the roads and the drier soils are cleared first.
#                Fields before today are laid on the quarter-quarter lines of the federal survey, and what grew in each is typical.
# Red holds one bit per layer: 1 woods 1854, 2 woods 1880, 4 woods 1938, 8 woods 1961, 16 wet soil.
# Green holds today's cover, blue the past fields: 0 grass or pasture, 1 corn, 2 hay, 3 other crop (blue has two bits each for 1880, 1938 and 1961).
# Local frame as in town.json: metres, x east, z south, centred on the village plate.
import json, re, sys
import numpy as np, pymupdf, pyproj, rasterio
from PIL import Image
from matplotlib.path import Path
from rasterio.features import rasterize
from scipy import ndimage as nd
from shapely import transform as shp_transform
from shapely.geometry import shape
MAPS, SOIL, CDL = sys.argv[1:4]
SHARE = {1854: .70, 1880: .25}
FT, HALF, N = .3048, 2300.0, 460; rng = np.random.default_rng(1854)
s2u = pyproj.Transformer.from_crs(2965, 26916, always_xy=True); u2s = pyproj.Transformer.from_crs(26916, 2965, always_xy=True)
utm = lambda x, z: s2u.transform(x / FT + 554664.1845 + 330, -z / FT + 2320410.7092 + 130)
def loc(E, Nn): e, n = u2s.transform(E, Nn); return (np.asarray(e) - 554664.1845 - 330) * FT, -(np.asarray(n) - 2320410.7092 - 130) * FT
def grid(step): c = np.arange(-HALF + step / 2, HALF, step); return np.meshgrid(c, c)
town = json.load(open('src/cases/metz/geo/town.json')); walk = json.load(open('src/cases/metz/geo/walk.json')); cx, cz = town['corner']

# ---------- the woodland tint on the USGS maps ----------
def tint(f):
    """Green ink on a 4 m grid. The scan's own registration (NAD27 polyconic) places it."""
    p = pymupdf.open(f'{MAPS}/{f}.pdf')[0]; t = p.parent.xref_object(p.xref); q = lambda k: re.search(k, t, re.S).group(1); num = lambda s: [float(v) for v in re.findall(r'\(([-\d.e]+)\)', s)]
    a, b, c, d, e, g = num(q(r'/CTM\s*\[(.*?)\]')); lon, lat = (float(q(k + r'\s*\(([-\d.]+)\)')) for k in ('/CentralMeridian', '/OriginLatitude')); assert q(r'/ProjectionType\s*\((\w+)\)') == 'PH'
    X, Z = grid(4); x, y = pyproj.Transformer.from_crs(26916, f'+proj=poly +lat_0={lat} +lon_0={lon} +datum=NAD27 +units=m', always_xy=True).transform(*utm(X, Z))
    M = np.linalg.inv([[a, c], [b, d]]); px, py = M[0, 0] * (x - e) + M[0, 1] * (y - g), M[1, 0] * (x - e) + M[1, 1] * (y - g)
    nl = np.array(num(q(r'/Neatline\s*\[(.*?)\]'))).reshape(-1, 2); ok = Path(nl).contains_points(np.c_[px.ravel(), py.ravel()]).reshape(px.shape)
    im = p.get_pixmap(dpi=300); A = np.frombuffer(im.samples, 'u1').reshape(im.h, im.w, im.n)[..., :3].astype(int); i, j = (px * 300 / 72).astype(int), ((p.mediabox.height - py) * 300 / 72).astype(int)
    ok &= (i >= 0) & (j >= 0) & (i < im.w) & (j < im.h); C = np.zeros(px.shape + (3,), int); C[ok] = A[j[ok], i[ok]]
    return ok & (C[..., 1] - C[..., 2] > 45) & (C[..., 1] - C[..., 0] > 22) & (C[..., 1] > 100)
def drop(m, n): l, k = nd.label(m); s = nd.sum(m, l, range(k + 1)); return np.isin(l, np.nonzero(s >= n)[0]) & (l > 0)
def woods(*maps):
    m = np.any([tint(f) for f in maps], 0); m = nd.uniform_filter(nd.binary_closing(np.pad(m, 20), iterations=5)[20:-20, 20:-20].astype(float), 7) > .5; m = ~drop(~drop(m, 90), 150)
    X, Z = grid(10); return nd.map_coordinates(nd.gaussian_filter(m.astype(float), 1), [(Z + HALF) / 4 - .5, (X + HALF) / 4 - .5], order=1, mode='nearest') > .5
w38 = woods('IN_Metz_160668_1940', 'IN_Clear_159624_1939'); w61 = woods('IN_Edon_156470_1961', 'IN_Clear_159625_1961')
X, Z = grid(10); orchard = (X > 700) & (X < 920) & (Z > -404) & (Z < -300); w61 &= ~orchard

# ---------- soils, crops, roads ----------
T = rasterio.transform.from_origin(-HALF, HALF, 10, 10); flip = lambda p: np.c_[loc(p[:, 0], p[:, 1])[0], -loc(p[:, 0], p[:, 1])[1]]
hyd = rasterize([(shp_transform(shape(f['geometry']), flip), .01 + float(f['properties'].get('hydclprs') or 0) / 100) for f in json.load(open(SOIL))['features']], (N, N), transform=T, dtype='float32'); known = hyd > 0; hyd = np.where(known, hyd, .2)
r = rasterio.open(CDL); E, Nn = utm(X, Z); crop = r.read(1)[tuple(np.array(rasterio.transform.rowcol(r.transform, E.ravel(), Nn.ravel())).astype(int))].reshape(N, N)
now = np.select([crop == 1, np.isin(crop, (36, 37)), np.isin(crop, (5, 24, 26, 28))], (1, 2, 3), 0); now = np.argmax([nd.uniform_filter((now == k).astype(float), 3) for k in range(4)], 0).astype('u1')
def near(cls, year):
    m = np.ones((N, N), bool)
    for l in walk['lines'] + [dict(cls='local', pts=q['pts'], spans=[[0, 3000, 'solid']]) for q in walk['roads'] if q['name']]:
        if l['cls'] in cls and l['spans'][0][0] <= max(year, 1880):
            for a, b in zip(l['pts'], l['pts'][1:]):
                k = int(np.hypot(b[0] - a[0], b[1] - a[1]) / 5) + 2; u = ((np.linspace(a[0], b[0], k) + HALF) / 10).astype(int); v = ((np.linspace(a[1], b[1], k) + HALF) / 10).astype(int); ok = (u >= 0) & (v >= 0) & (u < N) & (v < N); m[v[ok], u[ok]] = False
    return nd.distance_transform_edt(m) * 10
road, stream = near(('local',), 1880), near(('stream',), 1880)
l, k = nd.label(w38); i = range(1, k + 1); w38 &= ~np.isin(l, [n for n, c, d in zip(i, nd.sum(w38, l, i), nd.minimum(road, l, i)) if c < 80 and (d < 30 or np.hypot(X - cx - 40, Z - cz - 20)[l == n].min() < 300)])   # small flecks on a road or in the village are stray ink, not woods
village = np.hypot((X - cx - 40) / 330, (Z - cz - 20) / 330)
def noise(s): a = nd.gaussian_filter(rng.standard_normal((N, N)), s, mode='wrap'); return a / a.std()

# ---------- woods before any map ----------
def fill(must, score, share):   # the best-scoring ground, until the share is met
    s = np.where(must, 1e9, score); return s >= np.sort(s.ravel())[int(s.size * (1 - share))]
# quarter-quarter sections are 402 m on a side, laid from the section corner at the crossroads
q = 402.3; gi, gj = np.floor((X - cx) / q).astype(int), np.floor((Z - cz) / q).astype(int); half = np.where((gi + gj) % 2, ((X - cx) / q) % 1 > .5, ((Z - cz) / q) % 1 > .5); fid = (gi + 20) * 100 + (gj + 20) * 2 + half
mean = lambda v: nd.mean(v, fid, np.arange(fid.max() + 1))[fid]; chance = lambda: rng.random(fid.max() + 1)[fid]
w80 = fill(w38 & (village > 1), mean(np.minimum(road, 400) / 400 + hyd * .8) + chance() * .7 + (noise(2) * .02) - 9 * (village < 1.5), SHARE[1880]); w80 = drop(w80 | w38, 30)
w54 = fill(w80, np.minimum(road, 420) / 420 * 1.1 + hyd * .7 + (stream < 60) * .3 + noise(9) * .3 + noise(3) * .12 - 9 * (village + noise(5) * .08 < 1), SHARE[1854]); w54 = ~drop(~drop(w54, 40), 25)
def fields(corn, other, hay): c = chance(); return np.select([c < corn, c < corn + other, c < corn + other + hay], (1, 3, 2), 0).astype('u1')
# the fields come up to the lots and the houses, not to a circle round the village
from shapely.geometry import Point, Polygon; from shapely.ops import unary_union; from shapely import contains_xy
lots = unary_union([Polygon(r).buffer(35, join_style=2) for L in town['layers'] if L['kind'] == 'block' for r in L['geom']] + [Point(b.get('at') or b['obb']['c']).buffer(38, cap_style=3) for b in town['buildings']]).buffer(30, join_style=2).buffer(-30, join_style=2)
open_ = ~contains_xy(lots, X, Z); f80, f38, f61 = (np.where(open_, fields(*v), 0) for v in ((.27, .28, .2), (.3, .28, .2), (.4, .26, .14))); wet = hyd > .6
R = w54 * 1 | w80 * 2 | w38 * 4 | w61 * 8 | wet * 16; B = f80 | f38 << 2 | f61 << 4
Image.fromarray(np.dstack([R, now, B]).astype('u1')).save('src/cases/metz/geo/cover.png', optimize=True)
print('wooded', {k: round(float(v.mean()), 3) for k, v in ((1854, w54), (1880, w80), (1938, w38), (1961, w61))}, 'wet soil', round(float(wet[known].mean()), 3), 'soil known', round(float(known.mean()), 2), 'today corn, hay, other', [round(float((now == k).mean()), 3) for k in (1, 2, 3)])
