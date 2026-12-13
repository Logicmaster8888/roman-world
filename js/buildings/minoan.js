// minoan.js: Bronze Age Crete. The Palace of Knossos and its harbour town, Amnisos.
// Minoan style: flat roofs at many levels, plastered walls banded with timber, red columns that taper
// downward with black cushion capitals, light wells, horns of consecration, and painted frescoes.
// Site builders get (root, square, site). Knossos: x east, z south, the central court at the middle.
import { THREE, M, rnd, pick, box, cyl, bld, tree, mk, G, marker } from '../kit.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const X = {
  red: lam(0xa3301f), black: lam(0x2a2522), ochre: lam(0xdcbb7c), cream: lam(0xeadfc2), gyp: lam(0xe7e2d4),
  base: lam(0xb9ab8c), court: lam(0xd9cfb6), win: lam(0x2e2622), pithos: lam(0xb7774a), band: lam(0x9a5c36),
  fBlue: lam(0x8cc3d6), fDeep: lam(0x3e6f93), fRed: lam(0xb4442b), fYellow: lam(0xd9b44a), pale: lam(0xf1e7cf),
  skin: lam(0x9c5a3a), leaf: lam(0x5f7f3a),
};
const SHAFT = new THREE.CylinderGeometry(1.22, 1, 1, 12).translate(0, .5, 0);   // wider at the top: the Minoan column
const STOREY = 3.4;

