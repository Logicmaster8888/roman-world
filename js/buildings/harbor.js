// harbor.js: waterfront buildings (warehouses, bazaar), the harbour works (quay, piers, moles, lighthouse,
// cranes), the round war harbour, and ship models.
import { THREE, M, TX, rnd, pick, box, cyl, roof, column, colonnade, steps, bld, lot, tree, mk, G, marker } from '../kit.js';
import { courtRing } from './roman.js';
import { goods } from './civic.js';

export function horrea(p, L) {
  const { g, w, d } = lot(p, 'Horrea', 'Warehouse for grain, wine and oil unloaded from the ships.', L);
  courtRing(g, w - 1.5, d - 1.5, 6.5, 6, M.roofC);
  box(g, M.dirt, 0, 0, w - 14, d - 14, .12);
  goods(g, 0, 0, 14, (Math.min(w, d) - 16) / 2);
  for (let x = -w / 2 + 3; x < w / 2 - 2; x += 3) box(g, M.dark, x, (d - 1.5) / 2 + .02, 1.6, .15, 2.6);
}

// Open-air bazaar: aisles of stalls under coloured awnings, piled with goods. Crowds gather here.
export function bazaar(p, L) {
  const { g, w, d } = lot(p, 'Bazaar', 'The great market of Atlantis: spices, cloth, pottery, fish and fruit from every shore.', L);
  box(g, M.pave, 0, 0, w, d, .14);
  const awn = [M.awning, M.awning2, M.ochre, M.green, M.purple, M.red];
  for (let z = -d / 2 + 3; z < d / 2 - 2; z += 7) for (let x = -w / 2 + 2.5; x < w / 2 - 2; x += 3.4) {
    if (rnd() < .12) continue;
    const s = z % 14 < 7 ? 1 : -1;
    box(g, M.wood, x, z, 2.6, 1.6, .9, .14);
    for (const c of [-1, 1]) box(g, M.wood, x + c * 1.25, z - .7, .12, .12, 2.6, .14);
    mk(g, G.box, pick(awn), x, 2.6, z + .3, 3.1, .08, 3, 0).rotation.x = -.18;
    for (let k = 0; k < 4; k++) mk(g, G.sph, pick([M.fruit, M.green, M.amphora, M.ochre, M.cloth]), x - .9 + k * .6, 1.15, z + (rnd() - .5) * .6, .28, .22, .28);
    if (rnd() < .3) goods(g, x, z + 1.6, 3, .6);
  }
  for (let x = -w / 2 + 3; x < w / 2; x += 7) mk(g, G.box, pick(awn), x, 4.2, 0, 6, .06, d - 2, 0);   // shade cloths over the main aisle
  for (let x = -w / 2 + 3; x < w / 2; x += 7) for (const s of [-1, 1]) box(g, M.wood, x, s * (d / 2 - 1), .2, .2, 4.2);
  marker(g, 0, 0, { kind: 'crowd', r: Math.min(w, d) / 2 - 2, n: 70 });
}

// Pharos-style lighthouse: square base, octagonal middle, round lantern with a fire.
export function lighthouse(p, x, z, y = 0, s = 1) {
  const g = bld(p, 'Pharos', 'Three-tiered lighthouse. A fire burns at the top by night; a bronze mirror flashes by day.', x, z); g.position.y = y; g.scale.setScalar(s);
  box(g, M.stone, 0, 0, 22, 22, 3);
  box(g, M.white, 0, 0, 16, 16, 24, 3); box(g, M.marble, 0, 0, 17.5, 17.5, 1.2, 27);
  for (let y2 = 6; y2 < 26; y2 += 4) for (const [a, b] of [[0, 8.05], [8.05, 0], [0, -8.05], [-8.05, 0]]) box(g, M.dark, a, b, a ? .1 : 1, a ? 1 : .1, 1.6, y2);
  mk(g, new THREE.CylinderGeometry(5.2, 6, 14, 8).translate(0, 7, 0), M.white, 0, 28.2, 0);
  mk(g, G.disc, M.marble, 0, 42.2, 0, 6, .8, 6);
  cyl(g, M.white, 0, 0, 3.4, 7, 43);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; column(g, Math.cos(a) * 3.4, Math.sin(a) * 3.4, 50, 3, .3); }
  mk(g, G.sph, M.fire, 0, 51.4, 0, 2, 1.6, 2);
  mk(g, G.cone, M.roofC, 0, 53, 0, 4, 2.2, 4);
  mk(g, G.col, M.bronze, 0, 55.2, 0, .5, 3, .5); mk(g, G.sph, M.bronze, 0, 58.6, 0, .5, .5, .5);
  marker(g, 0, 0, { kind: 'beacon' }, 51.4);
  return g;
}

