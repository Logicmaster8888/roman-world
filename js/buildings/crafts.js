// crafts.js: trades and estates. The leather works and the armorer on the street of military crafts,
// the governor's palace, the horse farm and the wild herd, the mine, the water-powered sawmill,
// and the statues that stand at gates, crossroads and landmarks.
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, steps, rail, bld, lot, face, tree, mk, G, marker } from '../kit.js';
import * as DT from './details.js';

function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);
const HIDE = new THREE.MeshLambertMaterial({ color: 0xa8784a, side: THREE.DoubleSide }), LEATHER = new THREE.MeshLambertMaterial({ color: 0x6b4226 });
const OOZE = new THREE.MeshLambertMaterial({ color: 0x5a3a22 }), LIME = new THREE.MeshLambertMaterial({ color: 0xe8e4da });

// ---------------- the leather works ----------------
export function leatherWorks(p, L) {
  const { g, w, d } = lot(p, 'Leather works', 'A tannery and leather workshop (officina coriaria). Hides soak in lime to loosen the hair, are scraped clean on a sloping beam, then lie for months in pits of oak-bark liquor until they turn to leather. Pompeii had a tannery with rows of these pits. Curriers then oil the leather and cut it into shoes, hobnailed army boots (caligae), belts, sword scabbards, shield covers, saddles, harness, buckets and tents. A legion needed thousands of hides.', L);
  const W = w - 1.2, Dd = d - 1.2;
  box(g, M.dirt, 0, 0, W, Dd, .1);
  // the shop along the front (+z), open to the street, goods on show
  const fz = Dd / 2 - 3.2;
  box(g, M.ochreWall, 0, fz, W, 6, 5.2); roof(g, M.roofB, 0, fz, W, 6, 5.2, 1.6);
  for (let x = -W / 2 + 2.5; x < W / 2 - 1; x += 4.4) {
    box(g, M.dark, x, Dd / 2 - .17, 3.2, .06, 2.8);
    const aw = mk(g, G.box, pick([M.awning, M.awning2]), x, 3, Dd / 2 + .7, 3.8, .06, 1.6); aw.rotation.x = .25;
    box(g, M.wood, x, Dd / 2 + .4, 2.6, .6, .9);
    for (let k = 0; k < 4; k++) box(g, LEATHER, x - .9 + k * .6, Dd / 2 + .4, .22, .4, .1, .9);          // sandals on the counter
    for (let k = 0; k < 3; k++) box(g, LEATHER, x - .8 + k * .8, Dd / 2 - .05, .08, .08, 1, 1.6);      // belts hanging
    if (rnd() < .6) { box(g, M.wood, x + 1.6, Dd / 2 + .5, .5, .5, 1.1); mk(g, G.box, LEATHER, x + 1.6, 1.1, Dd / 2 + .5, .7, .35, .9); }   // a saddle
  }
  DT.sign(g, -W / 2 + 1.2, Dd / 2, 3.4, LEATHER);
  // the yard: lime pit, tanning pits, scraping beams, stretching frames, bark heap
  const yz = -1;
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 3 + (i % 3) * 3.4, z = yz - 2.5 + ((i / 3) | 0) * 3.4;
    box(g, M.stone, x, z, 2.8, 2.8, .5); box(g, i === 0 ? LIME : OOZE, x, z, 2.3, 2.3, .05, .45);
  }
  work(g, -W / 2 + 4.7, yz - 4.3, .1, 'tan', 0); work(g, -W / 2 + 8.1, yz + 2.7, .1, 'tan', Math.PI);
  for (const z of [yz - 3, yz + 1]) {                                                                    // fleshing beam with a hide over it
    const bx = 2, beam = mk(g, G.box, M.wood, bx, .1, z, .4, .4, 2.2); beam.rotation.z = .5; beam.position.y = .5;
    const h = mk(g, G.box, HIDE, bx + .15, 1, z, 1.2, .05, 1.6); h.rotation.z = .5;
    work(g, bx + 1.25, z, .1, 'scrape', -Math.PI / 2);
  }
  for (let k = 0; k < 3; k++) {                                                                        // hides stretched on frames
    const x = W / 2 - 2.5, z = -Dd / 2 + 3 + k * 2.6;
    for (const s of [-1, 1]) box(g, M.wood, x, z + s * 1, .12, .12, 2.4);
    box(g, M.wood, x, z, .1, 2.2, .1, 2.3); box(g, M.wood, x, z, .1, 2.2, .1, .3); box(g, HIDE, x, z, .04, 1.8, 1.8, .45);
  }
  mk(g, G.cone, M.dirt, W / 2 - 3, .1, -1.5, 1.6, 1.4, 1.6);                                            // oak bark for the pits
  // the cutting and stitching bench under a lean-to at the back
  const bz = -Dd / 2 + 2.2;
  box(g, M.wood, -1, bz, 6, 1.1, .85); for (const sx of [-3, 3]) box(g, M.wood, -1 + sx, bz - .4, .15, .15, 2.6);
  box(g, M.roofA, -1, bz - .2, 7, 2.6, .12, 2.6);
  box(g, LEATHER, -2.2, bz, 1.6, .8, .03, .86);
  work(g, -2, bz + .9, .1, 'cut', Math.PI); work(g, .8, bz + .95, .1, 'stitch', Math.PI);
  for (let k = 0; k < 5; k++) box(g, HIDE, -W / 2 + 2 + k * 1.1, -Dd / 2 + .6, .9, .05, 1.2, 1.2);       // hides drying on the back wall
  box(g, M.wood, -W / 2 + 4.2, -Dd / 2 + .55, 6, .06, .06, 2.45);
}

