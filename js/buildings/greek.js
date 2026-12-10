// greek.js: Greek building types (peripteral temple, tholos, stoa, colossal statue) and the Greek civic quarter.
import { THREE, M, rnd, pick, box, cyl, roof, column, colonnade, steps, rail, bld, lot, tree, mk, G, marker } from '../kit.js';
import * as DT from './details.js';

// Peripteral temple: columns on all four sides on a 3-step base. nx columns across the front.
export function greekTemple(p, x, z, ry, o = {}) {
  const { name = 'Temple of Athena', desc = 'Greek temple ringed by columns on a stepped marble base.', nx = 6, nz = 11, sp = 3.2, ch = 9, y0 = 0 } = o;
  const g = bld(p, name, desc, x, z, ry);
  const w = (nx - 1) * sp, d = (nz - 1) * sp;
  const top = steps(g, M.marble, 0, 0, w + 5, d + 5, 3, .55, .55, y0);
  for (let i = 0; i < nx; i++) { const xx = -w / 2 + i * sp; column(g, xx, -d / 2, top, ch, .55); column(g, xx, d / 2, top, ch, .55); }
  for (let j = 1; j < nz - 1; j++) { const zz = -d / 2 + j * sp; column(g, -w / 2, zz, top, ch, .55); column(g, w / 2, zz, top, ch, .55); }
  box(g, M.plaster, 0, -.5, w - 4.5, d - 7, ch - .5, top);                     // cella
  box(g, M.marble, 0, 0, w + 1.6, d + 1.6, 1.5, top + ch);                     // entablature
  box(g, M.gold, 0, 0, w + 1.7, d + 1.7, .25, top + ch + .9);                  // painted frieze band
  roof(g, M.roofA, 0, 0, w + 1.6, d + 1.6, top + ch + 1.5, 2.6, true, .3);
  return g;
}

export function tholos(p, x, z, r = 6, name = 'Tholos', desc = 'Round temple with a ring of columns and a conical tiled roof.') {
  const g = bld(p, name, desc, x, z);
  for (let i = 0; i < 3; i++) mk(g, G.disc, M.marble, 0, i * .5, 0, r + 1.6 - i * .5, .5, r + 1.6 - i * .5);
  const n = Math.round(r * 2.4), top = 1.5;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; column(g, Math.cos(a) * r, Math.sin(a) * r, top, 6.5, .38); }
  cyl(g, M.plaster, 0, 0, r - 1.8, 6.5, top);
  mk(g, G.disc, M.marble, 0, top + 6.5, 0, r + .7, 1, r + .7);
  mk(g, G.cone, M.roofA, 0, top + 7.5, 0, r + 1, 3.4, r + 1);
  mk(g, G.sph, M.gold, 0, top + 11, 0, .45, .45, .45);
  return g;
}

export function stoa(p, x, z, len, ry, name = 'Stoa', desc = 'Long two-storey colonnade where philosophers taught and traders met.') {
  const g = bld(p, name, desc, x, z, ry);
  box(g, M.marble, 0, 0, len + 1, 9, .6);
  box(g, M.plaster, 0, -3.6, len, 1.2, 10, .6);
  colonnade(g, -len / 2 + 1, 3.8, len / 2 - 1, 3.8, Math.round(len / 3), .6, 4.4, .38);
  box(g, M.marble, 0, 3.8, len, 1, .6, 5); box(g, M.plaster, 0, -1.2, len, 2, 4.4, 5.6, 0);
  colonnade(g, -len / 2 + 1, 3.8, len / 2 - 1, 3.8, Math.round(len / 3), 5.6, 4, .32);
  roof(g, M.roofB, 0, 0, len, 8.4, 10.6, 1.8);
  return g;
}

// Colossal robed figure in bronze on a stepped pedestal (generic, original design).
export function statue(p, x, z, ry = 0, o = {}) {
  const { name = 'Bronze colossus', desc = 'A robed goddess cast in bronze, raised over the square on a marble pedestal.', s = 1, mat = M.bronze, trident = false } = o;
  const g = bld(p, name, desc, x, z, ry); g.scale.setScalar(s);
  const top = steps(g, M.marble, 0, 0, 7, 7, 3, .6, .5) ;
  box(g, M.marble, 0, 0, 3.6, 3.6, 3.4, top);
  const b = top + 3.4;
  mk(g, G.cone, mat, 0, b, 0, 1.5, 6.5, 1.3);            // robe
  mk(g, G.col, mat, 0, b + 5.2, 0, .75, 2.4, .6);         // torso
  mk(g, G.sph, mat, 0, b + 8.2, 0, .55, .65, .55);        // head
  mk(g, G.sph, mat, 0, b + 8.6, -.1, .6, .55, .6);        // veil
  const arm = mk(g, G.col, mat, .9, b + 7, .5, .22, 2.4, .22); arm.rotation.x = -1.1;
  mk(g, G.col, mat, -.9, b + 5.4, 0, .22, 2, .22);
  if (trident) { mk(g, G.col, mat, -1.2, b, .3, .1, 11, .1); for (const s2 of [-.5, 0, .5]) mk(g, G.col, mat, -1.2 + s2, b + 10.4, .3, .08, 1.5, .08); mk(g, G.box, mat, -1.2, b + 10.3, .3, 1.1, .15, .15); }
  return g;
}

