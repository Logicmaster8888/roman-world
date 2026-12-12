// neighborhood.js: everyday buildings of the Greek and Roman quarters.
// Every builder takes (parent, lot). lot.dir says which way the front faces the street (see face() in kit.js);
// in local coordinates the street is always toward +z.
import { THREE, M, ROOFS, rnd, pick, box, cyl, roof, column, colonnade, steps, face, tree, mk, G, marker } from '../kit.js';
import { goods } from './civic.js';
import * as Dt from './details.js';

const door = (g, x, z, w = 1.1, h = 2.2, mat = M.dark) => box(g, mat, x, z, w, .12, h);
const win = (g, x, z, y, w = .7, h = .7) => box(g, M.dark, x, z, w, .1, h, y);
const bench = (g, x, z, w, d = .5, mat = M.stone) => box(g, mat, x, z, w, d, .45);
const table = (g, x, z) => { mk(g, G.disc, M.wood, x, .7, z, .55, .08, .55); cyl(g, M.wood, x, z, .08, .7); };
const amphorae = (g, x, z, n) => { for (let i = 0; i < n; i++) { mk(g, G.col, M.amphora, x + (i % 4) * .55, 0, z + ((i / 4) | 0) * .55, .2, .7, .2); mk(g, G.sph, M.amphora, x + (i % 4) * .55, .7, z + ((i / 4) | 0) * .55, .26, .26, .26); } };

// ---------------- Greek quarter ----------------

export function pastasHouse(p, L) {
  const { g, w, d } = face(p, 'Pastas house', 'Greek middle-class courtyard house of mudbrick and timber. Rooms open onto a sheltered porch (the pastas) on the sunny side of the courtyard; the women\'s quarters are upstairs.', L);
  const W = w - .6, D = d - .6, rb = Math.max(3.6, D * .36), bz = -D / 2 + rb / 2, rm = pick(ROOFS);
  box(g, M.mud, 0, bz, W, rb, 4);                                                   // back wing: storerooms, andron, kitchen
  box(g, M.mud2, -W / 4, bz, W / 2, rb, 2.8, 4);                                    // upper storey (gynaeceum)
  roof(g, rm, -W / 4, bz, W / 2, rb, 6.8, 1.3); roof(g, rm, W / 4, bz, W / 2, rb, 4, 1.3);
  for (let x = -W / 2 + 1; x < 0; x += 1.6) win(g, x, bz + rb / 2 + .02, 5.2, .5, .6);
  const pz = bz + rb / 2 + 1.3, n = Math.max(3, Math.round(W / 2.6));                // the pastas porch
  colonnade(g, -W / 2 + 1, pz + 1, W / 2 - 1, pz + 1, n, 0, 3, .16);
  roof(g, rm, 0, pz, W, 2.6, 3, .5, false, .2);
  for (let i = 0; i < 3; i++) door(g, -W / 3 + i * W / 3, bz + rb / 2 + .02, .9, 2.1);
  const sw = Math.min(4, W * .3), fz = pz + 1.3, sd = D / 2 - fz - .5;               // side wing along the courtyard
  if (sd > 2) { box(g, M.mud, W / 2 - sw / 2, fz + sd / 2, sw, sd, 3.4); roof(g, rm, W / 2 - sw / 2, fz + sd / 2, sw, sd, 3.4, 1.1); }
  box(g, M.mud, -sw / 2, D / 2 - .25, W - sw, .5, 2.6);                             // street wall
  door(g, -W / 4, D / 2 + .02, 1.3, 2.3, M.shutter);
  if (rnd() < .35) Dt.bougainvillea(g, W / 6, D / 2, 2.4, W / 3);
  if (rnd() < .4) Dt.plant(g, -W / 4 + 1.2, D / 2 + .35, 0, .8);
  box(g, M.dirt, -sw / 2, (fz + D / 2) / 2, W - sw - .6, D / 2 - fz - .6, .08);      // courtyard
  box(g, M.marble, -sw / 2 - .5, (fz + D / 2) / 2, .8, .8, .9);                      // household altar
  cyl(g, M.stone, -W / 2 + 1.4, (fz + D / 2) / 2 + .6, .45, .6);                     // cistern head
  if (rnd() < .5) tree(g, -sw / 2 + 1.6, (fz + D / 2) / 2 - .4, 'olive', .45);
}

