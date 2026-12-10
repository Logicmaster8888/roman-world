// training.js: where soldiers train (Campus Martius, Gymnasium) and the grand entrance to Atlantis.
// A training ground drops 'drill' markers that army.js uses as slots:
//   lane (infantry drills), range (missile troops, targets to the east), track (cavalry oval),
//   battery (artillery), gate (where new units march in). Every ground faces east (+x).
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, steps, rail, bld, tree, mk, G, marker } from '../kit.js';
import { statue } from './greek.js';
import { temple } from './roman.js';
import { fountain } from './civic.js';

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
