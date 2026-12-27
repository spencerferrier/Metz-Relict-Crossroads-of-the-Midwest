// From Fish Creek through time (Watersheds-3D, fish-creek/web/src/trees.ts, MIT), unchanged apart from this line.
import * as THREE from 'three';
import { G, LEAFLIGHT, HEAD, patch, type Quality } from './shared';
import type { Slot, Square } from './data';

/** The kinds of tree in the data, in order. Shapes are typical of each kind, drawn at unit height and unit crown radius. */
interface Kind { leaf: number; bark: number; base: number; fork: number; n: number; rise: number; prof: (t: number) => number; tint: [number, number, number]; fall: [number, number, number]; turn: number; trunk: number; card: number; stems?: number }
const dome = (lo: number, w = 1) => (t: number) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - lo) / (1.04 - lo)) ** .8 * .94 + .06))), .62) * w;
const KINDS: Kind[] = [
  { leaf: 0, bark: 5, base: .22, fork: .34, n: 25, rise: .85, prof: dome(.2), tint: [.86, .92, .95], fall: [.72, .60, .16], turn: 1, trunk: .10, card: .40 },                     // silver maple
  { leaf: 0, bark: 6, base: .30, fork: .55, n: 24, rise: .62, prof: dome(.27, 1.05), tint: [1.0, 1.0, .84], fall: [.58, .42, .16], turn: .9, trunk: .115, card: .42 },            // sycamore
  { leaf: 1, bark: 5, base: .28, fork: .62, n: 23, rise: .8, prof: dome(.26, .96), tint: [.90, .98, .78], fall: [.86, .66, .10], turn: 1, trunk: .115, card: .40 },               // cottonwood
  { leaf: 2, bark: 5, base: .24, fork: .6, n: 24, rise: .42, prof: dome(.2, 1.08), tint: [.66, .74, .62], fall: [.50, .24, .10], turn: .8, trunk: .11, card: .40 },               // oak
  { leaf: 3, bark: 5, base: .30, fork: .8, n: 24, rise: .5, prof: dome(.26, .92), tint: [.84, .86, .62], fall: [.80, .56, .10], turn: 1, trunk: .085, card: .38 },                // hickory
  { leaf: 0, bark: 5, base: .22, fork: .6, n: 27, rise: .7, prof: dome(.18, .98), tint: [.62, .76, .60], fall: [.86, .30, .07], turn: 1, trunk: .085, card: .38 },                // sugar maple and beech
  { leaf: 3, bark: 5, base: .10, fork: .15, n: 20, rise: .8, prof: dome(.05, 1), tint: [1.05, 1.1, .92], fall: [.70, .62, .22], turn: .8, trunk: .06, card: .5, stems: 3 },      // box elder and willow
  { leaf: 4, bark: 5, base: .08, fork: 1, n: 40, rise: .02, prof: t => Math.max(.04, 1.06 - t) * (t < .1 ? .7 : 1), tint: [2.0, 1.95, 1.7], fall: [.05, .08, .04], turn: 0, trunk: .055, card: .5 },    // pine, spruce
  { leaf: 1, bark: 5, base: .02, fork: .05, n: 15, rise: 1.0, prof: dome(-.1, 1), tint: [.95, 1, .85], fall: [.55, .22, .12], turn: 1, trunk: .03, card: .8, stems: 5 },          // shrubs
  { leaf: 3, bark: 5, base: .32, fork: .3, n: 25, rise: 1.0, prof: t => 1.12 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .28) / .76) ** 1.6))) ** .55, tint: [.70, .82, .58], fall: [.80, .62, .14], turn: 1, trunk: .10, card: .40 },   // elm: a vase shape
  { leaf: 4, bark: 5, base: .12, fork: 1, n: 34, rise: .02, prof: t => Math.max(.04, 1.02 - t) * .92, tint: [2.5, 2.9, 1.7], fall: [1.5, 1.1, .25], turn: 1, trunk: .05, card: .46 },   // tamarack: needles turn gold and drop
];
const COLS = 4;                                                                                     // pictures of the kinds, side by side
/** How far a tree has grown in or shrunk away while one era dissolves into another. Each tree has its own moment. */
const GROW = 'uniform vec2 uGA, uGB; float growth(vec2 g, float u){ float m=g.y*1.5-u*.9; return g.x<.5?1.:(g.x<1.5?smoothstep(0.,.3,m):(g.x<2.5?0.:1.-smoothstep(.3,.6,m))); }\n';
const ASPECT = .26;                                                                                 // crown radius over height when pictures are taken

