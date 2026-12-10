// terrain.js: height field, ground colours (grass, farm fields, rock, sand), sea, roads and tree instancing.
import { THREE, rnd, TX } from './kit.js';

function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, o = 5) { let t = 0, a = 1, f = 1, n = 0; for (let i = 0; i < o; i++) { t += vn(x * f, z * f) * a; n += a; a *= .5; f *= 2.03; } return t / n; }
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Raw landscape: a round island with a central mountain, rolling hills and a ragged coast.
function raw(x, z, W) {
  const I = W.island, dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz);
  let h = 10 + (fbm(x * .0028 + 3, z * .0028 + 9) - .5) * 45 + (fbm(x * .012, z * .012) - .5) * 6;
  h += Math.pow(Math.max(0, 1 - d / (I.r * .5)), 1.5) * 190 * (.55 + .8 * fbm(x * .01 + 5, z * .01));
  const a = Math.atan2(dz, dx), rc = I.r + (fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) - .5) * 140;
  h -= sm(rc - 120, rc + 30, d) * (h + 16);
  return h;
}
// Terraces: a city can step down toward the sea in columns of blocks (see world.js `terrace`).
// Returns the extra height of the column holding local x. forTerrain shifts the step so the
// smoothed ground always sits under the higher platform, never poking through the lower one.
export function terraceH(T, lx, forTerrain = false) {
  if (!T.terrace) return 0;
  const { N, P, rise } = T.terrace;
  const bi = Math.max(-N, Math.min(N - 1, Math.floor((lx + (forTerrain ? 11 : 0)) / P)));
  return (bi >= 0 ? N - 1 - bi : N - 2 - bi) * rise;
}
// Height function: raw land, flattened (or terraced) under settlements and sites, then carved basins.
export function makeHeight(W) {
  const flats = [...W.settlements, ...(W.sites || [])].filter(f => f.flat !== false);
  for (const T of W.settlements) T.y ??= Math.max(raw(T.x, T.z, W), T.minY ?? 4);
  for (const S of W.sites || []) { const A = S.anchor && W.settlements.find(t => t.id === S.anchor); S.y ??= A ? A.y : Math.max(raw(S.x, S.z, W), S.minY ?? 4); }
  const carves = [];
  for (const c of W.carves || []) {
    carves.push(c);
    if (c.to) { const L = Math.hypot(c.to[0] - c.x, c.to[1] - c.z); for (let t = 0; t <= L; t += c.w / 2) carves.push({ x: c.x + (c.to[0] - c.x) * t / L, z: c.z + (c.to[1] - c.z) * t / L, r: c.w / 2 }); }
  }
  return (x, z) => {
    let h = raw(x, z, W);
    for (const f of flats) {
      const d = Math.max(Math.abs(x - f.x), Math.abs(z - f.z)), w = 1 - sm(f.r + 4, f.r + 70, d);
      if (w > 0) h += (f.y + terraceH(f, x - f.x, true) - h) * w;
    }
    for (const c of carves) { const e = Math.hypot(x - c.x, z - c.z); if (e < c.r + 14) h = Math.min(h, -7 + (h + 7) * sm(c.r - 3, c.r + 14, e)); }
    return h;
  };
}
export const slope = (H, x, z) => { const e = 2; return Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e); };

// Farm fields in a ring around each settlement. Returns 0 (none) or a field colour index.
export function field(W, x, z) {
  for (const T of W.settlements) {
    const d = Math.max(Math.abs(x - T.x), Math.abs(z - T.z));
    if (d < T.r + 14 || d > T.r + (T.farmland || 200)) continue;
    const fx = (x - T.x) / 38, fz = (z - T.z) / 52, cx = Math.floor(fx), cz = Math.floor(fz);
    if (fx - cx < .06 || fz - cz < .05) return 0;       // hedgerow / track
    const h = hash(cx + T.x * .013, cz - T.z * .017);
    if (h < .62) return 1 + ((h * 37) | 0) % 4;
  }
  return 0;
}
export const inSettlement = (W, x, z, pad = 0) => [...W.settlements, ...(W.sites || [])].some(T => Math.max(Math.abs(x - T.x), Math.abs(z - T.z)) < T.r + pad);

