// main.js: renderer, sky and light, strategy camera, street-level walking, click-to-inspect and the HUD.
import { THREE, seed, bake, mergeGeos } from './kit.js';
import { chunkStore, updateLOD, lodStats, RING } from './lod.js';
import { WORLD } from './world.js';
import { makeHeight, buildTerrain, buildRoad, scatterTrees, buildTrees, terraceH, layTracks, buildTracks, clearTrackTrees } from './terrain.js';
import { buildSettlement, buildSite } from './towns.js';
import { aqueduct } from './buildings/aqueduct.js';
import { crops } from './buildings/farm.js';
import { createLife } from './life.js';
import { createArmy } from './army.js';
import { createWork } from './workers.js';
import { createCreatures } from './creatures.js';
import { createEconomy } from './economy.js';
import { armyPanel } from './armyui.js';
import { createCitizens } from './citizens.js';
import { createTrade } from './trade.js';
import { dashboard, personCard, buildingCard, squareCard } from './dashboard.js';
import { createGrid } from './grid.js';

const $ = id => document.getElementById(id);
const status = t => { $('load').textContent = t; };
const tick = () => new Promise(r => setTimeout(r, 16));
const coarse = matchMedia('(pointer:coarse)').matches;

// ---------- renderer, sky, light ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const horizon = new THREE.Color(0xd8e8f0);
scene.fog = new THREE.Fog(horizon, 900, 3600); renderer.setClearColor(horizon);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .3, 9000);
const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4a8fd4) }, bot: { value: horizon } },
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP).y;gl_FragColor=vec4(mix(bot,top,pow(max(h,0.),.5)),1.);}',
}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xdcecff, 0x7a8450, 1.25));
const sunDir = new THREE.Vector3(-.5, .72, .48).normalize();
const sun = new THREE.DirectionalLight(0xfff0d8, 2.7);
sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096); sun.shadow.bias = -.0005; sun.shadow.normalBias = .4;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 1600;
scene.add(sun, sun.target);

// ---------- ground height for people, carts and the walking camera ----------
let H = () => 0;
function ground(x, z) {
  for (const T of WORLD.settlements) {
    const L = T.layout; if (!L) continue;
    const lx = x - T.x, lz = z - T.z;
    if (Math.abs(lx) <= L.E + 8 && Math.abs(lz) <= L.E + 8) return T.y + L.Hc(Math.floor((lx + 3.1) / L.P)) + .06;
  }
  return Math.max(H(x, z), 0);
}

// ---------- strategy camera ----------
const cam = { tx: 40, tz: 30, dist: 340, yaw: 1.15, pitch: .62 };
let goal = null, mode = 'map';
const walker = { x: 0, z: 30, yaw: Math.PI, pitch: 0 };
function placeCamera() {
  if (mode === 'walk') {
    const y = ground(walker.x, walker.z) + 1.7;
    camera.position.set(walker.x, y, walker.z);
    camera.rotation.set(walker.pitch, walker.yaw, 0, 'YXZ');
  } else {
    const ty = Math.max(H(cam.tx, cam.tz), 0), cp = Math.cos(cam.pitch);
    camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
    const g = Math.max(H(camera.position.x, camera.position.z), 0) + 6; if (camera.position.y < g) camera.position.y = g;
    camera.lookAt(cam.tx, ty, cam.tz);
  }
  sky.position.copy(camera.position);
  const fx = mode === 'walk' ? walker.x : cam.tx, fz = mode === 'walk' ? walker.z : cam.tz;
  const S = mode === 'walk' ? 120 : Math.min(460, Math.max(90, cam.dist * 1.25)), sc = sun.shadow.camera;
  if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.updateProjectionMatrix(); }
  const fy = ground(fx, fz);
  sun.position.set(fx, fy, fz).addScaledVector(sunDir, 800); sun.target.position.set(fx, fy, fz);
}
function pan(dx, dy) {
  follow = null;
  const k = cam.dist * .0019, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  cam.tx -= (c * dx + s * dy) * k; cam.tz -= (-s * dx + c * dy) * k; clampTarget(); goal = null;
}
function clampTarget() {
  const B = WORLD._B; if (!B) return;
  cam.tx = Math.max(B.x0 - 150, Math.min(B.x1 + 150, cam.tx)); cam.tz = Math.max(B.z0 - 150, Math.min(B.z1 + 150, cam.tz));
}
const zoom = f => { cam.dist = Math.max(20, Math.min(1400, cam.dist * f)); goal = null; };
const rotate = (dx, dy) => {
  if (mode === 'walk') { walker.yaw -= dx * .004; walker.pitch = Math.max(-1.3, Math.min(1.3, walker.pitch - dy * .004)); return; }
  cam.yaw -= dx * .005; cam.pitch = Math.max(.12, Math.min(1.45, cam.pitch + dy * .004)); goal = null;
};

