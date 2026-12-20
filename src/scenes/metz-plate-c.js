// Rendering C, Metz in 1880, at 1:400 on the 2017 LiDAR at true scale (no vertical exaggeration).
// Built in real meters, x east and z south, from src/cases/metz/geo/plate-c.json (scripts/build-geo.py).
// Streets, lots and tract lines: the 1880 Beers plat fitted to today's roads. Building positions:
// the plat's symbols. Building sizes and forms are SCHEMATIC (not found), drawn as inferred.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { loadJSON } from '../lib/text.js';
import { terrainModel } from '../lib/terrain.js';
import { COLORS, ghostMat, arrowHead } from '../lib/parts.js';

const FT = 0.3048;
const LOT = 0xd9d6cf;      // platted lots: lighter than the farm ground
const STREET = 0xbcb3a5;   // earth streets (COLORS.graded)
const ALLEY = 0xcac3b7;

// SCHEMATIC building forms: [width, length, eave height, ridge height] in feet. Not found in any record.
const FORMS = {
  house: [22, 30, 12, 20],
  hotel: [32, 44, 22, 31],
  store: [24, 48, 20, 28],
  church: [36, 54, 18, 32],
  school: [26, 36, 12, 21],
  sawmill: [26, 64, 10, 16],  // shed size inferred in the Ferrier mills report; heights schematic
};

