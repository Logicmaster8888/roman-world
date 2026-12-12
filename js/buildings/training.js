// training.js: where soldiers train (Campus Martius, Gymnasium) and the grand entrance to Atlantis.
// A training ground drops 'drill' markers that army.js uses as slots:
//   lane (infantry drills), range (missile troops, targets to the east), track (cavalry oval),
//   battery (artillery), gate (where new units march in). Every ground faces east (+x).
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, steps, rail, bld, tree, mk, G, marker } from '../kit.js';
import { statue, greekTemple } from './greek.js';
import { temple } from './roman.js';
import { fountain } from './civic.js';
import * as DT from './details.js';

function fenceLine(g, x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4)), a = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) box(g, M.wood, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .25, .25, 1.4);
  for (const y of [.6, 1.15]) mk(g, G.box, M.wood, (x0 + x1) / 2, y, (z0 + z1) / 2, .12, .12, L, a);
}
function butt(g, x, z) {
  for (const s of [-1, 1]) box(g, M.wood, x + .3, z + s * .8, .15, .15, 2);
  const d = mk(g, G.disc, M.straw, x, 1.3, z, 1.05, .45, 1.05); d.rotation.z = Math.PI / 2; d.position.x = x + .2;
  const b = mk(g, G.disc, M.target, x, 1.3, z, .38, .47, .38); b.rotation.z = Math.PI / 2; b.position.x = x + .21;
}
function ovalTrack(g, cx, cz, a, b, w = 6) {
  const n = 56;
  for (let i = 0; i < n; i++) {
    const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, x0 = cx + Math.cos(t0) * a, z0 = cz + Math.sin(t0) * b, x1 = cx + Math.cos(t1) * a, z1 = cz + Math.sin(t1) * b;
    mk(g, G.box, M.dirt, (x0 + x1) / 2, .02, (z0 + z1) / 2, w, .1, Math.hypot(x1 - x0, z1 - z0) + .4, Math.atan2(x1 - x0, z1 - z0));
  }
  box(g, M.lawn, cx, cz, (a - w / 2) * 1.35, (b - w / 2) * 1.35, .06);
}
// The shared layout of a training ground of half-size R.
function drillGround(g, S, id, o = {}) {
  const R = S.r - 4, gz = 0, range = o.range ?? 70;
  box(g, M.sand, 0, 0, 2 * R, 2 * R, .06);
  fenceLine(g, -R, -R, R, -R); fenceLine(g, -R, R, R, R); fenceLine(g, -R, -R, -R, R);
  fenceLine(g, R, -R, R, gz - 6); fenceLine(g, R, gz + 6, R, R);
  for (const s of [-1, 1]) { box(g, o.gateMat || M.stone, R, gz + s * 6, 1.4, 1.4, 5); }
  box(g, o.gateMat || M.stone, R, gz, 1.4, 13.4, 1, 5);
  marker(g, R + 8, gz, { kind: 'drill', ground: id, slot: 'gate' }, 0, -Math.PI / 2);
  [-.8, -.5, -.2].forEach((f, i) => marker(g, -R * .35, R * f, { kind: 'drill', ground: id, slot: 'lane', idx: i, len: 34 }, 0, Math.PI / 2));
  const fx = -R * .62;
  [.38, .72].forEach((f, i) => marker(g, fx, R * f, { kind: 'drill', ground: id, slot: 'range', idx: i, dist: range }, 0, Math.PI / 2));
  for (let z = R * .22; z < R * .92; z += 3.2) butt(g, fx + range, z);
  ovalTrack(g, R * .5, -R * .4, R * .42, R * .3);
  marker(g, R * .5, -R * .4, { kind: 'drill', ground: id, slot: 'track', a: R * .42, b: R * .3 }, 0, 0);
  if (o.battery) {
    marker(g, fx, R * .06, { kind: 'drill', ground: id, slot: 'battery', dist: 70 }, 0, Math.PI / 2);
    for (const dz of [-6, 0, 6]) butt(g, fx + 70, R * .06 + dz);
    box(g, M.dirt, fx + 72, R * .06, 4, 20, 2.2);                                 // earth bank behind the targets
  }
  for (let x = -R + 6; x < R - 4; x += 9) for (const s of [-1, 1]) if (rnd() < .7) tree(g, x, s * (R + 4), o.tree || 'cypress', .85);
  return R;
}

