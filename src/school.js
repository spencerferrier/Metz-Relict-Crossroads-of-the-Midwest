// Showcase cutaway: the Metz Consolidated School (1919), isometric, in the style of the Ferrier mills graphic.
// Units are feet. x runs along the long side toward the front (right-front), y across the building
// (left-front), z up; grade is z = 0. Front (entrance) elevation at x = 100, long side at y = 67.
// Documented from the postcard: parapets, shields, entrance block, window bands, belt course, walk.
// Footprint measured on today's roof (inferred, plus or minus 10 ft). Heights are scaled from the
// postcard (no ruler). Floor plan, desks, lower floor and boiler are probable (not found).
// Wording lives in src/cases/metz/text/<version>.json; facts in src/cases/metz/case.json.
import { loadCase, fill } from './lib/text.js';

const NS = 'http://www.w3.org/2000/svg';
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
const pr = (x, y, z) => [(x - y) * C30, (x + y) * S30 - z];
const fmt = (n) => (Math.round(n * 100) / 100).toString();
const ps = (list) => list.map((p) => { const q = pr(...p); return fmt(q[0]) + ',' + fmt(q[1]); }).join(' ');
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs ?? {}) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
const g = (parent, cls) => el('g', cls ? { class: cls } : {}, parent);
const poly = (parent, list, cls) => el('polygon', { points: ps(list), class: cls ?? '' }, parent);
const pl = (parent, list, cls) => el('polyline', { points: ps(list), class: cls ?? '' }, parent);
const ln = (parent, a, b, cls = 'thin', sw) => { const p = pr(...a), q = pr(...b); const e = el('line', { x1: fmt(p[0]), y1: fmt(p[1]), x2: fmt(q[0]), y2: fmt(q[1]), class: cls }, parent); if (sw) e.setAttribute('style', 'stroke-width:' + sw); return e; };
function box(parent, x, y, z, w, d, h, cls) {
  const gg = g(parent, cls);
  poly(gg, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], 'top');
  poly(gg, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], 'xf');
  poly(gg, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], 'yf');
  return gg;
}
function ringPts(axis, c, r, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * 2 * Math.PI, a = r * Math.cos(t), b = r * Math.sin(t);
    out.push(axis === 'x' ? [c[0], c[1] + a, c[2] + b] : axis === 'y' ? [c[0] + a, c[1], c[2] + b] : [c[0] + a, c[1] + b, c[2]]);
  }
  return out;
}
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function cyl(parent, axis, c, L, r, cls) {
  const c2 = axis === 'x' ? [c[0] + L, c[1], c[2]] : axis === 'y' ? [c[0], c[1] + L, c[2]] : [c[0], c[1], c[2] + L];
  const A = ringPts(axis, c, r), B = ringPts(axis, c2, r);
  const H = hull(A.concat(B).map((p) => pr(...p)));
  const gg = g(parent, cls);
  el('polygon', { points: H.map((q) => fmt(q[0]) + ',' + fmt(q[1])).join(' '), class: 'body' }, gg);
  poly(gg, B, 'cap');
  return gg;
}
function marker(parent, p, n, prob, r = 1.7) {
  const q = pr(...p), m = g(parent, 'mk' + (prob ? ' prob' : ''));
  el('circle', { cx: fmt(q[0]), cy: fmt(q[1]), r: fmt(r), style: 'stroke-width:' + fmt(r * (prob ? 0.2 : 0.26)) + (prob ? ';stroke-dasharray:' + fmt(r * 0.38) + ' ' + fmt(r * 0.26) : '') }, m);
  const t = el('text', { x: fmt(q[0]), y: fmt(q[1] + r * 0.04), style: 'font-size:' + fmt(r * 1.25) + 'px' }, m);
  t.textContent = n;
}

// ---- geometry (feet) ----
const L = 100, D = 67;           // footprint: x along the long side, y across
const ZL = -5, ZF = 4, ZTOP = 21; // lower floor, main floor, wall top (coping)
const CUTX = 66;                  // roof and long wall removed for x < CUTX
const SILL = 6.5, HEAD = 15.5;    // main-floor window band
const BELT = [16.2, 16.9];

