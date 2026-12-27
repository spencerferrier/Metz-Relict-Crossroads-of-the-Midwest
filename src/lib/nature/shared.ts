// From Fish Creek through time (Watersheds-3D, fish-creek/web/src/shared.ts, MIT). Changed for Metz: the haze closes in before the drawn land ends at 2,300 m, and it is tone mapped, since the walk draws straight to the screen.
import * as THREE from 'three';

/** Scene axes: x east, z south, y up, all in metres. Heights are stored in real metres and exaggerated only in shaders. */
export const H0 = 248;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Uniforms every material shares, so one change moves the whole scene. */
export const G = {
  uEx: { value: 1 }, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() },
  uHaze: { value: 1 / 5200 }, uCloud: { value: .34 },
  uLeaf: { value: 1 }, uTurn: { value: 0 }, uGreen: { value: 1 }, uSnow: { value: 0 }, uCorn: { value: .2 }, uSoy: { value: .1 }, uRipe: { value: 0 }, uFresh: { value: 1 },
  uWheat: { value: .9 }, uGold: { value: .3 },             // winter wheat: height, and how ripe it is
  uCut: { value: .05 },                                     // alpha cut: low when edges are multisampled, half when they are not
};
export const HEAD = /* glsl */`
uniform float uEx, uTime, uHaze, uCloud, uLeaf, uTurn, uGreen, uSnow, uCorn, uSoy, uRipe, uFresh, uWheat, uGold, uCut; uniform vec3 uCam, uSun, uSunCol, uZen, uHor, uGlow, uAmb;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 skyBase(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(y,.42)); float m=max(dot(d,uSun),0.); return c+uGlow*(.16*pow(m,5.)+.5*pow(m,40.)+1.6*pow(m,350.)); }
`;
/** Haze replaces three.js fog for every material: it takes its colour from the sky in that direction. */
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogPos;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogPos = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFogPos;\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { float fd=length(vFogPos); vec3 wd=(vec4(vFogPos/max(fd,1e-3),0.)*viewMatrix).xyz; float f=1.-exp(-pow(fd*uHaze,3.)); vec3 hd=normalize(vec3(wd.x,0.,wd.z)); vec3 hz=skyBase(hd);
#ifdef TONE_MAPPING
 hz=toneMapping(hz);
#endif
 hz=linearToOutputTexel(vec4(hz,1.)).rgb; gl_FragColor.rgb=mix(gl_FragColor.rgb,hz,f); }
#endif`;

type Sh = { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> };
/** Add shared uniforms and shader edits to a three.js material. */
export function patch<T extends THREE.Material>(m: T, key: string, own: Record<string, THREE.IUniform>, edit: (s: Sh) => void): T {
  (m as any).fog = true;
  m.onBeforeCompile = (s: any) => {
    Object.assign(s.uniforms, G, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD);
    edit(s);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/** Leaf and grass lighting: light wraps round and shines through from behind. */
export const LEAFLIGHT = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  'float rawNL = dot( geometryNormal, directLight.direction ); float back = pow( saturate( dot( -geometryViewDir, directLight.direction ) ), 4. ); float dotNL = saturate( rawNL * .72 + .28 ) + saturate( -rawNL ) * .22 + back * .55;');

export interface Quality { name: string; ratio: number; msaa: number; shadow: number; grass: number; near: number; mid: number; ssr: number; fine: number; packs: number; frames: number; woods: number }
export const LEVELS: Quality[] = [
  { name: 'Low', ratio: .75, msaa: 0, shadow: 1024, grass: .3, near: 16, mid: 105, ssr: 0, fine: 2, packs: 5, frames: 1, woods: 1300 },
  { name: 'Medium', ratio: 1, msaa: 2, shadow: 1024, grass: .55, near: 26, mid: 105, ssr: 12, fine: 2, packs: 7, frames: 1, woods: 1700 },
  { name: 'High', ratio: 1.5, msaa: 4, shadow: 2048, grass: 1, near: 38, mid: 150, ssr: 22, fine: 1, packs: 10, frames: 3, woods: 2400 },
  { name: 'Ultra', ratio: 2, msaa: 4, shadow: 4096, grass: 1.5, near: 55, mid: 210, ssr: 36, fine: 1, packs: 14, frames: 3, woods: 3200 },
];