// Arms for a training ground: an armory on the west side, shield racks along the fences, and shields piled by the lanes.
function arms(g, R, greek) {
  DT.armoryHut(g, -R * .9, -R * .42, Math.PI / 2, greek);
  [-62, -50, -14, 18].forEach((z, i) => DT.shieldRack(g, -R + 1.5, z, Math.PI / 2, 6, greek || i % 2 === 0));
  [-52, -32, -12, 8].forEach((x, i) => DT.shieldRack(g, x, -R + 1.5, 0, 6, greek || i % 2 === 1));
  for (const [x, z] of [[-50, -48], [-6, -27], [-6, -49], [-55, -6], [-52, -26]]) DT.shieldPile(g, x, z, rnd() * 6);
}

export function campusMartius(p, L, S) {
  const g = bld(p, 'Campus Martius', 'The Field of Mars, where Roman soldiers train: drill lanes for the century, an archery and sling range, a cavalry track and the scorpio battery.', 0, 0);
  const R = drillGround(g, S, 'campus', { battery: true, gateMat: M.wall });
  temple(g, R * .66, R * .66, -Math.PI / 2, 'Temple of Mars', .55, 'Temple of Mars, god of war. Soldiers swore their oath here before a campaign.');
  const t = bld(g, 'Tribunal', 'Platform where the general reviews the troops. The legion eagle and the unit standards stand beside it.', -R * .9, R * .06);
  box(t, M.stone, 0, 0, 7, 12, 1.6); steps(t, M.stone, 3.8, 0, 1.6, 4, 3, .5, 0);
  for (const s of [-1, 0, 1]) { mk(t, G.col, M.wood, -1.5, 1.6, s * 4, .08, 5.5, .08); mk(t, G.sph, M.gold, -1.5, 7.3, s * 4, .4, .3, .4); box(t, M.red, -1.5, s * 4 + .5, .05, 1, 1.4, 4.6); }
  for (let x = R * .35; x < R * .85; x += 3) box(g, M.wood, x, R * .14, .35, .35, 1.8);       // palus posts for sword drill
  const shed = bld(g, 'Armamentarium', 'Store of practice swords, wicker shields and spare pila.', R * .78, -R * .9);
  box(shed, M.plaster2, 0, 0, 12, 6, 4); roof(shed, M.roofC, 0, 0, 12, 6, 4, 1.6);
  arms(g, R, false);
}

export function gymnasium(p, L, S) {
  const g = bld(p, 'Gymnasium', 'Where Greek citizens trained body and mind: drill grounds for the phalanx, a javelin range, a riding track, a running track and the palaestra for wrestling.', 0, 0);
  const R = drillGround(g, S, 'gymnasium', { range: 38, gateMat: M.marble, tree: 'oak' });
  const pa = bld(g, 'Palaestra', 'Wrestling school: a sanded court ringed by colonnades, with rooms for oiling, bathing and lectures.', R * .58, R * .55);
  const W = 30, t = 6;
  for (const [x, z, w, d] of [[0, -W / 2 + t / 2, W, t], [0, W / 2 - t / 2, W, t], [-W / 2 + t / 2, 0, t, W - 2 * t], [W / 2 - t / 2, 0, t, W - 2 * t]]) {
    box(pa, M.white2, x, z, w, d, 5); roof(pa, M.roofA, x, z, w, d, 5, 1.6);
  }
  const ci = W / 2 - t - 1.4;
  for (let k = -ci; k <= ci; k += 2.6) for (const [x, z] of [[k, -ci], [k, ci], [-ci, k], [ci, k]]) column(pa, x, z, 0, 4.4, .22);
  box(pa, M.sand, 0, 0, 2 * ci - 1, 2 * ci - 1, .08);
  marker(pa, 0, 0, { kind: 'crowd', r: ci - 2, n: 10 });
  box(g, M.dirt, -R * .2, R * .93, R * 1.55, 5, .08);                                // running track (dromos)
  for (const x of [-R * .97, R * .57]) for (const s of [-1, 1]) box(g, M.marble, x, R * .93 + s * 2.6, .4, .4, 1.4);
  statue(g, -R * .9, -R * .9, Math.PI / 4, { name: 'Herakles', desc: 'Patron hero of the gymnasium, cast in bronze.', s: .45 });
  arms(g, R, true);
  DT.shieldWall(pa, 0, -W / 2 - .02, 2.6, 18, Math.PI, 1.3);
}

