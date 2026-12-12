// harbor.js: waterfront buildings (warehouses, bazaar), the harbour works (quay, piers, moles, lighthouse,
// cranes), the round war harbour, and ship models.
import { THREE, M, TX, rnd, pick, box, cyl, roof, column, colonnade, steps, bld, lot, tree, mk, G, marker, mergeGeos } from '../kit.js';
import { compact, trackMoving } from '../lod.js';
import * as DT from './details.js';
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
  const g = bld(p, 'Pharos', 'The great lighthouse of Atlantis, over 110 m tall on its own rocky island, after the Pharos of Alexandria: a square tower, an octagonal middle and a round lantern with Poseidon on top. A fire burns at the summit by night; a bronze mirror flashes by day. Sailors see it 50 km out to sea.', x, z); g.position.y = y; g.scale.setScalar(s);
  box(g, M.stone, 0, 0, 22, 22, 3);
  box(g, M.white, 0, 0, 16, 16, 24, 3); box(g, M.marble, 0, 0, 17.5, 17.5, 1.2, 27);
  for (let y2 = 6; y2 < 26; y2 += 4) for (const [a, b] of [[0, 8.05], [8.05, 0], [0, -8.05], [-8.05, 0]]) box(g, M.dark, a, b, a ? .1 : 1, a ? 1 : .1, 1.6, y2);
  mk(g, new THREE.CylinderGeometry(5.2, 6, 14, 8).translate(0, 7, 0), M.white, 0, 28.2, 0);
  mk(g, G.disc, M.marble, 0, 42.2, 0, 6, .8, 6);
  cyl(g, M.white, 0, 0, 3.4, 7, 43);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; column(g, Math.cos(a) * 3.4, Math.sin(a) * 3.4, 50, 3, .3); }
  mk(g, G.sph, M.fire, 0, 51.4, 0, 2, 1.6, 2);
  mk(g, G.cone, M.roofC, 0, 53, 0, 4, 2.2, 4);
  mk(g, G.cone, M.bronze, 0, 55, 0, .9, 3.4, .8); mk(g, G.col, M.bronze, 0, 57.6, 0, .4, 1.2, .35); mk(g, G.sph, M.bronze, 0, 59.1, 0, .32, .38, .32);   // Poseidon on the summit
  mk(g, G.col, M.bronze, .9, 55, .2, .07, 6, .07); for (const t of [-.3, 0, .3]) mk(g, G.col, M.bronze, .9 + t, 60.6, .2, .05, .7, .05);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { mk(g, G.col, M.bronze, a * 7.6, 27, b * 7.6, .8, 1.6, .6); mk(g, G.sph, M.bronze, a * 7.6, 28.8, b * 7.6, .45, .45, .45); }   // tritons on the corners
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
  for (const z of [-zr + 20, -40, 50, 92]) crane(g, q1 - 3, z, 0);
  shipyard(g, sea, q0, q1, zr);
  // the customs house: every cargo landed pays the portorium before it leaves the quay
  const cu = bld(g, 'Customs house', 'Statio portorii. Goods landed here paid the portorium, a harbour due of about 2.5 percent of their value (the quadragesima). Merchants queue with their manifests; the clerk weighs, counts and takes the coin for the treasury.', q0 + 3, 75);
  box(cu, M.plaster, 0, 0, 3.6, 6, 3.4); roof(cu, M.roofA, 0, 0, 3.6, 6, 3.4, 1.2);
  box(cu, M.wood, 3.9, 0, .9, 2.6, .9); mk(cu, G.sph, M.gold, 3.9, .95, .6, .16, .12, .16);
  for (const s of [-1, 1]) goods(cu, 5.5, s * 5, 5, 1.2);
  marker(g, q0 + 7.5, 75, { kind: 'pay', n: 7, look: 'citizen', clerk: 'master', amount: 4, what: 'harbour dues on a cargo (2.5%)' }, .1, Math.PI / 2);
  for (let i = 0; i < 14; i++) goods(g, q0 + 4 + rnd() * 12, -zr + 10 + rnd() * (zr + 40), 5, 1.5);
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
  // the Pharos on its own rocky islet, joined to the north mole by a causeway
  const lx = out + 34, lz = -80, top = sea + 1.6;
  cyl(g, M.stone, lx, lz, 34, 14, sea - 12.4);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rnd() * .2, r = 33 + rnd() * 3; mk(g, G.sph, M.mazeStone, lx + Math.cos(a) * r, sea - 1.5, lz + Math.sin(a) * r, 3 + rnd() * 3, 2.4 + rnd() * 2, 3 + rnd() * 3); }
  const cl = Math.hypot(lx - out, lz + 45) - 30, ca = Math.atan2(lx - out, lz + 45);
  mk(g, G.box, M.stone, out + Math.sin(ca) * cl / 2, sea - 6, -45 + Math.cos(ca) * cl / 2, 7, 7.4, cl + 4, ca);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; mk(g, G.box, M.wall, lx + Math.cos(a) * 31.5, top, lz + Math.sin(a) * 31.5, 1.2, 3.2, 8.4, -a); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; cyl(g, M.wall, lx + Math.cos(a) * 31.5, lz + Math.sin(a) * 31.5, 2.6, 6.5, top); }
  lighthouse(g, lx, lz, top, 1.9);
  for (const s of [-1, 1]) { const t = bld(g, 'Harbour tower', 'Guards the harbour mouth. A chain could be raised between the towers.', out + 2, s * 42); t.position.y = sea; box(t, M.wall, 0, 0, 8, 8, 16); roof(t, M.roofC, 0, 0, 8, 8, 16, 3); }
}