// ---------------- the armorer ----------------
export function armory(p, L) {
  const { g, w, d } = lot(p, 'Armorer', 'The armorer\'s workshop (fabrica). Iron is forged into sword blades and spearheads, sheet bronze and iron are hammered into helmets, and thousands of small iron rings are linked by hand into mail shirts (lorica hamata); one shirt took weeks. Under the later empire, state fabricae made the legions\' weapons, each factory with its own speciality: shields at one, arrows or armour at another.', L);
  const W = w - 1.2, Dd = d - 1.2;
  box(g, M.pave, 0, 0, W, Dd, .1);
  const bz = -Dd / 2 + 4.5;                                                       // the forge hall at the back, open at the front
  box(g, M.plaster2, 0, bz - 2.2, W, 1, 6); for (const s of [-1, 1]) box(g, M.plaster2, s * (W / 2 - .5), bz, 1, 9, 6);
  for (let x = -W / 2 + 1; x <= W / 2 - 1; x += 4) box(g, M.stone, x, bz + 4.2, .6, .6, 5.6);
  roof(g, M.roofC, 0, bz, W, 9.4, 6, 1.8);
  for (const s of [-1, 1]) {                                                       // two hearths, each with an anvil, smith and striker
    const x = s * W / 4;
    box(g, M.stone, x, bz - 1, 2.2, 1.8, 1.2); mk(g, G.sph, M.fire, x, 1.25, bz - 1, .55, .3, .5); cyl(g, M.dark, x, bz - 1.6, .5, 7.4, 1.2);
    box(g, M.iron, x, bz + 1.2, .6, .35, .75); box(g, M.dark, x, bz + 1.2, .5, .7, .25, .75);
    work(g, x - .1, bz + 2.15, .1, 'smith', Math.PI, { sparks: true }); work(g, x + .9, bz + 1.4, .1, 'striker', -Math.PI / 2);
    work(g, x - 1.2, bz - .5, .1, 'bellows', Math.PI / 2);
  }
  // the grindstone and the mail-maker's bench in the yard
  const gx = -W / 2 + 3, gz = 3;
  const wh = mk(g, G.disc, M.stone, gx, .5, gz, .55, .2, .55); wh.rotation.z = Math.PI / 2; wh.position.set(gx - .1, .6, gz);
  box(g, M.wood, gx, gz, .9, .5, .5); work(g, gx, gz + .9, .1, 'grind', Math.PI);
  box(g, M.wood, 3, 3, 3, 1, .85); for (let k = 0; k < 3; k++) box(g, M.iron, 2 + k * .9, 3, .6, .5, .05, .86);
  work(g, 3, 4, .1, 'stitch', Math.PI);
  // finished arms on display along the street front
  const fz = Dd / 2 - 1.2;
  for (let i = 0; i < 5; i++) {
    const x = -W / 2 + 3 + i * (W - 6) / 4;
    box(g, M.wood, x, fz, .12, .12, 1.4); mk(g, G.sph, pick([M.iron, M.bronze]), x, 1.55, fz, .22, .24, .22);
    box(g, pick([M.red, M.gold]), x, fz, .05, .4, .22, 1.8);                          // crest
    box(g, M.iron, x, fz, .55, .3, .65, .8);                                          // mail shirt on a stand
    const sh = mk(g, G.box, pick([M.red, M.blue]), x + .9, .1, fz, .65, 1.05, .08); sh.rotation.x = -.15; mk(g, G.sph, M.gold, x + .9, .62, fz + .06, .1, .1, .06);
  }
  for (let k = 0; k < 9; k++) { const sp = mk(g, G.box, M.wood, W / 2 - 2.6 + (k % 3) * .35, 0, -1 + ((k / 3) | 0) * .35, .05, 2.6, .05); sp.rotation.x = .04; box(g, M.iron, W / 2 - 2.6 + (k % 3) * .35, -1 + ((k / 3) | 0) * .35, .08, .08, .3, 2.6); }
  marker(g, 0, Dd / 2 - 3, { kind: 'crowd', r: 2.5, n: 4 });
}