// The grand entrance: a processional way from the countryside to the Great West Gate, a triumphal arch,
// statues of heroes, fountains and two victory columns.
export function entrance(p, L, S) {
  const x1 = -168 - S.x - 2, x0 = -S.r;
  const g = bld(p, 'Processional way', 'Paved avenue from the countryside to the Great West Gate, lined with statues of the heroes of Atlantis.', 0, 0);
  box(g, M.main, (x0 + x1) / 2, 0, x1 - x0, 14, .1);
  box(g, M.pave, -18, 0, 26, 2 * S.r - 4, .08);
  for (let x = -4; x < x1 - 6; x += 12) for (const s of [-1, 1]) {
    statue(g, x, s * 10.5, s > 0 ? Math.PI : 0, { name: 'Hero of Atlantis', desc: 'One of the legendary founders, honoured on the way into the city.', s: .32, mat: rnd() < .5 ? M.bronze : M.marble });
    tree(g, x + 6, s * 9.5, 'cypress', .9);
  }
  for (const s of [-1, 1]) fountain(g, -18, s * 17, .9);
  for (const s of [-1, 1]) {
    const c = bld(g, 'Victory column', 'Column topped by a gilded Victory, welcoming travellers to Atlantis.', -34, s * 11);
    steps(c, M.marble, 0, 0, 3.6, 3.6, 2, .5, .3); column(c, 0, 0, 1, 15, .65);
    mk(c, G.cone, M.gold, 0, 16, 0, .7, 2.2, .7); mk(c, G.sph, M.gold, 0, 18.5, 0, .35, .35, .35);
    for (const w of [-1, 1]) { const wi = mk(c, G.box, M.gold, w * .55, 17.4, 0, .9, .1, .4); wi.rotation.z = w * .5; }
  }
  const a = bld(g, 'Arch of Poseidon', 'Triumphal arch over the processional way, crowned by a bronze four-horse chariot.', -18, 0, Math.PI / 2);
  for (const [x, w] of [[-9.25, 2.5], [-4, 2], [4, 2], [9.25, 2.5]]) box(a, M.marble, x, 0, w, 6, 12);
  for (const s of [-1, 1]) box(a, M.marble, s * 6.5, 0, 3, 6, 6, 6);
  box(a, M.marble, 0, 0, 6, 6, 3, 9);
  box(a, M.marble, 0, 0, 21, 6.4, 4, 12); box(a, M.gold, 0, 0, 12, 6.5, .9, 13.4);
  for (const s of [-1, 1]) for (const zz of [-3.3, 3.3]) column(a, s * 6.5, zz, 0, 12, .32);
  const q = new THREE.Group(); q.position.y = 16; a.add(q);
  for (let i = 0; i < 4; i++) { const x = -2.1 + i * 1.4; box(q, M.bronze, x, -1, .7, 2.2, 1.1, 1); box(q, M.bronze, x, .3, .4, .6, .9, 1.8); for (const lz of [-1.6, -.4]) box(q, M.bronze, x, lz, .2, .2, 1); }
  box(q, M.bronze, 0, 1.6, 3.4, 1.6, 1.2, .4); mk(q, G.col, M.gold, 0, 1.6, 2, .35, 2, .35); mk(q, G.sph, M.gold, 0, 3.8, 2, .3, .3, .3);
  marker(g, -26, 0, { kind: 'crowd', r: 10, n: 14 });
}

