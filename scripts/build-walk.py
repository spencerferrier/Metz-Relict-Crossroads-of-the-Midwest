# Build src/cases/metz/geo/walk.json, what the walk adds to town.json:
#   today's roofs and trees measured from the 2017 lidar points, the land around the village, and the roads beyond it.
#   python3 scripts/build-walk.py <village.npy> <wide.npy> <dem 1 m UTM tif> <woods.geojson> <water-areas.geojson>
# LOOKS holds the few building colours and forms read from Street View and the 2023 video; every other house is plain.
# Local frame as in town.json: metres, x east, z south, centred on the village plate.
import json, sys
import numpy as np, pyproj, rasterio
from scipy import ndimage as nd
from scipy.interpolate import griddata
from shapely import contains_xy, transform as shp_transform
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import unary_union
VIL, WIDE, DEM, WOODS, WATER = sys.argv[1:6]
FT, H, OUT_R, STEP = 0.3048, 259.08, 2300.0, 20.0
town = json.load(open('src/cases/metz/geo/town.json')); ZMIN = town['dem']['min']
u2s = pyproj.Transformer.from_crs(26916, 2965, always_xy=True); s2u = pyproj.Transformer.from_crs(2965, 26916, always_xy=True)
l2s = pyproj.Transformer.from_crs(4326, 2965, always_xy=True)
def loc(E, N): return (np.asarray(E) - 554664.1845 - 330) * FT, -(np.asarray(N) - 2320410.7092 - 130) * FT
def to_utm(x, z): return s2u.transform(np.asarray(x) / FT + 554664.1845 + 330, -np.asarray(z) / FT + 2320410.7092 + 130)
def load(f):
    P = np.load(f); x, z = loc(*u2s.transform(P[:, 0], P[:, 1])); return x, z, P[:, 2], P[:, 3], P[:, 4], P[:, 5]
def ground(x, z, h, c, R, cell):
    n = int(2 * R / cell) + 1; ok = (c == 2) & (abs(x) < R) & (abs(z) < R)
    i = ((x[ok] + R) / cell).astype(int); j = ((z[ok] + R) / cell).astype(int); s = np.zeros((n, n)); k = np.zeros((n, n))
    np.add.at(s, (j, i), h[ok]); np.add.at(k, (j, i), 1); m = k > 0
    idx = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); s[m] /= k[m]
    return s[tuple(idx)]

# ---------- roofs ----------
x, z, h, c, rn, nr = load(VIL)
hi = (c == 1) & (nr == 1); gd = c == 2
def split(ring, o):
    """The outline as up to four rectangles square to its long side, largest first."""
    ca, sa = np.cos(o['ang']), np.sin(o['ang'])
    d = np.array(ring) - o['c']; uv = np.c_[d[:, 0] * ca - d[:, 1] * sa, d[:, 0] * sa + d[:, 1] * ca]; poly = Polygon(uv)
    def cuts(v):
        v = np.sort(v); out = [v[0]]
        for a in v[1:]:
            if a - out[-1] > 0.9: out.append(a)
        return out
    U, V = cuts(uv[:, 0]), cuts(uv[:, 1]); free = {(i, j) for i in range(len(U) - 1) for j in range(len(V) - 1)
        if box(U[i], V[j], U[i + 1], V[j + 1]).intersection(poly).area > 0.6 * (U[i + 1] - U[i]) * (V[j + 1] - V[j])}
    rects = []
    while free and len(rects) < 4:
        best = None
        for i0 in range(len(U) - 1):
            for i1 in range(i0 + 1, len(U)):
                for j0 in range(len(V) - 1):
                    for j1 in range(j0 + 1, len(V)):
                        cells = {(i, j) for i in range(i0, i1) for j in range(j0, j1)}
                        if cells <= free:
                            a = (U[i1] - U[i0]) * (V[j1] - V[j0])
                            if best is None or a > best[0]: best = (a, (U[i0], V[j0], U[i1], V[j1]), cells)
        free -= best[2]
        if best[0] > 7 or not rects: rects.append(best[1])
    return rects or [(-o['w'] / 2, -o['l'] / 2, o['w'] / 2, o['l'] / 2)]
