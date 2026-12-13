// civic.js: theatre, amphitheatre, barracks, fountains, honorific columns, wells and street props.
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, steps, bld, lot, tree, mk, G, marker } from '../kit.js';

// Place n boxes around an arc (centre cx,cz, radius r, from angle a0 to a1). Used for seating tiers.
function arc(g, mat, cx, cz, r, a0, a1, w, d, h, y = 0) {
  const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / w));
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + .5) / n, b = mk(g, G.box, mat, cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, (Math.abs(a1 - a0) * r / n) + .15, h, d);
    b.rotation.y = a;
  }
}

export function theater(p, L) {
  const { g, w, d } = lot(p, 'Theatre', 'Semicircular theatre for plays and music, seating about 3,000.', L);
  const R = Math.min(w / 2, d) - 1.5, cz = d / 2 - 4, rows = Math.floor((R - 6) / 1.1);
  box(g, M.pave, 0, 0, w - 1, d - 1, .12);
  mk(g, G.disc, M.marble, 0, .12, cz, 6, .15, 6);                       // orchestra
  for (let i = 0; i < rows; i++) arc(g, M.stone, 0, cz, 6.5 + i * 1.1, Math.PI / 2, Math.PI * 1.5, 2.5, 1.2, .55 + i * .55);
  arc(g, M.plaster, 0, cz, R, Math.PI / 2, Math.PI * 1.5, 3, 1.2, rows * .55 + 3);   // outer wall
  for (let a = Math.PI / 2 + .12; a < Math.PI * 1.5; a += .22) mk(g, G.box, M.dark, Math.sin(a) * (R + .62), 1, cz + Math.cos(a) * (R + .62), 1.3, 2.4, .1, a);
  // stage building (scaenae frons)
  box(g, M.plaster, 0, cz + 3, R * 2 - 4, 3.5, 10); roof(g, M.roofA, 0, cz + 3, R * 2 - 4, 3.5, 10, 1.4);
  box(g, M.marble, 0, cz + 1, R * 1.4, 1.6, 1.2);
  colonnade(g, -R * .6, cz + .9, R * .6, cz + .9, 9, 1.2, 4, .28);
  colonnade(g, -R * .6, cz + .9, R * .6, cz + .9, 9, 5.4, 3.5, .25);
}

export function amphitheater(p, L) {
  const g = bld(p, 'Amphitheatre', 'Oval arena for gladiator games and beast hunts, ringed by three storeys of arches. Mornings brought the venatio: lions, bears and bulls hunted on the sand by bestiarii with spears. Gladiators fought in the afternoon.', L.x, L.z);
  const A = L.w / 2 - 2, B = (L.d / 2 - 2) * .78, ar = .45, H = 16;
  const at = (k, t) => [Math.cos(t) * A * k, Math.sin(t) * B * k];
  mk(g, G.disc, M.sand, 0, 0, 0, A * ar, .3, B * ar);
  const n = 64;
  for (let i = 0; i < n; i++) {
    const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, tm = (t0 + t1) / 2;
    // seating wedge: 8 tiers rising outward
    for (let k = 0; k < 8; k++) {
      const f = ar + .06 + k * (1 - ar - .08) / 8, [x0, z0] = at(f, t0), [x1, z1] = at(f, t1);
      const b = mk(g, G.box, M.stone, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + .2, 1.6 + k * 1.6, 3.4);
      b.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    }
    const [x0, z0] = at(1, t0), [x1, z1] = at(1, t1), [xm, zm] = at(1.01, tm), rot = -Math.atan2(z1 - z0, x1 - x0);
    const wall = mk(g, G.box, M.plaster2, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + .2, H, 1.4); wall.rotation.y = rot;
    for (const y of [1, 6, 11]) { const a = mk(g, G.box, M.dark, xm, y, zm, Math.hypot(x1 - x0, z1 - z0) * .55, 3.4, .3); a.rotation.y = rot; }
  }
  for (const s of [-1, 1]) { box(g, M.dark, s * (A * ar + .2), 0, .4, 4, 3.4); }                     // gates for the fighters
  // the hunt: trapdoors where lifts raise beasts from the cages below, rocks and shrubs for cover, a fence before the podium
  for (const [x, z] of [[.62, 0], [-.62, 0], [0, .62], [0, -.62]]) box(g, M.dark, x * A * ar, z * B * ar, 1.7, 1.7, .06, .3);
  for (const t of [.8, 2.4, 3.9, 5.5]) { const [x, z] = at(ar * .93, t); mk(g, G.sph, M.mazeStone, x, .3, z, 1.3, .9, 1.1); tree(g, x + 1.4, z, 'oak', .4); }
  for (let i = 0; i < 48; i++) { const [x, z] = at(ar * .985, i / 48 * Math.PI * 2); box(g, M.wood, x, z, .18, .18, 2.4, .3); }
  for (const y of [1.4, 2.6]) for (let i = 0; i < 48; i++) {
    const t0 = i / 48 * Math.PI * 2, t1 = (i + 1) / 48 * Math.PI * 2, [x0, z0] = at(ar * .985, t0), [x1, z1] = at(ar * .985, t1);
    const r = mk(g, G.box, M.wood, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + .1, .1, .1); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  }
  // the emperor's box on the north side, under a red canopy
  const pv = bld(g, 'Imperial box', 'The pulvinar: the best seats, for the emperor, the magistrates and the Vestal Virgins. From here the editor of the games decided whether a beaten gladiator lived or died.', 0, -B * (ar + .07));
  box(pv, M.marble, 0, 0, 9, 4, 3.2); for (const x of [-4, -1.3, 1.3, 4]) column(pv, x, 1.6, 3.2, 2.6, .2);
  box(pv, M.awning, 0, 0, 9.6, 4.6, .2, 5.9); box(pv, M.gold, 0, 1.9, 2.4, .3, .9, 3.2);
  // masts round the top of the wall that held the velarium, the great sun awning worked by sailors
  for (let i = 0; i < 32; i++) { const [x, z] = at(1.005, i / 32 * Math.PI * 2); box(g, M.wood, x, z, .3, .3, 6, H); }
  marker(g, 0, 0, { kind: 'arena', a: A * ar, b: B * ar, A, B, ar }, .3);
}