// ---------------- the Spartan agoge ----------------
// Where Spartan boys were raised as soldiers from the age of seven. A fighting ground ringed by a moat (the Platanistas),
// a parade ground where Spartiates drill the phalanx, a running track, wrestling pits, the barracks and the mess,
// and the sanctuary of Artemis Orthia. Lambda shields everywhere. The road comes in from the east.
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);
export function agoge(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Spartan agoge', 'The agoge, Sparta\'s training system. At seven a boy left home to live in a herd (agele) of boys under an older youth. They went barefoot, got one cloak a year, slept on reeds they pulled from the river Eurotas with their bare hands, and were fed so little that they were expected to steal food, and beaten if they were caught. They learned to run, wrestle, box, march and fight in the phalanx, and to answer in few words: being laconic comes from Lakonia. At twenty they joined a mess (syssition) and the army; only at thirty did they become full citizens. From the 420s BC Spartan shields carried the letter lambda (Λ) for Lakedaimon.', 0, 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  // a plain fence: Sparta famously had no city walls ("its walls are its men")
  for (let t = -R; t <= R; t += 3) for (const [x, z] of [[t, -R], [t, R], [-R, t], [R, t]]) if (!(x === R && Math.abs(z - 24) < 5)) box(g, M.wood, x, z, .25, .25, 1.4);
  for (const [x0, z0, x1, z1] of [[-R, -R, R, -R], [-R, R, R, R], [-R, -R, -R, R], [R, -R, R, 19], [R, 29, R, R]]) mk(g, G.box, M.wood, (x0 + x1) / 2, 1, (z0 + z1) / 2, .1, .1, Math.hypot(x1 - x0, z1 - z0), Math.atan2(x1 - x0, z1 - z0));
  for (const z of [19, 29]) { box(g, M.stone, R, z, 1, 1, 3); }
  for (let t = -R + 4; t < R; t += 10) { tree(g, t, -R - 4, 'oak', .9); tree(g, -R - 4, t, 'oak', .9); }
  // the Platanistas: an island fighting ground in a moat, reached by two bridges, ringed with plane trees
  const px = -24, pz = -18, ro = 15, ri = 11;
  const pl = bld(g, 'Platanistas', 'The Platanistas, "the plane-tree grove": an island ground ringed by a water channel and reached by two bridges, one guarded by a statue of Herakles, the other by Lycurgus, the lawgiver who founded the agoge. Two teams of youths fought here with fists, feet and teeth until one side was driven into the water. Pausanias saw it in the 2nd century AD.', px, pz);
  mk(pl, G.disc, M.terrace, 0, -1.2, 0, ro + .6, 1.26, ro + .6); mk(pl, G.disc, M.water, 0, -.5, 0, ro, .1, ro);
  mk(pl, G.disc, M.sand, 0, -1.2, 0, ri, 1.35, ri);
  for (const s of [-1, 1]) {
    box(pl, M.wood, s * (ri + ro) / 2, 0, ro - ri + 2, 3, .25, .05); for (const z of [-1.5, 1.5]) box(pl, M.wood, s * (ri + ro) / 2, z, ro - ri + 2, .12, .9, .3);
    statue(pl, s * (ro + 3), 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? { name: 'Herakles', desc: 'Herakles, ancestor of Sparta\'s two royal houses, guarding one bridge.', s: .22 } : { name: 'Lycurgus', desc: 'Lycurgus, the half-legendary lawgiver who gave Sparta its laws, its messes and the agoge.', s: .22, mat: M.marble });
  }
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .2; if (Math.abs(Math.cos(a)) > .93) continue; tree(pl, Math.cos(a) * (ro + 4), Math.sin(a) * (ro + 4), 'oak', 1.1); }
  for (const [x, z] of [[-4, -3], [3, 2], [-1, 5]]) marker(pl, x, z, { kind: 'spar', a: 'spartanBoy', b: 'spartanBoy', bare: true }, .15);
  // the parade ground: Spartiates drilling the phalanx, an officer pacing alongside
  const fx = 18, fz = -24;
  box(g, M.sand, fx, fz, 40, 26, .08);
  marker(g, fx - 6, fz, { kind: 'phalanx', look: 'spartans', ranks: 4, files: 12, len: 24 }, .08, Math.PI / 2);
  marker(g, fx - 6, fz + 10, { kind: 'phalanx', look: 'spartans', ranks: 2, files: 8, len: 18, phase: 6 }, .08, Math.PI / 2);
  work(g, fx, fz - 11, .08, 'master', 0, { look: 'spartanOfficer', route: [[-16, 0], [14, 0], [14, 4], [-16, 4]] });
  // the running track along the south side
  box(g, M.dirt, 0, R - 7, 2 * R - 10, 5, .1);
  for (const x of [-R + 6, R - 6]) for (const s of [-1, 1]) box(g, M.stone, x, R - 7 + s * 2.8, .4, .4, 1.3);
  const lap = [[-R + 8, R - 8], [R - 8, R - 8], [R - 8, R - 6], [-R + 8, R - 6]];
  for (let k = 0; k < 9; k++) { const mx = -R + 8 + k * 9, mz = R - 7; work(g, mx, mz, .1, 'run', 0, { look: 'spartanBoy', route: lap.map(([x, z]) => [x - mx, z - mz]) }); }
  // wrestling and boxing pits
  for (const [x, z] of [[-34, 22], [-22, 22], [-34, 33]]) {
    box(g, M.sand, x, z, 8, 8, .14); for (const [a, b, w, d] of [[0, -4, 8.4, .3], [0, 4, 8.4, .3], [-4, 0, .3, 8.4], [4, 0, .3, 8.4]]) box(g, M.stone, x + a, z + b, w, d, .35);
    marker(g, x, z, { kind: 'wrestle' }, .14);
  }
  work(g, -28, 28, .1, 'sell', -Math.PI / 4, { look: 'spartanOfficer' });
  // the sanctuary of Artemis Orthia
  greekTemple(g, 30, 24, 0, { name: 'Temple of Artemis Orthia', desc: 'Artemis Orthia, "Artemis the Upright", the goddess of the agoge. In a contest held at her altar, boys tried to snatch cheeses while older youths beat them back with whips. Thousands of lead figurines and carved masks offered by the boys have been dug up here.', nx: 4, nz: 6, sp: 2.4, ch: 5 });
  const al = bld(g, 'Altar of Artemis Orthia', 'Boys were tested here for courage and endurance. In Roman times the ritual became a show, and a stone theatre was built round the altar for tourists.', 30, 10);
  box(al, M.marble, 0, 0, 4, 2, 1.2); box(al, M.stone, 0, 0, 4.4, 2.4, .2, 1.2); for (let k = 0; k < 6; k++) mk(al, G.col, M.straw, -1.5 + k * .6, 1.4, 0, .22, .12, .22);
  // barracks, the mess and the reed beds
  const bk = bld(g, 'Barracks of the herds', 'The boys lived here by herds, not by families, with an older youth (eiren) in charge of each. Their beds were reeds.', -10, -R + 7);
  box(bk, M.mud2, 0, 0, 34, 6, 3.4); roof(bk, M.thatch, 0, 0, 34, 6, 3.4, 1.6);
  for (let x = -15; x <= 15; x += 5) box(bk, M.dark, x, 3.02, .9, .1, 1.8);
  for (let k = 0; k < 6; k++) mk(g, G.cone, M.straw, -28 + k * 1.6, .06, -R + 13, .9, .6, .5);
  const ms = bld(g, 'Mess hall (syssition)', 'Every Spartiate ate here with the same fifteen men, all his life, and paid his share in barley, wine, cheese and figs. The famous dish was black broth: pork boiled in blood and vinegar. A visitor from Sybaris tasted it and said he now understood why Spartans were not afraid to die.', 22, -R + 7);
  box(ms, M.plaster2, 0, 0, 18, 7, 4); roof(ms, M.roofC, 0, 0, 18, 7, 4, 1.8);
  for (let k = 0; k < 4; k++) { box(ms, M.wood, -6 + k * 4, 6, 3, 1, .75); marker(ms, -6 + k * 4, 6, { kind: 'crowd', r: 1.4, n: 3, sit: true }); }
  mk(ms, G.disc, M.dark, 9.8, 0, 6, .6, .1, .6); mk(ms, G.sph, M.fire, 9.8, .2, 6, .35, .25, .35); mk(ms, G.sph, M.dark, 9.8, .8, 6, .55, .45, .55);
  work(ms, 9.8, 7.1, 0, 'stir', Math.PI, { look: 'worker' });
  // lambda shields on racks, on the mess hall wall and piled by the grounds
  DT.armoryHut(g, -R + 4, -4, Math.PI / 2, true, 'Armory', 'Spears, swords and bronze-faced shields with the red lambda. A Spartan mother is said to have handed her son his shield with the words: come back with it, or on it.');
  DT.shieldWall(ms, 0, 3.52, 2.3, 12, 0, 1.2);
  for (const [x, z, ry] of [[-2, -36, 0], [8, -36, 0], [28, -36, 0], [-2, -12, Math.PI], [12, -9, Math.PI], [-R + 2, 12, Math.PI / 2], [-R + 2, 34, Math.PI / 2]]) lambdaRack(g, x, z, ry);
  for (const [x, z] of [[-6, -20], [40, -20], [-8, 12], [8, 8]]) DT.shieldPile(g, x, z, rnd() * 6);
  marker(g, 0, 0, { kind: 'eagle', r: 30, h: 30 });
}
// a rack of Spartan shields: every one bronze with the red lambda
function lambdaRack(g, x, z, ry) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  for (const s of [-1, 1]) box(r, M.wood, s * 3.2, -.35, .12, .12, 1.25);
  box(r, M.wood, 0, -.35, 6.6, .1, .1, 1.15);
  for (let i = 0; i < 6; i++) DT.aspis(r, -2.55 + i * 1.02, .55, -.1, 0, .32, DT.AR.bronze, 'lambda');
  for (let i = 0; i < 6; i++) { const sp = mk(r, G.box, M.wood, -2.6 + i * 1.02, 0, -.5, .045, 2.6, .045); sp.rotation.x = -.12; }
}