// a window on a face: face 'x' (plane x = c, spans y) or 'y' (plane y = c, spans x)
function win(parent, face, c, a0, a1, z0, z1, cls = 'glass', mull = true) {
  const pts = face === 'x' ? [[c, a0, z0], [c, a1, z0], [c, a1, z1], [c, a0, z1]] : [[a0, c, z0], [a1, c, z0], [a1, c, z1], [a0, c, z1]];
  poly(parent, pts, cls);
  if (mull) {
    const zm = z0 + (z1 - z0) * 0.55;
    if (face === 'x') ln(parent, [c, a0, zm], [c, a1, zm], 'ln', 0.18); else ln(parent, [a0, c, zm], [a1, c, zm], 'ln', 0.18);
  }
}
// a band on a face (belt course, coping)
function band(parent, face, c, a0, a1, z0, z1, cls = 'white f') {
  poly(parent, face === 'x' ? [[c, a0, z0], [c, a1, z0], [c, a1, z1], [c, a0, z1]] : [[a0, c, z0], [a1, c, z0], [a1, c, z1], [a0, c, z1]], cls);
}
// Mission parapet outline in a face's plane: base from a0 to a1 at z0, shoulders, then a round crown.
function parapet(parent, face, c, a0, a1, z0, rise, shieldScale = 1) {
  const w = a1 - a0, mid = (a0 + a1) / 2, r = w * 0.2, zc = z0 + rise - r;
  const pts2 = [[a0, z0], [a0, z0 + rise * 0.28], [a0 + w * 0.12, z0 + rise * 0.28], [a0 + w * 0.12, z0 + rise * 0.4], [mid - r * 1.35, z0 + rise * 0.42]];
  // concave sweep up into the crown
  for (let i = 1; i <= 6; i++) { const t = i / 6; pts2.push([mid - r * 1.35 + r * 0.35 * t, z0 + rise * 0.42 + (zc - z0 - rise * 0.42) * Math.sin(t * Math.PI / 2)]); }
  for (let i = 0; i <= 16; i++) { const t = Math.PI - i / 16 * Math.PI; pts2.push([mid + r * Math.cos(t), zc + r * Math.sin(t)]); }
  for (let i = 0; i <= 6; i++) { const t = 1 - i / 6; pts2.push([mid + r * 1.35 - r * 0.35 * t, z0 + rise * 0.42 + (zc - z0 - rise * 0.42) * Math.sin(t * Math.PI / 2)]); }
  pts2.push([a1 - w * 0.12, z0 + rise * 0.4], [a1 - w * 0.12, z0 + rise * 0.28], [a1, z0 + rise * 0.28], [a1, z0]);
  const to3 = ([a, z]) => (face === 'x' ? [c, a, z] : [a, c, z]);
  poly(parent, pts2.map(to3), 'brick-face f');
  // coping along the outline
  pl(parent, pts2.slice(1, -1).map(([a, z]) => to3([a, z + 0.25])), 'coping');
  // shield
  const sw = 1.5 * shieldScale, sh = 2.1 * shieldScale, sz = zc - r * 0.25;
  const sp = [[mid - sw, sz + sh * 0.5], [mid + sw, sz + sh * 0.5], [mid + sw, sz - sh * 0.1], [mid, sz - sh * 0.75], [mid - sw, sz - sh * 0.1]];
  poly(parent, sp.map(to3), 'white f');
  return pts2;
}

