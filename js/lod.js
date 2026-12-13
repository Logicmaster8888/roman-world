// lod.js: detail by distance. Everything is cut into tiles, and each piece is drawn only inside its ring:
//   near ring (under RING.tiny from the camera): every small thing, down to cups, lamps and shields
//   middle ring (under RING.small): carts, stalls, statues, doors and windows
//   far ring: only the big shapes (walls, roofs, temples, towers), the town's silhouette
// The same rings thin the wheat, vines and trees, choose the ground's mesh and decide which people get drawn.
// Distances run from the camera to the nearest edge of a tile, so a tile switches as a whole.
import { THREE } from './kit.js';

export const RING = { tiny: 190, small: 650, wheat: 650, vines: 850, trees: 800, people: 720 };
export const VIEW = { x: 0, y: 0, z: 0 };                    // the camera, refreshed every frame
const items = [];                                            // { obj, x, y, z, r, near, far }
const thins = [];
export const lodStats = { pieces: 0, drawn: 0, tiles: 0, big: 0 };

// draw obj only when the camera is between near and far metres from its bounding sphere
export function track(obj, near, far) {
  const g = obj.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const s = g.boundingSphere; obj.updateMatrixWorld(true);
  const c = s.center.clone().applyMatrix4(obj.matrixWorld);
  items.push({ obj, x: c.x, y: c.y, z: c.z, r: s.radius, near, far });
}

// An InstancedMesh that keeps only the copies inside [near, far) of the camera. The full set is kept aside
// and refilled when the camera has moved far enough to matter.
export function thin(im, near, far, step = 20) {
  const n = im.count, M = im.instanceMatrix.array.slice(0, n * 16), C = im.instanceColor ? im.instanceColor.array.slice(0, n * 3) : null;
  im.computeBoundingSphere();                                // computed once over every copy, so culling never cuts a far one
  const T = { im, n, M, C, near, far, step, at: null };
  thins.push(T); return T;
}
function refill(T) {
  const { im, n, M, C, near, far } = T, A = im.instanceMatrix.array, B = C && im.instanceColor.array, n2 = near * near, f2 = far * far;
  let k = 0;
  for (let i = 0; i < n; i++) {
    const dx = M[i * 16 + 12] - VIEW.x, dy = M[i * 16 + 13] - VIEW.y, dz = M[i * 16 + 14] - VIEW.z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < n2 || d2 >= f2) continue;
    for (let j = 0; j < 16; j++) A[k * 16 + j] = M[i * 16 + j];
    if (C) { B[k * 3] = C[i * 3]; B[k * 3 + 1] = C[i * 3 + 1]; B[k * 3 + 2] = C[i * 3 + 2]; }
    k++;
  }
  im.count = k; im.instanceMatrix.needsUpdate = true; if (C) im.instanceColor.needsUpdate = true;
  im.visible = k > 0;
}

export function updateLOD(camera) {
  const p = camera.position; VIEW.x = p.x; VIEW.y = p.y; VIEW.z = p.z;
  let drawn = 0;
  for (const it of items) {
    const d = Math.max(0, Math.hypot(it.x - p.x, it.y - p.y, it.z - p.z) - it.r), on = d >= it.near && d < it.far;
    it.obj.visible = on; if (on) drawn++;
  }
  for (const M of movers) { const o = M.obj.position; M.obj.visible = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < M.far; }
  for (const T of thins) {
    const a = T.at;
    if (!a || Math.abs(a.x - p.x) + Math.abs(a.y - p.y) + Math.abs(a.z - p.z) > T.step) { T.at = { x: p.x, y: p.y, z: p.z }; refill(T); }
  }
  lodStats.pieces = items.length; lodStats.drawn = drawn;
}

// true when a point is inside the people ring (figures and citizens use this)
export const nearView = (x, y, z, ring = RING.people) => { const dx = x - VIEW.x, dy = y - VIEW.y, dz = z - VIEW.z; return dx * dx + dy * dy + dz * dz < ring * ring; };

