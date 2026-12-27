// The ball field backstop, one shape for the map and the walk. Remembered by Spencer Ferrier from the 1990s.
// Units are feet, and its size and form are a best guess: a center panel, two wings bent toward the field, and a hood.
// u runs along the center panel, v runs toward the field, z is up. Three pipe rails and chain link between the posts.
const P = [[-13.7, 6.4], [-6, 0], [6, 0], [13.7, 6.4]], H = 14, HOOD = [5, 17];
export const POST = 0.14;
export const bars = [   // pipe, from point to point [u, v, z]
  ...P.map(([u, v]) => [[u, v, -1.5], [u, v, H]]),
  ...[0.4, 7, H].flatMap((z) => P.slice(1).map((b, i) => [[...P[i], z], [...b, z]])),
  ...[1, 2].map((i) => [[...P[i], H], [P[i][0], HOOD[0], HOOD[1]]]), [[P[1][0], ...HOOD], [P[2][0], ...HOOD]],
];
export const panels = [   // chain link, four corners each
  ...P.slice(1).map((b, i) => [[...P[i], 0], [...b, 0], [...b, H], [...P[i], H]]),
  [[...P[1], H], [...P[2], H], [P[2][0], ...HOOD], [P[1][0], ...HOOD]],
];
// to the plate: metres, x east, y up, z south. The field side faces ang, counterclockwise from east.
export const place = (obb) => { const c = Math.cos(obb.ang), s = Math.sin(obb.ang), k = 0.3048; return ([u, v, z]) => [obb.c[0] + (v * c + u * s) * k, z * k, obb.c[1] + (-v * s + u * c) * k]; };