// ---------- parts ----------
export function mcol(p, x, z, y, h, r = .34, shaft = X.red, cap = X.black) {
  mk(p, G.disc, X.gyp, x, y, z, r * 1.5, .12, r * 1.5);
  mk(p, SHAFT, shaft, x, y + .12, z, r, h - .62, r);
  mk(p, G.sph, cap, x, y + h - .42, z, r * 1.7, .22, r * 1.7);
  mk(p, G.box, cap, x, y + h - .3, z, r * 3.1, .3, r * 3.1);
}
// sacred horns: a symbol of the bull, set along roofs and altars
export function horns(p, x, z, y, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, X.gyp, 0, 0, 1.1 * s, .38 * s, .32 * s);
  for (const sd of [-1, 1]) { const h = mk(g, G.cone, X.gyp, sd * .38 * s, .28 * s, 0, .16 * s, .75 * s, .16 * s); h.rotation.z = -sd * .22; }
  return g;
}
function hornRow(p, x0, z0, x1, z1, y, step = 4, s = 1.25) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(L / step)), ry = Math.atan2(z1 - z0, x1 - x0) * -1;
  for (let i = 0; i <= n; i++) horns(p, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, y, s, ry);
}
// a flat-roofed block: timber bands at each floor, a pale roof edge, rows of small red-framed windows on the faces in `win` (n s e w)
function block(p, x, z, w, d, h, o = {}) {
  const y = o.y || 0, mat = o.mat || X.ochre, fl = Math.max(1, Math.round(h / STOREY));
  box(p, mat, x, z, w, d, h, y);
  box(p, X.cream, x, z, w + .3, d + .3, .35, y + h);
  for (let k = 1; k < fl; k++) box(p, M.wood, x, z, w + .12, d + .12, .24, y + k * h / fl - .3);
  box(p, M.wood, x, z, w + .12, d + .12, .24, y + h - .6);
  for (const f of o.win || '') {
    const alongX = f === 'n' || f === 's', len = alongX ? w : d, n = Math.floor((len - 2) / 3.2);
    for (let k = 0; k < fl; k++) for (let i = 0; i < n; i++) {
      const t = -len / 2 + (len - (n - 1) * 3.2) / 2 + i * 3.2, yy = y + k * h / fl + 1.1;
      if (alongX) { const zz = z + (f === 's' ? 1 : -1) * (d / 2 + .02); box(p, X.red, x + t, zz, 1.15, .08, 1.35, yy - .12); box(p, X.win, x + t, zz + (f === 's' ? .03 : -.03), .85, .06, 1.05, yy); }
      else { const xx = x + (f === 'e' ? 1 : -1) * (w / 2 + .02); box(p, X.red, xx, z + t, .08, 1.15, 1.35, yy - .12); box(p, X.win, xx + (f === 'e' ? .03 : -.03), z + t, .06, .85, 1.05, yy); }
    }
  }
}
// a flight of steps from (x0,z0) at height y0 to (x1,z1) at y1, along x or z; solid underneath
function stair(p, mat, x0, z0, x1, z1, y0, y1, w, rise = .3) {
  const n = Math.max(1, Math.round(Math.abs(y1 - y0) / rise)), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), lo = Math.min(y0, y1) - .2;
  const L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  for (let k = 0; k < n; k++) {
    const t = (k + .5) / n, top = y0 + (y1 - y0) * (k + (y1 > y0 ? 1 : 0)) / n, cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
    box(p, mat, cx, cz, alongX ? L / n + .02 : w, alongX ? w : L / n + .02, top - lo, lo);
  }
}
function pithos(p, x, z, y, s = 1) {
  mk(p, G.sph, X.pithos, x, y + .8 * s, z, .55 * s, .8 * s, .55 * s);
  mk(p, G.col, X.pithos, x, y + 1.42 * s, z, .3 * s, .26 * s, .3 * s);
  for (const b of [.55, .95]) mk(p, G.col, X.band, x, y + b * s, z, .57 * s, .07 * s, .57 * s);
}
// a painted wall panel, front facing local +z; `paint` draws on it (local x across, y up, z = .06 out)
function fresco(p, name, desc, x, z, y, w, h, ry, bg, paint) {
  const g = bld(p, name, desc, x, z, ry);
  box(g, X.cream, 0, -.02, w + .3, .1, h + .3, y - .15);
  box(g, bg, 0, 0, w, .12, h, y);
  if (paint) paint(g, y);
  return g;
}
const dab = (g, mat, x, y, w, h, rz = 0, z = .1) => { const m = mk(g, G.box, mat, x, y, z, w, h, .05); m.rotation.z = rz; return m; };
const blob = (g, mat, x, y, w, h, rz = 0, z = .1) => { const m = mk(g, G.sph, mat, x, y, z, w / 2, h / 2, .03); m.rotation.z = rz; return m; };
function paintBull(g, x, y, s, dir = 1, mat = X.pale) {
  blob(g, mat, x, y, 2.2 * s, .9 * s);                                              // body
  blob(g, mat, x + dir * 1.15 * s, y + .15 * s, .7 * s, .5 * s, -dir * .3);          // head, lowered to charge
  for (const k of [-1, 1]) dab(g, X.black, x + dir * (1.3 + k * .12) * s, y + .45 * s, .08 * s, .45 * s, dir * (.6 + k * .3));
  for (const lx of [-.7, -.45, .45, .7]) dab(g, mat, x + lx * s, y - .55 * s, .14 * s, .6 * s, dir * (lx > 0 ? -.5 : .4));
  dab(g, mat, x - dir * 1.15 * s, y + .15 * s, .06 * s, .7 * s, dir * .9);         // tail
}
function paintPerson(g, x, y, s, skin, dress, rz = 0) {
  dab(g, skin, x, y + .55 * s, .2 * s, .5 * s, rz); blob(g, skin, x, y + .92 * s, .22 * s, .26 * s);
  dab(g, dress, x, y + .15 * s, .3 * s, .35 * s, rz); for (const k of [-1, 1]) dab(g, skin, x + k * .08 * s, y - .25 * s, .08 * s, .5 * s, rz);
}