// ---------- chunked baking: geometry from many buildings, merged per material, tile and size ----------
// size class 0: tiny detailed pieces (under 1.3 m and more than a plain box), 1: small (under 4 m), 2: big
export const sizeClass = (ext, tris) => ext < 1.3 && tris > 12 ? 0 : ext < 4 ? 1 : 2;
// Plain coloured Lambert materials (no texture, glow, transparency or offset) all draw the same way, so their
// pieces can share one material per side with the colour in the vertices: far fewer draw calls per tile.
const VC = {};
const plain = m => m.isMeshLambertMaterial && !m.map && !m.transparent && m.opacity === 1 && !m.vertexColors && !(m.emissive && m.emissive.getHex()) && !m.alphaTest && !m.polygonOffset && !m.flatShading && !m.wireframe && !m.userData.keep;
const TILE = [100, 100, 200], FAR = [() => RING.tiny, () => RING.small, () => Infinity];
// a plain coloured material: its colour goes into the vertices and the piece shares one material per side
function prep(mat, g) {
  if (!plain(mat)) return mat;
  const n = g.attributes.position.count, C = new Float32Array(n * 3), c = mat.color;
  for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return VC[mat.side] ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: mat.side });
}
// every mesh under root (except those in keep) as world-space geometry with its draw material
function flatten(root, keep) {
  root.updateMatrixWorld(true); const out = [];
  root.traverse(o => {
    if (!o.isMesh || keep.has(o)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(o.matrixWorld); out.push({ mat: prep(o.material, g), g, o });
  });
  return out;
}
const byMat = list => { const m = new Map(); for (const { mat, g } of list) { if (!m.has(mat)) m.set(mat, []); m.get(mat).push(g); } return m; };

// A ship, boat or cart: merge its fixed parts into one mesh per draw material, in its own frame, so it costs a few
// draw calls instead of dozens. Parts in keep (turning wheels) stay as they are.
export function compact(group, merge, keep = []) {
  const K = new Set(keep), pos = group.position.clone(), rot = group.rotation.clone(), sc = group.scale.clone(), par = group.parent;
  if (par) par.remove(group);
  group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.set(1, 1, 1);
  const list = flatten(group, K);
  for (const { o } of list) o.parent.remove(o);
  for (const [mat, gs] of byMat(list)) group.add(merge(mat, gs));
  group.position.copy(pos); group.rotation.copy(rot); group.scale.copy(sc); if (par) par.add(group);
  return group;
}
// things that move (ships, boats, carts): shown only within far metres of the camera
const movers = [];
export function trackMoving(obj, far) { movers.push({ obj, far }); return obj; }

// Buildings put up while the game runs (new houses on plots) join a 200 m tile, and the tile is re-merged.
export function liveTiles(scene, merge, size = 200) {
  const tiles = new Map(), where = new Map();
  const rebuild = t => {
    for (const m of t.meshes) { scene.remove(m); m.geometry.dispose(); } t.meshes = [];
    const all = []; for (const list of t.items.values()) for (const it of list) all.push({ mat: it.mat, g: it.g.clone() });
    for (const [mat, gs] of byMat(all)) { const m = merge(mat, gs); scene.add(m); t.meshes.push(m); }
  };
  return {
    add(id, group) {
      const key = Math.floor(group.position.x / size) + ',' + Math.floor(group.position.z / size);
      let t = tiles.get(key); if (!t) tiles.set(key, t = { items: new Map(), meshes: [] });
      t.items.set(id, flatten(group, new Set()).map(({ mat, g }) => ({ mat, g }))); where.set(id, t); rebuild(t);
    },
    remove(id) { const t = where.get(id); if (!t) return; for (const it of t.items.get(id) || []) it.g.dispose(); t.items.delete(id); where.delete(id); rebuild(t); },
  };
}

export function chunkStore() {
  const buckets = new Map();
  return {
    sizeClass,
    add(mat, g, cls, cx, cz) {
      mat = prep(mat, g);
      const t = TILE[cls], key = mat.uuid + '|' + cls + '|' + Math.floor(cx / t) + ',' + Math.floor(cz / t);
      let b = buckets.get(key); if (!b) buckets.set(key, b = { mat, cls, list: [] });
      b.list.push(g);
    },
    build(merge) {
      const out = new THREE.Group();
      for (const b of buckets.values()) {
        const m = merge(b.mat, b.list); out.add(m);
        if (b.cls < 2) track(m, 0, FAR[b.cls]()); else lodStats.big++;
      }
      lodStats.tiles = buckets.size; buckets.clear(); return out;
    },
  };
}
