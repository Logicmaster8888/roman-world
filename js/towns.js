// towns.js: settlement layouts. A settlement is data (see world.js); its tier picks the layout here.
import { THREE, M, rnd, pick, ROOFS, box, roof, bld, tree, mk, G, marker } from './kit.js';
import { terraceH } from './terrain.js';
import * as R from './buildings/roman.js';
import * as Gk from './buildings/greek.js';
import * as C from './buildings/civic.js';
import * as Hb from './buildings/harbor.js';
import * as F from './buildings/farm.js';
import * as Nb from './buildings/neighborhood.js';
import * as Tr from './buildings/training.js';
import * as Lm from './buildings/landmarks.js';
import * as Td from './buildings/trades.js';
import * as Mn from './buildings/minoan.js';

// Every builder a settlement's `special` map (or a site's `type`) can name. Add new building types here.
export const BUILDERS = { ...R, ...Gk, ...C, ...Hb, ...F, ...Nb, ...Tr, ...Lm, ...Td, ...Mn };

// Grid city on terraces stepping down to the sea (east). Blocks are P metres; main roads cross at the forum.
function city(T, root) {
  const N = T.terrace?.N || T.blocks || 4, P = 32, E = N * P;
  const hw = i => (i === 0 ? 4.5 : 2.5);                         // half-width of the street at grid line i
  const col = i => Math.max(-N, Math.min(N - 1, i));
  const Hc = i => terraceH(T, col(i) * P + 1);                    // height of block column i
  const xa = i => i <= -N ? -E - 12 : i >= N ? E + 4 : i * P - hw(i) - .6;   // west edge of column i's platform
  T.layout = { N, P, E, Hc, hw };                                 // used by life.js for walking routes

  // terrace platforms (stone retaining walls)
  for (let i = -N; i < N; i++) { const h = Hc(i); if (h > 0) box(root, M.terrace, (xa(i) + xa(i + 1)) / 2, 0, xa(i + 1) - xa(i), 2 * E + 22, h); }
  // streets along z (one per grid line, on the lower column)
  for (let i = -N; i <= N; i++) box(root, i === 0 ? M.main : M.street, i * P, 0, 2 * hw(i), 2 * E + 6, .06, Hc(i));
  // streets along x, one segment per column, with stairs down to the next terrace
  for (let j = -N; j <= N; j++) for (let i = -N; i < N; i++) {
    const w = 2 * hw(j), x0 = xa(i), x1 = xa(i + 1), h = Hc(i), h2 = Hc(i + 1);
    box(root, j === 0 ? M.main : M.street, (x0 + x1) / 2, j * P, x1 - x0, w, .06, h);
    if (h2 < h && i < N - 1) for (let k = 0; k < 4; k++) box(root, M.stone, x1 + (k + .5) * .8, j * P, .8, w, (h - h2) * (4 - k) / 5, h2);
  }
  const used = new Set(), districts = new Set();
  const mark = (bi, bj, sx = 1, sz = 1) => { for (let a = 0; a < sx; a++) for (let b = 0; b < sz; b++) used.add(`${bi + a},${bj + b}`); };
  const rect = (bi, bj, sx = 1, sz = 1) => {
    const x0 = bi * P + hw(bi) + .6, x1 = (bi + sx) * P - hw(bi + sx) - .6, z0 = bj * P + hw(bj) + .6, z1 = (bj + sz) * P - hw(bj + sz) - .6;
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  };
  const level = (y) => { const g = new THREE.Group(); g.position.y = y; root.add(g); return g; };
  // forum: the four blocks round the crossing
  mark(-1, -1, 2, 2); R.forum(level(Hc(0)), 2 * P - 6);
  // special districts from data: "bi,bj": {type, span:[sx,sz]}
  for (const [key, spec] of Object.entries(T.special || {})) {
    const [bi, bj] = key.split(',').map(Number), [sx, sz] = spec.span || [1, 1];
    mark(bi, bj, sx, sz); for (let a = 0; a < sx; a++) for (let b = 0; b < sz; b++) districts.add(`${bi + a},${bj + b}`);
    const L = rect(bi, bj, sx, sz); let hs = 0; for (let a = 0; a < sx; a++) hs = Math.max(hs, Hc(bi + a));
    if (sx > 1 || sz > 1) {
      box(root, M.terrace, L.x, L.z, L.w + 2, L.d + 2, hs + .02);
      box(root, M.pave, L.x, L.z, L.w + 4, L.d + 4, .1, hs);
    }
    spec.drop = hs - Hc(bi + sx);                                 // how far the street east of the district lies below it
    BUILDERS[spec.type](level(hs), L, spec);
  }
  for (let bi = -N; bi < N; bi++) for (let bj = -N; bj < N; bj++) if (!used.has(`${bi},${bj}`)) fillBlock(level(Hc(bi)), rect(bi, bj), bj < 0);
  // cypress rows along the main roads (not where a landmark district comes down to the street)
  const open = (x, z) => !districts.has(`${Math.floor(x / P)},${Math.floor(z / P)}`);
  for (let t = -E + 12; t < E - 8; t += 9) if (Math.abs(t) > P + 4) for (const s of [-1, 1]) {
    if (open(s * 5.8, t)) tree(level(Hc(0)), s * 5.8, t, 'cypress', .8);
    const cx = Math.floor((t + 3.1) / P); if (Math.abs(t - Math.round(t / P) * P) > 6 && open(t, s * 5.8)) tree(level(Hc(cx)), t, s * 5.8, 'cypress', .8);
  }
  // fountains at some crossings
  for (let i = -N + 1; i < N; i++) for (let j = -N + 1; j < N; j++) if (i && j && rnd() < .12) C.fountain(level(Hc(i)), i * P, j * P, .55);
  cityWalls(root, T, N, P, E, Hc, xa);
}

