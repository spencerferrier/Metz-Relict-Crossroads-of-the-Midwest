// The ground of the walk: grass, fields, woods floor, roads and streams, all drawn in one surface so that nothing has a cut edge.
// The ground textures and the way they blend come from Fish Creek through time (fish-creek/web/src/terrain.ts, MIT).
import * as THREE from 'three';
import { patch } from './shared';

/** A road or stream. ch: 0 dirt, 1 gravel, 2 paved, 3 water, 4 a street laid out but not yet worn. on(year) says when it is there. */
export interface Way { pts: number[][]; w: number; ch: number; on: (y: number) => boolean }
/** Which layers of cover.png stand for a year: the bit of the woods in red, and where the fields are. */
export const PERIODS = [{ to: 1870, wood: 1, shift: 0, floor: [24, 34], at: [1851, 1869] }, { to: 1900, wood: 2, shift: 0, floor: [20, 29], at: [1870, 1899] }, { to: 1951, wood: 4, shift: 2, floor: [17, 26], at: [1900, 1950] }, { to: 1994, wood: 8, shift: 4, floor: [17, 27], at: [1951, 1993] }];
export const periodOf = (y: number) => PERIODS.findIndex((p) => y < p.to);

export class Cover {
  static N = 460; static HALF = 2300; private constructor(private d: Uint8ClampedArray, private now: (x: number, z: number) => boolean) { }
  static async load(url: string, now: (x: number, z: number) => boolean) { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0); return new Cover(g.getImageData(0, 0, i.width, i.height).data, now); }
  private at(x: number, z: number) { const N = Cover.N, i = Math.floor((x + Cover.HALF) / 10), j = Math.floor((z + Cover.HALF) / 10); return i < 0 || j < 0 || i >= N || j >= N ? -1 : (j * N + i) * 4; }
  wood(p: number, x: number, z: number) { const k = this.at(x, z); return k >= 0 && (p < 0 ? this.now(x, z) : (this.d[k] & PERIODS[p].wood) > 0); }
  wet(x: number, z: number) { const k = this.at(x, z); return k >= 0 && (this.d[k] & 16) > 0; }
  /** What a field of a past period held: 0 none, 1 corn, 2 hay, 3 another crop. */
  field(p: number, x: number, z: number) { const k = this.at(x, z); return k < 0 ? 0 : (this.d[k + 2] >> PERIODS[p].shift) & 3; }
  /** Woods, corn, other crops and hay as one picture. */
  picture(p: number, out: Uint8Array) {
    const N = Cover.N, H = Cover.HALF; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) {
      const w = p < 0 ? this.now(i * 10 + 5 - H, j * 10 + 5 - H) : (this.d[k] & PERIODS[p].wood) > 0, f = w ? 0 : p < 0 ? this.d[k + 1] : (this.d[k + 2] >> PERIODS[p].shift) & 3; out[k] = w ? 255 : 0; out[k + 1] = f === 1 ? 255 : 0; out[k + 2] = f === 3 ? 255 : 0; out[k + 3] = f === 2 ? 255 : 0;
    }
  }
}

/** Distance to the edge of the nearest way of each kind, from 4 m inside to 4 m outside, on a square grid. */
function edges(ways: Way[], half: number, n: number, slot: (ch: number) => number, d: Uint8Array) {
  d.fill(255); const s = 2 * half / n; for (const w of ways) { const c = slot(w.ch); if (c < 0) continue; const R = w.w / 2 + 4; for (let q = 0; q < w.pts.length - 1; q++) {
    const [ax, az] = w.pts[q], [bx, bz] = w.pts[q + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 60)); for (let e = 0; e < m; e++) {
      const x0 = ax + (bx - ax) * e / m, z0 = az + (bz - az) * e / m, x1 = ax + (bx - ax) * (e + 1) / m, z1 = az + (bz - az) * (e + 1) / m, dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - R + half) / s)), i1 = Math.min(n - 1, Math.ceil((Math.max(x0, x1) + R + half) / s)), j0 = Math.max(0, Math.floor((Math.min(z0, z1) - R + half) / s)), j1 = Math.min(n - 1, Math.ceil((Math.max(z0, z1) + R + half) / s));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) * s - half, z = (j + .5) * s - half, t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2)), v = (Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - w.w / 2 + 4) / 8 * 255, k = (j * n + i) * 4 + c; if (v < d[k]) d[k] = v < 0 ? 0 : v; }
    } } }
}