// ---------------- the governor's palace ----------------
export function governorPalace(p, L) {
  const { g, w, d } = lot(p, 'Governor\'s palace', 'The palace of the governor (praetorium), who rules Atlantis in the emperor\'s name. Like a Roman provincial governor he judges the big cases, commands the garrison and makes sure the taxes reach Rome. The front is a columned hall for hearings; behind are a garden court, the state dining room, offices for his staff and a private bath. Guards stand at the gate day and night.', L);
  const W = w - 2, Dd = d - 2;
  box(g, M.stone, 0, 0, W, Dd, 1.6); box(g, M.marble, 0, 0, W + .4, Dd + .4, .25, 1.6);
  const y = 1.85;
  steps(g, M.marble, 0, Dd / 2 + 1.4, 18, 3, 4, .4, 0);
  // the audience hall across the front: a portico of tall columns and a pediment
  const hz = Dd / 2 - 9;
  box(g, M.plaster, 0, hz, W - 8, 14, 11, y); roof(g, M.roofA, 0, hz, W - 8, 14, y + 11, 3.4, true, .4);
  box(g, M.marble, 0, hz, W - 7.6, 14.4, 1, y + 10);
  colonnade(g, -12, Dd / 2 - 1, 12, Dd / 2 - 1, 8, y, 9, .5);
  box(g, M.marble, 0, Dd / 2 - 1.5, 26, 3.4, 1.2, y + 9); roof(g, M.roofA, 0, Dd / 2 - 1.5, 26, 3.4, y + 10.2, 2.2, true, .2);
  box(g, M.gold, 0, Dd / 2 - 3.05, 8, .1, 1, y + 9.1);
  box(g, M.dark, 0, hz + 7.02, 3.4, .1, 5.6, y);
  for (const s of [-1, 1]) for (let x = 6; x < W / 2 - 5; x += 3.2) box(g, M.dark, s * x, hz + 7.02, 1, .1, 2.4, y + 5);
  // the garden court with a long pool, ringed by colonnades and the private wings
  const cz = -Dd / 2 + 17, cw = W - 16, cd = 22;
  box(g, M.lawn, 0, cz, cw, cd, .12, y); box(g, M.marble, 0, cz, cw * .6, 3.2, .3, y); box(g, M.pool, 0, cz, cw * .6 - .6, 2.6, .12, y + .22);
  for (let x = -cw / 2 + 1; x <= cw / 2 - 1; x += 2.8) for (const s of [-1, 1]) column(g, x, cz + s * (cd / 2 - .8), y, 4, .22);
  for (const s of [-1, 1]) { box(g, M.plaster2, s * (W / 2 - 4), cz, 8, cd + 10, 7, y); roof(g, M.roofB, s * (W / 2 - 4), cz, 8, cd + 10, y + 7, 2); }
  box(g, M.plaster2, 0, -Dd / 2 + 3, W - 16, 6, 8, y); roof(g, M.roofB, 0, -Dd / 2 + 3, W - 16, 6, y + 8, 2);
  mk(g, G.dome, M.roofC, W / 2 - 4, y + 7, -Dd / 2 + 5, 3, 2.2, 3);
  for (let k = 0; k < 6; k++) tree(g, -cw / 2 + 3 + k * (cw - 6) / 5, cz + (k % 2 ? 5.5 : -5.5), 'cypress', .7);
  // guards at the gate, a statue of the emperor, standards
  for (const s of [-1, 1]) work(g, s * 4, Dd / 2 + 3.2, 0, 'sell', 0, { look: 'praetorians' });
  const em = bld(g, 'Statue of the emperor', 'Every governor\'s palace had the emperor\'s image: his statue, in armour, reminded everyone whose authority the governor held.', 0, Dd / 2 - 7);
  box(em, M.marble, 0, 0, 1.6, 1.6, 2, y); mk(em, G.cone, M.bronze, 0, y + 2, 0, .55, 2.1, .45); mk(em, G.col, M.bronze, 0, y + 3.5, 0, .32, .8, .26); mk(em, G.sph, M.bronze, 0, y + 4.5, 0, .22, .26, .22);
  for (const s of [-1, 1]) { mk(g, G.col, M.wood, s * 10.5, y, Dd / 2 + .2, .08, 6, .08); mk(g, G.sph, M.gold, s * 10.5, y + 6.2, Dd / 2 + .2, .4, .3, .4); box(g, M.red, s * 10.5 + .5, Dd / 2 + .2, 1, .05, 1.4, y + 4.4); }
  marker(g, 0, Dd / 2 + 4, { kind: 'crowd', r: 3, n: 6 });
}