// Land walls on the north, west and south; the east side opens onto the harbour.
function cityWalls(root, T, N, P, E, Hc, xa) {
  const r = E + 8, Wd = 3;
  const seg = (x0, x1, z, h) => { if (x1 - x0 < .5) return; box(root, M.wall, (x0 + x1) / 2, z, x1 - x0, Wd, h);
    for (let x = x0 + 1.2; x < x1 - .6; x += 2.4) box(root, M.wall, x, z + Math.sign(z) * 1.1, 1.2, .8, 1.2, h); };
  const tower = (x, z, h, w = 6.5) => { box(root, M.wall, x, z, w, w, h + 3.5); roof(root, M.roofC, x, z, w, w, h + 3.5, 2.6); };
  for (const s of [-1, 1]) {
    const z = s * r, wall = bld(root, 'City wall', 'Land wall with towers. The sea side is guarded by the harbour moles.', 0, 0);
    for (let i = -N; i < N; i++) {
      const h = Hc(i) + 8, x0 = Math.max(xa(i), -r), x1 = i === N - 1 ? E + 6 : xa(i + 1);
      if (x0 < -6 && x1 > 6) { seg(x0, -6, z, h); seg(6, x1, z, h); } else if (x1 <= -6 || x0 >= 6) seg(x0, x1, z, h); else if (x1 > 6) seg(6, x1, z, h); else seg(x0, -6, z, h);
      if ((i + N) % 2 === 0 && Math.abs(i * P) > 12) tower(x0 + 1, z, h);
    }
    tower(E + 6, z, Hc(N - 1) + 8, 8);
    gate(root, 0, z, Hc(0), s < 0 ? 'North gate' : 'South gate', 0);
  }
  const hW = Hc(-N) + 8, x = -r;
  for (const [z0, z1] of [[-r, -6], [6, r]]) {
    box(root, M.wall, x, (z0 + z1) / 2, Wd, z1 - z0, hW);
    for (let z = z0 + 1.2; z < z1 - .6; z += 2.4) box(root, M.wall, x - 1.1, z, .8, 1.2, 1.2, hW);
  }
  for (let z = -r; z <= r; z += r / 3) if (Math.abs(z) > 10) tower(x, z, hW);
  gate(root, x, 0, Hc(-N), 'Great West Gate', Math.PI / 2, true);
}
function gate(root, x, z, y, name, ry, grand = false) {
  const g = new THREE.Group(); g.position.y = y; root.add(g);
  const gt = bld(g, name, grand ? 'The main entrance to Atlantis: marble-faced towers and a triple archway at the head of the processional way.' : 'Twin-towered gate. Roads leave here for the countryside.', x, z, ry);
  if (grand) {
    for (const sx of [-11, 11]) { box(gt, M.wall, sx, 0, 9, 9, 18); box(gt, M.marble, sx, 0, 9.4, 9.4, 1.2, 18); roof(gt, M.roofA, sx, 0, 9, 9, 19.2, 3.4); box(gt, M.red, sx, 4.62, 2, .1, 6, 9); }
    for (const sx of [-4.6, 4.6]) box(gt, M.marble, sx, 0, 2.4, 5, 11);
    box(gt, M.marble, 0, 0, 15.6, 5, 3.4, 11); box(gt, M.gold, 0, 2.52, 10, .1, .8, 12.2);
    for (const sx of [-3, 3]) { box(gt, M.marble, sx, 2.2, 1.4, 1.4, 1.2, 14.4); }
    return marker(gt, 0, 0, { kind: 'gate', name });
  }
  for (const sx of [-9, 9]) { box(gt, M.wall, sx, 0, 7, 7.5, 13); roof(gt, M.roofC, sx, 0, 7, 7.5, 13, 2.8); }
  box(gt, M.wall, 0, 0, 11.5, 4, 3.6, 9.4);
  for (let k = -5; k <= 5; k += 2.5) box(gt, M.wall, k, 1.5, 1.1, .8, 1.1, 13);
  marker(gt, 0, 0, { kind: 'gate', name });
}
function halves(L, alongX) {
  return alongX ? [-1, 1].map(s => ({ x: L.x + s * L.w / 4, z: L.z, w: L.w / 2 - .6, d: L.d }))
                : [-1, 1].map(s => ({ x: L.x, z: L.z + s * L.d / 4, w: L.w, d: L.d / 2 - .6 }));
}
// A dense mix, like a lived-in Mediterranean city: courtyard houses, tall apartment blocks,
// workshops and whitewashed Greek houses, with the odd garden.
// Quarter lots of a block; each faces one of its two outer streets.
function quarters(L) {
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({ x: L.x + sx * L.w / 4, z: L.z + sz * L.d / 4, w: L.w / 2 - .6, d: L.d / 2 - .6, dir: rnd() < .5 ? (sx > 0 ? 1 : 3) : (sz > 0 ? 0 : 2) }));
}
// Greek quarter (north of the main street): pastas houses, synoikiai, workshops, taverns, lounges and fountain houses.
// Roman quarter (south): domus, insulae, tabernae, cookshops, wine bars, small baths and latrines.
function fillBlock(p, L, greek) {
  const r = rnd();
  if (greek) {
    if (r < .55) quarters(L).forEach(q => (rnd() < .3 ? pick(Nb.GREEK_SHOPS) : pick(Nb.GREEK_HOMES))(p, q));
    else if (r < .85) { const [a, b] = halves(L, rnd() < .5); Gk.greekHouses(p, a); (rnd() < .5 ? Nb.synoikia : Gk.greekHouses)(p, b); }
    else if (r < .95) quarters(L).forEach((q, i) => (i === 0 ? Nb.krene : i === 1 ? Nb.lesche : pick(Nb.GREEK_HOMES))(p, q));
    else R.garden(p, L);
  } else {
    if (r < .3) R.domus(p, L);
    else if (r < .6) { const alongX = rnd() < .5, [a, b] = halves(L, alongX); R.insula(p, a); Nb.taberna(p, { ...b, dir: alongX ? 1 : 0 }); }
    else if (r < .95) quarters(L).forEach(q => (rnd() < .5 ? pick(Nb.ROMAN_SHOPS) : pick([R.houses, R.insula, Nb.taberna]))(p, q));
    else R.garden(p, L);
  }
}
function village(T, root) {
  const r = T.r - 6;
  box(root, M.dirt, 0, 0, 6, 2 * r + 40, .06); box(root, M.dirt, 0, 0, 2 * r + 40, 6, .06);
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(ry => {
    const s = bld(root, 'Palisade', 'Timber stockade around the village.', 0, 0, ry);
    for (let x = -r; x <= r; x += .85) if (Math.abs(x) > 4) box(s, M.wood, x, r, .55, .55, 3.4 + rnd() * .6);
    for (const x of [-4.5, 4.5]) box(s, M.wood, x, r, .9, .9, 5.2);
    box(s, M.wood, 0, r, 10, .8, .6, 4.6);
  });
  const hall = bld(root, 'Village hall', 'Where the elders meet and the harvest is stored.', 10, -11);
  box(hall, M.plaster2, 0, 0, 13, 8, 4.2); roof(hall, M.thatch, 0, 0, 13, 8, 4.2, 3);
  C.well(root, -4, 4);
  const spots = [[10, -11]];
  for (let k = 0; k < 120 && spots.length < 16; k++) {
    const x = (rnd() - .5) * 2 * (r - 7), z = (rnd() - .5) * 2 * (r - 7);
    if (Math.abs(x) < 7 || Math.abs(z) < 7 || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 11)) continue;
    spots.push([x, z]);
    const h = bld(root, 'Farmhouse', 'Home of a farming family, with animals kept close by.', x, z, rnd() < .5 ? 0 : Math.PI / 2);
    const w = 6 + rnd() * 3, d = 4.5 + rnd() * 2;
    box(h, rnd() < .5 ? M.plaster2 : M.plaster, 0, 0, w, d, 3); roof(h, rnd() < .6 ? M.thatch : pick(ROOFS), 0, 0, w, d, 3, 2);
    if (rnd() < .6) mk(h, G.cone, M.hay, w / 2 + 2, 0, 1, 1.3, 2.2, 1.3);
    if (rnd() < .5) tree(h, -w / 2 - 2.5, 2, rnd() < .5 ? 'olive' : 'cypress', .7);
  }
}

export const TIERS = { city, village };

export function buildSettlement(T) {
  const root = new THREE.Group(); root.position.set(T.x, T.y, T.z);
  TIERS[T.tier](T, root);
  return root;
}
// A site is one landmark on its own flattened ground (amphitheatre, labyrinth, camp, villa...).
export function buildSite(S) {
  const root = new THREE.Group(); root.position.set(S.x, S.y, S.z);
  BUILDERS[S.type](root, { x: 0, z: 0, w: 2 * S.r, d: 2 * S.r }, S);
  return root;
}
