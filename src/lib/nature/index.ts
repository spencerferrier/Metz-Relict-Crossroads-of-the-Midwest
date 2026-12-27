// Trees, sky and light for the walk. The parts come from Fish Creek through time; this file fits them to Metz.
import * as THREE from 'three';
import { G, patch, LEVELS } from './shared';
import { Sky, season } from './sky';
import { Trees } from './trees';
import type { Slot } from './data';
import { Cover, makeGround, periodOf, type Way } from './ground';
import { woods } from './past';
import { Clearing } from './clearing';

const loader = new THREE.TextureLoader();
async function strip(url: string, size: number, alpha?: string, srgb = true, aniso = 4) {
  const px = async (u: string) => { const i = await loader.loadAsync(u), im = i.image as HTMLImageElement, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
  const [a, m] = await Promise.all([px(url), alpha ? px(alpha) : null]); if (m) for (let i = 0; i < a.data.length; i += 4) a.data[i + 3] = m.data[i];
  const t = new THREE.DataArrayTexture(new Uint8Array(a.data.buffer), size, size, a.height / size); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = alpha ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
/** Leaves, bark and bare twigs as one stack of pictures. */
const joinBark = async () => { const [a, b] = await Promise.all([strip('./tex/leaves.webp', 512, './tex/leaves_a.webp'), strip('./tex/bark.webp', 256)]), n = 512 * 512 * 4, d = new Uint8Array(n * 8); d.set(a.image.data as Uint8Array); const s = b.image.data as Uint8Array; for (let l = 0; l < 2; l++) for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const o = n * (5 + l) + (y * 512 + x) * 4, i = (l * 65536 + (y >> 1) * 256 + (x >> 1)) * 4; d[o] = s[i]; d[o + 1] = s[i + 1]; d[o + 2] = s[i + 2]; d[o + 3] = 255; }
    { // layer 7: bare twigs, shown when the leaves are down
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true })!; let q = 9; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; g.strokeStyle = '#fff'; g.lineCap = 'round';
      const tw = (x: number, y: number, a: number, l: number, w: number, k: number) => { for (let i = 0, m = 5; i < m; i++) { const a2 = a + (R() - .5) * .3, X = x + Math.sin(a2) * l / m, Y = y - Math.cos(a2) * l / m; g.lineWidth = Math.max(2.2, w * (1 - i / m * .4)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a = a2; if (k && i > 0) for (const s of [-1, 1]) if (R() < .8) tw(x, y, a + s * (.45 + R() * .5), l * (.42 + R() * .2), w * .6, k - 1); } }; for (const [x, a] of [[256, 0], [250, -.5], [262, .5]]) tw(x, 508, a, a ? 380 : 450, 9, 3);
      const s2 = g.getImageData(0, 0, 512, 512).data; for (let i = 0; i < n; i += 4) { const v = .8 + .4 * R(), o = n * 7 + i; d[o] = 92 * v; d[o + 1] = 83 * v; d[o + 2] = 73 * v; d[o + 3] = s2[i + 3]; } }
    const t = new THREE.DataArrayTexture(d, 512, 512, 8); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };

/** An afternoon in early September: in full leaf, with the sun in the southwest, 44 degrees up. */
const DAY = 253, HOUR = 15.6, TALL = 40 * .3048;
/** The survey gives each tree a place, a height and a crown, but not its kind. Low ones are drawn as shrubs, the rest as a mix common in the area. */
const MIX: [number, number][] = [[.34, 5], [.55, 0], [.68, 3], [.78, 4], [.86, 2], [.94, 6], [1, 7]];
const RATIO = [1, 1.25, 2], RATIO_TOUCH = [1.1, 1.6, 1.6];

/** The ground, made before the land is drawn on it. now says where the lidar finds woods. */
export async function ground(url: string, ways: Way[], now: (x: number, z: number) => boolean, touch: boolean) { const cover = await Cover.load(url, now); return { cover, ...await makeGround(cover, ways, (u, srgb) => strip(u, 512, undefined, srgb, 8), touch) }; }