function grow(k: Kind, detail: number, seed: number): THREE.BufferGeometry {
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, rr = (a: number, b: number) => a + (b - a) * R();
  const P: number[] = [], Nn: number[] = [], Uv: number[] = [], D: number[] = [], I: number[] = [], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const hi = detail > 1, A = ASPECT;                                                                 // work in units of tree height, then divide x and z by the crown radius
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, sides: number, ao: number) => { const base = P.length / 3; let len = 0; for (let i = 0; i < pts.length; i++) { const t = i / (pts.length - 1), d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), a = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), b = d.clone().cross(a), r = r0 + (r1 - r0) * t; if (i) len += pts[i].distanceTo(pts[i - 1]);
    for (let q = 0; q <= sides; q++) { const w = q / sides * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)), v = pts[i].clone().addScaledVector(n, r * (i === 0 && r0 > .015 ? 1.5 : 1)); P.push(v.x / A, v.y, v.z / A); Nn.push(n.x, n.y, n.z); Uv.push(q / sides * 2, len * 17); D.push(k.bark, ao * (.55 + .45 * Math.min(1, 1.2 - t * .3)), v.y * v.y, 0); }
    if (i) for (let q = 0; q < sides; q++) { const c = base + i * (sides + 1) + q, e = c - sides - 1; I.push(e, c, e + 1, e + 1, c, c + 1); } } };
  const mid = k.base + (1 - k.base) * .45, crownC = V(0, mid, 0);
  const card = (p: THREE.Vector3, dir: THREE.Vector3, size: number) => {
    const out = p.clone().sub(crownC); out.x /= A; out.z /= A; out.y /= (1 - k.base) * .55; const deep = Math.min(1, out.length()), n0 = out.clone().normalize(), up = dir.clone().normalize(), side = up.clone().cross(V(rr(-1, 1), rr(-1, 1), rr(-1, 1))).normalize(), face = side.clone().cross(up).normalize(), id = R(), ao = Math.min(1, .30 + .72 * deep ** 1.7) * (.72 + .28 * Math.min(1, Math.max(0, (p.y - k.base) / (1 - k.base) + .35)));
    const b = P.length / 3, bend = size * .16; for (const [u, v] of [[0, 1], [1, 1], [0, 0], [1, 0], [.5, .5]]) { const q = p.clone().addScaledVector(side, (u - .5) * size).addScaledVector(up, (1 - v) * size * .98 - size * .08).addScaledVector(face, u === .5 ? bend : 0), n = n0.clone().multiplyScalar(1.1).addScaledVector(side, (u - .5) * .7).addScaledVector(up, (.5 - v) * .5).addScaledVector(V(rr(-1, 1), rr(-.4, 1), rr(-1, 1)), .28).normalize(); P.push(q.x / A, q.y, q.z / A); Nn.push(n.x, n.y, n.z); Uv.push(u, v); D.push(k.leaf, ao, q.y * q.y, .02 + id * .96); }
    I.push(b, b + 4, b + 1, b + 1, b + 4, b + 3, b + 3, b + 4, b + 2, b + 2, b + 4, b); };
  const stems = k.stems ?? 1, conifer = k.leaf === 4;
  for (let m = 0; m < stems; m++) {
    const lean = stems > 1 ? .13 : .03, a0 = m / stems * 6.283 + R(), top = stems > 1 ? rr(.72, .95) : (conifer ? 1 : .86), pts: THREE.Vector3[] = [], sg = hi ? 8 : 4; let wx = 0, wz = 0; for (let i = 0; i <= sg; i++) { const t = i / sg; pts.push(V(Math.cos(a0) * lean * t * (1 + t) + wx, t * top - (i ? 0 : .02), Math.sin(a0) * lean * t * (1 + t) + wz)); wx += rr(-1, 1) * .009; wz += rr(-1, 1) * .009; }
    const tr = k.trunk * .62 * A * (stems > 1 ? .7 : 1); tube(pts, tr, tr * (conifer ? .1 : .22), hi ? 8 : 4, .9);
    const at = (t: number) => { const u = Math.min(.999, t / top) * sg, i = u | 0; return pts[i].clone().lerp(pts[i + 1], u - i); }, n = Math.round(k.n / stems * (hi ? 1 : conifer ? .6 : .75));
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n, t = k.base + (.97 - k.base) * f ** (conifer ? .85 : .9), a = i * 2.39996 + m * 1.7 + rr(-.3, .3), reach = k.prof(t) * A * rr(.8, 1.06); if (reach < .012) continue; const from = at(Math.max(k.base * .7, t - reach * k.rise * .9 - (conifer ? 0 : .05))), tip = V(Math.cos(a) * reach, t + (conifer ? -reach * .12 : reach * .05), Math.sin(a) * reach).add(at(t).setY(0).multiplyScalar(.6));
      const mp = from.clone().lerp(tip, .5); mp.y += (conifer ? .01 : -.02) + reach * (k.rise - .4) * -.12; const bp: THREE.Vector3[] = [], bs = hi ? 5 : 2; for (let q = 0; q <= bs; q++) { const u = q / bs; bp.push(from.clone().multiplyScalar((1 - u) ** 2).addScaledVector(mp, 2 * u * (1 - u)).addScaledVector(tip, u * u)); }
      if (hi || i % 2 === 0) tube(bp, tr * (conifer ? .12 : .34) * (1 - t * .5), tr * .05, hi ? 5 : 3, .7);
      const cs = k.card * A * (hi ? .74 : 1.5) * (conifer ? (.35 + .75 * (1 - t)) : 1), per = hi ? (conifer ? 12 : 27) : (conifer ? 4 : 5), bd = tip.clone().sub(from).normalize();
      for (let c = 0; c < per; c++) { const u = conifer ? .12 + .8 * (c + .5) / per : .34 + .72 * Math.pow((c + R()) / per, .75), uu = Math.min(1, u), p = from.clone().multiplyScalar((1 - uu) ** 2).addScaledVector(mp, 2 * uu * (1 - uu)).addScaledVector(tip, uu * uu), sp = conifer ? .012 : reach * .34 * (1.15 - uu * .5); p.add(V(rr(-1, 1) * sp, rr(-.7, .8) * sp, rr(-1, 1) * sp)); const d = conifer ? bd.clone().add(V(rr(-.7, .7), rr(-.25, .15), rr(-.7, .7))) : bd.clone().multiplyScalar(.5).add(V(rr(-1, 1), rr(-.35, 1.1), rr(-1, 1))); card(p, d, cs * rr(.78, 1.2)); }
    }
    if (!conifer) for (let c = 0; c < (hi ? 40 : 8); c++) { const a = R() * 6.283, q = Math.sqrt(R()) * .5 * A; card(at(top).add(V(Math.cos(a) * q, rr(-.03, .085), Math.sin(a) * q)), V(rr(-1, 1), 1, rr(-1, 1)), k.card * A * (hi ? 1 : 1.6)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I); return g;
}
const LEAFCOL = /* glsl */`
vec3 leafTone(vec3 c, float l, float u){ if(l>6.5) return c; if(l>4.5){ float g=dot(c,vec3(.3,.6,.1)); return mix(vec3(g)*vec3(1.05,.98,.86),c,.75)*(l>5.5?.78:1.12); } float y=dot(c,vec3(.3,.6,.1)); c=mix(vec3(y),c,.80); float turn=smoothstep(u*.45,u*.45+.55,uTurn*1.05)*uTurnK; vec3 g=c*uTint*mix(vec3(1.),vec3(1.10,1.10,.86),uFresh*uTurnK); return mix(g,uFall*(y*4.6+.05),turn); }`;

