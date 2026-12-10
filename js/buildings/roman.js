// roman.js: Roman building types. Each builder takes (parent, lot) where lot = {x, z, w, d}
// in the parent's local metres, and registers itself for click-to-inspect.
import { M, ROOFS, rnd, pick, box, cyl, roof, column, colonnade, steps, lot, bld, tree, mk, G } from '../kit.js';

// Four wings around an open court. open = index of a wing replaced by a low wall (-1 = none).
export function courtRing(g, W, D, t, h, rm, open = -1, tall = -1) {
  const wings = [[0, -(D / 2 - t / 2), W, t], [0, D / 2 - t / 2, W, t], [-(W / 2 - t / 2), 0, t, D - 2 * t], [W / 2 - t / 2, 0, t, D - 2 * t]];
  wings.forEach(([x, z, w, d], i) => {
    if (i === open) {
      if (i < 2) box(g, M.plaster2, 0, Math.sign(z) * (D / 2 - .3), W, .6, 2.4);
      else box(g, M.plaster2, Math.sign(x) * (W / 2 - .3), 0, .6, D - 2 * t, 2.4);
      return;
    }
    const hh = h + (i === tall ? 3 : 0);
    box(g, rnd() < .8 ? M.plaster : M.plaster2, x, z, w, d, hh); roof(g, rm, x, z, w, d, hh, 1.5);
  });
}

export function domus(p, L) {
  const { g, w, d } = lot(p, 'Domus', 'Roman middle-class home of brick and stucco. Rooms open onto an atrium with a rain pool, and behind it a garden ringed by columns (the peristylium).', L);
  const W = w - 2, D = d - 2, t = Math.min(6 + rnd() * 1.5, Math.min(W, D) / 3.2), h = 4.2 + rnd();
  courtRing(g, W, D, t, h, pick(ROOFS), rnd() < .35 ? (rnd() * 4) | 0 : -1, rnd() < .4 ? 0 : -1);
  const cw = W - 2 * t, cd = D - 2 * t;
  box(g, M.garden, 0, 0, cw, cd, .15);
  box(g, M.pool, 0, 0, cw * .3, cd * .3, .25);
  if (rnd() < .6) tree(g, cw * .3, -cd * .25, 'cypress', .7);
  box(g, M.dark, 0, D / 2 + .02, 1.6, .2, 2.4);
}

export function insula(p, L) {
  const { g, w, d } = lot(p, 'Insula', 'Multi-storey insula apartment block for working families. Shops on the ground floor, rented flats above; the higher the floor, the cheaper the rent.', L);
  const W = w - 1.2, D = d - 1.2, h = 7.5 + rnd() * 2.5, rm = pick(ROOFS);
  if (D > 15 && rnd() < .6) { courtRing(g, W, D, 6, h, rm); box(g, M.dirt, 0, 0, W - 12, D - 12, .12); }
  else { box(g, M.plaster, 0, 0, W, D, h); roof(g, rm, 0, 0, W, D, h, 1.8); }
  for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3.4) for (const s of [-1, 1]) {
    box(g, M.dark, x, s * (D / 2 + .02), 1.5, .15, 2.3);              // shop doors
    box(g, M.dark, x, s * (D / 2 + .02), .8, .12, 1, h - 3);          // upper windows
  }
  if (rnd() < .5) box(g, M.awning, -W / 4, D / 2 + 1, W / 3, 2, .15, 2.6);
}

export function houses(p, L) {
  const { g, w, d } = lot(p, 'Workshops and homes', 'Small houses of craftsmen and traders, often with a workshop at the front.', L);
  const k = Math.max(1, Math.floor(w / 7.5)), uw = w / k;
  for (let i = 0; i < k; i++) {
    const hw = uw - .8, hd = d * (.5 + rnd() * .45) - 1, x = -w / 2 + uw * (i + .5), z = (rnd() < .5 ? -1 : 1) * (d - hd) / 2 * rnd();
    const h = rnd() < .25 ? 6.5 : 3.4 + rnd() * 1.4;
    box(g, rnd() < .7 ? M.plaster : M.plaster2, x, z, hw, hd, h); roof(g, pick(ROOFS), x, z, hw, hd, h, 1.3);
    box(g, M.dark, x, z + hd / 2 + .02, 1.3, .15, 2.1);
  }
}