export function synoikia(p, L) {
  const { g, w, d } = face(p, 'Synoikia', 'Multi-family house of rented rooms. Several working families shared the yard, the well and the stairs.', L);
  const W = w - .6, D = d - .6, t = Math.min(4, D / 3), h = 6.2, rm = pick(ROOFS);
  box(g, M.mud, 0, -D / 2 + t / 2, W, t, h); roof(g, rm, 0, -D / 2 + t / 2, W, t, h, 1.2);
  for (const s of [-1, 1]) { box(g, M.mud2, s * (W / 2 - t / 2), t / 2, t, D - t, h - 1.2); roof(g, rm, s * (W / 2 - t / 2), t / 2, t, D - t, h - 1.2, 1.1); }
  box(g, M.mud, 0, D / 2 - .25, W - 2 * t, .5, 2.8); door(g, 0, D / 2 + .02, 1.4, 2.4, M.shutter);
  const gz = -D / 2 + t + .7;                                                       // wooden gallery and stair
  box(g, M.wood, 0, gz, W - 2 * t, 1.4, .2, 3); for (let x = -W / 2 + t + .5; x < W / 2 - t; x += 2) box(g, M.wood, x, gz + .6, .15, .15, 3);
  const st = mk(g, G.box, M.wood, W / 2 - t - 1.2, 0, 0, 1, .25, 4.6); st.rotation.x = .65; st.position.set(W / 2 - t - 1.2, 1.5, gz + 2.2);
  for (let x = -W / 2 + 1; x < W / 2 - .5; x += 1.8) { door(g, x, -D / 2 + t + .02, .8, 2); win(g, x, -D / 2 + t + .02, 4); }
  for (let x = -W / 2 + t + .8; x < W / 2 - t - .5; x += .8) box(g, pick([M.cloth, M.awning2, M.red, M.sky]), x, gz + 1.8, .6, .04, .8, 3.6);   // washing
  cyl(g, M.stone, 0, (gz + D / 2) / 2 + .5, .5, .7);
  marker(g, 0, (gz + D / 2) / 2, { kind: 'crowd', r: Math.max(1.5, (D / 2 - gz) / 2 - 1), n: 3 });
}

export function ergasterion(p, L) {
  const smith = rnd() < .45;
  const { g, w, d } = face(p, 'Ergasterion', smith ? 'Smithy attached to the family home. The smith hammers at the front; the family lives behind and above.' : 'Potter\'s workshop attached to the family home, with a kiln and pots drying in the sun.', L);
  const W = w - .6, D = d - .6, hd = D * .5, rm = pick(ROOFS);
  box(g, M.mud, 0, -D / 2 + hd / 2, W, hd, 5.6); roof(g, rm, 0, -D / 2 + hd / 2, W, hd, 5.6, 1.4);
  win(g, -W / 4, -D / 2 + hd + .02, 3.6); win(g, W / 4, -D / 2 + hd + .02, 3.6); door(g, 0, -D / 2 + hd + .02);
  const sz = -D / 2 + hd + 2;                                                       // open workshop shed
  for (const s of [-1, 1]) box(g, M.wood, s * (W / 2 - .5), sz + 1.5, .2, .2, 3);
  roof(g, rm, 0, sz, W, 4.2, 3, .6, false, .2);
  box(g, M.wood, -W / 4, sz + .6, 2.2, .8, .9);                                     // workbench
  if (smith) {
    box(g, M.stone, W / 4, sz - .4, 1.8, 1.4, 1.1); mk(g, G.sph, M.fire, W / 4, 1.2, sz - .4, .45, .25, .45);
    box(g, M.iron, W / 4 - 1.6, sz + .8, .5, .3, .8); goods(g, 0, D / 2 - 2, 3, 1);
    marker(g, W / 4 - 1.6, sz + 1.75, { kind: 'work', job: 'smith', sparks: true }, 0, Math.PI);
  } else {
    mk(g, G.dome, M.dirt, W / 4, 0, sz + 2.2, 1.5, 1.8, 1.5); mk(g, G.col, M.dark, W / 4, 1.6, sz + 2.2, .3, .5, .3);
    amphorae(g, -W / 2 + 1, D / 2 - 3, 8);
  }
  if (!smith) marker(g, 0, sz + 1, { kind: 'crowd', r: 1.5, n: 2 });
}

