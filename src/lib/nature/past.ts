// Trees for the years before the lidar. The woods stand where cover.png has them. Each tree inside a wood is placed by rule, not surveyed.
import { Cover, PERIODS } from './ground';

const h2 = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Kinds on wet ground (elm, silver maple, box elder, cottonwood, sycamore) and on dry (oak, hickory, beech and maple, elm). The state map of the forest about 1820 puts all this land in oak and hickory. Few elms after Dutch elm disease. */
const WET: [number, number][] = [[.38, 9], [.68, 0], [.80, 6], [.90, 2], [1, 1]], DRY: [number, number][] = [[.44, 3], [.72, 4], [.92, 5], [1, 9]];
const pick = (T: [number, number][], v: number) => T.find(([a]) => v < a)![1];

/** Woods of one period (or, with -1, today's woods past the lidar's single trees) as x, z, height, crown radius, kind. Closer together near the village, where a walker can come. */
export function woods(cover: Cover, p: number, free: (x: number, z: number, r: number) => boolean): number[][] {
  const out: number[][] = [], [lo, hi] = p < 0 ? [17, 27] : PERIODS[p].floor;
  for (const [a, b, s] of [[0, 700, 11], [700, 1400, 12.5], [1400, 2300, 16]]) for (let z = -b + s / 2; z < b; z += s) for (let x = -b + s / 2; x < b; x += s) {
    if (Math.max(Math.abs(x), Math.abs(z)) < a) continue; const u = h2(x, z), v = h2(z + 7.1, x - 3.3), X = x + (u - .5) * s * .9, Z = z + (v - .5) * s * .9;
    if ((p < 0 && Math.max(Math.abs(X), Math.abs(Z)) < 1195) || !cover.wood(p, X, Z)) continue;
    const q = h2(X * .7, Z * 1.3), young = q > .84, h = young ? 7 + 8 * u : lo + (hi - lo) * Math.sqrt(h2(X, Z * .31)), r = young ? 2.2 + v * 1.4 : h * (.19 + .06 * v) * (s > 13 ? 1.3 : 1); if (!free(X, Z, 3)) continue;
    let k = pick(cover.wet(X, Z) ? WET : DRY, h2(X * 1.7, Z * .9)); if (k === 9 && (p < 0 || p === 3)) k = 0; out.push([X, Z, h, r, k]);
  }
  if (p === 3) for (let z = -400; z < -304; z += 9) for (let x = 704; x < 918; x += 9) out.push([x + (h2(x, z) - .5), z + (h2(z, x) - .5), 4.2 + 1.2 * h2(x, z), 2.3, 8]);   // the orchard on the 1961 map
  return out;
}