// Round war harbour (a cothon): ship sheds ring a basin around an island with the admiral's tower.
// Shipyard at the south end of the quay: two slipways with hulls on the stocks, timber, a shed,
// and the harbour market where shipwrights, sailors and fishermen trade.
function shipyard(p, sea, q0, q1, zr) {
  const y = bld(p, 'Shipyard', 'Shipwrights build hulls shell-first on the slipways, then slide them down into the harbour.', 0, 0);
  for (const z of [128, 152]) {
    const len = 40, drop = 2.2 - sea, ang = Math.atan2(drop, len), cx = q1 + len / 2 - 8, cy = -drop / 2;
    const ramp = new THREE.Group(); ramp.position.set(cx, cy, z); ramp.rotation.z = -ang; y.add(ramp);
    box(ramp, M.wood, 0, 0, len, 7, .5, -.5);
    for (let x = -len / 2 + 2; x < len / 2; x += 3) box(ramp, M.dark, x, 0, .4, 6, .3);
    box(ramp, M.wood, 0, 0, 24, .5, .7);                                          // keel
    for (let x = -11; x <= 11; x += 1.6) {                                         // ribs, tapering to bow and stern
      const k = 1 - Math.pow(Math.abs(x) / 12, 2), hw = 1 + 2 * k, h = 1.6 + 1.4 * k;
      for (const sd of [-1, 1]) { const r = mk(ramp, G.box, M.wood, x, .5, sd * hw * .6, .25, h, .25); r.rotation.x = -sd * .45; }
    }
    for (let x = -9; x <= 3; x += 1.6) { const k = 1 - Math.pow(Math.abs(x) / 12, 2); for (const sd of [-1, 1]) { const pl = mk(ramp, G.box, M.shutter, x, .6, sd * (.9 + 1.4 * k), 1.6, .9 + 1.2 * k, .12); pl.rotation.x = -sd * .45; } }
    for (const x of [-12, -4, 4, 12]) for (const sd of [-1, 1]) box(ramp, M.wood, x, sd * 4.2, .2, .2, 5.5);   // scaffolding
    box(ramp, M.wood, 0, 4.2, 26, .9, .15, 3.2); box(ramp, M.wood, 0, -4.2, 26, .9, .15, 3.2);
    for (const x of [-7, 2]) for (const sd of [-1, 1]) marker(ramp, x, sd * 2.7, { kind: 'work', job: 'wright' }, 0, sd > 0 ? Math.PI : 0);
  }
  box(y, M.plaster2, q0 + 6, 140, 10, 34, 5); roof(y, M.roofC, q0 + 6, 140, 10, 34, 5, 2);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - (i % 2); k++) mk(y, G.col, M.wood, q0 + 13 + k * .5, .25, 158 + i * 2.4, .25, 6, .25).rotation.x = Math.PI / 2;
  DT.shipArch(p, (q0 + q1) / 2, 119, 0, 0, q1 - q0 - 2);
  const m = bld(p, 'Harbour market', 'Waterfront market by the shipyard: fresh fish, rope, sailcloth, pitch, amphorae of wine and oil straight off the ships.', 0, 0);
  const awn = [M.awning, M.awning2, M.ochre, M.green, M.purple];
  for (let z = 58; z < 118; z += 5.5) for (const x of [q0 + 4.5, q0 + 11]) {
    if (Math.abs(z - 92) < 4 || rnd() < .1) continue;
    box(m, M.wood, x, z, 2.8, 1.5, .9);
    for (const c of [-1, 1]) box(m, M.wood, x + c * 1.3, z - .7, .12, .12, 2.6);
    mk(m, G.box, pick(awn), x, 2.6, z + .2, 3.2, .08, 3, 0).rotation.x = -.18;
    if (rnd() < .5) for (let k = 0; k < 5; k++) mk(m, G.sph, M.sky, x - 1 + k * .5, 1, z, .22, .1, .12);      // fish on the slab
    else goods(m, x, z + 1.4, 3, .7);
  }
  marker(m, q0 + 8, 88, { kind: 'crowd', r: 12, n: 45 });
  // the ship master's office: he walks the yard checking the hulls, the quay and the market
  const o = bld(p, 'Ship master\'s office', 'The ship master runs the yard: orders timber, checks every hull on the slipways, sets launch days and keeps the register of ships and crews. His lookout over the door watches the harbour mouth.', q0 + 5, 164);
  box(o, M.plaster, 0, 0, 8, 6, 7); roof(o, M.roofA, 0, 0, 8, 6, 7, 1.8);
  box(o, M.dark, 0, -3.02, 1.2, .1, 2.2); for (const x of [-2.6, 2.6]) box(o, M.blue, x, -3.02, .8, .1, .9, 4.4);
  box(o, M.wood, 0, -3.6, 4, 1.2, .15, 3.6); for (const x of [-1.9, 1.9]) box(o, M.wood, x, -4.1, .12, .12, 1, 3.7);
  marker(p, q0 + 5, 159.5, { kind: 'work', job: 'master', floor: -sea + .1, route: [[0, 0], [10, -1.5], [12, -30], [12, -8], [17, -60], [3, -70], [3, -39.5], [10, -38.5], [10, -1.5]] }, 0, 0);
}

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
const pirateSail = new THREE.MeshLambertMaterial({ color: 0x2a2228, side: THREE.DoubleSide });
const hulls = {};
// small fishing boat: open hull, short mast with the sail furled, oars shipped, a basket of fish
function makeBoat() {
  const s = new THREE.Group();
  hulls.boat ??= hullGeo(7, 1.1, 2.3, .6);
  const hull = new THREE.Mesh(hulls.boat, M.wood); hull.position.y = .2; s.add(hull);
  mk(s, G.box, M.shutter, 0, .62, 0, 5.4, .08, 1.8);
  mk(s, G.col, M.wood, 1, .6, 0, .07, 4.4, .07); mk(s, G.box, M.linen, 1, 4.3, 0, .22, .22, 3.4);
  for (const sd of [-1, 1]) { const o = mk(s, G.box, M.wood, -1.6, .85, sd * 1.5, .08, .08, 2.6); o.rotation.x = sd * .35; }
  mk(s, G.box, M.hay, 1.8, .7, .3, .6, .35, .6); for (let k = 0; k < 3; k++) mk(s, G.sph, M.sky, 1.6 + k * .2, 1.05, .3, .14, .06, .07);
  s.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return trackMoving(compact(s, mergeGeos), 1100);       // one mesh per material, drawn within 1.1 km
}
export function makeShip(type = 'merchant') {
  if (type === 'boat') return makeBoat();
  const s = new THREE.Group(), tri = type === 'trireme', pir = type === 'pirate', war = type === 'galley' || pir || tri;
  const L = tri ? 35 : pir ? 24 : war ? 30 : 18, Wd = tri ? 4.8 : war ? 4.2 : 6, H = tri ? 2.8 : war ? 2.2 : 3;
  hulls[type] ??= hullGeo(L, H, Wd, war ? 1.2 : 2.2);
  const hull = new THREE.Mesh(hulls[type], war ? M.dark : M.wood); hull.position.y = H / 2 - .6; s.add(hull);
  mk(s, G.box, M.wood, 0, H - .6, 0, L * .8, .15, Wd * .8);
  mk(s, G.col, M.wood, war ? 0 : 1, H - .6, 0, .2, war ? 12 : 14, .2);
  mk(s, G.box, M.wood, war ? 0 : 1, war ? 10.5 : 12.5, 0, .2, .2, war ? 9 : 11);
  if (tri) {
    mk(s, G.box, M.linen, 0, 10.2, 0, .5, .5, 8.6);                                       // sail furled for rowing
    for (const sd of [-1, 1]) {
      mk(s, G.box, M.wood, 0, H - 1.3, sd * (Wd / 2 + .35), L * .66, .5, .7);               // outrigger for the top bank
      mk(s, G.box, M.red, 0, H - 2, sd * (Wd / 2 - .05), L * .7, .35, .1);
      mk(s, G.disc, M.white, L / 2 - 1.6, H - 1.2, sd * (Wd * .2), .35, .1, .35).rotation.x = Math.PI / 2;   // painted eyes
    }
    mk(s, G.box, M.bronze, L / 2 + .7, -.4, 0, 2.2, .8, .8);
    const st = mk(s, G.box, M.wood, -L / 2 + .5, H, 0, .3, 2.6, .3); st.rotation.z = .6;
    s.userData.oars = { L: L * .62, Wd, H };
  } else {
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(war ? 8.4 : 10.5, war ? 6 : 8), pir ? pirateSail : sailMat);
    if (pir) { mk(s, G.box, M.red, 0, 12, .9, .05, .6, 1.6); mk(s, G.sph, M.red, .2, 7.4, 0, 1.1, 1.1, .1).rotation.y = Math.PI / 2; }
    sail.position.set(war ? .2 : 1.2, war ? 7.4 : 8.4, 0); sail.rotation.y = Math.PI / 2; s.add(sail);
  }
  if (war && !tri) {
    for (let i = -L / 3; i <= L / 3; i += 1.4) for (const sd of [-1, 1]) { const o = mk(s, G.box, M.wood, i, H - 1.2, sd * (Wd / 2 + 1.6), .12, .12, 4); o.rotation.x = sd * .35; }
    mk(s, G.box, M.bronze, L / 2 + .6, 0, 0, 2, .7, .7);
    mk(s, G.box, M.red, 0, H - .5, 0, L * .7, .5, .12).position.z = Wd / 2 - .3;
  } else if (!war) {
    const neck = mk(s, G.col, M.wood, -L / 2 + .6, H + 1, 0, .25, 2.2, .25); neck.rotation.z = .5;
    box(s, M.wood, -L / 2 + 3, 0, 3, Wd * .7, 1.6, H - .5);
    for (let i = 0; i < 6; i++) { mk(s, G.col, M.amphora, -3 + i * 1.1, H - .5, (rnd() - .5) * 2, .25, .8, .25); }
  }
  s.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return trackMoving(compact(s, mergeGeos), 2400);       // ships stay in sight across the whole map
}