async function main() {
  const { data, text } = await loadCase('metz');
  const T = text.schoolCutaway, used = new Set();
  const F = (s) => fill(s, data, text, used);
  document.getElementById('eyebrow').textContent = T.eyebrow;
  document.getElementById('title').textContent = T.title;
  document.getElementById('deck').innerHTML = F(T.deck);
  document.getElementById('credit').textContent = text.credit.split(' \u00b7 ')[0];
  document.getElementById('credit2').textContent = text.credit;
  document.getElementById('lgCut').textContent = T.legendCut;
  document.getElementById('caption').textContent = T.caption;
  const back = document.getElementById('back');
  if (back && text.town) back.textContent = text.town.ui.back;
  document.getElementById('keyhead').textContent = T.keyTitle;
  document.getElementById('tiles').innerHTML = T.tiles.map((t) => {
    return `<div class="tile"><span class="k">${t.k}</span><span class="v">${F(t.v)}</span></div>`;
  }).join('');
  document.getElementById('key').innerHTML = T.key.map((it) => `<li class="${it.prob ? 'prob' : ''}"><span class="n">${it.n}</span><span>${F(it.t)}</span></li>`).join('');

  const svg = document.getElementById('draw');
  const style = document.createElementNS(NS, 'style');
  style.textContent = '.brick-face{fill:var(--brick)} .coping{fill:none;stroke:var(--stone-lt);stroke-width:.55;stroke-linejoin:round} .brick-face-dk{fill:var(--brick-dk)} .court{fill:none;stroke:var(--stone-lt);stroke-width:.34;stroke-linejoin:round}';
  svg.appendChild(style);
  const S = g(svg, 'scene');

  // ---------- ground, walk ----------
  poly(S, [[-58, -110, 0], [48, -110, 0], [48, -6, 0], [124, -6, 0], [124, 80, 0], [-8, 80, 0], [-8, 0, 0], [-58, 0, 0]], 'ground');
  poly(S, [[102.5, 30.5, 0.05], [128, 30.5, 0.05], [128, 36.5, 0.05], [102.5, 36.5, 0.05]], 'walk f');

  // ---------- the gym, south of the school (behind it here), at today's footprint and eave height ----------
  // The front is taken to face west, toward the village, so south is low y. Court, bleachers and baskets are probable.
  {
    const X0 = -47, X1 = 38, Y0 = -101, Y1 = -9, F0 = 3.4, EV = F0 + 17.5, RG = F0 + 22.6, XM = (X0 + X1) / 2, LOW = F0 + 3;
    const G = g(S, 'gym');
    // far walls at full height, with the gable of the south end
    box(G, X0 - 1, Y0 - 1, 0, 1, Y1 - Y0 + 2, EV, 'brick');
    poly(G, [[X0 - 1, Y0 - 1, EV], [X1 + 1, Y0 - 1, EV], [XM, Y0 - 1, RG]], 'brick-face-dk f');
    box(G, X0 - 1, Y0 - 1, 0, X1 - X0 + 2, 1, EV, 'brick');
    poly(G, [[X0, Y0, F0], [X0, Y1, F0], [X0, Y1, EV - 0.6], [X0, Y0, EV - 0.6]], 'f').setAttribute('style', 'fill:var(--plaster)');
    poly(G, [[X0, Y0, F0], [X1, Y0, F0], [X1, Y0, EV - 0.6], [XM, Y0, RG - 0.9], [X0, Y0, EV - 0.6]], 'f').setAttribute('style', 'fill:var(--plaster-dk)');
    // the floor, boards laid the long way
    poly(G, [[X0, Y0, F0], [X1, Y0, F0], [X1, Y1, F0], [X0, Y1, F0]], 'plank f');
    for (let x = X0 + 2; x < X1; x += 2) ln(G, [x, Y0, F0], [x, Y1, F0], 'thin', 0.03);
    // court, 74 by 42 ft, with the narrow keyhole lanes of the time
    const CX = XM, CY = (Y0 + Y1) / 2, HL = 37, HW = 21, zf = F0 + 0.02;
    const court = [[CX - HW, CY - HL, zf], [CX + HW, CY - HL, zf], [CX + HW, CY + HL, zf], [CX - HW, CY + HL, zf]];
    poly(G, court, '').setAttribute('style', 'fill:var(--court);stroke:none');
    for (let x = CX - HW + 2; x < CX + HW; x += 2) ln(G, [x, CY - HL, zf], [x, CY + HL, zf], 'thin', 0.03);
    const mark = (pts) => pl(G, pts, 'court');
    const ring = (y, r, a0 = 0, a1 = 2 * Math.PI) => mark(Array.from({ length: 41 }, (_, i) => { const a = a0 + (a1 - a0) * i / 40; return [CX + r * Math.cos(a), y + r * Math.sin(a), zf]; }));
    mark([...court, court[0]]);
    mark([[CX - HW, CY, zf], [CX + HW, CY, zf]]); ring(CY, 6); ring(CY, 2);
    for (const s of [-1, 1]) {
      const yb = CY + s * HL, yf = yb - s * 19;
      poly(G, [[CX - 3, yb, zf], [CX + 3, yb, zf], [CX + 3, yf, zf], [CX - 3, yf, zf]], '').setAttribute('style', 'fill:var(--brick);fill-opacity:.55;stroke:none');
      mark([[CX - 3, yb, zf], [CX - 3, yf, zf], [CX + 3, yf, zf], [CX + 3, yb, zf]]); ring(yf, 6);
    }
    const bleachers = (xa, dir) => { for (let i = 0; i < 4; i++) { const k = dir > 0 ? 3 - i : i, x = xa + i * 2.6; box(G, x, Y0 + 14, F0, 2.6, Y1 - Y0 - 28, 1.4 * (k + 1), 'wood'); } };
    const basket = (s) => {
      const yb = CY + s * (HL - 4), wall = s < 0 ? Y0 : null;
      if (wall !== null) for (const dx of [-2, 2]) ln(G, [CX + dx, wall, F0 + 12.5], [CX + dx, yb, F0 + 12], 'ln', 0.25);
      else for (const dx of [-2, 2]) ln(G, [CX + dx, CY + HL + 3, F0], [CX + dx, yb, F0 + 12], 'ln', 0.3);
      poly(G, [[CX - 3, yb, F0 + 9], [CX + 3, yb, F0 + 9], [CX + 3, yb, F0 + 13], [CX - 3, yb, F0 + 13]], 'white f');
      const c = [CX, yb - s * 1.25, F0 + 10], rim = ringPts('z', c, 0.8, 20), net = ringPts('z', [c[0], c[1], c[2] - 1.5], 0.5, 20);
      for (let i = 0; i < 20; i += 4) ln(G, rim[i], net[i], 'thin', 0.06);
      pl(G, [...rim, rim[0]], '').setAttribute('style', 'fill:none;stroke:var(--brick);stroke-width:.3');
    };
    bleachers(X0 + 0.4, 1); basket(-1); basket(1); bleachers(X1 - 10.8, -1);
    // near walls cut low, and the outline of what was lifted away
    box(G, X0 - 1, Y1, 0, X1 - X0 + 2, 1, LOW, 'brick');
    box(G, X1, Y0 - 1, 0, 1, Y1 - Y0 + 2, LOW, 'brick');
    pl(G, [[X0 - 1, Y1 + 1, EV], [XM, Y1 + 1, RG], [X1 + 1, Y1 + 1, EV], [X1 + 1, Y0 - 1, EV]], 'phantom');
    pl(G, [[XM, Y1 + 1, RG], [XM, Y0 - 1, RG]], 'phantom');
    for (const [x, y] of [[X0 - 1, Y1 + 1], [X1 + 1, Y1 + 1]]) pl(G, [[x, y, LOW], [x, y, EV]], 'phantom');
  }

  // ---------- back walls, full height (inner faces seen) ----------
  box(S, -1, -1, 0, 1, D + 1, ZTOP, 'brick');          // x = 0 wall
  poly(S, [[0, 0, ZL], [0, 39, ZL], [0, 39, ZF], [0, 0, ZF]], 'hole');
  box(S, -1, -1, 0, CUTX + 1, 1, ZTOP, 'brick');        // y = 0 wall
  // inner faces of the back walls: plaster, windows, chalkboards
  poly(S, [[0, 0, ZF], [0, D, ZF], [0, D, ZTOP - 2], [0, 0, ZTOP - 2]], 'f', ).setAttribute('style', 'fill:var(--plaster)');
  poly(S, [[0, 0, ZF], [CUTX, 0, ZF], [CUTX, 0, ZTOP - 2], [0, 0, ZTOP - 2]], 'f').setAttribute('style', 'fill:var(--plaster-dk)');
  for (const x0 of [3, 8.5, 14, 25, 30.5, 36, 47, 52.5, 58]) win(S, 'y', 0.02, x0, x0 + 3.6, SILL, HEAD, 'glass-in', false);
  for (const y0 of [4, 11, 18]) poly(S, [[0.02, y0, 7.5], [0.02, y0 + 5.5, 7.5], [0.02, y0 + 5.5, 11.5], [0.02, y0, 11.5]], 'board');

  // ---------- lower floor opened in the front-left room (x 0..22, y 39..67) ----------
  poly(S, [[0, 39, ZL], [22, 39, ZL], [22, D, ZL], [0, D, ZL]], 'hole');
  poly(S, [[0.02, 39, ZL], [0.02, D, ZL], [0.02, D, ZF], [0.02, 39, ZF]], 'cutd f');
  // main floor where it stands
  poly(S, [[0, 0, ZF], [CUTX, 0, ZF], [CUTX, 39, ZF], [0, 39, ZF]], 'plank f');
  poly(S, [[22, 39, ZF], [CUTX, 39, ZF], [CUTX, D, ZF], [22, D, ZF]], 'plank f');
  for (let x = 2; x < CUTX; x += 2) { ln(S, [x, 0, ZF], [x, 39, ZF], 'thin', 0.03); if (x > 22) ln(S, [x, 39, ZF], [x, D, ZF], 'thin', 0.03); }
  poly(S, [[0, 39, ZL], [22, 39, ZL], [22, 39, ZF], [0, 39, ZF]], 'cut f');   // floor and wall cut, seen from the open room
  // boiler, smoke pipe and coal in the lower floor (probable)
  box(S, 2, 42, ZL, 15, 9, 0.6, 'brick');
  cyl(S, 'x', [3, 46.5, ZL + 3.4], 12, 2.8, 'cyl-iron');
  ln(S, [3.2, 46.5, ZL + 6.2], [3.2, 46.5, ZF - 0.2], 'ln', 0.55);
  ln(S, [3.2, 46.5, ZF - 0.2], [0.2, 46.5, ZF - 0.2], 'ln', 0.55);
  box(S, 10, 56, ZL, 8, 7, 2.2, 'earthb');
  poly(S, [[22, 39, ZL], [22, D, ZL], [22, D, ZF], [22, 39, ZF]], 'cutd f').setAttribute('style', 'opacity:0');

  // ---------- rooms, desks, partitions (cut at z 13), back to front ----------
  const PART = 13;
  const desks = (x0, y0, w, d) => {
    // teacher's desk at the low-x end, pupils' desks in rows facing it
    box(S, x0 + 2.2, y0 + d / 2 - 2, ZF, 2.4, 4, 2.6, 'wood');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const x = x0 + 7 + i * 3.6, y = y0 + 3 + j * ((d - 6) / 4.4);
      box(S, x, y, ZF, 1.7, 1.5, 2.3, 'wood');
    }
  };
  const xwall = (x, y0, y1, z0 = ZF) => box(S, x - 0.35, y0, z0, 0.7, y1 - y0, PART - z0, 'plaster');
  const ywall = (y, x0, x1, z0 = ZF) => box(S, x0, y - 0.35, z0, x1 - x0, 0.7, PART - z0, 'plaster');
  // far rooms (y 0..28)
  desks(0, 0, 22, 28); xwall(22, 0, 28);
  desks(22, 0, 22, 28); poly(S, [[22.36, 3, 7.5], [22.36, 12, 7.5], [22.36, 12, 11.5], [22.36, 3, 11.5]], 'board'); xwall(44, 0, 28);
  desks(44, 0, 22, 28); poly(S, [[44.36, 3, 7.5], [44.36, 12, 7.5], [44.36, 12, 11.5], [44.36, 3, 11.5]], 'board');
  ywall(28, 0, CUTX);
  // corridor (y 28..39): doors drawn as gaps are omitted at this scale
  ywall(39, 0, 22, ZL); ywall(39, 22, CUTX);
  // near rooms (y 39..67); the first is opened to the lower floor
  xwall(22, 39, D, ZL);
  desks(22, 39, 22, 28); poly(S, [[22.36, 44, 7.5], [22.36, 54, 7.5], [22.36, 54, 11.5], [22.36, 44, 11.5]], 'board'); xwall(44, 39, D);
  desks(44, 39, 22, 28); poly(S, [[44.36, 44, 7.5], [44.36, 54, 7.5], [44.36, 54, 11.5], [44.36, 44, 11.5]], 'board');

  // ---------- long wall stub (y = 67, x 0..66), cut below the window sills ----------
  box(S, 0, D, 0, CUTX, 1, SILL - 0.6, 'brick');
  for (const x0 of [5, 13, 27, 35, 49, 57]) win(S, 'y', D + 1.01, x0, x0 + 3.4, 1, 3.6, 'glass', false);   // lower-floor windows (probable)
  // phantom: the wall and parapet removed for the cutaway
  const ph = g(S, '');
  pl(ph, [[0, D + 1, SILL - 0.6], [0, D + 1, ZTOP], [CUTX, D + 1, ZTOP]], 'phantom');
  const pp = parapet(g(svg, 'tmp'), 'y', D + 1, 37, 51, ZTOP, 7.5);
  svg.querySelector('g.tmp').remove();
  pl(ph, pp.map(([a, z]) => [a, D + 1, z]), 'phantom');
  for (const x0 of [3, 9, 15, 21, 27, 39, 44, 55, 60.5]) pl(ph, [[x0, D + 1, SILL], [x0, D + 1, HEAD], [x0 + 3.4, D + 1, HEAD], [x0 + 3.4, D + 1, SILL]], 'phantom');
  pl(ph, [[0, 0, ZTOP], [0, D + 1, ZTOP]], 'phantom');

  // ---------- the roofed front part (x 66..100), exterior as on the postcard ----------
  box(S, CUTX, -1, 0, L - CUTX, D + 2, ZTOP, 'roofb');
  // long side, near pavilion: band of five tall windows, lower-floor windows, belt course, coping
  for (let i = 0; i < 5; i++) { const x0 = 70.5 + i * 5.6; win(S, 'y', D + 1.01, x0, x0 + 3.6, SILL, HEAD); win(S, 'y', D + 1.01, x0, x0 + 3.6, 1, 3.6, 'glass', false); }
  band(S, 'y', D + 1.02, CUTX, L, BELT[0], BELT[1]);
  band(S, 'y', D + 1.02, CUTX, L, ZTOP - 0.7, ZTOP);
  // front, near pavilion (y 44..68) and far pavilion (y -1..23)
  win(S, 'x', L + 0.01, 45, 46.8, SILL, HEAD); win(S, 'x', L + 0.01, 20.2, 22, SILL, HEAD);
  band(S, 'x', L + 0.02, -1, D + 1, BELT[0], BELT[1]);
  band(S, 'x', L + 0.02, -1, D + 1, ZTOP - 0.7, ZTOP);
  parapet(S, 'x', L, 48, 64, ZTOP, 7);
  parapet(S, 'x', L, 3, 19, ZTOP, 6.2, 0.75);
  // entrance block, projecting and taller
  box(S, L, 23, 0, 2.5, 21, 25, 'brick');
  const EX = L + 2.51;
  poly(S, [[EX, 30.5, 0], [EX, 36.5, 0], [EX, 36.5, 8], [EX, 30.5, 8]], 'glass');
  ln(S, [EX, 33.5, 0], [EX, 33.5, 8], 'ln', 0.2);
  band(S, 'x', EX + 0.01, 28.5, 38.5, 9, 10.9);
  band(S, 'x', EX + 0.01, 23, 44, 11.4, 12);
  for (const y0 of [28.6, 32.1, 35.6]) win(S, 'x', EX + 0.01, y0, y0 + 2.9, 12.8, 19.2);
  band(S, 'x', EX + 0.01, 27.5, 39.5, 20.2, 21.8);
  band(S, 'x', EX + 0.02, 23, 44, 24.3, 25);
  band(S, 'y', 44.02, L, EX, 24.3, 25);
  parapet(S, 'x', EX, 24.5, 42.5, 25, 8.5, 1.35);

  // ---------- markers ----------
  const M = g(svg, 'marks');
  marker(M, [L, 56, ZTOP + 8.6], 1, false);
  marker(M, [EX, 46, 18], 2, false);
  marker(M, [84, D + 1, HEAD + 2.4], 3, false);
  marker(M, [L + 1, 66, BELT[1] + 1.6], 4, false);
  marker(M, [116, 37, 0], 5, false);
  marker(M, [CUTX + 2, -1, ZTOP + 2.5], 6, true);
  marker(M, [64, D + 1, 3.2], 7, true);
  marker(M, [33, 52, ZF + 5], 8, true);
  marker(M, [9, 45, ZL + 8.5], 9, true);
  marker(M, [-28, -20, 5.6], 10, true);
  // scale bar: 20 ft along x on the ground
  const sb = g(svg, 'scale');
  for (let i = 0; i < 4; i++) poly(sb, [[-8 + i * 5, 76, 0], [-3 + i * 5, 76, 0], [-3 + i * 5, 77.2, 0], [-8 + i * 5, 77.2, 0]], i % 2 ? 'walk f' : 'f');
  for (const [dx, t] of [[0, '0'], [20, '20 ft']]) { const q = pr(-8 + dx, 79.5, 0); const tx = el('text', { x: fmt(q[0]), y: fmt(q[1]), style: 'font-size:2.1px', 'text-anchor': 'middle' }, sb); tx.textContent = t; }

  // fit the view box to the drawing
  const bb = S.getBBox(), mb = M.getBBox();
  const x0 = Math.min(bb.x, mb.x) - 2, y0 = Math.min(bb.y, mb.y) - 2, x1 = Math.max(bb.x + bb.width, mb.x + mb.width) + 2, y1 = Math.max(bb.y + bb.height, mb.y + mb.height) + 2;
  svg.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].map(fmt).join(' '));
  window.__ready = true;
}
main().catch((e) => { console.error(e); window.__error = String(e && e.stack || e); });
