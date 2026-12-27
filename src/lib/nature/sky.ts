// From Fish Creek through time (Watersheds-3D, fish-creek/web/src/sky.ts, MIT). Changed for Metz: the sky is tone mapped here, since the walk draws straight to the screen.
import * as THREE from 'three';
import { G, HEAD, clamp, lerp, smooth } from './shared';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** Sky and sun colours by sun height in degrees. Values are linear light. */
const KEYS: [number, THREE.Color, THREE.Color, THREE.Color, THREE.Color][] = [
  //      zenith               horizon               glow                 sunlight
  [-12, C(.008, .013, .032), C(.018, .024, .044), C(.02, .015, .02), C(.05, .07, .12)],
  [-4, C(.035, .06, .14), C(.24, .17, .17), C(.55, .22, .10), C(.06, .06, .08)],
  [1, C(.08, .15, .34), C(.72, .47, .33), C(1.7, .72, .28), C(1.5, .62, .22)],
  [8, C(.12, .25, .56), C(.80, .72, .62), C(1.25, .80, .45), C(3.0, 1.95, 1.05)],
  [22, C(.13, .30, .70), C(.62, .78, .97), C(.75, .62, .48), C(4.0, 3.35, 2.5)],
  [70, C(.11, .29, .74), C(.56, .76, 1.0), C(.55, .52, .46), C(4.4, 4.05, 3.5)],
];
/** Sun direction for a day of the year and local clock time at 41.46 N, 84.76 W. */
export function sunAt(day: number, hour: number, out: THREE.Vector3) {
  const rad = Math.PI / 180, dst = day > 67 && day < 305 ? 1 : 0, B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), solar = hour - dst + (eot + 4 * (-84.76 + 75)) / 60;
  const dec = 23.44 * rad * Math.sin(2 * Math.PI * (284 + day) / 365), H = (solar - 12) * 15 * rad, la = 41.46 * rad, y = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H);
  return out.set(-Math.cos(dec) * Math.sin(H), y, -(Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(H))).normalize();
}
export class Sky {
  readonly dome: THREE.Mesh; readonly light = new THREE.DirectionalLight(0xffffff, 1); readonly probe = new THREE.LightProbe(); exposure = 1; haze = 1 / 5200;
  constructor() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: G as any,
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: HEAD + `varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float m=dot(d,uSun); c+=uSunCol*9.*smoothstep(.99994,.99998,m);
        if(d.y>.004){ vec2 p=d.xz/(d.y+.09); vec2 w=vec2(uTime*.0035,uTime*.0012); float n=fbm(p*1.15+w)+.22*fbm(p*5.+w*2.)-.11; float k=smoothstep(1.-uCloud-.14,1.-uCloud+.26,n+.13); float lit=fbm((p+uSun.xz*.16)*1.15+w); float sh=clamp(.5+(n-lit)*2.4,0.,1.); vec3 cc=mix(uHor*.62+uZen*.32,uHor*.55+uSunCol*.2,sh)+uGlow*.35*pow(max(m,0.),12.); float wisp=smoothstep(.46,.9,fbm(vec2(p.x*.6,p.y*2.4)+w+20.))*.3; c=mix(c,uHor*.6+uSunCol*.13,wisp*smoothstep(.02,.3,d.y)); c=mix(c,cc,k*smoothstep(.015,.16,d.y)*.93); }
        gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); this.dome.frustumCulled = false; this.dome.renderOrder = 10;
  }
  set(day: number, hour: number) {
    const s = sunAt(day, hour, G.uSun.value), e = Math.asin(s.y) * 180 / Math.PI; let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < e) i++;
    const a = KEYS[i - 1], b = KEYS[i], t = clamp((e - a[0]) / (b[0] - a[0]), 0, 1), mix = (o: THREE.Color, k: 1 | 2 | 3 | 4) => o.copy(a[k]).lerp(b[k], t);
    mix(G.uZen.value, 1); mix(G.uHor.value, 2); mix(G.uGlow.value, 3); mix(G.uSunCol.value, 4); this.haze = 1 / lerp(3800, 7800, smooth(-2, 30, e)); G.uHaze.value = this.haze;
    this.light.color.copy(G.uSunCol.value); this.light.intensity = 1; this.exposure = lerp(1.9, .82, smooth(-6, 16, e)); this.ambient();
    if (s.y < .02) { s.y = .02; s.normalize(); } // after sunset the last light still comes from low in the west
  }
  /** Ambient light: the sky projected onto spherical harmonics, with sunlight bounced off the ground. */
  private ambient() {
    const sh = this.probe.sh; sh.zero(); const N = 400, d = new THREE.Vector3(), c = new THREE.Color(), basis = new Array(9).fill(0), S = G.uSun.value, bounce = new THREE.Color(.17, .18, .1), g = G.uSunCol.value.clone().multiplyScalar(Math.max(S.y, .03) * .32).add(G.uHor.value.clone().multiplyScalar(.8)).multiply(bounce);
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), p = i * 2.399963; d.set(Math.cos(p) * r, y, Math.sin(p) * r); if (y > 0) { c.copy(G.uHor.value).lerp(G.uZen.value, y ** .42).lerp(new THREE.Color(.62, .66, .7).multiplyScalar(G.uSunCol.value.g * .26), .42); const m = Math.max(d.dot(S), 0); c.add(G.uGlow.value.clone().multiplyScalar(.16 * m ** 5)); } else c.copy(g);
      THREE.SphericalHarmonics3.getBasisAt(d, basis); for (let k = 0; k < 9; k++) { sh.coefficients[k].x += c.r * basis[k] * 4 * Math.PI / N; sh.coefficients[k].y += c.g * basis[k] * 4 * Math.PI / N; sh.coefficients[k].z += c.b * basis[k] * 4 * Math.PI / N; } }
    this.probe.intensity = 1.15; G.uAmb.value.copy(G.uHor.value).lerp(G.uZen.value, .5);
  }
}
/** What the plants and fields look like on a given day of the year, for northeast Indiana and northwest Ohio. */
export function season(day: number) {
  G.uLeaf.value = smooth(108, 138, day) * (1 - smooth(293, 316, day)); G.uFresh.value = 1 - smooth(135, 175, day); G.uTurn.value = smooth(268, 295, day);
  G.uGreen.value = smooth(82, 115, day) * (1 - .75 * smooth(290, 330, day)); G.uSnow.value = Math.max(smooth(346, 362, day), 1 - smooth(38, 62, day)) * .82;
  G.uWheat.value = .16 * smooth(275, 300, day) + (day < 200 ? .16 + .84 * smooth(92, 150, day) : 0) * (1 - smooth(192, 198, day)); G.uGold.value = smooth(158, 180, day);
  G.uCorn.value = smooth(138, 200, day) * (1 - smooth(284, 292, day)); G.uSoy.value = smooth(148, 212, day) * (1 - smooth(272, 280, day)); G.uRipe.value = smooth(248, 270, day);
}
