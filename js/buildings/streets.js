// streets.js: street furniture for a grid city. Stepping stones, washing lines, wall shrines, statues and
// benches on the main streets, bunting near the forum, vendors, hay carts, and doors, vines and ladders on
// the terrace walls. Called by city() in towns.js once the blocks are built.
import { THREE, M, rnd, pick, box, roof, mk, G, marker, bld } from '../kit.js';
import * as DT from './details.js';

export function dressStreets(root, T, L) {
  const { N, P, E, Hc, hw, xa, used } = L;
  const groups = new Map();
  const lv = y => { if (!groups.has(y)) { const g = new THREE.Group(); g.position.y = y; root.add(g); groups.set(y, g); } return groups.get(y); };
  const plain = (bi, bj) => bi >= -N && bi < N && bj >= -N && bj < N && !used.has(`${bi},${bj}`);

  // ---- terrace walls: the west side of every z-street is the retaining wall of the terrace above ----
  for (let i = -N + 1; i < N; i++) {
    const rise = Hc(i - 1) - Hc(i); if (rise < 1) continue;
    const g = lv(Hc(i)), wx = xa(i) + .04;
    for (let j = -N; j < N; j++) {
      const z0 = j * P + hw(j) + 1.2, z1 = (j + 1) * P - hw(j + 1) - 1.2;
      // a street shrine to the Lares of the crossroads, painted on the wall just past the crossing
      if (j > -N && rnd() < .3) {
        const z = z0 + 1.2;
        box(g, M.pompeii, wx, z, .06, 2.2, 1.6, .9); box(g, M.ochreWall, wx + .02, z, .05, 1.4, .9, 1.25);
        box(g, M.marble, wx + .3, z, .6, 2.4, .12, 2.5); box(g, M.marble, wx + .3, z, .6, 2.4, .12, .85);
        for (const s of [-1, 1]) box(g, M.marble, wx + .5, z + s * 1.05, .22, .22, 1.65, .85);
        roof(g, M.roofA, wx + .3, z, .7, 2.5, 2.62, .45, true, .1);
        box(g, M.stone, wx + 1, z, .5, .6, .8); mk(g, G.sph, M.fire, wx + 1, .85, z, .12, .1, .12);
        if (rnd() < .5) DT.plant(g, wx + .5, z + 1.6, 0, .7);
      }
      for (let z = z0 + 3.5; z < z1 - 1; z += 4 + rnd() * 5) {
        const r = rnd();
        if (r < .3) { box(g, M.dark, wx, z, .08, 1.3, 2.3); box(g, M.stone, wx + .02, z, .1, 1.7, .3, 2.3); }          // storeroom door
        else if (r < .5) for (let k = 0; k < 3; k++) { const hh = 1 + rnd() * (rise - 1.2); box(g, M.vine, wx + .03, z + k * .5, .12, .6, hh, rise + .1 - hh); }   // vines over the wall
        else if (r < .56) DT.ladder(g, wx + (rise + .6) * Math.tan(.22), z, rise + .6, Math.PI / 2);
        else if (r < .62) { box(g, M.gold, wx + .1, z, .2, .3, .3, 1.9); box(g, M.water, wx + .15, z, .08, .08, 1.3, .6); box(g, M.stone, wx + .45, z, .8, 1.6, .6); box(g, M.water, wx + .45, z, .6, 1.4, .05, .56); }
        else if (r < .72) box(g, M.pompeii, wx, z, .05, 1.3, .7, 1.6);                                                // painted notice
        else if (r < .8) DT.stack(g, wx + .45, z, 3);
      }
    }
  }

  // ---- side streets running east-west: stepping stones, washing lines, hay carts ----
  for (let j = -N + 1; j < N; j++) for (let i = -N; i < N; i++) {
    if (j === 0) continue;
    const g = lv(Hc(i)), z = j * P, x0 = i * P + hw(i) + 3, x1 = xa(i + 1) - 3, hz = hw(j);
    if (x1 - x0 < 6) continue;
    if (rnd() < .4) for (const dz of [-1.5, 0, 1.5]) box(g, M.stone, x0 - .5, z + dz, .8, 1, .3);
    if (plain(i, j - 1) && plain(i, j) && rnd() < .45) {
      const n = rnd() < .4 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const x = x0 + 2 + rnd() * (x1 - x0 - 4), y = 4.4 + rnd() * .9;
        for (const s of [-1, 1]) box(g, M.wood, x, z + s * (hz + .3), .1, .1, y + .3);
        DT.laundry(g, x, z - hz - .3, x, z + hz + .3, y);
      }
    }
    if (rnd() < .05) DT.hayCart(g, x0 + 4 + rnd() * (x1 - x0 - 8), z + (rnd() < .5 ? -1 : 1) * (hz - 1.1), Math.PI / 2);
    if (rnd() < .08) DT.stack(g, x0 + rnd() * (x1 - x0), z + (rnd() < .5 ? -1 : 1) * (hz - .3), 3);
  }
  // ---- side streets running north-south: stepping stones ----
  for (let i = -N + 1; i < N; i++) for (let j = -N; j < N; j++) {
    if (i === 0) continue;
    if (rnd() < .35) { const g = lv(Hc(i)), z = j * P + hw(j) + 2.5; for (const dx of [-1.5, 0, 1.5]) box(g, M.stone, i * P + dx, z, 1, .8, .3); }
  }

  // ---- the two main streets: statues, herms, benches, vendors, and bunting near the forum ----
  const statue = (g, x, z, ry) => {
    const s = bld(g, pick(['Statue of a magistrate', 'Statue of a benefactor', 'Statue of a victor', 'Herm']), 'Honours paid in public: citizens who paid for a building, won at the games, or served the city. Their names are cut in the base.', x, z, ry);
    if (rnd() < .3) { box(s, M.marble, 0, 0, .45, .45, 1.55); mk(s, G.sph, M.marble, 0, 1.75, 0, .22, .27, .22); return; }   // herm
    box(s, M.marble, 0, 0, 1.2, 1.2, .3); box(s, M.stone, 0, 0, .95, .95, 1.5, .3);
    const mat = rnd() < .5 ? M.bronze : M.marble;
    mk(s, G.cone, mat, 0, 1.8, 0, .42, 1.6, .36); mk(s, G.col, mat, 0, 3, 0, .24, .6, .2); mk(s, G.sph, mat, 0, 3.75, 0, .17, .2, .17);
    const arm = mk(s, G.col, mat, .26, 3.35, .1, .07, .65, .07); arm.rotation.x = -1.2;
  };
  const bench = (g, x, z, along) => {
    box(g, M.marble, x, z, along ? .5 : 2.2, along ? 2.2 : .5, .45);
    if (along) box(g, M.marble, x + Math.sign(x) * .22, z, .1, 2.2, .9); else box(g, M.marble, x, z + Math.sign(z) * .22, 2.2, .1, .9);
  };
  const stall = (g, x, z, ry) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    box(s, M.wood, 0, 0, 2.2, 1, .95); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(s, M.wood, sx * 1.05, sz * .45, .08, .08, 2.2);
    const aw = mk(s, G.box, pick([M.awning, M.awning2, M.cloth]), 0, 2.2, 0, 2.6, .05, 1.6); aw.rotation.x = .15;
    for (let k = 0; k < 4; k++) mk(s, G.sph, pick([M.fruit, M.green, M.amphora, M.ochre, M.red]), -.75 + k * .5, 1.05, 0, .2, .15, .2);
    marker(s, 0, -1, { kind: 'work', job: 'vendor' }, 0, 0);
    marker(s, 0, 2.2, { kind: 'crowd', r: 1.6, n: 2 });
  };
  for (let k = -N; k < N; k++) {
    const t = (k + .5) * P; if (Math.abs(t) < P + 6) continue;
    const s = k % 2 ? 1 : -1;
    // main street running north-south (x = 0)
    const gz = lv(Hc(0));
    statue(gz, s * 3.6, t, s > 0 ? -Math.PI / 2 : Math.PI / 2); bench(gz, -s * 3.6, t + 3, true);
    if (rnd() < .5) stall(gz, -s * 3.2, t - 5, -s * Math.PI / 2);
    // main street running east-west (z = 0)
    const gx = lv(Hc(k));
    statue(gx, t, -s * 3.6, s > 0 ? 0 : Math.PI); bench(gx, t + 3, s * 3.6, false);
    if (rnd() < .5) stall(gx, t - 5, s * 3.2, s > 0 ? Math.PI : 0);
  }
  for (const t of [P + 9, P + 16, 2 * P + 9]) for (const sg of [-1, 1]) {
    const flags = (g, ax, az, bx, bz, y) => {
      const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), n = Math.floor(L / .55);
      mk(g, G.box, M.dark, (ax + bx) / 2, y, (az + bz) / 2, .02, .02, L, ry);
      for (let q = 1; q < n; q++) { const f = q / n, sag = 0; mk(g, G.box, [M.red, M.gold, M.white, M.blue][q % 4], ax + (bx - ax) * f, y - sag - .42, az + (bz - az) * f, .03, .42, .3, ry); }
    };
    const z = sg * t, gz = lv(Hc(0));
    for (const s of [-1, 1]) box(gz, M.wood, s * 4.7, z, .14, .14, 6.4);
    flags(gz, -4.7, z, 4.7, z, 6.2);
    const x = sg * t, gx = lv(Hc(Math.floor(x / P)));
    for (const s of [-1, 1]) box(gx, M.wood, x, s * 4.7, .14, .14, 6.4);
    flags(gx, x, -4.7, x, 4.7, 6.2);
  }
}
