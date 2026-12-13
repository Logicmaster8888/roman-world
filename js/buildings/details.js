// details.js: the small things that make a street feel lived in. Shutters, balconies, ladders, laundry,
// pots, signs, rooftop clutter, scaffolds and hay carts. Builders call these on their own facades;
// streets.js uses them for the street furniture. In every helper the facade faces +z unless ry turns it.
import { THREE, M, rnd, pick, box, cyl, roof, mk, G, marker, PICKS } from '../kit.js';
const PICK = g => PICKS.push(g);

// a separate, seeded random stream for the small decorations, so adding one never reshuffles the town itself
let dseed = 0x9e3779b9; export const drnd = () => { dseed = (dseed + 0x6d2b79f5) | 0; let t = dseed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dpick = a => a[Math.floor(drnd() * a.length)];

const CLOTHS = () => [M.linen, M.cloth, M.awning, M.awning2, M.sky, M.ochre, M.red, M.white];

// A pair of wooden shutters, open or closed, beside a window centred at (x, y) on a facade at z.
export function shutters(g, x, z, y, w = .7, h = .9, mat = M.shutter) {
  if (rnd() < .45) { box(g, mat, x, z + .05, w, .08, h, y); return; }                 // closed
  for (const s of [-1, 1]) box(g, mat, x + s * (w * .75), z + .06, w * .5, .07, h, y);   // open, folded back
}
// A wooden balcony (maenianum) of width w on the facade at z, floor at height y.
export function balcony(g, x, z, y, w, d = .95, mat = M.wood) {
  box(g, mat, x, z + d / 2, w, d, .14, y);
  for (let t = -w / 2 + .3; t <= w / 2 - .2; t += Math.max(.9, w / 4)) box(g, mat, x + t, z + .3, .14, .6, .4, y - .4);   // brackets
  for (let t = -w / 2 + .08; t <= w / 2; t += .45) box(g, mat, x + t, z + d - .06, .06, .06, .95, y + .14);
  for (const s of [-1, 1]) box(g, mat, x + s * (w / 2 - .04), z + d / 2, .07, d, .08, y + 1.05);
  box(g, mat, x, z + d - .06, w, .1, .08, y + 1.05);
  if (rnd() < .5) laundry(g, x - w / 2 + .3, z + d, x + w / 2 - .3, z + d, y + 1.05, .7);
  else if (rnd() < .6) for (let i = 0; i < 2; i++) plant(g, x + (i - .5) * w * .5, z + d - .3, y + .14, .7);
}
// A ladder leaning against a wall: foot at (x, z), top at height h against the wall behind (-z).
export function ladder(g, x, z, h, ry = 0) {
  const lg = new THREE.Group(); lg.position.set(x, 0, z); lg.rotation.y = ry; g.add(lg);
  const lean = .22, L = h / Math.cos(lean);
  for (const s of [-1, 1]) { const r = mk(lg, G.box, M.wood, s * .24, 0, 0, .07, L, .07); r.rotation.x = -lean; }
  for (let y = .35; y < h - .1; y += .4) box(lg, M.wood, 0, -y * Math.tan(lean), .5, .05, .05, y);
}
// A rope between two points with washing pegged on it.
export function laundry(g, x0, z0, x1, z1, y, sag = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
  mk(g, G.box, M.dark, (x0 + x1) / 2, y, (z0 + z1) / 2, .025, .025, L, ry);
  const n = Math.floor(L / 1.1);
  for (let i = 0; i < n; i++) {
    if (rnd() < .25) continue;
    const t = (i + .5) / n, w = .45 + rnd() * .5, h = (.5 + rnd() * .5) * sag;
    mk(g, G.box, pick(CLOTHS()), x0 + (x1 - x0) * t, y - h, z0 + (z1 - z0) * t, .03, h, w, ry);
  }
}
// A clay pot with a shrub (or flowers) in it.
export function plant(g, x, z, y = 0, s = 1) {
  cyl(g, pick([M.amphora, M.amphora, M.white2, M.blue]), x, z, .22 * s, .4 * s, y);
  mk(g, G.sph, rnd() < .25 ? pick([M.red, M.purple, M.fruit]) : M.green, x, y + .55 * s, z, .34 * s, .3 * s, .34 * s);
}
// Bougainvillea spilling over a wall top at height y, across width w.
export function bougainvillea(g, x, z, y, w) {
  for (let t = -w / 2; t <= w / 2; t += .55) mk(g, G.sph, rnd() < .7 ? M.purple : M.green, x + t, y - rnd() * 1.4, z + .15, .45, .6 + rnd() * .5, .25);
}
// A hanging shop sign on an iron bracket.
export function sign(g, x, z, y, mat) {
  box(g, M.iron, x, z + .45, .05, .9, .05, y + .5);
  box(g, mat || pick([M.wood, M.red, M.ochre, M.blue]), x, z + .75, .06, .5, .45, y);
}
// A bronze oil lamp hanging from an iron bracket by a door (Pompeii's shops lit their doors this way).
export function lamp(g, x, z, y) {
  box(g, M.iron, x, z + .25, .04, .5, .04, y + .45);
  box(g, M.iron, x, z + .48, .015, .015, .3, y + .15);
  mk(g, G.sph, M.bronze || M.ochre, x, y + .1, z + .48, .13, .07, .2);
  mk(g, G.sph, M.ochre, x, y + .19, z + .58, .03, .05, .03);
}
// A cloth banner hung down a facade: a guild's colours, or a notice of the games painted on linen.
export function banner(g, x, z, y, h = 1.8, mat) {
  box(g, M.wood, x, z + .08, .9, .06, .06, y);
  box(g, mat || dpick([M.red, M.purple, M.sky, M.ochre, M.awning]), x, z + .06, .75, .03, h, y - h);
  box(g, M.ochre, x, z + .08, .75, .02, .08, y - h * .35);
}
// A street shrine (lararium) painted on a wall at a corner: a niche, a little altar and a lamp.
export function shrine(g, x, z, y = 1.2) {
  box(g, M.white2 || M.plaster, x, z + .12, .9, .25, 1.1, y);
  box(g, M.dark, x, z + .2, .5, .1, .55, y + .3);
  box(g, M.red, x, z + .26, .9, .02, .12, y + 1.1);
  box(g, M.stone, x, z + .35, .5, .4, .5, y - .5);
  mk(g, G.sph, M.ochre, x, y + .02, z + .4, .06, .05, .06);
}
// Jars, crates, a pergola or a dovecote on a flat roof (w x d at height y).
export function rooftop(g, x, z, w, d, y) {
  const r = rnd();
  if (r < .3 && w > 3 && d > 3) {                                                        // vine pergola
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.wood, x + sx * (w / 2 - .5), z + sz * (d / 2 - .5), .12, .12, 2.1, y);
    box(g, M.vine, x, z, w - .6, d - .6, .15, y + 2.1);
  } else if (r < .5) { for (let i = 0; i < 3; i++) { const px = x + (rnd() - .5) * (w - 1), pz = z + (rnd() - .5) * (d - 1); mk(g, G.col, M.amphora, px, y, pz, .22, .55, .22); mk(g, G.sph, M.amphora, px, y + .55, pz, .3, .3, .3); } }
  else if (r < .65) box(g, M.white2, x, z, 1.2, 1, 1.4, y), box(g, M.dark, x, z + .51, .5, .05, .3, y + .9);   // dovecote
  else if (r < .85 && w > 2.5) laundry(g, x - w / 2 + .4, z, x + w / 2 - .4, z, y + 1.5, .7), box(g, M.wood, x - w / 2 + .4, z, .08, .08, 1.6, y), box(g, M.wood, x + w / 2 - .4, z, .08, .08, 1.6, y);
  if (rnd() < .5) plant(g, x + w / 2 - .5, z + d / 2 - .5, y, .8);
  if (rnd() < .35) box(g, M.wood, x - w / 2 + .7, z - d / 2 + .6, .8, .6, .6, y);         // a crate
}
// Wooden scaffolding against a wall (facade at z, width w, height h), with plank decks every 2 m.
export function scaffold(g, x, z, w, h) {
  for (const s of [-1, 0, 1]) for (const dz of [.2, 1.3]) box(g, M.wood, x + s * (w / 2 - .1), z + dz, .1, .1, h + .8);
  for (let y = 2; y <= h; y += 2) { box(g, M.wood, x, z + .75, w, 1.2, .08, y); box(g, M.wood, x, z + 1.32, w, .05, .05, y + 1); }
  for (let y = 1; y < h; y += 2) { const b = mk(g, G.box, M.wood, x, y, z + 1.3, w * 1.05, .06, .06); b.rotation.z = Math.atan2(2, w); }
}
// A two-wheeled cart heaped with hay. Soft enough to jump into.
export function hayCart(g, x, z, ry = 0) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  box(c, M.wood, 0, 0, 1.8, 2.8, .25, .65);
  for (const s of [-1, 1]) { box(c, M.wood, s * .88, 0, .08, 2.8, .45, .9); const w = mk(c, G.disc, M.wood, s * 1.02, .55, .2, .55, .12, .55); w.rotation.z = Math.PI / 2; w.position.x = s * .96; }
  box(c, M.wood, 0, 2.2, .12, 1.8, .12, .45);
  mk(c, G.sph, M.hay, 0, 1.05, 0, 1.15, .95, 1.6);
  mk(c, G.sph, M.straw, .2, 1.45, -.3, .7, .55, .9);
}
// Amphorae, crates and sacks stacked against a wall.
export function stack(g, x, z, n = 4) {
  for (let i = 0; i < n; i++) {
    const r = rnd(), px = x + (i - n / 2) * .6;
    if (r < .45) { mk(g, G.col, M.amphora, px, 0, z, .2, .7, .2); mk(g, G.sph, M.amphora, px, .7, z, .26, .26, .26); }
    else if (r < .75) box(g, M.wood, px, z, .55, .55, .5 + rnd() * .3);
    else mk(g, G.sph, M.cloth, px, .3, z, .3, .35, .3);
  }
}
// An armory for a training ground: a store with a tiled roof, racks of spears and shields outside,
// helmets and armour on stands, and a quartermaster handing out kit. Front faces +z.
export function armoryHut(g, x, z, ry = 0, greek = false, name = 'Armory', desc) {
  const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; g.add(a);
  a.userData.info = { name, desc: desc || (greek ? 'The armory (hoplotheke): spears, round shields, helmets and practice weapons, issued for drill and counted back in afterwards.' : 'The armory (armamentarium): practice swords and wicker shields twice the weight of the real thing, spare pila, helmets and mail, issued by the quartermaster and counted back in.') };
  PICK(a);
  box(a, greek ? M.white2 : M.plaster2, 0, -1, 12, 5, 4.2); roof(a, greek ? M.roofB : M.roofC, 0, -1, 12, 5, 4.2, 1.6);
  box(a, M.dark, 0, 1.52, 2, .08, 2.6);
  for (const s of [-1, 1]) {                                                         // spear rack and shield rack
    const rx = s * 4;
    box(a, M.wood, rx, 2.2, 3, .12, .12, 1.4); for (const dx of [-1.4, 1.4]) box(a, M.wood, rx + dx, 2.2, .12, .12, 1.5);
    for (let k = 0; k < 7; k++) { const sp = mk(a, G.box, M.wood, rx - 1.2 + k * .4, 0, 2.35, .05, 2.6, .05); sp.rotation.x = -.18; box(a, M.iron, rx - 1.2 + k * .4, 2.35 - .47, .07, .07, .25, 2.55); }
    for (let k = 0; k < 3; k++) greek || k === 1 ? aspis(a, rx - .95 + k * .95, .5, 1.9, 0, .25) : scutum(a, rx - .95 + k * .95, .55, 1.85, 0, .25);
  }
  for (const dx of [-1.6, 1.6]) {                                                    // armour stands
    box(a, M.wood, dx, 3.6, .1, .1, 1.3); box(a, greek ? M.bronze : M.iron, dx, 3.6, .55, .3, .6, 1.05);
    mk(a, G.sph, greek ? M.bronze : M.iron, dx, 1.85, 3.6, .2, .22, .2); box(a, M.red, dx, 3.6, .05, .35, .18, 2.05);
  }
  shieldWall(a, 0, 1.52, 3.1, 8, 0, 1.2);
  box(a, M.wood, 0, 3.2, 1.8, .8, .9);
  marker(a, 0, 4.1, { kind: 'work', job: 'sell', look: greek ? 'hoplites' : 'legionaries' }, 0, Math.PI);
  return a;
}