export function kapelion(p, L) {
  const { g, w, d } = face(p, 'Kapelion', 'Tavern selling wine by the cup, bread and olives. Dice and gossip until late.', L);
  const W = w - .6, D = d - .6, bd = D * .48, rm = pick(ROOFS);
  box(g, M.white2, 0, -D / 2 + bd / 2, W, bd, 3.8); roof(g, rm, 0, -D / 2 + bd / 2, W, bd, 3.8, 1.2);
  box(g, M.dark, 0, -D / 2 + bd + .02, W * .5, .1, 2.4);
  const tz = -D / 2 + bd + (D - bd) / 2;                                             // vine pergola over the terrace
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.wood, sx * (W / 2 - .6), tz + sz * ((D - bd) / 2 - .6), .18, .18, 2.8);
  box(g, M.vine, 0, tz, W - .8, D - bd - .8, .25, 2.8);
  for (let i = 0; i < 3; i++) { const x = -W / 3 + i * W / 3; table(g, x, tz); bench(g, x, tz - 1.1, 1.6, .4, M.wood); bench(g, x, tz + 1.1, 1.6, .4, M.wood); }
  amphorae(g, W / 2 - 2.4, -D / 2 + bd + .5, 4);
  marker(g, 0, tz, { kind: 'crowd', r: 2.5, n: 7, sit: true });
}

export function lesche(p, L) {
  const { g, w, d } = face(p, 'Lesche', 'Public lounge: a shady hall with benches where men met to talk and pass the hot hours.', L);
  const W = w - 1, D = d - 1.5;
  steps(g, M.stone, 0, 0, W, D, 2, .25, .2);
  box(g, M.white2, 0, -D / 2 + .5, W - 1, .6, 4.4, .5);
  for (const s of [-1, 1]) box(g, M.white2, s * (W / 2 - .8), 0, .6, D - 1, 4.4, .5);
  colonnade(g, -W / 2 + 1.2, D / 2 - 1, W / 2 - 1.2, D / 2 - 1, Math.max(3, Math.round(W / 2.4)), .5, 3.9, .22);
  roof(g, M.roofB, 0, 0, W, D, 4.9, 1.4);
  bench(g, 0, -D / 2 + 1.2, W - 2.4, .6, M.marble); for (const s of [-1, 1]) bench(g, s * (W / 2 - 1.5), 0, .6, D - 3, M.marble);
  marker(g, 0, -D / 2 + 1.6, { kind: 'crowd', r: W / 3, n: 6, sit: true }, .5);
}

export function krene(p, L) {
  const { g, w, d } = face(p, 'Krene', 'Public fountain house. Water from the aqueduct pours from bronze lion-head spouts into a stone basin, and the neighbourhood fills its jars here.', L);
  const W = Math.min(w - 2, 9), D = Math.min(d - 2, 7);
  box(g, M.pave, 0, 0, w - .4, d - .4, .1);
  steps(g, M.marble, 0, -.6, W, D, 2, .25, .2);
  box(g, M.marble, 0, -D / 2 + .9, W - .6, .6, 4.2, .5);
  for (const s of [-1, 1]) box(g, M.marble, s * (W / 2 - .6), -.6, .7, D - 1.6, 4.2, .5);
  column(g, -W / 6, D / 2 - 1.8, .5, 3.7, .26); column(g, W / 6, D / 2 - 1.8, .5, 3.7, .26);
  box(g, M.marble, 0, -.6, W, D - 1, .7, 4.7); roof(g, M.roofA, 0, -.6, W, D - 1, 5.4, 1.2, true, .2);
  box(g, M.stone, 0, -D / 2 + 2.2, W - 2, 1.6, .8, .5); box(g, M.water, 0, -D / 2 + 2.2, W - 2.3, 1.3, .1, 1.22);
  for (let i = -1; i <= 1; i++) { box(g, M.gold, i * 1.6, -D / 2 + 1.25, .35, .3, .35, 2.4); box(g, M.water, i * 1.6, -D / 2 + 1.45, .1, .1, 1.1, 1.3); }
  marker(g, 0, D / 2 - .5, { kind: 'crowd', r: 1.8, n: 4 });
}

// ---------------- Roman quarter ----------------