// Treadwheel crane on the quay.
function crane(p, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  for (const s of [-1, 1]) { const b = mk(g, G.box, M.wood, 0, 0, s * 1.6, .4, 11, .4); b.rotation.x = s * .18; }
  const jib = mk(g, G.box, M.wood, 2.5, 9.5, 0, .35, 7, .35); jib.rotation.z = -1.0;
  mk(g, new THREE.TorusGeometry(2, .25, 6, 16), M.wood, -1.2, 2.2, 0);
  mk(g, G.col, M.cloth, 6.5, 6.5, 0, .02, 4, .02);
  box(g, M.wood, 6.5, 0, 1.2, 1.2, 1, 5.5);
}

// Quay, piers, breakwater moles and lighthouse along the city's east side. Local origin = city centre.
export function harborWorks(p, L, S) {
  const g = bld(p, 'Harbour', 'Merchant harbour: stone quay, timber piers and two breakwaters around a calm basin.', 0, 0);
  const sea = -p.position.y, E = S.E, q0 = E + 4, q1 = E + 26, zr = E + 10;
  box(g, M.stone, (q0 + q1) / 2, 0, q1 - q0, 2 * zr, 6 - sea, sea - 6);
  box(g, M.pave, (q0 + q1) / 2, 0, q1 - q0, 2 * zr, .1);
  for (let z = -zr + 3; z < zr; z += 6) cyl(g, M.dark, q1 - .8, z, .3, .7);                     // bollards
  for (const z of [-zr + 20, -40, 50, zr - 30]) crane(g, q1 - 3, z, 0);
  for (let i = 0; i < 18; i++) goods(g, q0 + 4 + rnd() * 12, (rnd() - .5) * 2 * (zr - 10), 5, 1.5);
  // timber piers with moored ships
  const piers = [-110, -60, -5, 50, 105];
  for (const z of piers) {
    const len = 60 + rnd() * 20, dy = sea + 2.2;
    box(g, M.wood, q1 + len / 2, z, len, 4.5, .4, dy);
    for (let x = q1 + 3; x < q1 + len; x += 5) for (const s of [-1, 1]) box(g, M.wood, x, z + s * 2, .4, .4, dy - sea + 3, sea - 3);
    marker(g, q1 + len * .45, z + 9, { kind: 'ship', type: rnd() < .7 ? 'merchant' : 'galley', moored: true }, sea, Math.PI / 2 + (rnd() - .5) * .1);
    if (rnd() < .7) marker(g, q1 + len * .6, z - 9, { kind: 'ship', type: 'merchant', moored: true }, sea, -Math.PI / 2);
  }
  // breakwaters
  const mole = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      mk(g, G.box, M.stone, (x0 + x1) / 2, sea - 8, (z0 + z1) / 2, 10, 11.5, l + 1, a);
      mk(g, G.box, M.wall, (x0 + x1) / 2 + Math.cos(a) * 4.2 * Math.sign(z0 || 1), sea + 3.5, (z0 + z1) / 2 - Math.sin(a) * 4.2 * Math.sign(z0 || 1), 1.2, 2, l + 1, a);
    }
  };
  const out = q1 + 130;
  mole([[q0, -zr - 4], [q1 + 40, -zr - 10], [out - 30, -zr + 20], [out, -45]]);
  mole([[q0, zr + 4], [q1 + 40, zr + 10], [out - 30, zr - 20], [out, 45]]);
  lighthouse(g, out + 4, -50, sea - 1, .8);
  for (const s of [-1, 1]) { const t = bld(g, 'Harbour tower', 'Guards the harbour mouth. A chain could be raised between the towers.', out + 2, s * 42); t.position.y = sea; box(t, M.wall, 0, 0, 8, 8, 16); roof(t, M.roofC, 0, 0, 8, 8, 16, 3); }
}