// ---------------- the horse farm ----------------
// A stud farm on the western plains: the stable, paddocks with mares and foals, a round pen where a
// young horse is trained on the lunge line, hay, water and the farmhouse.
export function horseFarm(p, L, S) {
  const R = S.r - 4, g = bld(p, 'Horse farm', 'A stud farm. Thessaly and Thrace were famous for their horses; Rome bred them for the cavalry and for the four chariot-racing teams of the Circus Maximus, the Reds, Whites, Greens and Blues. Foals stay with their mothers in the paddocks, and young horses learn on the lunge line in the round pen before anyone rides them.', 0, 0);
  box(g, M.dirt, 0, -R + 14, 2 * R, 22, .08);
  // the stable: stalls open to the south, a hayloft above, horses looking out
  const st = bld(g, 'Stable', 'The stable (stabulum): a row of stalls with a hayloft above and a tack room for saddle cloths, bridles and harness. Romans rode without stirrups, on a four-horned saddle.', 0, -R + 8);
  box(st, M.plaster2, 0, -3, 36, 1, 5.4); for (const s of [-1, 1]) box(st, M.plaster2, s * 17.5, 0, 1, 7, 5.4);
  for (let x = -16; x <= 16; x += 4) { box(st, M.wood, x, 0, .2, 6, 1.6); box(st, M.wood, x, 3.2, .3, .3, 3.6); }
  box(st, M.wood, 0, 0, 36, 7, .2, 3.6); roof(st, M.roofC, 0, 0, 36.4, 7.4, 5.4, 2.2);
  for (let x = -14; x <= 14; x += 4) box(st, M.wood, x, 3.25, 3.4, .12, 1.2, 0);
  mk(st, G.box, M.hay, -10, 3.7, 1.5, 4, .9, 2.2); mk(st, G.box, M.hay, 8, 3.7, 1.5, 4, .9, 2.2);
  marker(st, 0, 0, { kind: 'horses', stalls: [-14, -10, -6, -2, 2, 6, 10, 14].map(x => [x, .2]) });
  // paddocks with mares and foals
  const fence = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2.5)), a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) box(g, M.wood, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .2, .2, 1.5);
    for (const y of [.65, 1.3]) mk(g, G.box, M.wood, (x0 + x1) / 2, y, (z0 + z1) / 2, .1, .1, len, a);
  };
  for (const s of [-1, 1]) {
    const cx = s * R / 2, cz = 6, hw = R / 2 - 2, hd = 13;
    fence(cx - hw, cz - hd, cx + hw, cz - hd); fence(cx - hw, cz + hd, cx + hw, cz + hd);
    fence(cx - hw, cz - hd, cx - hw, cz + hd); fence(cx + hw, cz - hd, cx + hw, cz - 2); fence(cx + hw, cz + 2, cx + hw, cz + hd);
    box(g, M.wood, cx, cz - hd + 2, 3, .9, .7); box(g, M.water, cx, cz - hd + 2, 2.7, .6, .05, .66);
    marker(g, cx, cz, { kind: 'horses', n: 6, r: Math.min(hw, hd) - 2, foals: 2 });
  }
  // the round pen
  const pz = R - 8, pr = 8;
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; box(g, M.wood, Math.cos(a) * pr, pz + Math.sin(a) * pr, .2, .2, 1.6); mk(g, G.box, M.wood, Math.cos(a + .112) * pr, 1.3, pz + Math.sin(a + .112) * pr, .08, .1, pr * .23, -a); }
  box(g, M.sand, 0, pz, pr * 1.8, pr * 1.8, .04);
  marker(g, 0, pz, { kind: 'lunge', r: 6 }, .04);
  // farmhouse, hay, a cart, grooms at work
  const fh = bld(g, 'Farmhouse', 'Home of the farm manager (vilicus) and the grooms.', R - 6, -R + 8);
  box(fh, M.plaster, 0, 0, 9, 7, 4.5); roof(fh, M.roofA, 0, 0, 9, 7, 4.5, 1.8); box(fh, M.dark, 0, 3.55, 1.2, .1, 2.2);
  for (let i = 0; i < 4; i++) mk(g, G.cone, M.hay, -R + 3 + i * 3.6, .05, -R + 18, 1.5, 2.8, 1.5);
  DT.hayCart(g, -R + 6, -R + 22, Math.PI / 2);
  work(g, 0, -R + 13, 0, 'groom', 0, { load: 'basket', route: [[0, 0], [-R / 2, 6], [-R / 2, 9], [0, 0], [R / 2, 6], [R / 2, 9]] });
  work(g, -6, -R + 13, 0, 'groom', 0, { load: 'basket', route: [[0, 0], [-8, -1], [-12, 4], [-8, -1]] });
}

// A herd of wild horses roaming the open plains.
export function wildHorses(p, L, S) {
  marker(p, 0, 0, { kind: 'horses', n: 14, r: S.range || 120, wild: true, foals: 3 });
}

