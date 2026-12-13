// coast.js: life along the shore. Beaches, boardwalks on piles, the clifftop gladiator school,
// the navy yard where warships are repaired, and the sailors' training camp.
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, rail, bld, tree, mk, G, marker } from '../kit.js';
import { route } from '../terrain.js';
import * as DT from './details.js';

// Local ground height (relative to the site's own y) for sites on natural ground.
function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);

// ---------------- beach ----------------
// Local +z points out to sea (S.ry). Sunshades, mats, beached boats, a taverna, swimmers and people on the sand.
export function beach(p, L, S) {
  const gy = grounder(S), sea = -S.y, R = S.r;
  const g = bld(p, S.label || 'Beach', 'A sandy beach below the hills. Greeks and Romans swam in the sea, fished from the shore and hauled their boats up on the sand. Rich Romans built seaside villas round the Bay of Naples, and Baiae became the resort where the elite went to bathe, sail and party.', 0, 0, S.ry || 0);
  let shore = 0; for (let z = -R; z < R; z += .5) if (gy(0, z) < sea) { shore = z; break; }
  const on = (x, z) => Math.max(gy(x, z), sea);
  for (let k = 0; k < 6; k++) {                                                           // sunshades with mats beneath
    const x = -R * .6 + k * R * .22 + (rnd() - .5) * 3, z = shore - 7 - rnd() * 5, y = on(x, z), cl = pick([M.awning, M.awning2, M.linen, M.sky]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.wood, x + sx * 1.2, z + sz * 1.2, .09, .09, 2.3, y - .3);
    box(g, cl, x, z, 2.8, 2.8, .06, y + 2);
    box(g, pick([M.red, M.blue, M.ochre, M.white]), x - .4, z + .2, 1, 2, .04, y + .02); box(g, pick([M.red, M.blue, M.ochre]), x + .7, z - .2, 1, 2, .04, y + .02);
    if (rnd() < .6) { mk(g, G.col, M.amphora, x + 1.6, y, z + 1, .18, .6, .18); mk(g, G.sph, M.amphora, x + 1.6, y + .6, z + 1, .23, .23, .23); }
    marker(g, x, z + 1, { kind: 'crowd', r: 2.5, n: 3 }, y);
  }
  for (const [x, ry] of [[-R * .55, -.1], [-R * .45, .12], [R * .5, -.05]]) marker(g, x, shore - 2.5, { kind: 'boat', beached: true }, on(x, shore - 2.5) + .1, -Math.PI / 2 + ry);
  // a little taverna at the back of the sand
  const tx = R * .3, tz = shore - 17, ty = on(tx, tz), t = bld(g, 'Beach taverna', 'Grilled fish, bread, olives and cool wine under a reed awning.', tx, tz);
  box(t, M.wood, 0, -1.5, 6, 3.5, 2.8, ty - .4); roof(t, M.thatch, 0, -1.5, 6, 3.5, ty + 2.4, 1.2);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) box(t, M.wood, sx * 3, sz * 3.4, .12, .12, 2.6, ty - .2);
  box(t, M.vine, 0, 1.7, 6.4, 3.8, .12, ty + 2.4);
  for (const x of [-1.6, 1.6]) { mk(t, G.disc, M.wood, x, ty + .7, 1.8, .55, .08, .55); cyl(t, M.wood, x, 1.8, .08, .7, ty); }
  marker(t, 0, 1.8, { kind: 'crowd', r: 2, n: 5, sit: true }, ty);
  work(t, 1.8, -.2, ty, 'stir', Math.PI);
  // rocks at both ends and swimmers out in the shallows
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) mk(g, G.sph, M.mazeStone, s * R * .85 + (rnd() - .5) * 8, sea - .6, shore + (rnd() - .5) * 10, 1.2 + rnd() * 1.8, 1 + rnd() * 1.5, 1.2 + rnd() * 1.8);
  for (let i = 0; i < 7; i++) work(g, (rnd() - .5) * R, shore + 8 + rnd() * 16, 0, 'swim', rnd() * 6, { r: 7 });
  const nx = -R * .7, nz = shore - 12, ny = on(nx, nz);                                     // drying nets
  for (const x of [-2, 2]) box(g, M.wood, nx + x, nz, .14, .14, 2.2, ny - .2);
  box(g, M.wood, nx, nz, 4.4, .1, .1, ny + 1.9); box(g, M.linen, nx, nz, 4, .04, 1.5, ny + .35);
  work(g, nx, nz + 1.5, ny, 'mend', Math.PI);
}