export function taberna(p, L) {
  const { g, w, d } = face(p, 'Tabernae', 'Street-front shops with wide openings, a counter and a loft above where the shopkeeper slept.', L);
  const W = w - .4, D = Math.min(d - .6, 9), z0 = d / 2 - .3 - D / 2, k = Math.max(1, Math.floor(W / 4.4)), uw = W / k, rm = pick(ROOFS);
  for (let i = 0; i < k; i++) {
    const x = -W / 2 + uw * (i + .5), wall = pick([M.plaster, M.plaster2, M.ochreWall]);
    box(g, wall, x, z0, uw - .1, D, 5.8); box(g, M.pompeii, x, z0 + D / 2 + .01, uw - .1, .05, 1.1);
    box(g, M.dark, x, z0 + D / 2 + .03, uw * .78, .06, 2.9);                         // open shop front
    box(g, M.marble, x - uw * .15, z0 + D / 2 - .4, uw * .4, .6, 1);                 // counter
    for (let k2 = 0; k2 < 3; k2++) mk(g, G.sph, pick([M.fruit, M.amphora, M.green, M.cloth, M.ochre]), x - uw * .28 + k2 * .35, 1.05, z0 + D / 2 - .4, .16, .14, .16);
    win(g, x, z0 + D / 2 + .03, 3.9, uw * .4, .7);                                    // loft window
    const aw = mk(g, G.box, pick([M.awning, M.awning2, M.cloth]), x, 3.1, z0 + D / 2 + .9, uw - .3, .06, 1.8); aw.rotation.x = .25;
    if (rnd() < .3) Dt.sign(g, x + uw / 2 - .4, z0 + D / 2, 3.6);
    if (rnd() < .25) Dt.stack(g, x + uw * .3, z0 + D / 2 + .45, 2);
  }
  roof(g, rm, 0, z0, W, D, 5.8, 1.6);
  marker(g, 0, d / 2 + 1, { kind: 'crowd', r: W / 3, n: 4 });
}

export function thermopolium(p, L) {
  const { g, w, d } = face(p, 'Thermopolium', 'Counter cookshop. Hot lentils, stew and flatbread are served from jars set into an L-shaped masonry counter.', L);
  const W = w - .6, D = d - .6, rm = pick(ROOFS);
  box(g, M.plaster2, 0, -D / 4, W, D / 2, 5.4); roof(g, rm, 0, -D / 4, W, D / 2, 5.4, 1.5);
  box(g, M.pompeii, 0, .02, W - .4, .06, 2.8);                                      // painted back wall
  box(g, M.ochreWall, -W / 4, .05, 1.2, .06, 1.2, 1.2);                              // the household shrine
  const cz = D / 4 - .2;
  box(g, M.marble, -W / 6, cz, W * .55, .9, 1.05); box(g, M.marble, -W / 6 - W * .275 + .45, cz - 1.2, .9, 2.4, 1.05);
  for (let i = 0; i < 4; i++) mk(g, G.disc, M.dark, -W / 6 - W * .2 + i * W * .13, 1.03, cz, .26, .05, .26);   // dolia set in the counter
  for (const s of [-1, 1]) box(g, M.wood, s * (W / 2 - .3), D / 4, .18, .18, 3);
  roof(g, M.roofC, 0, D / 4, W, D / 2 - .2, 3, .5, false, .2);
  amphorae(g, W / 4, -.8, 4);
  marker(g, -W / 6, cz + 1.4, { kind: 'crowd', r: 1.8, n: 5 });
}

export function popina(p, L) {
  const { g, w, d } = face(p, 'Popina', 'Wine bar with simple food. Stools, small tables and a rack of amphorae from across the sea.', L);
  const W = w - .6, D = d - .6, bd = D * .55, rm = pick(ROOFS);
  box(g, M.ochreWall, 0, -D / 2 + bd / 2, W, bd, 4.4); roof(g, rm, 0, -D / 2 + bd / 2, W, bd, 4.4, 1.3);
  box(g, M.dark, 0, -D / 2 + bd + .02, W * .45, .08, 2.5);
  box(g, M.wood, W * .3, -D / 2 + bd + .03, 1.4, .08, .9, 2.9);                     // sign board
  const tz = -D / 2 + bd + (D - bd) / 2;
  const aw = mk(g, G.box, M.awning, 0, 3, tz, W - .6, .06, D - bd - .4); aw.rotation.x = .12;
  for (const s of [-1, 1]) box(g, M.wood, s * (W / 2 - .5), tz + (D - bd) / 2 - .5, .15, .15, 2.8);
  for (let i = 0; i < 2; i++) { const x = -W / 4 + i * W / 2; table(g, x, tz); for (const s of [-1, 1]) cyl(g, M.wood, x + s * .9, tz, .2, .45); }
  for (let i = 0; i < 5; i++) { const a = mk(g, G.col, M.amphora, -W / 2 + .6, .2, -D / 2 + bd + .6 + i * .5, .2, .8, .2); a.rotation.z = .5; }
  marker(g, 0, tz, { kind: 'crowd', r: 2, n: 5, sit: true });
}