export class Trees {
  readonly group = new THREE.Group();
  private lod: { hi: THREE.Mesh; mid: THREE.Mesh; geoHi: THREE.InstancedBufferGeometry; geoMid: THREE.InstancedBufferGeometry }[] = []; private atlas!: THREE.WebGLRenderTarget; private atlasN!: THREE.WebGLRenderTarget; private last = new THREE.Vector3(1e9, 0, 0); private key = ''; private baked = '';
  readonly u = { uNear: { value: 38 }, uMid: { value: 150 }, uAtlas: { value: null as THREE.Texture | null }, uAtlasN: { value: null as THREE.Texture | null }, uFrames: { value: 3 }, uShadowPass: { value: 0 }, uGA: { value: new THREE.Vector2(0, 1) }, uGB: { value: new THREE.Vector2(2, 1) } }; counts = [0, 0];
  private F = 6; private px = 128;
  constructor(private tex: THREE.DataArrayTexture, mobile: boolean) { if (mobile) this.px = 96; }
  private kit?: { mat: THREE.Material[]; dm: THREE.Material; quad: THREE.BufferGeometry };
  init() { KINDS.forEach((k, i) => this.make(k, i)); this.impostors(); }
  /** Show each slot's trees fully (0), growing in (1), shrinking away (3) or not at all (2). t runs from 0 to 1. */
  stage(a: number, b: number, t: number) { this.u.uGA.value.set(a, t); this.u.uGB.value.set(b, t); for (const s of this.group.children) if (s.userData.w !== undefined) s.visible = (s.userData.w ? b : a) !== 2 && s.userData.near; }
  private kindU(k: Kind) { return { uTex: { value: this.tex }, uTint: { value: new THREE.Vector3(...k.tint) }, uFall: { value: new THREE.Vector3(...k.fall).multiplyScalar(.62) }, uTurnK: { value: k.turn }, ...this.u }; }
  private make(k: Kind, i: number) {
    const own = this.kindU(k), build = (detail: number, isHi: boolean, cap: number) => {
      const src = grow(k, detail, 77 + i * 13), g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const a of ['position', 'normal', 'uv', 'aD']) g.setAttribute(a, src.getAttribute(a)); for (const a of ['iA', 'iB']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, at); } g.instanceCount = 0;
      const head = GROW + `attribute vec4 aD, iA, iB; uniform float uNear, uMid; varying vec3 vT; varying float vAo, vFade, vU;`, begin = /* glsl */`
float cr=cos(iA.w), sr=sin(iA.w), gs=growth(iB.w<.5?uGA:uGB,iB.z); vec3 lp=position*vec3(iB.x,iB.y,iB.x)*gs; lp.xz=mat2(cr,sr,-sr,cr)*lp.xz; vec3 root=vec3(iA.x,iA.y*uEx,iA.z); float dz_=distance(root,uCam);
float ph=dot(iA.xz,vec2(.13,.17)); float sw=(sin(uTime*.9+ph)+.5*sin(uTime*2.1+ph*2.3))*.007*iB.y*aD.z; float fl=aD.w>0.?sin(uTime*3.2+aD.w*40.+ph)*.018:0.; vec3 transformed=root+lp+vec3(sw,fl,sw*.6+fl);
float lay=aD.x; if(aD.x<3.5&&aD.w>uLeaf*1.02){ if(fract(aD.w*37.)<.4) lay=7.; else transformed=root; }
if(gs<.01) transformed=vec3(0.,-9999.,0.); vT=vec3(uv,lay); vAo=aD.y; vU=iB.z; vFade=${isHi ? '1.-smoothstep(uNear*.965,uNear,dz_)' : 'smoothstep(uNear*.93,uNear*.965,dz_)*(1.-smoothstep(uMid*.97,uMid,dz_))'};`;
      const fade = 'if(vFade<.02) discard; ';
      const alpha = /* glsl */`float al=1.; vec4 tx=texture(uTex,vT); if(vT.z<4.5||vT.z>6.5){ vec2 du=fwidth(vT.xy)*512.; float mip=max(0.,.5*log2(dot(du,du)*.5)); al=tx.a*(1.+mip*.28); al=vT.z>6.5?clamp(tx.a*1.15-.04,0.,1.):clamp((al-.42)/max(fwidth(al),.0001)+.5,0.,1.); float cd=length(vClose); al*=smoothstep(.7,1.7,cd); if(al*vFade<uCut) discard; }`;
      const m = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), 'tree' + +isHi, own, s => {
        s.vertexShader = s.vertexShader.replace('void main() {', head + 'varying vec3 vClose;\nvoid main() {').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; { float c0=cos(iA.w), s0=sin(iA.w); objectNormal.xz=mat2(c0,s0,-s0,c0)*objectNormal.xz; }').replace('#include <begin_vertex>', begin + 'vClose=transformed-uCam;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform highp sampler2DArray uTex; uniform vec3 uTint, uFall; uniform float uTurnK, uNear, uMid; varying vec3 vT, vClose; varying float vAo, vFade, vU;' + LEAFCOL + '\nvoid main() {').replace('#include <map_fragment>', fade + alpha + `vec3 bc=leafTone(tx.rgb,vT.z,vU)*(.70+.55*vU)*mix(vec3(1.06,1.,.92),vec3(.97,1.,.97),fract(vU*7.3)); if(vT.z>4.5&&vT.z<6.5) bc=mix(bc,vec3(.8,.84,.9),uSnow*.35*step(.4,normalize(vNormal).y)); al*=vFade; diffuseColor=vec4(bc*vAo,al);`)
          .replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_lambert_pars_fragment>', LEAFLIGHT).replace('#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight,al);');
      });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = !isHi || true; o.receiveShadow = true;
      const dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'treeD' + +isHi, own, s => {
        s.vertexShader = s.vertexShader.replace('void main() {', head + '\nvoid main() {').replace('#include <begin_vertex>', begin); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform highp sampler2DArray uTex; varying vec3 vT; varying float vAo, vFade, vU;\nvoid main() {').replace('#include <map_fragment>', `if(vFade<.5) discard; if((vT.z<4.5||vT.z>6.5)&&(texture(uTex,vT).a<.45||fract(vAo*57.3+vU*3.)<.34)) discard;`);
      }); (dm as any).fog = false; o.customDepthMaterial = dm; this.group.add(o); return { o, g };
    };
    const a = build(2, true, 260), b = build(1, false, 2600); this.lod.push({ hi: a.o, mid: b.o, geoHi: a.g, geoMid: b.g });
  }
  /** Rebuild the lists of nearby trees when the camera has moved a few metres or new trees have arrived. */
  gather(cam: THREE.Vector3, q: Quality, slots: (Slot | null)[], force = false) {
    const key = slots.map(s => s ? s.e + ':' + s.version : '').join(); if (!force && key === this.key && cam.distanceToSquared(this.last) < 9) return false; this.key = key; this.last.copy(cam); this.u.uNear.value = q.near; this.u.uMid.value = q.mid; this.u.uFrames.value = q.frames;
    const c = [KINDS.map(() => 0), KINDS.map(() => 0)], ex = G.uEx.value, R = q.mid + 6;
    if (cam.y < R + 160 * ex) slots.forEach((S, w) => { if (S) for (const s of S.squares.values()) { if (cam.x < s.x - R || cam.x > s.x + 512 + R || cam.z < s.z - R || cam.z > s.z + 512 + R) continue; const d = s.data; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = s.x + i * 64, z = s.z + j * 64; if (cam.x < x - R || cam.x > x + 64 + R || cam.z < z - R || cam.z > z + 64 + R) continue; for (const o of s.cells[j * 8 + i]) {
      const dist = Math.hypot(d[o] - cam.x, d[o + 1] * ex - cam.y, d[o + 2] - cam.z), k = d[o + 7]; if (dist > R) continue;
      for (const l of [0, 1]) { if (l === 0 ? dist > q.near + 4 : dist < q.near * .86 - 4) continue; const g = l ? this.lod[k].geoMid : this.lod[k].geoHi, A = g.attributes.iA as THREE.InstancedBufferAttribute, B = g.attributes.iB as THREE.InstancedBufferAttribute, n = c[l][k]; if (n >= A.count) continue; const a = A.array as Float32Array, b = B.array as Float32Array, m = n * 4; a[m] = d[o]; a[m + 1] = d[o + 1]; a[m + 2] = d[o + 2]; a[m + 3] = d[o + 3]; b[m] = d[o + 4]; b[m + 1] = d[o + 5]; b[m + 2] = d[o + 6]; b[m + 3] = w; c[l][k]++; }
    } } } });
    this.lod.forEach((L, k) => { for (const [g, n, o] of [[L.geoHi, c[0][k], L.hi], [L.geoMid, c[1][k], L.mid]] as const) { g.instanceCount = n; o.visible = n > 0; for (const a of ['iA', 'iB']) { const at = g.attributes[a] as THREE.InstancedBufferAttribute; at.clearUpdateRanges(); at.addUpdateRange(0, n * 4); at.needsUpdate = true; } } }); this.counts = c.map(a => a.reduce((x, y) => x + y, 0)); return true;
  }
  /** Keep a free-flying camera out of tree trunks. */
  push(p: THREE.Vector3, slot: Slot) {
    const ex = G.uEx.value; for (const s of slot.squares.values()) { if (p.x < s.x - 4 || p.x > s.x + 516 || p.z < s.z - 4 || p.z > s.z + 516) continue; const d = s.data, a = Math.floor((p.x - s.x) / 64), b = Math.floor((p.z - s.z) / 64); for (let j = Math.max(0, b - 1); j <= Math.min(7, b + 1); j++) for (let i = Math.max(0, a - 1); i <= Math.min(7, a + 1); i++) for (const o of s.cells[j * 8 + i]) {
      const dx = p.x - d[o], dz = p.z - d[o + 2], r = d[o + 4] * .12 + .55, l = Math.hypot(dx, dz); if (l < r && p.y < d[o + 1] * ex + d[o + 5] * .8) { p.x += dx / (l || 1) * (r - l); p.z += dz / (l || 1) * (r - l); } } }
  }
  // ---------- pictures of each tree from 36 directions, for everything further away ----------
  private dir(i: number, j: number) { const F = this.F - 1, u = i / F * 2 - 1, v = j / F * 2 - 1, x = (u + v) / 2, z = (u - v) / 2; return new THREE.Vector3(x, Math.max(.0, 1 - Math.abs(x) - Math.abs(z)), z).normalize(); }
  bake(gl: THREE.WebGLRenderer) {
    const key = [G.uLeaf.value, G.uTurn.value, G.uFresh.value, G.uSnow.value].map(v => Math.round(v * 8)).join(); if (key === this.baked) return; this.baked = key; const S = this.F * this.px * COLS;
    if (!this.atlas) { const o = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, colorSpace: THREE.NoColorSpace }; this.atlas = new THREE.WebGLRenderTarget(S, S, o); this.atlasN = new THREE.WebGLRenderTarget(S, S, o); for (const t of [this.atlas, this.atlasN]) t.texture.anisotropy = 2; this.u.uAtlas.value = this.atlas.texture; this.u.uAtlasN.value = this.atlasN.texture; }
    const cam = new THREE.OrthographicCamera(-.6, .6, .6, -.6, 0, 4), scene = new THREE.Scene(), c0 = gl.getClearColor(new THREE.Color()), a0 = gl.getClearAlpha(), ac = gl.autoClear; gl.autoClear = false; gl.setClearColor(0x5a6b38, 0);
    for (const [rt, pass] of [[this.atlas, 0], [this.atlasN, 1]] as const) {
      gl.setClearColor(pass ? 0x80ff80 : 0x3d4a22, 0); gl.setRenderTarget(rt); gl.setScissorTest(false); gl.clear(); gl.setScissorTest(true);
      KINDS.forEach((k, q) => {
        const src = this.lod[q].geoHi, g = new THREE.BufferGeometry(); g.index = src.index; for (const a of ['position', 'normal', 'uv', 'aD']) g.setAttribute(a, src.getAttribute(a) as THREE.BufferAttribute);
        const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...G, ...this.kindU(k), uP: { value: pass } } as any, vertexShader: `attribute vec4 aD; uniform float uLeaf; varying vec3 vT, vN; varying float vAo; void main(){ vec3 p=position*vec3(${ASPECT},1.,${ASPECT}); float lay=aD.x; if(aD.x<3.5&&aD.w>uLeaf*1.02){ if(fract(aD.w*37.)<.4) lay=7.; else p=vec3(0.); } vT=vec3(uv,lay); vN=normal; vAo=aD.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
          fragmentShader: HEAD + 'uniform highp sampler2DArray uTex; uniform vec3 uTint, uFall; uniform float uTurnK, uP; varying vec3 vT, vN; varying float vAo;' + LEAFCOL + 'void main(){ vec4 t=texture(uTex,vT); if(vT.z<4.5&&t.a*1.5<.42) discard; if(vT.z>6.5&&h12(gl_FragCoord.xy+floor(vAo*977.))>t.a*.42) discard; vec3 c=leafTone(t.rgb,vT.z,.5)*vAo; gl_FragColor=uP>.5?vec4(normalize(vN)*.5+.5,1.):vec4(sqrt(c),1.); }' }), o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o);
        for (let j = 0; j < this.F; j++) for (let i = 0; i < this.F; i++) { const d = this.dir(i, j), x = ((q % COLS) * this.F + i) * this.px, y = (((q / COLS) | 0) * this.F + j) * this.px; cam.up.set(0, 1, 0); if (d.y > .999) cam.up.set(0, 0, -1); cam.position.copy(d).multiplyScalar(2).add(new THREE.Vector3(0, .5, 0)); cam.lookAt(0, .5, 0); rt.viewport.set(x, y, this.px, this.px); rt.scissor.set(x, y, this.px, this.px); rt.scissorTest = true; gl.setRenderTarget(rt); gl.render(scene, cam); }
        scene.remove(o); m.dispose();
      });
      rt.scissorTest = false; rt.viewport.set(0, 0, S, S); rt.scissor.set(0, 0, S, S);
    }
    gl.setRenderTarget(null); gl.setScissorTest(false); gl.setClearColor(c0, a0); gl.autoClear = ac;
  }
  private impostors() {
    const F = this.F, head = GROW + /* glsl */`uniform float uW; attribute vec4 iA, iB; uniform float uMid, uShadowPass; varying vec4 vF1; varying vec2 vF2; varying vec3 vWt; varying float vFade, vU; varying vec2 vC, vRot;`;
    const begin = (shadow: boolean) => /* glsl */`
float gs=growth(uW<.5?uGA:uGB,iB.z), ihh=iB.y*gs, irr=iB.x*gs; vec3 root=vec3(iA.x,iA.y*uEx,iA.z), sc=vec3(irr/${ASPECT},ihh,irr/${ASPECT})+1e-4, ctr=root+vec3(0.,ihh*.5,0.); float dz_=distance(root,uCam);
vec3 vd=${shadow ? 'uSun' : 'normalize(uCam-ctr)'}; float cr=cos(iA.w), sr=sin(iA.w); vec3 ld=vd; ld.xz=mat2(cr,-sr,sr,cr)*ld.xz; vec3 cd=normalize(ld/sc*max(ihh,1e-3)); cd.y=max(cd.y,0.); cd=normalize(cd+vec3(0.,1e-4,0.));
vec3 rt=normalize(cross(abs(cd.y)>.999?vec3(0.,0.,-1.):vec3(0.,1.,0.),cd)), up=cross(cd,rt); vec3 lp=(rt*position.x+up*position.y)*.6*sc; lp.xz=mat2(cr,sr,-sr,cr)*lp.xz; vec3 transformed=ctr+lp;
transformed.x+=(sin(uTime*.9+dot(iA.xz,vec2(.13,.17))))*.006*iB.y*max(position.y,0.);
vec3 o=cd/(abs(cd.x)+abs(cd.y)+abs(cd.z)); vec2 e=(vec2(o.x+o.z,o.x-o.z)*.5+.5)*${(F - 1).toFixed(1)}; vec2 e0=min(floor(e),${(F - 2).toFixed(1)}), fr=e-e0; vec2 em=fr.x>fr.y?vec2(1.,0.):vec2(0.,1.); vWt=vec3(1.-max(fr.x,fr.y),abs(fr.x-fr.y),min(fr.x,fr.y)); vF1=vec4(e0,e0+em); vF2=e0+1.; vC=vec2(mod(iB.w,4.),floor(iB.w/4.+.01))*${F.toFixed(1)}; vRot=vec2(cr,sr); vU=iB.z; vFade=smoothstep(uMid*.94,uMid*.97,dz_); if(vFade<=0.||gs<.01) transformed=vec3(0.,-9999.,0.);`;
    const pick = /* glsl */`vec2 q=clamp(vQ,.004,.996); float inv=${(1 / (F * COLS)).toFixed(8)}; vec3 w=vWt; if(uFrames<2.){ w=max(w-.6*max(w.x,max(w.y,w.z)),0.); w/=w.x+w.y+w.z; } vec2 ua=(vC+vF1.xy+q)*inv, ub=(vC+vF1.zw+q)*inv, uc=(vC+vF2+q)*inv;`;
    const mats: THREE.Material[] = [], quad = new THREE.BufferGeometry(); let dm0!: THREE.Material; quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
    for (const w of [0, 1]) { const u = { ...this.u, uW: { value: w } };
      const mat = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), 'imp', u as any, s => {
        s.vertexShader = s.vertexShader.replace('void main() {', head + 'varying vec2 vQ;\nvoid main() {').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', begin(false) + 'vQ=position.xy*.5+.5;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uAtlas, uAtlasN; uniform float uFrames; varying vec4 vF1; varying vec2 vF2, vC, vRot, vQ; varying vec3 vWt; varying float vFade, vU;\nvoid main() {')
          .replace('#include <map_fragment>', /* glsl */`${pick} vec2 dx=dFdx(vQ)*inv, dy=dFdy(vQ)*inv; vec4 t=vec4(0.); vec3 nn=vec3(0.);
if(w.x>.01){ vec4 a=textureGrad(uAtlas,ua,dx,dy); t+=a*w.x; nn+=textureGrad(uAtlasN,ua,dx,dy).xyz*w.x; } if(w.y>.01){ vec4 a=textureGrad(uAtlas,ub,dx,dy); t+=a*w.y; nn+=textureGrad(uAtlasN,ub,dx,dy).xyz*w.y; } if(w.z>.01){ vec4 a=textureGrad(uAtlas,uc,dx,dy); t+=a*w.z; nn+=textureGrad(uAtlasN,uc,dx,dy).xyz*w.z; }
float al=t.a; al=mix(clamp(al*1.1,0.,1.),clamp((al-.36)/max(fwidth(al),.08)+.5,0.,1.),clamp(uLeaf*1.6,0.,1.)); al*=vFade; if(al<uCut) discard; vec3 c=t.rgb/max(t.a,.05); c*=c; vec3 iN=nn/max(t.a,.05)*2.-1.; iN.xz=mat2(vRot.x,vRot.y,-vRot.y,vRot.x)*iN.xz; iN=normalize(iN+vec3(0.,.12,0.)); c=mix(c*(.70+.55*vU)*mix(vec3(1.06,1.,.92),vec3(.97,1.,.97),fract(vU*7.3)),vec3(.8,.84,.9),uSnow*.06*smoothstep(.3,.9,iN.y)); diffuseColor=vec4(c,al);`)
          .replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize((viewMatrix*vec4(iN,0.)).xyz); vec3 nonPerturbedNormal=normal;').replace('#include <lights_lambert_pars_fragment>', LEAFLIGHT).replace('#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight,al);');
      });
      const dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'impD', u as any, s => {
        s.vertexShader = s.vertexShader.replace('void main() {', head + 'varying vec2 vQ;\nvoid main() {').replace('#include <begin_vertex>', begin(true) + 'vQ=position.xy*.5+.5;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uAtlas; varying vec4 vF1; varying vec2 vF2, vC, vRot, vQ; varying vec3 vWt; varying float vFade, vU;\nvoid main() {').replace('#include <map_fragment>', `float uFrames=1.; ${pick} if((texture2D(uAtlas,ua).a*w.x+texture2D(uAtlas,ub).a*w.y+texture2D(uAtlas,uc).a*w.z)<.4) discard;`);
      }); (dm as any).fog = false;
      mat.userData.dm = dm; mats.push(mat); dm0 = dm; }
    this.kit = { mat: mats, dm: dm0, quad };
  }
  /** Draw a 512 m square of trees as pictures. w says which era slot it belongs to. */
  add(s: Square, w: number) {
    const n = s.data.length / 8; if (!n) return; const g = new THREE.InstancedBufferGeometry(), K = this.kit!; g.setAttribute('position', K.quad.getAttribute('position')); g.setAttribute('normal', K.quad.getAttribute('normal')); g.setIndex(K.quad.index); const b = new THREE.InstancedInterleavedBuffer(s.data, 8, 1); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s.x + 256, s.data[1] + 20, s.z + 256), 420); const o = new THREE.Mesh(g, K.mat[w]); o.receiveShadow = false; o.customDepthMaterial = K.mat[w].userData.dm; o.userData = { w, n, near: true, x: s.x + 256, z: s.z + 256, y: s.data[1] }; s.mesh = o; this.group.add(o);
  }
  drop(s: Square) { if (s.mesh) { this.group.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh = undefined; } }
  /** Move a slot's squares to the other slot number, after a change of era. */
  move(slot: Slot, w: number) { for (const s of slot.squares.values()) if (s.mesh) { s.mesh.userData.w = w; s.mesh.material = this.kit!.mat[w]; s.mesh.customDepthMaterial = this.kit!.mat[w].userData.dm; } }
  /** Thin out far squares, hide those beyond reach, and let only near ones cast shadows. */
  range(cam: THREE.Vector3, reach: number) {
    const ex = G.uEx.value; for (const o of this.group.children as THREE.Mesh[]) { const u = o.userData; if (u.w === undefined) continue; const d = Math.hypot(u.x - cam.x, u.y * ex - cam.y, u.z - cam.z); u.near = d < reach + 500; o.castShadow = d < 1100; (o.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.ceil(u.n * (d < reach * .55 ? 1 : .72)); (o.geometry.boundingSphere as THREE.Sphere).center.y = u.y * ex + 15; }
  }
}