export function garden(p, L) {
  const { g, w, d } = lot(p, 'Garden', 'A walled garden with cypress, pine and a small shrine.', L);
  box(g, M.lawn, 0, 0, w - 1, d - 1, .12);
  for (const s of [-1, 1]) { box(g, M.plaster2, 0, s * (d / 2 - .8), w - 1, .5, 1.6); box(g, M.plaster2, s * (w / 2 - .8), 0, .5, d - 1, 1.6); }
  const n = 3 + ((rnd() * 5) | 0);
  for (let i = 0; i < n; i++) tree(g, (rnd() - .5) * (w - 5), (rnd() - .5) * (d - 5), rnd() < .6 ? 'cypress' : 'pine', .6 + rnd() * .4);
  box(g, M.marble, 0, 0, 2, 2, 1.6); roof(g, M.roofA, 0, 0, 2, 2, 1.6, .8, false, .3);
}

export function portico(p, x, z, len, ry) {
  const g = bld(p, 'Portico', 'A covered colonnade for shade, shops and meetings.', x, z, ry);
  box(g, M.pave, 0, 0, len, 6, .2);
  box(g, M.plaster, 0, -2.6, len, 1, 6.2);
  colonnade(g, -len / 2 + 1, 2.4, len / 2 - 1, 2.4, Math.round(len / 3.4), .2, 5.6, .38);
  box(g, M.marble, 0, 2.4, len, .9, .7, 5.7);
  roof(g, M.roofA, 0, -.1, len, 5.8, 6.4, 1.2);
}

export function temple(p, x, z, ry = 0, name = 'Temple of Jupiter', s = 1, desc = 'Roman temple on a high podium. The priests sacrificed at the altar in front of the steps.') {
  const g = bld(p, name, desc, x, z, ry); g.scale.setScalar(s);
  box(g, M.stone, 0, -1, 15, 24, 3.2);
  for (let i = 0; i < 5; i++) box(g, M.stone, 0, 11 + i * .75 + .375, 10, .75, 3.2 - (i + 1) * .62);
  box(g, M.marble, 0, -4, 11.5, 15, 8, 3.2);                        // cella
  for (const zz of [10.2, 7.3, 4.4]) colonnade(g, -6, zz, 6, zz, 6, 3.2, 8, .5);
  for (let zz = 1.5; zz > -11; zz -= 3) { column(g, -6.4, zz, 3.2, 8, .5); column(g, 6.4, zz, 3.2, 8, .5); }
  box(g, M.marble, 0, -1, 14.4, 24, 1.4, 11.2);
  roof(g, M.roofA, 0, -1, 14.4, 24, 12.6, 3.2, true, .4);
  box(g, M.marble, 0, 15.5, 3, 2, 1.3);                            // altar
}

export function basilica(p, L) {
  const { g, w, d } = lot(p, 'Basilica', 'Great hall for law courts, banking and business.', L);
  const W = w - 2, D = Math.min(d - 3, W * .62);
  box(g, M.plaster, 0, 0, W, D, 8.5); roof(g, M.roofB, 0, 0, W, D, 8.5, 1.6);
  box(g, M.plaster, 0, 0, W - 5, D * .45, 4, 8.5); roof(g, M.roofB, 0, 0, W - 5, D * .45, 12.5, 2);
  for (let x = -W / 2 + 2; x < W / 2; x += 3.2) box(g, M.dark, x, D * .225 + .02, .9, .1, 1.4, 10.2);
  colonnade(g, -W / 2 + 1, D / 2 + 1.2, W / 2 - 1, D / 2 + 1.2, Math.round(W / 3.3), 0, 6.5, .45);
  box(g, M.marble, 0, D / 2 + 1.2, W, 1.1, .8, 6.5);
  steps(g, M.stone, 0, D / 2 + 1.2, W + 1, 3.4, 1, .2, 0);
}

export function baths(p, L) {
  const { g, w, d } = lot(p, 'Thermae', 'Public baths: cold, warm and hot rooms, an exercise yard and a swimming pool.', L);
  const W = w - 1.5, D = d - 1.5, hd = D * .55, hz = -D / 2 + hd / 2;
  box(g, M.plaster, 0, hz, W, hd, 7.5); box(g, M.stone, 0, hz, W + .4, hd + .4, .5, 7.5);
  for (const [x, r] of [[-W * .24, 4.6], [W * .22, 3.8], [0, 2.6]]) { cyl(g, M.plaster, x, hz, r, 1.6, 8); mk(g, G.dome, M.roofC, x, 9.6, hz, r, r * .75, r); }
  const pz = hz + hd / 2 + (D - hd) / 2;
  box(g, M.pave, 0, pz, W, D - hd, .15);
  box(g, M.pool, 0, pz, W * .45, (D - hd) * .45, .3);
  colonnade(g, -W / 2 + 1, pz + (D - hd) / 2 - .8, W / 2 - 1, pz + (D - hd) / 2 - .8, Math.round(W / 3.2), .15, 4.2, .32);
  roof(g, M.roofA, 0, pz + (D - hd) / 2 - 1.3, W, 2.4, 4.3, .9);
}