// Round war harbour (a cothon): ship sheds ring a basin around an island with the admiral's tower.
export function cothon(p, L, S) {
  const g = bld(p, 'Naval harbour', 'Round war harbour. Galleys rest in covered sheds around the admiral\'s island.', 0, 0);
  const sea = -p.position.y, R = S.basin;
  const ring = (r0, r1, n, open) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; if (open !== null && Math.abs(Math.atan2(Math.sin(a - open), Math.cos(a - open))) < .25) continue;
      const rm = (r0 + r1) / 2, sh = new THREE.Group(); sh.position.set(Math.cos(a) * rm, 0, Math.sin(a) * rm); sh.rotation.y = -a + Math.PI / 2; g.add(sh);
      const wdt = 2 * Math.PI * rm / n - .4;
      box(sh, M.white2, 0, 0, wdt, r1 - r0, 4.5, sea - 1); roof(sh, M.roofA, 0, 0, wdt, r1 - r0, sea + 3.5, 1.6, true, .2);
      box(sh, M.dark, 0, -(r1 - r0) / 2 + .1, wdt - .8, .2, 3, sea - 1);
    }
  };
  ring(R - 10, R + 2, 30, S.mouth);
  cyl(g, M.stone, 0, 0, R * .32, 8, sea - 7);
  ring(R * .32 - 9, R * .32, 14, null);
  cyl(g, M.white, 0, 0, 4, 14, sea + 1); mk(g, G.cone, M.roofC, 0, sea + 15, 0, 5, 3, 5);
  box(g, M.white2, 0, 0, 9, 9, 6, sea + 1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; marker(g, Math.cos(a) * (R * .65), Math.sin(a) * (R * .65), { kind: 'ship', type: 'galley', moored: true }, sea, -a); }
}

// ---------- ships (not baked: they move) ----------
function hullGeo(L, H, Wd, rise) {
  const g = new THREE.BoxGeometry(L, H, Wd, 12, 2, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.abs(x) / (L / 2);
    p.setZ(i, z * (1 - Math.pow(t, 2.2)) * (y < 0 ? .55 : 1));
    p.setY(i, y + Math.pow(t, 2.5) * rise * (y > 0 ? 1 : .4));
  }
  g.computeVertexNormals(); return g;
}
const sailMat = new THREE.MeshLambertMaterial({ map: TX.sail, side: THREE.DoubleSide });
const hulls = {};
export function makeShip(type = 'merchant') {
  const s = new THREE.Group(), war = type === 'galley';
  const L = war ? 30 : 18, Wd = war ? 4.2 : 6, H = war ? 2.2 : 3;
  hulls[type] ??= hullGeo(L, H, Wd, war ? 1.2 : 2.2);
  const hull = new THREE.Mesh(hulls[type], war ? M.dark : M.wood); hull.position.y = H / 2 - .6; s.add(hull);
  mk(s, G.box, M.wood, 0, H - .6, 0, L * .8, .15, Wd * .8);
  mk(s, G.col, M.wood, war ? 0 : 1, H - .6, 0, .2, war ? 12 : 14, .2);
  mk(s, G.box, M.wood, war ? 0 : 1, war ? 10.5 : 12.5, 0, .2, .2, war ? 9 : 11);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(war ? 8.4 : 10.5, war ? 6 : 8), sailMat);
  sail.position.set(war ? .2 : 1.2, war ? 7.4 : 8.4, 0); sail.rotation.y = Math.PI / 2; s.add(sail);
  if (war) {
    for (let i = -10; i <= 10; i += 1.4) for (const sd of [-1, 1]) { const o = mk(s, G.box, M.wood, i, H - 1.2, sd * (Wd / 2 + 1.6), .12, .12, 4); o.rotation.x = sd * .35; }
    mk(s, G.box, M.bronze, L / 2 + .6, 0, 0, 2, .7, .7);
    mk(s, G.box, M.red, 0, H - .5, 0, L * .7, .5, .12).position.z = Wd / 2 - .3;
  } else {
    const neck = mk(s, G.col, M.wood, -L / 2 + .6, H + 1, 0, .25, 2.2, .25); neck.rotation.z = .5;
    box(s, M.wood, -L / 2 + 3, 0, 3, Wd * .7, 1.6, H - .5);
    for (let i = 0; i < 6; i++) { mk(s, G.col, M.amphora, -3 + i * 1.1, H - .5, (rnd() - .5) * 2, .25, .8, .25); }
  }
  s.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return s;
}
