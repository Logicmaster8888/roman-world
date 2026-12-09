// main.js: renderer, sky and light, strategy camera, click-to-inspect and the HUD.
import { THREE, seed, bake } from './kit.js';
import { WORLD } from './world.js';
import { makeHeight, buildTerrain, path, buildRoad, scatterTrees, buildTrees } from './terrain.js';
import { buildSettlement } from './towns.js';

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
const horizon = new THREE.Color(0xd4e6ef);
scene.fog = new THREE.Fog(horizon, 600, 2800); renderer.setClearColor(horizon);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 1, 9000);
const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4f95d6) }, bot: { value: horizon } },
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP).y;gl_FragColor=vec4(mix(bot,top,pow(max(h,0.),.5)),1.);}',
}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xdcecff, 0x7a8450, 1.25));
const sunDir = new THREE.Vector3(-.55, .75, .38).normalize();
const sun = new THREE.DirectionalLight(0xfff0d8, 2.7);
sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096); sun.shadow.bias = -.0005; sun.shadow.normalBias = .4;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 1600;
scene.add(sun, sun.target);

// ---------- strategy camera ----------
const cam = { tx: 0, tz: 40, dist: 230, yaw: .65, pitch: .72 };
let goal = null, H = () => 0;
function placeCamera() {
  const ty = H(cam.tx, cam.tz), cp = Math.cos(cam.pitch);
  camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
  const g = H(camera.position.x, camera.position.z) + 6; if (camera.position.y < g) camera.position.y = g;
  camera.lookAt(cam.tx, ty, cam.tz);
  sky.position.copy(camera.position);
  const S = Math.min(420, Math.max(90, cam.dist * 1.25)), sc = sun.shadow.camera;
  if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.updateProjectionMatrix(); }
  sun.position.set(cam.tx, ty, cam.tz).addScaledVector(sunDir, 800); sun.target.position.set(cam.tx, ty, cam.tz);
}
function pan(dx, dy) {
  const k = cam.dist * .0019, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  cam.tx -= (c * dx + s * dy) * k; cam.tz -= (-s * dx + c * dy) * k; clampTarget(); goal = null;
}
function clampTarget() { const L = WORLD.size / 2 - 40; cam.tx = Math.max(-L, Math.min(L, cam.tx)); cam.tz = Math.max(-L, Math.min(L, cam.tz)); }
const zoom = f => { cam.dist = Math.max(25, Math.min(900, cam.dist * f)); goal = null; };
const rotate = (dx, dy) => { cam.yaw -= dx * .005; cam.pitch = Math.max(.22, Math.min(1.45, cam.pitch + dy * .004)); goal = null; };

const cv = renderer.domElement, ptrs = new Map(); let downAt = null, moved = 0, gesture = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey || e.altKey });
  downAt = { x: e.clientX, y: e.clientY }; moved = 0; gesture = null;
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 1) { if (p.b === 2 || p.b === 1 || p.shift) rotate(dx, dy); else pan(dx, dy); return; }
  const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  if (gesture) { zoom(gesture.d / d); cam.yaw += (ang - gesture.ang); pan(mx - gesture.mx, my - gesture.my); }
  gesture = { d, ang, mx, my };
});
const up = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); gesture = null;
  if (p && p.b === 0 && moved < 6 && ptrs.size === 0 && e.type === 'pointerup') select(e.clientX, e.clientY);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const keys = {};
addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.code] = true; if (e.code === 'Escape') select(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------- click to inspect ----------
let picks = [];
const ray = new THREE.Raycaster(), hit = new THREE.Vector3();
const marker = new THREE.Box3Helper(new THREE.Box3(), 0xffd84a); marker.visible = false; scene.add(marker);
function select(x, y) {
  let best = null;
  if (x !== undefined) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    let bv = Infinity; const size = new THREE.Vector3();
    for (const p of picks) if (ray.ray.intersectBox(p.box, hit)) { p.box.getSize(size); const v = size.x * size.y * size.z + size.x * size.z; if (v < bv) { bv = v; best = p; } }
  }
  marker.visible = !!best;
  if (!best) { $('info').innerHTML = '<p class="hint">Click any building to see what it is.</p>'; return; }
  marker.box.copy(best.box).expandByScalar(.4);
  $('info').innerHTML = '';
  const h = document.createElement('h2'); h.textContent = best.info.name;
  const d = document.createElement('p'); d.textContent = best.info.desc;
  const t = document.createElement('p'); t.className = 'where'; t.textContent = best.town;
  $('info').append(h, d, t);
}

// ---------- settlements list and labels ----------
function flyTo(T) { goal = { tx: T.x, tz: T.z + T.r * .25, dist: T.tier === 'city' ? 260 : 120 }; }
function makeUI() {
  for (const T of WORLD.settlements) {
    const b = document.createElement('button'); b.className = 'town';
    const n = document.createElement('b'); n.textContent = T.name; const k = document.createElement('span'); k.textContent = T.tier;
    b.append(n, k); b.addEventListener('click', () => flyTo(T)); $('towns').append(b);
    const l = document.createElement('div'); l.className = 'lbl'; l.textContent = T.name; l.addEventListener('click', () => flyTo(T));
    document.body.append(l); T.label = l;
  }
}
const v3 = new THREE.Vector3();
function labels() {
  for (const T of WORLD.settlements) {
    v3.set(T.x, T.y + (T.tier === 'city' ? 70 : 30), T.z).project(camera);
    const show = v3.z < 1 && Math.hypot(camera.position.x - T.x, camera.position.z - T.z) > T.r * 1.2;
    T.label.style.display = show ? 'block' : 'none';
    if (show) T.label.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  }
}

// ---------- build the world ----------
async function build() {
  seed(WORLD.seed);
  status('Shaping the land…'); await tick();
  H = makeHeight(WORLD);
  buildTerrain(scene, H, WORLD);
  const roadPts = WORLD.roads.map(r => path(r.from, r.to, r.wob));
  for (const p of roadPts) buildRoad(scene, H, p);
  const trees = [];
  for (const T of WORLD.settlements) {
    status(`Building ${T.name}…`); await tick();
    const before = picks.length;
    scene.add(bake(buildSettlement(T), trees, picks));
    for (let i = before; i < picks.length; i++) picks[i].town = T.name;
  }
  status('Planting cypress and pine…'); await tick();
  scatterTrees(H, WORLD, trees, roadPts);
  buildTrees(scene, trees);
  makeUI(); select();
  $('loading').remove();
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05), sp = cam.dist * 1.1 * dt;
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), kz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (kx || kz) pan(-kx * sp / (cam.dist * .0019), -kz * sp / (cam.dist * .0019));
  if (keys.KeyQ) rotate(-dt * 300, 0); if (keys.KeyE) rotate(dt * 300, 0);
  if (keys.KeyR || keys.Equal) zoom(1 - dt * 1.5); if (keys.KeyF || keys.Minus) zoom(1 + dt * 1.5);
  if (goal) { const k = 1 - Math.exp(-dt * 3); cam.tx += (goal.tx - cam.tx) * k; cam.tz += (goal.tz - cam.tz) * k; cam.dist += (goal.dist - cam.dist) * k; if (Math.abs(goal.tx - cam.tx) < .5 && Math.abs(goal.tz - cam.tz) < .5) goal = null; }
  placeCamera(); if (picks.length) labels();
  renderer.render(scene, camera);
}
build().then(frame).catch(e => { status('Something went wrong while building the world: ' + e.message); console.error(e); });