export function barracks(p, L) {
  const { g, w, d } = lot(p, 'Barracks', 'Home of the city garrison: rows of bunk rooms around a drill yard.', L);
  box(g, M.dirt, 0, 0, w - 1, d - 1, .1);
  for (const s of [-1, 1]) { box(g, M.plaster2, 0, s * (d / 2 - 3.5), w - 2, 5, 4); roof(g, M.roofC, 0, s * (d / 2 - 3.5), w - 2, 5, 4, 1.3); }
  box(g, M.plaster, -w / 2 + 3.5, 0, 5, d - 12, 5.5); roof(g, M.roofC, -w / 2 + 3.5, 0, 5, d - 12, 5.5, 1.4);
  for (let i = 0; i < 3; i++) { const x = -2 + i * 4; box(g, M.wood, x, -d / 2 + 8, .2, .2, 4); box(g, M.red, x + .6, -d / 2 + 8, 1.1, .05, 1.3, 2.5); }
  for (let i = 0; i < 6; i++) box(g, M.wood, w / 2 - 3, -d / 4 + i * 2.2, .3, .3, 1.8);   // training posts
}

// Street fountain: stepped basin, pillar and a small statue.
export function fountain(p, x, z, s = 1) {
  const g = bld(p, 'Fountain', 'Public fountain fed by the aqueduct. Most homes drew their water here.', x, z); g.scale.setScalar(s);
  mk(g, G.disc, M.marble, 0, 0, 0, 2.4, .7, 2.4); mk(g, G.disc, M.water, 0, .1, 0, 2.05, .66, 2.05);
  cyl(g, M.marble, 0, 0, .35, 2.2, .6); mk(g, G.sph, M.marble, 0, 2.9, 0, .45, .55, .45);
  return g;
}
// Honorific column with a gilded figure on top.
export function honorColumn(p, x, z) {
  const g = bld(p, 'Honorific column', 'Column raised to honour a victorious general.', x, z);
  steps(g, M.marble, 0, 0, 4, 4, 2, .5, .4); column(g, 0, 0, 1, 12, .7);
  mk(g, G.col, M.gold, 0, 13, 0, .35, 1.6, .35); mk(g, G.sph, M.gold, 0, 14.9, 0, .32, .32, .32);
  return g;
}
// Clutter: amphorae, crates, barrels, sacks.
export function goods(g, x, z, n = 6, spread = 2) {
  for (let i = 0; i < n; i++) {
    const gx = x + (rnd() - .5) * spread * 2, gz = z + (rnd() - .5) * spread * 2, k = rnd();
    if (k < .45) { mk(g, G.col, M.amphora, gx, 0, gz, .22, .75, .22); mk(g, G.sph, M.amphora, gx, .7, gz, .3, .3, .3); }
    else if (k < .75) box(g, M.wood, gx, gz, .8, .8, .7);
    else mk(g, G.sph, M.cloth, gx, .25, gz, .4, .3, .4);
  }
}
export function well(p, x, z) {
  const g = bld(p, 'Well', 'Village well.', x, z);
  cyl(g, M.stone, 0, 0, 1, 1); for (const s of [-1, 1]) box(g, M.wood, s * .9, 0, .15, .15, 2.4); box(g, M.wood, 0, 0, 2, .15, .15, 2.3);
  return g;
}