// A Greek civic quarter inspired by the agora and acropolis: raised marble terrace with a temple,
// a tholos, a colossal bronze, balustraded stairs and a cypress avenue.
export function greekQuarter(p, L) {
  const g = bld(p, 'Greek quarter', 'Marble civic quarter built by Greek settlers: temple terrace, tholos, stoa and gardens.', L.x, L.z);
  const W = L.w, D = L.d;
  box(g, M.pave, 0, 0, W, D, .18);
  // raised terrace across the back
  const tz = -D / 2 + D * .26, td = D * .5, th = 2.4;
  box(g, M.stone, 0, tz, W - 4, td, th);
  for (const s of [-1, 1]) rail(g, s * (W - 4) / 4 + s * 2.2, tz + td / 2 - .3, s * (W - 4) / 2, tz + td / 2 - .3, th);
  steps(g, M.marble, 0, tz + td / 2 + 1.7, 9, 3.4, 4, th / 4, 0);
  for (const s of [-1, 1]) rail(g, s * 4.7, tz + td / 2 - .2, s * 4.7, tz + td / 2 + 3.4, 0, 1.1);
  greekTemple(g, 0, tz - 1.5, 0, { y0: th, nx: 6, nz: Math.max(7, Math.floor((td - 9) / 3.2) + 1) });
  // lower square
  const lz = tz + td / 2 + 4, ld = D / 2 - lz;
  tholos(g, -W * .3, lz + ld * .5, Math.min(6, ld * .28));
  statue(g, W * .27, lz + ld * .45, Math.PI);
  for (const z of [lz + 2, lz + ld - 2]) for (const s of [-1, 1]) tree(g, s * 6.5, z, 'cypress', .9);
  for (let z = lz + 1.5; z < D / 2 - 1; z += 4.5) for (const s of [-1, 1]) tree(g, s * 6.5, z, 'cypress', .85);
  stoa(g, W / 2 - 5.5, lz + ld / 2, ld - 3, -Math.PI / 2);
  box(g, M.lawn, -W * .3, lz + 1.2, 12, 2.4, .45);
  return g;
}

// Whitewashed Greek houses: stacked cubes with flat roof terraces, blue doors and shutters.
export function greekHouses(p, L) {
  const { g, w, d } = lot(p, 'Greek houses', 'Whitewashed homes stacked close together, with roof terraces, outside stairs and blue doors. Families sleep on the roofs in summer.', L);
  const k = Math.max(1, Math.floor(w / (5.5 + rnd() * 2))), uw = w / k;
  for (let i = 0; i < k; i++) {
    const hw = uw - .5, hd = d * (.55 + rnd() * .45) - .6, x = -w / 2 + uw * (i + .5), z = (rnd() - .5) * (d - hd);
    const h = 3.4 + ((rnd() * 3) | 0) * 2.6, fz = z + hd / 2 + .02;
    box(g, M.white, x, z, hw, hd, h); box(g, M.white2, x, z, hw + .3, hd + .3, .3, h);
    let roofFree = true;
    if (rnd() < .5) { const sw = hw * .55, sd = hd * .5; box(g, M.white, x - hw / 4, z - hd / 4, sw, sd, 2.6, h); box(g, M.white2, x - hw / 4, z - hd / 4, sw + .3, sd + .3, .25, h + 2.6); }
    else if (rnd() < .4) { roofFree = false; for (const s of [-1, 1]) box(g, M.wood, x + s * hw / 3, z, .15, .15, 2.2, h); roof(g, M.roofB, x, z, hw * .8, hd * .6, h + 2.2, .7, false, .1); }
    if (rnd() < .08) mk(g, G.dome, M.sky, x + hw / 4, h + .3, z + hd / 4, 1.3, 1.3, 1.3);
    // an outside stair climbs the front of single-storey houses to the roof terrace
    const stair = h < 4 && hw > 4.6 && rnd() < .55;
    if (stair) {
      const n = Math.ceil(h / .3), run = (hw / 2 - .4) / n;
      for (let s = 0; s < n; s++) box(g, M.white2, x - hw / 2 + .2 + (s + .5) * run, fz + .45, run + .02, .9, (s + 1) * h / n);
      for (const s of [-1, 1]) box(g, M.white2, x + s * (hw / 2 - .1), z, .2, hd + .3, .55, h + .3);   // parapet
      box(g, M.white2, x + hw / 4, z - hd / 2 - .05, hw / 2, .2, .55, h + .3);
    }
    const dx = stair ? hw / 4 : 0;
    box(g, M.blue, x + dx, fz, 1.1, .12, 2.1);
    box(g, M.white2, x + dx, fz + .05, 1.5, .15, .2, 2.15);                                // lintel
    for (let y = 1.2; y < h - 1; y += 2.6) for (const s of [-1, 1]) {
      if (stair && s < 0) continue;
      const wx = x + s * hw / 3;
      box(g, M.blue, wx, fz, .7, .1, .9, y + 1);
      if (rnd() < .35) box(g, M.white2, wx, fz + .12, .9, .25, .08, y + .95), mk(g, G.sph, pick([M.red, M.fruit, M.purple]), wx, y + 1.15, fz + .15, .3, .18, .14);
    }
    if (h > 6 && rnd() < .4) {                                                             // small balcony with a blue rail
      const bx = x + (rnd() < .5 ? -1 : 1) * hw / 5;
      box(g, M.white2, bx, fz + .4, 1.8, .8, .12, 3.6);
      for (let t = -.85; t <= .86; t += .34) box(g, M.blue, bx + t, fz + .76, .05, .05, .85, 3.72);
      box(g, M.blue, bx, fz + .76, 1.8, .07, .06, 4.55); box(g, M.blue, bx, fz, .8, .1, 2, 3.72);
    }
    if (roofFree && hw > 3) DT.rooftop(g, x + (stair ? hw / 5 : 0), z + hd / 6, hw * (stair ? .5 : .8), hd * .5, h + .3);
    if (rnd() < .3) mk(g, G.sph, M.green, x + hw / 2 - .4, h + .6, z + hd / 2 - .4, .5, .4, .5);   // potted plant
    if (rnd() < .25) DT.bougainvillea(g, x + dx, fz, 2.9, 1.8);
    if (rnd() < .3) DT.plant(g, x + dx + 1, fz + .35, 0, .8);
  }
}