// ---------------- boardwalk ----------------
// A timber walk on piles along a coast (S.pts in world metres), railed on the sea side, with benches,
// anglers and people out for a stroll.
export function boardwalk(p, L, S) {
  const H = S._H, pts = route(S.pts, 3), deck = (x, z) => Math.max(H(x, z) + .3, 1.6);
  const g = bld(p, S.label || 'Boardwalk', 'A timber boardwalk on oak piles, the evening walk of the town: fishermen with rods, families, couples, and sellers of roast chestnuts.', -S.x, -S.z);
  g.position.y = -S.y;                                                                     // build in world coordinates
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = (deck(x0, z0) + deck(x1, z1)) / 2, nx = -dz / l, nz = dx / l;
    mk(g, G.box, M.wood, cx, y - .22, cz, 3.2, .22, l + .06, a);
    for (let k = -1; k <= 1; k++) mk(g, G.box, M.dark, cx + nx * k, y - .005, cz + nz * k, .03, .01, l, a);    // plank seams
    const side = H(cx + nx * 5, cz + nz * 5) < H(cx - nx * 5, cz - nz * 5) ? 1 : -1, rx = cx + nx * side * 1.5, rz = cz + nz * side * 1.5;
    mk(g, G.box, M.wood, rx, y + .95, rz, .1, .1, l + .1, a);
    box(g, M.wood, x0 + nx * side * 1.5, z0 + nz * side * 1.5, .14, .14, 1.05, deck(x0, z0) - .05);
    if (H(cx, cz) < 1.3 && i % 2 === 0) for (const s of [-1, 1]) cyl(g, M.dark, cx + nx * s * 1.45, cz + nz * s * 1.45, .17, y + 4.2, -4.4);
    if (i % 9 === 4) box(g, M.wood, cx - nx * side * 1.2, cz - nz * side * 1.2, .5, .5, .45, y);
    if (i % 13 === 6) work(g, rx - nx * side * .4, rz - nz * side * .4, y, 'angler', Math.atan2(nx * side, nz * side));
  }
  const path = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
  for (let k = 0; k < 6; k++) work(g, path[0][0], path[0][1], 0, 'stroll', 0, { path, floor: 1.6, lift: .3, look: 'citizen' });
}

