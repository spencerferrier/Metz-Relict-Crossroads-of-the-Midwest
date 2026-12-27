// New fields of the first years, 1851 to 1869: stumps, and the large trees that were killed by a ring cut through the bark and left to stand.
// The practice is described in Rose 1977, 102-4. Every single place here is set by rule, not found in a record.
import * as THREE from 'three';
import { patch } from './shared';
import type { Cover } from './ground';

const h2 = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const CELL = 128, TOWN = 185;
interface Set_ { m: Float32Array; c: Float32Array; until: number[] }
interface Cell { x: number; z: number; y: number; sets: Set_[] }

/** A tapering tube through the points [x, y, z, radius, shade], open at the foot and closed to a point or a flat end. */
function tube(P: number[][], sides: number, out: { p: number[]; n: number[]; u: number[]; c: number[]; i: number[] }, flare = 0) {
  const base = out.p.length / 3; let v = 0; P.forEach(([x, y, z, r, s], k) => {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new THREE.Vector3(Math.abs(d.y) > .8 ? 1 : 0, Math.abs(d.y) > .8 ? 0 : 1, 0).cross(d).normalize(), f = d.clone().cross(e);
    if (k) v += Math.hypot(x - P[k - 1][0], y - P[k - 1][1], z - P[k - 1][2]);
    for (let q = 0; q <= sides; q++) { const t = q / sides * Math.PI * 2, R = r * (1 + (k < 2 ? flare * (k ? .35 : 1) * Math.cos(t * 5 + 1) : 0)), nx = e.x * Math.cos(t) + f.x * Math.sin(t), ny = e.y * Math.cos(t) + f.y * Math.sin(t), nz = e.z * Math.cos(t) + f.z * Math.sin(t); out.p.push(x + nx * R, y + ny * R, z + nz * R); out.n.push(nx, ny, nz); out.u.push(q / sides * Math.max(1, Math.round(r * 5)), v / 1.3); out.c.push(s, s, s); }
    if (k) for (let q = 0; q < sides; q++) { const A = base + (k - 1) * (sides + 1) + q, B = A + sides + 1; out.i.push(A, A + 1, B, A + 1, B + 1, B); }
  });
}
const make = () => ({ p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[], i: [] as number[] });
function geo(o: ReturnType<typeof make>) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); return g; }