const cv = renderer.domElement, ptrs = new Map(); let moved = 0, gesture = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey || e.altKey });
  moved = 0; gesture = null;
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 1) { if (mode === 'walk' || p.b === 2 || p.b === 1 || p.shift) rotate(dx, dy); else pan(dx, dy); return; }
  const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  if (gesture && mode === 'map') { zoom(gesture.d / d); cam.yaw += (ang - gesture.ang); pan(mx - gesture.mx, my - gesture.my); }
  if (gesture && mode === 'walk') walkStep((gesture.my - my) * .08, 0);
  gesture = { d, ang, mx, my };
});
const up = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); gesture = null;
  if (p && p.b === 0 && moved < 6 && ptrs.size === 0 && e.type === 'pointerup') select(e.clientX, e.clientY);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'walk') walkStep(-e.deltaY * .02, 0); else zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const keys = {};
addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.code] = true; if (e.code === 'Escape') { if (mode === 'walk') setMode('map'); else select(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function walkStep(f, s) {
  const c = Math.cos(walker.yaw), sn = Math.sin(walker.yaw);
  walker.x += -sn * f + c * s; walker.z += -c * f - sn * s;
}
function setMode(m, at) {
  mode = m; document.body.dataset.mode = m;
  $('walk').textContent = m === 'walk' ? 'Back to the map' : 'Walk the streets';
  if (m === 'walk') {
    const p = at || { x: cam.tx, z: cam.tz };
    walker.x = p.x; walker.z = p.z; walker.yaw = cam.yaw + Math.PI; walker.pitch = 0;
    camera.fov = 70;
  } else { cam.tx = walker.x; cam.tz = walker.z; cam.dist = Math.max(cam.dist, 120); camera.fov = 50; }
  camera.updateProjectionMatrix();
}

// ---------- click to inspect ----------
const picks = [];
const ray = new THREE.Raycaster(), hit = new THREE.Vector3();
const marker = new THREE.Box3Helper(new THREE.Box3(), 0xffd84a); marker.visible = false; scene.add(marker);
let follow = null;
function showPerson(p) {
  if (!p) return;
  marker.visible = false; $('info').replaceChildren(personCard(citizens.S, p, { follow: q => { follow = q; } }));
  $('info').dataset.person = p.id; shownPerson = p;
}
let shownPerson = null, shownPick = null, shownSquare = null;
function select(x, y) {
  let best = null; shownPerson = null; shownPick = null; delete $('info').dataset.person;
  if (x !== undefined && citizens) { const p = citizens.pickPerson(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, camera); if (p) { showPerson(p); return; } }
  follow = null; shownSquare = null;
  if (x !== undefined) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    const c = grid && grid.pick(ray);                 // with the squares showing, a click reads the square
    if (c) { marker.visible = false; shownSquare = c; $('info').replaceChildren(squareCard(citizens.S, grid, c)); return; }
    let bv = Infinity; const size = new THREE.Vector3();
    for (const p of picks) if (ray.ray.intersectBox(p.box, hit)) { p.box.getSize(size); const v = size.x * size.y * size.z + size.x * size.z; if (v < bv) { bv = v; best = p; } }
  }
  marker.visible = !!best;
  if (!best) { $('info').innerHTML = '<p class="hint">Click any building to see what it is.</p>'; return; }
  marker.box.copy(best.box).expandByScalar(.4);
  $('info').innerHTML = '';
  const h = document.createElement('h2'); h.textContent = best.info.name;
  const d = document.createElement('p'); d.textContent = best.info.desc;
  const t = document.createElement('p'); t.className = 'where'; t.textContent = best.town || '';
  $('info').append(h, d, t);
  shownPick = picks.indexOf(best);
  if (citizens) $('info').append(buildingCard(citizens.S, citizens.S.byPick.get(shownPick)));
  if (panel && GROUNDS[best.info.name]) panel.open(GROUNDS[best.info.name]);
}

// ---------- places list and labels ----------
const places = [];
function flyTo(P) { if (mode === 'walk') setMode('map'); goal = { tx: P.x, tz: P.z + (P.r || 40) * .2, dist: P.dist }; }
function go(P) {                                     // fly there, and say who or what it is if it moves
  flyTo(P);
  if (P.onGo) { P.onGo(); return; }
  if (!P.desc) return;
  marker.visible = false; $('info').innerHTML = '';
  const h = document.createElement('h2'); h.textContent = P.name;
  const d = document.createElement('p'); d.textContent = P.desc;
  $('info').append(h, d);
}
function makeUI() {
  const me = citizens.hero;                           // Shash first: his label follows him, and the button picks him up again
  if (me) places.push({ name: 'Shash', kind: 'you', get x() { return me.x; }, get z() { return me.z; }, get y() { return me.y ?? H(me.x, me.z); }, r: 3, dist: 34, lift: 2.4, near: 700,
    onGo: () => { showPerson(me); follow = me; } });
  for (const T of WORLD.settlements) places.push({ name: T.name, kind: T.tier, x: T.x, z: T.z, y: T.y, r: T.r, dist: T.tier === 'city' ? 340 : 130, lift: T.tier === 'city' ? 70 : 28 });
  for (const S of WORLD.sites) if (S.label) places.push({ name: S.label, kind: 'landmark', x: S.x, z: S.z, y: S.y, r: S.r, dist: S.r * 3.2 + 40, lift: 26 });
  for (const S of WORLD.isles || []) places.push({ name: S.name, kind: 'island', x: S.x, z: S.z, y: Math.max(H(S.x, S.z), 0), r: S.wid, dist: S.len * .75, lift: 90 });
  for (const P of [...(work.movers || []), ...(creatures.movers || []), ...(econ.movers || [])]) places.push(P);   // these walk or sail, and their labels follow them
  for (const P of places) {
    const b = document.createElement('button'); b.className = 'town';
    const n = document.createElement('b'); n.textContent = P.name; const k = document.createElement('span'); k.textContent = P.kind;
    b.append(n, k); b.addEventListener('click', () => go(P)); $('towns').append(b);
    const l = document.createElement('div'); l.className = 'lbl' + (P.kind === 'landmark' || P.near ? ' small' : ''); l.textContent = P.name; l.addEventListener('click', () => go(P));
    document.body.append(l); P.label = l;
  }
}
const v3 = new THREE.Vector3();
function labels() {
  for (const P of places) {
    v3.set(P.x, P.y + P.lift, P.z).project(camera);
    const far = Math.hypot(camera.position.x - P.x, camera.position.z - P.z);
    const show = mode === 'map' && v3.z < 1 && far > P.r * 1.3 && far < 2600 && (!P.near || far < P.near);
    P.label.style.display = show ? 'block' : 'none';
    if (show) P.label.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  }
}

// ---------- build the world ----------
let life = null, army = null, work = null, creatures = null, econ = null, panel = null, citizens = null, dash = null, trade = null, grid = null;
// clicking a training ground opens the training panel on that side
const GROUNDS = { 'Campus Martius': 'rome', 'Legion camp': 'rome', 'Gymnasium': 'greece', 'Naval harbour': 'greece' };
async function build() {
  seed(WORLD.seed);
  status('Raising the island…'); await tick();
  H = makeHeight(WORLD);
  layTracks(WORLD, H);                                // dirt tracks first, so the fields, trees and plots keep off them
  buildTerrain(scene, H, WORLD);
  buildTracks(scene, H, WORLD, mergeGeos);
  const roadPts = WORLD._roads;
  for (const p of roadPts) buildRoad(scene, p);
  const trees = [], markers = [];
  const store = chunkStore();                         // every building's pieces, merged per material, 100 m tile and size
  const add = (root, name) => { const n = picks.length; bake(root, trees, picks, markers, store); for (let i = n; i < picks.length; i++) picks[i].town = name; };
  for (const T of WORLD.settlements) { status(`Building ${T.name}…`); await tick(); add(buildSettlement(T), T.name); }
  status('Raising temples, theatres and the harbour…'); await tick();
  for (const S of WORLD.sites) add(buildSite(S), S.label || (S.anchor ? 'Atlantis' : 'Countryside'));
  for (const A of WORLD.aqueducts) {
    const T = WORLD.settlements[0], end = T.y + terraceH(T, -T.terrace.N * T.terrace.P + 1) + 7;
    add(aqueduct(H, { ...A, y0: Math.max(H(...A.from) + .5, end + 13), y1: end + 3 }), 'Atlantis');
  }
  scene.add(store.build(mergeGeos));
  status('Sowing wheat and planting vines…'); await tick();
  crops(scene, H, WORLD, trees);
  scatterTrees(H, WORLD, trees, roadPts);
  clearTrackTrees(WORLD, trees);
  buildTrees(scene, trees);
  status('Filling the streets…'); await tick();
  life = createLife(scene, WORLD, H, ground, markers, roadPts);
  status('Mustering the legions…'); await tick();
  army = createArmy(scene, WORLD, ground, markers);
  work = createWork(scene, WORLD, ground, markers, H);
  status('Saddling horses and waking the sea…'); await tick();
  creatures = createCreatures(scene, WORLD, ground, markers, H);
  status('Settling the families into their homes…'); await tick();
  citizens = createCitizens(scene, WORLD, H, ground, picks, markers, trees);
  econ = createEconomy(scene, WORLD, ground, markers, citizens.S);
  trade = createTrade(scene, WORLD, ground, citizens);
  grid = createGrid(WORLD, H, ground, citizens.S, scene);
  makeUI(); select();
  const S = citizens.S;
  S.ui = {
    refresh: () => { if (shownSquare) $('info').replaceChildren(squareCard(S, grid, shownSquare)); else if (shownPerson) showPerson(shownPerson); else if (shownPick != null && shownPick >= 0) refreshPick(); },
    show: X => {                                      // a business, a house or a plot from Shash's list
      flyTo({ x: X.x, z: X.z, r: 30, dist: 90 });
      if (X.pick >= 0) showPick(X.pick);
      else if (grid) { const c = grid.at(X.x, X.z); if (c) { if (grid.layer < 0) $('gridbtn').click(); shownPerson = null; shownPick = null; follow = null; shownSquare = c; $('info').replaceChildren(squareCard(S, grid, c)); } }
    },
  };
  if (citizens.hero) { const me = citizens.hero; Object.assign(cam, { tx: me.x, tz: me.z, dist: 34, pitch: .55 }); showPerson(me); follow = me; if (me.job) citizens.go(me, me.job, 'work'); }   // open on Shash, following him on his way to work
  panel = armyPanel(army, { flyTo, goTo: name => { const P = places.find(p => p.name === name); if (P) flyTo(P); }, cost: def => S.fmt(S.trainCost(def)), pay: def => S.payTraining(def), soldier: (u, man) => S.soldier(u, man), power: (def, exp) => S.unitPower(def, exp), recruitXp: () => S.recruitXp('atlantis'), treasury: () => S.fmt(S.treasury('atlantis').coins) });
  S.forces = () => army.units;
  dash = dashboard(citizens, { grid, showSquare: c => { if (grid.layer < 0) $('gridbtn').click(); shownSquare = c; $('info').replaceChildren(squareCard(S, grid, c)); flyTo({ x: c.x, z: c.z, r: 50, dist: 260 }); }, army: () => army, showPerson: p => { showPerson(p); const P = p.x != null ? { x: p.x, z: p.z, r: 10, dist: 60 } : places.find(q => q.name === 'Odysseus\'s ship'); if (P) flyTo(P); } });
  $('econbtn').addEventListener('click', () => dash.toggle());
  for (const [id, key] of [['pursebtn', 'purses'], ['homebtn', 'homes']]) $(id).addEventListener('click', e => { citizens.show[key] = !citizens.show[key]; e.currentTarget.setAttribute('aria-pressed', String(citizens.show[key])); });
  $('trainbtn').addEventListener('click', () => panel.toggle());
  $('gridbtn').addEventListener('click', e => {           // off, people, food prices, danger, open plots, off
    const L = grid.cycle(), b = e.currentTarget; b.setAttribute('aria-pressed', String(!!L)); b.title = L ? `Showing: ${L.name}. Press for the next layer.` : 'Paint the map in 100 m squares: people, food prices, danger, open plots. Press again for the next layer.';
    legend();
  });
  $('loading').remove();
  window.__atlantis = { follow: p => { follow = p; goal = null; }, cam, perf, renderer, lodStats, RING, grid, places, army, trade, setMode, walker, flyTo, scene, econ, creatures, work, citizens, S, dash, showPerson,
    find: n => { const p = picks.find(q => q.info.name === n); if (!p) return null; const c = p.box.getCenter(new THREE.Vector3()); return [c.x, c.y, c.z]; },
    look: (n, dist = 60, yaw = .6, pitch = .6) => { const c = window.__atlantis.find(n); if (c) Object.assign(cam, { tx: c[0], tz: c[2], dist, yaw, pitch }); return c; } };   // handy from the browser console
  window.__world = { picks: picks.length, trees: trees.length, markers: markers.length, units: army.units.length, kinds: [...new Set(markers.map(m => m.kind + (m.job ? ':' + m.job : '')))].join(' ') };
}

$('walk').addEventListener('click', () => setMode(mode === 'walk' ? 'map' : 'walk', mode === 'map' ? { x: 0, z: 26 } : null));
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const clock = new THREE.Clock(); let time = 0, hud = 0;
function legend() {                                // the overlay's key: layer name, colour bar, both ends
  const L = grid && grid.scale(); $('legend').hidden = !L; if (!L) return;
  $('lgname').textContent = L.name; $('lgbar').style.background = `linear-gradient(90deg,${L.ramp.join(',')})`;
  $('lglo').textContent = L.lo; $('lghi').textContent = L.hiText;
}
function treasury() {                               // the treasury line in the places panel
  const S = citizens.S, T = S.treasury('atlantis'), el = $('treasury'); if (!el) return;
  el.replaceChildren();
  const b = document.createElement('b'); b.textContent = `Treasury: ${S.fmt(T.coins, true)}`;
  const s = document.createElement('span'); s.textContent = `Day ${S.day + 1}. ${S.people.length} people. ${econ.treasury.last}`;
  el.append(b, s);
  if (dash) dash.render(); if (grid && grid.layer >= 0) legend();
  if (shownSquare) $('info').replaceChildren(squareCard(S, grid, shownSquare)); else if (shownPerson) showPerson(shownPerson); else if (shownPick != null && shownPick >= 0) refreshPick();
}
function refreshPick() { const S = citizens.S, box = $('info').querySelector('dl.kv'); $('info').querySelector('.owner')?.remove(); if (box) box.replaceWith(buildingCard(S, S.byPick.get(shownPick))); }
function showPick(i) {                               // select a building by its pick, as a click would
  const best = picks[i]; if (!best) return;
  shownPerson = null; shownSquare = null; follow = null; delete $('info').dataset.person;
  marker.box.copy(best.box).expandByScalar(.4); marker.visible = true;
  const h = document.createElement('h2'); h.textContent = best.info.name;
  const d = document.createElement('p'); d.textContent = best.info.desc;
  $('info').replaceChildren(h, d); shownPick = i; $('info').append(buildingCard(citizens.S, citizens.S.byPick.get(i)));
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05); time += dt; const t0 = performance.now();
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), kz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (mode === 'walk') {
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 9 : 3.5) * dt;
    if (kx || kz) walkStep(-kz * sp, kx * sp);
    if (keys.KeyQ) walker.yaw += dt * 1.8; if (keys.KeyE) walker.yaw -= dt * 1.8;
  } else {
    const sp = cam.dist * 1.1 * dt;
    if (kx || kz) pan(-kx * sp / (cam.dist * .0019), -kz * sp / (cam.dist * .0019));
    if (keys.KeyQ) rotate(-dt * 300, 0); if (keys.KeyE) rotate(dt * 300, 0);
    if (keys.KeyR || keys.Equal) zoom(1 - dt * 1.5); if (keys.KeyF || keys.Minus) zoom(1 + dt * 1.5);
    if (goal) { const k = 1 - Math.exp(-dt * 3); cam.tx += (goal.tx - cam.tx) * k; cam.tz += (goal.tz - cam.tz) * k; cam.dist += (goal.dist - cam.dist) * k; if (Math.abs(goal.tx - cam.tx) < .5 && Math.abs(goal.tz - cam.tz) < .5) goal = null; }
  }
  let tp = performance.now(); const lap = k => { const t = performance.now(); perf.parts[k] = (perf.parts[k] || 0) + (t - tp - (perf.parts[k] || 0)) * .1; tp = t; };
  if (life) life(dt, time); lap('crowds');
  if (army) army.update(dt, time); lap('army');
  if (work) work(dt, time); lap('workers');
  if (creatures) creatures(dt, time); lap('creatures');
  if (citizens) {
    if (follow && mode === 'map') { cam.tx += (follow.x - cam.tx) * Math.min(1, dt * 3); cam.tz += (follow.z - cam.tz) * Math.min(1, dt * 3); goal = null; }
    const fc = mode === 'walk' ? walker : { x: cam.tx, z: cam.tz };
    citizens.update(dt, time, camera, fc); lap('citizens');
    if (trade) trade.update(dt, time, fc); lap('trade');
    if (grid) grid.update(dt); lap('grid');
  }
  if (econ) { econ(dt, time); if ((hud -= dt) < 0) { hud = 1; treasury(); } } lap('economy');
  if (panel) panel.tick();
  placeCamera(); updateLOD(camera); lap('detail'); if (places.length) labels(); if (citizens) citizens.labels(camera); lap('labels');
  const t1 = performance.now();
  renderer.render(scene, camera);
  const t2 = performance.now(), I = renderer.info.render;    // a running average of the frame's cost, for the console and the tests
  perf.js += (t1 - t0 - perf.js) * .1; perf.gpu += (t2 - t1 - perf.gpu) * .1; perf.calls = I.calls; perf.tris = I.triangles;
}
const perf = { js: 0, gpu: 0, calls: 0, tris: 0, parts: {} };
build().then(frame).catch(e => { status('Something went wrong while building the world: ' + e.message); console.error(e); });
