// kit.js: shared materials, geometry helpers, registries and the mesh baker.
// Every building is made from these few primitives, so a later port (e.g. Unity)
// only has to swap this file's helpers for prefabs.
import * as THREE from 'three';
import * as TX from './textures.js';
export { THREE, TX };

// ---------- seeded random ----------
let _s = 7;
export const seed = s => { _s = s; };
export const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
export const pick = a => a[(rnd() * a.length) | 0];

// ---------- materials ----------
// uv: planar texture scale (1 / metres per tile) used by the baker for textured materials.
const lam = (c, o = {}, uv) => { const m = new THREE.MeshLambertMaterial({ color: c, ...o }); if (uv) m.userData.uv = uv; return m; };
const two = { side: THREE.DoubleSide };
const tiled = { side: THREE.DoubleSide, map: TX.tiles }, paved = { map: TX.paving };
export const M = {
  plaster: lam(0xf0e9da), plaster2: lam(0xe6dbc4), marble: lam(0xf6f3ec), stone: lam(0xd3caB2),
  wall: lam(0xc8bda3), pave: lam(0xded7c4, paved, 1 / 7), street: lam(0xaaa395, paved, 1 / 5), main: lam(0xc4bba8, paved, 1 / 6),
  roofA: lam(0xc05a32, tiled, 1 / 2.2), roofB: lam(0xcf7441, tiled, 1 / 2.2), roofC: lam(0xa84e2c, tiled, 1 / 2.2), thatch: lam(0xb59b5d, two),
  sand: lam(0xd9c99a), water: lam(0x3f8db5), cloth: lam(0xe9dfc7), red: lam(0xa3322a, two), iron: lam(0x5a5a5e),
  terrace: lam(0xcbbd9c), white: lam(0xf7f5ef), white2: lam(0xeeeae0), blue: lam(0x2f6fb0), sky: lam(0x6aa6d8),
  ochre: lam(0xd19a3a, two), green: lam(0x5d8a3a, two), purple: lam(0x7a4a8c, two), fruit: lam(0xe07a2a), olivev: lam(0x7d8f3a),
  fire: new THREE.MeshBasicMaterial({ color: 0xffb347 }),
  mazeStone: lam(0x8f8574), amphora: lam(0xb86a3e), vine: lam(0x4f7a2c), wool: lam(0xeeeae0), cow: lam(0x7a5838), ridge: lam(0x8e3e22),
  garden: lam(0x6c9343), lawn: lam(0x86a84e), pool: lam(0x3f8db5), dark: lam(0x3a2f28), wood: lam(0x6e4e30),
  dirt: lam(0xb4a27e), bronze: lam(0x34453a), gold: lam(0xd8a940), awning: lam(0xb8462e, two), awning2: lam(0xe4d6a8, two),
  hay: lam(0xd9bd6a),
  mud: lam(0xcfae84), mud2: lam(0xdcc29a), pompeii: lam(0xa8402e), ochreWall: lam(0xd9b060), shutter: lam(0x5b4128), linen: lam(0xf2ede0, two),
  straw: lam(0xd8c27a), target: lam(0xc23a2a),
};
export const ROOFS = [M.roofA, M.roofB, M.roofC];

// ---------- unit geometry (base at y=0) ----------
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0),
  col: new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0),
  disc: new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, .5, 0),
  dome: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  cone: new THREE.ConeGeometry(1, 1, 20).translate(0, .5, 0),
  sph: new THREE.SphereGeometry(1, 12, 8),
};

export function mk(p, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; p.add(m); return m;
}
// box(parent, material, centerX, centerZ, width, depth, height, baseY)
export const box = (p, mat, x, z, w, d, h, y = 0) => mk(p, G.box, mat, x, y, z, w, h, d);
export const cyl = (p, mat, x, z, r, h, y = 0) => mk(p, G.col, mat, x, y, z, r, h, r);