/** A stump one metre high and one metre in radius at the cut: bark round the side, rings on top. */
function stump() {
  const o = make(); tube([[0, -.25, 0, 1.55, .45], [0, .14, 0, 1.2, .62], [0, .5, 0, 1.03, .95], [.02, 1, 0, 1, 1]], 10, o, .2); const side = o.i.length, b = o.p.length / 3;
  o.p.push(.02, 1.03, 0); o.n.push(0, 1, 0); o.u.push(.5, .5); o.c.push(1, 1, 1); for (let q = 0; q <= 10; q++) { const t = -q / 10 * Math.PI * 2; o.p.push(.02 + Math.cos(t), 1, Math.sin(t)); o.n.push(0, 1, 0); o.u.push(.5 + .5 * Math.cos(t), .5 + .5 * Math.sin(t)); o.c.push(1, 1, 1); if (q) o.i.push(b, b + q, b + q + 1); }
  const g = geo(o); g.addGroup(0, side, 0); g.addGroup(side, o.i.length - side, 1); return g;
}
/** A dead tree about 17 m high, its twigs gone and its top broken. The pale band is the ring cut to kill it. */
function snag(seed: number, near: boolean) {
  let q = seed * 7919 + 11; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, o = make(), T: number[][] = [], H = 15 + 4 * R(), lean = (R() - .5) * .9, bend = (R() - .5) * 1.1;
  const at = (t: number) => [lean * t * t + Math.sin(t * 5) * .1, H * t, bend * t * t, .40 * (1 - .74 * t)];
  T.push([0, -.3, 0, .62, .42], [0, .35, 0, .45, .6]); if (near) T.push([0, .84, 0, .42, .8], [0, .86, 0, .375, 1.28], [0, 1.16, 0, .375, 1.28], [0, 1.18, 0, .41, .9]); for (const t of near ? [.2, .36, .52, .68, .84, .96] : [.35, .68, .96]) T.push([...at(t), 1]); const e = at(1); T.push([e[0], e[1] + .4, e[2], .02, 1.1]);
  tube(T, near ? 8 : 4, o, .12); let a = R() * 6;
  for (let k = 0; k < 8; k++) {
    a += 2.1 + R() * 1.1; const t = .38 + .56 * k / 8 + R() * .05, s = at(t), L = (4.6 - 2.9 * t) * (.45 + .75 * R()), up = .45 + .5 * R(), r = s[3] * .5, dx = Math.cos(a), dz = Math.sin(a), m = [s[0] + dx * L * .5, s[1] + L * up * .38, s[2] + dz * L * .5], n = [s[0] + dx * L * .86, s[1] + L * up, s[2] + dz * L * .86 + (R() - .5) * .6], fork = R(), far = !near && k % 2;
    if (!far) tube(near ? [[...s.slice(0, 3), r, .9], [...m, r * .7, 1], [...n, r * .22, 1.08]] : [[...s.slice(0, 3), r * 1.1, .95], [...n, r * .3, 1.05]], near ? 5 : 3, o);
    const f = a + (fork < .5 ? .8 : -.8), l = L * (.3 + .3 * R()); if (near) tube([[...m, r * .5, 1], [m[0] + Math.cos(f) * l, m[1] + l * .75, m[2] + Math.sin(f) * l, r * .13, 1.08]], 4, o);
  }
  return geo(o);
}
async function pictures() {
  const i = new Image(); i.src = './tex/bark.webp'; await i.decode(); const pic = (n: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d', { willReadFrequently: true })!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const bark = pic(256, (g) => g.drawImage(i, 0, 0, 256, 256, 0, 0, 256, 256));
  const grey = pic(256, (g) => { g.drawImage(i, 0, 0, 256, 256, 0, 0, 256, 256); const d = g.getImageData(0, 0, 256, 256), a = d.data; let m = 0; for (let k = 0; k < a.length; k += 4) m += a[k] + a[k + 1] + a[k + 2]; m /= a.length / 4 * 3; for (let k = 0; k < a.length; k += 4) { const v = 134 + ((a[k] + a[k + 1] + a[k + 2]) / 3 - m) * .75; a[k] = v * 1.03; a[k + 1] = v * .985; a[k + 2] = v * .92; } g.putImageData(d, 0, 0); });
  const rings = pic(256, (g) => { g.fillStyle = '#a08a68'; g.fillRect(0, 0, 256, 256); let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let r = 126; r > 2; r -= 3 + R() * 3.5) { g.strokeStyle = `rgba(74,56,36,${.25 + .4 * R()})`; g.lineWidth = .8 + R() * 1.4; g.beginPath(); for (let t = 0; t <= 6.3; t += .1) g.lineTo(128 + Math.cos(t) * r * (1 + .03 * Math.sin(t * 3)), 128 + Math.sin(t) * r * (1 + .03 * Math.cos(t * 2))); g.stroke(); } g.strokeStyle = 'rgba(48,36,24,.75)'; for (let k = 0; k < 5; k++) { const t = R() * 6.3, l = 50 + R() * 65; g.lineWidth = 1.5 + R() * 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(t) * l, 128 + Math.sin(t) * l); g.stroke(); } g.strokeStyle = '#4a3a29'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 125, 0, 6.3); g.stroke(); });
  return { bark, grey, rings };
}

