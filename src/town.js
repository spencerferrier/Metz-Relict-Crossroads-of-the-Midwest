// Metz Interactive, Session 2: the crossroads plate in time.
// The village and its countryside are seen from the air in the same scene the walk uses (src/lib/village.js), at true scale on
// the 2017 LiDAR. Lots, labels and cards come from src/cases/metz/geo/town.json (scripts/build-town.py).
// A year control raises and removes features by their spans; the six renderings are six years.
// How a feature is drawn follows its evidence at that year (STF honest-drawing rules):
//   solid -> solid; probable -> pale; gone -> faint, only with the toggle.
// All wording comes from the text files (src/text, src/cases/metz/text); none is held here.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { loadJSON, loadCase } from './lib/text.js';
import { COLORS } from './lib/parts.js';
import { buildLinePlate } from './levels.js';
import { makeVillage } from './lib/village.js';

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

async function main() {
  const { data, text } = await loadCase('metz');
  const T = text.town, U = T.ui;
  $('title').textContent = T.title; $('hint').textContent = U.loading; $('stage').dataset.level = 'place';
  const [geo, walk] = await Promise.all([loadJSON('./cases/metz/geo/town.json'), loadJSON('./cases/metz/geo/walk.json')]);
  const coarse = matchMedia('(pointer:coarse)').matches;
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
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d5cc, 1.75));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-260, 420, 150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 1200 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  // ---------- the village and its countryside from the air ----------
  const air = new THREE.Scene(); air.fog = new THREE.Fog(0xcfdde6, 500, 2300);   // lib/nature replaces how it looks
  const V = await makeVillage({ renderer, scene: air, town: geo, walk, coarse }), { hAt, picks } = V;
  V.land.far = 9000;
  {   // plain ground beyond the modeled land, so its edge does not show as a cliff
    const h = walk.outer.half, w = 9000, m = new THREE.MeshLambertMaterial({ color: 0x5a5f2b }), lo = Math.min(...walk.outer.z) / 10;
    for (const [x, z, a, b] of [[0, -(h + w / 2), 2 * (h + w), w], [0, h + w / 2, 2 * (h + w), w], [-(h + w / 2), 0, w, 2 * h], [h + w / 2, 0, w, 2 * h]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), m); q.position.set(x, lo + 4, z); air.add(q); }
  }
  const TONE = { map: renderer.toneMapping, exposure: renderer.toneMappingExposure };
  renderer.shadowMap.autoUpdate = false;
  const g = new THREE.Group(); air.add(g);

  // ---------- draped lines ----------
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
  // the platted lots are drawn while the plats were new, and give way to the grown village after that
  const LOTS_TO = 1919, STYLE = {
    block: (gm) => [drapeSegs(gm, 0xffffff, 1.7, 0.35)],
    lotline: (gm) => [drapeSegs(gm, 0xffffff, 1, 0.35)],
    tract: (gm) => [drapeSegs(gm, 0xffffff, 1.1, 0.35, true)],
    survey: (gm) => [drapeSegs(gm, 0xffffff, 1.6, 0.45, true)],
  };
  const layers = geo.layers.map((L) => {
    const grp = new THREE.Group();
    for (const o of STYLE[L.kind]?.(L.geom) || []) grp.add(o);
    g.add(grp);
    return { ...L, grp };
  });
  const setLayerLook = (L, look) => {
    L.grp.visible = look > 0;
    L.grp.traverse((o) => { if (o.material) { o.material.opacity = look * .85; } });
  };

  // ---------- buildings ----------
  // the school kept its first form until its roof was replaced, so lib/village.js draws it as two buildings in turn
  const whole = Object.fromEntries(geo.buildings.map((b) => [b.id, b.spans]));
  const buildings = V.built.map((B) => ({ ...B.b, all: whole[B.b.id], B }));
  const byId = Object.fromEntries(buildings.map((b) => [b.id, b]));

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
  for (const k of ['original', 'goodale', 'ferrier', 'barcalow']) addLabel(T.layers[k], at3(LBL[k], 2), 'add', (y) => y < LOTS_TO && stateAt(layerById['blocks_' + k].spans, y) === 'solid');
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
  // the countryside data is on the UTM grid and the village on the state plane grid, which lie at a small angle to each other
  const GRID = [[0.999904, -0.015461, 71.478734], [0.015461, 0.999904, 104.559442]];
  const LV = { hinterland: buildLinePlate(hgeo, { kind: 'hinterland', over: { hAt, grid: GRID, half: walk.outer.half - 6 }, lineMats }), county: buildLinePlate(cgeo, { kind: 'county', lineMats }) };
  for (const [k, P] of Object.entries(LV)) {
    P.group.visible = false; (k === 'hinterland' ? air : scene).add(P.group);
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
    place: { size: W, scale: 1, el: 42, target: () => new THREE.Vector3(corner.x + 40, 6, corner.z - 20) },
    hinterland: { size: LV.hinterland.size, scale: LV.hinterland.scale, target: () => new THREE.Vector3(380, 0, -260), el: 70 },
    county: { size: LV.county.size, scale: LV.county.scale, target: () => new THREE.Vector3(0, 0, 0), el: 40 },
  };

  // ---------- camera ----------
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 9000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = THREE.MathUtils.degToRad(78); controls.minPolarAngle = THREE.MathUtils.degToRad(12);
  controls.minDistance = 120; controls.maxDistance = 2600;
  controls.screenSpacePanning = false;
  const home = { target: new THREE.Vector3(corner.x + 40, 6, corner.z - 20), az: THREE.MathUtils.degToRad(-14), el: 0 };
  const fitDist = () => {
    const aspect = camera.aspect, vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const S = LEVEL[level].size;
    const span = level === 'hinterland' ? S * (aspect < 1 ? 0.46 : 0.62) : aspect < 1 ? S * (level === 'place' ? 0.6 : 0.92) : S * 0.98;
    return Math.max(span / 2 / Math.tan(hfov / 2), span * 0.78 / 2 / Math.tan(vfov / 2)) * (aspect < 1 ? 1.0 : 1.06);
  };
  const resetView = () => {
    const d = fitDist();
    home.target = LEVEL[level].target(); home.el = THREE.MathUtils.degToRad(LEVEL[level].el);
    controls.target.copy(home.target);
    camera.position.set(home.target.x + d * Math.cos(home.el) * Math.sin(home.az), home.target.y + d * Math.sin(home.el), home.target.z + d * Math.cos(home.el) * Math.cos(home.az));
    controls.update();
  };
  function setLevel(k) {
    level = k;
    const sc = LEVEL[k].scale;
    g.visible = k === 'place';
    stage.dataset.level = k;
    for (const [kk, P] of Object.entries(LV)) P.group.visible = kk === k;
    camera.near = 5 * sc; camera.far = 9000 * sc; camera.updateProjectionMatrix();
    controls.minDistance = (k === 'place' ? 60 : 120) * sc; controls.maxDistance = k === 'place' ? 1700 : k === 'hinterland' ? 5200 : 2600 * sc;
    controls.maxPolarAngle = THREE.MathUtils.degToRad(k === 'place' ? 66 : k === 'hinterland' ? 48 : 78);
    light();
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
      const s = year < LOTS_TO ? stateAt(L.spans, year) : 'before';
      const look = s === 'solid' ? 1 : s === 'unknown' || s === 'probable' ? 0.4 : (s === 'after' && L.gone && ghost) ? 0.18 : 0;
      setLayerLook(L, look);
    }
    V.setYear(year, !animate, ghost); fresh();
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
    const vis = picks.filter((m) => m.userData.B.to > 0);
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
    if (hit) openCard({ bid: hit.object.userData.B.b.id }); else closeCard();
  });

  // ---------- frame loop ----------
  // Drawn only when something moves. While it moves the picture is a little coarser, and it is drawn once more in full when it rests.
  const FINE = Math.min(window.devicePixelRatio || 1, 2), QUICK = Math.min(FINE, coarse ? 1.25 : 1.5);
  let dirty = true, rest = 0, ratio = 0;
  function fresh() { dirty = true; renderer.shadowMap.needsUpdate = true; }
  /** The sun's shadow covers what the level shows. Haze is only used toward the far edge of the modeled land. */
  function light() {
    const R = level === 'hinterland' ? 1500 : 300, c = V.sun.shadow.camera, [x, z] = level === 'hinterland' ? [420, -330] : geo.corner;
    Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 1, far: level === 'hinterland' ? 6000 : 1400 }); c.updateProjectionMatrix(); V.sun.shadow.bias = -R * 2.2e-6;
    V.sun.target.position.set(x, 0, z); V.sun.position.copy(V.sun.target.position).addScaledVector(V.SUN, level === 'hinterland' ? 2500 : 600); fresh();
  }
  function draw(dt) {
    camera.updateMatrixWorld();
    const sky = level !== 'county';
    renderer.toneMapping = sky ? TONE.map : THREE.NoToneMapping; renderer.toneMappingExposure = sky ? TONE.exposure : 1;
    if (!sky) { renderer.render(scene, camera); return; }
    V.land.haze3 = level === 'place' ? 1 / 3600 : 1 / (2.6 * camera.position.distanceTo(controls.target));
    V.land.before(camera, year, dt); renderer.render(air, camera);
  }
  const v = new THREE.Vector3();
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    for (const m of lineMats) m.resolution.set(w, h);
    dirty = true;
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
      let x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h - 12;
      if (st.beyond && v.z < 1) y = Math.max(14, Math.min(h - 14, y));   // a place past the modeled land keeps its name at the edge
      st.el.style.display = v.z > 1 || x < 0 || x > w || y < 0 || y > h ? 'none' : '';
      const half = (st.el.offsetWidth || 120) / 2 + 4; x = Math.max(half, Math.min(w - half, x));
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
        if ((c.over || camera.position.distanceTo(controls.target) < fitDist() * .8) && (x < 0 || x > w || y < 0 || y > h)) { c.el.style.display = 'none'; return; }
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
    if (controls.update()) dirty = true;
    if (V.grow(dt)) { dirty = true; renderer.shadowMap.needsUpdate = true; }
    if (dirty) rest = 0; else rest += dt;
    const want = rest > .16 ? FINE : QUICK;
    if (want !== ratio && (dirty || rest > .16)) { ratio = want; renderer.setPixelRatio(ratio); resize(); }
    if (!dirty) { requestAnimationFrame(tick); return; }
    dirty = false;
    const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    $('needle').setAttribute('transform', `rotate(${THREE.MathUtils.radToDeg(az)} 15 15)`);
    draw(dt);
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
      V.grow(0); renderer.shadowMap.needsUpdate = true; draw(0);
      const c2 = document.createElement('canvas'); c2.width = PW; c2.height = PH;
      const ctx = c2.getContext('2d');
      ctx.drawImage(renderer.domElement, 0, 0, PW, PH);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const L of LB) {
        if (L.lvl !== 'place' || !L.when(year)) continue;
        v.copy(L.p).project(camera);
        if (v.z > 1) continue;
        const x = (v.x + 1) / 2 * PW, y = (1 - v.y) / 2 * PH;
        const st = L.el.classList.contains('st');
        ctx.font = (st ? '700 19px' : L.el.classList.contains('add') ? 'italic 21px' : '18px') + (L.el.classList.contains('add') ? ' "Source Serif 4"' : ' Archivo');
        const txt = st ? L.el.textContent.toUpperCase() : L.el.textContent;
        ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(20,28,12,.7)'; ctx.strokeText(txt, x, y);
        ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y);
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
      ctx.font = '700 64px Archivo'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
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
    ratio = 0; renderer.setPixelRatio(FINE);
    year = keep.year; ghost = keepGhost; apply(false);
    camera.position.copy(keep.pos); controls.target.copy(keep.tgt);
    resize();
  }
  window.addEventListener('beforeprint', () => { buildPrint(); });

  // ---------- start ----------
  V.land.hazeAll();
  resize(); setLevel('place');
  window.addEventListener('resize', () => { resize(); });
  const q = new URLSearchParams(location.search);
  const startYear = q.get('year') ? +q.get('year') : eras[2].year;
  if (q.has('ghost')) { ghost = true; $('ghost').checked = true; }
  setYear(startYear, true);
  V.setYear(year, true, ghost);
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
    V.grow(0); renderer.shadowMap.needsUpdate = true; draw(0);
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
    ratio = 0; renderer.setPixelRatio(FINE);
    resize(); if (keepLevel !== 'place') setLevel(keepLevel); else resetView();
    return url;
  }
}

main().catch((e) => { console.error(e); window.__error = String((e && e.stack) || e); window.__ready = true; });