export function macellum(p, L) {
  const { g, w, d } = lot(p, 'Macellum', 'Covered market for meat, fish and produce, with a round fountain house in the middle.', L);
  const W = w - 1.5, D = d - 1.5;
  courtRing(g, W, D, 5, 4, M.roofB);
  box(g, M.pave, 0, 0, W - 10, D - 10, .15);
  cyl(g, M.stone, 0, 0, 4.5, .7);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; column(g, Math.cos(a) * 3.6, Math.sin(a) * 3.6, .7, 4, .3); }
  mk(g, G.cone, M.roofA, 0, 4.7, 0, 4.8, 2.6, 4.8);
  cyl(g, M.pool, 0, 0, 1.6, .9);
}

// Stalls with coloured awnings, scattered on a plaza.
export function stalls(g, n, w, d, cx = 0, cz = 0) {
  for (let i = 0; i < n; i++) {
    const x = cx + (rnd() - .5) * w, z = cz + (rnd() - .5) * d;
    box(g, M.wood, x, z, 2.4, 1.6, 1); roof(g, rnd() < .5 ? M.awning : M.awning2, x, z, 2.6, 2, 2.2, .5, true, .2);
    for (const s of [-1, 1]) box(g, M.wood, x + s * 1.2, z, .12, .12, 2.2);
  }
}

export function forum(p, size) {
  const g = bld(p, 'Forum', 'The heart of the town: markets, speeches, elections and public life.', 0, 0);
  box(g, M.pave, 0, 0, size, size, .16);
  temple(p, 0, -size / 2 + 14, 0);
  const half = size / 2 - 3, seg = half - 7;
  for (const s of [-1, 1]) for (const zz of [-1, 1]) portico(p, s * half, zz * (7 + seg / 2), seg, -s * Math.PI / 2);
  box(g, M.marble, 0, 10, 2.6, 2.6, 2.4); mk(g, G.col, M.bronze, 0, 2.4, 10, .55, 2.4, .55); mk(g, G.sph, M.bronze, 0, 5.2, 10, .5, .5, .5);
  stalls(g, 9, size * .55, 14, 0, size / 2 - 12);
  for (const s of [-1, 1]) for (const zz of [-1, 1]) tree(g, s * (size / 2 - 9), zz * (size / 2 - 9) + (zz < 0 ? 8 : 0), 'cypress', .9);
}

// City walls with towers and four gates. r = half-size of the square circuit.
export function walls(p, r) {
  const names = ['South gate', 'East gate', 'North gate', 'West gate'];
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry, k) => {
    const s = bld(p, 'City wall', 'Stone circuit wall with towers every 45 metres.', 0, 0, ry);
    for (const sgn of [-1, 1]) {
      const a = 9, b = r, cx = sgn * (a + b) / 2;
      box(s, M.wall, cx, r, b - a, 3, 8);
      for (let x = a + 1.5; x < b; x += 2.4) box(s, M.wall, sgn * x, r + 1.1, 1.2, .8, 1.2, 8);
    }
    for (const x of [-90, -45, 45, 90, r]) { box(s, M.wall, x, r, 6.5, 6.5, 11.5); roof(s, M.roofC, x, r, 6.5, 6.5, 11.5, 2.6); }
    const gt = bld(s, names[k], 'Twin-towered gate. Roads leave here for the countryside.', 0, r);
    for (const sx of [-9, 9]) { box(gt, M.wall, sx, 0, 7, 7.5, 13); roof(gt, M.roofC, sx, 0, 7, 7.5, 13, 2.8); }
    box(gt, M.wall, 0, 0, 11.5, 4, 3.6, 9.4);
    for (let x = -5; x <= 5; x += 2.5) box(gt, M.wall, x, 1.5, 1.1, .8, 1.1, 13);
  });
}