export async function buildPlateC() {
  const geo = await loadJSON('./cases/metz/geo/plate-c.json');
  const W = geo.frame.size_ft * FT, D = W;
  const g = new THREE.Group();
  const anchors = {};
  const { terrain, skirt, hAt } = terrainModel(geo.dem, W, D, 1);
  g.add(terrain, skirt);
  const rot = Math.atan2(geo.transform.b, geo.transform.a); // plat east axis, counterclockwise from grid east

  // ---------- draped flats: lots, streets, alleys ----------
  const drapeRect = (ring, color, lift, opacity = 1) => {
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
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setIndex(idx);
    geom.computeVertexNormals();
    const m = new THREE.Mesh(geom, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent: opacity < 1, opacity, polygonOffset: true, polygonOffsetFactor: -1 - lift, polygonOffsetUnits: -1 }));
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  for (const rings of Object.values(geo.blocks)) rings.forEach((r) => drapeRect(r, LOT, 0.06));
  for (const r of Object.values(geo.alleys)) drapeRect(r, ALLEY, 0.08);
  for (const r of Object.values(geo.streets)) drapeRect(r, STREET, 0.1);

  // ---------- draped lines: block edges, lot lines, tract lines ----------
  const drapeSegs = (polys, color, width, lift, { dashed = false, opacity = 1 } = {}) => {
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
    const ls = new LineSegments2(new LineSegmentsGeometry().setPositions(s), new LineMaterial({ color, linewidth: width, dashed, dashSize: 4, gapSize: 3, transparent: opacity < 1, opacity }));
    if (dashed) ls.computeLineDistances();
    g.add(ls);
    return ls;
  };
  drapeSegs(Object.values(geo.blocks).flat(), 0x6c6a66, 1.3, 0.3);
  drapeSegs(geo.lotlines, 0x8d8a84, 0.8, 0.3);
  drapeSegs([...Object.values(geo.tracts), ...geo.tract_lines], 0x7d7a74, 1.0, 0.3, { dashed: true, opacity: 0.9 });

  // ---------- buildings at the plat's symbols ----------
  // A dark square on the ground marks the documented symbol; the house above it is a probable form.
  const gable = (key, at, { turn = 0, form }) => {
    const [w, l, eave, ridge] = form.map((v) => v * FT);
    const [x, z] = at;
    const ang = rot + turn;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    let y = Infinity;
    for (const [dx, dz] of [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]]) {
      y = Math.min(y, hAt(x + dx * ca + dz * sa, z - dx * sa + dz * ca));
    }
    const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, eave], [0, ridge], [-w / 2, eave]].map(([a, b]) => new THREE.Vector2(a, b)));
    const geom = new THREE.ExtrudeGeometry(shape, { depth: l, bevelEnabled: false });
    geom.translate(0, 0, -l / 2);
    const mesh = new THREE.Mesh(geom, ghostMat());
    mesh.position.set(x, y, z);
    mesh.rotation.y = ang;
    mesh.renderOrder = 2;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), new THREE.LineBasicMaterial({ color: 0x4a4a4d, transparent: true, opacity: 0.95 }));
    edges.position.copy(mesh.position); edges.rotation.copy(mesh.rotation); edges.renderOrder = 3;
    g.add(mesh, edges);
    // documented symbol on the ground
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: 0x2c2c2e, polygonOffset: true, polygonOffsetFactor: -4 }));
    sq.rotation.set(-Math.PI / 2, 0, ang);
    sq.position.set(x, hAt(x, z) + 0.35, z);
    g.add(sq);
    anchors[key] = new THREE.Vector3(x, y + ridge, z);
    return mesh;
  };
  const S = geo.symbols;
  gable('church', S.M12, { form: FORMS.church, turn: Math.PI / 2 });   // gable end to Washington St: schematic
  gable('school', S.M14, { form: FORMS.school, turn: Math.PI / 2 });
  gable('hotel', S.M15, { form: FORMS.hotel });
  gable('store', S.M16, { form: FORMS.store, turn: Math.PI / 2 });
  gable('sawmill', S.M17, { form: FORMS.sawmill, turn: Math.PI / 2 });
  for (const k of ['gaskill_h', 'fast_h', 'wood_h', 'dean_h']) gable(k, S[k], { form: FORMS.house });
  // the saw mill's stack: schematic height
  {
    const [x, z] = S.M17, h = 40 * FT, y = hAt(x, z);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, h, 10), ghostMat());
    const off = 18 * FT;
    stack.position.set(x + off * Math.cos(rot), y + h / 2, z - off * Math.sin(rot));
    stack.renderOrder = 2;
    g.add(stack);
  }

  // ---------- anchors for labels ----------
  const at = (p, dy = 0) => new THREE.Vector3(p[0], hAt(p[0], p[1]) + dy, p[1]);
  const L = geo.labels;
  anchors.plat = at(L.ferrier, 0.5);
  anchors.corner = anchors.hotel;
  anchors.houses = anchors.wood_h;

  // ---------- edge arrows along Main St ----------
  const mainMid = (sx) => {
    const r = geo.streets.main; // corners: [x0,y0],[x1,y0],[x1,y1],[x0,y1]
    const zAt = (x) => { const a = r[0], b = r[1], c = r[3], d = r[2]; const t = (x - a[0]) / (b[0] - a[0]); return ((a[1] + (b[1] - a[1]) * t) + (c[1] + (d[1] - c[1]) * t)) / 2; };
    const x = sx * (W / 2 - 14);
    return new THREE.Vector3(x, hAt(x, zAt(x)) + 1.5, zAt(x));
  };
  arrowHead(g, mainMid(-1), new THREE.Vector3(-1, 0, 0), 14, COLORS.plinth);
  arrowHead(g, mainMid(1), new THREE.Vector3(1, 0, 0), 14, COLORS.plinth);

  const places = [
    { key: 'main', a: at(L.main, 0.5), along: new THREE.Vector3(1, 0, 0), cls: 'big' },
    { key: 'washington', a: at(L.washington, 0.5), along: new THREE.Vector3(1, 0, 0) },
    { key: 'mill', a: at(L.mill, 0.5), along: new THREE.Vector3(1, 0, 0) },
    { key: 'original', a: at(L.original, 0.5), cls: 'dim' },
    { key: 'goodale', a: at(L.goodale, 0.5), cls: 'dim' },
    { key: 'barcalow', a: at(L.barcalow, 0.5), cls: 'dim' },
    { key: 'york', a: at([-228.6, -6.1], 0.5), cls: 'chip' },
    { key: 'richland', a: at([-228.6, 88.4], 0.5), cls: 'chip' },
    { key: 'angola', a: mainMid(-1).add(new THREE.Vector3(18, 0, 0)), cls: 'chip' },
    { key: 'east', a: mainMid(1).add(new THREE.Vector3(-28, 0, -26)), cls: 'chip' },
  ];

  return {
    group: g, w: W, d: D, denom: 400, anchors, places,
    scaleBar: { length: 100 * FT * 5, label: { first: '100 ft', last: '500 ft' }, y: Math.max(...Array.from({ length: 11 }, (_, k) => hAt(-W / 2 + W * 0.03 + k * 15, D / 2 - D * 0.025))) + 0.3 },
    refs: ['usgs3dep', 'tiger2024'],
  };
}