// ---------------- the mine ----------------
// Cut into the hillside (uphill is +x): the adit with its timber frame, spoil heaps, a windlass shaft,
// ore carried out in baskets, the washing table, and a furnace smelting the ore.
export function mine(p, L, S) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, 'Mine', 'A gold and silver mine. Gold glints in the quartz veins and is washed out of the crushed ore; Rome\'s richest gold came from north-west Spain, where at Las Medulas miners brought whole hills down with channelled water. Silver came from mines like Laurion in Attica, whose silver paid for the Athenian fleet that won at Salamis in 480 BC. Miners worked narrow galleries by lamplight with picks and hammers; the ore was hauled up shafts, crushed, washed on sloping tables to separate the heavy metal from the rock, and smelted in furnaces, leaving the heaps of slag still seen there today. Most of the miners were slaves, and the work was brutal.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .08);
  // the adit: a timbered entrance into the hill
  const ax = R - 1, ay = gy(ax + 6, 0);
  box(g, M.dark, ax, 0, 6, 3.4, 3.4, -.2);
  for (const s of [-1, 1]) box(g, M.wood, ax - 2.9, s * 1.9, .45, .45, 3.8, -.2);
  box(g, M.wood, ax - 2.9, 0, .5, 4.4, .5, 3.6);
  mk(g, G.sph, M.mazeStone, ax + 4, Math.max(ay - 3, 0), 0, 7, Math.max(ay, 6), 9);                // the rock face
  box(g, M.wood, ax - 6, 0, 8, 1.6, .1, .1); for (let x = -9.5; x < -2; x += 1) box(g, M.wood, ax + x, 0, .2, 1.8, .1, 0);   // rails of planks
  // spoil and slag heaps
  mk(g, G.cone, M.mazeStone, -R + 5, 0, -R + 5, 5, 4, 5); mk(g, G.cone, M.dark, R - 6, 0, -R + 4, 4, 3, 4);
  // the shaft with its windlass
  const sx = 2, sz = -R + 5;
  box(g, M.stone, sx, sz, 3, 3, .6); box(g, M.dark, sx, sz, 2.2, 2.2, .05, .6);
  for (const s of [-1, 1]) box(g, M.wood, sx + s * 1.4, sz, .25, .25, 2.4, .6);
  const ax2 = mk(g, G.col, M.wood, sx - 1.5, 2.6, sz, .18, 3, .18); ax2.rotation.z = Math.PI / 2;
  work(g, sx, sz + 1.6, .1, 'stir', Math.PI);
  // the washing table and the crushing mortars
  const wx = -6, wz = 4;
  const tb = mk(g, G.box, M.stone, wx, .5, wz, 6, .3, 3); tb.rotation.z = .08; box(g, M.water, wx + 3.4, wz, 1.4, 3, .5, .1);
  work(g, wx, wz + 2, .1, 'scrape', Math.PI); work(g, wx - 2, wz - 2, .1, 'cut', 0);
  for (let i = 0; i < 3; i++) { box(g, M.stone, -R + 4 + i * 2.4, R - 6, 1.2, 1.2, .9); work(g, -R + 4 + i * 2.4, R - 4.9, .1, 'smith', Math.PI); }
  // the furnace
  const fx = 6, fz = R - 6;
  cyl(g, M.stone, fx, fz, 1.6, 3.2); cyl(g, M.dark, fx, fz, 1, .4, 3.2); mk(g, G.sph, M.fire, fx - 1.4, .6, fz, .5, .4, .5);
  work(g, fx - 2.4, fz, .1, 'bellows', Math.PI / 2);
  for (let i = 0; i < 8; i++) mk(g, G.sph, M.dark, fx + 3 + rnd() * 3, .1, fz - 2 + rnd() * 4, .5 + rnd() * .5, .3, .5 + rnd() * .5);
  // ore carried out of the adit in baskets
  for (let k = 0; k < 3; k++) work(g, ax - 4, -1 + k, .1, 'carry', 0, { load: 'basket', look: 'miner', route: [[0, 0], [2, 0], [-10 - k * 2, 6], [-12, 4], [-10 - k * 2, 6]] });
  for (const z of [-R + 2, R - 2]) for (let x = -R + 2; x < R - 6; x += 6) if (rnd() < .5) box(g, M.wood, x, z, 1.2, .8, .7);
  // gold: bright flecks in the ore heap, ingots cast at the furnace, and a guarded strongbox waiting for the convoy to the mint
  for (let i = 0; i < 14; i++) mk(g, G.sph, M.gold, -R + 5 + (rnd() - .5) * 6, .4 + rnd() * 2.4, -R + 5 + (rnd() - .5) * 6, .12, .1, .12);
  const sb = bld(g, 'Gold store', 'Ingots of gold and silver, weighed, stamped and locked in a strongbox until the guarded convoy takes them to the mint in Atlantis.', fx - 4, fz - 5);
  box(sb, M.wood, 0, 0, 1.6, 1, .9); box(sb, M.iron, 0, 0, 1.7, .1, .1, .7);
  for (let k = 0; k < 9; k++) box(sb, M.gold, 1.6 + (k % 3) * .32, -.3 + ((k / 3) | 0) * .02, .26, .5, .12, .12 * ((k / 3) | 0));
  work(sb, -1.3, .6, .1, 'watch', Math.PI / 2, { look: 'legionaries' });
  marker(g, R - 2, 0, { kind: 'goldStore' }, 0);
  const hut = bld(g, 'Miners\' barracks', 'Where the mine slaves sleep in shifts, chained at night.', -R + 7, -3);
  box(hut, M.stone, 0, 0, 6, 9, 3); roof(hut, M.thatch, 0, 0, 6, 9, 3, 1.6);
}

