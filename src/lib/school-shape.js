// The Metz Consolidated School as it stood from 1916, one shape for the map, the walk and the cutaway.
// Units are feet. x runs south to the front (front of the wings at x = 92), y runs west across the building, z is up.
// Form from the early postcard, the 1952 front and air photographs, and the cover of Metz School Memoirs. The footprint is
// measured on today's building. Heights are scaled from the 1952 front photograph (inferred, about 2 ft either way).
export const SCH = { L: 92, D: 85, W1: 24.5, W2: 60.5, XC: 86, ZROOF: 19.8, ZTOP: 21.6, ZC: 23.5, ZR: 26, BELT: [16, 16.7], PC: [23.5, 24.1] };
const arc = (c, r, z, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - i / n * Math.PI; return [c + r * Math.cos(t), z + r * Math.sin(t)]; });
const mirror = (half, a0, a1) => half.concat(half.slice().reverse().map(([a, z]) => [a0 + a1 - a, z]));
// wing top: square shoulders, a dip, a shelf, then a round crown
export function wingTop(a0, a1, zb = 17) {
  const w = a1 - a0, m = (a0 + a1) / 2, at = (t, z) => [a0 + w * t, z];
  const half = [at(0, zb), at(0, 21.6), at(0.13, 21.6), at(0.15, 20.8), at(0.19, 20.7), at(0.23, 21.2), at(0.27, 22.1), at(0.31, 22.5), at(0.36, 22.5)];
  const r = 3.1; return half.concat(arc(m, r, 23.2)).concat(half.slice().reverse().map(([a, z]) => [a0 + a1 - a, z]));
}
// center top: steps that sweep up to a small round crown
export function centerTop(a0, a1, zb = 23) {
  const w = a1 - a0, m = (a0 + a1) / 2, b = 23.5, at = (t, dz) => [a0 + w * t, b + dz];
  const half = [[a0 + w * 0.17, zb], at(0.17, 2), at(0.235, 2), at(0.25, 2.8), at(0.29, 4), at(0.33, 4.6), at(0.37, 4.8), at(0.385, 5.4), at(0.405, 6.6), at(0.425, 6.9)];
  return half.concat(arc(m, w * 0.07, b + 7)).concat(half.slice().reverse().map(([a, z]) => [a0 + a1 - a, z]));
}
export const shield = (m, z, s = 1) => [[m - 1.1 * s, z + 1.1 * s], [m, z + 0.8 * s], [m + 1.1 * s, z + 1.1 * s], [m + 1 * s, z - 0.4 * s], [m, z - 1.4 * s], [m - 1 * s, z - 0.4 * s]];
export const roofArc = (y) => SCH.ZC + (SCH.ZR - SCH.ZC) * Math.sin(Math.PI * (y - SCH.W1) / (SCH.W2 - SCH.W1));
export const FRONT = {   // the center's openings: [y0, y1, z0, z1]
  windows: [[36, 39.4, 3.4, 8.6], [40.8, 44.2, 3.4, 8.6], [45.6, 49, 3.4, 8.6], [36, 39.4, 12.9, 18.1], [40.8, 44.2, 12.9, 18.1], [45.6, 49, 12.9, 18.1], [25.2, 29, 12.9, 18.1], [56, 59.8, 12.9, 18.1]],
  doors: [[25.2, 29.4, 0.3, 7.6], [55.6, 59.8, 0.3, 7.6]], bands: [[35.4, 49.6, 9.5, 11.8], [35.4, 49.6, 18.8, 20.6]], canopies: [[21, 30.8], [53.2, 62]],
};
// tall windows on the long sides, [x0, x1], five to a group, with a bay between that has a top like the wings
export const SIDE = { z: [3.8, 14.6], x: [60, 65.7, 71.4, 77.1, 82.8, 4, 9.7, 15.4, 21.1, 26.8].map((x) => [x, x + 3.7]), bay: [36, 53], bayX: [38.5, 42.9, 47.3].map((x) => [x, x + 3.4]) };