// ---------------- gladiator school ----------------
// On a clifftop over the sea (east is +x): a practice arena with stands, cell ranges behind porticoes,
// the training posts, weapon racks, a shrine to Nemesis and an infirmary.
export function ludus(p, L, S) {
  const R = S.r, g = bld(p, 'Gladiator school', 'A gladiator school (ludus) like the Ludus Magnus beside the Colosseum, built under Domitian with its own small arena and stands where people came to watch training. Recruits (tirones) learned on the palus, a wooden post, with wooden swords and wicker shields heavier than the real ones. Trainers (doctores), often veterans, each taught one fighting style: the murmillo, the thraex, the retiarius with net and trident, and the secutor who hunted him. Gladiators ate barley and beans, which earned them the nickname hordearii, barley men. The owner (lanista) hired his troupe out to the games. In 73 BC Spartacus broke out of a school at Capua with about 70 others.', 0, 0);
  box(g, M.pave, 0, 0, 2 * R, 2 * R, .12);
  // practice arena with three tiers of stands
  const ax = 4, A = 14, B = 9.5;
  mk(g, G.disc, M.sand, ax, .1, 0, A, .14, B);
  const ring = (k, h, mat, d) => {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, tm = (t0 + t1) / 2;
      if (Math.abs(Math.cos(tm) + 1) < .02) continue;                                     // gate on the west
      const x0 = ax + Math.cos(t0) * A * k, z0 = Math.sin(t0) * B * k, x1 = ax + Math.cos(t1) * A * k, z1 = Math.sin(t1) * B * k;
      mk(g, G.box, mat, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + .15, h, d, -Math.atan2(z1 - z0, x1 - x0));
    }
  };
  ring(1.03, 1.3, M.plaster2, .5); ring(1.12, 1.9, M.stone, 1.4); ring(1.22, 2.5, M.stone, 1.4); ring(1.32, 3.1, M.stone, 1.4);
  for (const [t, k] of [[1.2, 1.12], [2.1, 1.22], [-1.4, 1.22], [-2.3, 1.12]]) marker(g, ax + Math.cos(t) * A * k, Math.sin(t) * B * k, { kind: 'crowd', r: 1.6, n: 3, sit: true }, k > 1.2 ? 2.5 : 1.9);
  marker(g, ax - 2, -2.5, { kind: 'spar', a: 'murmillo', b: 'thraex' }, .24);
  marker(g, ax + 5, 3, { kind: 'spar', a: 'retiarius', b: 'secutor' }, .24);
  work(g, ax, 0, .24, 'doctore', 0, { route: [[-6, -6], [6, -6], [8, 0], [6, 6], [-6, 6], [-8, 0]] });
  // cell ranges north and south, behind porticoes, with a timber gallery above
  for (const s of [-1, 1]) {
    const z = s * (R - 4.5), cells = bld(g, 'Gladiators\' cells', 'Small cells, two men to a room, round the courtyard. The best fighters had better rooms and were worth a fortune to the lanista.', 0, z);
    box(cells, M.plaster2, 0, 0, 2 * R - 4, 7, 7.4); roof(cells, M.roofA, 0, 0, 2 * R - 4, 7, 7.4, 1.7);
    const fz = -s * 3.52;
    for (let x = -R + 4; x < R - 3; x += 3.2) { box(cells, M.dark, x, fz, .9, .1, 2, .12); box(cells, M.dark, x, fz, .6, .1, .6, 5.2); }
    const cz = -s * 7, n = Math.round((2 * R - 8) / 3.2);
    colonnade(cells, -R + 4, cz, R - 4, cz, n, .12, 3.4, .2);
    box(cells, M.roofB, 0, (cz + fz) / 2, 2 * R - 6, Math.abs(cz - fz) + .6, .15, 3.55);
    for (let x = -R + 4; x < R - 4; x += 1) box(cells, M.wood, x, cz + s * .1, .06, .06, .9, 3.7);
    box(cells, M.wood, 0, cz + s * .1, 2 * R - 8, .08, .08, 4.6);
  }
  // west wing: the gate, the lanista's rooms and the mess hall
  const ww = bld(g, 'Lanista\'s house', 'The owner\'s rooms, the mess hall and the strong room. Gladiators were property: slaves, prisoners of war and some free men who signed away their rights for the pay and the fame.', -R + 4.5, 0);
  box(ww, M.plaster, 0, 0, 8, 2 * R - 26, 8); roof(ww, M.roofC, 0, 0, 8, 2 * R - 26, 8, 2);
  box(ww, M.dark, -4.05, 0, .1, 3, 3.6); for (const s of [-1, 1]) box(ww, M.marble, -4.1, s * 1.9, .3, .5, 4.2); box(ww, M.marble, -4.1, 0, .3, 4.3, .5, 4);
  box(ww, M.dark, 4.05, 0, .1, 3, 3.6);
  // the pali: rows of wooden posts where recruits strike all day
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = -14 + k * 3.6, z = s * 15.5;
    box(g, M.wood, x, z, .32, .32, 1.9, .12); mk(g, G.sph, M.wood, x, 2.02, z, .2, .12, .2);
    work(g, x, z - s * 1.05, .12, 'palus', s > 0 ? 0 : Math.PI);
  }
  // the armory along the lanista's house: practice kit on racks, real arms locked away for the games
  const arm = bld(g, 'Armory', 'The school\'s armory (armamentarium). Training used wooden swords (rudis) and wicker shields twice the weight of the real ones; real weapons were locked up and handed out only for the games. The hoplomachus fought like a Greek hoplite, with a round bronze shield and a spear, usually against a thraex.', -20, 0);
  DT.shieldRack(arm, 0, -9.5, Math.PI / 2, 4, true); DT.shieldRack(arm, 0, 9.5, Math.PI / 2, 4, false);
  DT.spearRack(arm, 0, -4.6, Math.PI / 2, 6, ['dory', 'pilum']); DT.swordRack(arm, 0, 4.6, Math.PI / 2, ['gladius', 'gladius', 'spatha', 'xiphos']);
  for (let k = 0; k < 2; k++) { const sh = mk(arm, G.disc, M.straw, .3, 1, 6.6 + k * 1.1, .45, .06, .45); sh.rotation.z = Math.PI / 2; }
  work(arm, 1.4, -6.8, .12, 'sell', Math.PI / 2, { look: 'doctore' });
  // shrine of Nemesis, the infirmary and the clifftop railing
  const sh = bld(g, 'Shrine of Nemesis', 'Nemesis, the goddess of fate and retribution, was the patron of gladiators. Fighters left offerings here before the games.', R - 6, -R + 14.5);
  box(sh, M.marble, 0, 0, 3, 2.4, .5); for (const sx of [-1, 1]) column(sh, sx * 1.1, .8, .5, 2.6, .16);
  box(sh, M.marble, 0, -.2, 3, 2, .3, 3.1); roof(sh, M.roofA, 0, -.2, 3, 2, 3.4, .6, true, .15); box(sh, M.marble, 0, 2, .8, .6, .9);
  const inf = bld(g, 'Infirmary', 'Gladiators were valuable, so the schools paid for good doctors. Galen, the most famous physician of the Roman world, began his career treating the gladiators of Pergamon.', R - 7, R - 15.5);
  box(inf, M.plaster, 0, 0, 7, 5, 4); roof(inf, M.roofA, 0, 0, 7, 5, 4, 1.4); box(inf, M.dark, -3.55, 0, .1, 1.1, 2.1);
  rail(g, R - .6, -R + 7, R - .6, R - 7, .12);
  for (const s of [-1, 1]) tree(g, R - 3, s * (R - 9), 'cypress', .9);
  box(g, M.stone, -9, 0, 1, 3, .8); box(g, M.water, -9, 0, .8, 2.8, .06, .78);
  for (let i = 0; i < 6; i++) mk(g, G.col, M.amphora, -11 + (i % 3) * .5, .12, -2 + ((i / 3) | 0) * .5, .2, .7, .2);
}