// ---------- the Palace of Knossos ----------
export function knossos(p, L, S) {
  const g = bld(p, 'Palace of Knossos', 'Heart of Minoan Crete. First built about 1900 BCE and rebuilt after an earthquake around 1700 BCE, it stood until about 1375 BCE. Some 1,300 rooms on up to four floors wrap around a central court, with light wells, running water and stone drains. Legend makes it the palace of King Minos. Its maze of corridors, and the double axe (labrys) cut into its stones, may be where the word labyrinth comes from.', 0, 0, S.ry || 0);
  const P = new THREE.Group(); P.position.x = 10; g.add(P);           // the palace sits east of the West Court
  // central court, 52 x 26 m, long axis north-south
  box(P, X.court, 0, 0, 26, 52, .14);
  for (let z = -24; z <= 24; z += 4) box(P, X.base, 0, z, 26, .12, .16);
  marker(P, 0, 0, { kind: 'bulls', len: 17 }, .14, 0);
  for (const [x, z] of [[-9, -20], [9, 18], [-8, 21], [9, -14]]) marker(P, x, z, { kind: 'crowd', r: 3, n: 7 }, .14);

  // ---- west wing ----
  const thr = bld(P, 'Throne Room', 'A gypsum throne still stands against the north wall, flanked by painted griffins among lilies. Opposite, steps lead down into a lustral basin for purification. It may be the oldest throne room in Europe.', -20, -17);
  block(thr, 0, 0, 13, 14, 5.2);
  for (const z of [-5.8, -3.4, 3.4, 5.8]) box(thr, X.win, 6.53, z, .06, 1.2, 2.8, .2);
  fresco(thr, 'Griffin fresco', 'Wingless griffins, lion-bodied and eagle-headed, lie among lilies and reeds on a red ground, guarding the throne.', 6.6, 0, 1.4, 4.2, 2.2, Math.PI / 2, X.fRed, (f, y) => {
    for (const s of [-1, 1]) { blob(f, X.pale, s * 1.1, y + .9, 1.3, .55); blob(f, X.pale, s * .45, y + 1.3, .35, .35); dab(f, X.fYellow, s * .3, y + 1.3, .25, .08); dab(f, X.fDeep, s * 1.3, y + 1.35, .7, .12, s * .4); }
    for (let i = 0; i < 6; i++) dab(f, X.pale, -1.9 + i * .76, y + .25, .06, .35);
  });
  // loggia on the throne-room roof: an upper-floor veranda over the court
  for (const z of [-5.5, -1.8, 1.8, 5.5]) mcol(thr, 5.6, z, 5.55, 3.1, .28);
  box(thr, X.ochre, 1.3, 0, .6, 13.6, 3.1, 5.55);
  box(thr, X.cream, 3.6, 0, 5.2, 13.6, .35, 8.65); box(thr, M.wood, 3.6, 0, 5.3, 13.7, .2, 8.4);
  marker(thr, 3.4, 0, { kind: 'crowd', r: 2.5, n: 5 }, 5.55);

  const sh = bld(P, 'Tripartite Shrine', 'A shrine in three parts, the middle one taller, crowned with horns of consecration. In the stone cists nearby were the snake goddess figurines in faience.', -16.5, -2);
  box(sh, X.gyp, 0, 0, 7, 8, .5);
  box(sh, X.ochre, -1.2, 0, 4.6, 3.4, 7.2); box(sh, X.ochre, -1.2, -3.4, 4.6, 2.8, 5.6); box(sh, X.ochre, -1.2, 3.4, 4.6, 2.8, 5.6);
  for (const [z, y, h] of [[0, .5, 5.6], [-3.4, .5, 4.2], [3.4, .5, 4.2]]) mcol(sh, 1.6, z, y, h, .3);
  box(sh, X.cream, .2, 0, 1.6, 3.6, .3, 6.1); box(sh, X.cream, .2, -3.4, 1.6, 3, .3, 4.7); box(sh, X.cream, .2, 3.4, 1.6, 3, .3, 4.7);
  horns(sh, -.2, 0, 7.2, 1.1, Math.PI / 2); horns(sh, .2, -3.4, 5.0, .8, Math.PI / 2); horns(sh, .2, 3.4, 5.0, .8, Math.PI / 2);

  // west wing proper: three floors over the magazines' corridor
  block(P, -34, -23, 14, 26, 10.2, { win: 'n' });
  block(P, -31, -3, 20, 14, 10.2);
  block(P, -32, 17, 20, 26, 10.2, { win: 's' });
  block(P, -17.5, 18, 9, 16, 6.8, { win: 'e' });
  block(P, -19.5, -30, 13, 10, 6.8, { win: 'e' });
  hornRow(P, -27.2, -35, -27.2, -11, 10.55, 5); hornRow(P, -21.2, -9, -21.2, 3, 10.55, 4); hornRow(P, -22.2, 5, -22.2, 29, 10.55, 5);
  // light wells: open shafts that bring daylight down through the floors
  for (const [x, z, w, d, y] of [[-34, -27, 5, 6, 10.2], [-35, 14, 6, 5, 10.2], [-31, -3, 4, 4, 10.2], [23, -22, 5, 5, 10.2], [38, -12, 6, 5, 6.8], [-6 + 34, 6, 4, 4, 10.2]]) {
    box(P, X.win, x, z, w, d, .06, y + .36);
    for (const s of [-1, 1]) { box(P, X.gyp, x + s * (w / 2 + .2), z, .4, d + .8, .3, y + .35); box(P, X.gyp, x, z + s * (d / 2 + .2), w + .8, .4, .3, y + .35); }
  }
  // an upper-floor veranda over the court on the east side
  for (const z of [-10.5, -7.5, -4.5]) mcol(P, 15.8, z, 7.15, 3.05, .26);
  box(P, X.cream, 17.5, -7.5, 4, 8, .35, 10.2); box(P, M.wood, 17.5, -7.5, 4.1, 8.1, .2, 9.95);
  marker(P, 18, -7.5, { kind: 'crowd', r: 1.5, n: 3 }, 7.15);
  // stepped porch up to the Piano Nobile, the state rooms of the upper floor
  stair(P, X.gyp, -13, 7, -22, 7, .14, 6.8, 5);
  for (const x of [-15, -19]) mcol(P, x, 9.6, 6.8 * (Math.abs(x + 13) / 9) + .1, 3.2, .26);

  // West Magazines: long storerooms of giant pithoi, roofed with open timber so the jars show
  const mg = bld(P, 'West Magazines', 'Eighteen long storerooms of giant pithoi, the palace\'s wealth: olive oil, wine, grain and honey. Stone-lined cists in the floors held valuables. Clay tablets in Linear A and B kept the accounts.', -51.5, -4);
  box(mg, X.base, 0, 0, 14, 62, .12);
  box(mg, X.gyp, -7, 0, 1.2, 62, 4.6);                                                 // west facade of great gypsum slabs
  for (let z = -27; z <= 27; z += 6) box(mg, X.cream, -7.65, z, .12, 1.4, 3.6, .3);      // shallow window recesses
  box(mg, X.ochre, 6.4, 0, 1.2, 62, 4.4);                                              // the Long Corridor wall
  for (let i = 0; i < 18; i++) {
    const z = -29 + i * 3.4;
    box(mg, X.ochre, -.3, z - 1.6, 12.4, .5, 4.2);
    for (let k = 0; k < 5; k++) pithos(mg, -5 + k * 2.2, z, .12, .95 + rnd() * .15);
    for (let k = -5; k <= 5; k += 2.5) box(mg, M.wood, k, z, .2, 3.2, .2, 4.1);
  }
  box(mg, X.ochre, -.3, 31.6, 12.4, .5, 4.2);
  box(mg, M.wood, 0, -30, 14, .3, .3, 4.3); box(mg, M.wood, 0, 31.4, 14, .3, .3, 4.3);
  // West Porch with its single column, and the Procession Fresco along the corridor
  const wp = bld(P, 'West Porch', 'The formal entrance from the West Court. Visitors walked the Corridor of the Procession, lined with painted tribute bearers carrying gifts to a goddess.', -61.5, 20);
  box(wp, X.gyp, 0, 0, 4, 9, .3); mcol(wp, -.8, 0, .3, 4.1, .4); box(wp, X.cream, 0, 0, 4.4, 9.4, .4, 4.4);
  fresco(wp, 'Procession Fresco', 'Life-size youths in a long line carry jars, cups and cloth to a goddess or queen.', 2.3, 0, 1, 7, 1.8, -Math.PI / 2, X.fBlue, (f, y) => {
    for (let i = 0; i < 7; i++) paintPerson(f, -3 + i * 1, y + .55, .9, X.skin, i % 2 ? X.fRed : X.fYellow);
  });

  // ---- east wing ----
  // the Grand Staircase: flights around an open light well, columns at every landing
  const gs = bld(P, 'Grand Staircase', 'Five flights round a light well link the royal apartments over four floors. Each landing has a stair of the tapering red columns; daylight falls all the way down.', 18, 4);
  box(gs, X.ochre, 4.6, 0, .8, 12, 10.2); box(gs, X.ochre, 0, -6, 10, .8, 10.2); box(gs, X.ochre, 0, 6, 10, .8, 10.2);
  for (const y of [STOREY, 2 * STOREY, 3 * STOREY - .3]) { box(gs, M.wood, 0, -6, 10.1, .9, .24, y - .3); box(gs, M.wood, 0, 6, 10.1, .9, .24, y - .3); box(gs, M.wood, 4.6, 0, .9, 12.1, .24, y - .3); }
  for (let f = 0; f < 3; f++) {
    const y0 = f * STOREY, up = f % 2 === 0;
    stair(gs, X.gyp, 2.2, up ? 4.5 : -4.5, 2.2, up ? -2.5 : 2.5, y0 + .14, y0 + STOREY, 2.6);
    box(gs, X.gyp, 2.2, up ? -4 : 4, 2.6, 3.2, .3, y0 + STOREY - .3);
    for (const z of [-3, 0, 3]) mcol(gs, .5, z, y0 + .14, STOREY - .3, .26, f === 1 ? X.black : X.red, f === 1 ? X.red : X.black);
    box(gs, X.gyp, .5, 0, .6, 9, .3, y0 + STOREY - .3);
  }
  box(gs, X.court, -2.5, 0, 4.4, 11, .14);
  // apartments and the Hall of the Double Axes, three floors
  const hda = bld(P, 'Hall of the Double Axes', 'Named for the double-axe signs cut into its light-well walls. Rows of folding doors (a polythyron) opened the hall to a columned veranda and the breeze, or shut it against the winter.', 34, 10);
  block(hda, -6, 0, 12, 16, 10.2, { win: 's' });
  block(hda, 5.5, 0, 9, 16, 6.8, { win: 'n' });
  for (const z of [-6, -2, 2, 6]) mcol(hda, 10.6, z, 0, 3.3, .3);
  box(hda, X.cream, 10.6, 0, 1.8, 16.4, .35, 3.3); box(hda, X.gyp, 10.6, 0, 2.2, 16, .12);
  for (const z of [-6, -2, 2, 6]) mcol(hda, 9.6, z, 6.8, 3.1, .26);
  box(hda, X.cream, 8, 0, 3.6, 16.4, .35, 9.9);
  const qm = bld(P, 'Queen\'s Megaron', 'Blue dolphins and fish swim across the walls. Next door: a bathroom with a painted clay tub, and one of the oldest flushing toilets, drained by terracotta pipes.', 37, 27);
  box(qm, X.gyp, 0, 0, 14, 10, .14);
  box(qm, X.ochre, 0, -4.6, 14, .8, 4.4); box(qm, X.ochre, -6.6, 0, .8, 10, 4.4); box(qm, X.ochre, 6.6, 0, .8, 10, 4.4);
  box(qm, X.cream, 0, -.6, 14.4, 9, .35, 4.4); box(qm, M.wood, 0, -.6, 14.5, 9.1, .2, 4.1);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) mcol(qm, x, 3.6, .14, 4.2, .28);
  fresco(qm, 'Dolphin Fresco', 'Five dolphins and a shoal of small fish leap among sea urchins: the sea that made Crete rich, painted over the queen\'s door.', 0, -4.15, 1.2, 9, 2.4, 0, X.fBlue, (f, y) => {
    for (let i = 0; i < 5; i++) { const dx = -3.6 + i * 1.8, dy = y + .7 + (i % 2) * .9; blob(f, X.fDeep, dx, dy, 1.4, .42, (i % 2 ? .25 : -.2)); dab(f, X.fDeep, dx + .1, dy + .24, .25, .2, .4); dab(f, X.fYellow, dx - .25, dy - .05, .7, .07, (i % 2 ? .25 : -.2)); }
    for (let i = 0; i < 14; i++) blob(f, X.fYellow, -4 + rnd() * 8, y + .2 + rnd() * 2, .22, .1);
  });
  // north-east: workshops and storerooms, and the Bull-leaping Fresco on the court
  const ne = bld(P, 'East wing workshops', 'Stone vase makers, potters and the lapidaries who cut seals worked here, beside magazines of giant jars.', 31, -17);
  block(ne, 0, 0, 32, 26, 6.8, { win: 'ne' });
  block(ne, -7.5, -3, 15, 16, 10.2);
  hornRow(ne, -15.5, -12.8, 15.5, -12.8, 6.8 + .35, 6);
  for (const z of [-24, -18, -12, -6]) mcol(P, 13.8, z, .14, 3.6, .3);
  box(P, X.cream, 14.4, -15, 1.8, 22.6, .35, 3.75);
  fresco(P, 'Bull-leaping Fresco', 'Young men and women grab the horns of a charging bull and vault over its back: the sport, or rite, that Knossos is famous for. In the paintings men have red-brown skin and women white.', 14.95, -9.5, 1, 3.6, 2, -Math.PI / 2, X.fBlue, (f, y) => {
    paintBull(f, 0, y + .8, .7, 1);
    paintPerson(f, -.1, y + 1.55, .45, X.skin, X.fYellow, 1.6); paintPerson(f, 1.3, y + .5, .45, X.pale, X.fYellow); paintPerson(f, -1.4, y + .45, .45, X.pale, X.fYellow);
  });
  block(P, 31, 41, 26, 10, 6.8, { win: 'se' });

  // ---- north: entrance passage between two bastions, the Charging Bull portico, the Pillar Hall ----
  box(P, X.court, 0, -38, 6, 24, .14);
  const nb = bld(P, 'North Entrance', 'A ramp from the harbour road climbs between two bastions into the central court. Above the west bastion, a columned portico shows the Charging Bull in painted relief.', -7.5, -39);
  box(nb, X.base, 0, 0, 9, 14, 3.6);
  for (const z of [-5.5, -2, 1.5, 5]) mcol(nb, 3.9, z, 3.6, 3.8, .3);
  box(nb, X.ochre, -4.1, 0, .8, 14, 3.8, 3.6);
  box(nb, X.cream, 0, 0, 9.4, 14.4, .4, 7.4); box(nb, M.wood, 0, 0, 9.5, 14.5, .22, 7.1);
  horns(nb, 3.6, -4, 7.8, 1, Math.PI / 2); horns(nb, 3.6, 4, 7.8, 1, Math.PI / 2);
  fresco(nb, 'Charging Bull relief', 'A great bull charges through an olive grove, modelled in plaster relief and painted, greeting everyone who came up from the sea.', -3.62, 0, 4.2, 8, 2.8, Math.PI / 2, X.fBlue, (f, y) => {
    paintBull(f, .4, y + 1.2, 1.1, -1, X.pale); for (const [x, s] of [[-3, 1], [3.2, .8]]) { blob(f, X.leaf, x, y + 1.9, 1.2 * s, 1.1 * s); dab(f, M.wood, x, y + .8, .14, 1.4 * s); }
  });
  block(P, 7.5, -39, 9, 14, 5.4, { mat: X.base, win: 'e' });
  hornRow(P, 4, -45.5, 11, -45.5, 5.75, 3.5, .8);
  const ph = bld(P, 'North Pillar Hall', 'A hall of stout square pillars where goods from the harbour were checked in: the palace customs house.', 0, -53);
  box(ph, X.gyp, 0, 0, 20, 9, .14);
  for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-2.5, 2.5]) box(ph, X.base, x, z, 1.2, 1.2, 4);
  box(ph, X.cream, 0, 0, 21, 10, .5, 4); box(ph, M.wood, 0, 0, 21.1, 10.1, .22, 3.7);

  // ---- south: the South Propylaeum, the great horns, a house ----
  const sp = bld(P, 'South Propylaeum', 'The ceremonial south gateway, painted with the Cup-Bearer, a youth carrying a silver rhyton, among the procession of tribute bearers.', -12, 31);
  box(sp, X.gyp, 0, 0, 14, 9, .14);
  box(sp, X.ochre, -6.6, 0, .8, 9, 5.4); box(sp, X.ochre, 6.6, 0, .8, 9, 5.4); box(sp, X.ochre, 0, -4.2, 14, .6, 5.4);
  for (const x of [-3, 3]) for (const z of [-1, 4]) mcol(sp, x, z, .14, 5, .36);
  box(sp, X.cream, 0, .2, 14.4, 9.4, .4, 5.4); box(sp, M.wood, 0, .2, 14.5, 9.5, .22, 5.1);
  hornRow(sp, -6, 4.6, 6, 4.6, 5.8, 4, .85);
  fresco(P, 'Prince of the Lilies', 'A youth in a crown of lilies and peacock feathers walks through a meadow of flowers, perhaps a priest-king leading a griffin.', 12.95, 22, 1, 2.6, 3, -Math.PI / 2, X.fRed, (f, y) => {
    paintPerson(f, 0, y + 1.1, 1.5, X.skin, X.fYellow);
    for (let i = 0; i < 4; i++) dab(f, i % 2 ? X.fDeep : X.pale, -.25 + i * .17, y + 2.75, .07, .7, -.5 + i * .3);
    for (let i = 0; i < 5; i++) dab(f, X.pale, -1.1 + i * .55, y + .25, .06, .4);
  });
  block(P, 21, 33, 16, 6, 6.8);
  block(P, 17.5, 20, 9, 20, 6.8);
  const gh = bld(P, 'Horns of Consecration', 'The sacred horns, the palace\'s sign of the bull, raised on a pedestal by the south entrance.', -12, 46);
  box(gh, X.base, 0, 0, 3.4, 1.8, 1.6); horns(gh, 0, 0, 1.6, 3.2);

  // ---- the West Court, its pits and the Theatral Area ----
  box(g, X.court, -59.5, -2, 21, 120, .1);
  for (const [x0, z0, x1, z1] of [[-68, -50, -52, -28], [-68, 40, -52, 20], [-53.5, -60, -53.5, 50]]) {
    const L = Math.hypot(x1 - x0, z1 - z0); box(g, X.gyp, (x0 + x1) / 2, (z0 + z1) / 2, 1.6, L, .22).rotation.y = Math.atan2(x1 - x0, z1 - z0);
  }
  const kl = bld(g, 'Kouloures', 'Three round stone-lined pits in the West Court. They may have stored grain, or taken offerings.', -60, -2);
  for (const z of [-20, -4, 12]) { cyl(kl, X.base, 0, z, 3.2, .5); cyl(kl, X.win, 0, z, 2.7, .06, .46); }
  const th = bld(g, 'Theatral Area', 'Broad steps where some 500 people could watch dances and processions arriving by the Royal Road, perhaps the oldest paved road in Europe.', -48, -60);
  for (let k = 0; k < 6; k++) { box(th, X.gyp, 0, -5 + k * -.9, 26, .9, .35 * (k + 1)); box(th, X.gyp, -16 + k * -.9, 4, .9, 16, .35 * (k + 1)); }
  box(th, X.court, 2, 6, 28, 12, .12);
  marker(th, 2, 6, { kind: 'crowd', r: 5, n: 10 }, .12);
  // cypresses, olives and a few people on the roofs
  for (const [x, z] of [[-70, 40], [-70, 52], [-36, 60], [-24, 64], [64, -40], [66, -20], [66, 0], [64, 30], [40, 62], [10, 66]]) tree(g, x, z, rnd() < .5 ? 'cypress' : 'olive', .9 + rnd() * .3);
}

