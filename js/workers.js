// workers.js: people at work and animals in the wild. Buildings drop markers; this file brings them to life
// with the same instanced figures the army uses:
//   work      { job: smith | striker | bellows | grind | wright | logger | sawyer | carry | gut | mend | stir | sell | angler | master }
//   boat      a small boat moored or drawn up on a beach        fishboats { n, r }: boats that row out and cast nets
//   hunt      { r }: hunters, hounds and a deer herd            theatre   { rows, a0, a1, stage }: audience, actors, chorus
//   bulls     { len }: a bull charging up and down a court while acrobats vault over it (Knossos)
//   arena     { a, b }: the beast hunt (venatio) round the amphitheatre's sand: lions, a bear, a bull and their hunters
//   spar      { a, b }: two gladiators sparring with a trainer watching    palus: a recruit striking a wooden post
//   horses    { n, r, wild }: a herd grazing; a wild herd now and then gallops off across the hills
//   lunge     { r }: a horse cantering round a pen on a long rein          eagle { r, h }: an eagle circling a high place
//   swim, stroll, vendor, priest, doctore, scrape, stitch, cut, tan: more jobs for the work marker
import { rnd, pick } from './kit.js';
import { Figures, drawMan, drawHorse, mkFig } from './army.js';
import { LOOKS, UNITS } from './units.js';
import { field, wholeField, farms, slope, inSettlement, route } from './terrain.js';
import { makeShip } from './buildings/harbor.js';

const WOOD = 0x6e4e30, IRON = 0x55575c, HIDE = 0x8a5a32;
export const LK = {
  smith: { tunic: [0x6b5a48, 0x7a6a58], armour: 0x4a3222 },
  worker: { tunic: [0x8a6a42, 0x7b8a4a, 0xc79a4a, 0x9c4a2f, 0xb8a888] },
  fisher: { tunic: [0xd8c9a0, 0x5c6f8f, 0xe9dfc7, 0x8a9aa8], helmet: 'cap', capColor: 0xd8c27a },
  hunter: { tunic: 0x5f6e3c, helmet: 'cap', capColor: 0x3f4a2a, cloak: 0x6b4a2e, spear: 2.2 },
  archer: { tunic: 0x5f6e3c, helmet: 'cap', capColor: 0x3f4a2a, bow: true, quiver: true },
  master: { tunic: 0x2d4f7a, cloak: 0x9c3324, staff: true, helmet: 'cap', capColor: 0x2a2420 },
  actor: { tunic: [0xd8a940, 0x9c3324, 0x2d4f7a, 0xf6f3ec] },
  leaper: { tunic: [0xd8a940, 0x2d4f7a, 0xa3301f] },
  bestiarius: { tunic: [0xa3322a, 0xd8c9a0], helmet: 'cap', capColor: 0x8a6a42, spear: 2.4, shield: 'small', shieldColor: 0x7a5a32 },
  priest: { tunic: 0xf6f3ec, cloak: 0xf2ede0, staff: true },
  doctore: { tunic: 0x6b4a2e, armour: 0x4a3222, staff: true },
  swimmer: { tunic: [0xc99a70, 0xa87652, 0xe0b48c] },
  groom: { tunic: [0x8a6a42, 0x7b8a4a, 0xb8a888], helmet: 'cap', capColor: 0x8a6a42 },
  tanner: { tunic: [0x7a5a3a, 0x8a6a42, 0x6b5a48], armour: 0x5a3e28 },
  marine: { tunic: 0x2d4f7a, armour: 0xb48a46, helmet: 'bronze', crest: 'greek', crestColor: 0x2a2420, shield: 'aspis', shieldColor: [0x2d4f7a, 0xe2d7b8], spear: 2.2 },
  wizard: { tunic: [0x2a2a5a, 0x4a2a6a, 0x5a4a8a, 0x1f3a4a], cloak: 0x1a1a3a, helmet: 'cap', capColor: 0x2a2a5a, staff: true },
  miner: { tunic: [0x6b5a48, 0x5a4a3a, 0x7a6a58], helmet: 'cap', capColor: 0x4a3a2a },
  farmer: { tunic: [0xd8c9a0, 0xb8a888, 0x8a6a42, 0x7b8a4a], helmet: 'cap', capColor: 0xc8a860 },
  sailor: { tunic: [0xd8c9a0, 0xb8a888, 0x8a9aa8, 0x5c6f8f] },
  pirate: { tunic: [0x5a2a2a, 0x2a2420, 0x6b4a2e, 0x8a3a2a, 0x3a3a4a], helmet: 'cap', capColor: 0x9c3324, sword: true, shield: 'small', shieldColor: [0x6b4a2e, 0x2a2420] },
  raider: { tunic: [0x4a3a2a, 0x5a4a32, 0x3a3226, 0x6b5a3a], cloak: 0x3a2a1e, helmet: 'cap', capColor: 0x2a2018, spear: 2.2, shield: 'small', shieldColor: [0x5a3e28, 0x3a2a1e] },
  captain: { tunic: 0x6e2a5a, cloak: 0x9c3324, helmet: 'cap', capColor: 0x2a2420, sword: true },
  militia: { tunic: [0xd8c9a0, 0x8a6a42, 0x9c4a2f, 0x5c6f8f, 0x7b8a4a], armour: 0x6b5a48, helmet: 'bronze', shield: 'aspis', shieldColor: [0xb5883e, 0x9c3324, 0x2d4f7a, 0xe2d7b8], spear: 2.2 },
  witch: { tunic: [0x2a3a2a, 0x3a2a4a, 0x1f1f2a, 0x4a2a2a, 0x2a2a3a], cloak: 0x1a1a22, helmet: 'cap', capColor: 0x1a1a22, staff: true },
  circe: { tunic: 0x6a2a7a, cloak: 0xd8a940 },
  spartanBoy: { tunic: [0x9c3324, 0xa3322a, 0x8a2a22] },
  spartanOfficer: { tunic: 0x9c3324, armour: 0xb48a46, helmet: 'bronze', crest: 'plume', crestColor: 0x9c3324, cloak: 0xa3322a, staff: true },
  odysseus: { tunic: 0xd8c9a0, cloak: 0x9c3324, helmet: 'cap', capColor: 0xc8a860 },
  minotaur: { tunic: 0x4a3020, armour: 0x6b4a2e },
};
// a look by name: a unit type, a gladiator, or one of the trades above
export const lookOf = k => LOOKS[k] || LK[k] || UNITS[k]?.look || LK.worker;
const JOB_LOOK = { smith: 'smith', striker: 'smith', grind: 'smith', gut: 'fisher', mend: 'fisher', stir: 'fisher', sell: 'fisher', angler: 'fisher', master: 'master',
  priest: 'priest', doctore: 'doctore', swim: 'swimmer', scrape: 'tanner', stitch: 'tanner', cut: 'tanner', tan: 'tanner', groom: 'groom',
  row: 'sailor', climb: 'sailor', call: 'master', drink: 'pirate', weave: 'circe', tread: 'farmer', run: 'spartanBoy', watch: 'militia', shoot: 'archer' };