def fit(t, L, y):
    """Robust ridge model: height falls in a straight line from the middle to both eaves."""
    r = abs(t) / (L / 2); ok = np.ones(len(y), bool); k = (0, np.median(y))
    for _ in range(6):
        if ok.sum() < 10: break
        k = np.polyfit(r[ok], y[ok], 1); e = y - np.polyval(k, r); m = np.median(abs(e[ok])) + 0.05; ok = abs(e) < 3 * m
    e = abs(y - np.polyval(k, r)); return k[1], k[1] + k[0], float(np.median(e)), float((e < 0.45).mean())
roofs, count = {}, dict(measured=0, partly=0, not_=0)
for b in town['buildings']:
    if 'ring' not in b or b['spans'][-1][1] != 2027: continue
    o = b['obb']; ca, sa = np.cos(o['ang']), np.sin(o['ang']); dx, dz = x - o['c'][0], z - o['c'][1]
    near = dx * dx + dz * dz < 40 ** 2; dx, dz, hh = dx[near], dz[near], h[near]
    u, v = dx * ca - dz * sa, dx * sa + dz * ca; G = gd[near]; T = hi[near]
    ringp = Polygon(np.array(b['ring'])).buffer(2.5); gg = G & contains_xy(ringp, x[near], z[near])
    base = float(np.percentile(hh[gg], 25)) if gg.sum() > 5 else None
    if base is None: continue
    want = (b['h'] or 34) * FT; parts = []; ok_n = 0
    for (u0, v0, u1, v1) in split(b['ring'], o):
        w, l = u1 - u0, v1 - v0; cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
        q = T & (u > u0 + .35) & (u < u1 - .35) & (v > v0 + .35) & (v < v1 - .35) & (hh - base > 1.8)
        p = dict(c=[o['c'][0] + cu * ca + cv * sa, o['c'][1] - cu * sa + cv * ca], w=w, l=l)
        good = False
        if q.sum() >= 12:
            y = hh[q] - base; f = {'u': fit(v[q] - cv, l, y), 'v': fit(u[q] - cu, w, y)}   # ridge runs along u, or along v
            k = max(f, key=lambda a: f[a][3] - 0.2 * f[a][2]); ridge, eave, err, share = f[k]
            good = 1.9 < eave <= ridge + 0.5 and ((share > 0.34 and ridge < max(want * 1.3, 5.5)) or (share > 0.6 and ridge < 11))
            if good and ridge - eave < 0.55: p.update(roof='flat', ridge=float(np.median(y)), eave=float(np.median(y)))
            elif good: p.update(roof='gable', along=k, ridge=ridge, eave=eave)
        if good: ok_n += 1
        else:
            rg = want if not parts else min(want, 0.75 * want)
            p.update(roof='gable', along='u' if w >= l else 'v', ridge=rg, eave=max(2.3, rg - 0.28 * min(w, l)), guess=True)
        if parts and p['roof'] == 'flat' and p['ridge'] > parts[0]['eave'] + 0.6:   # a high flat reading on a wing is its ridge
            p.update(roof='gable', along='u' if w >= l else 'v', eave=p['ridge'] - min(1.6, 0.3 * min(w, l)))
        if parts and min(w, l) < 1.7: continue   # slivers are outline noise, not rooms
        parts.append(p)
    yy = hh[T & contains_xy(Polygon(np.array(b['ring'])).buffer(-.3), x[near], z[near])] - base
    if b['id'] == 'M48': parts[0].update(roof='hip', along='u' if parts[0]['w'] >= parts[0]['l'] else 'v', ridge=float(np.percentile(yy, 97)), eave=float(np.percentile(yy, 97)) - 1.9); parts[0].pop('guess', None); ok_n = 1
    if b['roof'] == 'gambrel': parts[0]['roof'] = 'gambrel'
    rec = dict(base=round(base - ZMIN, 2), ang=round(o['ang'], 4), parts=parts, fit='measured' if ok_n and not parts[0].get('guess') else 'outline')
    if b['roof'] == 'tower': rec['top'] = round(float((hh[(c[near] != 2) & contains_xy(Polygon(np.array(b['ring'])), x[near], z[near])] - base).max()), 2)
    for p in parts:
        p['c'] = [round(float(a), 2) for a in p['c']]
        for a in ('w', 'l', 'ridge', 'eave'): p[a] = round(float(p[a]), 2)
    roofs[b['id']] = rec; count['measured' if rec['fit'] == 'measured' else 'not_'] += 1