const rect = (a0, a1, z0, z1) => [[a0, z0], [a1, z0], [a1, z1], [a0, z1]];
// Every solid as a prism: a profile [across, up] pushed along 'x' or 'y' from c0 to c1. mass: part of the plain model on the map.
export function schoolParts(zb = 0) {
  const S = SCH, P = [], add = (m, axis, pts, c0, c1, mass) => P.push({ m, axis, pts, c0, c1, mass: !!mass });
  for (const [a, b] of [[0, S.W1], [S.W2, S.D]]) {
    add('brick', 'x', rect(a, b, zb, S.ZROOF), 0, S.L, true);
    add('roof', 'x', rect(a, b, S.ZROOF, S.ZROOF + 0.1), 0.5, S.L - 0.5);
    add('brick', 'x', wingTop(a, b), S.L - 1, S.L + 0.05, true);
    add('trim', 'x', rect(a, b, ...S.BELT), S.L, S.L + 0.25);
    add('trim', 'x', shield((a + b) / 2, 20.6, 0.9), S.L, S.L + 0.35);
    add('trim', 'x', rect(a + 5.5, b - 5.5, 3.7, 4.2), S.L, S.L + 0.35);
    for (const [q, w, h] of [[-6.4, 3.9, 12.6], [-2.2, 4.4, 14], [2.5, 3.9, 12.6]]) add('panel', 'x', rect((a + b) / 2 + q, (a + b) / 2 + q + w, 4.3, h), S.L, S.L + 0.12);
    add('brick', 'x', rect(a, b, S.ZROOF - 1, S.ZTOP), 0, 1, true);
  }
  add('brick', 'x', [[S.W1, zb], [S.W2, zb], ...Array.from({ length: 13 }, (_, i) => { const y = S.W2 - 3 * i; return [y, roofArc(y)]; })], 0.5, S.XC, true);
  add('roof', 'x', [...Array.from({ length: 13 }, (_, i) => [S.W1 + 3 * i, roofArc(S.W1 + 3 * i)]), ...Array.from({ length: 13 }, (_, i) => { const y = S.W2 - 3 * i; return [y, roofArc(y) + 0.12]; })], 1, S.XC - 1);
  add('brick', 'x', rect(S.W1, S.W2, zb, S.ZC), S.XC - 1, S.XC + 0.05, true);
  add('brick', 'x', centerTop(S.W1, S.W2), S.XC - 1, S.XC + 0.1, true);
  add('trim', 'x', rect(S.W1 + 5, S.W2 - 5, 23.3, 23.8), S.XC, S.XC + 0.35);
  add('trim', 'x', shield(42.5, 26.8, 1.7), S.XC, S.XC + 0.4);
  add('trim', 'x', rect(S.W1, S.W2, 12.1, 12.6), S.XC, S.XC + 0.25);
  add('trim', 'x', rect(28.5, 55, 2.7, 3.1), S.XC, S.XC + 0.25);
  for (const [a, b, c, d] of FRONT.bands) add('trim', 'x', rect(a, b, c, d), S.XC, S.XC + 0.3);
  for (const [a, b, c, d] of [...FRONT.windows, ...FRONT.doors]) { add('trim', 'x', rect(a - 0.3, b + 0.3, c - 0.3, d + 0.3), S.XC, S.XC + 0.2); add('glass', 'x', rect(a, b, c, d), S.XC, S.XC + 0.3); add('trim', 'x', rect((a + b) / 2 - 0.1, (a + b) / 2 + 0.1, c, d), S.XC, S.XC + 0.4); add('trim', 'x', rect(a, b, (c + d) / 2 - 0.1, (c + d) / 2 + 0.1), S.XC, S.XC + 0.4); }
  for (const [a, b] of FRONT.canopies) add('trim', 'x', rect(Math.max(a, S.W1), Math.min(b, S.W2), 8.7, 9.3), S.XC, S.XC + 4, true);
  for (const s of [0, 1]) {   // the long sides, east and west
    const y = s ? S.D : 0, o = s ? 1 : -1, bay = (d) => s ? [y, y + d] : [y - d, y];
    add('brick', 'y', rect(0, S.L, S.ZROOF - 1, S.ZTOP), ...(s ? [y - 1, y] : [y, y + 1]), true);
    add('brick', 'y', rect(...SIDE.bay, zb, S.ZTOP - 1), ...bay(1), true);
    add('brick', 'y', wingTop(...SIDE.bay), ...bay(1.05), true);
    add('trim', 'y', shield(44.5, 20.6, 0.9), ...bay(1.35));
    for (const [a, b, d] of [[0, SIDE.bay[0], 0.25], [SIDE.bay[1], S.L, 0.25], [...SIDE.bay, 1.25]]) add('trim', 'y', rect(a, b, ...S.BELT), ...bay(d));
    for (const [d, list] of [[0, SIDE.x], [1, SIDE.bayX]]) for (const [a, b] of list) { add('trim', 'y', rect(a - 0.25, b + 0.25, SIDE.z[0] - 0.25, SIDE.z[1] + 0.25), ...bay(d + 0.15)); add('glass', 'y', rect(a, b, ...SIDE.z), ...bay(d + 0.25)); add('trim', 'y', rect(a, b, 9.6, 9.9), ...bay(d + 0.35)); }
  }
  for (const x of [58, 70]) add('sky', 'x', [[34, roofArc(34) + 0.1], [42.5, roofArc(42.5) + 0.1], [51, roofArc(51) + 0.1], [51, roofArc(51) + 0.7], [42.5, roofArc(42.5) + 0.7], [34, roofArc(34) + 0.7]], x, x + 7, true);
  for (const [y0, y1] of [[S.W1 - 3, S.W1 - 0.4], [S.W2 + 0.4, S.W2 + 3]]) for (const x of [62, 74]) add('trim', 'x', rect(y0, y1, S.ZROOF, S.ZROOF + 2.4), x, x + 3, true);
  add('brick', 'x', rect(55.6, 59.6, 20, 40), 14, 18, true);
  add('trim', 'x', rect(55.2, 60, 40, 40.8), 13.6, 18.4, true);
  return P;
}
// today's building stands on the same walls, so a shape point goes to the plate through its outline box {c, ang}; metres out
export const toPlate = (obb, ft = 0.3048) => { const ca = Math.cos(obb.ang), sa = Math.sin(obb.ang); return (x, y, z) => { const u = (SCH.D / 2 - y) * ft, v = (x - SCH.L / 2) * ft; return [obb.c[0] + ca * u + sa * v, z * ft, obb.c[1] - sa * u + ca * v]; }; };