// ---------------- navy yard ----------------
// Ship sheds on stone slipways running down into the sea to the north (-z), a warship hauled up for repair,
// shipwrights, a saw pit, pitch boiling for caulking, and the long arsenal behind.
export function navyYard(p, L, S) {
  const gy = grounder(S), sea = -S.y;
  const g = bld(p, 'Navy yard', 'The navy yard (neoria). Warships were hauled up stone slipways into covered sheds to dry out between campaigns, because a soaked hull grew heavy and rotted. Athens\' harbour at Piraeus had 372 ship sheds in the 4th century BC. Here shipwrights replace sprung planks, caulk the seams with hot pitch, fit new oars and re-rig, while the arsenal behind stores sails, ropes and oars for every ship.', 0, 0);
  let shore = 0; for (let z = 30; z > -40; z -= .5) if (gy(0, z) < sea) { shore = z; break; }
  const top = Math.max(gy(0, shore + 14), sea + 1.5), z0 = shore + 14, z1 = shore - 18, len = z0 - z1, slope = Math.atan2(top - (sea - 1.6), len);
  for (let k = 0; k < 4; k++) {
    const x = -15 + k * 10;
    const ramp = new THREE.Group(); ramp.position.set(x, (top + sea - 1.6) / 2, (z0 + z1) / 2); ramp.rotation.x = -slope; g.add(ramp);
    box(ramp, M.stone, 0, 0, 7, len, .6, -.6);
    for (let z = -len / 2 + 1; z < len / 2; z += 2.5) box(ramp, M.wood, 0, z, 5.5, .4, .25);
    // shed: columns down both sides and a tiled gable roof
    for (let z = z1 + 8; z <= z0; z += 4) for (const s of [-1, 1]) column(g, x + s * 4.6, z, Math.max(gy(x + s * 4.6, z), sea), top + 6.5 - Math.max(gy(x + s * 4.6, z), sea), .3, M.stone);
    roof(g, M.roofA, x, (z0 + z1 + 8) / 2, 9.6, len - 8, top + 6.5, 2.2, true, .2);
    if (k === 1 || k === 2) {
      const hz = z0 - 14, hy = top - (z0 - hz) * Math.tan(slope);
      marker(g, x, hz, { kind: 'hull', type: k === 1 ? 'galley' : 'trireme', tilt: -slope }, hy + .9, Math.PI / 2);
      for (const s of [-1, 1]) for (const dz of [-5, 4]) work(g, x + s * 3.2, hz + dz, hy - (dz * Math.tan(slope)), 'wright', s > 0 ? -Math.PI / 2 : Math.PI / 2);
      for (const s of [-1, 1]) for (const dz of [-6, 0, 6]) { const pr = mk(g, G.box, M.wood, x + s * 2.6, hy - .4 - dz * Math.tan(slope), hz + dz, .2, 2.2, .2); pr.rotation.z = s * .5; }
    }
  }
  // the arsenal, timber, the saw pit, pitch pots and rope
  const ay = gy(0, z0 + 12), ar = bld(g, 'Arsenal', 'The arsenal (skeuotheke): a long hall where every ship\'s sails, rigging, oars and gear were stored and listed. The one built by the architect Philon at Piraeus was about 130 m long.', 0, z0 + 12);
  box(ar, M.plaster2, 0, 0, 40, 8, 7, ay - 1); roof(ar, M.roofC, 0, 0, 40, 8, ay + 6, 2);
  for (let x = -18; x <= 18; x += 3) box(ar, M.dark, x, -4.05, .7, .1, 1, ay + 4);
  box(ar, M.dark, 0, -4.05, 2.6, .1, 3.2, ay - .2);
  const tx = 24, tz = z0 + 4, ty = gy(tx, tz);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - (i % 2); k++) { const lg = mk(g, G.col, M.wood, tx + k * .55, ty + .3 + i * .5, tz - 3, .28, 7, .28); lg.rotation.x = Math.PI / 2; }
  box(g, M.dark, tx, tz + 4, 1.4, 4, .1, ty); box(g, M.wood, tx, tz + 4, .8, 4.2, .3, ty + 1.2);
  work(g, tx, tz + 4, ty + 1.5, 'sawyer', 0, { top: true }); work(g, tx, tz + 4.3, ty - 1.2, 'sawyer', 0);
  const px = -24, pz = z0 + 3, py = gy(px, pz);
  box(g, M.stone, px, pz, 1.6, 1.6, .5, py); mk(g, G.sph, M.fire, px, py + .5, pz, .4, .25, .4); cyl(g, M.dark, px, pz, .6, .9, py + .5);
  work(g, px + 1.4, pz, py, 'stir', -Math.PI / 2);
  for (let i = 0; i < 4; i++) { const c = mk(g, G.disc, M.straw, px + 3 + i * 1.3, py, pz + 3, .6, .35, .6); }
  work(g, 4, z0 + 4, gy(4, z0 + 4), 'carry', 0, { load: 'log', route: [[20, 0], [20, -2], [0, -2], [-6, -8], [0, -2]] });
  work(g, -6, z0 + 6, gy(-6, z0 + 6), 'mend', Math.PI);
  DT.shipArch(g, -30, z0 + 12, gy(-30, z0 + 12) - .2, Math.PI / 2, 13, 'Arch of the Fleet', 'The gateway to the navy yard, crowned with a bronze warship and the rams of captured ships. After Actium in 31 BC, Augustus built a victory monument studded with the rams of Antony and Cleopatra\'s ships.');
}

