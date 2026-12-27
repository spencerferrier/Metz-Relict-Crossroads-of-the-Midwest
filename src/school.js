// Showcase cutaway: the Metz Consolidated School (1915-16) and its gym, isometric, in the style of the Ferrier mills graphic.
// Units are feet. x runs south toward the front (right-front), y runs west (left-front), z up; the school's grade is z = 0.
// The school: front at x = 92 between two wings, windowed long side at y = 85. The gym: north of it, behind and to the left.
// From the postcard, the 1952 front and air photographs, and the cover of Metz School Memoirs (src/lib/school-shape.js): wings, parapets, shields, raised centre, window bands, belt course,
// skylights, vents, chimney, flagpole, and the gym's banks of windows. Footprints and the gym's eave and ridge are measured on
// today's buildings (2017 laser survey). Rooms, desks, court and bleachers are probable (not found).
// The gym's stage: Mohawk yearbook, 1952 to 1953, band photograph, and two people who stood on it.
// Wording lives in src/cases/metz/text/<version>.json; facts in src/cases/metz/case.json.
import { loadCase, fill } from './lib/text.js';
import { SCH, FRONT, SIDE, wingTop, centerTop, shield, roofArc as arc } from './lib/school-shape.js';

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
const { L, D, W1, W2, XC, ZTOP, ZC, ZR, BELT } = SCH;   // shared with the map and the walk
const ZF = 1.5;                               // main floor
const CUTX = 56;                              // roof lifted for x < CUTX
const [SILL, HEAD] = SIDE.z;                  // tall windows on the long sides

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
// a curved brick top in a face's plane, with its stone coping and shield
function parapet(parent, face, c, pts2, sz, k) {
  const to3 = ([a, z]) => (face === 'x' ? [c, a, z] : [a, c, z]), mid = (pts2[0][0] + pts2[pts2.length - 1][0]) / 2;
  poly(parent, pts2.map(to3), 'brick-face f');
  pl(parent, pts2.slice(1, -1).map(([a, z]) => to3([a, z + 0.2])), 'coping');
  poly(parent, shield(mid, sz, k).map(to3), 'white f');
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

  document.getElementById('refs').innerHTML = ['engineering-record-1915', 'morley-1956'].map((id) => text.references.find((r) => r.id === id)).filter(Boolean).map((r) => `<p>${r.text}</p>`).join('');

  const svg = document.getElementById('draw');
  const style = document.createElementNS(NS, 'style');
  style.textContent = '.brick-face{fill:var(--brick)} .coping{fill:none;stroke:var(--stone-lt);stroke-width:.55;stroke-linejoin:round} .brick-face-dk{fill:var(--brick-dk)} .arch{fill:var(--stone);stroke:var(--stone);stroke-width:.12} .ventb polygon{fill:var(--stone-lt)} .court{fill:none;stroke:var(--stone-lt);stroke-width:.34;stroke-linejoin:round}';
  svg.appendChild(style);
  const S = g(svg, 'scene');

  // ---------- ground, walks ----------
  poly(S, [[-80, 42, 0], [-6, 42, 0], [-6, -6, 0], [116, -6, 0], [116, 118, 0], [84, 118, 0], [84, 104, 0], [2, 104, 0], [2, 150, 0], [-80, 150, 0]], 'ground');
  poly(S, [[93, -3, 0.05], [99, -3, 0.05], [99, 101, 0.05], [93, 101, 0.05]], 'walk f');
  poly(S, [[99, 39.5, 0.05], [116, 39.5, 0.05], [116, 45.5, 0.05], [99, 45.5, 0.05]], 'walk f');
  poly(S, [[86, 26, 0.05], [93, 26, 0.05], [93, 31, 0.05], [86, 31, 0.05]], 'walk f');
  poly(S, [[86, 54, 0.05], [93, 54, 0.05], [93, 59, 0.05], [86, 59, 0.05]], 'walk f');

  // ---------- the gym, north of the school: the long way runs east and west ----------
  {
    const X0 = -75, X1 = -9, Y0 = 47.5, Y1 = 145, F0 = 0.4, EV = 18.7, RG = 26, XM = (X0 + X1) / 2, LOW = 3.4;
    const G = g(S, 'gym'), BAY = (Y1 - Y0) / 6;
    const bank = (y0, x, cls) => {   // one bank of gym windows, a grid of small panes
      const a = y0 + 1.6, b = y0 + BAY - 1.6, z0 = 9.6, z1 = 17.2;
      if (cls === 'phantom') { pl(G, [[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1], [x, a, z0]], cls); return; }
      poly(G, [[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1]], cls);
      for (let i = 1; i < 6; i++) ln(G, [x, a + (b - a) * i / 6, z0], [x, a + (b - a) * i / 6, z1], 'thin', 0.09);
      for (let i = 1; i < 3; i++) ln(G, [x, a, z0 + (z1 - z0) * i / 3], [x, b, z0 + (z1 - z0) * i / 3], 'thin', 0.09);
    };
    // far walls at full height: the long north wall, and the east end with its gable
    box(G, X0 - 1, Y0 - 1, 0, 1, Y1 - Y0 + 2, EV, 'brick');
    poly(G, [[X0 - 1, Y0 - 1, EV], [X1 + 1, Y0 - 1, EV], [XM, Y0 - 1, RG]], 'brick-face-dk f');
    box(G, X0 - 1, Y0 - 1, 0, X1 - X0 + 2, 1, EV, 'brick');
    poly(G, [[X0, Y0, F0], [X0, Y1, F0], [X0, Y1, EV - 0.6], [X0, Y0, EV - 0.6]], 'f').setAttribute('style', 'fill:var(--plaster)');
    poly(G, [[X0, Y0, F0], [X1, Y0, F0], [X1, Y0, EV - 0.6], [XM, Y0, RG - 0.9], [X0, Y0, EV - 0.6]], 'f').setAttribute('style', 'fill:var(--plaster-dk)');
    for (let i = 0; i < 6; i++) bank(Y0 + i * BAY, X0 + 0.02, 'glass-in');
    // the floor, boards laid the long way
    poly(G, [[X0, Y0, F0], [X1, Y0, F0], [X1, Y1, F0], [X0, Y1, F0]], 'plank f');
    for (let x = X0 + 2; x < X1; x += 2) ln(G, [x, Y0, F0], [x, Y1, F0], 'thin', 0.03);
    // the stage across the east end, behind one basket: its place from the 1953 yearbook's band photograph and two people who
    // stood on it, its opening scaled from the photograph, its depth (18 ft) a guess
    const ST = Y0 + 18, SF = F0 + 3.6, O0 = XM - 16, O1 = XM + 16, OT = 16.4;
    const flat = (pts, fill, cls = 'f') => poly(G, pts, cls).setAttribute('style', 'fill:' + fill);
    const onS = (x0, x1, z0, z1, d = 0) => [[x0, ST + d, z0], [x1, ST + d, z0], [x1, ST + d, z1], [x0, ST + d, z1]];
    flat([[X0, Y0, SF], [X1, Y0, SF], [X1, ST, SF], [X0, ST, SF]], '#b98f5c');
    for (let x = X0 + 3; x < X1; x += 3) ln(G, [x, Y0, SF], [x, ST, SF], 'thin', 0.04);
    poly(G, [[X1, Y0, F0], [X1, ST, F0], [X1, ST, SF], [X1, Y0, SF]], 'brick-face-dk f');
    // the curtain, drawn closed in two halves
    for (const [a, b] of [[O0, XM], [XM, O1]]) {
      flat(onS(a, b, SF, OT, -0.4), '#4c2226');
      for (let x = a + 0.9; x < b; x += 0.9) ln(G, [x, ST - 0.4, SF], [x, ST - 0.4, OT], 'thin', 0.12);
    }
    // the wall around the opening, the stage front, and the two dark hangings with their championship banners
    flat([[X0, F0], [O0, F0], [O0, OT], [O1, OT], [O1, F0], [X1, F0], [X1, EV - 0.6], [XM, RG - 0.9], [X0, EV - 0.6]].map(([x, z]) => [x, ST, z]), 'var(--plaster-dk)');
    flat(onS(O0, O1, F0, SF), '#8a6237');
    flat(onS(O0, O1, OT - 1.6, OT), '#3a191d');
    pl(G, [[O0, ST, SF], [O0, ST, OT], [O1, ST, OT], [O1, ST, SF], [O0, ST, SF]], 'ln');
    for (const x of [O0 - 5, O1 + 5]) {
      flat(onS(x - 1.8, x + 1.8, 6.4, 16.4), '#3a191d');
      flat([[x - 1.2, ST, 15.6], [x + 1.2, ST, 15.6], [x + 1.2, ST, 12.6], [x, ST, 11.8], [x - 1.2, ST, 12.6]], '#f3efe4');
    }
    // court, 70 by 42 ft in the floor that is left, with the narrow keyhole lanes of the time
    const CX = XM, CY = (ST + Y1) / 2, HL = 35, HW = 21, zf = F0 + 0.02;
    const court = [[CX - HW, CY - HL, zf], [CX + HW, CY - HL, zf], [CX + HW, CY + HL, zf], [CX - HW, CY + HL, zf]];
    poly(G, court, '').setAttribute('style', 'fill:var(--court);stroke:none');
    for (let x = CX - HW + 2; x < CX + HW; x += 2) ln(G, [x, CY - HL, zf], [x, CY + HL, zf], 'thin', 0.03);
    const mark = (pts) => pl(G, pts, 'court');
    const ring = (y, r) => mark(Array.from({ length: 41 }, (_, i) => { const a = 2 * Math.PI * i / 40; return [CX + r * Math.cos(a), y + r * Math.sin(a), zf]; }));
    mark([...court, court[0]]);
    mark([[CX - HW, CY, zf], [CX + HW, CY, zf]]); ring(CY, 6); ring(CY, 2);
    for (const s of [-1, 1]) {
      const yb = CY + s * HL, yf = yb - s * 19;
      poly(G, [[CX - 3, yb, zf], [CX + 3, yb, zf], [CX + 3, yf, zf], [CX - 3, yf, zf]], '').setAttribute('style', 'fill:var(--brick);fill-opacity:.55;stroke:none');
      mark([[CX - 3, yb, zf], [CX - 3, yf, zf], [CX + 3, yf, zf], [CX + 3, yb, zf]]); ring(yf, 6);
    }
    const bleachers = (xa, dir) => { for (let i = 0; i < 4; i++) { const k = dir > 0 ? 3 - i : i; box(G, xa + i * 2.6, ST + 8, F0, 2.6, Y1 - ST - 16, 1.4 * (k + 1), 'wood'); } };
    const basket = (s) => {
      const yb = CY + s * (HL - 4);
      for (const dx of [-2, 2]) if (s < 0) ln(G, [CX + dx, ST, F0 + 17.4], [CX + dx, yb, F0 + 12.6], 'ln', 0.25); else ln(G, [CX + dx, CY + HL + 3, F0], [CX + dx, yb, F0 + 12], 'ln', 0.3);
      poly(G, [[CX - 3, yb, F0 + 9], [CX + 3, yb, F0 + 9], [CX + 3, yb, F0 + 13], [CX - 3, yb, F0 + 13]], 'white f');
      const c = [CX, yb - s * 1.25, F0 + 10], rim = ringPts('z', c, 0.8, 20), net = ringPts('z', [c[0], c[1], c[2] - 1.5], 0.5, 20);
      for (let i = 0; i < 20; i += 4) ln(G, rim[i], net[i], 'thin', 0.06);
      pl(G, [...rim, rim[0]], '').setAttribute('style', 'fill:none;stroke:var(--brick);stroke-width:.3');
    };
    bleachers(X0 + 0.4, 1); basket(-1); basket(1); bleachers(X1 - 10.8, -1);
    // near walls cut low, with the window banks and roof that were lifted away
    box(G, X1, Y0 - 1, 0, 1, Y1 - Y0 + 2, LOW, 'brick');
    for (let i = 0; i <= 6; i++) box(G, X1 + 1, Y0 + i * BAY - 0.9, 0, 0.5, 1.8, LOW, 'brick');
    box(G, X0 - 1, Y1, 0, X1 - X0 + 2, 1, LOW, 'brick');
    for (let i = 1; i < 6; i++) bank(Y0 + i * BAY, X1 + 1, 'phantom');
    pl(G, [[X0 - 1, Y1 + 1, EV], [XM, Y1 + 1, RG], [X1 + 1, Y1 + 1, EV], [X1 + 1, Y0 - 1, EV]], 'phantom');
    pl(G, [[XM, Y1 + 1, RG], [XM, Y0 - 1, RG]], 'phantom');
    for (const [x, y] of [[X0 - 1, Y1 + 1], [X1 + 1, Y1 + 1]]) pl(G, [[x, y, LOW], [x, y, EV]], 'phantom');
  }

  // ---------- the school: back walls at full height, floor ----------
  const PART = 11.5;
  box(S, -1, -1, 0, 1, D + 1, ZTOP, 'brick');
  box(S, -1, -1, 0, CUTX + 1, 1, ZTOP, 'brick');
  poly(S, [[0, 0, ZF], [0, D, ZF], [0, D, ZTOP - 1.6], [0, 0, ZTOP - 1.6]], 'f').setAttribute('style', 'fill:var(--plaster)');
  poly(S, [[0, 0, ZF], [CUTX, 0, ZF], [CUTX, 0, ZTOP - 1.6], [0, 0, ZTOP - 1.6]], 'f').setAttribute('style', 'fill:var(--plaster-dk)');
  const BANDW = [...SIDE.x.filter((w) => w[1] < CUTX), ...SIDE.bayX];
  for (const [x0, x1] of BANDW) win(S, 'y', 0.02, x0, x1, SILL, HEAD, 'glass-in', false);
  for (const y0 of [5, 13, 67, 75]) poly(S, [[0.02, y0, 6], [0.02, y0 + 6, 6], [0.02, y0 + 6, 10], [0.02, y0, 10]], 'board');
  poly(S, [[0, 0, ZF], [CUTX, 0, ZF], [CUTX, D, ZF], [0, D, ZF]], 'plank f');
  for (let x = 2; x < CUTX; x += 2) ln(S, [x, 0, ZF], [x, D, ZF], 'thin', 0.03);

  // ---------- rooms, back to front: a wing of classrooms on each side of the centre ----------
  const xwall = (x, y0, y1) => box(S, x - 0.35, y0, ZF, 0.7, y1 - y0, PART - ZF, 'plaster');
  const ywall = (y, x0, x1) => box(S, x0, y - 0.35, ZF, x1 - x0, 0.7, PART - ZF, 'plaster');
  const desks = (x0, y0, rows) => {
    box(S, x0 + 2.2, y0 + 10.2, ZF, 2.4, 4, 2.6, 'wood');
    for (let i = 0; i < rows; i++) for (let j = 0; j < 5; j++) box(S, x0 + 8 + i * 4.1, y0 + 2.8 + j * 4.3, ZF, 1.7, 1.5, 2.3, 'wood');
  };
  const wing = (y0) => {
    desks(0, y0, 6); xwall(35, y0, y0 + W1);
    poly(S, [[35.36, y0 + 6, 6], [35.36, y0 + 17, 6], [35.36, y0 + 17, 10], [35.36, y0 + 6, 10]], 'board');
    desks(35, y0, 3);
  };
  wing(0); ywall(W1, 0, CUTX);
  // chimney at the back of the centre, on the west side
  box(S, 14, 55.6, ZF, 4, 4, 40 - ZF, 'brick'); box(S, 13.6, 55.2, 40, 4.8, 4.8, 0.8, 'brick');
  ywall(W2, 0, CUTX); wing(W2);

  // ---------- long west wall, cut below the sills, with the wall and parapet that were lifted away ----------
  box(S, 0, D, 0, CUTX, 1, SILL - 0.8, 'brick');
  box(S, 36, D + 1, 0, 17, 1, SILL - 0.8, 'brick');
  const ph = g(S, '');
  pl(ph, [[0, D + 1, SILL - 0.8], [0, D + 1, ZTOP], [CUTX, D + 1, ZTOP]], 'phantom');
  const pp = wingTop(...SIDE.bay, ZTOP);
  pl(ph, pp.map(([a, z]) => [a, D + 2, z]), 'phantom');
  for (const [x0, x1] of BANDW) pl(ph, [[x0, D + 1, SILL], [x0, D + 1, HEAD], [x1, D + 1, HEAD], [x1, D + 1, SILL]], 'phantom');
  pl(ph, [[0, 0, ZTOP], [0, D + 1, ZTOP]], 'phantom');

  // ---------- the roofed front: east wing, raised centre, west wing ----------
  const panels = (y0) => {   // three blank brick panels, the middle one taller, in place of windows
    for (const [a, w, h] of [[y0, 3.9, 12.6], [y0 + 4.2, 4.4, 14], [y0 + 8.9, 3.9, 12.6]]) poly(S, [[L + 0.01, a, 4.3], [L + 0.01, a + w, 4.3], [L + 0.01, a + w, h], [L + 0.01, a, h]], 'brick-face-dk f');
  };
  const vent = (x, y) => box(S, x, y, ZTOP, 3, 2.4, 2, 'ventb');
  const front = (y0, y1) => {
    panels(y0 + (y1 - y0 - 12.8) / 2); band(S, 'x', L + 0.03, y0 + 5.5, y1 - 5.5, 3.7, 4.2);
    band(S, 'x', L + 0.02, y0, y1, BELT[0], BELT[1]);
    parapet(S, 'x', L + 0.02, wingTop(y0, y1), 20.6, 0.9);
  };
  box(S, CUTX, -1, 0, L - CUTX, W1 + 1, ZTOP, 'roofb');
  band(S, 'y', W1 + 0.01, XC, L, BELT[0], BELT[1]); band(S, 'y', W1 + 0.01, XC, L, ZTOP - 0.6, ZTOP);
  vent(62, W1 - 3); vent(72, W1 - 3); front(-1, W1);
  // centre: two floors of windows, two name panels, low arched roof with skylights
  box(S, CUTX, W1, 0, XC - CUTX, W2 - W1, ZC, 'roofb');
  for (let i = 0; i < 12; i++) { const a = W1 + 3 * i, b = a + 3; poly(S, [[CUTX, a, arc(a)], [XC, a, arc(a)], [XC, b, arc(b)], [CUTX, b, arc(b)]], 'arch'); }
  pl(S, Array.from({ length: 13 }, (_, i) => [CUTX, W1 + 3 * i, arc(W1 + 3 * i)]), 'thin');
  for (const x of [60.5, 71]) {
    const q = [[x, 34, arc(34) + 0.4], [x + 6, 34, arc(34) + 0.4], [x + 6, 42.5, arc(42.5) + 0.4], [x + 6, 51, arc(51) + 0.4], [x, 51, arc(51) + 0.4], [x, 42.5, arc(42.5) + 0.4]];
    poly(S, q, 'glass-in'); for (let y = 36; y < 51; y += 2.5) ln(S, [x, y, arc(y) + 0.4], [x + 6, y, arc(y) + 0.4], 'thin', 0.1);
  }
  const EX = XC + 0.01;
  poly(S, [[EX, W1, 0], [EX, W2, 0], [EX, W2, ZC], [EX, W1, ZC]], 'brick-face f');
  for (const w of FRONT.windows) win(S, 'x', EX + 0.01, ...w);
  for (const [a, b, c, d] of FRONT.bands) band(S, 'x', EX + 0.01, a, b, c, d);
  band(S, 'x', EX + 0.01, W1, W2, 12.1, 12.6); band(S, 'x', EX + 0.01, 28.5, 55, 2.7, 3.1);
  for (const w of FRONT.doors) win(S, 'x', EX + 0.01, ...w);
  for (const [a, b] of FRONT.canopies) box(S, XC, Math.max(a, W1), 8.7, 4, Math.min(b, W2) - Math.max(a, W1), 0.6, 'white');
  band(S, 'x', EX + 0.02, W1, W2, ZC - 0.6, ZC);
  parapet(S, 'x', XC + 0.02, centerTop(W1, W2, ZC), 26.8, 1.7);
  // west wing, with its band of five tall windows
  box(S, CUTX, W2, 0, L - CUTX, D - W2 + 1, ZTOP, 'roofb');
  vent(62, W2 + 0.6); vent(72, W2 + 0.6);
  for (const [x0, x1] of SIDE.x) if (x0 > CUTX) win(S, 'y', D + 1.01, x0, x1, SILL, HEAD);
  band(S, 'y', D + 1.02, CUTX, L, BELT[0], BELT[1]); band(S, 'y', D + 1.02, CUTX, L, ZTOP - 0.6, ZTOP);
  front(W2, D + 1);
  // flagpole
  const FX = 98, FY = 107, FZ = 26, fl = (y, a, b) => [[FX, FY, FZ - a], [FX, FY + y, FZ - a - y * 0.06], [FX, FY + y, FZ - b - y * 0.06], [FX, FY, FZ - b]];
  poly(S, fl(8, 0.3, 4.9), 'white');
  for (let i = 0; i < 4; i++) poly(S, fl(8, 0.3 + i * 1.31, 0.3 + i * 1.31 + 0.66), 'brick-face f');
  poly(S, fl(3.4, 0.3, 2.9), 'f').setAttribute('style', 'fill:#3b4a63');
  ln(S, [FX, FY, 0], [FX, FY, FZ], 'ln', 0.4);

  // ---------- markers ----------
  const M = g(svg, 'marks');
  marker(M, [XC, 42.5, ZC + 12.2], 1, false);
  marker(M, [XC, 52.4, 15.4], 2, false);
  marker(M, [58, D + 1, 9.5], 3, false);
  marker(M, [L, 79.6, 7.6], 4, false);
  marker(M, [109, 42.5, 0], 5, false);
  marker(M, [68, 55.5, ZR + 1], 6, false);
  marker(M, [CUTX, 6, ZTOP + 2.2], 7, true);
  marker(M, [24, 71, ZF + 5], 8, true);
  marker(M, [-42, 137, 1], 9, true);
  marker(M, [-8, 121.5, 13.4], 10, false);
  marker(M, [-26, 65.5, 21.4], 11, false);
  // scale bar: 20 ft along x on the ground
  const sb = g(svg, 'scale');
  for (let i = 0; i < 4; i++) poly(sb, [[10 + i * 5, 97, 0], [15 + i * 5, 97, 0], [15 + i * 5, 98.2, 0], [10 + i * 5, 98.2, 0]], i % 2 ? 'walk f' : 'f');
  for (const [dx, t] of [[0, '0'], [20, '20 ft']]) { const q = pr(10 + dx, 100.5, 0); const tx = el('text', { x: fmt(q[0]), y: fmt(q[1]), style: 'font-size:2.1px', 'text-anchor': 'middle' }, sb); tx.textContent = t; }

  // fit the view box to the drawing
  const bb = S.getBBox(), mb = M.getBBox();
  const x0 = Math.min(bb.x, mb.x) - 2, y0 = Math.min(bb.y, mb.y) - 2, x1 = Math.max(bb.x + bb.width, mb.x + mb.width) + 2, y1 = Math.max(bb.y + bb.height, mb.y + mb.height) + 2;
  svg.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].map(fmt).join(' '));
  window.__ready = true;
}
main().catch((e) => { console.error(e); window.__error = String(e && e.stack || e); });
