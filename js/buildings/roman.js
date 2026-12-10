// roman.js: Roman building types. Each builder takes (parent, lot) where lot = {x, z, w, d}
// in the parent's local metres, and registers itself for click-to-inspect.
import { THREE, M, ROOFS, rnd, pick, box, cyl, roof, column, colonnade, steps, lot, bld, tree, mk, G } from '../kit.js';
import * as DT from './details.js';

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
  const { g, w, d } = lot(p, 'Domus', 'Roman middle-class home of brick and stucco. Rooms open onto an atrium with a rain pool, and behind it a garden ringed by columns (the peristylium). The street front is let out as shops, with the family door between them.', L);
  const W = w - 2, D = d - 2, t = Math.min(6 + rnd() * 1.5, Math.min(W, D) / 3.2), h = 4.2 + rnd(), open = rnd() < .35 ? (rnd() * 4) | 0 : -1;
  courtRing(g, W, D, t, h, pick(ROOFS), open, rnd() < .4 ? 0 : -1);
  const cw = W - 2 * t, cd = D - 2 * t;
  box(g, M.garden, 0, 0, cw, cd, .15);
  box(g, M.pool, 0, 0, cw * .3, cd * .3, .25);
  if (rnd() < .6) tree(g, cw * .3, -cd * .25, 'cypress', .7);
  // peristyle: columns round the garden under a lean-to roof
  if (cw > 5 && cd > 5) {
    const ix = cw / 2 - .9, iz = cd / 2 - .9, nx = Math.max(2, Math.round(cw / 2.6)), nz = Math.max(2, Math.round(cd / 2.6));
    for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) column(g, -ix + 2 * ix * i / nx, s * iz, .15, 3, .17, M.plaster);
    for (let i = 1; i < nz; i++) for (const s of [-1, 1]) column(g, s * ix, -iz + 2 * iz * i / nz, .15, 3, .17, M.plaster);
    for (const s of [-1, 1]) { box(g, M.roofA, 0, s * (cd / 2 - .5), cw, 1.2, .12, 3.15); box(g, M.roofA, s * (cw / 2 - .5), 0, 1.2, cd - 2.4, .12, 3.15); }
    mk(g, G.col, M.marble, -cw * .25, .15, cd * .2, .3, .8, .3); mk(g, G.sph, M.marble, -cw * .25, 1.25, cd * .2, .28, .42, .28);   // garden statue
    for (let k = 0; k < 6; k++) mk(g, G.sph, pick([M.red, M.purple, M.green, M.fruit]), (rnd() - .5) * (cw - 3), .3, (rnd() - .5) * (cd - 3), .35, .3, .35);
  }
  // street front: painted red dado, the family door with pilasters, a bench for clients, shops either side
  for (const s of [-1, 1]) { box(g, M.pompeii, 0, s * (D / 2 + .03), W, .06, 1.1); box(g, M.pompeii, s * (W / 2 + .03), 0, .06, D, 1.1); }
  const fz = D / 2 + .02;
  box(g, M.dark, 0, fz, 1.6, .2, 2.4);
  for (const s of [-1, 1]) box(g, M.marble, s * 1.05, fz + .05, .4, .3, 2.9);
  box(g, M.marble, 0, fz + .05, 2.6, .35, .4, 2.9);
  box(g, M.stone, 2.4, fz + .35, 1.8, .5, .45);
  if (open !== 1) for (const s of [-1, 1]) if (W > 12) {
    const x = s * W / 3.2;
    box(g, M.dark, x, fz, 2.4, .15, 2.6); box(g, M.marble, x, fz + .3, 1.2, .5, .95);
    const aw = mk(g, G.box, pick([M.awning, M.awning2]), x, 2.9, fz + .8, 3, .06, 1.6); aw.rotation.x = .25;
    if (rnd() < .5) DT.stack(g, x + 1.6, fz + .5, 2);
  }
  for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3.2) for (const s of [-1, 1]) if (Math.abs(x) > 5 || s < 0) box(g, M.dark, x, s * (D / 2 + .04), .5, .06, .4, h - 1.4);
  if (rnd() < .5) DT.plant(g, -2.2, fz + .4);
  if (DT.drnd() < .6) DT.lamp(g, -1.5, fz, 2.5);
}

