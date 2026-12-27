// Metz Interactive, Session 2: the crossroads plate in time.
// One true-scale model of the village on the 2017 LiDAR (no vertical exaggeration), with every
// street, lot and building drawn from src/cases/metz/geo/town.json (scripts/build-town.py).
// A year control raises and removes features by their spans; the six renderings are six years.
// How a feature is drawn follows its evidence at that year (STF honest-drawing rules):
//   solid -> solid; probable -> pale ghost; unknown -> dashed wireframe; gone -> faint, only with the toggle.
// All wording comes from the text files (src/text, src/cases/metz/text); none is held here.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { loadJSON, loadCase } from './lib/text.js';
import { terrainModel } from './lib/terrain.js';
import { COLORS } from './lib/parts.js';
import { buildLinePlate } from './levels.js';
import { schoolParts, toPlate } from './lib/school-shape.js';
import { bars, panels, place, POST } from './lib/backstop.js';

const FT = 0.3048;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TOKEN_CLASS = { E: 'in', W: 'in', M: 'in', L: 'in', K: 'in', D: '', R: 'money', C: 'out' };

// ---------- state at a year ----------
function stateAt(spans, year) {
  for (const [a, b, s] of spans) if (year >= a && year < b) return s;
  const last = spans[spans.length - 1];
  return year >= last[1] ? 'after' : 'before';
}

// ---------- materials ----------
const M = {
  solid: () => new THREE.MeshLambertMaterial({ color: 0xece9e2 }),
  probable: () => new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a8a8a, transparent: true, opacity: 0.66, depthWrite: false }),
  unknown: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }),
  gone: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false }),
};
const EDGE = { solid: [0x3a3a3c, 1, 1.2], probable: [0x8e8e8e, 0.85, 1], unknown: [0x3a3a3c, 0.95, 1.3], gone: [0x9d978c, 0.6, 1] };