// Greek theatre cut into the hillside, its seats facing east over the sea.
export function greekTheater(p, L) {
  const g = bld(p, 'Theatre', 'Greek theatre facing the sea. Plays, choruses and the assembly of citizens met here.', L.x, L.z);
  const R = Math.min(L.w - 16, L.d / 2) - 1, cx = L.w / 2 - 12, rows = Math.floor((R - 7) / 1.05);
  box(g, M.pave, 0, 0, L.w, L.d, .12);
  mk(g, G.disc, M.marble, cx, .12, 0, 6.5, .15, 6.5);
  const arc = (r, h, mat, w = 2.4, d = 1.15) => {
    const n = Math.ceil(Math.PI * r / w);
    for (let i = 0; i < n; i++) { const a = Math.PI + Math.PI * (i + .5) / n; mk(g, G.box, mat, cx + Math.sin(a) * r, 0, Math.cos(a) * r, Math.PI * r / n + .12, h, d, a); }
  };
  for (let i = 0; i < rows; i++) arc(7 + i * 1.05, .5 + i * .5, i === Math.floor(rows / 2) ? M.marble : M.stone);
  arc(R + .6, rows * .5 + 2.2, M.wall, 3, 1.2);
  box(g, M.white2, cx + 8.5, 0, 4, R * 1.5, 7); box(g, M.marble, cx + 6.2, 0, 1.4, R * 1.2, 1.3);
  colonnade(g, cx + 6.3, -R * .55, cx + 6.3, R * .55, 10, 1.3, 4.2, .3);
  roof(g, M.roofA, cx + 8.5, 0, 4, R * 1.5, 7, 1.2);
  marker(g, cx, 0, { kind: 'theatre', rows: Array.from({ length: rows }, (_, i) => ({ r: 7 + i * 1.05, y: .5 + i * .5 })), a0: Math.PI + .08, a1: Math.PI * 2 - .08, r0: 7, stage: [6.3, 0, 1.3] });   // seats for the audience
}

// Greek agora: market square framed by stoas, with an altar, a fountain and stalls.
export function agora(p, L) {
  const g = bld(p, 'Agora', 'The Greek market square and meeting place, framed by long stoas.', L.x, L.z);
  const W = L.w, D = L.d;
  stoa(g, 0, -D / 2 + 5, W - 2, 0, 'North stoa');
  stoa(g, -W / 2 + 5, 6, D - 14, Math.PI / 2, 'West stoa');
  box(g, M.marble, 2, 2, 4, 2.6, 1.3);
  mk(g, G.disc, M.marble, 10, 0, 14, 2.6, .7, 2.6); mk(g, G.disc, M.water, 10, .1, 14, 2.2, .66, 2.2);
  statue(g, W / 2 - 8, -D / 2 + 16, -Math.PI / 2, { name: 'Bronze of the founder', desc: 'The legendary first king of Atlantis.', s: .7 });
  for (let i = 0; i < 4; i++) tree(g, W / 2 - 4, -D / 2 + 26 + i * 7, 'cypress', .9);
  marker(g, 4, 8, { kind: 'crowd', r: 16, n: 35 });
}

// Small seaside temple on one block.
export function seaShrine(p, L) {
  greekTemple(p, L.x, L.z, Math.PI / 2, { name: 'Temple of Poseidon', desc: 'Poseidon\'s own temple on the waterfront, like the one at Sounion. Sailors leave offerings here before a voyage.', nx: 6, nz: 8, sp: 2.8, ch: 8 });
  tree(p, L.x - L.w / 2 + 2, L.z - L.d / 2 + 2, 'cypress', .8); tree(p, L.x - L.w / 2 + 2, L.z + L.d / 2 - 2, 'cypress', .8);
}