// ---------- Amnisos, the harbour town of Knossos ----------
function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
function house(p, x, z, y, w, d, floors, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, X.base, 0, 0, w + .4, d + .4, 2.2, -2);
  block(g, 0, 0, w, d, floors * 3.1, { win: 'sn', mat: pick([X.ochre, X.cream, X.ochre, X.gyp]) });
  if (floors > 1 && rnd() < .6) { box(g, X.ochre, -w / 4, -d / 4, w / 2, d / 2, 2.6, floors * 3.1 + .35); box(g, X.cream, -w / 4, -d / 4, w / 2 + .3, d / 2 + .3, .3, floors * 3.1 + 2.9); }
  box(g, X.win, 0, d / 2 + .03, 1.1, .06, 2, .1);
  return g;
}
export function minoanPort(p, L, S) {
  const gy = grounder(S), sea = -S.y;
  const g = bld(p, 'Amnisos', 'The harbour of Knossos. Minoan ships with high curved sterns sailed from here to Egypt, Cyprus and the Cyclades, carrying oil, wine and fine pottery. Houses with flat roofs climb the slope; ships are drawn up in long sheds.', 0, 0, S.ry || 0);
  let shore = 0; for (let z = -20; z < 80; z += 1) if (gy(0, z) < sea + .4) { shore = z; break; }
  const at = (x, z) => Math.max(gy(x, z), sea + .3);
  // stone quay along the shore and a breakwater-jetty, ships tied alongside
  const top = sea + 1.6;
  box(g, X.base, 0, shore - 1, 64, 6, top - sea + 4, sea - 4); box(g, X.court, 0, shore - 1, 64, 6, .1, top);
  box(g, X.base, -20, shore + 22, 6, 46, top - sea + 4, sea - 4); box(g, X.court, -20, shore + 22, 6, 46, .1, top);
  for (let z = shore + 4; z < shore + 45; z += 6) cyl(g, M.dark, -17.4, z, .3, .7, top);
  marker(g, -8, shore + 26, { kind: 'ship', type: 'galley' }, 0, Math.PI / 2);
  marker(g, 10, shore + 18, { kind: 'ship', type: 'merchant' }, 0, -Math.PI / 2 + .2);
  marker(g, -5, shore + 6, { kind: 'boat' }, sea, .3);
  // ship sheds: long galleries running down to the water
  const shed = bld(g, 'Ship sheds', 'Long galleries where ships were hauled up out of the winter storms, repaired and re-caulked.', 24, shore - 12);
  for (let i = 0; i < 3; i++) {
    const x = -5 + i * 6.5, roofY = top + 4.2;
    for (const sd of [-1, 1]) box(shed, X.ochre, x + sd * 3, 0, .7, 18, roofY - sea + 2, sea - 2);
    box(shed, X.base, x, 0, 6, 18, top - sea + 2, sea - 2);
    box(shed, X.cream, x, -1, 6.8, 16, .35, roofY); box(shed, M.wood, x, -1, 6.9, 16.1, .22, roofY - .3);
    if (i < 2) marker(shed, x, 2, { kind: 'boat', beached: true }, top + .1, Math.PI / 2);
  }
  marker(shed, 3, 9.5, { kind: 'work', job: 'wright' }, top, 0);
  // houses up the slope behind the quay, either side of a lane up to the Knossos road
  const vx = -26, vz = shore - 44, spots = [];
  for (let k = 0; k < 700 && spots.length < 28; k++) {
    const x = -40 + rnd() * 80, z = shore - 10 - rnd() * 40;
    if (Math.abs(x) < 8.5 || (x > 10 && z > shore - 24) || (Math.abs(x - vx) < 13 && Math.abs(z - vz) < 12) || spots.some(([a, b]) => Math.abs(a - x) < 9.5 && Math.abs(b - z) < 8.5)) continue;
    spots.push([x, z]);
    const y = Math.min(gy(x - 3, z - 3), gy(x + 3, z - 3), gy(x - 3, z + 3), gy(x + 3, z + 3));
    house(g, x, z, Math.max(y, sea + .5), 6 + rnd() * 2, 5.5 + rnd() * 1.5, rnd() < .5 ? 2 : rnd() < .3 ? 3 : 1, 0);
  }
  // the Villa of the Lilies, with its lily fresco
  const vy = Math.min(gy(vx - 6, vz - 5), gy(vx + 6, vz + 5), gy(vx, vz));
  const v = bld(g, 'Villa of the Lilies', 'A grand house by the harbour, named for the fresco of tall white lilies in its hall.', vx, vz);
  box(v, X.base, 0, 0, 13, 11, 2.4, vy - 2.2); block(v, 0, 0, 12, 10, 6.6, { y: vy, win: 'sew' });
  fresco(v, 'Lily Fresco', 'Tall white Madonna lilies in stone vases, painted on a red ground.', 0, 5.08, vy + 1.2, 5, 2, 0, X.fRed, (f, y) => {
    for (let i = 0; i < 5; i++) { const x = -2 + i; dab(f, X.leaf, x, y + .8, .06, 1.2); for (const k of [-1, 0, 1]) dab(f, X.pale, x + k * .18, y + 1.3 + Math.abs(k) * -.12, .1, .4, k * .6); }
  });
  // people at work: porters carrying jars up from the ships, fishermen mending nets, a crowd on the quay
  marker(g, -20, shore + 14, { kind: 'work', job: 'carry', load: 'basket', route: [[0, 0], [0, -15], [20, -17], [20, -32], [20, -17], [0, -15]], floor: 1.6 }, top, 0);
  for (const x of [4, 7]) marker(g, x, shore - 3, { kind: 'work', job: 'mend' }, top, 0);
  marker(g, -2, shore - 2, { kind: 'crowd', r: 3, n: 6 }, top);
  for (let i = 0; i < 8; i++) { const x = -40 + rnd() * 80, z = shore - 50 - rnd() * 10; tree(g, x, z, rnd() < .6 ? 'olive' : 'cypress', .8 + rnd() * .3).position.y = gy(x, z); }
}
