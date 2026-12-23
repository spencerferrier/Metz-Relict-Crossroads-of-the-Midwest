# Fetch the 2017 USGS 3DEP lidar points around the Metz corner from the public point cloud (Entwine, no key).
#   python3 scripts/fetch-lidar.py <radius_m> <max_depth> <out.npy>
# Used twice: 330 m at full depth for the village, 1250 m at depth 8 for the trees around it.
# Columns: UTM 16N east, UTM 16N north, elevation (m), class, return number, number of returns.
import io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import laspy, numpy as np, pyproj
R, DEPTH, OUT = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
SET = 'IN_Statewide_B1_2017'
URL = f'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/{SET}/'
get = lambda p: urllib.request.urlopen(URL + p, timeout=40).read()
cx, cy = pyproj.Transformer.from_crs(26916, 3857, always_xy=True).transform(680126.96, 4609362.27)
r = R / np.cos(np.radians(41.62))
box = (cx - r, cy - r, cx + r, cy + r)
b = json.loads(get('ept.json'))['bounds']; S = b[3] - b[0]
def hits(key):
    d, x, y, _ = map(int, key.split('-')); s = S / 2 ** d; X, Y = b[0] + x * s, b[1] + y * s
    return d <= DEPTH and X < box[2] and X + s > box[0] and Y < box[3] and Y + s > box[1]
todo, nodes = ['0-0-0-0'], []
while todo:
    for key, n in json.loads(get(f'ept-hierarchy/{todo.pop()}.json')).items():
        if hits(key): (todo if n == -1 else nodes).append(key)
def read(key):
    l = laspy.read(io.BytesIO(get(f'ept-data/{key}.laz')))
    a = np.c_[l.x, l.y, l.z, np.asarray(l.classification), np.asarray(l.return_number), np.asarray(l.number_of_returns)]
    return a[(a[:, 0] > box[0]) & (a[:, 0] < box[2]) & (a[:, 1] > box[1]) & (a[:, 1] < box[3])]
with ThreadPoolExecutor(16) as ex: P = np.concatenate(list(ex.map(read, sorted(set(nodes)))))
P[:, 0], P[:, 1] = pyproj.Transformer.from_crs(3857, 26916, always_xy=True).transform(P[:, 0], P[:, 1])
np.save(OUT, P); print(SET, P.shape)
