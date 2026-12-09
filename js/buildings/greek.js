// greek.js: Greek building types (peripteral temple, tholos, stoa, colossal statue) and the Greek civic quarter.
import { M, rnd, box, cyl, roof, column, colonnade, steps, rail, bld, lot, tree, mk, G } from '../kit.js';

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
  const { name = 'Bronze colossus', desc = 'A robed goddess cast in bronze, raised over the square on a marble pedestal.', s = 1, mat = M.bronze } = o;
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
