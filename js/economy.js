// economy.js: the island's gold, made visible.
//   goldStore: the strongbox at the mine where the convoy loads     mintDock: the mint yard where it unloads
//   pay { n, look, amount, clerk, what }: a queue at a pay table. amount < 0 is paid out of the treasury, > 0 is taken in.
// A guarded ox-cart carries ingots from the mine along the Mine, Epidaurus and West roads into Atlantis and up to the mint.
// The money itself is kept by society.js: the convoy, the pay table and the customs house pay into and out of its treasury.
import { rnd, pick } from './kit.js';
import { Figures, drawMan, mkFig } from './army.js';
import { BEAST, LK, drawBeast, lookOf, turn } from './workers.js';

const WOOD = 0x6e4e30, DARK = 0x4a3422, IRON = 0x55575c, GOLD = 0xe0b040, CHEST = 0x5a3a22;
const OXEN = [0xd8d0c0, 0x8a6a48, 0xb8a080];
const fmt = n => Math.round(n).toLocaleString('en-US');

export function createEconomy(scene, W, ground, markers, S) {
  const F = new Figures(scene, 900), movers = [], bits = [];
  const T = { last: 'The treasury is sealed and counted.' };
  const note = (amt, what) => {                                     // amounts here are in denarii; society keeps asses (16 to the denarius)
    const a = Math.abs(amt) * 16, k = /dues/.test(what) ? 'harbour dues (portorium)' : /legion|pay/.test(what) ? 'pay of the legion' : what;
    if (amt > 0) S.earn('atlantis', a, k); else S.spend('atlantis', a, k);
    T.last = `${amt > 0 ? '+' : '−'}${S.fmt(a, true)} ${what}`;
  };
  const at = (m, dx, dz) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + dx * c + dz * s, m.z - dx * s + dz * c]; };
  const of = k => markers.filter(m => m.kind === k);

  // ---- the gold convoy ----
  const road = n => (W._roads || []).find(r => r.name === n);
  const nearest = (p, x, z) => { let bi = 0, bd = 1e9; p.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const store = of('goldStore')[0], dock = of('mintDock')[0], R1 = road('Mine road'), R2 = road('Epidaurus road'), R3 = road('West road');
  let convoy = null;
  if (store && dock && R1 && R2 && R3) {
    const mine = R1.slice().reverse(), j = nearest(R2, ...mine[mine.length - 1]), epi = R2.slice(0, j + 1).reverse(), west = R3.slice().reverse();
    const raw = [[store.x, store.z], ...mine, ...epi, [-380, 330], ...west, [-228, 0], [-176, 0], [0, 0], [0, -32], [16, -32], [dock.x, dock.z]];
    const path = [raw[0]];
    for (const p of raw) if (Math.hypot(p[0] - path[path.length - 1][0], p[1] - path[path.length - 1][1]) > 1.5) path.push(p);
    const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const P = { name: 'Gold convoy', kind: 'convoy', x: store.x, z: store.z, y: store.y, r: 4, dist: 60, lift: 9, near: 700,
      desc: 'Ingots of gold and silver from the mine, on an ox-cart under a guard of four legionaries. The mint turns them into aurei and denarii for the treasury.' };
    movers.push(P);
    convoy = { path, len, L: len[len.length - 1], d: 0, dir: 1, wait: 12, full: true, ph: 0, ry: 0, P,
      ox: [pick(OXEN), pick(OXEN)], driver: mkFig(LK.groom), guard: lookOf('legionaries'), men: [0, 1, 2, 3].map(k => mkFig(lookOf('legionaries'), k)) };
  }
  const posAt = (c, d) => {
    d = Math.max(0, Math.min(c.L, d)); let i = 1; while (i < c.len.length - 1 && c.len[i] < d) i++;
    const t = (d - c.len[i - 1]) / (c.len[i] - c.len[i - 1] || 1), [ax, az] = c.path[i - 1], [bx, bz] = c.path[i];
    return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az)];
  };
  function updateConvoy(c, dt, time) {
    let moving = false;
    if (c.wait > 0) {
      c.wait -= dt;
      if (c.wait <= 0) { c.dir = c.d > c.L / 2 ? -1 : 1; c.full = c.dir > 0; }
    } else {
      c.d += c.dir * dt * 2.6; moving = true;
      if (c.d >= c.L) { c.d = c.L; c.wait = 20; c.full = false; note(2500, 'gold from the mine, struck into coin at the mint'); }
      if (c.d <= 0) { c.d = 0; c.wait = 20; c.full = true; }
    }
    const [x, z, a] = posAt(c, c.d), want = c.dir > 0 ? a : a + Math.PI;
    c.ry = moving ? turn(c.ry, want, dt * 3) : c.ry; c.ph += moving ? dt * 5 : 0;
    const ry = c.ry, cs = Math.cos(ry), sn = Math.sin(ry), Q = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs], y = ground(x, z);
    // two oxen under a yoke, a pole back to the cart
    for (const [k, s] of [[0, -.7], [1, .7]]) { const [ox, oz] = Q(s, 3.4); drawBeast(F, BEAST.bull, c.ox[k], ox, ground(ox, oz), oz, ry, c.ph + k * .6, moving ? .3 : 0, 'horns'); }
    F.put('box', WOOD, x, y, z, ry, 0, 1.25, 4.3, 2.3, .14, .16);
    F.put('box', WOOD, x, y, z, ry, 0, .78, 2.2, .12, .12, 3.6);
    // the cart: bed, side boards, four solid wheels
    F.put('box', WOOD, x, y, z, ry, 0, .75, -.5, 1.7, .22, 2.8);
    for (const s of [-1, 1]) F.put('box', DARK, x, y, z, ry, s * .82, .97, -.5, .08, .42, 2.8);
    F.put('box', DARK, x, y, z, ry, 0, .97, -1.86, 1.64, .42, .08);
    for (const s of [-1, 1]) for (const wz of [.35, -1.35]) F.put('disc', DARK, x, y, z, ry, s * .98, .52, wz, .52, .52, .12, c.ph * .8, 0, Math.PI / 2);
    // the load: iron-bound chests and a stack of ingots, or nothing on the way back
    if (c.full) {
      for (const [lx, lz] of [[-.4, .3], [.4, .3], [-.4, -1.1], [.4, -1.1]]) { F.put('box', CHEST, x, y, z, ry, lx, .86, lz, .7, .5, .9); F.put('box', IRON, x, y, z, ry, lx, 1.3, lz, .74, .06, .94); }
      for (let i = 0; i < 6; i++) F.put('box', GOLD, x, y, z, ry, -.2 + (i % 3) * .2, 1.36 + (i > 2 ? .1 : 0), -.4, .16, .09, .36);
    }
    // the driver with his goad, and four guards, two ahead and two behind
    const [dx, dz] = Q(-1.5, 3.2);
    drawMan(F, LK.groom, c.driver, dx, ground(dx, dz), dz, ry, { spear: 'none', bob: moving ? Math.abs(Math.sin(c.ph * 1.3)) * .05 : 0 });
    F.put('pole', WOOD, dx, ground(dx, dz), dz, ry, .3, 1.05, .1, 1.4, 1.8, 1.4, .7);
    c.men.forEach((f, k) => {
      const lz = k < 2 ? 8 : -5, lx = (k % 2 ? 1 : -1) * 1.3, [gx, gz] = Q(lx, lz);
      drawMan(F, c.guard, f, gx, ground(gx, gz), gz, moving ? ry : ry + (k % 2 ? 1 : -1) * .8, { spear: 'up', bob: moving ? Math.abs(Math.sin(c.ph * 1.3 + k)) * .06 : 0 });
    });
    c.P.x = x; c.P.z = z; c.P.y = y;
  }

  // ---- pay tables: the legion's stipendium, harbour dues ----
  const queues = of('pay').map(m => {
    const n = m.n || 7, gap = 1.25, slot = k => at(m, 0, k * gap), L = lookOf(m.look || 'citizen');
    const men = Array.from({ length: n }, (_, k) => { const [x, z] = slot(k); return { f: mkFig(L, k), x, z, ry: (m.ry || 0) + Math.PI, slot: k < n - 1 ? k : -1, t: 0, ph: rnd() * 6, way: k < n - 1 ? null : [at(m, 2.6, (n - 1) * gap + 2.5), at(m, 0, (n - 1) * gap + 2.5)], wi: 0 }; });
    const [kx, kz] = at(m, 0, -1.7);
    return { m, n, gap, slot, L, men, clerk: { f: mkFig(lookOf(m.clerk || 'master')), L: lookOf(m.clerk || 'master'), x: kx, z: kz } };
  });
  function updateQueue(q, dt, time) {
    const m = q.m, taken = new Set(q.men.filter(p => p.slot >= 0).map(p => p.slot));
    for (const p of q.men) {
      let tx, tz, sp = 1.1;
      if (p.slot >= 0) {
        if (p.slot > 0 && !taken.has(p.slot - 1)) { taken.delete(p.slot); p.slot--; taken.add(p.slot); }
        [tx, tz] = q.slot(p.slot);
      } else { [tx, tz] = p.way[p.wi]; sp = 1.4; }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), walking = d > .08;
      if (walking) { const v = Math.min(d, sp * dt); p.x += dx / d * v; p.z += dz / d * v; p.ry = turn(p.ry, Math.atan2(dx, dz), dt * 6); p.ph += dt * 8; }
      else if (p.slot >= 0) {
        p.ry = turn(p.ry, (m.ry || 0) + Math.PI, dt * 4);
        if (p.slot === 0) {
          p.t += dt;
          if (p.t > 3.5) {                                            // paid (or paid in): coins change hands, he walks round to the back
            p.t = 0; note(m.amount || -6, m.what || (m.amount > 0 ? 'harbour dues' : 'pay'));
            const [cx, cz] = at(m, 0, -.6); for (let i = 0; i < 6; i++) bits.push({ x: cx, y: m.y + 1.05, z: cz, vx: (p.x - cx) * .8 * (m.amount > 0 ? -1 : 1) + (rnd() - .5) * .4, vy: 1.4 + rnd(), vz: (p.z - cz) * .8 * (m.amount > 0 ? -1 : 1) + (rnd() - .5) * .4, t: 0 });
            if (m.amount > 0) for (const b of bits.slice(-6)) { b.x = p.x; b.z = p.z; }
            taken.delete(0); p.slot = -1; p.wi = 0;
            const side = rnd() < .5 ? -2.6 : 2.6, back = (q.n - 1) * q.gap + 2.5;
            p.way = [at(m, side, 0), at(m, side, back), at(m, 0, back)];
          }
        }
      } else if (++p.wi >= p.way.length) {                              // back in line at the first free place from the back
        let s = 0; for (const o of q.men) if (o.slot >= 0) s = Math.max(s, o.slot + 1);
        p.slot = Math.min(s, q.n - 1); taken.add(p.slot);
      }
      drawMan(F, q.L, p.f, p.x, ground(p.x, p.z), p.z, p.ry, { spear: walking ? 'up' : 'half', bob: walking ? Math.abs(Math.sin(p.ph)) * .06 : 0 });
    }
    const c = q.clerk, busy = q.men.some(p => p.slot === 0 && p.t > 0);
    drawMan(F, c.L, c.f, c.x, ground(c.x, c.z), c.z, m.ry || 0, { spear: 'none', bob: busy ? Math.abs(Math.sin(time * 6)) * .04 : 0 });
  }

  function update(dt, time) {
    F.begin();
    if (convoy) updateConvoy(convoy, dt, time);
    for (const q of queues) updateQueue(q, dt, time);
    for (let i = bits.length - 1; i >= 0; i--) { const s = bits[i]; s.t += dt; if (s.t > .9) { bits.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 5 * dt; F.put('stone', GOLD, s.x, s.y, s.z, 0, 0, 0, 0, 1.1, .5, 1.1); }
    F.end();
  }
  update.movers = movers; update.treasury = T; update.fmt = fmt;
  return update;
}