export function balnea(p, L) {
  const { g, w, d } = face(p, 'Balnea', 'Neighbourhood bathhouse: a cold room, a warm room and a hot room under a little dome, heated by a furnace below the floor.', L);
  const W = w - .6, D = d - .6, hd = D * .55, hz = -D / 2 + hd / 2;
  box(g, M.plaster, 0, hz, W, hd, 5);
  const vault = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  mk(g, vault, M.roofA, -W / 6, 5, hz, W * .62, Math.min(hd / 2 - .2, 2.6), hd / 2 - .2);
  mk(g, G.dome, M.white2, W / 3, 5, hz, Math.min(W / 6, hd / 2) , 2.4, Math.min(W / 6, hd / 2));
  cyl(g, M.dark, W / 2 - .8, -D / 2 + .8, .45, 8.5);                                 // furnace chimney
  const yz = -D / 2 + hd + (D - hd) / 2;                                           // small exercise yard with a cold pool
  box(g, M.pave, 0, yz, W, D - hd, .1);
  box(g, M.marble, 0, yz, W * .5, (D - hd) * .5, .5); box(g, M.water, 0, yz, W * .5 - .6, (D - hd) * .5 - .6, .08, .45);
  for (const s of [-1, 1]) box(g, M.plaster2, s * (W / 2 - .25), yz, .5, D - hd, 2.6);
  door(g, -W / 4, -D / 2 + hd + .02);
  marker(g, 0, yz, { kind: 'crowd', r: Math.min(W, D - hd) / 2 - .8, n: 4 });
}

export function latrinae(p, L) {
  const { g, w, d } = face(p, 'Latrinae', 'Public latrine. Long marble benches over a channel of running water, open to the sky in the middle. People sat side by side and chatted.', L);
  const W = w - .8, D = d - .8, h = 4, t = 2.4, rm = pick(ROOFS);
  box(g, M.plaster2, 0, -D / 2 + .2, W, .4, h); for (const s of [-1, 1]) box(g, M.plaster2, s * (W / 2 - .2), 0, .4, D, h);
  box(g, M.plaster2, -W / 4 - .6, D / 2 - .2, W / 2 - 1.2, .4, h); box(g, M.plaster2, W / 4 + .6, D / 2 - .2, W / 2 - 1.2, .4, h);
  roof(g, rm, 0, -D / 2 + t / 2, W, t, h, .8, false, .2); roof(g, rm, 0, D / 2 - t / 2, W, t, h, .8, false, .2);
  for (const s of [-1, 1]) roof(g, rm, s * (W / 2 - t / 2), 0, t, D - 2 * t, h, .8, false, .2);
  box(g, M.marble, 0, -D / 2 + 1, W - 1.6, .9, .55); for (const s of [-1, 1]) box(g, M.marble, s * (W / 2 - 1), 0, .9, D - 2.4, .55);
  for (let x = -W / 2 + 1.4; x < W / 2 - 1; x += .9) box(g, M.dark, x, -D / 2 + 1, .25, .35, .02, .55);
  box(g, M.water, 0, -D / 2 + 1.7, W - 2, .3, .06); box(g, M.water, 0, 0, 1.6, 1, .5);
  marker(g, 0, -D / 2 + 1.1, { kind: 'crowd', r: W / 3, n: 4, sit: true }, .2);
}

export const GREEK_HOMES = [pastasHouse, pastasHouse, synoikia];
export const GREEK_SHOPS = [ergasterion, ergasterion, kapelion, lesche, krene];
export const ROMAN_SHOPS = [taberna, taberna, thermopolium, popina, balnea, latrinae];