// ---------------- the sawmill ----------------
// A water-powered sawmill: a millpond up the slope, a timber flume on trestles to an overshot wheel,
// and inside the shed a frame saw driven by the wheel's crank, cutting logs into planks.
export function sawmill(p, L, S) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, 'Sawmill', 'A water-powered sawmill. A Roman relief on the tomb of Marcus Aurelius Ammianos at Hierapolis, from the 3rd century AD, shows a waterwheel turning a crank that drives two frame saws through stone; the poet Ausonius describes saws on the Moselle cutting marble. Here the same idea cuts timber: water from the millpond runs along the flume, turns the wheel, and the saw rises and falls through the log while the sawyers push it forward.', 0, 0, S.ry || 0);
  // millpond up the slope (local -x)
  const px = -R + 2, pz = 8, py = gy(px, pz);
  mk(g, G.disc, M.stone, px, py - .3, pz, 7, .8, 6); mk(g, G.disc, M.water, px, py + .35, pz, 6.4, .15, 5.4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mk(g, G.cone, M.green, px + Math.cos(a) * 6.5, py + .3, pz + Math.sin(a) * 5.5, .25, 1.4, .25); }
  // the wheel pit, wheel and shed
  const wx = 6, wz = -3, wy = gy(wx, wz), top = Math.max(py + .2, wy + 6.4);
  box(g, M.stone, wx, wz - 2.2, 3, .6, 6, wy - 1); box(g, M.stone, wx, wz + 2.2, 3, .6, 6, wy - 1);
  marker(g, wx, wz, { kind: 'wheel', r: 2.9, w: 1.4, saw: [wx + 5.2, wz, 'z'] }, wy + 3.1);
  const flume = (x0, z0, x1, z1, y) => {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
    mk(g, G.box, M.wood, (x0 + x1) / 2, y - .3, (z0 + z1) / 2, 1.3, .3, len, a);
    for (const s of [-1, 1]) mk(g, G.box, M.wood, (x0 + x1) / 2 + Math.cos(a) * s * .6, y - .3, (z0 + z1) / 2 - Math.sin(a) * s * .6, .12, .7, len, a);
    mk(g, G.box, M.water, (x0 + x1) / 2, y - .05, (z0 + z1) / 2, .9, .1, len, a);
    const n = Math.floor(len / 3);
    for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, gyy = gy(x, z); for (const s of [-1, 1]) box(g, M.wood, x + Math.cos(a) * s * .5, z - Math.sin(a) * s * .5, .16, .16, y - .3 - gyy, gyy); }
  };
  flume(px + 6, pz - 2, wx - 1, wz, top);
  mk(g, G.box, M.water, wx - .4, wy + .4, wz, .6, top - wy - .6, 1.1);                             // water falling onto the wheel
  // the saw shed over the frame saw
  const sx = wx + 5.2, sy = gy(sx, wz);
  for (const ox of [-3, 3]) for (const oz of [-3, 3]) box(g, M.wood, sx + ox, wz + oz, .3, .3, 4.6, sy);
  roof(g, M.roofC, sx, wz, 7, 7, sy + 4.6, 1.8);
  box(g, M.wood, sx, wz, 1.4, 10, .9, sy);                                                          // the log carriage
  const lg = mk(g, G.col, M.wood, sx, sy + 1.3, wz - 3, .4, 6, .4); lg.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) box(g, M.wood, sx + s * .7, wz, .2, .2, 3.6, sy);
  box(g, M.wood, sx, wz, 1.6, .25, .25, sy + 3.6);
  work(g, sx - 1.3, wz - 4, sy, 'carry', 0, { route: [[0, 0], [0, -.6]] });
  // logs waiting, planks stacked, sawdust
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) { const l2 = mk(g, G.col, M.wood, sx - 6 + k * .7, sy + .35 + i * .6, wz - 8, .33, 7, .33); l2.rotation.z = Math.PI / 2; l2.position.x = sx - 2 + k * .7 - 3.5; }
  for (let i = 0; i < 6; i++) box(g, M.wood, sx + 6, wz + 1 + (i % 2) * .1, 1.6, 5, .12, sy + i * .13);
  mk(g, G.cone, M.straw, sx + 2, sy, wz + 5, 1.2, .5, 1.2);
  work(g, sx + 4.5, wz + 3, sy, 'carry', 0, { load: 'log', route: [[0, 0], [1.5, -2], [-8, -11], [-9, -10]] });
}