export class Clearing {
  readonly group = new THREE.Group(); private cells?: Cell[]; private key = ''; private meshes: THREE.InstancedMesh[] = [];
  private constructor(readonly mats: THREE.Material[], private touch: boolean) { }
  static async make(touch: boolean) {
    const t = await pictures(), mat = (map: THREE.Texture) => patch(new THREE.MeshLambertMaterial({ map, vertexColors: true }), 'metz', {}, () => { }), bark = mat(t.bark), top = mat(t.rings), grey = mat(t.grey), C = new Clearing([bark, top, grey], touch);
    const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; C.meshes.push(o); C.group.add(o); };
    add(stump(), [bark, top], 6000); for (let v = 0; v < 3; v++) add(snag(v + 1, true), grey, 400); for (let v = 0; v < 3; v++) { add(snag(v + 1, false), grey, 3000); C.meshes[4 + v].castShadow = false; } C.group.visible = false; return C;
  }
  private place(cover: Cover, hAt: (x: number, z: number) => number, free: (x: number, z: number, r: number) => boolean) {
    const by = new Map<string, { L: { t: number; m: THREE.Matrix4; c: number[] }[][]; y: number }>(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
    /** How new the field is, 1 at the edge of the woods and 0 well away from it, with some whole patches newer than others. */
    const fresh = (x: number, z: number) => { let d = 1; for (const [r, v] of [[25, 1], [60, .85], [105, .6], [150, .32]]) { for (let k = 0; k < 8; k++) if (cover.wood(0, x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r)) { d = v; return d * (.45 + .75 * h2(Math.floor(x / 67), Math.floor(z / 201))); } } return .06; };
    const put = (s: number, x: number, z: number, r: number, h: number, until: number) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = by.get(k); if (!c) by.set(k, c = { L: [[], [], [], []], y: hAt(x, z) }); const v = h2(z, x * 1.9), g = .78 + .4 * v; Q.setFromAxisAngle(U, h2(x * 3.1, z) * 6.283); M.compose(P.set(x, hAt(x, z), z), Q, S.set(r, h, r)); c.L[s].push({ t: until, m: M.clone(), c: [g * 1.02, g, g * (.94 + .06 * v)] }); };
    const ok = (x: number, z: number, r: number) => Math.hypot(x, z) > TOWN && !cover.wood(0, x, z) && !cover.wet(x, z) && free(x, z, r), H = 2250;
    for (let z = -H; z < H; z += 9) for (let x = -H; x < H; x += 9) { const u = h2(x, z + .7), v = h2(z + 3.1, x), X = x + u * 9, Z = z + v * 9, f = fresh(X, Z) * (cover.field(0, X, Z) ? .62 : .34); if (h2(X, Z) > f || !ok(X, Z, 1.2)) continue; const w = h2(X * 1.3, Z), r = .21 + .28 * w * w + .05 * u; put(0, X, Z, r, .3 + .3 * v + .4 * r, 1859 + 12 * h2(Z, X)); }
    for (let z = -H; z < H; z += 23) for (let x = -H; x < H; x += 23) { const u = h2(x + .3, z), v = h2(z + 1.7, x), X = x + u * 23, Z = z + v * 23, f = fresh(X, Z); if (f < .1 || !cover.field(0, X, Z) || h2(X, Z) > f * .66 || !ok(X, Z, 5)) continue; const s = .8 + .55 * h2(X * 1.1, Z); put(1 + Math.floor(u * 2.999), X, Z, s, s * (.86 + .28 * v), 1855.5 + 13 * h2(Z, X)); }
    const o = [] as Cell[]; for (const [k, c] of by) { const [i, j] = k.split(',').map(Number); o.push({ x: (i + .5) * CELL, z: (j + .5) * CELL, y: c.y, sets: c.L.map((L) => { L.sort((a, b) => b.t - a.t); const m = new Float32Array(L.length * 16), col = new Float32Array(L.length * 3); L.forEach((e, n) => { e.m.toArray(m, n * 16); col.set(e.c, n * 3); }); return { m, c: col, until: L.map((e) => e.t) }; }) }); } return o;
  }
  /** Fill the meshes for where the camera stands and looks. Nothing is copied while the same squares are in view. */
  update(cam: THREE.Camera, year: number, level: number, cover: Cover, hAt: (x: number, z: number) => number, free: (x: number, z: number, r: number) => boolean) {
    this.group.visible = year < 1870; if (year >= 1870) return; const cells = this.cells ??= this.place(cover, hAt, free), F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), B = new THREE.Sphere(), p = cam.position, low = [230, 290, 350][Math.min(2, level)], reach = this.touch ? 1500 : 2300, use: [number, number][] = [];
    cells.forEach((c, i) => { const d = Math.hypot(c.x - p.x, c.z - p.z, c.y - p.y); if (d > reach || (d > 230 && !F.intersectsSphere(B.set(new THREE.Vector3(c.x, c.y + 9, c.z), 100)))) return; use.push([i, (d < low + 60 ? 1 : 0) | (d < (level ? 190 : 140) ? 2 : 0)]); });
    const key = Math.floor(year * 2) + ':' + use.join(';'); if (key === this.key) return; this.key = key; const n = this.meshes.map(() => 0);
    for (const [i, f] of use) cells[i].sets.forEach((s, k) => { if (!k && !(f & 1)) return; const q = k ? (f & 2 ? k : k + 3) : 0, o = this.meshes[q]; let m = s.until.findIndex((t) => t <= year); if (m < 0) m = s.until.length; m = Math.min(m, o.instanceMatrix.count - n[q]); if (m <= 0) return; (o.instanceMatrix.array as Float32Array).set(s.m.subarray(0, m * 16), n[q] * 16); (o.instanceColor!.array as Float32Array).set(s.c.subarray(0, m * 3), n[q] * 3); n[q] += m; });
    this.meshes.forEach((o, q) => { o.count = n[q]; o.visible = n[q] > 0; for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor!, 3]] as [THREE.InstancedBufferAttribute, number][]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[q] * w); a.needsUpdate = true; } });
  }
  counts() { return this.meshes.map((m) => m.count); }
}