export function insula(p, L) {
  const { g, w, d } = lot(p, 'Insula', 'Multi-storey insula apartment block for working families. Shops on the ground floor, rented flats above; the higher the floor, the cheaper the rent. Wooden balconies hang over the street and washing dries between the windows.', L);
  const W = w - 1.2, D = d - 3.2, h = 7.5 + rnd() * 2.5, rm = pick(ROOFS), wall = rnd() < .7 ? M.plaster : M.ochreWall;   // balconies hang into the lot's margin, not the neighbour's
  if (D > 15 && rnd() < .6) { courtRing(g, W, D, 6, h, rm); box(g, M.dirt, 0, 0, W - 12, D - 12, .12); }
  else { box(g, wall, 0, 0, W, D, h); roof(g, rm, 0, 0, W, D, h, 1.8); }
  box(g, M.plaster2, 0, 0, W + .2, D + .2, .2, 3.2);                                   // string course over the shops
  const rows = h > 8.6 ? [4.2, h - 2.6] : [h - 3];
  for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3.4) for (const s of [-1, 1]) {
    const fz = s * (D / 2 + .02), sg = new THREE.Group(); sg.position.z = fz; sg.rotation.y = s < 0 ? Math.PI : 0; g.add(sg);
    box(sg, M.dark, s * x, 0, 1.5, .15, 2.3);                                         // shop doors
    if (rnd() < .4) box(sg, M.marble, s * x, .3, 1.3, .5, .95);                        // a counter in the doorway
    for (const y of rows) { box(sg, M.dark, s * x, 0, .8, .12, 1, y); if (rnd() < .6) DT.shutters(sg, s * x, 0, y, .8, 1); }
  }
  for (const s of [-1, 1]) if (rnd() < .65) {                                          // balcony along part of a facade
    const bw = Math.min(W * (.35 + rnd() * .3), 12), bx = (rnd() - .5) * (W - bw - 2);
    const sg = new THREE.Group(); sg.position.z = s * (D / 2 + .02); sg.rotation.y = s < 0 ? Math.PI : 0; g.add(sg);
    DT.balcony(sg, s * bx, 0, 3.4, bw);
  }
  if (rnd() < .5) box(g, M.awning, -W / 4, D / 2 + 1, W / 3, 2, .15, 2.6);
  if (rnd() < .3) DT.laundry(g, -W / 2 + 1, D / 2 + .35, W / 2 - 1, D / 2 + .35, h - 1.1, .8);
  if (DT.drnd() < .25) DT.banner(g, W / 2 - 2, D / 2 + .05, h - 1.6, 2.4);
  if (DT.drnd() < .3) DT.lamp(g, 1.6, D / 2, 2.4);
  if (rnd() < .12) DT.scaffold(g, W / 4, D / 2 + .1, Math.min(6, W / 2), Math.floor(h / 2) * 2);
}

export function houses(p, L) {
  const { g, w, d } = lot(p, 'Workshops and homes', 'Small houses of craftsmen and traders, often with a workshop at the front and the family upstairs.', L);
  const k = Math.max(1, Math.floor(w / 7.5)), uw = w / k;
  for (let i = 0; i < k; i++) {
    const hw = uw - .8, hd = d * (.5 + rnd() * .45) - 1, x = -w / 2 + uw * (i + .5), z = (rnd() < .5 ? -1 : 1) * (d - hd) / 2 * rnd();
    const h = rnd() < .25 ? 6.5 : 3.4 + rnd() * 1.4, fz = z + hd / 2 + .02;
    box(g, rnd() < .7 ? M.plaster : pick([M.plaster2, M.ochreWall]), x, z, hw, hd, h); roof(g, pick(ROOFS), x, z, hw, hd, h, 1.3);
    box(g, M.dark, x, fz, 1.3, .15, 2.1);
    const r = rnd();
    if (h > 6) { box(g, M.dark, x - hw / 4, fz, .7, .1, .9, 4); DT.shutters(g, x - hw / 4, fz, 4, .7, .9); if (rnd() < .4) DT.balcony(g, x + hw / 6, fz, 3.3, Math.min(3, hw * .5), .8); }
    if (r < .3) { const aw = mk(g, G.box, pick([M.awning, M.awning2, M.cloth]), x, 2.5, fz + .7, Math.min(3, hw - .4), .06, 1.4); aw.rotation.x = .3; }
    else if (r < .5) DT.sign(g, x + 1.1, fz, 2.6);
    if (rnd() < .35) box(g, M.stone, x - hw / 2 + 1, fz + .3, 1.3, .45, .45);
    if (rnd() < .3) DT.stack(g, x + hw / 2 - 1, fz + .4, 2);
    if (rnd() < .12) DT.ladder(g, x + hw / 2 - .6, fz + h * .22, h);
    if (DT.drnd() < .35) DT.lamp(g, x - 1, fz, 2.3);                        // a lamp by the door
    if (h > 6 && DT.drnd() < .2) DT.banner(g, x + hw / 4, fz, h - .5, 2.2);
    else if (DT.drnd() < .06) DT.shrine(g, x - hw / 2 + .7, fz);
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
