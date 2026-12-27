// Plate levels that pull back from the crossroads: the hinterland (on the lidar, relief exaggerated)
// and the county (drawn flat). Built from src/cases/metz/geo/hinterland.json and county.json
// (scripts/build-levels.py). Each feature carries spans [from, to, state], as on the crossroads plate.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { COLORS } from './lib/parts.js';

export function stateAt(spans, year) {
  for (const [a, b, s] of spans) if (year >= a && year < b) return s;
  const last = spans[spans.length - 1];
  return year >= last[1] ? 'after' : 'before';
}

const LINE = {
  stream: { color: 0x6f97ad, width: 1.8 },
  local: { color: 0x8d8a84, width: 1.1 },
  state: { color: 0x5a5a5d, width: 1.8 },
  us20: { color: 0x2a2a2c, width: 2.8 },
  interstate: { color: 0x2a2a2c, width: 3.2 },
  toll: { color: 0x2a2a2c, width: 3.2 },
  township: { color: 0x2a2a2c, width: 1.1, dashed: true, dash: 1, gap: 1 },
  rail: { color: 0x3a3a3c, width: 2.0, dashed: true, dash: 1, gap: 0.6 },
  oldgrade: { color: 0x8b5e0e, width: 1.6, dashed: true, dash: 0.5, gap: 0.7 },
  proposed: { color: 0x8b5e0e, width: 2.0, dashed: true, dash: 1.4, gap: 1.2 },
};

// kind: 'hinterland' (relief, ve) or 'county' (flat, extruded outline)
// over: the hinterland's lines and places laid over the village scene's own land, moved into its coordinates
const AIR = { stream: [0xa4d8f5, 2.6], local: [0xe9e2d3, 1.1], state: [0xe9e2d3, 2], us20: [0xffdf87, 3.2, 1], interstate: [0xffffff, 4, 1], toll: [0xffffff, 4, 1], township: [0xffffff, 1.2], rail: [0x1d1d1f, 2.6], oldgrade: [0xffb95e, 2.2], proposed: [0xffb95e, 2] };
function lay(geo, { grid: [A, B], half }) {
  const mv = ([x, z]) => [A[0] * x + A[1] * z + A[2], B[0] * x + B[1] * z + B[2]], ok = ([x, z]) => Math.abs(x) <= half && Math.abs(z) <= half, lines = [];
  for (const l of geo.lines) {
    let run = [];
    const pts = l.pts.map(mv).flatMap((b, i, A) => { if (!i) return [b]; const a = A[i - 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]); });
    for (const p of [...pts, null]) { if (p && ok(p)) run.push(p); else { if (run.length > 1) lines.push({ ...l, pts: run }); run = []; } }
  }
  const edge = (p) => mv(p).map((v) => Math.max(-half, Math.min(half, v)));
  return { ...geo, lines, areas: geo.areas.map((a) => ({ ...a, ring: a.ring.map(mv) })).filter((a) => a.ring.every(ok)), sites: geo.sites.map((s) => ({ ...s, at: edge(s.at), beyond: !ok(mv(s.at)) })), labels: geo.labels.map((l) => ({ ...l, at: mv(l.at) })).filter((l) => ok(l.at)), corner: geo.corner && mv(geo.corner) };
}