// ---------------- statues at gates, crossroads and landmarks ----------------
const WHO = {
  founder: ['Equestrian statue of the founder', 'The legendary founder of Atlantis on horseback, greeting everyone who comes up the processional way. Bronze riders like the Marcus Aurelius on the Capitol stood in many Roman squares.', 'horse'],
  poseidon: ['Poseidon', 'Poseidon, god of the sea, earthquakes and horses, with his trident. Every sailor leaving the harbour salutes him.', 'trident'],
  hermes: ['Herm of Hermes', 'A herm: a pillar with the head of Hermes, god of travellers and roads. Greeks set them at crossroads and doorways for luck.', 'herm'],
  nike: ['Nike', 'Nike, the winged goddess of victory, crowning the winners of the games.', 'wings'],
  ares: ['Ares', 'Ares, the Greek god of war (Mars to the Romans), at the road to the legion camp.', 'spear'],
  artemis: ['Artemis', 'Artemis, goddess of the hunt, with her bow. Hunters leave her the first share of a kill.', 'bow'],
  asclepius: ['Asclepius', 'Asclepius, god of medicine, with his staff and its snake, on the road to his sanctuary at Epidaurus.', 'staff'],
  minos: ['King Minos', 'Minos, the king of Crete in the legends, son of Zeus and Europa, for whom Daedalus built the Labyrinth.', 'staff'],
  theseus: ['Theseus', 'Theseus, the Athenian prince who killed the Minotaur and found his way out with Ariadne\'s thread.', 'club'],
  aphrodite: ['Aphrodite', 'Aphrodite, goddess of love, born from the sea foam, looking out over the beach.', 'robe'],
  demeter: ['Demeter', 'Demeter, goddess of grain and harvest, watching over the fields with a sheaf of wheat.', 'sheaf'],
};
export function monument(p, L, S) {
  const gy = grounder(S), [name, desc, kind] = WHO[S.who] || WHO.hermes;
  const g = bld(p, name, desc, 0, 0, S.ry || 0), y0 = Math.min(gy(-1.5, -1.5), gy(1.5, 1.5), gy(-1.5, 1.5), gy(1.5, -1.5), 0);
  if (kind === 'herm') {
    box(g, M.stone, 0, 0, 1, 1, .4 - y0, y0); box(g, M.marble, 0, 0, .55, .55, 1.6, .4);
    mk(g, G.sph, M.marble, 0, 2.25, 0, .26, .3, .26); mk(g, G.sph, M.marble, 0, 2.45, -.05, .27, .2, .27);
    return;
  }
  const top = steps(g, M.marble, 0, 0, 3.6, 3.6, 2, .35, .3, y0);
  box(g, M.marble, 0, 0, 2.2, 2.2, 2.2 - y0 * 0, top);
  const b = top + 2.2, mat = kind === 'robe' || kind === 'wings' ? M.marble : M.bronze;
  if (kind === 'horse') {
    box(g, M.marble, 0, 0, 2.2, 4.4, 2.2, top);
    mk(g, G.box, mat, 0, b + 1.3, 0, .9, 1, 2.4);
    const nk = mk(g, G.box, mat, 0, b + 1.9, 1.1, .5, 1.3, .6); nk.rotation.x = .5;
    const hd = mk(g, G.box, mat, 0, b + 2.8, 1.8, .4, .5, .9); hd.rotation.x = .4;
    for (const [lx, lz, a] of [[-.3, .9, -.9], [.3, .9, 0], [-.3, -.9, 0], [.3, -.9, 0]]) { const l = mk(g, G.box, mat, lx, b + (a ? .9 : 0), lz, .18, 1.35, .18); l.rotation.x = a; }
    mk(g, G.cone, mat, 0, b + 1.9, -.2, .5, 1.6, .45); mk(g, G.sph, mat, 0, b + 3.7, -.2, .22, .26, .22);
    const arm = mk(g, G.col, mat, .45, b + 3.1, 0, .08, .8, .08); arm.rotation.z = -1.1;
    return;
  }
  mk(g, G.cone, mat, 0, b, 0, .75, 3.1, .62); mk(g, G.col, mat, 0, b + 2.4, 0, .42, 1.2, .34); mk(g, G.sph, mat, 0, b + 3.9, 0, .3, .35, .3);
  const arm = mk(g, G.col, mat, .5, b + 3.2, .1, .1, 1.1, .1); arm.rotation.x = -1.1;
  if (kind === 'trident' || kind === 'spear' || kind === 'staff' || kind === 'club') {
    mk(g, G.col, mat, -.65, b, .25, .06, kind === 'club' ? 2 : 4.6, .06);
    if (kind === 'trident') for (const s of [-.25, 0, .25]) mk(g, G.col, mat, -.65 + s, b + 4.4, .25, .05, .7, .05);
    if (kind === 'spear') mk(g, G.cone, M.gold, -.65, b + 4.6, .25, .1, .4, .1);
    if (kind === 'staff') { const sn = mk(g, G.col, M.gold, -.65, b + 2, .25, .1, 1.8, .1); sn.rotation.z = .15; }
    if (kind === 'club') mk(g, G.cone, mat, -.65, b + 2, .25, .2, .9, .2);
  }
  if (kind === 'wings') for (const s of [-1, 1]) { const w = mk(g, G.box, mat, s * .6, b + 3, -.35, 1.1, 1.6, .1); w.rotation.z = -s * .5; w.rotation.y = s * .4; }
  if (kind === 'bow') { const bw = mk(g, G.box, M.gold, -.7, b + 2.2, .3, .06, 1.6, .06); bw.rotation.z = .1; }
  if (kind === 'sheaf') mk(g, G.cone, M.gold, -.55, b + 2.2, .35, .2, .9, .2);
  for (const s of [-1, 1]) tree(g, s * 3.4, -1.2, 'cypress', .7);
}