/** list holds x, z, height and crown radius for every tree the lidar found. past gives the yard trees of a period and says where no tree can stand. */
export async function nature(gl: THREE.WebGLRenderer, scene: THREE.Scene, list: number[][], hAt: (x: number, z: number) => number, touch: boolean, base: Awaited<ReturnType<typeof ground>>, past: { yard: (p: number) => number[][]; free: (p: number, x: number, z: number, r: number) => boolean }) {
  const sky = new Sky(), [bark, clearing] = await Promise.all([joinBark(), Clearing.make(touch)]), trees = new Trees(bark, touch), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  season(DAY); sky.set(DAY, HOUR); G.uHaze.value = 1 / 1500; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = .93 * sky.exposure; trees.init();
  let keys = 0; const hash = (t: number[]) => Math.abs(Math.sin(t[0] * 12.9898 + t[1] * 78.233) * 43758.5453) % 1;
  /** One set of trees, cut into squares. A fifth number, when there is one, is the kind. */
  const slot = (e: number, w: number, L0: number[][]): Slot => {
    const by = new Map<string, number[][]>(), S: Slot = { e, version: 1, squares: new Map() };
    for (const t of L0) { const k = Math.floor(t[0] / 512) + ',' + Math.floor(t[1] / 512), a = by.get(k); if (a) a.push(t); else by.set(k, [t]); }
    for (const [k, L] of by) {
      const [x, z] = k.split(',').map((v) => +v * 512), data = new Float32Array(L.length * 8), cells: number[][] = Array.from({ length: 64 }, () => []), key = keys++;
      L.sort((a, b) => hash(a) * 97 % 1 - hash(b) * 97 % 1).forEach((t, i) => {   // in no order, so that a far square can be thinned evenly
        const h = hash(t), kind = t[4] ?? (t[2] < 6 ? 8 : MIX.find(([v]) => h < v)![1]);
        data.set([t[0], hAt(t[0], t[1]) - .1, t[1], h * 6.283, t[3], t[2], (h * 97) % 1, kind], i * 8); cells[Math.min(7, (t[1] - z) / 64 | 0) * 8 + Math.min(7, (t[0] - x) / 64 | 0)].push(i * 8);
      });
      const s = { key, x, z, data, cells, used: 0 }; S.squares.set(key, s); trees.add(s, w);
    }
    return S;
  };
  // from 1994 the tall trees of the lidar, with the woods past its reach, and from 2010 the others. The four earlier sets are made when first needed.
  const today = [slot(0, 0, [...list.filter((t) => t[2] > TALL), ...woods(base.cover, -1, (x, z, r) => past.free(-1, x, z, r))]), slot(1, 1, list.filter((t) => t[2] <= TALL))], older: (Slot | undefined)[] = [];
  const sets = (year: number): (Slot | null)[] => { const p = periodOf(year); return p < 0 ? [today[0], year >= 2010 ? today[1] : null] : [older[p] ??= slot(2 + p, 0, [...woods(base.cover, p, (x, z, r) => past.free(p, x, z, r)), ...past.yard(p)]), null]; };
  trees.bake(gl); const sun = sky.light; sun.castShadow = true; sun.shadow.bias = -.0005; sun.shadow.normalBias = .06; scene.add(sky.dome, sky.probe, sun, sun.target, trees.group, clearing.group);
  // every other material takes the same haze
  const done = new Set<THREE.Material>([base.mat, base.pond, ...clearing.mats]), own = new Set<THREE.Object3D>([sky.dome]); trees.group.traverse((o) => own.add(o));
  // leaf edges are partly clear, and the canvas would let the page show through them: keep the canvas solid
  trees.group.traverse((o: any) => { if (o.material) Object.assign(o.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); });
  const haze = (m: THREE.Material) => { if (done.has(m)) return m; done.add(m); patch(m, 'metz', {}, () => { }); m.needsUpdate = true; return m; };
  let level = touch ? 1 : 2, fresh = true, slow = 0, n = 0, reach = 0;
  const setLevel = (l: number) => { level = l; fresh = true; gl.setPixelRatio(Math.min(devicePixelRatio || 1, (touch ? RATIO_TOUCH : RATIO)[l])); sun.shadow.map?.dispose(); (sun.shadow as any).map = null; sun.shadow.mapSize.setScalar(LEVELS[l].shadow); };
  setLevel(level);
  return {
    /** For the map's view from the air: how far trees are drawn, and how soon the haze begins (1 / metres). */
    set far(v: number) { reach = v; }, set haze3(v: number) { G.uHaze.value = v; },
    sun, dir: G.uSun.value as THREE.Vector3, haze, get level() { return level; }, counts: () => trees.counts, cleared: () => clearing.counts(),
    hazeAll() { scene.traverse((o: any) => { if (o.material && !own.has(o)) for (const m of [o.material].flat()) haze(m); }); },
    /** Call before each drawing. dt is the time since the last one, in seconds. */
    before(cam: THREE.Camera, year: number, dt: number) {
      const q = LEVELS[level]; if (!still) G.uTime.value += Math.min(dt, .05); G.uCam.value.copy(cam.position); base.sync(); const now = sets(year);
      trees.gather(cam.position, q, now, fresh); fresh = false; trees.range(cam.position, Math.max(q.woods, reach)); trees.stage(0, 0, 1); clearing.update(cam, year, level, base.cover, hAt, (x, z, r) => past.free(0, x, z, r));
      for (const S of [...today, ...older]) if (S) for (const s of S.squares.values()) if (s.mesh) s.mesh.visible = now.includes(S) && s.mesh.userData.near;
    },
    /** Step down a level when moving stays below about 30 frames a second. Returns true when it did. */
    pace(dt: number) { slow += Math.min(dt, .25); if (++n < 12 || slow < 2) return false; const mean = slow / n; n = slow = 0; if (mean < .034 || !level) return false; setLevel(level - 1); return true; },
  };
}