// ---------------- arms and armour: shields, helmets, cuirasses, swords and the racks they hang on ----------------
const lam = c => new THREE.MeshLambertMaterial({ color: c });
export const AR = { bronze: lam(0xb48a46), bright: lam(0xd2a85a), iron: lam(0x8a9097), steel: lam(0xb0b6bc), black: lam(0x2a2420), red: lam(0x9c3324),
  blue: lam(0x2d4f7a), white: lam(0xe2d7b8), linen: lam(0xeee6d0), leather: lam(0x7a5232), bloom: lam(0x3a3430), hot: new THREE.MeshBasicMaterial({ color: 0xff8a3a }) };
const FACES = () => [AR.bronze, AR.bronze, AR.red, AR.blue, AR.black, AR.white];
export const EMBLEMS = ['lambda', 'club', 'star', 'gorgon', 'trident', 'bull', 'ring', 'none'];
// A hoplite shield (aspis): a bronze-faced bowl 0.9 m across with a rim, and a blazon on the face.
// The face looks along +z of its own group; tilt leans it back (as against a rack).
export function aspis(g, x, y, z, ry = 0, tilt = 0, face = pick(FACES()), emblem = pick(EMBLEMS)) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.order = 'YXZ'; s.rotation.set(-tilt, ry, 0); g.add(s);
  const d = (r, t, m, oz) => { const c = mk(s, G.disc, m, 0, 0, oz, r, t, r); c.rotation.x = Math.PI / 2; return c; };
  d(.47, .05, AR.bronze, 0); d(.42, .05, face, .02); d(.1, .03, AR.bronze, .07);
  const em = emblem === 'lambda' ? (face === AR.red ? AR.black : AR.red) : face === AR.bronze ? AR.black : face === AR.white ? AR.black : AR.bright, z0 = .07;
  const bar = (bx, by, w, h, rz) => { const b = mk(s, G.box, em, bx, by, z0, w, h, .02); b.rotation.z = rz; return b; };
  if (emblem === 'lambda') { bar(-.12, -.2, .06, .5, -.24); bar(.12, -.2, .06, .5, .24); }               // Lakedaimon: Sparta
  else if (emblem === 'club') { bar(-.12, -.24, .09, .52, -.55); mk(s, G.sph, em, .13, .13, z0, .09, .09, .02); }   // Herakles' club
  else if (emblem === 'star') { for (let k = 0; k < 8; k++) bar(0, 0, .05, .3, k * Math.PI / 4); }
  else if (emblem === 'gorgon') { d(.16, .02, AR.white, .06); d(.05, .02, AR.black, .075); }
  else if (emblem === 'trident') { bar(0, -.3, .04, .55, 0); bar(0, .18, .3, .04, 0); for (const k of [-.13, 0, .13]) bar(k, .18, .04, .14, 0); }
  else if (emblem === 'bull') { d(.12, .02, em, .06); bar(-.08, .08, .04, .18, .7); bar(.08, .08, .04, .18, -.7); }
  else if (emblem === 'ring') { d(.3, .02, em, .06); d(.26, .02, face, .065); }
  return s;
}
// A Roman scutum: a tall curved rectangle, red with a bronze boss.
export function scutum(g, x, y, z, ry = 0, tilt = 0, face = AR.red) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.order = 'YXZ'; s.rotation.set(-tilt, ry, 0); g.add(s);
  box(s, face, 0, 0, .66, .08, 1.05, -.52); box(s, AR.bright, 0, .05, .06, .02, .9, -.45); box(s, AR.bright, 0, .05, .5, .02, .05, -.02);
  mk(s, G.sph, AR.bright, 0, 0, .06, .1, .1, .06);
  return s;
}
// A wooden rack of shields leaning back on a rail. Front faces +z. greek = aspides; otherwise scuta with the odd aspis.
export function shieldRack(g, x, z, ry = 0, n = 6, greek = true) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  const L = n * 1.02;
  for (const s of [-1, 1]) box(r, M.wood, s * L / 2, -.35, .12, .12, 1.25);
  box(r, M.wood, 0, -.35, L + .2, .1, .1, 1.15); box(r, M.wood, 0, -.1, L + .2, .1, .1, .18);
  for (let i = 0; i < n; i++) { const sx = -L / 2 + .51 + i * 1.02; greek || rnd() < .25 ? aspis(r, sx, .55, -.1, 0, .32) : scutum(r, sx, .58, -.12, 0, .28); }
  return r;
}
// Shields hung in a row on a wall (the wall face at z, shields facing +z), as in a stoa or a mess hall.
export function shieldWall(g, x, z, y, n, ry = 0, step = 1.15) {
  const r = new THREE.Group(); r.position.set(x, y, z); r.rotation.y = ry; g.add(r);
  for (let i = 0; i < n; i++) aspis(r, (i - (n - 1) / 2) * step, 0, .02);
  return r;
}
// Two or three shields leaned against each other on the ground, with a spear or two.
export function shieldPile(g, x, z, ry = 0) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  aspis(r, 0, .46, 0, 0, .5); aspis(r, .25, .46, .45, Math.PI, .45); if (rnd() < .6) aspis(r, -.6, .46, .3, 1.8, .4);
  for (let k = 0; k < 2; k++) { const sp = mk(r, G.box, M.wood, .6 + k * .2, 0, .2, .05, 2.5, .05); sp.rotation.x = -.35; sp.rotation.z = .1; }
  return r;
}
// Helmets: corinthian (closed bronze, nose guard, crest), attic (open cheeks, crest), gallic (Roman iron, neck guard,
// brow ridge), montefortino (bronze bowl with a top knob). Sits with its base at y, face toward +z.
export function helmet(g, x, y, z, ry = 0, kind = 'corinthian', crest = true) {
  const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; g.add(h);
  const m = kind === 'gallic' ? AR.steel : AR.bronze;
  mk(h, G.dome, m, 0, .14, 0, .17, .19, .19);
  if (kind === 'corinthian') { box(h, m, 0, -.02, .34, .36, .2, 0); box(h, AR.black, 0, .13, .2, .04, .05, .1); box(h, m, 0, .16, .04, .05, .14, .02); }
  else if (kind === 'attic') { for (const s of [-1, 1]) box(h, m, s * .15, .04, .05, .16, .14, 0); box(h, m, 0, -.15, .3, .06, .16, 0); }
  else if (kind === 'gallic') { box(h, m, 0, -.17, .34, .14, .05, .1); box(h, m, 0, .16, .36, .04, .04, .2); for (const s of [-1, 1]) box(h, m, s * .16, .05, .04, .12, .16, -.02); }
  else { mk(h, G.cone, m, 0, .31, 0, .04, .07, .04); box(h, m, 0, -.15, .26, .06, .04, .1); }
  if (crest && kind !== 'montefortino') { box(h, kind === 'gallic' ? AR.red : pick([AR.red, AR.black, AR.white]), 0, 0, .05, .42, .12, .32); box(h, M.wood, 0, 0, .03, .1, .04, .3); }
  return h;
}
// Body armour on a wooden dummy. muscle (bronze, Greek), linothorax (layered linen with leather strips), segmentata
// (Roman iron bands), mail (Roman ring mail). Helmet on top, kind to match.
export function armourStand(g, x, z, ry = 0, kind = 'muscle') {
  const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; g.add(a);
  box(a, M.wood, 0, 0, .5, .5, .12); box(a, M.wood, 0, 0, .1, .1, 1.95);
  const body = { muscle: AR.bronze, linothorax: AR.linen, segmentata: AR.steel, mail: AR.iron }[kind];
  mk(a, G.col, body, 0, 1.05, 0, .24, .62, .18);
  if (kind === 'muscle') { for (const s of [-1, 1]) mk(a, G.sph, AR.bright, s * .1, 1.45, .12, .1, .08, .06); box(a, AR.bright, 0, .12, .05, .03, .3, 1.15); }
  if (kind === 'segmentata') for (let k = 0; k < 5; k++) box(a, AR.black, 0, 0, .5, .38, .02, 1.12 + k * .1);
  if (kind === 'mail') box(a, AR.black, 0, 0, .52, .4, .04, 1.05);
  if (kind === 'linothorax' || kind === 'muscle') for (let k = -3; k <= 3; k++) { const p = box(a, AR.leather, Math.sin(k * .42) * .26, Math.cos(k * .42) * .2, .09, .03, .28, .8); p.rotation.y = k * .42; }   // pteruges
  for (const s of [-1, 1]) box(a, body, s * .3, 0, .18, .22, .14, 1.55);                // shoulder pieces
  helmet(a, 0, 1.75, 0, 0, { muscle: 'corinthian', linothorax: 'attic', segmentata: 'gallic', mail: 'montefortino' }[kind]);
  return a;
}
// Swords: xiphos (Greek leaf blade), kopis (forward-curved chopper), gladius (Roman short sword), spatha (long cavalry sword).
// Lies along +y from a hilt at the origin; finish 0..1 runs from black forged blank to polished.
export function sword(g, x, y, z, ry = 0, rz = 0, kind = 'gladius', finish = 1) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.order = 'YXZ'; s.rotation.set(0, ry, rz); g.add(s);
  const bl = finish < .4 ? AR.bloom : finish < .8 ? AR.iron : AR.steel, len = { xiphos: .6, kopis: .62, gladius: .55, spatha: .85 }[kind];
  if (finish > .5) { box(s, M.wood, 0, 0, .04, .04, .12, -.12); box(s, AR.bright, 0, 0, .16, .05, .04, 0); mk(s, G.sph, AR.bright, 0, -.14, 0, .04, .03, .04); }
  if (kind === 'xiphos') { box(s, bl, 0, 0, .05, .015, len * .5, .02); box(s, bl, 0, 0, .065, .015, len * .5, len * .5); }
  else if (kind === 'kopis') { box(s, bl, 0, 0, .05, .015, len * .5, .02); const b = box(s, bl, .02, 0, .08, .015, len * .5, len * .45); b.rotation.z = -.25; }
  else box(s, bl, 0, 0, kind === 'gladius' ? .06 : .045, .015, len, .02);
  return s;
}
// A rack of spears, javelins and pikes standing upright against a rail. Front faces +z.
export function spearRack(g, x, z, ry = 0, n = 8, kinds = ['dory', 'pilum', 'sarissa']) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  const L = n * .32 + .4;
  for (const s of [-1, 1]) box(r, M.wood, s * L / 2, 0, .1, .1, 1.6);
  box(r, M.wood, 0, 0, L, .1, .1, 1.45); box(r, M.wood, 0, .1, L, .3, .08, .25);
  for (let i = 0; i < n; i++) {
    const k = kinds[i % kinds.length], len = k === 'sarissa' ? 5.2 : k === 'pilum' ? 2 : 2.5, sx = -L / 2 + .36 + i * .32;
    const sp = mk(r, G.box, M.wood, sx, .3, .1, .045, k === 'pilum' ? len * .6 : len, .045); sp.rotation.x = -.06;
    box(r, k === 'pilum' ? AR.iron : AR.steel, sx, .1 - Math.sin(.06) * len, k === 'pilum' ? .025 : .07, .03, k === 'pilum' ? len * .4 : .28, .3 + (k === 'pilum' ? len * .6 : len) - .02);
  }
  return r;
}
// Swords hung on pegs along a board on posts. Front faces +z.
export function swordRack(g, x, z, ry = 0, kinds = ['xiphos', 'kopis', 'gladius', 'spatha']) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  const L = kinds.length * .55 + .3;
  for (const s of [-1, 1]) box(r, M.wood, s * L / 2, 0, .1, .1, 1.6); box(r, M.wood, 0, -.02, L, .06, .9, .55);
  kinds.forEach((k, i) => sword(r, -L / 2 + .42 + i * .55, 1.35, .05, 0, Math.PI));
  return r;
}
// A smith's bench laid out with the stages of the work, left to right: an iron bloom, bars, a forged blank, a ground
// blade and a finished sword; a flat bronze disc, a half-raised bowl and a finished helmet. Front faces +z.
export function stagesBench(g, x, z, ry = 0) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  box(b, M.wood, 0, 0, 7, .95, .1, .78); for (const s of [-1, 1]) for (const t of [-1, 1]) box(b, M.wood, s * 3.3, t * .35, .12, .12, .78);
  const y = .88;
  mk(b, G.sph, AR.bloom, -3.1, y + .12, 0, .22, .16, .2);
  for (let k = 0; k < 3; k++) box(b, AR.iron, -2.5 + k * .1, 0, .05, .6, .04, y + k * .04);
  for (const [i, f, k] of [[0, .2, 'gladius'], [1, .6, 'gladius'], [2, 1, 'gladius'], [3, .3, 'xiphos'], [4, 1, 'xiphos']]) sword(b, -1.9 + i * .45, y + .02, .3, 0, 0, k, f).rotation.x = -Math.PI / 2;
  mk(b, G.disc, AR.bronze, .9, y, 0, .2, .01, .2); mk(b, G.dome, AR.bronze, 1.5, y, 0, .18, .08, .18);
  helmet(b, 2.15, y, 0, 0, 'attic', false); helmet(b, 2.75, y, 0, 0, 'corinthian');
  mk(b, G.sph, AR.hot, -.3, y + .03, .3, .25, .03, .04);                     // a glowing bar just out of the fire
  return b;
}
// An iron anchor hung on a wall: shank, stock across the top, two curved arms at the foot. Faces +z.
export function anchor(g, x, y, z, ry = 0, s = 1) {
  const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.y = ry; a.scale.setScalar(s); g.add(a);
  box(a, AR.iron, 0, 0, .14, .1, 2.2, -1.1); box(a, M.wood, 0, 0, 1.4, .16, .16, .9); mk(a, G.disc, AR.iron, 0, 1.15, 0, .16, .05, .16).rotation.x = Math.PI / 2;
  for (const sd of [-1, 1]) { const arm = mk(a, G.box, AR.iron, sd * .05, -1.12, 0, .12, .8, .1); arm.rotation.z = sd * 2.2; mk(a, G.cone, AR.iron, sd * .68, -.66, 0, .1, .22, .06).rotation.z = -sd * .6; }
}
// A ceremonial arch for a shipyard: marble piers with columns, a round archway, anchors on the piers, a gilded
// inscription, bronze rams (rostra) jutting from the attic and a bronze warship riding on top. Spans local x; faces +z.
export function shipArch(g, x, z, y, ry = 0, w = 14, name = 'Arch of the Shipwrights', desc) {
  const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.y = ry; g.add(a);
  a.userData.info = { name, desc: desc || 'A triumphal arch for the yard, paid for by the shipwrights\' guild. Romans celebrated sea victories this way: the speakers\' platform in the Forum was called the Rostra after the bronze rams of enemy ships fixed to it in 338 BC, and columns studded with rams honoured admirals.' }; PICK(a);
  const pw = 3, d = 3.4, r = (w - 2 * pw) / 2, hs = 6, top = hs + r + .4;
  for (const s of [-1, 1]) {
    const px = s * (w / 2 - pw / 2);
    box(a, M.stone, px, 0, pw + .5, d + .5, .9); box(a, M.marble, px, 0, pw, d, top);
    box(a, M.marble, px, 0, pw + .3, d + .3, .4, hs - .4);                                          // impost moulding
    for (const f of [-1, 1]) { mk(a, G.col, M.marble, px - s * .2, .9, f * (d / 2 + .3), .32, top - 1.6, .32); box(a, M.marble, px - s * .2, f * (d / 2 + .3), .9, .9, .35, top - .9); anchor(a, px + s * .6, 3.4, f * (d / 2 + .1), f > 0 ? 0 : Math.PI, .9); }
  }
  // the archway: stepped spandrels round a half-circle, with a ring of marble voussoirs
  for (let yy = 0; yy < r; yy += .5) { const gx = Math.sqrt(Math.max(0, r * r - (yy + .25) ** 2)); for (const s of [-1, 1]) box(a, M.marble, s * (gx + (r - gx) / 2), 0, r - gx + .05, d, .5, hs + yy); }
  for (let k = 0; k < 13; k++) { const t = (k + .5) / 13 * Math.PI, v = mk(a, G.box, M.stone, Math.cos(t) * (r + .2), hs + Math.sin(t) * (r + .2) - .3, 0, .7, .6, d + .1); v.rotation.z = t - Math.PI / 2; v.position.x = Math.cos(t) * (r + .25); v.position.y = hs + Math.sin(t) * (r + .25); }
  // attic with a gilded inscription and a bronze ram on each face
  box(a, M.marble, 0, 0, w + .6, d + .6, .5, top); box(a, M.marble, 0, 0, w, d, 2.6, top + .5); box(a, M.marble, 0, 0, w + .5, d + .5, .4, top + 3.1);
  for (const f of [-1, 1]) {
    box(a, AR.bright, 0, f * (d / 2 + .02), w * .55, .06, .9, top + 1.3);
    const ram = new THREE.Group(); ram.position.set(0, top + .6, f * (d / 2)); ram.rotation.y = f > 0 ? 0 : Math.PI; a.add(ram);
    box(ram, AR.bronze, 0, .5, .9, 1.6, .5, 0); for (const yy of [.05, .35]) box(ram, AR.bronze, 0, .6, 1.2, 1.2, .08, yy);
    mk(ram, G.cone, AR.bronze, 0, .25, 1.35, .3, .8, .3).rotation.x = Math.PI / 2;
  }
  // the bronze warship on top, oars out, sail set, with a Triton blowing a conch at each end
  const sh = new THREE.Group(); sh.position.y = top + 3.5; a.add(sh);
  box(sh, AR.bronze, 0, 0, w * .62, 1.3, .9, .2); for (const s of [-1, 1]) { const e = mk(sh, G.box, AR.bronze, s * w * .33, .6, 0, 1.6, .6, 1.1); e.rotation.z = s * .5; }
  mk(sh, G.cone, AR.bronze, w * .36, .3, 0, .3, 1, .3).rotation.z = -Math.PI / 2;
  for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) { const o = mk(sh, G.box, AR.bronze, k * .8, .6, s * .7, .06, .06, 1.6); o.rotation.x = s * .45; }
  box(sh, AR.bronze, 0, 0, .14, .14, 4.2, 1); box(sh, AR.bright, .1, 0, .08, 3.4, 2.4, 2.4);
  for (const s of [-1, 1]) { const tx = s * (w / 2 - .4); mk(a, G.col, AR.bronze, tx, top + 3.5, 0, .3, 1.4, .26); mk(a, G.sph, AR.bronze, tx, top + 5.1, 0, .22, .25, .22); mk(a, G.cone, AR.bright, tx - s * .3, top + 5.2, 0, .12, .6, .12).rotation.z = s * 1.2; }
  return a;
}