const HEAD = /* glsl */`
varying vec3 vG; uniform sampler2D uCov, uNear4, uFar4; uniform highp sampler2DArray uGnd, uGndN; uniform float uMown, uRow; vec3 gEm; vec2 gDn;
void layer(float k, vec2 p, out vec3 c, out vec3 n){ vec3 a=texture(uGnd,vec3(p,k)).rgb, b=texture(uGnd,vec3(p.yx*.37+.31,k)).rgb, t=texture(uGndN,vec3(p,k)).rgb; float m=smoothstep(.35,.65,vn(p*.21)); c=mix(a,b,m*.55); n=vec3((t.xy*2.-1.)*(1.-m*.35),t.z); }
vec3 waterCol(vec3 p, out vec3 em){ vec3 V=normalize(uCam-p), R=reflect(-V,vec3(0.,1.,0.)); R.xz+=(vec2(vn(p.xz*.9+uTime*.35),vn(p.xz*.9-uTime*.3+9.))-.5)*.10; R=normalize(vec3(R.x,abs(R.y)+.02,R.z)); em=skyBase(R)*(.03+.8*pow(1.-max(V.y,0.),4.)); return vec3(.050,.052,.034); }`;
const BODY = /* glsl */`
vec2 P=vG.xz; float dist=distance(vG,uCam), big=fbm(P*.013), med=vn(P*.11), px=max(length(dFdx(P)),length(dFdy(P))), near=1.-smoothstep(45.,240.,dist); gEm=vec3(0.); gDn=vec2(0.);
vec2 cu=(P+(vec2(vn(P*.09),vn(P*.09+31.))-.5)*13.+(vec2(vn(P*.4),vn(P*.4+17.))-.5)*4.+${Cover.HALF.toFixed(1)})/${(Cover.HALF * 2).toFixed(1)}; vec4 cv=smoothstep(.36,.64,texture2D(uCov,cu)); float wood=cv.r, crop=max(cv.g,cv.b)*(1.-wood), hay=cv.a*(1.-wood);
float yard=uMown*(1.-smoothstep(190.,330.,length(P-vec2(-40.,10.))+(big-.5)*230.+med*30.));
vec3 grass=mix(vec3(.108,.128,.044),vec3(.150,.140,.062),smoothstep(.45,.75,big)*.8)*(.78+.44*med); grass=mix(grass,vec3(.078,.128,.032)*(.86+.28*med),yard);
vec3 cornC=mix(vec3(.098,.120,.034),vec3(.190,.160,.060),smoothstep(.35,.7,big)), otherC=mix(vec3(.205,.175,.062),vec3(.150,.150,.045),smoothstep(.4,.65,big)), hayC=vec3(.082,.140,.034);
vec3 col=mix(grass,hayC*(.88+.24*med),hay); col=mix(col,cornC*(.85+.3*med),cv.g*(1.-wood)); col=mix(col,otherC*(.88+.24*med),cv.b*(1.-wood)); col=mix(col,mix(vec3(.135,.096,.055),vec3(.080,.090,.034),.5)*(.75+.6*med),wood);
if(crop>.2){ float f=px/.9; float s=cos(P.x/.9*6.28318)*(1.-smoothstep(.18,.5,f)); col*=1.+.22*s*crop*uRow; gDn.x+=sin(P.x/.9*6.28318)*.3*uRow*crop*(1.-smoothstep(.18,.5,f)); }
if(near>.004){ vec3 c1,c2,c3,n1,n2,n3; layer(0.,P/1.5,c1,n1); vec3 det=mix(c1,c1/vec3(.10,.125,.042)*col,.72), dn=n1;
  if(wood>.01){ layer(1.,P/1.9+.5,c2,n2); float k=smoothstep(.25,.75,wood+(n2.z-n1.z)*.4); det=mix(det,mix(c2,c2/vec3(.135,.085,.046)*col,.6),k); dn=mix(dn,n2,k); }
  if(crop>.01){ layer(2.,P/1.9+.3,c3,n3); float k=smoothstep(.3,.8,crop)*.6; det=mix(det,mix(c3,c3/vec3(.21,.145,.085)*col,.6),k); dn=mix(dn,n3,k); }
  col=mix(col,det,near); gDn+=dn.xy*near; }
vec4 e0=texture2D(uNear4,(P+256.)/512.), e1=texture2D(uFar4,(P+2300.)/4600.); bool inn=max(abs(P.x),abs(P.y))<253.; vec4 e=(inn?e0:e1)*8.-4.; float aa=clamp(px*.6,.05,2.7), wob=(vn(P*1.4)-.5)+(vn(P*.45+5.)-.5)*.9;
if(inn){ float row=1.-smoothstep(-1.2,.6,e.a+wob); col=mix(col,vec3(.150,.150,.068)*(.8+.4*med),row*.45); }
else { float wa=1.-smoothstep(-aa,aa+.1,e.a+wob*1.1), mud=1.-smoothstep(.2,1.9,e.a+wob); col=mix(col,vec3(.120,.098,.062),mud*.65); vec3 em, wc=waterCol(vG,em); col=mix(col,wc,wa); gEm=em*wa; gDn*=1.-wa; }
vec3 r,rn; float rk;
rk=1.-smoothstep(-aa-.18,aa+.22,e.r+wob*.75); if(rk>.003){ layer(2.,P/1.25,r,rn); vec3 d=mix(vec3(.205,.150,.092),r*1.05,.6*near)*(.78+.44*fbm(P*.35)); float rut=smoothstep(.45,.1,abs(e.r+.78+wob*.22)), mid=smoothstep(-1.15,-1.65,e.r+wob*.5)*smoothstep(.35,.6,vn(P*.7+3.)); d*=1.-.30*rut; d=mix(d,col,mid*.7); gEm*=1.-rk; col=mix(col,d,rk); gDn=mix(gDn,rn.xy*.8*near,rk); }
rk=1.-smoothstep(-aa-.1,aa+.14,e.g+wob*.42); if(rk>.003){ layer(3.,P/.85,r,rn); vec3 d=mix(vec3(.285,.262,.222),r*1.42,.6*near)*(.82+.36*fbm(P*.3)); d*=1.+.14*smoothstep(.55,.15,abs(e.g+1.25)); gEm*=1.-rk; col=mix(col,d,rk); gDn=mix(gDn,rn.xy*.6*near,rk); }
float sh=(1.-smoothstep(.35,1.0,e.b+wob*.5)); col=mix(col,vec3(.235,.212,.170)*(.75+.5*med),sh*.6); gEm*=1.-sh;
rk=1.-smoothstep(-aa,aa,e.b+wob*.08); if(rk>.003){ layer(5.,P/2.6,r,rn); vec3 d=mix(vec3(.128,.124,.118),r*1.2,.55*near)*(.84+.32*fbm(P*.35)); col=mix(col,d,rk); gDn=mix(gDn,rn.xy*.4*near,rk); }
diffuseColor.rgb=col;`;