export function buildLinePlate(geo, { kind, over, lineMats }) {
  if (over) {   // the village streets are left to the scene, which has them year by year
    geo = lay(geo, over); const [cx, cz] = geo.corner;
    geo.lines = geo.lines.filter((l) => l.cls !== 'local' || !l.pts.every(([x, z]) => Math.hypot(x - cx, z - cz) < 330));
  }
  const g = new THREE.Group();
  const W = geo.frame.size;
  const scale = W / 520;              // line dash and marker sizes relative to the crossroads plate
  let hAt = () => 0;
  if (over) hAt = over.hAt; else {
    for (const ring of geo.outline) {
      const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
      const top = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshLambertMaterial({ color: COLORS.ground }));
      top.rotation.x = -Math.PI / 2; top.receiveShadow = true;
      const shapeB = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)));
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeB, { depth: 18 * scale, bevelEnabled: false }), [new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshLambertMaterial({ color: COLORS.plinth, side: THREE.DoubleSide })]);
      body.rotation.x = Math.PI / 2; body.position.y = -0.5;
      g.add(top, body);
    }
  }
  const lift = kind === 'hinterland' ? 2.5 : 3;
  // lines grouped by class and span so each group can be switched as one
  const groups = new Map();
  for (const l of geo.lines) {
    const key = l.cls + '|' + JSON.stringify(l.spans);
    if (!groups.has(key)) groups.set(key, { cls: l.cls, spans: l.spans, segs: [] });
    const s = groups.get(key).segs;
    for (let k = 0; k < l.pts.length - 1; k++) {
      const [a, b] = [l.pts[k], l.pts[k + 1]];
      const n = kind === 'hinterland' ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25)) : 1;
      for (let i = 0; i < n; i++) {
        const x0 = a[0] + (b[0] - a[0]) * i / n, z0 = a[1] + (b[1] - a[1]) * i / n, x1 = a[0] + (b[0] - a[0]) * (i + 1) / n, z1 = a[1] + (b[1] - a[1]) * (i + 1) / n;
        s.push(x0, hAt(x0, z0) + lift, z0, x1, hAt(x1, z1) + lift, z1);
      }
    }
  }
  const feats = [];
  for (const grp of groups.values()) {
    const st = { ...(LINE[grp.cls] || LINE.local) }, A = over && (AIR[grp.cls] || AIR.local);
    if (A) [st.color, st.width] = A;
    const mat = new LineMaterial({ color: st.color, linewidth: st.width, dashed: !!st.dashed, dashSize: (st.dash || 1) * 14 * scale, gapSize: (st.gap || 1) * 10 * scale, transparent: true });
    lineMats.push(mat);
    const ls = new LineSegments2(new LineSegmentsGeometry().setPositions(grp.segs), mat);
    if (st.dashed) ls.computeLineDistances();
    g.add(ls);
    feats.push({ obj: ls, spans: grp.spans, mats: [mat] });
    if (over) {   // over the trees, with a dark edge on the highways
      mat.depthTest = false; ls.renderOrder = A[2] ? 8 : 6;
      if (A[2]) { const m2 = mat.clone(); m2.color.setHex(0x1d1d1f); m2.linewidth = A[1] + 2.4; lineMats.push(m2); const l2 = new LineSegments2(ls.geometry, m2); l2.renderOrder = 7; g.add(l2); feats.push({ obj: l2, spans: grp.spans, mats: [m2] }); }
    }
  }
  for (const a of geo.areas) {
    const shape = new THREE.Shape(a.ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshLambertMaterial({ color: COLORS.water, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2;
    const y = kind === 'hinterland' ? Math.min(...a.ring.map(([x, z]) => hAt(x, z))) + 0.8 : 1.5;
    m.position.y = y;
    g.add(m);
    feats.push({ obj: m, spans: a.spans, mats: [m.material] });
  }
  // sites: a stem and a cap, sized to read at the plate's scale
  const pickables = [];
  const sites = geo.sites.map((s) => {
    const big = s.kind === 'seat' || s.kind === 'metz' || s.kind === 'village';
    const r = (big ? 9 : 6) * scale, h = (big ? 26 : 18) * scale;
    const y = hAt(s.at[0], s.at[1]);
    const grp = new THREE.Group();
    const cap = new THREE.Mesh(s.kind === 'church' ? new THREE.ConeGeometry(r, r * 2.2, 4) : s.kind === 'mill' ? new THREE.BoxGeometry(r * 1.6, r * 1.6, r * 1.6) : new THREE.CylinderGeometry(r, r, r * 0.9, 20), new THREE.MeshLambertMaterial({ color: s.kind === 'metz' || s.kind === 'village' ? 0xe5683c : 0xece9e2 }));
    cap.position.y = h;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, h, 6), new THREE.MeshLambertMaterial({ color: COLORS.plinth }));
    stem.position.y = h / 2;
    grp.add(stem, cap);
    grp.position.set(s.at[0], y, s.at[1]);
    cap.userData.site = s.id; stem.userData.site = s.id;
    pickables.push(cap);
    if (over) { grp.scale.setScalar(.001); }   // the place itself is there to see, so only its name is added
    g.add(grp);
    return { ...s, obj: grp, cap, anchor: new THREE.Vector3(s.at[0], y + (over ? 12 : h + r * 2), s.at[1]) };
  });
  const labels = geo.labels.map((l) => ({ ...l, p: new THREE.Vector3(l.at[0], hAt(l.at[0], l.at[1]) + 6 * scale, l.at[1]) }));
  const corner = geo.corner ? new THREE.Vector3(geo.corner[0], hAt(...geo.corner), geo.corner[1]) : null;

  function update(year, ghost) {
    for (const f of feats) {
      const s = stateAt(f.spans, year);
      const op = s === 'solid' ? 1 : s === 'probable' ? 0.55 : s === 'unknown' ? 0.4 : (s === 'after' && ghost) ? 0.15 : 0;
      f.obj.visible = op > 0;
      for (const m of f.mats) { m.opacity = op; m.transparent = op < 1; }
    }
    for (const s of sites) {
      const st = stateAt(s.spans, year);
      const show = st === 'solid' || st === 'probable' || st === 'unknown' || (st === 'after' && ghost);
      s.obj.visible = show;
      s.live = show;
      const op = st === 'solid' ? 1 : st === 'probable' ? 0.55 : st === 'unknown' ? 0.35 : 0.18;
      s.obj.traverse((o) => { if (o.material) { o.material.transparent = op < 1; o.material.opacity = op; o.material.depthWrite = op >= 1; } });
    }
  }
  return { group: g, size: W, sites, labels, pickables, update, corner, hAt, scale };
}
