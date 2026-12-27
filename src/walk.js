// Walk through Metz: a first-person view of the same village town.json draws on the map.
// Placeholder first pass. Places and spans come from town.json; today's roofs and trees come from walk.json
// (scripts/build-walk.py, measured from the 2017 lidar points). Solid and pale forms follow the same spans as the map.
// All wording comes from the text files (town.walk); none is held here.
import * as THREE from 'three';
import { loadJSON, loadCase } from './lib/text.js';
import { makeVillage, stateAt, clamp } from './lib/village.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function main() {
  const { data, text } = await loadCase('metz');
  const T = text.town, K = T.walk, U = T.ui, Q = new URLSearchParams(location.search);
  const [town, walk] = await Promise.all([loadJSON('./cases/metz/geo/town.json'), loadJSON('./cases/metz/geo/walk.json')]);
  document.title = K.title; $('title').textContent = K.title; $('back').textContent = K.back; $('infobtn').textContent = K.info; $('credit').textContent = text.credit;
  $('year').setAttribute('aria-label', U.year); $('go').setAttribute('aria-label', K.go); $('up').setAttribute('aria-label', K.up); $('down').setAttribute('aria-label', K.down);
  document.querySelectorAll('.x').forEach((b) => { b.setAttribute('aria-label', U.close); b.onclick = () => { $(b.dataset.close).hidden = true; }; });
  const coarse = matchMedia('(pointer:coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: Q.has('shot') });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfdde6, 500, 2300);   // lib/nature replaces how it looks
  const camera = new THREE.PerspectiveCamera(62, 1, .25, 6000); camera.rotation.order = 'YXZ';

  const V = await makeVillage({ renderer, scene, town, walk, coarse }), { hAt, built, picks, inside, land, sun, SUN } = V;   // lib/village.js draws the village itself

  // ---------- the year ----------
  let year = 0, dirty = true;
  const eraFor = (y) => T.eras.reduce((a, e) => (y >= e.year ? e : a), T.eras[0]);
  const shotOf = (y) => K.shots.reduce((a, s) => (Math.abs(s.year - y) < 1 ? s : a), null);
  function setYear(y, jump) {
    year = y; $('year').value = y; $('yearout').textContent = y; $('yearbig').textContent = y; $('year').setAttribute('aria-valuetext', y);
    V.setYear(y, jump);
    [...$('shots').children].forEach((b, i) => b.setAttribute('aria-selected', String(K.shots[i].year === y)));
    const s = shotOf(y), e = eraFor(y); $('iname').textContent = s ? `${s.year}. ${s.name}` : `${y}. ${e.name}`; $('icap').textContent = s ? s.caption : e.caption;
    const off = T.offMap[e.key] || []; $('ilist').innerHTML = off.length ? `<h3>${esc(K.unplaced)}</h3><ul>${off.map((o) => `<li>${esc(o.name)}</li>`).join('')}</ul>` : '';
    dirty = true;
  }
  $('ihow').innerHTML = `<h3>${esc(U.method)}</h3>` + K.method.map((m) => `<p>${esc(m)}</p>`).join('');
  K.shots.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.innerHTML = `<b>${s.year}</b>${esc(s.name)}`; b.onclick = () => setYear(s.year); $('shots').append(b); });
  $('year').addEventListener('input', (e) => setYear(+e.target.value));
  $('infobtn').onclick = () => { $('card').hidden = true; $('info').hidden = !$('info').hidden; };

  // ---------- moving ----------
  const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fly: false }, EYE = 1.65, EDGE = 1150;
  const setMode = (f) => { me.fly = f; if (f && me.y < hAt(me.x, me.z) + 5) me.y = hAt(me.x, me.z) + 14; $('mode').textContent = f ? K.walkMode : K.flyMode; $('lift').hidden = !(f && coarse); hint(f ? (coarse ? K.hintFlyTouch : K.hintFly) : (coarse ? K.hintTouch : K.hintKeys)); dirty = true; };
  let hintT; const hint = (t) => { $('hint').textContent = t; $('hint').style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { $('hint').style.opacity = 0; }, 6500); };
  $('mode').onclick = () => setMode(!me.fly);
  const go = $('go'); go.innerHTML = `<option value="">${esc(K.go)}</option>` + K.places.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
  const goto = (p) => { const [x, z, tx, tz, alt] = data.walk.places[p.id]; me.x = x; me.z = z; me.yaw = Math.atan2(-(tx - x), -(tz - z)); me.y = hAt(x, z) + (alt || EYE); setMode(!!alt); me.pitch = alt ? -Math.atan2(alt, Math.hypot(tx - x, tz - z)) : .04; };
  go.onchange = () => { if (go.value !== '') goto(K.places[+go.value]); go.value = ''; go.blur(); };
  const keys = new Set(), MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space']);
  addEventListener('keydown', (e) => { if (/INPUT|SELECT|BUTTON|^A$/.test(e.target.tagName) && e.target.id !== 'c') return; if (e.code === 'KeyF') setMode(!me.fly); if (e.code === 'Escape') { $('card').hidden = $('info').hidden = true; } if (MOVE.has(e.code) && !e.metaKey && !e.ctrlKey) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const cv = $('c'); let drag = null;
  cv.addEventListener('pointerdown', (e) => { cv.focus({ preventScroll: true }); if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = coarse ? .0052 : .0036; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy); if (drag.d > 5) { me.yaw += dx * k; me.pitch = clamp(me.pitch + dy * k, -1.45, 1.3); dirty = true; } });
  const drop = (e) => { if (!drag || drag.id !== e.pointerId) return; const tap = e.type === 'pointerup' && drag.d <= 5; drag = null; if (tap) { const h = hit((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / cv.clientHeight) * 2, 400); if (h) openCard(h); else $('card').hidden = true; } };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (me.fly) me.y += e.deltaY * .06; else step(0, -Math.sign(e.deltaY) * 1.2); dirty = true; }, { passive: false });
  const st = $('stick'), knob = st.firstElementChild, joy = { x: 0, y: 0 };
  const push = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; knob.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; };
  st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); push(e); }); st.addEventListener('pointermove', (e) => { if (st.hasPointerCapture(e.pointerId)) push(e); });
  for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { joy.x = joy.y = 0; knob.style.transform = ''; });
  let lift = 0; for (const [id, v] of [['up', 1], ['down', -1]]) { $(id).addEventListener('pointerdown', () => { lift = v; }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(t, () => { lift = 0; }); }
  function step(side, fwd) {
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw); let x = clamp(me.x - s * fwd + c * side, -EDGE, EDGE), z = clamp(me.z - c * fwd - s * side, -EDGE, EDGE);
    const walls = me.fly ? [] : built.filter((B) => B.to && B.state === 'solid' && !walk.looks[B.b.id]?.shed).flatMap((B) => B.parts), stuck = (X, Z) => walls.some((p) => inside(p, X, Z, .45));
    for (const p of walls) if (inside(p, x, z, .5)) {
      const dx = x - p.c[0], dz = z - p.c[1], ca = Math.cos(p.ang), sa = Math.sin(p.ang); let u = dx * ca - dz * sa, v = dx * sa + dz * ca; const pu = p.w / 2 + .5 - Math.abs(u), pv = p.l / 2 + .5 - Math.abs(v);
      if (pu < pv) u = Math.sign(u) * (p.w / 2 + .5); else v = Math.sign(v) * (p.l / 2 + .5); x = p.c[0] + u * ca + v * sa; z = p.c[1] - u * sa + v * ca;
    }
    if (walls.length && stuck(x, z) && !stuck(me.x, me.z)) return;   // a gap too narrow to pass
    me.x = x; me.z = z;
  }

  // ---------- looking and cards ----------
  const ray = new THREE.Raycaster();
  function hit(x, y, far) { ray.setFromCamera(new THREE.Vector2(x, y), camera); ray.far = far; const h = ray.intersectObjects(picks.filter((m) => m.userData.B.to), false)[0]; return h?.object.userData.B; }
  const wording = (b) => ({ ...(T.buildings[b.text] || {}), ...(T.buildings[b.id] || {}) });
  function openCard(B) {
    const b = B.b, t = wording(b), R = T.builtRules, seen = b.est ? R.est.replace('{y}', b.est) : b.osm != null && !T.buildings[b.id]?.built ? (b.map38 ? R.map38 : b.map60 ? (b.seen51 ? R.map60by51 : R.map60) : b.seen51 ? R.seen51 : b.seen60 ? R.seen60 : b.seen94 ? R.seen94 : b.spans[0][0] >= 1995 ? R.after94 : R.unknown) : t.built;
    $('info').hidden = true; $('cname').textContent = t.name;
    $('cfields').innerHTML = [[U.use, t.use], [U.built, seen], [U.gone, t.gone ?? (b.osm != null ? R.gone : null)]].filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const known = walk.looks[b.id] && ['measured', 'outline'].includes(B.fit) && b.id !== 'M54'; $('cbasis').textContent = K.basis[b.roof === 'tower' ? 'tower' : b.roof === 'backstop' ? 'memory' : B.fit + (known ? 'Look' : '')] + (B.state === 'probable' && B.b.id[0] !== 'H' ? ' ' + K.basis.probable : ''); $('cnote').textContent = t.note || '';
    const L = $('clink'); L.hidden = !(t.cutaway || t.mills); L.textContent = t.mills ? U.mills : U.cutaway; L.href = t.mills ? './mills.html#' + t.mills : './school.html';
    $('card').hidden = false; $('card').scrollTop = 0;
  }
  let aimB = null; $('aim').onclick = () => { if (aimB) openCard(aimB); };
  function look() { const B = hit(0, 0, me.fly ? 160 : 55); if (B !== aimB) { aimB = B; $('aim').hidden = !B; if (B) $('aim').textContent = wording(B.b).name; } }

  // ---------- drawing ----------
  const foot = document.querySelector('footer'), size = () => { const w = innerWidth, h = innerHeight - foot.offsetHeight; document.documentElement.style.setProperty('--foot', foot.offsetHeight + 'px'); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); dirty = true; };
  addEventListener('resize', size); size();
  let last = performance.now(), aimAt = 0, moved = false;
  function frame(now) {
    const gap = (now - last) / 1000, dt = Math.min(.05, gap); last = now;
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joy.y, s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + joy.x, turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0), v = (keys.has('KeyE') || keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) + lift;
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.6 : 1, sp = (me.fly ? clamp((me.y - hAt(me.x, me.z)) * .5, 9, 70) : 4) * run * dt;
    if (turn) { me.yaw += turn * 1.5 * dt; dirty = true; } if (f || s) { step(s * sp, f * sp); dirty = true; } if (me.fly && v) { me.y += v * sp; dirty = true; }
    const g = hAt(me.x, me.z); if (me.fly) me.y = clamp(me.y, g + 1.65, g + 900); else { const y = g + EYE; if (Math.abs(y - me.y) > .002) { me.y += (y - me.y) * Math.min(1, dt * 12); dirty = true; } }
    if (V.grow(dt)) dirty = true;
    if (dirty) {
      dirty = false; camera.position.set(me.x, me.y, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
      const R = me.fly ? clamp((me.y - g) * 2.2, 90, 330) : 75, sc = sun.shadow.camera, snap = R / 512, fx = me.x - Math.sin(me.yaw) * R * .6, fz = me.z - Math.cos(me.yaw) * R * .6;
      if (sc.right !== R) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 1400 }); sc.updateProjectionMatrix(); sun.shadow.bias = -R * 2.2e-6; }
      sun.target.position.set(Math.round(fx / snap) * snap, g, Math.round(fz / snap) * snap); sun.position.copy(sun.target.position).addScaledVector(SUN, 600);
      camera.updateMatrixWorld(); land.before(camera, year, dt); renderer.render(scene, camera); if (moved && !Q.has('shot') && land.pace(gap)) size(); moved = true; if (now - aimAt > 140) { aimAt = now; look(); } else setTimeout(() => { look(); }, 160);
    } else moved = false;
    requestAnimationFrame(frame);
  }
  goto(K.places.find((p) => p.id === (Q.get('at') || 'mainwest')) || K.places[0]);
  if (Q.get('pos')) { const [x, z, yaw, pitch, alt] = Q.get('pos').split(',').map(Number); Object.assign(me, { x, z, yaw: yaw * Math.PI / 180, pitch: (pitch || 0) * Math.PI / 180 }); me.y = hAt(x, z) + (alt || EYE); setMode(!!alt); me.pitch = (pitch || 0) * Math.PI / 180; }
  setYear(clamp(+(Q.get('year') || 2026), 1851, 2026), true);
  if (Q.get('card')) openCard(built.find((B) => B.b.id === Q.get('card') && stateAt(B.b.spans, year)));
  land.hazeAll(); requestAnimationFrame(frame);
  window.__walk = { me, land, built, setYear, step, hAt, renderer, inside, get year() { return year; } }; window.__ready = true;
}
main().catch((e) => { console.error(e); window.__error = String(e); window.__ready = true; });