// Hip roof (or gable when gable=true) over a w x d footprint, ridge along the long side.
const roofCache = new Map();
export function roofGeo(w, d, h, gable = false, o = .6) {
  const key = [w, d, h, o].map(v => v.toFixed(1)).join() + gable;
  if (roofCache.has(key)) return roofCache.get(key);
  let W = w + 2 * o, D = d + 2 * o, rot = false;
  if (D > W) { [W, D] = [D, W]; rot = true; }
  const k = gable ? W / 2 : (W - D) / 2, hw = W / 2, hd = D / 2;
  const a = [-hw, 0, -hd], b = [hw, 0, -hd], c = [hw, 0, hd], e = [-hw, 0, hd], r1 = [-k, h, 0], r2 = [k, h, 0];
  const tris = [e, c, r2, e, r2, r1, b, a, r1, b, r1, r2, c, b, r2, a, e, r1];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals(); if (rot) g.rotateY(Math.PI / 2);
  roofCache.set(key, g); return g;
}
export function roof(p, mat, x, z, w, d, y, h, gable = false, o = .6) {
  const m = mk(p, roofGeo(w, d, h, gable, o), mat, x, y, z);
  if (mat !== M.thatch) {                       // ridge cap along the ridge line
    const long = Math.max(w, d) + 2 * o, short = Math.min(w, d) + 2 * o, len = gable ? long : long - short;
    if (len > .4) mk(p, G.box, M.ridge, x, y + h - .12, z, w >= d ? len : .4, .26, w >= d ? .4 : len);
  }
  return m;
}

export function column(p, x, z, y, h, r = .42, mat = M.marble) {
  mk(p, G.col, mat, x, y, z, r, h, r);
  mk(p, G.box, mat, x, y + h - .3, z, r * 2.5, .3, r * 2.5);   // capital
  mk(p, G.box, mat, x, y, z, r * 2.3, .25, r * 2.3);          // base
}
// row of columns from (x0,z0) to (x1,z1), n columns
export function colonnade(p, x0, z0, x1, z1, n, y, h, r) {
  for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); column(p, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, y, h, r); }
}
// stepped platform: n steps, each `rise` high, shrinking by `run`
export function steps(p, mat, x, z, w, d, n, rise, run, y = 0) {
  for (let i = 0; i < n; i++) box(p, mat, x, z, w - i * 2 * run, d - i * 2 * run, rise, y + i * rise);
  return y + n * rise;
}
// low balustrade along a line
export function rail(p, x0, z0, x1, z1, y = 0, h = 1.1) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
  const g = new THREE.Group(); g.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); g.rotation.y = a; p.add(g);
  box(g, M.marble, 0, 0, .5, L, .25, h - .25); box(g, M.marble, 0, 0, .6, L, .2, 0);
  for (let t = -L / 2 + .4; t < L / 2; t += .7) box(g, M.marble, 0, t, .28, .28, h - .45, .2);
}

// ---------- registries ----------
export const PICKS = [];   // groups the player can click; userData.info = {name, desc}
// A building: a group placed at (x,z) in its parent, rotated ry. Registered for click-to-inspect.
export function bld(parent, name, desc, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  g.userData.info = { name, desc }; parent.add(g); PICKS.push(g); return g;
}
// Same, but normalised so that local width >= depth (rotates 90 degrees when the lot is tall).
export function lot(parent, name, desc, L) {
  const tall = L.d > L.w, g = bld(parent, name, desc, L.x, L.z, tall ? Math.PI / 2 : 0);
  return { g, w: tall ? L.d : L.w, d: tall ? L.w : L.d };
}
// A lot whose front (local +z) faces a street. L.dir: 0 = +z (south), 1 = +x (east), 2 = -z (north), 3 = -x (west).
export function face(parent, name, desc, L) {
  const dir = L.dir || 0, side = dir % 2 === 1, g = bld(parent, name, desc, L.x, L.z, [0, Math.PI / 2, Math.PI, -Math.PI / 2][dir]);
  return { g, w: side ? L.d : L.w, d: side ? L.w : L.d };
}
// Tree marker: resolved to world position when the town is baked.
export function tree(p, x, z, type = 'cypress', s = 1) {
  const o = new THREE.Object3D(); o.position.set(x, 0, z); o.userData.tree = { type, s }; p.add(o); return o;
}

