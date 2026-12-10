// workers.js: people at work and animals in the wild. Buildings drop markers; this file brings them to life
// with the same instanced figures the army uses:
//   work      { job: smith | striker | bellows | grind | wright | logger | sawyer | carry | gut | mend | stir | sell | angler | master }
//   boat      a small boat moored or drawn up on a beach        fishboats { n, r }: boats that row out and cast nets
//   hunt      { r }: hunters, hounds and a deer herd            theatre   { rows, a0, a1, stage }: audience, actors, chorus
//   bulls     { len }: a bull charging up and down a court while acrobats vault over it (Knossos)
//   arena     { a, b }: the beast hunt (venatio) round the amphitheatre's sand: lions, a bear, a bull and their hunters
import { rnd, pick } from './kit.js';
import { Figures, drawMan, mkFig } from './army.js';
import { LOOKS } from './units.js';
import { makeShip } from './buildings/harbor.js';

const WOOD = 0x6e4e30, IRON = 0x55575c, HIDE = 0x8a5a32;
const LK = {
  smith: { tunic: [0x6b5a48, 0x7a6a58], armour: 0x4a3222 },
  worker: { tunic: [0x8a6a42, 0x7b8a4a, 0xc79a4a, 0x9c4a2f, 0xb8a888] },
  fisher: { tunic: [0xd8c9a0, 0x5c6f8f, 0xe9dfc7, 0x8a9aa8], helmet: 'cap', capColor: 0xd8c27a },
  hunter: { tunic: 0x5f6e3c, helmet: 'cap', capColor: 0x3f4a2a, cloak: 0x6b4a2e, spear: 2.2 },
  archer: { tunic: 0x5f6e3c, helmet: 'cap', capColor: 0x3f4a2a, bow: true, quiver: true },
  master: { tunic: 0x2d4f7a, cloak: 0x9c3324, staff: true, helmet: 'cap', capColor: 0x2a2420 },
  actor: { tunic: [0xd8a940, 0x9c3324, 0x2d4f7a, 0xf6f3ec] },
  leaper: { tunic: [0xd8a940, 0x2d4f7a, 0xa3301f] },
  bestiarius: { tunic: [0xa3322a, 0xd8c9a0], helmet: 'cap', capColor: 0x8a6a42, spear: 2.4, shield: 'small', shieldColor: 0x7a5a32 },
};
const JOB_LOOK = { smith: 'smith', striker: 'smith', grind: 'smith', gut: 'fisher', mend: 'fisher', stir: 'fisher', sell: 'fisher', angler: 'fisher', master: 'master' };
// four-legged animals from boxes: s = size, by = belly height, leg = leg length
const BEAST = {
  deer: { s: .85, body: [.4, .48, 1.25], by: .95, neck: [.16, .62, .22], head: [.17, .2, .42], leg: .95, tail: 0xf0ece0 },
  dog: { s: .6, body: [.34, .38, 1.05], by: .7, neck: [.17, .32, .2], head: [.2, .2, .42], leg: .7, tail: null },
  bull: { s: 1.3, body: [.7, .66, 1.55], by: .78, neck: [.46, .42, .34], head: [.36, .34, .5], leg: .8, tail: null },
  lion: { s: 1.05, body: [.48, .5, 1.35], by: .7, neck: [.5, .55, .4], head: [.34, .34, .42], leg: .72, tail: null, mane: 0x7a4a20 },
  bear: { s: 1.15, body: [.66, .72, 1.25], by: .55, neck: [.44, .42, .32], head: [.36, .34, .44], leg: .58, tail: null },
};
function drawBeast(F, B, c, x, y, z, ry, ph, amp, antlers) {
  const s = B.s, by = B.by * s, bh = B.body[1] * s, bl = B.body[2] * s, bob = Math.abs(Math.sin(ph)) * amp * .12;
  F.put('box', c, x, y + bob, z, ry, 0, by, 0, B.body[0] * s, bh, bl);
  const ny = by + bh * .55, nz = bl * .42;
  F.put('box', c, x, y + bob, z, ry, 0, ny, nz, B.neck[0] * s, B.neck[1] * s, B.neck[2] * s, .45);
  const hy = ny + B.neck[1] * s * .85, hz = nz + B.neck[1] * s * .42;
  F.put('box', c, x, y + bob, z, ry, 0, hy, hz + B.head[2] * s * .2, B.head[0] * s, B.head[1] * s, B.head[2] * s, .25);
  if (B.mane) F.put('box', B.mane, x, y + bob, z, ry, 0, ny - .05, nz - .05, B.neck[0] * s * 1.25, B.neck[1] * s * 1.15, B.neck[2] * s * 1.3, .3);
  if (antlers === 'horns') for (const sd of [-1, 1]) F.put('pole', 0xe8e0cc, x, y + bob, z, ry, sd * .14, hy + B.head[1] * s * .8, hz + .1, 2.2, .5, 2.2, .7, sd * 1.05);
  else if (antlers) for (const sd of [-1, 1]) F.put('pole', 0xd8c8a8, x, y + bob, z, ry, sd * .06, hy + B.head[1] * s, hz, 1.3, .55, 1.3, -.3, sd * .55);
  if (B.tail) F.put('box', B.tail, x, y + bob, z, ry, 0, by + bh * .5, -bl / 2, .1, .14, .08, -.6);
  else F.put('pole', c, x, y + bob, z, ry, 0, by + bh * .8, -bl / 2, 2, .4, 2, -.9);
  const lx = B.body[0] * s * .32, lz = bl * .38;
  F.put('leg', c, x, y + bob, z, ry, -lx, by + .02, lz, 1, B.leg * s, 1, Math.sin(ph) * amp);
  F.put('leg', c, x, y + bob, z, ry, lx, by + .02, lz, 1, B.leg * s, 1, Math.sin(ph + 1.3) * amp);
  F.put('leg', c, x, y + bob, z, ry, -lx, by + .02, -lz, 1, B.leg * s, 1, Math.sin(ph + Math.PI) * amp);
  F.put('leg', c, x, y + bob, z, ry, lx, by + .02, -lz, 1, B.leg * s, 1, Math.sin(ph + Math.PI + 1.3) * amp);
}
// a tool in the right hand: handle of length len swung to angle a (0 = straight up, + = forward and down); head = [w, h, d]
function tool(F, x, y, z, ry, a, len, head, hc = IRON, oy = 1.05, rz = 0, thick = 1.4) {
  F.put('pole', WOOD, x, y, z, ry, .3, oy, .12, thick, len, thick, a, rz);
  if (!head) return;
  const ty = oy + Math.cos(a) * Math.cos(rz) * len, tz = .12 + Math.sin(a) * len, tx = .3 - Math.sin(rz) * Math.cos(a) * len;
  F.put('box', hc, x, y, z, ry, tx, ty - head[1] / 2, tz, head[0], head[1], head[2], a, rz);
}
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
// hammer stroke: slow lift, fast blow, short rest. Returns the handle angle; c = 0..1 through the cycle
const stroke = c => c < .62 ? lerp(1.35, -.55, c / .62) : c < .78 ? lerp(-.55, 1.45, (c - .62) / .16) : 1.45;
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export function createWork(scene, W, ground, markers, H = ground) {
  const F = new Figures(scene, 2600);
  const jobs = [], bits = [], boats = [], fleets = [], shots = [];
  const at = (m, dx, dz) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + dx * c + dz * s, m.z - dx * s + dz * c]; };
  const sea = (x, z) => H(x, z) < -1.5;
  function pickSpot(b) {
    for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * b.c.r, x = b.c.x + Math.cos(a) * r, z = b.c.z + Math.sin(a) * r; if (sea(x, z)) { b.tx = x; b.tz = z; return; } }
    b.tx = b.c.x; b.tz = b.c.z;
  }
  for (const m of markers) {
    if (m.kind === 'work') {
      const L = LK[JOB_LOOK[m.job] || 'worker'], j = { m, L, f: mkFig(L), ph: rnd() * 6, t: rnd() * 4, x: m.x, z: m.z, ry: m.ry };
      if (m.route) { j.pts = m.route.map(([dx, dz]) => at(m, dx, dz)); j.leg = 1; j.wait = 0; }
      jobs.push(j);
    } else if (m.kind === 'boat') {
      const b = makeShip('boat'); b.position.set(m.x, m.y, m.z); b.rotation.y = m.ry;
      if (m.beached) { b.rotation.z = .1; b.rotation.x = .06; }
      scene.add(b); boats.push({ g: b, m, ph: rnd() * 6 });
    } else if (m.kind === 'fishboats') {
      for (let i = 0; i < m.n; i++) {
        const g = makeShip('boat'); scene.add(g);
        const b = { g, c: m, ry: rnd() * 6, state: 'row', t: 0, men: [mkFig(LK.fisher), mkFig(LK.fisher)], ph: rnd() * 6 };
        pickSpot(b); b.x = b.tx; b.z = b.tz; b.state = 'cast'; b.t = rnd() * 10; pickSpot(b); fleets.push(b);
      }
    }
  }
  // ---- hunting parties ----
  const hunts = markers.filter(m => m.kind === 'hunt').map(m => {
    const land = (x, z) => H(x, z) > 3 && Math.hypot(x - m.x, z - m.z) < m.r;
    let hc = [m.x + 45, m.z]; for (let k = 0; k < 20; k++) { const a = rnd() * 6.28, x = m.x + Math.cos(a) * 45, z = m.z + Math.sin(a) * 45; if (land(x, z)) { hc = [x, z]; break; } }
    const hu = { m, land, hc, goal: [...hc], flee: 0, cool: 8, deer: [], men: [], dogs: [] };
    for (let i = 0; i < 7; i++) hu.deer.push({ x: hc[0] + (rnd() - .5) * 14, z: hc[1] + (rnd() - .5) * 14, tx: hc[0], tz: hc[1], ry: rnd() * 6, ph: rnd() * 6, wait: rnd() * 4, stag: i === 0 });
    for (let i = 0; i < 3; i++) { const L = i === 0 ? LK.archer : LK.hunter; hu.men.push({ L, f: mkFig(L), x: m.x + i * 2, z: m.z + 3, ry: 0, ph: rnd() * 6, lat: (i - 1) * 5 }); }
    for (let i = 0; i < 2; i++) hu.dogs.push({ x: m.x + i, z: m.z + 2, ry: 0, ph: rnd() * 6, c: i ? 0x3a3028 : 0x8a7560 });
    return hu;
  });
  // ---- theatre: audience on the tiers, actors on the stage, a chorus dancing in the orchestra ----
  const theatres = markers.filter(m => m.kind === 'theatre').map(m => {
    const T = { m, seats: [], actors: [], chorus: [] }, [sx, sz] = at(m, m.stage[0], m.stage[1]);
    for (const row of m.rows) {
      const n = Math.floor((m.a1 - m.a0) * row.r / .8);
      for (let i = 0; i < n; i++) {
        if (rnd() > .17) continue;
        const ph = m.a0 + (i + .5) / n * (m.a1 - m.a0), [x, z] = at(m, Math.sin(ph) * row.r, Math.cos(ph) * row.r);
        T.seats.push({ x, z, y: m.y + row.y - .42, ry: Math.atan2(sx - x, sz - z), f: mkFig(LOOKS.citizen), ph: rnd() * 6 });
      }
    }
    for (let i = 0; i < 3; i++) { const f = mkFig(LK.actor); f.skin = i === 1 ? 0xd8a940 : 0xf6f3ec; T.actors.push({ f, lx: -4 + i * 4, ph: rnd() * 6 }); }
    for (let i = 0; i < 12; i++) T.chorus.push({ f: mkFig(LK.actor), a: i / 12 * Math.PI * 2 });
    return T;
  });

  // ---- bull-leaping: the bull charges the length of the court; as it passes, an acrobat vaults its back ----
  const rings = markers.filter(m => m.kind === 'bulls').map(m => {
    const men = [0, 1, 2].map(i => { const f = mkFig(LK.leaper); f.skin = i === 1 ? 0x9c5a3a : 0xf0e4d4; return { f, x: 0, z: 0 }; });
    return { m, s: -m.len, dir: 1, rest: 1, ph: 0, leap: -1, men };
  });
  // ---- venatio: beasts lope round the arena, now and then charging; each has a hunter who backs away, dodges and thrusts ----
  const venat = markers.filter(m => m.kind === 'arena').map(m => ({ m, pairs: [
    ['lion', 0xc8964a, 0], ['lion', 0xb98a44, 1.6], ['bear', 0x4a3324, 3.2], ['bull', 0x3a2a20, 4.7],
  ].map(([k, c, th], i) => ({ B: BEAST[k], k, c, th, w: (i % 2 ? -1 : 1) * (k === 'bear' ? .2 : .26), ph: rnd() * 6, cyc: rnd() * 8, f: mkFig(LK.bestiarius), dodge: 0 })) }));
  function updateVenatio(V, dt, time) {
    const m = V.m, P = (th, rf) => [m.x + Math.cos(th) * m.a * rf, m.z + Math.sin(th) * m.b * rf];
    for (const b of V.pairs) {
      b.cyc = (b.cyc + dt) % 8;
      const charge = b.cyc > 6 ? Math.sin((b.cyc - 6) / 2 * Math.PI) : 0, sg = Math.sign(b.w);
      b.th += b.w * dt * (1 + charge * 1.6); b.ph += dt * (7 + charge * 7);
      const [x, z] = P(b.th, .8), ry = Math.atan2(-Math.sin(b.th) * m.a * sg, Math.cos(b.th) * m.b * sg);
      drawBeast(F, b.B, b.c, x, m.y, z, ry, b.ph, .55 + charge * .3, b.k === 'bull' ? 'horns' : false);
      // the hunter keeps ahead of his beast; when it charges and closes, he steps inside its path and thrusts
      const gap = .42 - charge * .3, close = charge > .6;
      b.dodge += ((close ? 1 : 0) - b.dodge) * Math.min(1, dt * 4);
      const [hx, hz] = P(b.th + sg * gap, .8 - b.dodge * .2);
      drawMan(F, LK.bestiarius, b.f, hx, m.y, hz, Math.atan2(x - hx, z - hz), { spear: close ? 'level' : 'up', bob: Math.abs(Math.sin(time * 6 + b.ph)) * .06 });
    }
  }

  function updateBulls(R, dt, time) {
    const m = R.m, L = m.len, sp = 7;
    if (R.rest > 0) { R.rest -= dt; if (R.rest <= 0) { R.dir *= -1; R.leap = -1; } }
    else { R.s += R.dir * sp * dt; if (Math.abs(R.s) >= L) { R.s = Math.sign(R.s) * L; R.rest = 3; } }
    const moving = R.rest <= 0;
    R.ph += dt * (moving ? 13 : 2);
    const [bx, bz] = at(m, 0, R.s), bry = (m.ry || 0) + (R.dir > 0 ? 0 : Math.PI) + (moving ? 0 : Math.sin(time * 1.5) * .3);
    drawBeast(F, BEAST.bull, 0x4a3426, bx, m.y, bz, bry, R.ph, moving ? .75 : .15, 'horns');
    // the leaper waits mid-court facing the bull, grabs the horns as it arrives and goes over its back
    const head = R.s + R.dir * 1.4;
    if (moving && R.leap < 0 && R.dir * (0 - head) < 1.2 && R.dir * (0 - head) > 0) R.leap = 0;
    let ly = 0, lz = 0;
    if (R.leap >= 0 && R.leap < 1) { R.leap += dt / .95; const t = Math.min(1, R.leap); ly = Math.sin(t * Math.PI) * 3.1; lz = R.dir * t * 1.6; }
    else if (R.leap >= 1) lz = R.dir * 1.6 * Math.max(0, 1 - (R.rest > 0 ? 3 - R.rest : 0) / 3);
    const face = (m.ry || 0) + (R.dir > 0 ? Math.PI : 0);
    const [x0, z0] = at(m, 0, lz);
    drawMan(F, LK.leaper, R.men[0].f, x0, m.y + ly, z0, face + (ly > .3 ? Math.PI * 2 * Math.min(1, R.leap) : 0), { spear: 'none', bob: ly > .3 ? 0 : Math.abs(Math.sin(time * 4)) * .05 });
    // a catcher waits behind the bull, a third acrobat taunts it from the side
    const [x1, z1] = at(m, 1.6, R.dir * 6); drawMan(F, LK.leaper, R.men[1].f, x1, m.y, z1, face, { spear: 'none', bob: Math.abs(Math.sin(time * 3)) * .05 });
    const [x2, z2] = at(m, -3.5, R.s * .5); drawMan(F, LK.leaper, R.men[2].f, x2, m.y, z2, Math.atan2(bx - x2, bz - z2), { spear: 'none', bob: Math.abs(Math.sin(time * 5)) * .08 });
  }

  function hammer(j, time, per, len, head, hc, sparks) {
    const c = ((j.t + j.ph) / per) % 1, a = stroke(c);
    if (j.lastC !== undefined && j.lastC < .78 && c >= .78) {
      const [ax, az] = at(j.m, .3, .95);
      for (let k = 0; k < (sparks ? 7 : 2); k++) bits.push({ x: ax, y: j.m.y + .95, z: az, vx: (rnd() - .5) * 3, vy: 1 + rnd() * 2.5, vz: (rnd() - .5) * 3, t: 0, c: sparks ? 0xffb030 : 0xc8a878 });
    }
    j.lastC = c;
    tool(F, j.m.x, j.m.y, j.m.z, j.m.ry, a, len, head, hc);
    return Math.max(0, (a - .5)) * .05;
  }
  function updateJob(j, dt, time) {
    const m = j.m; j.t += dt;
    let x = m.x, z = m.z, y = m.y, ry = m.ry, bob = 0, sit = 0;
    switch (m.job) {
      case 'smith': bob = hammer(j, time, .95, .55, [.12, .12, .28], IRON, m.sparks); break;
      case 'striker': { const c = ((j.t + j.ph) / 1.9) % 1; tool(F, x, y, z, ry, stroke(c), .95, [.22, .22, .4], IRON); break; }
      case 'wright': bob = hammer(j, time, 1.15, .38, [.08, .08, .18], IRON, false); break;
      case 'bellows': bob = Math.abs(Math.sin(j.t * 3)) * .14; tool(F, x, y, z, ry, 1.2 + Math.sin(j.t * 3) * .3, .5, null); break;
      case 'grind': sit = .45; tool(F, x, y - sit, z, ry, 1.25 + Math.sin(j.t * 5) * .08, .7, [.04, .03, .5], 0xc0c4c8); break;
      case 'logger': {
        const c = ((j.t + j.ph) / 1.7) % 1, a = stroke(c);
        if (j.lastC !== undefined && j.lastC < .78 && c >= .78) { const [ax, az] = at(m, -.2, 1.1); for (let k = 0; k < 4; k++) bits.push({ x: ax, y: y + 1, z: az, vx: (rnd() - .5) * 3, vy: 1 + rnd() * 2, vz: (rnd() - .5) * 3, t: 0, c: 0xd8b880 }); }
        j.lastC = c; tool(F, x, y, z, ry, a, .9, [.06, .3, .22], IRON, 1.05, .45); break;
      }
      case 'sawyer': {
        const s = Math.sin(j.t * 4.2) * .42; bob = (m.top ? s : -s) * .06;
        if (m.top) F.put('box', 0xb0b4b8, x, y + 1.6 + s - 1.3, z, ry, 0, -1.1, -.6, .05, 2.4, .3);
        tool(F, x, y, z, ry, m.top ? 1.1 : -.2, .4, null); break;
      }
      case 'gut': bob = .03; tool(F, x, y, z, ry, 1.25 + Math.sin(j.t * 8 + j.ph) * .25, .3, [.03, .03, .14], 0xc0c4c8); break;
      case 'mend': sit = .45; tool(F, x, y - sit, z, ry, 1.1 + Math.sin(j.t * 3 + j.ph) * .2, .25, null); break;
      case 'stir': { const a = .85 + Math.sin(j.t * 1.6) * .12, rz = Math.sin(j.t * 1.6 + 1) * .3; tool(F, x, y, z, ry, a, 2.2, null, IRON, 1.05, rz, 1.8); break; }
      case 'sell': bob = Math.abs(Math.sin(j.t * 1.3)) * .03; if (Math.sin(j.t * .7 + j.ph) > .85) tool(F, x, y, z, ry, -.3 + Math.sin(j.t * 8) * .2, .2, null); break;
      case 'angler': {
        const jerk = Math.max(0, Math.sin(j.t * .9 + j.ph) - .92) * 6, a = .95 - jerk * .3, len = 3.4;
        tool(F, x, y, z, ry, a, len, null, IRON, 1.05, 0, 1.2);
        const [tx, tz] = at(m, .3, .12 + Math.sin(a) * len), ty = y + 1.05 + Math.cos(a) * len;
        F.put('pole', 0xe8e0d0, tx, ty, tz, 0, 0, 0, 0, .25, ty + .1, .25, Math.PI);
        break;
      }
      case 'carry': case 'master': {
        const tgt = j.pts[j.leg], dx = tgt[0] - j.x, dz = tgt[1] - j.z, d = Math.hypot(dx, dz);
        if (j.wait > 0) j.wait -= dt;
        else if (d < .3) { j.wait = m.job === 'master' ? 3 + rnd() * 3 : 1.5; j.leg = (j.leg + 1) % j.pts.length; }
        else { const v = Math.min(d, (m.job === 'master' ? 1.2 : 1.05) * dt); j.x += dx / d * v; j.z += dz / d * v; j.ry = turn(j.ry, Math.atan2(dx, dz), dt * 5); }
        x = j.x; z = j.z; ry = j.ry; y = Math.max(ground(x, z), m.floor ?? -1e9);
        if (j.wait <= 0) bob = Math.abs(Math.sin(j.t * 7)) * .06;
        if (m.load === 'log') F.put('pole', WOOD, x, y + bob, z, ry, .22, 1.45, -1.3, 7, 2.8, 7, Math.PI / 2);
        else if (m.load === 'basket') F.put('box', 0xb59b5d, x, y + bob, z, ry, 0, 1.52, 0, .55, .32, .55);
        break;
      }
    }
    drawMan(F, j.L, j.f, x, y - sit, z, ry, { bob, spear: 'none' });
  }

  function updateFleet(b, dt, time) {
    b.t += dt;
    if (b.state === 'row') {
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
      if (d < 1.5) { b.state = 'cast'; b.t = 0; }
      else { const v = Math.min(d, 1.7 * dt); b.x += dx / d * v; b.z += dz / d * v; b.ry = turn(b.ry, Math.atan2(-dz, dx), dt * .8); }
    } else if (b.t > 16) { b.state = 'row'; pickSpot(b); }
    const c = Math.cos(b.ry), s = Math.sin(b.ry), y = Math.sin(time * 1.1 + b.ph) * .1;
    b.g.position.set(b.x, y, b.z); b.g.rotation.y = b.ry; b.g.rotation.z = Math.sin(time * .9 + b.ph) * .04;
    const P = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
    // the caster stands amidships facing the side; the rower sits aft
    const [x1, z1] = P(.6, .2), casting = b.state === 'cast', ct = b.t;
    const arm = casting && ct < 1.6 ? lerp(-.6, 1.3, (ct - .6) / .5) : 1.1;
    drawMan(F, LK.fisher, b.men[0], x1, y + .35, z1, b.ry, { spear: 'none' });
    tool(F, x1, y + .35, z1, b.ry, arm, .1, null);
    const [x2, z2] = P(-1.8, 0); drawMan(F, LK.fisher, b.men[1], x2, y - .1, z2, b.ry + Math.PI / 2, { spear: 'none', bob: b.state === 'row' ? Math.abs(Math.sin(time * 2.4)) * .1 : 0 });
    if (casting && ct > 1) {
      const k = ct < 2.6 ? (ct - 1) / 1.6 : ct < 12 ? 1 : Math.max(0, 1 - (ct - 12) / 3.5), [nx, nz] = P(.6, 1.2 + 2.6 * k);
      F.put('disc', 0xc8b890, nx, ct < 2.6 ? .6 * (1 - k) + .05 : .05, nz, b.ry, 0, 0, 0, .3 + 2.3 * k, .3 + 2.3 * k, .04, Math.PI / 2);
    }
  }

  function updateHunt(hu, dt, time) {
    const m = hu.m, lead = hu.men[0];
    // the herd drifts while grazing, and bolts when the hunters strike
    if (hu.flee > 0) hu.flee -= dt;
    else if (rnd() < dt * .05) { for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, r = rnd() * m.r * .7, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r; if (hu.land(x, z)) { hu.goal = [x, z]; break; } } }
    const gx = hu.goal[0] - hu.hc[0], gz = hu.goal[1] - hu.hc[1], gd = Math.hypot(gx, gz), hv = hu.flee > 0 ? 7 : .35;
    if (gd > .5) { hu.hc[0] += gx / gd * Math.min(gd, hv * dt); hu.hc[1] += gz / gd * Math.min(gd, hv * dt); }
    for (const d of hu.deer) {
      let moving = false, sp = .5;
      if (hu.flee > 0) { d.tx = hu.hc[0] + Math.sin(d.ph * 3) * 6; d.tz = hu.hc[1] + Math.cos(d.ph * 3) * 6; sp = 7.5; d.wait = 0; }
      if (d.wait > 0) d.wait -= dt;
      else {
        const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz);
        if (dd < .4) { d.wait = 2 + rnd() * 6; d.tx = hu.hc[0] + (rnd() - .5) * 22; d.tz = hu.hc[1] + (rnd() - .5) * 22; }
        else { const v = Math.min(dd, sp * dt); d.x += dx / dd * v; d.z += dz / dd * v; d.ry = turn(d.ry, Math.atan2(dx, dz), dt * 6); moving = true; }
      }
      d.ph += dt * (sp > 2 ? 13 : 5) * (moving ? 1 : 0);
      drawBeast(F, BEAST.deer, 0x8a5a32, d.x, ground(d.x, d.z), d.z, d.ry, d.ph, moving ? (sp > 2 ? .7 : .3) : 0, d.stag);
    }
    // hunters stalk to 24 m of the herd, downwind, then throw and shoot
    const hx = lead.x - hu.hc[0], hz = lead.z - hu.hc[1], hd = Math.hypot(hx, hz) || 1, ux = hx / hd, uz = hz / hd;
    hu.cool -= dt;
    if (hu.cool < 0 && hd < 27 && hu.flee <= 0) {
      for (const man of hu.men) { const d = pick(hu.deer); shots.push({ x0: man.x, y0: ground(man.x, man.z) + 1.5, z0: man.z, x1: d.x + (rnd() - .5) * 3, z1: d.z + (rnd() - .5) * 3, t: 0, T: man.L.bow ? .9 : 1.2, peak: man.L.bow ? 3 : 2.2 }); }
      hu.flee = 4.5; hu.cool = 14 + rnd() * 8;
      let gx2 = hu.hc[0] - ux * 50, gz2 = hu.hc[1] - uz * 50;
      if (!hu.land(gx2, gz2)) { gx2 = m.x + (rnd() - .5) * m.r; gz2 = m.z + (rnd() - .5) * m.r; if (!hu.land(gx2, gz2)) [gx2, gz2] = [m.x, m.z]; }
      hu.goal = [gx2, gz2];
    }
    hu.men.forEach((man, i) => {
      const px = -uz, pz = ux, tx = hu.hc[0] + ux * 23 + px * man.lat, tz = hu.hc[1] + uz * 23 + pz * man.lat;
      const dx = tx - man.x, dz = tz - man.z, d = Math.hypot(dx, dz), v = hu.flee > 0 ? 2.8 : d > 10 ? 1.6 : .7, moving = d > .6;
      if (moving) { const s = Math.min(d, v * dt); man.x += dx / d * s; man.z += dz / d * s; }
      man.ry = turn(man.ry, moving && d > 3 ? Math.atan2(dx, dz) : Math.atan2(hu.hc[0] - man.x, hu.hc[1] - man.z), dt * 4);
      const stalk = !moving || hu.flee > 0 ? 0 : d < 10 ? .25 : 0;
      drawMan(F, man.L, man.f, man.x, ground(man.x, man.z) - stalk, man.z, man.ry, { spear: man.L.spear ? (hu.cool > 12 ? 'level' : 'up') : 'none', bob: moving ? Math.abs(Math.sin(time * (v > 2 ? 11 : 7) + man.ph)) * .06 : 0 });
    });
    hu.dogs.forEach((dg, i) => {
      const tx = hu.flee > 0 ? hu.hc[0] + ux * 6 + i * 3 : lead.x + Math.sin(time * .5 + i * 2) * 4, tz = hu.flee > 0 ? hu.hc[1] + uz * 6 : lead.z + Math.cos(time * .5 + i * 2) * 4;
      const dx = tx - dg.x, dz = tz - dg.z, d = Math.hypot(dx, dz), v = hu.flee > 0 ? 7 : d > 6 ? 3 : 1.2, moving = d > .5;
      if (moving) { const s = Math.min(d, v * dt); dg.x += dx / d * s; dg.z += dz / d * s; dg.ry = turn(dg.ry, Math.atan2(dx, dz), dt * 6); dg.ph += dt * (v > 2 ? 14 : 7); }
      drawBeast(F, BEAST.dog, dg.c, dg.x, ground(dg.x, dg.z), dg.z, dg.ry, dg.ph, moving ? (v > 2 ? .7 : .35) : 0, false);
    });
  }

  function updateTheatre(T, time) {
    const m = T.m;
    for (const s of T.seats) drawMan(F, LOOKS.citizen, s.f, s.x, s.y, s.z, s.ry, { bob: Math.max(0, Math.sin(time * .4 + s.ph) - .9) * .3 });
    const [sx, sz] = at(m, m.stage[0], m.stage[1]), face = Math.atan2(m.x - sx, m.z - sz);
    T.actors.forEach((a, i) => {
      const [x, z] = at(m, a.lx + Math.sin(time * .3 + a.ph) * 1.2, m.stage[1] + .4);
      drawMan(F, LK.actor, a.f, x, m.y + m.stage[2], z, face + Math.sin(time * .5 + a.ph) * .6, { spear: 'none', bob: Math.abs(Math.sin(time * 2 + a.ph)) * .05 });
      tool(F, x, m.y + m.stage[2], z, face, -.4 + Math.sin(time * 1.5 + a.ph) * .5, .15, null);
    });
    T.chorus.forEach(c => {
      const a = c.a + time * .12, [x, z] = at(m, Math.sin(a) * 5.5, Math.cos(a) * 5.5);
      drawMan(F, LK.actor, c.f, x, m.y + .12, z, a + Math.PI / 2 + (m.ry || 0), { spear: 'none', bob: Math.abs(Math.sin(time * 3 + c.a)) * .08 });
    });
  }

  return function update(dt, time) {
    F.begin();
    for (const j of jobs) updateJob(j, dt, time);
    for (const b of boats) if (!b.m.beached) b.g.position.y = b.m.y + Math.sin(time * 1.2 + b.ph) * .08;
    for (const b of fleets) updateFleet(b, dt, time);
    for (const hu of hunts) updateHunt(hu, dt, time);
    for (const T of theatres) updateTheatre(T, time);
    for (const R of rings) updateBulls(R, dt, time);
    for (const V of venat) updateVenatio(V, dt, time);
    for (let i = bits.length - 1; i >= 0; i--) {
      const s = bits[i]; s.t += dt; if (s.t > .6) { bits.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 9.8 * dt;
      F.put('stone', s.c, s.x, s.y, s.z, 0, 0, 0, 0, .45, .45, .45);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt / s.T; if (s.t > 1.6) { shots.splice(i, 1); continue; }
      const t = Math.min(1, s.t), x = s.x0 + (s.x1 - s.x0) * t, z = s.z0 + (s.z1 - s.z0) * t, y = s.y0 + (ground(x, z) + .3 - s.y0) * t + s.peak * 4 * t * (1 - t);
      const vh = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), vy = s.peak * 4 * (1 - 2 * t) - s.y0 * .1;
      F.put('bolt', 0x5a4530, x, y, z, Math.atan2(s.x1 - s.x0, s.z1 - s.z0), 0, 0, 0, 1, 1, 1.4, -Math.atan2(vy, vh));
    }
    F.end();
  };
}