async function main() {
  const { data, text } = await loadCase('metz');
  const T = text.town, U = T.ui;
  const geo = await loadJSON('./cases/metz/geo/town.json');
  const W = geo.frame.size_ft * FT, D = W;
  const NOWY = 2026;
  const printView = new URLSearchParams(location.search).has('print');

  // ---------- static text ----------
  $('eyebrow').textContent = T.eyebrow;
  $('title').textContent = T.title;
  document.title = T.title;
  $('yearlab').textContent = U.year;
  $('ghostlab').textContent = U.ghost;
  $('reset').textContent = U.reset;
  $('walklink').textContent = U.walkLink;
  $('compassN').textContent = U.north;
  $('aboutsum').textContent = U.about;
  $('framing').textContent = T.framing;
  $('refs').innerHTML = T.references.map((id) => text.references.find((r) => r.id === id)).filter(Boolean).map((r) => `<p>${r.text}</p>`).join('');
  $('credit').textContent = text.credit;
  $('cardlink').textContent = U.cutaway;
  $('cardclose').setAttribute('aria-label', U.close);

  // ---------- renderer, scene ----------
  const stage = $('stage'), canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 1600, 3200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d5cc, 1.75));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-260, 420, 150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 1200 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ color: COLORS.sky }));
  table.rotation.x = -Math.PI / 2; table.position.y = -18.2;
  scene.add(table);

  // ---------- terrain and plinth ----------
  const g = new THREE.Group();
  scene.add(g);
  const { terrain, skirt, hAt } = terrainModel(geo.dem, W, D, 1);
  g.add(terrain, skirt);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W, 18, D), new THREE.MeshLambertMaterial({ color: COLORS.plinth }));
  plinth.position.y = -9; plinth.receiveShadow = true;
  g.add(plinth);
  const rot = Math.atan2(geo.transform.b, geo.transform.a);

  // ---------- draped flats and lines ----------
  const drapeRect = (ring, color, lift) => {
    const [p0, p1, p2, p3] = ring;
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), wid = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
    const nu = Math.max(1, Math.ceil(len / 4)), nv = Math.max(1, Math.ceil(wid / 4));
    const pos = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const x = (1 - u) * (1 - v) * p0[0] + u * (1 - v) * p1[0] + u * v * p2[0] + (1 - u) * v * p3[0];
      const z = (1 - u) * (1 - v) * p0[1] + u * (1 - v) * p1[1] + u * v * p2[1] + (1 - u) * v * p3[1];
      pos.push(x, hAt(x, z) + lift, z);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setIndex(idx); gm.computeVertexNormals();
    const m = new THREE.Mesh(gm, new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 1, polygonOffset: true, polygonOffsetFactor: -1 - lift, polygonOffsetUnits: -1 }));
    m.receiveShadow = true;
    return m;
  };
  const lineMats = [];
  const drapeSegs = (polys, color, width, lift, dashed = false) => {
    const s = [];
    for (const pts of polys) for (let k = 0; k < pts.length - 1; k++) {
      const [a, b] = [pts[k], pts[k + 1]];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
        s.push(x0, hAt(x0, z0) + lift, z0, x1, hAt(x1, z1) + lift, z1);
      }
    }
    const mat = new LineMaterial({ color, linewidth: width, dashed, dashSize: 4, gapSize: 3, transparent: true, opacity: 1 });
    lineMats.push(mat);
    const ls = new LineSegments2(new LineSegmentsGeometry().setPositions(s), mat);
    if (dashed) ls.computeLineDistances();
    return ls;
  };
  const STYLE = {
    street: (gm) => gm.map((r) => drapeRect(r, COLORS.graded, 0.12)),
    alley: (gm) => gm.map((r) => drapeRect(r, 0xcac3b7, 0.1)),
    block: (gm) => [...gm.map((r) => drapeRect(r, 0xd9d6cf, 0.06)), drapeSegs(gm, 0x6c6a66, 1.3, 0.3)],
    lotline: (gm) => [drapeSegs(gm, 0x8d8a84, 0.8, 0.3)],
    tract: (gm) => [drapeSegs(gm, 0x7d7a74, 1.0, 0.3, true)],
    survey: (gm) => [drapeSegs(gm, 0x2a2a2c, 1.4, 0.4, true)],
  };
  const layers = geo.layers.map((L) => {
    const grp = new THREE.Group();
    for (const o of STYLE[L.kind](L.geom)) grp.add(o);
    g.add(grp);
    return { ...L, grp };
  });
  const setLayerLook = (L, look) => {
    L.grp.visible = look > 0;
    L.grp.traverse((o) => { if (o.material) { o.material.opacity = look; o.material.transparent = look < 1; o.material.depthWrite = look >= 1; } });
  };

  // ---------- buildings ----------
  const pickables = [];
  const minUnder = (pts) => Math.min(...pts.map(([x, z]) => hAt(x, z)));
  const gableGeom = (w, l, eave, ridge) => {
    const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, eave], [0, ridge], [-w / 2, eave]].map(([a, b]) => new THREE.Vector2(a, b)));
    const gm = new THREE.ExtrudeGeometry(shape, { depth: l, bevelEnabled: false });
    gm.translate(0, 0, -l / 2);
    return gm;
  };
  // gambrel: steep lower slopes, shallow upper slopes, extruded like the gable
  const gambrelGeom = (w, l, eave, ridge) => {
    const k = eave + (ridge - eave) * 0.68;
    const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, eave], [w * 0.3, k], [0, ridge], [-w * 0.3, k], [-w / 2, eave]].map(([a, b]) => new THREE.Vector2(a, b)));
    const gm = new THREE.ExtrudeGeometry(shape, { depth: l, bevelEnabled: false });
    gm.translate(0, 0, -l / 2);
    return gm;
  };
  // hip: walls to the eave, four roof planes meeting on a short ridge along local z
  const hipGeoms = (w, l, eave, ridge) => {
    const walls = new THREE.BoxGeometry(w, eave, l); walls.translate(0, eave / 2, 0);
    const r = Math.max(0, l / 2 - w / 2), x = w / 2, z = l / 2;
    const v = [-x, eave, -z, x, eave, -z, x, eave, z, -x, eave, z, 0, ridge, -r, 0, ridge, r];
    const idx = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0];
    const roofG = new THREE.BufferGeometry();
    roofG.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    roofG.setIndex(idx); roofG.computeVertexNormals();
    return [walls, roofG];
  };
  // the school kept its first form until its roof was replaced, first seen in the 1990s, so it is drawn as two buildings in turn
  const cutSpans = (sp, a, z) => sp.map(([f, t, s]) => [Math.max(f, a), Math.min(t, z), s]).filter(([f, t]) => f < t);
  const inTurn = geo.buildings.flatMap((b) => (b.id === 'M40' ? [{ ...b, old: true, all: b.spans, spans: cutSpans(b.spans, 0, 1994) }, { ...b, all: b.spans, spans: cutSpans(b.spans, 1994, 3000) }] : [b]));
  const buildings = inTurn.map((b) => {
    const grp = new THREE.Group();
    const parts = [];
    let base = 0, top = 0;
    if (b.at) {
      const [w, l, eave, ridge] = b.form.map((v) => v * FT);
      const ang = rot + (b.turn || 0), ca = Math.cos(ang), sa = Math.sin(ang);
      const [x, z] = b.at;
      base = minUnder([[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].map(([dx, dz]) => [x + dx * ca + dz * sa, z - dx * sa + dz * ca]));
      const gm = gableGeom(w, l, eave, ridge);
      gm.rotateY(ang); gm.translate(x, base, z);
      parts.push(gm); top = base + ridge;
      if (b.stack) {
        const h = b.stack * FT, off = 18 * FT;
        const cg = new THREE.CylinderGeometry(0.35, 0.45, h, 10);
        cg.translate(x + off * Math.cos(rot), hAt(x, z) + h / 2, z - off * Math.sin(rot));
        parts.push(cg);
      }
    } else {
      const ring = b.ring.slice(0, -1);
      base = minUnder(ring);
      const h = b.h * FT;
      const { c, w, l, ang } = b.obb;   // w along ang (counterclockwise from east), l across
      if (b.old) {
        const at = toPlate(b.obb);
        for (const q of schoolParts(0).filter((o) => o.mass)) {
          const gm = new THREE.ExtrudeGeometry(new THREE.Shape(q.pts.map(([a, z]) => new THREE.Vector2(a, z))), { depth: q.c1 - q.c0, bevelEnabled: false }), P = gm.attributes.position;
          for (let i = 0; i < P.count; i++) { const a = P.getX(i), k = P.getZ(i) + q.c0, w = q.axis === 'x' ? at(k, a, P.getY(i)) : at(a, k, P.getY(i)); P.setXYZ(i, w[0], base + w[1], w[2]); }
          if (q.axis === 'x') { const n = gm.attributes.position.array; for (let i = 0; i < n.length; i += 9) for (let j = 0; j < 3; j++) { const t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; } }
          gm.computeVertexNormals(); parts.push(gm);
        }
        top = base + 33 * FT;
      } else if (b.roof === 'tower') {
        // the 1901 steeple and entry at the church's southeast corner (church history, 1993). The flat belfry roof is about 47 ft up,
        // measured in the 2017 lidar; the spire's tip, about 65 ft, is estimated from a street photograph. The tower stands at the east end of the entry.
        const [ex, ez] = c, L = Math.max(w, l), S = Math.min(w, l), tx = ex + L / 2 - 5 * FT, tz = ez;
        const box = (bw, y0, y1) => { const q = new THREE.BoxGeometry(bw * FT, (y1 - y0) * FT, bw * FT); q.translate(tx, base + (y0 + y1) / 2 * FT, tz); parts.push(q); };
        const eg = new THREE.BoxGeometry(L, 14 * FT, S); eg.translate(ex, base + 7 * FT, ez); parts.push(eg);
        box(10.4, 0, 25); box(11.4, 25, 25.6); box(9.9, 25.6, 35); box(11.6, 35, 35.7); box(9.3, 35.7, 46); box(12.6, 46, 47);
        const sg = new THREE.ConeGeometry(3.9 * FT, 18 * FT, 8); sg.rotateY(Math.PI / 8); sg.translate(tx, base + 56 * FT, tz); parts.push(sg);
        top = base + 65 * FT;
      } else if (b.roof === 'backstop') {
        // pipe and a coarse lattice for the chain link, in one mesh
        const at = place(b.obb), pos = [], lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
        const rod = (p, q, r) => { const a = new THREE.Vector3(...at(p)), c = new THREE.Vector3(...at(q)), n = a.distanceTo(c), gm = new THREE.BoxGeometry(r, n, r).toNonIndexed(); gm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize())); gm.translate((a.x + c.x) / 2, base + (a.y + c.y) / 2, (a.z + c.z) / 2); pos.push(...gm.attributes.position.array); };
        for (const [p, q] of bars) rod(p, q, POST * 1.6);
        for (const [p, q, r, s] of panels) for (let i = 1; i < 6; i++) { rod(lerp(p, q, i / 6), lerp(s, r, i / 6), 0.05); rod(lerp(p, s, i / 6), lerp(q, r, i / 6), 0.05); }
        const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.computeVertexNormals(); parts.push(gm); top = base + 17 * FT;
      } else if (b.roof === 'flat') {
        const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
        const gm = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
        gm.rotateX(-Math.PI / 2); gm.translate(0, base, 0);
        parts.push(gm); top = base + h;
      } else {
        const church = b.roof === 'church';
        const long = Math.max(w, l), short = Math.min(w, l);
        const eave = church ? 18 * FT : Math.max(8 * FT, h - 8 * FT), ridge = church ? 34 * FT : h;
        const hip = b.roof === 'hip';
        const eaveH = hip ? h : eave, ridgeH = hip ? h + 7 * FT : ridge;
        const gms = hip ? hipGeoms(short, long, eaveH, ridgeH) : [(b.roof === 'gambrel' ? gambrelGeom : gableGeom)(short, long, eaveH, ridgeH)];
        // ridge along the long side: the roof's ridge runs along local z
        const ridgeAng = w >= l ? ang : ang + Math.PI / 2;   // direction of the long side, CCW from east (x east, z south)
        for (const gm of gms) {
          gm.rotateY(ridgeAng - Math.PI / 2 + Math.PI);  // local z -> long direction
          gm.translate(c[0], base, c[1]);
          parts.push(gm);
        }
        top = base + ridgeH;
      }
    }
    const meshes = parts.map((gm) => {
      const m = new THREE.Mesh(gm, M.solid());
      m.castShadow = true; m.receiveShadow = true; m.userData.bid = b.id; m.userData.grp = grp;
      pickables.push(m);
      const eg = new THREE.EdgesGeometry(gm, 20);
      const solidE = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x3a3a3c, transparent: true }));
      const dashE = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(eg), new LineMaterial({ color: 0x3a3a3c, linewidth: 1.3, dashed: true, dashSize: 1.4, gapSize: 1.0, transparent: true }));
      dashE.computeLineDistances();
      lineMats.push(dashE.material);
      grp.add(m, solidE, dashE);
      return { m, solidE, dashE };
    });
    if (b.roof === 'backstop') {   // a wire fence is hard to tap, so an unseen box answers for it
      const m = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.set(b.obb.c[0], base + 3, b.obb.c[1]); m.userData = { bid: b.id, grp }; pickables.push(m); grp.add(m);
    }
    // rise and fall from the building's base
    grp.position.y = base; grp.children.forEach((o) => { o.position.y -= base; });
    g.add(grp);
    const cx = b.at ? b.at[0] : b.obb.c[0], cz = b.at ? b.at[1] : b.obb.c[1];
    return Object.assign(grp.userData, { ...b, grp, meshes, look: null, k: 0, target: 0, anchor: new THREE.Vector3(cx, top + 2, cz) });
  });
  const byId = Object.fromEntries(buildings.map((b) => [b.id, b]));
  const setBuildingLook = (b, look) => {
    if (b.look === look) return;
    b.look = look;
    if (!look) return;
    const [ec, eo] = EDGE[look];
    for (const p of b.meshes) {
      p.m.material.dispose(); p.m.material = M[look]();
      p.m.castShadow = look === 'solid';
      p.solidE.visible = look !== 'unknown';
      p.solidE.material.color.setHex(ec); p.solidE.material.opacity = eo;
      p.dashE.visible = look === 'unknown';
      p.m.renderOrder = look === 'solid' ? 0 : 2;
    }
  };

  // ---------- labels and edge chips ----------
  const labelsEl = $('labels');
  const corner = new THREE.Vector3(geo.corner[0], hAt(...geo.corner), geo.corner[1]);
  const LB = [];
  const addLabel = (txt, p, cls, when, lvl = 'place') => {
    const el = document.createElement('div');
    el.className = 'lb ' + cls; el.textContent = txt;
    labelsEl.appendChild(el);
    LB.push({ el, p, when, lvl });
  };
  const layerById = Object.fromEntries(layers.map((L) => [L.id, L]));
  const at3 = (p, dy = 1) => new THREE.Vector3(p[0], hAt(p[0], p[1]) + dy, p[1]);
  const LBL = geo.labels;
  const streetLabel = (key, layerId, cls) => {
    const L = layerById[layerId];
    // the street keeps its name after today's road lines replace the platted width
    const on = (y) => y >= L.spans[0][0] && (!L.gone || stateAt(L.spans, y) === 'solid');
    addLabel(T.layers[key], at3(LBL[key]), cls, (y) => on(y) && !(T.layersToday[key] && y >= 1994));
    if (T.layersToday[key]) addLabel(T.layersToday[key], at3(LBL[key]), cls, (y) => y >= 1994 && on(y));
  };
  streetLabel('main', 'main', 'st'); streetLabel('ns', 'ns_north', 'st'); streetLabel('washington', 'washington_e', 'st');
  streetLabel('mill', 'mill', 'st');
  addLabel(T.layers.water, at3(LBL.water), 'st', (y) => y < 1994 && stateAt(layerById.water.spans, y) === 'solid');
  for (const k of ['original', 'goodale', 'ferrier', 'barcalow']) addLabel(T.layers[k], at3(LBL[k], 2), 'add', (y) => y < 1994 && stateAt(layerById['blocks_' + k].spans, y) === 'solid');
  addLabel(T.layers.york, at3([corner.x - 62, corner.z - 15]), 'tw', () => true);
  addLabel(T.layers.richland, at3([corner.x - 62, corner.z + 15]), 'tw', () => true);

  // shop names on Main Street, in the years a record names them; they come after the streets, so they give way where they would touch
  for (const s of T.shops) {
    const b = buildings.find((q) => q.id === s.b), c = b.at || b.obb.c;
    addLabel(s.name, at3(c, (b.h || b.form[3]) * 0.3048 + 1.5), 'shop', (y) => y >= s.from && y <= s.to);
  }

  const chips = geo.arrows.map((a) => {
    const el = document.createElement('button');
    el.className = 'chip'; el.type = 'button';
    el.textContent = T.arrows[a.id].chip;
    labelsEl.appendChild(el);
    el.addEventListener('click', (ev) => { ev.stopPropagation(); openCard({ arrow: a.id }); });
    // where the direction from the corner meets the plate edge (local dir: E, N)
    const dx = a.dir[0], dz = -a.dir[1];
    const lim = W / 2 - 22;
    const tx = dx ? ((dx > 0 ? lim : -lim) - corner.x) / dx : Infinity, tz = dz ? ((dz > 0 ? lim : -lim) - corner.z) / dz : Infinity;
    const t = Math.min(Math.abs(tx), Math.abs(tz));
    const p = new THREE.Vector3(corner.x + dx * t, 0, corner.z + dz * t);
    p.y = hAt(p.x, p.z) + 4;
    return { ...a, el, p };
  });
  // chips that share an edge point stack apart on screen
  const chipGroups = {};
  // the way into the school cutaway sits over the school itself, from the year it was built
  const schoolB = buildings.find((b) => b.id === 'M40');
  if (schoolB) {
    const el = document.createElement('button');
    el.className = 'chip inside'; el.type = 'button'; el.textContent = U.cutawayChip;
    labelsEl.appendChild(el);
    el.addEventListener('click', (ev) => { ev.stopPropagation(); openSchool(); });
    const xs = schoolB.ring.map((p) => p[0]), zs = schoolB.ring.map((p) => p[1]), mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
    const p = new THREE.Vector3(mid(xs), hAt(mid(xs), mid(zs)) + 11, mid(zs));
    chipGroups.school = [{ id: 'school', el, p, spans: schoolB.all, over: true }];
  }
  chips.forEach((c) => { const k = c.p.x.toFixed(0) + ',' + c.p.z.toFixed(0); (chipGroups[k] ||= []).push(c); });

  // ---------- plate levels: hinterland and county ----------
  const [hgeo, cgeo] = await Promise.all([loadJSON('./cases/metz/geo/hinterland.json'), loadJSON('./cases/metz/geo/county.json')]);
  const LV = { hinterland: buildLinePlate(hgeo, { kind: 'hinterland', ve: 4, lineMats }), county: buildLinePlate(cgeo, { kind: 'county', lineMats }) };
  for (const [k, P] of Object.entries(LV)) {
    P.group.visible = false; scene.add(P.group);
    for (const l of P.labels) addLabel(l.text, l.p, l.cls === 'water' ? 'water' : l.cls === 'twp' ? 'tw' : 'st', (y) => !l.spans || stateAt(l.spans, y) === 'solid', k);
    for (const st of P.sites) {
      const tt = T.sites[st.id] || T.arrows[st.id] || { name: st.name };
      const el = document.createElement('button');
      el.className = 'chip site'; el.type = 'button'; el.textContent = tt.name;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); openCard({ site: st.id, level: k }); });
      labelsEl.appendChild(el);
      st.el = el;
    }
  }
  if (cgeo.south?.length) {
    const S0 = cgeo.south[0], S1 = cgeo.south[cgeo.south.length - 1], sx = (S0[0] + S1[0]) / 2 - 6000, sz = (S0[1] + S1[1]) / 2;
    addLabel(`${T.sites.proposed.name} (${U.schematic})`, new THREE.Vector3(sx, 6 * LV.county.scale, sz - 900), 'st', (y) => y >= 1870 && y < 1890, 'county');
  }
  let level = 'place';
  const LEVEL = {
    place: { size: W, scale: 1, target: () => new THREE.Vector3(corner.x + 40, 6, corner.z - 20) },
    hinterland: { size: LV.hinterland.size, scale: LV.hinterland.scale, target: () => new THREE.Vector3(0, 30, 0) },
    county: { size: LV.county.size, scale: LV.county.scale, target: () => new THREE.Vector3(0, 0, 0) },
  };

  // ---------- camera ----------
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 9000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = THREE.MathUtils.degToRad(78); controls.minPolarAngle = THREE.MathUtils.degToRad(12);
  controls.minDistance = 120; controls.maxDistance = 2600;
  controls.screenSpacePanning = false;
  const home = { target: new THREE.Vector3(corner.x + 40, 6, corner.z - 20), az: THREE.MathUtils.degToRad(-14), el: THREE.MathUtils.degToRad(40) };
  const fitDist = () => {
    const aspect = camera.aspect, vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const S = LEVEL[level].size;
    const span = aspect < 1 ? S * (level === 'place' ? 0.74 : 0.92) : S * 0.98;
    return Math.max(span / 2 / Math.tan(hfov / 2), span * 0.78 / 2 / Math.tan(vfov / 2)) * (aspect < 1 ? 1.0 : 1.06);
  };
  const resetView = () => {
    const d = fitDist();
    home.target = LEVEL[level].target();
    controls.target.copy(home.target);
    camera.position.set(home.target.x + d * Math.cos(home.el) * Math.sin(home.az), home.target.y + d * Math.sin(home.el), home.target.z + d * Math.cos(home.el) * Math.cos(home.az));
    controls.update();
  };
  function setLevel(k) {
    level = k;
    const sc = LEVEL[k].scale;
    g.visible = k === 'place'; table.visible = k === 'place';
    for (const [kk, P] of Object.entries(LV)) P.group.visible = kk === k;
    scene.fog.near = 1600 * sc; scene.fog.far = 3200 * sc;
    camera.near = 5 * sc; camera.far = 9000 * sc; camera.updateProjectionMatrix();
    controls.minDistance = 120 * sc; controls.maxDistance = 2600 * sc;
    [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', String(T.levels[i].key === k)));
    $('levelnote').textContent = T.levels.find((l) => l.key === k).note;
    $('hint').textContent = k === 'place' ? ($('hint').dataset.place || '') : '';
    closeCard();
    resetView();
  }
  T.levels.forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = l.button;
    b.addEventListener('click', () => setLevel(l.key));
    $('levels').appendChild(b);
  });
  $('reset').addEventListener('click', resetView);

  // ---------- year, eras, ghost toggle ----------
  const eras = T.eras;
  let year = printView ? 1880 : 1880, ghost = false;
  const erasEl = $('eras');
  eras.forEach((e, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.innerHTML = `<b>${e.key}</b><span>${esc(e.button)}</span>`;
    b.addEventListener('click', () => setYear(e.year, true));
    erasEl.appendChild(b);
  });
  const slider = $('year');
  slider.max = String(NOWY);
  slider.addEventListener('input', () => setYear(+slider.value, false));
  const ticksEl = $('ticks');
  eras.forEach((e) => { const i = document.createElement('i'); i.style.left = ((e.year - 1835) / (NOWY - 1835) * 100) + '%'; ticksEl.appendChild(i); });
  $('ghost').addEventListener('change', (ev) => { ghost = ev.target.checked; apply(false); });
  const eraFor = (y) => { let k = 0; eras.forEach((e, i) => { if (y >= e.year) k = i; }); return k; };

  function renderPanel(k) {
    const e = eras[k];
    $('eranum').textContent = U.eraOf.replace('{n}', e.key) + ' · ' + e.range;
    $('eraname').textContent = e.name;
    $('caption').textContent = e.caption;
    $('lenses').innerHTML = (e.lenses || []).map(lensHTML).join('');
    const off = T.offMap[e.key] || [];
    $('offmap').innerHTML = off.length ? `<h4>${esc(U.offMap)}</h4><ul>${off.map((o) => `<li><b>${esc(o.name)}.</b> ${esc(o.note)}</li>`).join('')}</ul>` : '';
  }
  function lensHTML(L) {
    const met = L.lens === 'Sociometabolic';
    const toks = met && L.tokens ? L.tokens.map((t) => `<span class="tok ${TOKEN_CLASS[t] || ''}">${t}</span>`).join('') : '';
    const name = (U.lensNames && U.lensNames[L.lens]) || L.lens;
    const tag = [U.interp, name, U.showProps === false ? null : L.prop].filter(Boolean).map(esc).join(' · ');
    return `<div class="lens${met ? ' met' : ''}"><div class="tag">${tag}${toks}</div><p>${esc(L.body)}</p></div>`;
  }

  function apply(animate) {
    for (const P of Object.values(LV)) P.update(year, ghost);
    for (const L of layers) {
      const s = stateAt(L.spans, year);
      const look = s === 'solid' ? 1 : s === 'unknown' || s === 'probable' ? 0.4 : (s === 'after' && L.gone && ghost) ? 0.18 : 0;
      setLayerLook(L, look);
    }
    for (const b of buildings) {
      const s = stateAt(b.spans, year);
      let look = s === 'solid' || s === 'probable' || s === 'unknown' ? s : (s === 'after' && b.gone && ghost) ? 'gone' : null;
      if (look) setBuildingLook(b, look);
      b.target = look ? 1 : 0;
      if (!animate) b.k = b.target;
    }
  }
  let lastEra = -1;
  function setYear(y, fromButton) {
    year = Math.max(1835, Math.min(NOWY, Math.round(y)));
    slider.value = String(year);
    $('yearout').textContent = year;
    const k = eraFor(year);
    $('yearbig').textContent = year === NOWY ? eras[eras.length - 1].button : String(year);
    [...erasEl.children].forEach((b, i) => b.setAttribute('aria-selected', String(i === k && (fromButton || year === eras[i].year))));
    if (k !== lastEra) { renderPanel(k); lastEra = k; }
    apply(true);
    closeCard();
  }

  // ---------- cards ----------
  const card = $('card');
  function builtFor(b) {
    const R = T.builtRules;
    if (b.est) return R.est.replace('{y}', b.est);
    if (b.osm != null && !T.buildings[b.id]?.built) {
      if (b.map38) return R.map38;
      if (b.map60) return b.seen51 ? R.map60by51 : R.map60;
      if (b.seen51) return R.seen51;
      if (b.seen60) return R.seen60;
      if (b.seen94) return R.seen94;
      if (b.spans[0][0] >= 1995) return R.after94;
      return R.unknown;
    }
    return T.buildings[b.text]?.built ?? T.buildings[b.id]?.built;
  }
  function openCard({ bid, arrow, site, level: lv }) {
    let t, built, gone, now = '', link = false, mills = false;
    if (site) {
      const st = LV[lv].sites.find((x) => x.id === site);
      t = T.sites[site] || T.arrows[site] || { name: st.name };
      built = t.built; gone = t.gone; mills = t.mills || false;
      const s = stateAt(st.spans, year);
      if (s === 'unknown') now = U.unknownNow.replace('{year}', year);
      else if (s === 'after') now = U.notStanding.replace('{year}', year);
    } else if (arrow) {
      t = T.arrows[arrow]; built = t.built; gone = t.gone; mills = t.mills || false;
    } else {
      const b = byId[bid];
      t = { ...(T.buildings[b.text] || {}), ...(T.buildings[b.id] || {}) };
      built = builtFor(b);
      gone = t.gone ?? (b.osm != null ? T.builtRules.gone : undefined);
      const s = stateAt(b.all || b.spans, year);
      if (s === 'unknown') now = U.unknownNow.replace('{year}', year);
      else if (s === 'probable') now = U.probableNow.replace('{year}', year);
      else if (s === 'after') now = U.notStanding.replace('{year}', year);
      link = !!t.cutaway; mills = t.mills || false;
    }
    $('cardname').textContent = t.name;
    const rows = [[U.use, t.use], [U.built, built], [U.gone, gone]].filter(([, v]) => v);
    $('cardfields').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    $('cardnote').textContent = t.note || '';
    $('cardnow').textContent = now;
    $('cardlink').hidden = !link;
    $('cardmills').hidden = !mills; $('cardmills').dataset.plate = mills || '';
    card.hidden = false;
  }
  function closeCard() { card.hidden = true; }
  $('cardclose').addEventListener('click', closeCard);

  // tap (not drag) picks a building
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (level !== 'place') {
      const ps = LV[level].pickables.filter((m) => m.parent.visible);
      const hs = ray.intersectObjects(ps, false)[0];
      if (hs) openCard({ site: hs.object.userData.site, level }); else closeCard();
      return;
    }
    const vis = pickables.filter((m) => m.userData.grp.userData.target > 0);
    // a fat pick: try the exact hit, then a small ring around it so small houses are tappable on a phone
    let hit = ray.intersectObjects(vis, false)[0];
    if (!hit) {
      for (const [ox, oy] of [[8, 0], [-8, 0], [0, 8], [0, -8], [12, 12], [-12, -12], [12, -12], [-12, 12]]) {
        ndc.set(((e.clientX + ox - r.left) / r.width) * 2 - 1, -((e.clientY + oy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        hit = ray.intersectObjects(vis, false)[0];
        if (hit) break;
      }
    }
    if (hit) openCard({ bid: hit.object.userData.bid }); else closeCard();
  });

  // ---------- frame loop ----------
  const v = new THREE.Vector3();
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    for (const m of lineMats) m.resolution.set(w, h);
  }
  function placeLabels(w, h) {
    const used = [];
    for (const L of LB) {
      const show = L.lvl === level && L.when(year);
      if (!show) { L.el.style.display = 'none'; continue; }
      v.copy(L.p).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      const off = v.z > 1 || x < -40 || x > w + 40 || y < -10 || y > h + 10;
      L.el.style.display = off ? 'none' : '';
      L.el.style.left = x + 'px'; L.el.style.top = y + 'px';
    }
    for (const [k, P] of Object.entries(LV)) for (const st of P.sites) {
      if (k !== level || !st.live) { st.el.style.display = 'none'; continue; }
      v.copy(st.anchor).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h - 12;
      st.el.style.display = v.z > 1 || x < 0 || x > w || y < 0 || y > h ? 'none' : '';
      st.el.style.left = x + 'px'; st.el.style.top = y + 'px';
    }
    // the year, the compass and the buttons keep clear space, and nothing on the map may touch them
    const box = labelsEl.getBoundingClientRect(), keep = ['yearbig', 'compass', 'compassN', 'reset', 'walklink'].map((id) => $(id)).filter((e) => e && e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }; });
    for (const grp of Object.values(chipGroups)) {
      const live = level === 'place' ? grp.filter((c) => stateAt(c.spans, year) === 'solid') : [];
      grp.forEach((c) => { if (!live.includes(c)) c.el.style.display = 'none'; });
      live.forEach((c, i) => {
        v.copy(c.p).project(camera);
        let x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h + (i - (live.length - 1) / 2) * (innerWidth < 900 ? 21 : 26);
        if (c.over && (x < 0 || x > w || y < 0 || y > h)) { c.el.style.display = 'none'; return; }
        if (c.over) y -= 3;
        const bw = c.el.offsetWidth || 120;
        x = Math.max(bw / 2 + 4, Math.min(w - bw / 2 - 4, x));
        y = Math.max(14, Math.min(h - 30, y));
        const bh = (c.el.offsetHeight || 22) / 2;
        for (const k of keep) if (x - bw / 2 < k.right + 5 && x + bw / 2 > k.left - 5 && y - bh < k.bottom + 4 && y + bh > k.top - 4) y = (k.top + k.bottom) / 2 < h / 2 ? k.bottom + bh + 5 : k.top - bh - 5;
        c.el.style.display = v.z > 1 ? 'none' : '';
        c.el.style.left = x + 'px'; c.el.style.top = y + 'px';
      });
    }
    // no doubled or overlapping labels: chips and sites keep their place, a label that would touch
    // one already shown, or run off the view, is hidden for this frame
    const placed = keep.map((k) => ({ left: k.left + box.left, right: k.right + box.left, top: k.top + box.top, bottom: k.bottom + box.top }));
    const chipEls = level === 'place' ? Object.values(chipGroups).flat().map((c) => c.el) : LV[level].sites.map((st) => st.el);
    const lbEls = LB.filter((L) => L.lvl === level).map((L) => L.el);
    for (const el of [...chipEls, ...lbEls]) {
      if (el.style.display === 'none') continue;
      const r = el.getBoundingClientRect();
      const out = r.left < box.left + 2 || r.right > box.right - 2 || r.top < box.top || r.bottom > box.bottom;
      if (out && !chipEls.includes(el) || placed.some((q) => r.left < q.right + 4 && r.right > q.left - 4 && r.top < q.bottom + 2 && r.bottom > q.top - 2)) { el.style.display = 'none'; continue; }
      placed.push(r);
    }
  }
  let lastT = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    controls.update();
    for (const b of buildings) {
      if (b.k !== b.target) {
        b.k += Math.sign(b.target - b.k) * dt / 0.35;
        b.k = b.target > b.k ? Math.min(b.k, b.target) : Math.max(b.k, b.target);
        if (Math.abs(b.k - b.target) < 0.001) b.k = b.target;
      }
      b.grp.visible = b.k > 0.001;
      b.grp.scale.y = Math.max(0.001, b.k);
    }
    const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    $('needle').setAttribute('transform', `rotate(${THREE.MathUtils.radToDeg(az)} 15 15)`);
    renderer.render(scene, camera);
    placeLabels(stage.clientWidth, stage.clientHeight);
    requestAnimationFrame(tick);
  }

  // ---------- print: one rendering per page ----------
  async function buildPrint() {
    const out = $('print');
    if (out.dataset.built === String(ghost)) return;
    if (level !== 'place') setLevel('place');
    const keep = { year, w: stage.clientWidth, h: stage.clientHeight, pos: camera.position.clone(), tgt: controls.target.clone() };
    const PW = 1600, PH = 1040;
    const keepGhost = ghost;
    renderer.setPixelRatio(1);
    renderer.setSize(PW, PH, false);
    camera.aspect = PW / PH; camera.updateProjectionMatrix();
    for (const m of lineMats) m.resolution.set(PW, PH);
    resetView();
    const pages = [];
    for (const e of eras) {
      year = e.year; ghost = e.key === 'F' ? true : keepGhost; apply(false);
      for (const b of buildings) { b.grp.visible = b.k > 0.001; b.grp.scale.y = Math.max(0.001, b.k); }
      renderer.render(scene, camera);
      const c2 = document.createElement('canvas'); c2.width = PW; c2.height = PH;
      const ctx = c2.getContext('2d');
      ctx.drawImage(renderer.domElement, 0, 0, PW, PH);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const L of LB) {
        if (!L.when(year)) continue;
        v.copy(L.p).project(camera);
        if (v.z > 1) continue;
        const x = (v.x + 1) / 2 * PW, y = (1 - v.y) / 2 * PH;
        const st = L.el.classList.contains('st');
        ctx.font = (st ? '700 19px' : L.el.classList.contains('add') ? 'italic 21px' : '18px') + (L.el.classList.contains('add') ? ' "Source Serif 4"' : ' Archivo');
        const txt = st ? L.el.textContent.toUpperCase() : L.el.textContent;
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(txt, x, y);
        ctx.fillStyle = '#2a2a2c'; ctx.fillText(txt, x, y);
      }
      for (const grp of Object.values(chipGroups)) {
        const live = grp.filter((c) => stateAt(c.spans, year) === 'solid');
        live.forEach((c, i) => {
          v.copy(c.p).project(camera);
          ctx.font = '18px Archivo';
          const tw = ctx.measureText(c.el.textContent).width + 20;
          let x = (v.x + 1) / 2 * PW, y = (1 - v.y) / 2 * PH + (i - (live.length - 1) / 2) * 40;
          x = Math.max(tw / 2 + 6, Math.min(PW - tw / 2 - 6, x)); y = Math.max(22, Math.min(PH - 22, y));
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2c'; ctx.lineWidth = 1.5;
          ctx.fillRect(x - tw / 2, y - 16, tw, 32); ctx.strokeRect(x - tw / 2, y - 16, tw, 32);
          ctx.fillStyle = '#1d1d1f'; ctx.fillText(c.el.textContent, x, y + 1);
        });
      }
      ctx.font = '700 64px Archivo'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(29,29,31,.85)';
      ctx.fillText(e.button, 28, 56);
      const off = T.offMap[e.key] || [];
      pages.push(`<section class="page"><div class="eyebrow">${esc(T.eyebrow)} · ${esc(U.eraOf.replace('{n}', e.key))} · ${esc(e.range)}</div>
        <h2>${esc(e.name)}</h2><img alt="" src="${c2.toDataURL('image/jpeg', 0.9)}">
        <p class="cap">${esc(e.caption)}</p>${(e.lenses || []).map(lensHTML).join('')}
        ${off.length ? `<div id="offmap"><h4>${esc(U.offMap)}</h4><ul>${off.map((o) => `<li><b>${esc(o.name)}.</b> ${esc(o.note)}</li>`).join('')}</ul></div>` : ''}
        <div class="foot">${esc(text.credit)}</div></section>`);
    }
    pages.push(`<section class="page about"><h2>${esc(U.about)}</h2><p class="cap">${esc(T.framing)}</p><h3>${esc(U.method)}</h3>${T.method.map((m) => `<p class="cap">${esc(m)}</p>`).join('')}<h3>${esc(U.references)}</h3><div id="refs">${$('refs').innerHTML}</div><div class="foot">${esc(T.printNote)} ${esc(text.credit)}</div></section>`);
    out.innerHTML = pages.join('');
    out.dataset.built = String(ghost);
    // restore the live view
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    year = keep.year; ghost = keepGhost; apply(false);
    camera.position.copy(keep.pos); controls.target.copy(keep.tgt);
    resize();
  }
  window.addEventListener('beforeprint', () => { buildPrint(); });

  // ---------- start ----------
  resize(); resetView();
  window.addEventListener('resize', () => { resize(); });
  const q = new URLSearchParams(location.search);
  const startYear = q.get('year') ? +q.get('year') : eras[2].year;
  if (q.has('ghost')) { ghost = true; $('ghost').checked = true; }
  setYear(startYear, true);
  for (const b of buildings) b.k = b.target;
  $('hint').dataset.place = window.matchMedia('(min-width: 900px)').matches ? U.hint : U.hintShort;
  $('hint').textContent = $('hint').dataset.place;
  $('levelnote').textContent = T.levels[0].note;
  [...$('levels').children][0].setAttribute('aria-pressed', 'true');
  drawVelocity();
  $('methodsum').textContent = U.method;
  $('method').innerHTML = T.method.map((m) => `<p>${esc(m)}</p>`).join('');
  $('refshead').textContent = U.references;
  $('cardmills').textContent = U.mills;
  $('cardmills').addEventListener('click', () => openMills($('cardmills').dataset.plate));
  $('embedclose').addEventListener('click', () => { $('embedwrap').hidden = true; $('overframe')?.remove(); });
  $('cardlink').addEventListener('click', (ev) => { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); openSchool(); });
  if (q.has('school')) openSchool();
  if (q.has('mills')) openMills(q.get('mills') || 'pepper');
  if (q.get('level')) setLevel(q.get('level'));
  if (q.get('card')) openCard({ bid: q.get('card') });
  if (q.get('zoom')) { const f = +q.get('zoom'); const tx = +(q.get('tx') || 0), tz = +(q.get('tz') || 0); controls.target.x += tx; controls.target.z += tz; camera.position.x += tx; camera.position.z += tz; camera.position.lerp(controls.target, 1 - 1 / f); controls.update(); }
  requestAnimationFrame(tick);
  if (printView) {
    await document.fonts.ready;
    await buildPrint();
    document.body.classList.add('printview');
  }
  window.__social = social;
  window.__ready = true;

  // ---------- the cutaways, opened over the map so the year and view are kept ----------
  function openOver(title, src) {
    $('overframe')?.remove();
    $('embedtitle').textContent = title;
    const f = document.createElement('iframe'); f.id = 'overframe'; f.name = 'over'; f.title = title; f.src = src;
    $('embedwrap').appendChild(f); $('embedwrap').hidden = false; $('embedclose').focus();
  }
  function openSchool() { openOver(U.cutawayTitle, './school.html'); }
  function openMills(plate) { openOver(U.millsTitle, './mills.html#' + plate); }


  // ---------- velocity strip: counts by year, under the slider ----------
  function drawVelocity() {
    const V = data.velocity, svg = $('velo');
    const pts = V.combined || V.businesses;
    const top = Math.max(...pts.map((p) => p[2]));
    const draw = () => {
      const W0 = Math.max(200, Math.round(svg.getBoundingClientRect().width || 1000)), H0 = 52;
      const x = (yr) => 4 + (yr - 1835) / (NOWY - 1835) * (W0 - 8);
      const y = (n) => H0 - 5 - n / top * (H0 - 12);
      let out = '';
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]];
        out += `<line x1="${x(a[0])}" y1="${y((a[1] + a[2]) / 2)}" x2="${x(b[0])}" y2="${y((b[1] + b[2]) / 2)}" class="vb${b[0] - a[0] > 30 ? ' gap' : ''}"/>`;
      }
      for (const [yr, lo, hi] of pts) out += lo === hi ? `<circle cx="${x(yr)}" cy="${y(lo)}" r="3" class="vb dot"/>` : `<line x1="${x(yr)}" y1="${y(lo)}" x2="${x(yr)}" y2="${y(hi)}" class="vb bar"/><circle cx="${x(yr)}" cy="${y((lo + hi) / 2)}" r="3" class="vb dot"/>`;
      svg.setAttribute('viewBox', `0 0 ${W0} ${H0}`);
      svg.innerHTML = out;
    };
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    $('velohead').textContent = U.velocity;
    $('velonote').textContent = U.vNote;
    const fit = () => {
      const wr = $('velowrap').getBoundingClientRect(), tr = slider.getBoundingClientRect();
      if (!wr.width) return;
      $('velowrap').style.paddingLeft = Math.max(0, tr.left - wr.left + 8) + 'px';
      $('velowrap').style.paddingRight = Math.max(0, wr.right - tr.right + 8) + 'px';
      draw();
    };
    $('velowrap').style.padding = '0'; fit();
    window.addEventListener('resize', fit);
  }

  // ---------- one still per rendering for social posts, 1080 x 1350 ----------
  async function social(key) {
    const e = eras.find((x) => x.key === key);
    const keepLevel = level; if (level !== 'place') setLevel('place');
    const keep = { year, ghost };
    const SW = 1080, SH = 1350, PH3 = 900;
    renderer.setPixelRatio(1); renderer.setSize(SW, PH3, false);
    camera.aspect = SW / PH3; camera.updateProjectionMatrix();
    for (const m of lineMats) m.resolution.set(SW, PH3);
    resetView();
    year = e.year; ghost = key === 'F'; apply(false);
    for (const b of buildings) { b.grp.visible = b.k > 0.001; b.grp.scale.y = Math.max(0.001, b.k); }
    renderer.render(scene, camera);
    const c2 = document.createElement('canvas'); c2.width = SW; c2.height = SH;
    const ctx = c2.getContext('2d');
    ctx.fillStyle = '#f3f2ee'; ctx.fillRect(0, 0, SW, SH);
    ctx.drawImage(renderer.domElement, 0, 150, SW, PH3);
    ctx.fillStyle = '#1d1d1f'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = '400 20px "Space Mono"'; ctx.fillText((U.eraOf.replace('{n}', e.key) + ' · ' + e.range).toUpperCase(), 48, 62);
    ctx.font = '700 54px Archivo'; ctx.fillText(e.name, 48, 122);
    ctx.textAlign = 'right'; ctx.font = '700 64px Archivo'; ctx.fillText(e.button, SW - 48, 122); ctx.textAlign = 'left';
    ctx.font = '400 25px "Source Serif 4"';
    const words = e.caption.replace(/\s*Turn on[^.]*\.\s*$/, '').split(' '); let line = '', yy = 1100;
    const lines = [];
    for (const w of words) { const t2 = line ? line + ' ' + w : w; if (ctx.measureText(t2).width > SW - 96) { lines.push(line); line = w; } else line = t2; }
    lines.push(line);
    const shown = lines.slice(0, 7);
    if (lines.length > 7) shown[6] = shown[6].replace(/\s*\S*$/, ' …');
    for (const l of shown) { ctx.fillText(l, 48, yy); yy += 33; }
    ctx.font = '400 18px Archivo'; ctx.fillStyle = '#77777a'; ctx.fillText(text.credit.split(' · ')[0], 48, SH - 28);
    const url = c2.toDataURL('image/png');
    year = keep.year; ghost = keep.ghost; apply(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    resize(); if (keepLevel !== 'place') setLevel(keepLevel); else resetView();
    return url;
  }
}

main().catch((e) => { console.error(e); window.__error = String((e && e.stack) || e); window.__ready = true; });