print('roofs', count); print({k: (v['fit'], v.get('top'), [(p['roof'], p.get('along'), round(p['eave'] / FT), round(p['ridge'] / FT), round(p['w'] / FT), round(p['l'] / FT)) for p in v['parts']]) for k, v in roofs.items()})

# ---------- trees ----------
def trees(x, z, h, c, R, cell, inner, blur, lo):
    g = ground(x, z, h, c, R, 2.0); ok = (c == 1) & (abs(x) < R - 1) & (abs(z) < R - 1)
    a = h[ok] - g[((z[ok] + R) / 2).astype(int), ((x[ok] + R) / 2).astype(int)]; X, Z = x[ok], z[ok]
    keep = (a > lo) & (a < 40) & ~contains_xy(solid, X, Z); X, Z, a = X[keep], Z[keep], a[keep]
    n = int(2 * R / cell) + 1; i, j = ((X + R) / cell).astype(int), ((Z + R) / cell).astype(int)
    top = np.zeros((n, n)); num = np.zeros((n, n)); np.maximum.at(top, (j, i), a); np.add.at(num, (j, i), 1)
    s = nd.gaussian_filter(top, blur); w = max(3, int(round(5.0 / cell)) | 1)
    pk = (s == nd.maximum_filter(s, w)) & (s > 0.8); cnt = nd.uniform_filter((num > 0).astype(float), w) * w * w
    out = []
    for J, I in zip(*np.nonzero(pk & (cnt >= (6 if cell < 1 else 3)))):
        q = top[max(0, J - w // 2):J + w // 2 + 1, max(0, I - w // 2):I + w // 2 + 1]; t = q.max()
        out.append((I * cell - R + cell / 2, J * cell - R + cell / 2, t, min(6.5, max(1.3, 0.62 * np.sqrt(max(cnt[J, I], 1)) * cell))))
    return [t for t in out if (abs(t[0]) < H and abs(t[1]) < H) == inner]
solid = unary_union([Polygon(b['ring']).buffer(1.4) for b in town['buildings'] if 'ring' in b and b['spans'][-1][1] == 2027])
import shapely; shapely.prepare(solid)
near = trees(x, z, h, c, 262.0, 0.75, True, 1.3, 2.6)
xw, zw, hw, cw, *_ = load(WIDE); far = trees(xw, zw, hw, cw, 1240.0, 2.0, False, 0.9, 4.0)
if len(far) > 5200:
    far.sort(key=lambda t: np.hypot(t[0], t[1]) - 25 * t[2]); far = far[:5200]
pack = lambda L: [v for t in L for v in (round(t[0], 1), round(t[1], 1), round(float(t[2]), 1), round(float(t[3]), 1))]
print('trees', len(near), len(far), 'tallest ft', round(max(t[2] for t in near) / FT))

# ---------- the land around the plate ----------
ax = np.arange(-OUT_R, OUT_R + 1, STEP); gx, gz = np.meshgrid(ax, ax); E, N = to_utm(gx.ravel(), gz.ravel())
src = rasterio.open(DEM); Z = nd.uniform_filter(src.read(1), 9); inv = ~src.transform; col, row = inv * (E, N)
o = Z[np.clip(np.asarray(row).astype(int), 0, Z.shape[0] - 1), np.clip(np.asarray(col).astype(int), 0, Z.shape[1] - 1)]
outer = dict(half=OUT_R, step=STEP, n=len(ax), z=[int(round(v)) for v in (o - ZMIN) * 10])
wood = []
frame = box(-OUT_R, -OUT_R, OUT_R, OUT_R)
for f in json.load(open(WOODS))['features']:
    g = shape(f['geometry']); cc = loc(*l2s.transform(g.centroid.x, g.centroid.y))
    if max(abs(cc[0]), abs(cc[1])) > OUT_R + 800: continue
    wood.append(shp_transform(g, lambda p: np.column_stack(loc(*l2s.transform(p[:, 0], p[:, 1])))).buffer(0))
W = unary_union(wood).intersection(frame); shapely.prepare(W)
outer['wood'] = ''.join('1' if v else '0' for v in contains_xy(W, gx.ravel(), gz.ravel()))

# ---------- roads and streams beyond the plate ----------
hin = json.load(open('src/cases/metz/geo/hinterland.json')); fr = hin['frame']; lines = []
plate = box(-H, -H, H, H)
for L in hin['lines']:
    p = np.array(L['pts'], float); X, Z2 = loc(*u2s.transform(p[:, 0] + fr['cx'], fr['cy'] - p[:, 1])); g = LineString(np.column_stack([X, Z2])).intersection(frame).difference(plate)
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'LineString' and q.length > 5: lines.append(dict(cls=L['cls'], name=L.get('name'), spans=L['spans'], pts=[[round(a, 1), round(b, 1)] for a, b in q.simplify(0.6).coords]))
print('lines', {k: sum(1 for l in lines if l['cls'] == k) for k in {l['cls'] for l in lines}})
ponds = []
for f in json.load(open(WATER))['features']:
    g = shape(f['geometry']); cc = loc(*l2s.transform(g.centroid.x, g.centroid.y))
    if max(abs(cc[0]), abs(cc[1])) > OUT_R - 60: continue
    for q in getattr(g, 'geoms', [g]):
        r = np.array(q.exterior.coords)[:, :2]; X, Z2 = loc(*l2s.transform(r[:, 0], r[:, 1])); q2 = Polygon(np.column_stack([X, Z2])).simplify(0.8)
        if q2.area > 150: ponds.append([[round(a, 1), round(b, 1)] for a, b in q2.exterior.coords])
# centerlines inside the plate: today's roads, and the platted streets before them
roads = []
WID = {'Metz Road': 22, 'South 800 E': 20, 'East 207 South': 16}
for r in json.load(open('data/osm/osm-roads-local.json')):
    q = LineString([((E - 330) * FT, -(N - 130) * FT) for E, N in r['pts']]).intersection(plate)
    for a in getattr(q, 'geoms', [q]): roads.append(dict(name=r['name'], w=round(WID.get(r['name'], 12) * FT, 2), pts=[[round(x, 2), round(y, 2)] for x, y in a.coords]))
LOOKS = {
    'M12': dict(wall='white', church=1), 'M12t': dict(wall='white'), 'M12a': dict(wall='white'),
    'M53': dict(wall='orangebrick', banks='shut'), 'M40': dict(wall='metal', wainscot=1, bigdoor='s'), 'M47': dict(wall='metal', bigdoor='e'),
    'M48': dict(wall='white'), 'M48w': dict(wall='orangebrick', shop='s'), 'M56': dict(wall='redbrick', chimney=1),
    'M54': dict(wall='white', roof='red'), 'M87': dict(wall='stone', roof='red'), 'osm12': dict(wall='board', shop='n', falsefront='n'),
    'osm53': dict(wall='tan', bigdoor='s'), 'M17': dict(wall='board', shed=1, roof='board'), 'M62': dict(wall='redbrick', shop='n'), 'M63': dict(wall='redbrick', shop='n'),
    **{k: dict(wall='board', shop='n', falsefront='n') for k in ('S01', 'S02', 'S03', 'S04')}, 'S05': dict(wall='white', shop='s', falsefront='s')}
print('ponds', len(ponds), 'roads', [(r['name'], len(r['pts'])) for r in roads])
json.dump(dict(looks=LOOKS, ponds=ponds, roads=roads, roofs=roofs, trees=pack(near), farTrees=pack(far), outer=outer, lines=lines), open('src/cases/metz/geo/walk.json', 'w'), separators=(',', ':'))