// ---------------- the mint and treasury ----------------
// Gold arrives from the mine by guarded convoy, is melted, cast into blanks, weighed and struck into coins between
// two engraved dies, then counted into the treasury. Porters carry bags of coin to the markets and the army's pay chest.
export function mint(p, L) {
  const { g, w, d } = face(p, 'Mint', 'The mint (moneta). Rome struck its coins in the Temple of Juno Moneta on the Capitoline, which is how we got the words money and mint. Blanks of gold, silver or bronze were heated, set on the lower die in an anvil, the upper die held on top, and struck with one heavy blow of the hammer. A gold aureus was worth 25 silver denarii, and a legionary earned about 225 denarii a year under Augustus.', { ...L, dir: 0 });
  const W = w - .6, Dd = d - .6;
  box(g, M.pave, 0, 0, W, Dd, .12);
  // the Temple of Juno Moneta at the back left
  const t = bld(g, 'Temple of Juno Moneta', 'Juno Moneta, "Juno who warns": her geese are said to have woken the guards when the Gauls tried to climb the Capitol at night in 390 BC. The mint stood in her temple.', -W / 4, -Dd / 2 + 6);
  box(t, M.stone, 0, 0, 8, 10, 2.4); steps(t, M.marble, 0, 5.8, 5, 1.8, 4, .6, 0);
  for (const x of [-3, -1, 1, 3]) column(t, x, 4.2, 2.4, 6, .3);
  box(t, M.plaster, 0, -1, 7, 7, 6, 2.4); box(t, M.marble, 0, 0, 8.2, 10.2, .8, 8.4); roof(t, M.roofA, 0, 0, 8.2, 10.2, 9.2, 2, true, .2);
  for (let k = 0; k < 3; k++) mk(t, G.sph, M.white, -2.4 + k * 1.2, 2.5, 5.2, .22, .2, .32);                   // the sacred geese
  // the striking hall on the right: three anvils, each with a die-holder and a hammerman
  const hx = W / 4, hz = -Dd / 2 + 6;
  const hall = bld(g, 'Striking hall', 'Each team: a man holding the upper die on the heated blank, and a hammerman who strikes it. Good teams struck a coin every few seconds. The dies were cut in reverse by engravers, the finest artists in the mint.', hx, hz);
  box(hall, M.plaster2, 0, -4, 11, 1, 5.5); for (const s of [-1, 1]) box(hall, M.plaster2, s * 5.2, 0, 1, 9, 5.5);
  for (const x of [-4, 0, 4]) box(hall, M.stone, x, 4.2, .5, .5, 5.4);
  roof(hall, M.roofC, 0, 0, 11, 9, 5.5, 1.8);
  for (const x of [-3, 0, 3]) {
    cyl(hall, M.wood, x, 0, .35, .7); box(hall, M.iron, x, 0, .4, .4, .2, .7); mk(hall, G.sph, M.gold, x, .92, 0, .12, .03, .12);
    work(hall, x, -.9, 0, 'smith', 0, { gold: true, sparks: true }); work(hall, x + .9, .3, 0, 'grind', -Math.PI / 2);
  }
  mk(hall, G.disc, M.dark, -4, 0, -2.8, .8, .9, .8); mk(hall, G.sph, M.fire, -4, .95, -2.8, .5, .25, .5);   // the furnace for heating blanks
  work(hall, -4, -1.6, 0, 'bellows', Math.PI);
  // the melting hearth and the weighing table in the yard
  const yx = W / 4, yz = 4;
  box(g, M.stone, yx - 3, yz, 2, 2, 1); mk(g, G.sph, M.fire, yx - 3, 1.05, yz, .5, .25, .5); mk(g, G.col, M.gold, yx - 3, 1.15, yz, .3, .35, .3);
  work(g, yx - 3, yz + 1.3, .12, 'stir', Math.PI, { look: 'smith' });
  box(g, M.wood, yx + 2, yz, 2.6, 1, .85, .12);
  box(g, M.bronze, yx + 2, yz, .06, .06, .7, .97); box(g, M.bronze, yx + 2, yz, 1, .05, .05, 1.62);
  for (const s of [-1, 1]) mk(g, G.disc, M.gold, yx + 2 + s * .5, 1.25, yz, .25, .03, .25);
  for (let k = 0; k < 8; k++) mk(g, G.disc, M.gold, yx + 1 + (k % 4) * .18, .98 + ((k / 4) | 0) * .03, yz + .25, .08, .025, .08);
  work(g, yx + 2, yz + 1, .12, 'sell', Math.PI, { look: 'master' });
  // the treasury strongroom: thick walls, a bronze door, guards, and chests of coin
  const tr = bld(g, 'Treasury', 'The treasury (aerarium). In Rome the state treasury was kept in the Temple of Saturn in the Forum, under the quaestors. Here it holds the city\'s coin: the governor pays the garrison, the builders and the grain dole from these chests.', -W / 4, 6);
  box(tr, M.stone, 0, 0, 9, 7, 5); roof(tr, M.roofC, 0, 0, 9, 7, 5, 1.6);
  box(tr, M.bronze, 0, 3.52, 1.8, .1, 2.8); box(tr, M.gold, 0, 3.55, .3, .05, .3, 1.3);
  for (let k = 0; k < 4; k++) { box(tr, M.wood, -3.4 + k * 2.2, 4.6, .9, .6, .6); box(tr, M.gold, -3.4 + k * 2.2, 4.6, .8, .5, .12, .6); }
  for (const s of [-1, 1]) work(tr, s * 1.6, 4.1, 0, 'watch', 0, { look: 'praetorians' });
  for (let k = 0; k < 12; k++) box(g, M.gold, -W / 4 + 4.4 + (k % 4) * .34, 9.6 + ((k / 4) | 0) * .02, .3, .6, .14, .12 + ((k / 4) | 0) * .14);
  // porters with bags of coin, to the forum and back
  for (let k = 0; k < 3; k++) work(g, -1 + k, Dd / 2 - 3, .12, 'carry', 0, { load: 'coins', route: [[0, 0], [0, 5 + k * 3], [-14 + k * 7, 14], [0, 5 + k * 3], [0, -2], [W / 4 - 1, -6]] });
  marker(g, 0, Dd / 2 - 2, { kind: 'mintDock' }, .12);
  marker(g, 0, Dd / 2 - 4, { kind: 'crowd', r: 3, n: 6 });
}