// ---------------- sailors' training camp ----------------
// Oarsmen practise in a rowing frame on land, deckhands climb a training mast, marines drill for boarding,
// and recruits learn to swim in the sea below.
export function sailorCamp(p, L, S) {
  const R = S.r, g = bld(p, 'Sailors\' training camp', 'Training camp for crews. A trireme needed 170 rowers pulling in time to the coxswain\'s call and a piper\'s tune, so new oarsmen learned in a practice frame on land before they went to sea. Deckhands learned to climb the rigging and handle the sail, the marines (epibatai) drilled with spear and shield for boarding, and everyone learned to swim.', 0, 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .1);
  // the rowing frame: a hull-shaped deck with three files of benches, oars out both sides
  const f = bld(g, 'Rowing frame', 'A dry-land rowing frame. The coxswain (keleustes) calls the stroke and a piper (auletes) keeps the rhythm.', 0, 6);
  box(f, M.wood, 0, 0, 20, 4.4, .6); for (const s of [-1, 1]) box(f, M.wood, 0, s * 2.2, 20, .2, .5, .6);
  for (let x = -8; x <= 7; x += 2.2) for (const s of [-1, 1]) {
    box(f, M.wood, x, s * 1.3, .5, 1.4, .45, .6);
    work(f, x, s * 1.3, .6, 'row', -Math.PI / 2, { side: s });
  }
  work(f, -9.6, 0, .6, 'call', Math.PI / 2); work(f, 9.4, .8, .6, 'call', -Math.PI / 2, { look: 'actor' });
  // a training mast with its yard and rigging
  const mx = 10, mz = -8;
  cyl(g, M.wood, mx, mz, .22, 14, .1); box(g, M.wood, mx, mz, .2, 10, .2, 12.5); box(g, M.linen, mx + .15, mz, .1, 8.6, .5, 12);
  for (const s of [-1, 1]) { const L2 = Math.hypot(5, 12.5), rp = mk(g, G.box, M.dark, mx, .1, mz + s * 2.5, .04, L2, .04); rp.rotation.x = s * Math.atan2(5, 12.5); }
  work(g, mx + .45, mz, .1, 'climb', -Math.PI / 2); work(g, mx - .45, mz, .1, 'climb', Math.PI / 2);
  // marines drilling for boarding
  marker(g, -10, -8, { kind: 'spar', a: 'marine', b: 'marine' }, .1);
  marker(g, -3, -12, { kind: 'spar', a: 'marine', b: 'marine' }, .1);
  // tents, the mess fire, knots and nets
  for (let x = -R + 4; x < R - 3; x += 5) for (const z of [R - 4, R - 9]) if (Math.abs(x) > 3) roof(g, M.cloth, x, z, 3, 4, 0, 2.2, true, 0);
  mk(g, G.disc, M.dark, 0, .1, R - 6.5, .9, .1, .9); mk(g, G.sph, M.fire, 0, .3, R - 6.5, .4, .3, .4);
  marker(g, 0, R - 6.5, { kind: 'crowd', r: 2.5, n: 5, sit: true });
  for (const x of [14, 16]) work(g, x, 10, .1, 'mend', Math.PI);
  const sh = bld(g, 'Shrine of Poseidon', 'Sailors prayed to Poseidon, god of the sea, before every voyage.', -R + 3, 0);
  box(sh, M.marble, 0, 0, 2, 2.4, 1); mk(sh, G.col, M.bronze, 0, 1, 0, .25, 1.6, .25); for (let k = -1; k <= 1; k++) mk(sh, G.col, M.bronze, .3, 2.6, k * .2, .04, .6, .04);
  for (let i = 0; i < 6; i++) work(g, (rnd() - .5) * 30, -R - 26 - rnd() * 12, 0, 'swim', rnd() * 6, { r: 6 });
  DT.armoryHut(g, -16, -15, 0, true, 'Armory', 'The camp armory: spears and round shields for the marines (epibatai), boarding pikes, grappling hooks and spare oars.');
  DT.shieldRack(g, -19.5, -7, Math.PI / 2, 4, true); DT.shieldPile(g, 4, -16, 1);
}