export async function makeGround(cover: Cover, ways: Way[], stack: (url: string, srgb: boolean) => Promise<THREE.DataArrayTexture>, touch: boolean) {
  const [gnd, gndN] = await Promise.all([stack('./tex/ground.webp', true), stack('./tex/ground_n.webp', false)]);
  const tex = (n: number, mip: boolean) => { const t = new THREE.DataTexture(new Uint8Array(n * n * 4).fill(255), n, n, THREE.RGBAFormat); t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 8 : 1; return t; };
  const row = { value: 1 };   // rows were rough among the roots and stumps of new fields
  const cov = tex(Cover.N, true), inner = tex(1024, true), outer = tex(touch ? 1280 : 1536, true);
  const mat = patch(new THREE.MeshLambertMaterial(), 'ground', { uCov: { value: cov }, uNear4: { value: inner }, uFar4: { value: outer }, uGnd: { value: gnd }, uGndN: { value: gndN }, uMown: { value: 1 }, uRow: row }, (s) => {
    mown = s.uniforms.uMown; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vG;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', HEAD + '\nvoid main() {').replace('#include <color_fragment>', BODY).replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gDn.x,0.,gDn.y,0.)).xyz*.55);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;');
  });
  const pond = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'pond', {}, (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vG;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', HEAD.replace(/uniform sampler2D[^;]*;|uniform highp[^;]*;|uniform float uMown, uRow;/g, '').replace(/void layer[^\n]*\n/, '') + '\nvoid main() {').replace('#include <color_fragment>', 'diffuseColor.rgb=waterCol(vG,gEm);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;');
  });
  let mown: THREE.IUniform = { value: 1 }, was = -9, key = '', m = 1;
  return {
    mat, pond, ways, setYear(y: number) {
      const p = periodOf(y); if (p !== was) { was = p; cover.picture(p, cov.image.data as Uint8Array); cov.needsUpdate = true; }
      m = Math.min(1, Math.max(0, (y - 1880) / 70)); mown.value = m; row.value = p === 0 ? .3 : 1;
      const live = ways.filter((w) => w.on(y)), k = live.map((w) => ways.indexOf(w)).join(); if (k === key) return; key = k;
      edges(live, 256, 1024, (c) => (c === 4 ? 3 : c === 3 ? -1 : c), inner.image.data as Uint8Array); edges(live, 2300, outer.image.width, (c) => (c === 4 ? -1 : c), outer.image.data as Uint8Array); inner.needsUpdate = outer.needsUpdate = true;
    }, sync() { mown.value = m; },
  };
}