export function buildTerrain(scene, H, W) {
  const S = W.size, N = 340, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); g.translate(W.island.x, 0, W.island.z);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  const nor = g.attributes.normal, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const C = h => new THREE.Color(h);
  const sand = C(0xd9cb9c), g1 = C(0x83a44c), g2 = C(0x5e8a3a), dry = C(0xa9a65e), rock = C(0x8d877a), town = C(0x93ad5c);
  const fields = [null, C(0xcfb560), C(0x98b04e), C(0x8f7149), C(0xb7b45c)];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i);
    if (y < 1.6) c.copy(sand);
    else {
      c.copy(g1).lerp(g2, fbm(x * .015, z * .015)).lerp(dry, sm(20, 60, y) * .7);
      const f = field(W, x, z); if (f && ny > .93) c.copy(fields[f]).lerp(g2, fbm(x * .1, z * .1) * .25);
      if (inSettlement(W, x, z, 2)) c.copy(town);
      c.lerp(rock, Math.max(sm(.85, .65, ny), sm(70, 110, y)));
    }
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const gt = TX.ground.clone(); gt.repeat.set(S / 9, S / 9); gt.needsUpdate = true;
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: gt })); m.receiveShadow = true; scene.add(m);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshPhongMaterial({ color: 0x2b7fae, shininess: 80, specular: 0x9fd6f0, transparent: true, opacity: .9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0; scene.add(sea);
  return { ground: m, sea };
}

// A winding path from a to b, sampled every 5 m.
export function path(a, b, wob = 30, step = 5) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(L / step)), px = -dz / L, pz = dx / L, pts = [];
  const f = .5 + rnd();
  for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * Math.PI * 2 * f) * Math.sin(t * Math.PI) * wob; pts.push([a[0] + dx * t + px * o, a[1] + dz * t + pz * o]); }
  return pts;
}
const roadMat = new THREE.MeshLambertMaterial({ color: 0xb8aa8a, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export function buildRoad(scene, H, pts, w = 7) {
  const P = [];
  const side = i => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const [x, z] = pts[i]; return [[x - dz * w / 2, z + dx * w / 2], [x + dz * w / 2, z - dx * w / 2]]; };
  const v = ([x, z]) => [x, Math.max(H(x, z), .2) + .25, z];
  for (let i = 0; i < pts.length - 1; i++) {
    const [l0, r0] = side(i), [l1, r1] = side(i + 1);
    P.push(...v(l0), ...v(r0), ...v(l1), ...v(r0), ...v(r1), ...v(l1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; scene.add(m);
}

// Countryside trees: forests on hills, scattered cypress and pines, cypress rows along roads.
export function scatterTrees(H, W, trees, roads) {
  for (let i = 0; i < 9000; i++) {
    const x = W.island.x + (rnd() - .5) * W.size * .95, z = W.island.z + (rnd() - .5) * W.size * .95, h = H(x, z);
    if (h < 2.5 || h > 150 || inSettlement(W, x, z, 12) || field(W, x, z) || slope(H, x, z) > .8) continue;
    const forest = fbm(x * .008 + 7, z * .008) > .55;
    if (!forest && rnd() > .12) continue;
    trees.push({ x, z, y: h, type: forest ? (rnd() < .6 ? 'pine' : 'oak') : (rnd() < .5 ? 'cypress' : 'olive'), s: .8 + rnd() * .6 });
  }
  for (const pts of roads) for (let i = 2; i < pts.length - 1; i += 3) {
    const [x, z] = pts[i], [x2, z2] = pts[i + 1], l = Math.hypot(x2 - x, z2 - z) || 1;
    for (const s of [-1, 1]) {
      if (rnd() < .45) continue;
      const tx = x + (-(z2 - z) / l) * 7 * s, tz = z + ((x2 - x) / l) * 7 * s;
      if (!inSettlement(W, tx, tz, 8) && H(tx, tz) > 1.5) trees.push({ x: tx, z: tz, y: H(tx, tz), type: 'cypress', s: .9 + rnd() * .4 });
    }
  }
}

// One InstancedMesh per tree part.
export function buildTrees(scene, list) {
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const kinds = {
    cypress: { geo: new THREE.SphereGeometry(1, 8, 6).translate(0, 1, 0), sc: [1.25, 5.2, 1.25], y: 0, hue: [.28, .35, .16] },
    pine: { geo: new THREE.SphereGeometry(1, 9, 5).translate(0, 0, 0), sc: [4.2, 1.6, 4.2], y: 7.5, hue: [.25, .4, .2] },
    oak: { geo: new THREE.IcosahedronGeometry(1, 1), sc: [3.4, 3, 3.4], y: 4.5, hue: [.22, .42, .22] },
    olive: { geo: new THREE.IcosahedronGeometry(1, 1), sc: [2.4, 1.8, 2.4], y: 2.8, hue: [.18, .22, .38] },
  };
  const trunkGeo = new THREE.CylinderGeometry(.2, .32, 1, 6).translate(0, .5, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, lam(0x5c4330), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color(); let ti = 0;
  for (const [k, K] of Object.entries(kinds)) {
    const items = list.filter(t => t.type === k); if (!items.length) continue;
    const im = new THREE.InstancedMesh(K.geo, lam(0xffffff), items.length);
    items.forEach((t, i) => {
      o.position.set(t.x, t.y + K.y * t.s + (k === 'cypress' ? .3 : 0), t.z); o.rotation.set(0, rnd() * 6, 0); o.scale.set(K.sc[0] * t.s, K.sc[1] * t.s, K.sc[2] * t.s);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      c.setHSL(K.hue[0] + rnd() * .04, K.hue[1], K.hue[2] + rnd() * .06); im.setColorAt(i, c);
      if (k !== 'cypress') { o.position.set(t.x, t.y, t.z); o.scale.set(t.s, K.y * t.s, t.s); o.updateMatrix(); trunks.setMatrixAt(ti++, o.matrix); }
    });
    im.castShadow = im.receiveShadow = true; scene.add(im);
  }
  trunks.count = ti; trunks.castShadow = true; scene.add(trunks);
}
