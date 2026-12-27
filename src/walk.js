// Walk through Metz: a first-person view of the same village town.json draws on the map.
// Placeholder first pass. Places and spans come from town.json; today's roofs and trees come from walk.json
// (scripts/build-walk.py, measured from the 2017 lidar points). Solid and pale forms follow the same spans as the map.
// All wording comes from the text files (town.walk); none is held here.
import * as THREE from 'three';
import { loadJSON, loadCase } from './lib/text.js';
import { schoolParts, toPlate } from './lib/school-shape.js';
import { bars, panels, place, POST } from './lib/backstop.js';
import { nature, ground as makeLand } from './lib/nature/index.ts';

const FT = 0.3048, $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stateAt = (spans, y) => { for (const [a, b, s] of spans) if (y >= a && y < b) return s; return null; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- textures drawn in code ----------
function canvasTex(w, h, mw, mh, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / mw, 1 / mh); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const speckle = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 3); } };
const siding = (col) => canvasTex(64, 128, 1.6, .6, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, i * 32 + 29, w, 3); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, i * 32, w, 2); } });
const brick = (col) => canvasTex(128, 128, 1.0, .6, (g, w, h) => { g.fillStyle = '#b9aea2'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { g.fillStyle = col; g.fillRect(k * 26 + (r % 2) * 13 + 1, r * 16 + 1, 24, 14); g.fillStyle = `rgba(0,0,0,${.18 * rnd()})`; g.fillRect(k * 26 + (r % 2) * 13 + 1, r * 16 + 1, 24, 14); } });
const upright = (col, step) => canvasTex(128, 64, 1.2, 1.2, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += step) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 2, h); g.fillStyle = `rgba(0,0,0,${.1 * rnd()})`; g.fillRect(x, 0, step, h); } });
const shingle = (col) => canvasTex(128, 128, 2.4, 1.6, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(0,0,0,${.2 * rnd()})`; g.fillRect(k * 13, r * 16, 12, 16); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, r * 16 + 14, w, 2); } });
const ground = (col, w, a, n) => canvasTex(256, 256, w, w, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); speckle(g, W, H, n, a); });

// ---------- geometry gathered face by face ----------
class Faces {
  constructor() { this.p = []; this.u = []; this.c = []; }
  tri(a, b, c, ua, ub, uc, col) { this.p.push(...a, ...b, ...c); this.u.push(...ua, ...ub, ...uc); if (col) this.c.push(...col, ...col, ...col); }
  quad(a, b, c, d, ua, ub, uc, ud, col) { this.tri(a, b, c, ua, ub, uc, col); this.tri(a, c, d, ua, uc, ud, col); }
  box(o, A, B, ha, hb, y0, y1, col) {   // upright box around o with half sizes along A and B
    const P = (s, t, y) => [o[0] + A[0] * s * ha + B[0] * t * hb, y, o[1] + A[1] * s * ha + B[1] * t * hb], z = [0, 0];
    const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const [a, b] = [k[i], k[(i + 1) % 4]]; this.quad(P(...a, y0), P(...b, y0), P(...b, y1), P(...a, y1), z, z, z, z, col); }
    this.quad(...k.map((a) => P(...a, y1)), z, z, z, z, col);
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g;
  }
}
const rgb = (h) => new THREE.Color(h).toArray();

async function main() {
  const { data, text } = await loadCase('metz');
  const T = text.town, K = T.walk, U = T.ui, Q = new URLSearchParams(location.search);
  const [town, walk] = await Promise.all([loadJSON('./cases/metz/geo/town.json'), loadJSON('./cases/metz/geo/walk.json')]);
  document.title = K.title; $('title').textContent = K.title; $('back').textContent = K.back; $('infobtn').textContent = K.info; $('credit').textContent = text.credit;
  $('year').setAttribute('aria-label', U.year); $('go').setAttribute('aria-label', K.go); $('up').setAttribute('aria-label', K.up); $('down').setAttribute('aria-label', K.down);
  document.querySelectorAll('.x').forEach((b) => { b.setAttribute('aria-label', U.close); b.onclick = () => { $(b.dataset.close).hidden = true; }; });
  const coarse = matchMedia('(pointer:coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: Q.has('shot') });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfdde6, 500, 2300);   // lib/nature replaces how it looks
  const camera = new THREE.PerspectiveCamera(62, 1, .25, 6000); camera.rotation.order = 'YXZ';

  // ---------- ground: the village at 2 m, the land around it at 20 m ----------
  const D = town.dem, H = town.frame.size_ft * FT / 2, O = walk.outer;
  const tri = (n, m, step, half, z, X, Z) => {   // height on the same triangles the mesh draws
    const fi = clamp((X + half) / step, 0, n - 1.001), fj = clamp((Z + half) / step, 0, m - 1.001), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const a = z(i, j), b = z(i, j + 1), c = z(i + 1, j + 1), d = z(i + 1, j); return u + v < 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
  };
  const hi = (X, Z) => tri(D.nx, D.nz, D.step, H, (i, j) => D.z[j * D.nx + i] - D.min, X, Z);
  const oz = (i, j) => { const x = i * O.step - O.half, z = j * O.step - O.half, m = Math.max(Math.abs(x), Math.abs(z)); return m <= 241 ? O.z[j * O.n + i] / 10 - 2.5 : m <= 261 ? hi(x, z) : O.z[j * O.n + i] / 10; };
  const ozs = Float32Array.from({ length: O.n * O.n }, (_, k) => oz(k % O.n, Math.floor(k / O.n)));
  const hAt = (X, Z) => (Math.abs(X) < H && Math.abs(Z) < H ? hi(X, Z) : tri(O.n, O.n, O.step, O.half, (i, j) => ozs[j * O.n + i], X, Z));
  const wooded = (x, z) => { const i = Math.round((x + O.half) / O.step), j = Math.round((z + O.half) / O.step); return O.wood[j * O.n + i] === '1'; };
  const ways = [], base = await makeLand('./cases/metz/geo/cover.png', ways, wooded, coarse);   // grass, fields, woods floor, roads and streams
  const mesh = (n, m, step, half, z, drop) => {
    const p = [], ix = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = i * step - half, y = j * step - half; p.push(x, z(i, j), y); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { if (drop && [i, i + 1].every((a) => Math.abs(a * step - half) <= 241) && [j, j + 1].every((a) => Math.abs(a * step - half) <= 241)) continue; const a = j * n + i, b = a + n; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const M = new THREE.Mesh(g, base.mat); M.receiveShadow = true; scene.add(M);
  };
  mesh(D.nx, D.nz, D.step, H, (i, j) => D.z[j * D.nx + i] - D.min, false);
  mesh(O.n, O.n, O.step, O.half, (i, j) => ozs[j * O.n + i], true);

  // ---------- roads and streams: drawn in the ground, with only the yellow line laid on it ----------
  const strip = (pts, w, lift, mat, dash) => {
    const P = []; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = [pts[k], pts[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (dash ? 1.5 : 2))); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); } P.push(pts[pts.length - 1]);
    const F = new Faces(); let s = 0, prev = null; const cols = dash ? 1 : 4;
    P.forEach((q, k) => {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      if (k) s += Math.hypot(q[0] - P[k - 1][0], q[1] - P[k - 1][1]);
      const row = Array.from({ length: cols + 1 }, (_, i) => { const t = (i / cols - .5) * w, x = q[0] + nx * t, z = q[1] + nz * t; return [[x, hAt(x, z) + lift, z], [t, s]]; });
      if (prev && (!dash || s % 12 < 3)) for (let i = 0; i < cols; i++) F.quad(prev[i][0], prev[i + 1][0], row[i + 1][0], row[i][0], prev[i][1], prev[i + 1][1], row[i + 1][1], row[i][1]);
      prev = row;
    });
    const m = new THREE.Mesh(F.geo(), mat); m.receiveShadow = true; scene.add(m); return m;
  };
  const flat = (map, k, o = {}) => new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2, ...o });
  const mLine = flat(null, 4, { color: 0xe7c24a }), timed = [], T_ = (on, ...o) => timed.push({ on, o }), DIRT = 0, GRAVEL = 1, PAVED = 2, WATER = 3, PLATTED = 4;
  const way = (on, pts, w, ch) => ways.push({ on, pts, w, ch }), cx = town.corner[0], cz = town.corner[1];
  for (const r of walk.roads) {
    const main = /Metz|800/.test(r.name || '');
    if (!main) way((y) => y >= 1886 && y < 1919, r.pts, 2.8, DIRT);
    way((y) => y >= 1919 && !(main && y >= 1994), r.pts, r.w, GRAVEL); if (main) way((y) => y >= 1994, r.pts, r.w, PAVED); if (r.name === 'Metz Road') T_((y) => y >= 1994, strip(r.pts, .12, .09, mLine, true));
  }
  for (const L of town.layers.filter((l) => l.kind === 'street' && !l.id.startsWith('road_'))) {
    const [a, b, c, d] = L.geom[0], long = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(d[0] - a[0], d[1] - a[1]);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ends = (long ? [mid(a, d), mid(b, c)] : [mid(a, b), mid(c, d)]).map((p) => [clamp(p[0], -H + 1, H - 1), clamp(p[1], -H + 1, H - 1)]), wid = long ? Math.hypot(d[0] - a[0], d[1] - a[1]) : Math.hypot(b[0] - a[0], b[1] - a[1]);
    const first = L.id === 'main' || L.id === 'ns_north', on = (y) => stateAt(L.spans, y) === 'solid';
    way(on, ends, wid, PLATTED); way((y) => (first ? y < 1919 : on(y) && y >= 1880), ends, first ? 4.2 : 2.8, DIRT);
  }
  way((y) => y < 1919, [[cx, cz], [cx, H - 1]], 4.2, DIRT);
  for (const l of walk.lines) {
    const w = { stream: 5, township: 0, toll: 20, us20: 11, rail: 3, oldgrade: 0, local: 6 }[l.cls]; if (!w) continue;
    if (l.cls === 'stream') way(() => true, l.pts, w, WATER);
    else if (l.cls === 'local') { const paved = /Metz|200 S|800 E/.test(l.name || ''); way((y) => y < 1919, l.pts, 4.2, DIRT); way((y) => y >= 1919 && !(paved && y >= 1994), l.pts, w, GRAVEL); if (paved) way((y) => y >= 1994, l.pts, w, PAVED); }
    else way((y) => stateAt(l.spans, y) === 'solid', l.pts, w, l.cls === 'rail' ? GRAVEL : PAVED);
  }
  for (const r of walk.ponds) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, base.pond); m.position.y = Math.max(...r.map(([x, z]) => hAt(x, z))) * .3 + Math.min(...r.map(([x, z]) => hAt(x, z))) * .7 + .1; scene.add(m); T_((y) => y >= 1994, m);
  }

  // ---------- survey stakes at the lot corners ----------
  const stakes = [];
  for (const id of ['blocks_original', 'lotlines_original']) for (const g of town.layers.find((l) => l.id === id).geom) for (const p of g) if (!stakes.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < .8)) stakes.push(p);
  const stakeM = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, 1.1, .07), new THREE.MeshLambertMaterial({ color: 0xe2cf9f }), stakes.length), M4 = new THREE.Matrix4();
  stakes.forEach(([x, z], i) => stakeM.setMatrixAt(i, M4.makeTranslation(x, hAt(x, z) + .4, z))); stakeM.castShadow = true; scene.add(stakeM); T_((y) => y >= 1854 && y < 1860, stakeM);

  // ---------- buildings ----------
  const TEX = { plain: ground('#cfc9bd', 3, .08, 3000), white: siding('#f1efe8'), tan: siding('#cdbb9b'), board: upright('#9b8f80', 10), metal: upright('#dcdedd', 16), redbrick: brick('#8f4a3a'), stone: brick('#8b7768'), orangebrick: brick('#b5673f') };
  TEX.fence = canvasTex(64, 64, .3, .3, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#c3c9cb'; g.lineWidth = 7; for (const [a, b] of [[0, 1], [1, 0]]) for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(d * w, a * h); g.lineTo((d + 1) * w, b * h); g.stroke(); } });
  const ROOF = { gray: shingle('#77736e'), red: shingle('#8d3b30'), board: upright('#8c8072', 14) };
  const mats = {}; const matFor = (key, map, ghost) => (mats[key + ghost] ||= land.haze(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, vertexColors: key === 'detail', ...(key === 'fence' ? { transparent: true, depthWrite: false } : {}), ...(ghost ? { transparent: true, opacity: .42, depthWrite: false } : {}) })));
  const C = { trim: rgb(0xfaf9f4), glass: rgb(0x33424c), door: rgb(0x6b5442), big: rgb(0xc9cbc8), stone: rgb(0x9a958b), stain: rgb(0x8a4a3c), brick: rgb(0x8f4a3a), iron: rgb(0x3b3b3d), panel: rgb(0x9c5736), pipe: rgb(0x9da4a7), sky: rgb(0xb9c6c9) };
  const roadPts = walk.roads.flatMap((r) => r.pts.slice(1).flatMap((b, i) => { const a = r.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }));
  const rot = Math.atan2(town.transform.b, town.transform.a);
  const partsOf = (b) => {
    const R = walk.roofs[b.id]; if (R && !b.old) return { parts: R.parts.map((p) => ({ ...p, ang: R.ang })), base: R.base, fit: R.fit };
    if (b.at) { const [w, l, e, r] = b.form.map((v) => v * FT); return { parts: [{ c: b.at, ang: rot + (b.turn || 0), w, l, along: 'v', roof: 'gable', eave: e, ridge: r }], fit: b.id[0] === 'S' ? 'shop' : b.id[0] === 'H' ? (b.text === 'home36' ? 'guess36' : 'guess') : b.id === 'M17' ? 'mill' : /^M\d+$/.test(b.id) && +b.id.slice(1) > 60 ? 'symbol' : 'plat' }; }
    const h = b.h * FT, o = b.obb; return { parts: [{ c: o.c, ang: o.ang, w: o.w, l: o.l, along: o.w >= o.l ? 'u' : 'v', roof: b.roof === 'flat' ? 'flat' : 'gable', eave: b.roof === 'flat' ? h : h - 2.4, ridge: h }], fit: b.old === 'M40' ? 'old' : b.old ? 'oldPlain' : 'traced' };
  };
  // the school wore flat roofs behind parapets on the early postcard; its pitched roof and metal walls are drawn from 1994
  const cut = (sp, a, z) => sp.map(([f, t, s]) => [Math.max(f, a), Math.min(t, z), s]).filter(([f, t]) => f < t);
  const list = town.buildings.flatMap((b) => (b.id === 'M40' || b.id === 'M53' ? [{ ...b, old: b.id, spans: cut(b.spans, 0, 1994) }, { ...b, spans: cut(b.spans, 1994, 3000) }] : [b]));
  const FAM = [['M12', 'M12a', 'M12t'], ['M48', 'M48w'], ['M40', 'M53'], ['M62', 'M63']], built = list.map((b) => ({ b, ...partsOf(b) }));
  const inside = (p, x, z, m) => { const dx = x - p.c[0], dz = z - p.c[1], ca = Math.cos(p.ang), sa = Math.sin(p.ang); return Math.abs(dx * ca - dz * sa) < p.w / 2 + m && Math.abs(dx * sa + dz * ca) < p.l / 2 + m; };
  const picks = [];
  for (const B of built) {
    const { b, parts } = B, look = b.old === 'M40' ? { wall: 'orangebrick' } : b.old === 'M53' ? { wall: 'orangebrick', banks: 'open' } : walk.looks[b.id] || {}, W = new Faces(), R = new Faces(), X = new Faces(), kin = FAM.find((f) => f.includes(b.id)) || [b.id], near = built.filter((o) => kin.includes(o.b.id)).flatMap((o) => o.parts);
    if (B.base === undefined) { const hs = parts.flatMap((p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => hAt(p.c[0] + s * p.w / 2, p.c[1] + t * p.l / 2))); B.base = hs.reduce((a, v) => a + v, 0) / hs.length; }
    const small = b.text === 'osm_garage' || (b.text === 'osm_building' && parts[0].w * parts[0].l < 95);
    if (b.roof === 'backstop') {   // chain link on pipe
      const at = place(b.obb), D = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])) * FT;
      for (const [p, q] of bars) { const a = new THREE.Vector3(...at(p)), c = new THREE.Vector3(...at(q)), d = c.clone().sub(a).normalize(), s = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), t = new THREE.Vector3().crossVectors(d, s), r = POST * FT * .9, z = [0, 0];
        const ring = (o) => [0, 1, 2, 3, 4, 5].map((i) => o.clone().addScaledVector(s, Math.cos(i * Math.PI / 3) * r).addScaledVector(t, Math.sin(i * Math.PI / 3) * r).toArray()), A = ring(a), E = ring(c);
        for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; X.quad(A[i], A[j], E[j], E[i], z, z, z, z, C.pipe); } }
      for (const [p, q, r, s] of panels) { const l = D(p, q), h = D(p, s); W.quad(at(p), at(q), at(r), at(s), [0, 0], [l, 0], [l, h], [0, h]); }
    } else if (b.old === 'M40') {   // the school in its first form, from photographs
      const at = toPlate(b.obb);
      for (const q of schoolParts(-4)) {
        const P = (a, z, k) => (q.axis === 'x' ? at(k, a, z) : at(a, k, z)), F = q.m === 'brick' ? W : q.m === 'roof' ? R : X, col = F === X ? C[q.m] : null, V = q.pts.map(([a, z]) => new THREE.Vector2(a, z)), n = q.pts.length;
        for (const t of THREE.ShapeUtils.triangulateShape(V, [])) for (const k of [q.c0, q.c1]) F.tri(...t.map((i) => P(...q.pts[i], k)), ...t.map((i) => q.pts[i].map((v) => v * FT)), col);
        for (let i = 0; i < n; i++) { const a = q.pts[i], c = q.pts[(i + 1) % n], up = Math.abs(a[0] - c[0]) < Math.abs(a[1] - c[1]) ? 1 : 0; F.quad(P(...a, q.c0), P(...a, q.c1), P(...c, q.c1), P(...c, q.c0), [q.c0 * FT, a[up] * FT], [q.c1 * FT, a[up] * FT], [q.c1 * FT, c[up] * FT], [q.c0 * FT, c[up] * FT], col); }
      }
    } else parts.forEach((p, pi) => {
      const ca = Math.cos(p.ang), sa = Math.sin(p.ang), eU = [ca, -sa], eV = [sa, ca], alongU = p.along !== 'v', A = alongU ? eU : eV, N = alongU ? eV : eU, La = alongU ? p.w : p.l, Lb = alongU ? p.l : p.w, e = p.eave, r = p.ridge;
      const at = (a, n, y) => [p.c[0] + A[0] * a + N[0] * n, y, p.c[1] + A[1] * a + N[1] * n];
      if (b.roof === 'tower') {   // the 1901 entry and steeple: belfry roof measured, spire estimated from a street photograph
        const F = (v) => v * FT, bel = walk.roofs[b.id].top - .1, tip = F(65), lo = F(14), tc = [p.c[0] + La / 2 - F(5), p.c[1]], ex = [1, 0], ez = [0, 1];
        const col = (y0, y1, s) => { for (const [d, q] of [[ex, ez], [ez, ex]]) for (const g of [-1, 1]) { const P = (k, y) => [tc[0] + d[0] * k * s + q[0] * g * s, y, tc[1] + d[1] * k * s + q[1] * g * s]; W.quad(P(-1, y0), P(1, y0), P(1, y1), P(-1, y1), [-s, y0], [s, y0], [s, y1], [-s, y1]); } };
        // the entry west of the tower, tucked against the south wall
        for (const s of [-1, 1]) { W.quad(at(-La / 2, s * Lb / 2, 0), at(La / 2, s * Lb / 2, 0), at(La / 2, s * Lb / 2, lo), at(-La / 2, s * Lb / 2, lo), [-La / 2, 0], [La / 2, 0], [La / 2, lo], [-La / 2, lo]); W.quad(at(s * La / 2, -Lb / 2, 0), at(s * La / 2, Lb / 2, 0), at(s * La / 2, Lb / 2, lo), at(s * La / 2, -Lb / 2, lo), [-Lb / 2, 0], [Lb / 2, 0], [Lb / 2, lo], [-Lb / 2, lo]); }
        X.box(p.c, A, N, La / 2 + .1, Lb / 2 + .1, lo, lo + .2, C.trim);
        const w1 = F(5.2), w2 = F(4.95), w3 = F(4.65), y1 = bel * .54, y2 = bel * .75;
        col(0, y1, w1); X.box(tc, ex, ez, F(5.7), F(5.7), y1, y1 + .18, C.trim); col(y1 + .18, y2, w2); X.box(tc, ex, ez, F(5.8), F(5.8), y2, y2 + .2, C.trim); col(y2 + .2, bel - .3, w3); X.box(tc, ex, ez, F(6.3), F(6.3), bel - .3, bel, C.trim);
        const r0 = F(3.9), k = [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [tc[0] + Math.cos(a) * r0, bel, tc[1] + Math.sin(a) * r0]; });
        for (let i = 0; i < 8; i++) W.tri(k[(i + 1) % 8], k[i], [tc[0], tip, tc[1]], [0, 0], [1, 0], [.5, 5]);
        for (const [y, s, c] of [[y1 + 1.1, w2, C.glass], [y2 + 1.05, w3, C.door]]) { X.box(tc, ex, ez, s + .04, .42, y, y + 1.05, c); X.box(tc, ex, ez, .42, s + .04, y, y + 1.05, c); }   // windows, then belfry louvers
        const fx = tc[0] + w1, hw = 1.35;   // the front door and its gabled hood
        X.box([fx, tc[1]], ex, ez, .05, .95, .5, 2.9, C.trim); X.box([fx, tc[1]], ex, ez, .08, .8, .5, 2.7, C.door);
        for (const s of [-1, 1]) for (const h of [0, .1]) X.quad([fx, 3.1 + h, tc[1] + s * hw], [fx + 1.3, 3.1 + h, tc[1] + s * hw], [fx + 1.3, 4.05 + h, tc[1]], [fx, 4.05 + h, tc[1]], [0, 0], [0, 0], [0, 0], [0, 0], h ? C.stone : C.trim);
        X.tri([fx + 1.2, 3.1, tc[1] + hw], [fx + 1.2, 3.1, tc[1] - hw], [fx + 1.2, 4.05, tc[1]], [0, 0], [0, 0], [0, 0], C.trim);
        X.box(p.c, A, N, La / 2 + .05, Lb / 2 + .05, -1.5, .3, C.stone); X.box(tc, ex, ez, w1 + .05, w1 + .05, -1.5, .3, C.stone); return;
      }
      const open = look.shed, y0 = .3, prof = p.roof === 'flat' ? [[-Lb / 2, e], [Lb / 2, e]] : p.roof === 'gambrel' ? [[-Lb / 2, e], [-Lb * .3, e + (r - e) * .68], [0, r], [Lb * .3, e + (r - e) * .68], [Lb / 2, e]] : p.roof === 'hip' ? [[-Lb / 2, e], [Lb / 2, e]] : [[-Lb / 2, e], [0, r], [Lb / 2, e]];
      const par = p.roof === 'flat' && (look.wall || b.roof === 'flat') ? .55 : 0;
      if (open) { for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const q = at((i / 6 - .5) * (La - .3), s * (Lb / 2 - .15), 0); X.box([q[0], q[2]], A, N, .1, .1, -1, e, C.door); } } else {
        for (const s of [-1, 1]) W.quad(at(-La / 2, s * Lb / 2, y0), at(La / 2, s * Lb / 2, y0), at(La / 2, s * Lb / 2, e + par), at(-La / 2, s * Lb / 2, e + par), [-La / 2, y0], [La / 2, y0], [La / 2, e + par], [-La / 2, e + par]);
        for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) { const [n0, h0] = prof[i], [n1, h1] = prof[i + 1]; W.quad(at(s * La / 2, n0, y0), at(s * La / 2, n1, y0), at(s * La / 2, n1, h1 + par), at(s * La / 2, n0, h0 + par), [n0, y0], [n1, y0], [n1, h1 + par], [n0, h0 + par]); }
        X.box(p.c, A, N, La / 2 + .04, Lb / 2 + .04, -1.6, y0, C.stone);
      }
      const o = p.roof === 'flat' ? 0 : .4;
      if (p.roof === 'hip') {
        const m = Math.max(0, La / 2 - Lb / 2), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at(i * (La / 2 + .6), j * (Lb / 2 + .6), e - .1)), t0 = at(-m, 0, r), t1 = at(m, 0, r), z = [0, 0], w = [La, 0], u = [La / 2 + m, 3], v = [La / 2 - m, 3];
        R.quad(q[0], q[1], t1, t0, z, w, u, v); R.quad(q[2], q[3], t0, t1, w, z, v, u); R.tri(q[1], q[2], t1, z, [Lb, 0], [Lb / 2, 3]); R.tri(q[3], q[0], t0, z, [Lb, 0], [Lb / 2, 3]);
      } else for (let i = 0; i < prof.length - 1; i++) {
        let [n0, h0] = prof[i], [n1, h1] = prof[i + 1]; const L0 = Math.hypot(n1 - n0, h1 - h0), g = (h1 - h0) / (n1 - n0);
        if (o && i === 0) { n0 -= o; h0 -= o * g; } if (o && i === prof.length - 2) { n1 += o; h1 += o * g; }
        for (const d of o ? [.03, .13] : [.03]) R.quad(at(-La / 2 - o, n0, h0 + d), at(La / 2 + o, n0, h0 + d), at(La / 2 + o, n1, h1 + d), at(-La / 2 - o, n1, h1 + d), [-La / 2, 0], [La / 2, 0], [La / 2, L0], [-La / 2, L0]);
        if (o) for (const s of [-1, 1]) { const a = s * (La / 2 + o); X.quad(at(a, n0, h0 - .08), at(a, n1, h1 - .08), at(a, n1, h1 + .13), at(a, n0, h0 + .13), [0, 0], [0, 0], [0, 0], [0, 0], C.trim); }
      }
      if (open) { const q = at(La * .28, Lb / 2 + 1.4, 0); X.box([q[0], q[2]], A, N, .32, .32, -1, 11, C.iron); return; }
      if (look.chimney && !pi) { const q = at(La * .3, 0, 0); X.box([q[0], q[2]], A, N, .35, .35, e, r + 1, C.brick); }
      // openings: generic windows and doors, to give the placeholders a human scale
      const faces = [[A, N, La, Lb / 2, 0], [A, [-N[0], -N[1]], La, Lb / 2, 0], [N, A, Lb, La / 2, 1], [N, [-A[0], -A[1]], Lb, La / 2, 1]];
      const pane = (f, s, y, w, h, col, frame = .1) => { const [d, n, , off] = f, P = (k, v, g) => [p.c[0] + n[0] * (off + g) + d[0] * k, v, p.c[1] + n[1] * (off + g) + d[1] * k], z = [0, 0]; if (frame) X.quad(P(s - w / 2 - frame, y - frame, .03), P(s + w / 2 + frame, y - frame, .03), P(s + w / 2 + frame, y + h + frame, .03), P(s - w / 2 - frame, y + h + frame, .03), z, z, z, z, C.trim); X.quad(P(s - w / 2, y, .06), P(s + w / 2, y, .06), P(s + w / 2, y + h, .06), P(s - w / 2, y + h, .06), z, z, z, z, col); };
      const free = (f, s) => { const x = p.c[0] + f[1][0] * (f[3] + .45) + f[0][0] * s, z = p.c[1] + f[1][1] * (f[3] + .45) + f[0][1] * s; return !near.some((o) => o !== p && inside(o, x, z, .1)); };
      const ends = [...faces].sort((f, g) => { const D2 = (q) => { const x = p.c[0] + q[1][0] * (q[3] + 3), z = p.c[1] + q[1][1] * (q[3] + 3); return Math.min(...roadPts.map((a) => (a[0] - x) ** 2 + (a[1] - z) ** 2)); }; return D2(f) - D2(g); }), DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
      const facing = (k) => [...faces].sort((f, g) => (g[1][0] * DIR[k][0] + g[1][1] * DIR[k][1]) - (f[1][0] * DIR[k][0] + f[1][1] * DIR[k][1]))[0], front = look.bigdoor ? facing(look.bigdoor) : look.shop ? facing(look.shop) : ends[0];
      if (look.wainscot) for (const f of faces) pane(f, 0, .3, f[2], 1.1, C.brick, 0);
      if (look.falsefront) { const f = front; const P = (k, v) => [p.c[0] + f[1][0] * (f[3] + .02) + f[0][0] * k, v, p.c[1] + f[1][1] * (f[3] + .02) + f[0][1] * k]; W.quad(P(-f[2] / 2, y0), P(f[2] / 2, y0), P(f[2] / 2, r + .9), P(-f[2] / 2, r + .9), [0, 0], [f[2], 0], [f[2], r], [0, r]); }
      for (const f of faces) {
        const len = f[2];
        if (look.church) { if (f[4] === 0) for (let i = 0; i < 3; i++) { const s = (i - 1) * len * .3; if (free(f, s)) pane(f, s, 1.6, .9, 2.4, C.glass); } else if (f[1][0] > .5) { pane(f, .4, 1.9, 1.5, 2.5, C.stain, .15); } continue; }
        if (f === front && (look.bigdoor || (small && !look.shop))) { const n = look.bigdoor ? Math.max(1, Math.floor(len / 9)) : len > 6 ? 2 : 1; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * Math.min(5, len / n); if (free(f, s)) pane(f, s, .3, Math.min(3.4, len / n - .8), Math.min(3, e - .7), C.big); } continue; }
        if (look.banks) {   // the gym: a row of large windows under the eave, closed up today
          if (f[4]) { if (f === facing('w')) pane(f, len * .3, .3, 1.8, 2.4, C.door); continue; }
          const shut = look.banks === 'shut', bw = len / 6, wy = 9.6 * FT, wh = 7.6 * FT;
          if (!shut) pane(f, 0, wy - .15, len, wh + .35, C.trim, 0);
          for (let i = 0; i < 6; i++) { const s = (i - 2.5) * bw; if (!free(f, s)) continue; if (shut) { pane(f, s, wy, bw * .8, wh, C.big, 0); continue; } for (let a = 0; a < 6; a++) for (let c = 0; c < 3; c++) { const pw = bw * .8 / 6; pane([f[0], f[1], f[2], f[3] + .03, 0], s + (a - 2.5) * pw, wy + c * wh / 3, pw - .06, wh / 3 - .06, C.glass, 0); } }
          continue;
        }
        if (small && !look.wall) continue;
        if (f === front && look.shop) { for (const s of [-len * .28, len * .28]) if (free(f, s)) pane(f, s, .8, len * .32, 1.8, C.glass); if (free(f, 0)) pane(f, 0, .3, 1, 2.2, C.door); if (e > 6) for (let i = 0; i < 4; i++) pane(f, (i - 1.5) * len * .23, 4.4, .9, 1.6, C.glass); continue; }
        const tall = look.bays, n = Math.max(1, Math.round(len / (tall ? 2.6 : 3.3))), floors = e > 4.6 ? 2 : 1;
        for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * (len / n); if (!free(f, s)) continue; const door = !k && f === front && !pi && i === Math.floor(n / 2); if (door) pane(f, s, .3, .95, 2.05, C.door); else { const y = tall ? 1.1 + k * 3.4 : k ? Math.min(3.7, e - 1.7) : 1.05; pane(f, s, y, tall ? 1.7 : .85, Math.min(tall ? 2.1 : 1.4, e - y - .25), C.glass); } }
        if (f[4] && r - e > 2 && p.roof !== 'hip' && p.roof !== 'flat') pane(f, 0, e + .25, .75, 1.05, C.glass);
      }
    });
    B.grp = new THREE.Group(); B.grp.position.y = B.base; B.k = 0; B.to = 0;
    B.m = [[W, b.roof === 'backstop' ? 'fence' : look.wall || 'white', TEX], [R, look.roof || 'gray', ROOF], [X, 'detail', null]].filter(([f]) => f.p.length).map(([f, key, set]) => { const m = new THREE.Mesh(f.geo()); m.userData = { B, key: (set === ROOF ? 'r' : '') + key, map: set ? set[key] : null }; m.receiveShadow = true; B.grp.add(m); picks.push(m); return m; });
    B.box = new THREE.Box3().setFromObject(B.grp); scene.add(B.grp);
  }

  // ---------- sky, sun, and trees where the lidar found them ----------
  const unpack = (a) => Array.from({ length: a.length / 4 }, (_, i) => a.slice(i * 4, i * 4 + 4)).filter((t) => !(t[2] > 6.5 && t[3] < 1.75))   // tall and thin is a pole or a wire, not a crown
    .sort((p, q) => q[2] - p[2]).reduce((keep, t) => {   // one crown per tree: drop peaks inside a taller neighbour
      const near = (keep.g[Math.round(t[0] / 8) + ',' + Math.round(t[1] / 8)] ||= []), r = Math.min(6.4, Math.max(t[3], t[2] * .21));
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of keep.g[(Math.round(t[0] / 8) + i) + ',' + (Math.round(t[1] / 8) + j)] || []) if (Math.hypot(q[0] - t[0], q[1] - t[1]) < q[3] * .8) return keep;
      const n = [t[0], t[1], t[2], r]; near.push(n); keep.push(n); return keep;
    }, Object.assign([], { g: {} }));
  // Before the lidar: no tree on a road, in a building or on the school grounds, and one or two beside each house that then stood.
  const SPAN = [[1851, 1870], [1870, 1900], [1900, 1951], [1951, 1994], [1994, 2027]], off = (P, x, z) => { let m = 1e9; for (let k = 0; k < P.length - 1; k++) { const [a, b] = [P[k], P[k + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; };
  const cache = {}, then = (p) => { p = p < 0 ? 4 : p; if (cache[p]) return cache[p]; const [f, t] = SPAN[p], years = []; for (let y = f; y < t; y += 3) years.push(y); return (cache[p] = { ways: ways.filter((w) => w.ch !== PLATTED && years.some(w.on)).map((w) => ({ ...w, x0: Math.min(...w.pts.map((q) => q[0])) - 20, x1: Math.max(...w.pts.map((q) => q[0])) + 20, z0: Math.min(...w.pts.map((q) => q[1])) - 20, z1: Math.max(...w.pts.map((q) => q[1])) + 20 })), homes: built.filter((B) => B.b.spans.some(([a, b]) => a < t && b > f)) }); };
  const past = {
    free(p, x, z, r) { const N = then(p); return !N.ways.some((w) => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && off(w.pts, x, z) < w.w / 2 + r) && !(Math.abs(x) < 300 && Math.abs(z) < 300 && N.homes.some((B) => B.parts.some((q) => inside(q, x, z, r + 1)))); },
    yard(p) {
      const out = [], N = then(p); if (!p) return out; const h = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
      for (const B of N.homes) { if (B.parts[0].w * B.parts[0].l < 40 || !/home|house|_h$|hotel|^M(8|9)|^M1?0/.test(B.b.text + ' ' + B.b.id)) continue;
        const q = B.parts[0], want = h(q.c[0], q.c[1]) < .45 ? 2 : 1; for (let k = 0, n = 0; k < 14 && n < want; k++) { const a = h(q.c[0] + k, q.c[1]) * 6.283, d = Math.hypot(q.w, q.l) / 2 + 3.5 + 6 * h(q.c[1] + k, q.c[0]), x = q.c[0] + Math.cos(a) * d, z = q.c[1] + Math.sin(a) * d; if (Math.hypot(x - 45, z + 85) < 62 || !past.free(p, x, z, 2.5) || out.some((o) => Math.hypot(o[0] - x, o[1] - z) < 9)) continue; const v = h(x, z), t = p === 1 ? 6 + 6 * v : 11 + 8 * v; out.push([x, z, t, t * .3, p < 3 && v < .55 ? 9 : v < .85 ? 0 : 5]); n++; } }
      return out;
    },
  };
  const land = await nature(renderer, scene, [...unpack(walk.trees), ...unpack(walk.farTrees)], hAt, coarse, base, past), { sun, dir: SUN } = land;   // sky, sun and trees

  // ---------- the year ----------
  let year = 0, dirty = true;
  const eraFor = (y) => T.eras.reduce((a, e) => (y >= e.year ? e : a), T.eras[0]);
  const shotOf = (y) => K.shots.reduce((a, s) => (Math.abs(s.year - y) < 1 ? s : a), null);
  function setYear(y, jump) {
    year = y; $('year').value = y; $('yearout').textContent = y; $('yearbig').textContent = y; $('year').setAttribute('aria-valuetext', y);
    for (const { on, o } of timed) for (const m of o) m.visible = !!on(y);
    base.setYear(y);
    for (const B of built) { const s = stateAt(B.b.spans, y), show = s === 'solid' || s === 'probable'; B.state = s; B.to = show ? 1 : 0; if (jump) B.k = B.to; if (show) for (const m of B.m) { m.material = matFor(m.userData.key, m.userData.map, s === 'probable'); m.castShadow = s === 'solid'; } }
    [...$('shots').children].forEach((b, i) => b.setAttribute('aria-selected', String(K.shots[i].year === y)));
    const s = shotOf(y), e = eraFor(y); $('iname').textContent = s ? `${s.year}. ${s.name}` : `${y}. ${e.name}`; $('icap').textContent = s ? s.caption : e.caption;
    const off = T.offMap[e.key] || []; $('ilist').innerHTML = off.length ? `<h3>${esc(K.unplaced)}</h3><ul>${off.map((o) => `<li>${esc(o.name)}</li>`).join('')}</ul>` : '';
    dirty = true;
  }
  $('ihow').innerHTML = `<h3>${esc(U.method)}</h3>` + K.method.map((m) => `<p>${esc(m)}</p>`).join('');
  K.shots.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.innerHTML = `<b>${s.year}</b>${esc(s.name)}`; b.onclick = () => setYear(s.year); $('shots').append(b); });
  $('year').addEventListener('input', (e) => setYear(+e.target.value));
  $('infobtn').onclick = () => { $('card').hidden = true; $('info').hidden = !$('info').hidden; };

  // ---------- moving ----------
  const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fly: false }, EYE = 1.65, EDGE = 1150;
  const setMode = (f) => { me.fly = f; if (f && me.y < hAt(me.x, me.z) + 5) me.y = hAt(me.x, me.z) + 14; $('mode').textContent = f ? K.walkMode : K.flyMode; $('lift').hidden = !(f && coarse); hint(f ? (coarse ? K.hintFlyTouch : K.hintFly) : (coarse ? K.hintTouch : K.hintKeys)); dirty = true; };
  let hintT; const hint = (t) => { $('hint').textContent = t; $('hint').style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { $('hint').style.opacity = 0; }, 6500); };
  $('mode').onclick = () => setMode(!me.fly);
  const go = $('go'); go.innerHTML = `<option value="">${esc(K.go)}</option>` + K.places.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
  const goto = (p) => { const [x, z, tx, tz, alt] = data.walk.places[p.id]; me.x = x; me.z = z; me.yaw = Math.atan2(-(tx - x), -(tz - z)); me.y = hAt(x, z) + (alt || EYE); setMode(!!alt); me.pitch = alt ? -Math.atan2(alt, Math.hypot(tx - x, tz - z)) : .04; };
  go.onchange = () => { if (go.value !== '') goto(K.places[+go.value]); go.value = ''; go.blur(); };
  const keys = new Set(), MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space']);
  addEventListener('keydown', (e) => { if (/INPUT|SELECT|BUTTON|^A$/.test(e.target.tagName) && e.target.id !== 'c') return; if (e.code === 'KeyF') setMode(!me.fly); if (e.code === 'Escape') { $('card').hidden = $('info').hidden = true; } if (MOVE.has(e.code) && !e.metaKey && !e.ctrlKey) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const cv = $('c'); let drag = null;
  cv.addEventListener('pointerdown', (e) => { cv.focus({ preventScroll: true }); if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = coarse ? .0052 : .0036; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy); if (drag.d > 5) { me.yaw += dx * k; me.pitch = clamp(me.pitch + dy * k, -1.45, 1.3); dirty = true; } });
  const drop = (e) => { if (!drag || drag.id !== e.pointerId) return; const tap = e.type === 'pointerup' && drag.d <= 5; drag = null; if (tap) { const h = hit((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / cv.clientHeight) * 2, 400); if (h) openCard(h); else $('card').hidden = true; } };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (me.fly) me.y += e.deltaY * .06; else step(0, -Math.sign(e.deltaY) * 1.2); dirty = true; }, { passive: false });
  const st = $('stick'), knob = st.firstElementChild, joy = { x: 0, y: 0 };
  const push = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; knob.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; };
  st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); push(e); }); st.addEventListener('pointermove', (e) => { if (st.hasPointerCapture(e.pointerId)) push(e); });
  for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { joy.x = joy.y = 0; knob.style.transform = ''; });
  let lift = 0; for (const [id, v] of [['up', 1], ['down', -1]]) { $(id).addEventListener('pointerdown', () => { lift = v; }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(t, () => { lift = 0; }); }
  function step(side, fwd) {
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw); let x = clamp(me.x - s * fwd + c * side, -EDGE, EDGE), z = clamp(me.z - c * fwd - s * side, -EDGE, EDGE);
    const walls = me.fly ? [] : built.filter((B) => B.to && B.state === 'solid' && !walk.looks[B.b.id]?.shed).flatMap((B) => B.parts), stuck = (X, Z) => walls.some((p) => inside(p, X, Z, .45));
    for (const p of walls) if (inside(p, x, z, .5)) {
      const dx = x - p.c[0], dz = z - p.c[1], ca = Math.cos(p.ang), sa = Math.sin(p.ang); let u = dx * ca - dz * sa, v = dx * sa + dz * ca; const pu = p.w / 2 + .5 - Math.abs(u), pv = p.l / 2 + .5 - Math.abs(v);
      if (pu < pv) u = Math.sign(u) * (p.w / 2 + .5); else v = Math.sign(v) * (p.l / 2 + .5); x = p.c[0] + u * ca + v * sa; z = p.c[1] - u * sa + v * ca;
    }
    if (walls.length && stuck(x, z) && !stuck(me.x, me.z)) return;   // a gap too narrow to pass
    me.x = x; me.z = z;
  }

  // ---------- looking and cards ----------
  const ray = new THREE.Raycaster();
  function hit(x, y, far) { ray.setFromCamera(new THREE.Vector2(x, y), camera); ray.far = far; const h = ray.intersectObjects(picks.filter((m) => m.userData.B.to), false)[0]; return h?.object.userData.B; }
  const wording = (b) => ({ ...(T.buildings[b.text] || {}), ...(T.buildings[b.id] || {}) });
  function openCard(B) {
    const b = B.b, t = wording(b), R = T.builtRules, seen = b.est ? R.est.replace('{y}', b.est) : b.osm != null && !T.buildings[b.id]?.built ? (b.map38 ? R.map38 : b.map60 ? (b.seen51 ? R.map60by51 : R.map60) : b.seen51 ? R.seen51 : b.seen60 ? R.seen60 : b.seen94 ? R.seen94 : b.spans[0][0] >= 1995 ? R.after94 : R.unknown) : t.built;
    $('info').hidden = true; $('cname').textContent = t.name;
    $('cfields').innerHTML = [[U.use, t.use], [U.built, seen], [U.gone, t.gone ?? (b.osm != null ? R.gone : null)]].filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const known = walk.looks[b.id] && ['measured', 'outline'].includes(B.fit) && b.id !== 'M54'; $('cbasis').textContent = K.basis[b.roof === 'tower' ? 'tower' : b.roof === 'backstop' ? 'memory' : B.fit + (known ? 'Look' : '')] + (B.state === 'probable' && B.b.id[0] !== 'H' ? ' ' + K.basis.probable : ''); $('cnote').textContent = t.note || '';
    const L = $('clink'); L.hidden = !(t.cutaway || t.mills); L.textContent = t.mills ? U.mills : U.cutaway; L.href = t.mills ? './mills.html#' + t.mills : './school.html';
    $('card').hidden = false; $('card').scrollTop = 0;
  }
  let aimB = null; $('aim').onclick = () => { if (aimB) openCard(aimB); };
  function look() { const B = hit(0, 0, me.fly ? 160 : 55); if (B !== aimB) { aimB = B; $('aim').hidden = !B; if (B) $('aim').textContent = wording(B.b).name; } }

  // ---------- drawing ----------
  const foot = document.querySelector('footer'), size = () => { const w = innerWidth, h = innerHeight - foot.offsetHeight; document.documentElement.style.setProperty('--foot', foot.offsetHeight + 'px'); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); dirty = true; };
  addEventListener('resize', size); size();
  let last = performance.now(), aimAt = 0, moved = false;
  function frame(now) {
    const gap = (now - last) / 1000, dt = Math.min(.05, gap); last = now;
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joy.y, s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + joy.x, turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0), v = (keys.has('KeyE') || keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) + lift;
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.6 : 1, sp = (me.fly ? clamp((me.y - hAt(me.x, me.z)) * .5, 9, 70) : 4) * run * dt;
    if (turn) { me.yaw += turn * 1.5 * dt; dirty = true; } if (f || s) { step(s * sp, f * sp); dirty = true; } if (me.fly && v) { me.y += v * sp; dirty = true; }
    const g = hAt(me.x, me.z); if (me.fly) me.y = clamp(me.y, g + 1.65, g + 900); else { const y = g + EYE; if (Math.abs(y - me.y) > .002) { me.y += (y - me.y) * Math.min(1, dt * 12); dirty = true; } }
    for (const B of built) { if (B.k !== B.to) { B.k = B.to > B.k ? Math.min(1, B.k + dt * 1.6) : Math.max(0, B.k - dt * 1.6); dirty = true; } B.grp.visible = B.k > 0; B.grp.scale.y = Math.max(.001, B.k * B.k * (3 - 2 * B.k)); }
    if (dirty) {
      dirty = false; camera.position.set(me.x, me.y, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
      const R = me.fly ? clamp((me.y - g) * 2.2, 90, 330) : 75, sc = sun.shadow.camera, snap = R / 512, fx = me.x - Math.sin(me.yaw) * R * .6, fz = me.z - Math.cos(me.yaw) * R * .6;
      if (sc.right !== R) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 1400 }); sc.updateProjectionMatrix(); sun.shadow.bias = -R * 2.2e-6; }
      sun.target.position.set(Math.round(fx / snap) * snap, g, Math.round(fz / snap) * snap); sun.position.copy(sun.target.position).addScaledVector(SUN, 600);
      camera.updateMatrixWorld(); land.before(camera, year, dt); renderer.render(scene, camera); if (moved && !Q.has('shot') && land.pace(gap)) size(); moved = true; if (now - aimAt > 140) { aimAt = now; look(); } else setTimeout(() => { look(); }, 160);
    } else moved = false;
    requestAnimationFrame(frame);
  }
  goto(K.places.find((p) => p.id === (Q.get('at') || 'mainwest')) || K.places[0]);
  if (Q.get('pos')) { const [x, z, yaw, pitch, alt] = Q.get('pos').split(',').map(Number); Object.assign(me, { x, z, yaw: yaw * Math.PI / 180, pitch: (pitch || 0) * Math.PI / 180 }); me.y = hAt(x, z) + (alt || EYE); setMode(!!alt); me.pitch = (pitch || 0) * Math.PI / 180; }
  setYear(clamp(+(Q.get('year') || 2026), 1851, 2026), true);
  if (Q.get('card')) openCard(built.find((B) => B.b.id === Q.get('card') && stateAt(B.b.spans, year)));
  land.hazeAll(); requestAnimationFrame(frame);
  window.__walk = { me, land, built, setYear, step, hAt, renderer, inside, get year() { return year; } }; window.__ready = true;
}
main().catch((e) => { console.error(e); window.__error = String(e); window.__ready = true; });
