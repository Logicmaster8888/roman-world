// towns.js: settlement layouts. A settlement is data (see world.js); its tier picks the layout here.
import { THREE, M, rnd, pick, ROOFS, box, roof, bld, tree, mk, G } from './kit.js';
import * as R from './buildings/roman.js';
import * as Gk from './buildings/greek.js';

// Every builder a settlement's `special` map can name. Add new building types here.
export const BUILDERS = { ...R, ...Gk };

// Roman grid city: blocks of P metres, main roads crossing at a central forum, walls around.
function city(T, root) {
  const N = T.blocks || 4, P = 32, E = N * P;
  for (let i = -N; i <= N; i++) {
    const main = i === 0, w = main ? 9 : 5, m = main ? M.main : M.street;
    box(root, m, i * P, 0, w, 2 * E + 4, .06); box(root, m, 0, i * P, 2 * E + 4, w, .06);
  }
  const half = i => (i === 0 ? 4.5 : 2.5) + .6;
  const used = new Set();
  const mark = (bi, bj, sx = 1, sz = 1) => { for (let a = 0; a < sx; a++) for (let b = 0; b < sz; b++) used.add(`${bi + a},${bj + b}`); };
  // forum: the four blocks round the crossing
  mark(-1, -1, 2, 2); R.forum(root, 2 * P - 6);
  // special districts from the settlement's data: "bi,bj": {type, span:[sx,sz]}
  for (const [key, spec] of Object.entries(T.special || {})) {
    const [bi, bj] = key.split(',').map(Number), [sx, sz] = spec.span || [1, 1];
    mark(bi, bj, sx, sz);
    const x0 = bi * P + half(bi), x1 = (bi + sx) * P - half(bi + sx), z0 = bj * P + half(bj), z1 = (bj + sz) * P - half(bj + sz);
    const L = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
    if (sx > 1 || sz > 1) box(root, M.pave, L.x, L.z, L.w + 4, L.d + 4, .1);   // pave over inner streets
    BUILDERS[spec.type](root, L);
  }
  for (let bi = -N; bi < N; bi++) for (let bj = -N; bj < N; bj++) {
    if (used.has(`${bi},${bj}`)) continue;
    const x0 = bi * P + half(bi), x1 = (bi + 1) * P - half(bi + 1), z0 = bj * P + half(bj), z1 = (bj + 1) * P - half(bj + 1);
    fillBlock(root, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
  }
  // cypress along the main roads
  for (let t = -E + 12; t < E - 8; t += 9) if (Math.abs(t) > P + 4) for (const s of [-1, 1]) { tree(root, s * 5.8, t, 'cypress', .8); tree(root, t, s * 5.8, 'cypress', .8); }
  R.walls(root, E + 8);
}

function halves(L, alongX) {
  return alongX ? [-1, 1].map(s => ({ x: L.x + s * L.w / 4, z: L.z, w: L.w / 2 - .6, d: L.d }))
                : [-1, 1].map(s => ({ x: L.x, z: L.z + s * L.d / 4, w: L.w, d: L.d / 2 - .6 }));
}
function fillBlock(root, L) {
  const r = rnd();
  if (r < .42) R.domus(root, L);
  else if (r < .72) halves(L, rnd() < .5).forEach(h => (rnd() < .5 ? R.insula : R.houses)(root, h));
  else if (r < .93) halves(L, true).flatMap(h => halves(h, false)).forEach(q => (rnd() < .2 ? R.garden : R.houses)(root, q));
  else R.garden(root, L);
}

// Village: palisade, dirt crossroads, farmhouses and a hall.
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