const GLAD = ['murmillo', 'thraex', 'secutor', 'retiarius'];
// four-legged animals from boxes: s = size, by = belly height, leg = leg length
export const BEAST = {
  deer: { s: .85, body: [.4, .48, 1.25], by: .95, neck: [.16, .62, .22], head: [.17, .2, .42], leg: .95, tail: 0xf0ece0 },
  dog: { s: .6, body: [.34, .38, 1.05], by: .7, neck: [.17, .32, .2], head: [.2, .2, .42], leg: .7, tail: null },
  bull: { s: 1.3, body: [.7, .66, 1.55], by: .78, neck: [.46, .42, .34], head: [.36, .34, .5], leg: .8, tail: null },
  lion: { s: 1.05, body: [.48, .5, 1.35], by: .7, neck: [.5, .55, .4], head: [.34, .34, .42], leg: .72, tail: null, mane: 0x7a4a20 },
  bear: { s: 1.15, body: [.66, .72, 1.25], by: .55, neck: [.44, .42, .32], head: [.36, .34, .44], leg: .58, tail: null },
  horse: { s: 1.15, body: [.48, .58, 1.5], by: .95, neck: [.24, .78, .32], head: [.2, .24, .58], leg: .98, tail: 0x2a2420, crest: 0x2a2420 },
  wolf: { s: .8, body: [.34, .4, 1.1], by: .75, neck: [.2, .34, .24], head: [.2, .22, .44], leg: .75, tail: 0x6a6460 },
  pig: { s: .62, body: [.55, .55, 1.1], by: .45, neck: [.4, .3, .3], head: [.32, .3, .36], leg: .5, tail: null },
  donkey: { s: .8, body: [.46, .5, 1.25], by: .9, neck: [.22, .5, .28], head: [.2, .24, .55], leg: .95, tail: 0x3a3028, crest: 0x3a3028 },
  foal: { s: .68, body: [.48, .56, 1.3], by: 1.1, neck: [.24, .7, .3], head: [.2, .24, .5], leg: 1.15, tail: 0x5a4a3a, crest: 0x5a4a3a },
};
// graze 0..1 lowers the head to the grass
export function drawBeast(F, B, c, x, y, z, ry, ph, amp, antlers, graze = 0) {
  const s = B.s, by = B.by * s, bh = B.body[1] * s, bl = B.body[2] * s, bob = Math.abs(Math.sin(ph)) * amp * .12;
  F.put('box', c, x, y + bob, z, ry, 0, by, 0, B.body[0] * s, bh, bl);
  const ny = by + bh * .55, nz = bl * .42, pn = .45 + graze * 1.05, nl = B.neck[1] * s;
  F.put('box', c, x, y + bob, z, ry, 0, ny, nz, B.neck[0] * s, nl, B.neck[2] * s, pn);
  if (B.crest) F.put('box', B.crest, x, y + bob, z, ry, 0, ny + .02, nz - B.neck[2] * s * .45, .07, nl * 1.02, .12, pn);
  const hy = ny + nl * Math.cos(pn) * .95, hz = nz + nl * Math.sin(pn) * .95;
  F.put('box', c, x, y + bob, z, ry, 0, hy - graze * B.head[2] * s * .5, hz + B.head[2] * s * .2, B.head[0] * s, B.head[1] * s, B.head[2] * s, .25 + graze * 1.1);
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
export function tool(F, x, y, z, ry, a, len, head, hc = IRON, oy = 1.05, rz = 0, thick = 1.4) {
  F.put('pole', WOOD, x, y, z, ry, .3, oy, .12, thick, len, thick, a, rz);
  if (!head) return;
  const ty = oy + Math.cos(a) * Math.cos(rz) * len, tz = .12 + Math.sin(a) * len, tx = .3 - Math.sin(rz) * Math.cos(a) * len;
  F.put('box', hc, x, y, z, ry, tx, ty - head[1] / 2, tz, head[0], head[1], head[2], a, rz);
}
export const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
// hammer stroke: slow lift, fast blow, short rest. Returns the handle angle; c = 0..1 through the cycle
const stroke = c => c < .62 ? lerp(1.35, -.55, c / .62) : c < .78 ? lerp(-.55, 1.45, (c - .62) / .16) : 1.45;
export const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export const TAILS = [0x2f8f8a, 0x3a7fae, 0x5a9a5a, 0x7a5aa0, 0x2a6a7a], HAIR = [0xc04a2a, 0xd8b060, 0x2a2420, 0x5a3a22, 0x9a3a6a];
// A mermaid sitting on a rock: upright body, tail curling down over the edge, the fluke flicking.
export function drawMermaidSitting(F, j, x, y, z, ry, time) {
  const tc = j.c1, w = Math.sin(time * 1.3 + j.ph);
  F.put('torso', j.f.skin, x, y, z, ry, 0, .05, 0, .9, .72, .9);
  F.put('band', tc, x, y, z, ry, 0, .5, 0, .92, .16, .92);
  F.put('head', j.f.skin, x, y, z, ry, 0, .95, 0, 1, 1, 1, Math.sin(time * .5 + j.ph) * .15);
  F.put('box', j.c2, x, y, z, ry, 0, .45, -.12, .32, .62, .12);
  const a1 = -1.1, a2 = -1.8 + w * .15, L1 = .65, L2 = .6;
  F.put('leg', tc, x, y, z, ry, 0, .1, 0, 3.6, L1, 3.6, a1);
  const y2 = .1 - Math.cos(a1) * L1, z2 = -Math.sin(a1) * L1;
  F.put('leg', tc, x, y, z, ry, 0, y2, z2, 2.6, L2, 2.6, a2);
  const y3 = y2 - Math.cos(a2) * L2, z3 = z2 - Math.sin(a2) * L2;
  F.put('box', tc, x, y, z, ry, 0, y3, z3, .7, .35, .05, a2 + Math.PI + w * .5);
}
// A mermaid swimming at the surface, rising and diving; pitch 0 = level, + = nose up.
export function drawMermaidSwimming(F, c, skin, hair, x, y, z, ry, pitch, time, ph) {
  const th = Math.PI / 2 - pitch, cy = Math.cos(th), sz = Math.sin(th);
  F.put('torso', skin, x, y, z, ry, 0, 0, 0, .85, .75, .85, th);
  F.put('head', skin, x, y, z, ry, 0, cy * .92, sz * .92, 1, 1, 1);
  F.put('box', hair, x, y, z, ry, 0, cy * .8 + .08, sz * .8 - .2, .3, .1, .55, th - Math.PI / 2);
  const t1 = th + Math.sin(time * 4 + ph) * .3, t2 = t1 + Math.sin(time * 4 + ph - 1) * .45, L1 = .7, L2 = .6;
  F.put('leg', c, x, y, z, ry, 0, 0, 0, 3.6, L1, 3.6, t1);
  const y2 = -Math.cos(t1) * L1, z2 = -Math.sin(t1) * L1;
  F.put('leg', c, x, y, z, ry, 0, y2, z2, 2.5, L2, 2.5, t2);
  F.put('box', c, x, y, z, ry, 0, y2 - Math.cos(t2) * L2, z2 - Math.sin(t2) * L2, .75, .38, .05, t2 + Math.PI);
}

export function createWork(scene, W, ground, markers, H = ground) {
  const F = new Figures(scene, 4000);
  const jobs = [], bits = [], boats = [], fleets = [], shots = [];
  const at = (m, dx, dz) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + dx * c + dz * s, m.z - dx * s + dz * c]; };
  const sea = (x, z) => H(x, z) < -1.5;
  function pickSpot(b) {
    for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * b.c.r, x = b.c.x + Math.cos(a) * r, z = b.c.z + Math.sin(a) * r; if (sea(x, z)) { b.tx = x; b.tz = z; return; } }
    b.tx = b.c.x; b.tz = b.c.z;
  }
  for (const m of markers) {
    if (m.kind === 'work') {
      const look = m.look || (m.job === 'palus' ? pick(GLAD.slice(0, 3)) : null);
      const L = look ? lookOf(look) : LK[JOB_LOOK[m.job] || 'worker'], j = { m, L, f: mkFig(L), ph: rnd() * 6, t: rnd() * 4, x: m.x, z: m.z, ry: m.ry };
      if (m.route) { j.pts = m.route.map(([dx, dz]) => at(m, dx, dz)); j.leg = 1; j.wait = 0; }
      if (m.path) { j.pts = [...m.path, ...m.path.slice(1, -1).reverse()]; j.turn = m.path.length - 1; j.leg = 1 + ((rnd() * (j.pts.length - 2)) | 0); [j.x, j.z] = j.pts[j.leg - 1]; j.wait = 0; }
      if (m.job === 'swim') { j.tx = m.x; j.tz = m.z; j.wait = rnd() * 4; }
      if (m.job === 'mermaid' || m.job === 'siren') { j.c1 = pick(m.job === 'siren' ? [0x8a6a4a, 0x6a5a48, 0x9a7a5a] : TAILS); j.c2 = pick(HAIR); }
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
        continue;                                                       // the audience are real citizens now (citizens.js)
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

  // ---- sparring pairs (gladiators, marines, pirates, Spartan boys): circle, lunge, block ----
  const spars = markers.filter(m => m.kind === 'spar').map(m => { const La = lookOf(m.a), Lb = lookOf(m.b); return { m, La, Lb, fa: mkFig(La), fb: mkFig(Lb), th: rnd() * 6, dir: rnd() < .5 ? 1 : -1, lunge: 0, who: 0, next: 1 + rnd() * 3 }; });
  function updateSpar(S, dt, time) {
    const m = S.m; S.th += dt * .5 * S.dir; S.next -= dt;
    if (S.next < 0 && S.lunge <= 0) { S.lunge = 1; S.who = rnd() < .5 ? 0 : 1; S.next = 1.5 + rnd() * 3; if (rnd() < .3) S.dir *= -1; }
    S.lunge = Math.max(0, S.lunge - dt * 1.6);
    const k = Math.sin(S.lunge * Math.PI), d = (m.bare ? 1.3 : 1.7) - k * .8, ca = Math.cos(S.th), sa = Math.sin(S.th);
    const ax = m.x + ca * d / 2, az = m.z + sa * d / 2, bx = m.x - ca * d / 2, bz = m.z - sa * d / 2, y = m.y;
    const sp = (w) => m.bare ? 'none' : (S.who === w && k > .2 ? 'level' : 'up');
    drawMan(F, S.La, S.fa, ax, y, az, Math.atan2(bx - ax, bz - az), { swing: S.who === 0 ? -k * 1.6 + .3 : .3, bob: Math.abs(Math.sin(time * 6 + S.th)) * .05, spear: sp(0) });
    drawMan(F, S.Lb, S.fb, bx, y, bz, Math.atan2(ax - bx, az - bz), { swing: S.who === 1 ? -k * 1.6 + .3 : .3, bob: Math.abs(Math.sin(time * 6 + S.th + 1)) * .05, spear: sp(1) });
    if (m.bare) { tool(F, ax, y, az, Math.atan2(bx - ax, bz - az), .9 - k, .1, null); tool(F, bx, y, bz, Math.atan2(ax - bx, az - bz), .9 - k * .5, .1, null); }
  }
  // ---- wrestlers: circle, grapple, and one goes down ----
  const wrestles = markers.filter(m => m.kind === 'wrestle').map(m => ({ m, th: rnd() * 6, t: rnd() * 7, fa: mkFig(LK.spartanBoy), fb: mkFig(LK.spartanBoy) }));
  function updateWrestle(w, dt) {
    const m = w.m; w.t += dt; const c = w.t % 7, grip = c > 3 && c < 6.2;
    w.th += dt * (grip ? .9 : .45);
    const d = grip ? .55 : 1.5, ca = Math.cos(w.th), sa = Math.sin(w.th), ax = m.x + ca * d / 2, az = m.z + sa * d / 2, bx = m.x - ca * d / 2, bz = m.z - sa * d / 2;
    const fall = c > 5.6 && c < 6.9 ? Math.min(1, (c - 5.6) * 3) : 0;
    drawMan(F, LK.spartanBoy, w.fa, ax, m.y - (grip ? .12 : .05), az, Math.atan2(bx - ax, bz - az), { spear: 'none' });
    tool(F, ax, m.y - .1, az, Math.atan2(bx - ax, bz - az), grip ? .5 : 1, .1, null);
    drawMan(F, LK.spartanBoy, w.fb, bx, m.y - .05 - fall * .75, bz, Math.atan2(ax - bx, az - bz), { spear: 'none' });
  }
  // ---- a phalanx drilling on its own parade ground: advance, halt with spears levelled, about turn ----
  const phalanxes = markers.filter(m => m.kind === 'phalanx').map(m => {
    const L = lookOf(m.look), men = [];
    for (let r = 0; r < m.ranks; r++) for (let q = 0; q < m.files; q++) men.push({ f: mkFig(L, q + r), r, ox: (q - (m.files - 1) / 2) * 1.05, oz: ((m.ranks - 1) / 2 - r) * 1.15, ph: rnd() * 6 });
    return { m, L, men, t: m.phase || 0, ry: m.ry };
  });
  function updatePhalanx(P, dt, time) {
    const m = P.m, half = m.len / 2, legT = m.len / 1.1, period = legT * 2 + 8; P.t += dt;
    const c = P.t % period; let s, face = m.ry, moving = true, adv = true;
    if (c < legT) s = -half + c * 1.1;
    else if (c < legT + 4) { s = half; moving = false; }
    else if (c < legT * 2 + 4) { s = half - (c - legT - 4) * 1.1; face = m.ry + Math.PI; adv = false; }
    else { s = -half; moving = false; adv = false; }
    P.ry = turn(P.ry, face, dt * 4);
    const fx = Math.sin(m.ry), fz = Math.cos(m.ry), ux = m.x + fx * s, uz = m.z + fz * s, cs = Math.cos(P.ry), sn = Math.sin(P.ry);
    for (const n of P.men) {
      const x = ux + n.ox * cs + n.oz * sn, z = uz - n.ox * sn + n.oz * cs;
      drawMan(F, P.L, n.f, x, ground(x, z), z, P.ry, { spear: adv && n.r < 2 ? 'level' : 'up', bob: moving ? Math.abs(Math.sin(time * 7 + n.ph)) * .06 : 0 });
    }
  }
  // ---- a ring dance (the witches round their stones) ----
  const dances = markers.filter(m => m.kind === 'dance').map(m => { const L = lookOf(m.look); return { m, L, f: Array.from({ length: m.n }, () => mkFig(L)) }; });
  function updateDance(D, time) {
    const m = D.m;
    D.f.forEach((f, i) => {
      const a = i / D.f.length * Math.PI * 2 + time * .35, x = m.x + Math.cos(a) * m.r, z = m.z + Math.sin(a) * m.r;
      drawMan(F, D.L, f, x, ground(x, z), z, Math.atan2(-Math.sin(a), Math.cos(a)), { spear: 'none', bob: Math.abs(Math.sin(time * 3 + i)) * .1 });
      tool(F, x, ground(x, z), z, Math.atan2(m.x - x, m.z - z), -.6 + Math.sin(time * 1.5 + i) * .4, .1, null);
    });
  }
  // ---- champions: a named hero of every unit type walks the training grounds; labels follow them ----
  const movers = [];
  const CHAMPS = [
    ['legionaries', 'Titus Pullo', 'campusMartius', 'A centurion in Caesar\'s army in Gaul. Caesar tells how in 54 BC Pullo and his rival Lucius Vorenus charged the enemy one after the other to prove who was braver, and each ended up saving the other\'s life.'],
    ['praetorians', 'Sextus Fortis', 'campusMartius', 'This year\'s champion of the Praetorian Guard, first in the sword drill and the 30 km march in full kit.'],
    ['archers', 'Malchus of Emesa', 'campusMartius', 'An archer from Emesa in Syria, a city whose bowmen served Rome in a cohort of their own.'],
    ['slingers', 'Nuro of the Balearics', 'campusMartius', 'A slinger from the Balearic islands, whose boys were said to get no bread until they hit it with a sling stone.'],
    ['ala', 'Flavinus', 'campusMartius', 'Standard-bearer of the Ala Petriana. His tombstone, now in Hexham Abbey in northern England, shows him riding down a fallen enemy. He died at 25, after 7 years of service.'],
    ['scorpio', 'Gaius Torquens', 'campusMartius', 'Chief of the scorpio crews, who can put a bolt through a shield at 100 paces.'],
    ['hoplites', 'Arimnestos of Plataea', 'gymnasium', 'Commander of the Plataeans, the only Greeks who marched to help Athens at Marathon in 490 BC. He led them again at Plataea in 479 BC.'],
    ['spartans', 'Dienekes', 'agoge', 'Herodotus calls him the bravest of the three hundred at Thermopylae. Told that the Persian arrows would hide the sun, he said: good, then we will fight in the shade.'],
    ['phalangites', 'Antigenes', 'gymnasium', 'A veteran officer of Philip and Alexander who later led the Silver Shields, a corps of phalangites so seasoned that many were over sixty.'],
    ['peltasts', 'Iphicrates', 'gymnasium', 'The Athenian general whose peltasts destroyed a Spartan battalion at Lechaeum in 390 BC, showing that light troops could beat hoplites.'],
    ['companions', 'Cleitus the Black', 'gymnasium', 'Commander of Alexander\'s royal squadron. At the Granicus in 334 BC he cut off the arm of a Persian about to strike Alexander down.'],
  ];
  const champs = [];
  CHAMPS.forEach(([k, name, site, desc], i) => {
    const S = W.sites.find(s => s.type === site), def = UNITS[k]; if (!S || !def) return;
    const e = S.r - 12, pts = [[S.x - e, S.z - e], [S.x + e, S.z - e], [S.x + e, S.z + e], [S.x - e, S.z + e]];
    const P = { name, kind: 'champion', desc, x: S.x, z: S.z, y: S.y, r: 3, dist: 50, lift: def.mounted ? 5 : 4, near: 320 };
    const c = { def, L: def.look, f: mkFig(def.look), pts, leg: (i % 4 + 1) % 4, x: pts[i % 4][0], z: pts[i % 4][1], ry: 0, ph: rnd() * 6, P };
    c.x += (c.pts[c.leg][0] - c.x) * ((i * .37) % 1); c.z += (c.pts[c.leg][1] - c.z) * ((i * .37) % 1);
    champs.push(c); movers.push(P);
  });
  function updateChamp(c, dt, time) {
    const t = c.pts[c.leg], dx = t[0] - c.x, dz = t[1] - c.z, d = Math.hypot(dx, dz), v = (c.def.mounted ? 2.4 : 1.2) * dt;
    if (d < .5) c.leg = (c.leg + 1) % c.pts.length; else { c.x += dx / d * Math.min(v, d); c.z += dz / d * Math.min(v, d); c.ry = turn(c.ry, Math.atan2(dx, dz), dt * 3); }
    const y = ground(c.x, c.z), top = c.def.mounted ? 2.35 : 1.15;
    if (c.def.mounted) { drawHorse(F, c.f.horse, c.x, y, c.z, c.ry, time * 8 + c.ph, true); drawMan(F, c.L, c.f, c.x, y, c.z, c.ry, { mounted: true }); }
    else drawMan(F, c.L, c.f, c.x, y, c.z, c.ry, { bob: Math.abs(Math.sin(time * 7 + c.ph)) * .06 });
    F.put('box', 0xd8a940, c.x, y, c.z, c.ry, 0, top + .38, -.04, .09, .5, .14);                   // a champion's gold plume
    c.P.x = c.x; c.P.z = c.z; c.P.y = y;
  }
  // ---- work in the fields: ploughing the fallow, reaping wheat, picking grapes, beating olives ----
  const crews = [];
  for (const T of farms(W)) {
    const range = T.r + (T.farmland || 200), nx = Math.ceil(range / 38) + 1, nz = Math.ceil(range / 52) + 1;
    for (let cx = -nx; cx < nx; cx++) for (let cz = -nz; cz < nz; cz++) {
      const x0 = T.x + cx * 38, z0 = T.z + cz * 52, mx = x0 + 19, mz = z0 + 26, f = wholeField(W, T, cx, cz);       // crews only work whole fields
      if (!f || H(mx, mz) < 2.5 || slope(H, mx, mz) > .35 || inSettlement(W, mx, mz, 10) || rnd() > .2 || crews.length > 46) continue;
      const n = f === 3 ? 1 : f === 1 ? 4 : 3, men = Array.from({ length: n }, () => mkFig(LK.farmer));
      crews.push({ f, x0: x0 + 4, z0: z0 + 4, w: 30, d: 44, men, s: rnd() * 44, lane: rnd() * 30, dir: 1, t: rnd() * 10, ox: f === 3 ? pick([0x8a6a48, 0xa08060, 0x6a5038]) : 0 });
    }
  }
  function updateCrew(c, dt, time) {
    c.t += dt;
    if (c.f === 3) {                                                           // a ploughman behind a yoke of oxen, up and down the field
      c.s += c.dir * .9 * dt; if (c.s > c.d || c.s < 0) { c.dir *= -1; c.s = Math.max(0, Math.min(c.d, c.s)); c.lane = (c.lane + 2) % c.w; }
      const x = c.x0 + c.lane, z = c.z0 + c.s, ry = c.dir > 0 ? 0 : Math.PI, y = ground(x, z), ph = time * 5;
      for (const sd of [-.7, .7]) drawBeast(F, BEAST.bull, c.ox, x + sd, y, z + c.dir * 3.4, ry, ph + sd, .3, 'horns');
      F.put('pole', WOOD, x, y, z, ry, 0, .8, .6, 1.4, 2.6, 1.4, Math.PI / 2 - .25);
      F.put('box', WOOD, x, y, z, ry, 0, 1.3, 3, 2, .12, .12);
      drawMan(F, LK.farmer, c.men[0], x, y, z - c.dir * .6, ry, { bob: Math.abs(Math.sin(time * 5)) * .05, spear: 'none' });
      tool(F, x, y, z - c.dir * .6, ry, .9, .5, null);
      return;
    }
    const along = (c.t * .25) % c.d;
    c.men.forEach((f, i) => {
      if (c.f === 1) {                                                         // reapers in a line with sickles, a binder behind
        const x = c.x0 + 6 + i * 2.2, z = c.z0 + (i === 3 ? along - 3 : along), y = ground(x, z), sw = Math.sin(time * 3 + i);
        drawMan(F, LK.farmer, f, x, y - (i < 3 ? .2 + sw * .05 : 0), z, 0, { spear: 'none' });
        if (i < 3) tool(F, x, y - .2, z, 0, 1.3 + sw * .4, .25, [.05, .05, .35], 0xb0b4b8);
      } else if (c.f === 2) {                                                  // pickers along the vine rows with baskets
        const k = (c.t * .4 + i * 13) % (c.d * 2), z = c.z0 + (k < c.d ? k : 2 * c.d - k), x = c.x0 + 3 + i * 7.8 + 1.3, y = ground(x, z), stop = Math.sin(c.t * .7 + i * 2) > .3;
        drawMan(F, LK.farmer, f, x, y - (stop ? .15 : 0), z, k < c.d ? 0 : Math.PI, { spear: 'none', bob: stop ? 0 : Math.abs(Math.sin(time * 7 + i)) * .05 });
        F.put('box', 0xb59b5d, x, y, z, k < c.d ? 0 : Math.PI, .32, .7, .1, .4, .35, .4);
      } else {                                                                 // olive harvest: two beat the branches with poles, one gathers from the cloth
        const x = c.x0 + 5 + (i % 2) * 7.5 + 2, z = c.z0 + 5 + Math.floor(along / 7.5) * 7.5 + 1.5, y = ground(x, z), ry = i * 2.1;
        if (i < 2) { drawMan(F, LK.farmer, f, x, y, z, ry, { spear: 'none' }); tool(F, x, y, z, ry, -.15 + Math.abs(Math.sin(time * 2.6 + i)) * .5, 3.2, null); }
        else { drawMan(F, LK.farmer, f, x - 1.5, y - .45, z + 1, ry, { spear: 'none' }); F.put('disc', 0xe9dfc7, x - 1.5, y + .02, z, 0, 0, 0, 0, 1.6, 1.6, .02, Math.PI / 2); }
      }
    });
  }

  function hammer(j, time, per, len, head, hc, sparks) {
    const c = ((j.t + j.ph) / per) % 1, a = stroke(c);
    if (j.lastC !== undefined && j.lastC < .78 && c >= .78) {
      const [ax, az] = at(j.m, .3, .95);
      for (let k = 0; k < (sparks ? 7 : 2); k++) bits.push({ x: ax, y: j.m.y + .95, z: az, vx: (rnd() - .5) * 3, vy: 1 + rnd() * 2.5, vz: (rnd() - .5) * 3, t: 0, c: j.m.gold ? 0xffd84a : sparks ? 0xffb030 : 0xc8a878 });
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
      case 'cut': case 'gut': bob = .03; tool(F, x, y, z, ry, 1.25 + Math.sin(j.t * 8 + j.ph) * .25, .3, [.03, .03, .14], 0xc0c4c8); break;
      case 'stitch': case 'mend': sit = .45; tool(F, x, y - sit, z, ry, 1.1 + Math.sin(j.t * 3 + j.ph) * .2, .25, null); break;
      case 'scrape': bob = .06 + Math.abs(Math.sin(j.t * 2.2)) * .04; tool(F, x, y, z, ry, 1.45 + Math.sin(j.t * 2.2 + j.ph) * .22, .45, [.3, .04, .08], IRON, .95); break;
      case 'palus': {                                                          // cut, thrust and block at the wooden post
        const c = ((j.t + j.ph) / 1.4) % 1, sw = c < .55 ? lerp(.3, -1.3, c / .55) : lerp(-1.3, .3, (c - .55) / .45);
        if (j.lastC !== undefined && j.lastC < .5 && c >= .5) { const [ax, az] = at(m, .2, .9); for (let k = 0; k < 3; k++) bits.push({ x: ax, y: y + 1.2, z: az, vx: (rnd() - .5) * 2, vy: 1 + rnd(), vz: (rnd() - .5) * 2, t: 0, c: 0xc8a878 }); }
        j.lastC = c; drawMan(F, j.L, j.f, x, y, z, ry, { swing: sw, bob: Math.abs(Math.sin(c * Math.PI * 2)) * .05, spear: 'level' });
        return;
      }
      case 'swim': {                                                           // drift about, head and shoulders out of the water
        if (j.wait > 0) j.wait -= dt;
        else { const dx = j.tx - j.x, dz = j.tz - j.z, d = Math.hypot(dx, dz); if (d < .3) { j.wait = 2 + rnd() * 6; const a = rnd() * 6.28, r = rnd() * (m.r || 8); j.tx = m.x + Math.cos(a) * r; j.tz = m.z + Math.sin(a) * r; } else { j.x += dx / d * Math.min(d, .55 * dt); j.z += dz / d * Math.min(d, .55 * dt); j.ry = turn(j.ry, Math.atan2(dx, dz), dt * 3); } }
        x = j.x; z = j.z; ry = j.ry; y = -1.08 + Math.sin(j.t * 1.6 + j.ph) * .06;
        if (j.wait <= 0) tool(F, x, y, z, ry, Math.PI * .5 + Math.sin(j.t * 4) * .9, .6, null, WOOD, 1.25);
        break;
      }
      case 'tan':
      case 'stir': { const a = .85 + Math.sin(j.t * 1.6) * .12, rz = Math.sin(j.t * 1.6 + 1) * .3; tool(F, x, y, z, ry, a, 2.2, null, IRON, 1.05, rz, 1.8); break; }
      case 'vendor': case 'sell': bob = Math.abs(Math.sin(j.t * 1.3)) * .03; if (Math.sin(j.t * .7 + j.ph) > .85) tool(F, x, y, z, ry, -.3 + Math.sin(j.t * 8) * .2, .2, null); break;
      case 'angler': {
        const jerk = Math.max(0, Math.sin(j.t * .9 + j.ph) - .92) * 6, a = .95 - jerk * .3, len = 3.4;
        tool(F, x, y, z, ry, a, len, null, IRON, 1.05, 0, 1.2);
        const [tx, tz] = at(m, .3, .12 + Math.sin(a) * len), ty = y + 1.05 + Math.cos(a) * len;
        F.put('pole', 0xe8e0d0, tx, ty, tz, 0, 0, 0, 0, .25, ty + .1, .25, Math.PI);
        break;
      }
      case 'carry': case 'master': case 'priest': case 'doctore': case 'groom': case 'stroll': case 'run': {
        const tgt = j.pts[j.leg], dx = tgt[0] - j.x, dz = tgt[1] - j.z, d = Math.hypot(dx, dz), slow = m.job !== 'carry' && m.job !== 'groom' && m.job !== 'run';
        if (j.wait > 0) j.wait -= dt;
        else if (d < .3) {
          j.wait = m.job === 'run' ? 0 : m.job === 'stroll' ? (j.leg === 0 || j.leg === j.turn ? 5 + rnd() * 8 : rnd() < .04 ? 4 + rnd() * 4 : 0) : slow ? 3 + rnd() * 3 : 1.5;
          j.leg = (j.leg + 1) % j.pts.length;
        }
        else { const v = Math.min(d, (m.job === 'run' ? 4.2 : slow ? 1.15 : 1.05) * dt); j.x += dx / d * v; j.z += dz / d * v; j.ry = turn(j.ry, Math.atan2(dx, dz), dt * 5); }
        x = j.x; z = j.z; ry = j.ry; y = Math.max(ground(x, z) + (m.lift || 0), m.floor ?? -1e9);
        if (j.wait <= 0) bob = Math.abs(Math.sin(j.t * (m.job === 'run' ? 11 : 7))) * (m.job === 'run' ? .1 : .06);
        if (m.load === 'log') F.put('pole', WOOD, x, y + bob, z, ry, .22, 1.45, -1.3, 7, 2.8, 7, Math.PI / 2);
        else if (m.load === 'coins') { F.put('stone', 0xb8a070, x, y + bob, z, ry, .3, .75, .15, 2.6, 3, 2.6); F.put('stone', 0xd8a940, x, y + bob, z, ry, .3, .98, .15, 1.2, .6, 1.2); }
        else if (m.load === 'basket') F.put('box', 0xb59b5d, x, y + bob, z, ry, 0, 1.52, 0, .55, .32, .55);
        break;
      }
      case 'watch': ry = m.ry + Math.sin(j.t * .22 + j.ph) * .8; if (j.L.bow && Math.sin(j.t * .13 + j.ph) > .8) tool(F, x, y, z, ry, -.2, .1, null); break;
      case 'drink': {                                                          // seated, cup up, cup down, a laugh now and then
        sit = .45; const c = (j.t + j.ph) % 6, a = c < 1 ? lerp(1.3, -.5, c) : c < 2 ? -.5 : c < 3 ? lerp(-.5, 1.3, c - 2) : 1.3;
        tool(F, x, y - sit, z, ry, a, .12, [.13, .16, .13], 0xb86a3e); bob = c > 4 ? Math.abs(Math.sin(j.t * 9)) * .04 : 0; break;
      }
      case 'weave': { sit = .45; [x, z] = at(m, Math.sin(j.t * .7 + j.ph) * .6, 0); tool(F, x, y - sit, z, ry, 1.05 + Math.sin(j.t * 1.4) * .25, .35, null); bob = Math.sin(j.t * 1.2) * .02; break; }
      case 'tread': bob = Math.abs(Math.sin(j.t * 4 + j.ph)) * .14; ry = m.ry + j.t * .3; break;
      case 'row': {                                                            // all pull together, to the coxswain's call
        sit = .45; const c = time * 2.4, a = Math.sin(c), sd = m.side || 1;
        [x, z] = at(m, 0, -a * .14);
        F.put('oar', WOOD, x, y - sit, z, ry, 0, 1, .28, .07, .07, 4.2, .32 + Math.cos(c) * .14, 0, sd * (Math.PI / 2 - a * .35));
        break;
      }
      case 'call': { const c = time * 2.4; tool(F, x, y, z, ry, Math.sin(c) > 0 ? -.9 : .9, .15, null); bob = Math.max(0, Math.sin(c)) * .05; break; }
      case 'climb': { const c = (j.t * .1 + j.ph) % 2, h = (c < 1 ? c : 2 - c) * 9.5; y = m.y + h; tool(F, x, y, z, ry, -1.4 + Math.sin(j.t * 5) * .4, .3, null); break; }
      case 'shoot': {                                                          // draw, hold, loose; arrows thud into the butts
        const per = 4.5, c = ((j.t + j.ph) % per) / per;
        if (j.lastC !== undefined && j.lastC < .8 && c >= .8) { const [tx, tz] = at(m, (rnd() - .5) * .5, m.dist || 25); shots.push({ x0: x, y0: y + 1.45, z0: z, x1: tx, z1: tz, y1: ground(tx, tz) + 1.1 + (rnd() - .5) * .4, t: 0, T: .55, peak: .35 }); }
        j.lastC = c; break;
      }
      case 'siren': {                                                          // bird body, a woman's head, wings half open, singing
        const fl = Math.sin(j.t * 1.3 + j.ph) * .25, sw = Math.sin(j.t * .6 + j.ph) * .25;
        F.put('torso', j.c1, x, y, z, ry + sw, 0, .1, 0, 1.15, .75, 1.3);
        F.put('box', j.c1, x, y, z, ry + sw, 0, .2, -.35, .3, .15, .6, -.5);
        F.put('head', j.f.skin, x, y, z, ry + sw, 0, 1.02, .04, 1, 1, 1, -.2 + Math.max(0, Math.sin(j.t * 2.2)) * .2);
        F.put('box', j.c2, x, y, z, ry + sw, 0, .78, -.1, .3, .4, .12);
        for (const s of [-1, 1]) F.put('box', j.c1, x, y, z, ry + sw, s * .22, .5, -.05, .1, .95, .4, 0, s * (.9 + fl));
        for (const s of [-1, 1]) F.put('leg', 0xc8a050, x, y, z, ry + sw, s * .1, .15, .1, .8, .2, .8);
        return;
      }
      case 'mermaid': { drawMermaidSitting(F, j, x, y, z, ry, time); return; }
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

  function update(dt, time) {
    F.begin();
    for (const j of jobs) updateJob(j, dt, time);
    for (const b of boats) if (!b.m.beached) b.g.position.y = b.m.y + Math.sin(time * 1.2 + b.ph) * .08;
    for (const b of fleets) updateFleet(b, dt, time);
    for (const hu of hunts) updateHunt(hu, dt, time);
    for (const T of theatres) updateTheatre(T, time);
    for (const R of rings) updateBulls(R, dt, time);
    for (const V of venat) updateVenatio(V, dt, time);
    for (const S of spars) updateSpar(S, dt, time);
    for (const w of wrestles) updateWrestle(w, dt);
    for (const P of phalanxes) updatePhalanx(P, dt, time);
    for (const D of dances) updateDance(D, time);
    for (const c of champs) updateChamp(c, dt, time);
    for (const c of crews) updateCrew(c, dt, time);
    for (let i = bits.length - 1; i >= 0; i--) {
      const s = bits[i]; s.t += dt; if (s.t > .6) { bits.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 9.8 * dt;
      F.put('stone', s.c, s.x, s.y, s.z, 0, 0, 0, 0, .45, .45, .45);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt / s.T; if (s.t > 1.6) { shots.splice(i, 1); continue; }
      const t = Math.min(1, s.t), x = s.x0 + (s.x1 - s.x0) * t, z = s.z0 + (s.z1 - s.z0) * t, y = s.y0 + ((s.y1 ?? ground(x, z) + .3) - s.y0) * t + s.peak * 4 * t * (1 - t);
      const vh = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), vy = s.peak * 4 * (1 - 2 * t) - s.y0 * .1;
      F.put('bolt', 0x5a4530, x, y, z, Math.atan2(s.x1 - s.x0, s.z1 - s.z0), 0, 0, 0, 1, 1, 1.4, -Math.atan2(vy, vh));
    }
    F.end();
  }
  update.movers = movers;
  return update;
}