// Generic marker for things that move or need their own mesh (ships, people spots...). Resolved at bake.
export function marker(p, x, z, data, y = 0, ry = 0) {
  const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = ry; o.userData.marker = data; p.add(o); return o;
}

// ---------- bake: merge a built town into one mesh per material ----------
// Merge one material's pieces into a single mesh (positions and normals; planar UVs for textured materials).
export function mergeGeos(mat, list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = mat.vertexColors ? new Float32Array(n * 3) : null; let off = 0;
  for (const g of list) { P.set(g.attributes.position.array, off * 3); N.set(g.attributes.normal.array, off * 3); if (C) C.set(g.attributes.color.array, off * 3); off += g.attributes.position.count; g.dispose(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (C) geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (mat.map && mat.userData.uv) {           // planar mapping from above
    const k = mat.userData.uv, U = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const nx = Math.abs(N[i * 3]), nz = Math.abs(N[i * 3 + 2]); U[i * 2] = (nx > .9 ? P[i * 3 + 2] : P[i * 3]) * k; U[i * 2 + 1] = (nz > .9 || nx > .9 ? P[i * 3 + 1] : P[i * 3 + 2]) * k; }
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  }
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}

// Bake a built group into merged meshes. With a store (lod.js chunkStore) the pieces go into tiles by size
// and are merged later across every building, so far tiles and small pieces can be dropped by distance.
export function bake(root, trees, picks, markers = [], store = null) {
  root.updateMatrixWorld(true);
  for (const g of PICKS) if (!g.userData.box) { g.userData.box = new THREE.Box3().setFromObject(g); picks.push(g.userData); }
  const buckets = new Map(), v = new THREE.Vector3(), bb = new THREE.Box3(), mine = [], solid = new Map(), SG = 16;
  root.traverse(o => {
    if (o.userData.tree) { o.getWorldPosition(v); mine.push({ x: v.x, z: v.z, y: v.y, ...o.userData.tree }); return; }
    if (o.userData.marker) { o.getWorldPosition(v); const q = new THREE.Quaternion(); o.getWorldQuaternion(q);
      markers.push({ x: v.x, y: v.y, z: v.z, ry: new THREE.Euler().setFromQuaternion(q, 'YXZ').y, ...o.userData.marker }); return; }
    if (!o.isMesh) return;
    bb.setFromObject(o);                                   // remember the solid pieces (walls, piers, stacks) so no tree grows inside one
    const sh = bb.max.y - bb.min.y, sa = (bb.max.x - bb.min.x) * (bb.max.z - bb.min.z);
    if (sh > 1.2 && sa < 600 && sa > .02) { const s = [bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.min.y, bb.max.y];
      for (let i = Math.floor(s[0] / SG); i <= Math.floor(s[1] / SG); i++) for (let j = Math.floor(s[2] / SG); j <= Math.floor(s[3] / SG); j++) { const k = i + ',' + j; if (!solid.has(k)) solid.set(k, []); solid.get(k).push(s); } }
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k);
    g.applyMatrix4(o.matrixWorld);
    if (store) { const ext = Math.max(bb.max.x - bb.min.x, sh, bb.max.z - bb.min.z); store.add(o.material, g, store.sizeClass(ext, g.attributes.position.count / 3), (bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2); return; }
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
  });
  for (const t of mine) if (!(solid.get(Math.floor(t.x / SG) + ',' + Math.floor(t.z / SG)) || []).some(s => t.x > s[0] + .15 && t.x < s[1] - .15 && t.z > s[2] + .15 && t.z < s[3] - .15 && s[4] < t.y + 1 && s[5] > t.y + 1.5)) trees.push(t);
  if (store) return null;
  const out = new THREE.Group();
  for (const [mat, list] of buckets) out.add(mergeGeos(mat, list));
  return out;
}
