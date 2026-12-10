// myth.js: the sea and the islands of the old stories. The Sirens' rocks, Charybdis, a shipwreck with mermaids,
// a pirate cove, and Aiaia, the Isle of Witches, with Circe's hall, a witches' village and a shrine of Hecate.
// Sea sites sit on the seabed (S.y < 0): `sea` is the water line in the site's frame.
import { THREE, M, rnd, pick, box, cyl, roof, column, steps, bld, tree, mk, G, marker } from '../kit.js';
import * as DT from './details.js';

function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const ROCK = lam(0x7d766a), DARKROCK = lam(0x4f4a44), WEED = lam(0x4a6a3a), BONE = lam(0xece4d0), PITCH = lam(0x2a2420);
const MOSS = lam(0x5a6a3a), HERB = lam(0x6a8a4a), BLOOM = lam(0x9a6ac0), SKY = lam(0x8ab0c8);
const GREENFIRE = new THREE.MeshBasicMaterial({ color: 0x7dff9a }), MOON = new THREE.MeshBasicMaterial({ color: 0xf4f0dc }), EMBER = new THREE.MeshBasicMaterial({ color: 0xffa040 });

// A lump of rock from y0 up to y1, built of a few overlapping spheres.
function crag(p, x, z, y0, y1, r, mat = ROCK) {
  const h = y1 - y0;
  mk(p, G.sph, mat, x, y0 + h * .35, z, r, h * .55, r * (.8 + rnd() * .4));
  mk(p, G.sph, mat, x + (rnd() - .5) * r, y0 + h * .7, z + (rnd() - .5) * r, r * .65, h * .32, r * .6);
  if (rnd() < .6) mk(p, G.sph, mat, x + (rnd() - .5) * r * 1.4, y0 + h * .25, z + (rnd() - .5) * r * 1.4, r * .7, h * .3, r * .7);
}

// ---------------- the Sirens ----------------
export function sirens(p, L, S) {
  const sea = -S.y, g = bld(p, 'Rocks of the Sirens', 'In the Odyssey (Book 12) the Sirens sit in a meadow heaped with the bones of men, singing to every passing ship. Circe warned Odysseus, so his crew stopped their ears with beeswax and tied him to the mast, and he heard the song and lived. Greek vase painters show them as birds with the heads of women.', 0, 0);
  crag(g, 0, 0, 0, sea + 7, 9); crag(g, 7, 5, 0, sea + 4, 6); crag(g, -6, 6, 0, sea + 3, 5, DARKROCK); crag(g, 3, -8, 0, sea + 2.5, 5);
  mk(g, G.disc, MOSS, 0, sea + 6.2, 0, 4.2, .3, 3.6);                                     // the meadow on top
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, r = rnd() * 3.4; box(g, BONE, Math.cos(a) * r, Math.sin(a) * r, .1, .5 + rnd() * .3, .08, sea + 6.5).rotation.y = rnd() * 3; }
  for (let i = 0; i < 4; i++) mk(g, G.sph, BONE, (rnd() - .5) * 5, sea + 6.6, (rnd() - .5) * 5, .14, .12, .16);
  for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = rnd() * 3.6; mk(g, G.cone, BLOOM, Math.cos(a) * r, sea + 6.4, Math.sin(a) * r, .12, .35, .12); }
  [[1.5, -1, 2.6], [-1.8, .6, -1.9], [.2, 2.4, -.4]].forEach(([x, z, ry]) => work(g, x, z, sea + 6.5, 'siren', ry));
  for (let i = 0; i < 4; i++) { const a = i * 1.6; box(g, PITCH, Math.cos(a) * 11, Math.sin(a) * 11, .3, 3 + rnd() * 2, .25, sea - .1).rotation.y = a; }   // wreckage
}

// ---------------- Charybdis ----------------
export function charybdis(p, L, S) {
  const sea = -S.y, g = bld(p, 'Charybdis', 'Charybdis swallowed the sea three times a day and spat it out again; across the strait Scylla snatched six men from every ship that passed. When Odysseus lost his raft to the whirl, he hung from the fig tree on this rock until the sea gave it back. Later writers placed the pair in the Strait of Messina between Italy and Sicily.', 0, 0);
  crag(g, 30, 0, 0, sea + 3.5, 6, DARKROCK); crag(g, 34, 5, 0, sea + 1.5, 4, DARKROCK);
  tree(g, 30, 0, 'olive', 1.1).position.y = sea + 3;
}

// ---------------- the shipwreck and its mermaids ----------------
export function shipwreck(p, L, S) {
  const sea = -S.y, g = bld(p, 'Shipwreck', 'A merchant ship that ran onto the reef, her back broken, the cargo of wine and oil spilling into the sea. Greek stories filled the sea with fish-tailed folk: Triton, son of Poseidon, blew a conch shell to calm or raise the waves, and the Nereids, fifty sea nymphs, rode the waves around him. The mermaids here are their cousins from later tales, and they have claimed the wreck as their own.', 0, 0);
  // the reef
  const perches = [];
  for (const [x, z, h, r] of [[-6, -4, 1.4, 4], [5, 6, .9, 3.4], [9, -6, 1.8, 3], [-10, 7, .6, 3.6], [0, 11, 1.2, 2.6], [-13, -9, .5, 2.6]]) {
    crag(g, x, z, 0, sea + h, r, rnd() < .5 ? ROCK : DARKROCK);
    mk(g, G.sph, WEED, x + .6, sea + .1, z + .4, r * .7, .3, r * .6);
    perches.push([x, z, sea + h * .9]);
  }
  // the bow, run up on the rocks and listing, ribs showing where the planks have gone
  const bow = new THREE.Group(); bow.position.set(-2, sea - 1.2, -1); bow.rotation.set(.18, .7, -.32); g.add(bow);
  box(bow, PITCH, 0, 0, 3.4, 9, .4, 0); box(bow, M.wood, 0, 4.2, .5, 1, 3.6, 0);                                  // keel and stem post
  for (let z = -4; z <= 3.5; z += 1.1) for (const s of [-1, 1]) {
    const k = 1 - Math.abs(z) / 5, rib = mk(bow, G.box, M.wood, s * (.9 + 1.2 * k), .2, z, .18, 2.8, .2); rib.rotation.z = -s * .45;
    if (z < 1 || s > 0) { const pl = mk(bow, G.box, PITCH, s * (1 + 1.2 * k), .4, z, .14, 2.2, 1.05); pl.rotation.z = -s * .45; }
  }
  box(bow, M.wood, 0, -1, 2.6, 5, .15, 2.4);                                                                      // what is left of the deck
  // the broken mast across the rocks and the torn sail trailing in the water
  const mast = mk(g, G.col, M.wood, 2, sea + .2, 2, .2, 10, .2); mast.rotation.set(1.35, -.9, 0);
  const sail = mk(g, G.box, M.linen, 6, sea - .05, 5, 6, .05, 4.2); sail.rotation.set(.06, .6, .04);
  // the stern, sunk to the rail, and the cargo
  const st = new THREE.Group(); st.position.set(8, sea - 2.4, -10); st.rotation.set(-.12, .5, .25); g.add(st);
  box(st, PITCH, 0, 0, 4, 6, 2.6, 0); box(st, M.wood, 0, -3, .5, .6, 4.4, 0); const tail = mk(st, G.box, M.wood, 0, 3.6, -3.4, .4, .4, 1.6); tail.rotation.x = .6;
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 3 + rnd() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r, am = mk(g, G.col, M.amphora, x, sea - .3 + rnd() * .3, z, .24, .9, .24); am.rotation.set((rnd() - .5) * 3, rnd() * 3, (rnd() - .5) * 3); }
  for (let i = 0; i < 4; i++) box(g, M.wood, (rnd() - .5) * 18, (rnd() - .5) * 18, .9, .9, .7, sea - .45).rotation.y = rnd() * 3;
  // a sea chest of coins that the mermaids keep on the highest rock
  const [cx, cz, cy] = perches[2];
  box(g, M.wood, cx, cz, .9, .6, .55, cy + .3); box(g, M.gold, cx, cz, .8, .5, .2, cy + .8); mk(g, G.sph, M.gold, cx + .7, cy + .4, cz + .2, .3, .15, .3);
  perches.forEach(([x, z, y], i) => { if (i !== 2) work(g, x, z, y + .1, 'mermaid', rnd() * 6.28); });
  marker(g, 0, 0, { kind: 'mermaids', n: 5, r: 18 }, sea);
}

// ---------------- the pirate cove ----------------
// Site frame: local +z looks out of the cove to the open sea, local -z is the land.
export function pirateCove(p, L, S) {
  const gy = grounder(S), sea = -S.y, at = (x, z) => Math.max(gy(x, z), sea + .3);
  const g = bld(p, 'Pirate cove', 'A hidden anchorage behind the rocks, the kind Cilician pirates used. In 75 BC pirates seized the young Julius Caesar and held him for 38 days; he joked that he would come back and crucify them, raised his ransom of 50 talents, then did exactly that. By 67 BC the pirates were so bold that Rome gave Pompey extraordinary powers, and he swept them from the Mediterranean in three months.', 0, 0, S.ry || 0);
  let shore = 0; for (let z = -30; z < 40; z += .5) if (gy(0, z) < sea + .2) { shore = z; break; }
  // rock walls on both sides of the cove and sea stacks at its mouth hide it from passing ships
  for (const s of [-1, 1]) for (let z = shore - 6; z < shore + 70; z += 6) crag(g, s * (24 + rnd() * 4 + z * .08), z, Math.min(gy(s * 26, z), sea) - 2, sea + 8 + rnd() * 6 - Math.max(0, z - shore) * .06, 5 + rnd() * 2, rnd() < .5 ? ROCK : DARKROCK);
  for (const [x, z, h] of [[-16, shore + 78, 14], [14, shore + 84, 11], [26, shore + 76, 8]]) crag(g, x, z, sea - 12, sea + h, 4.5, DARKROCK);
  // the jetty and the ship
  const deck = sea + 1.3;
  box(g, M.wood, -6, shore + 7, 3, 22, .3, deck);
  for (let z = shore - 3; z <= shore + 18; z += 3.5) for (const sx of [-7.4, -4.6]) box(g, M.wood, sx, z, .3, .3, 5, sea - 3.6);
  marker(g, 1.5, shore + 12, { kind: 'ship', type: 'pirate', moored: true }, sea, Math.PI / 2 + .06);
  marker(g, -12, shore + 4, { kind: 'boat' }, sea, Math.PI / 2 + .3);
  // the grotto in the cliff where the plunder is kept
  const gr = bld(g, 'Pirates\' grotto', 'The plunder: chests of coin, bolts of purple cloth, silver plate, amphorae of the best wine, and a bronze statue taken from some temple. Pirates also took people, for ransom or to sell at the slave market on Delos, which could handle ten thousand sales in a day.', 18, shore - 10);
  const gy0 = at(18, shore - 10);
  mk(gr, G.dome, ROCK, 0, gy0 - .5, 0, 8, 9, 7); mk(gr, G.dome, DARKROCK, -1, gy0 + 4, -1, 5, 5, 4.5);
  mk(gr, G.box, M.dark, -6.6, gy0, 0, .2, 3.6, 4, 0);                                                            // the cave mouth
  for (let k = 0; k < 5; k++) box(gr, M.wood, -7.6 - (k % 2) * .9, -1.6 + k * .8, .8, .6, .55, gy0);
  for (let k = 0; k < 3; k++) { box(gr, M.gold, -7.6, -1.6 + k * 1.6, .7, .5, .22, gy0 + .55); }
  mk(gr, G.cone, M.gold, -9.2, gy0, 1.6, .7, .6, .7); mk(gr, G.cone, M.gold, -9.4, gy0, -1.8, .5, .4, .5);
  for (let k = 0; k < 6; k++) mk(gr, G.col, M.amphora, -9.6 + (k % 3) * .5, gy0, 3 + ((k / 3) | 0) * .5, .22, .8, .22);
  box(gr, M.purple, -8.6, -3.4, 1.4, .6, .35, gy0); box(gr, M.purple, -8.6, -3.4, 1.2, .5, .3, gy0 + .35);
  const stat = new THREE.Group(); stat.position.set(-10, gy0, 4.6); stat.rotation.set(0, .4, .25); gr.add(stat);
  mk(stat, G.col, M.bronze, 0, 0, 0, .28, 1.8, .22); mk(stat, G.sph, M.bronze, 0, 2, 0, .22, .25, .22);
  // huts on stilts along the shore, a tavern under an old sail, a lookout, the captain's tent
  for (const [x, z, ry] of [[-22, shore - 10, .3], [-14, shore - 16, -.1], [-26, shore - 2, .6]]) {
    const y = at(x, z), h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; g.add(h);
    for (const [a, b] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) box(h, M.wood, a, b, .25, .25, 1.6, -.4);
    box(h, M.wood, 0, 0, 4.6, 3.8, .2, 1.2); box(h, M.mud, 0, 0, 4, 3.2, 2.2, 1.4); roof(h, M.thatch, 0, 0, 4, 3.2, 3.6, 1.4);
    box(h, M.dark, 0, 1.62, .9, .1, 1.5, 1.4); box(h, M.wood, 0, 2.6, .8, 1.6, .1, .8).rotation.x = .5;
  }
  const tv = bld(g, 'Pirates\' tavern', 'Wine from someone else\'s cargo, dice, and arguments over shares. Pirate crews split their takings by rules agreed before they sailed.', -2, shore - 13);
  const ty = at(-2, shore - 13);
  for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) box(tv, M.wood, a, b, .25, .25, 3, ty);
  const aw = mk(tv, G.box, PITCH, 0, ty + 3, 0, 9, .08, 7); aw.rotation.z = .05;
  for (const x of [-2, 2]) { box(tv, M.wood, x, 0, 2.4, 1, .8, ty); for (let k = 0; k < 3; k++) mk(tv, G.col, M.amphora, x - .6 + k * .6, ty + .8, (rnd() - .5) * .4, .1, .3, .1); }
  [[-2, -1.1, 0], [-2, 1.1, Math.PI], [2, -1.1, 0], [2, 1.1, Math.PI], [-3.6, 0, Math.PI / 2]].forEach(([x, z, ry]) => work(tv, x, z, ty, 'drink', ry, { look: 'pirate' }));
  work(tv, 3.6, 2, ty, 'sell', -Math.PI / 2, { look: 'pirate' });
  for (let k = 0; k < 8; k++) box(g, M.wood, 6 + (k % 4) * .7, shore - 4 + ((k / 4) | 0) * .7, .6, .6, .5, at(6, shore - 4)).rotation.y = rnd();
  // lookout on the north rocks with a signal fire
  const lx = -27, lz = shore + 26, ly = sea + 10;
  const lo = bld(g, 'Lookout', 'A pirate watches the sea lanes for fat merchant ships, and for warships.', lx, lz);
  for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) box(lo, M.wood, a, b, .25, .25, 4, ly);
  box(lo, M.wood, 0, 0, 3, 3, .2, ly + 4); for (const [a, b, w, d] of [[0, -1.4, 3, .1], [0, 1.4, 3, .1], [-1.4, 0, .1, 3], [1.4, 0, .1, 3]]) box(lo, M.wood, a, b, w, d, .9, ly + 4.2);
  mk(lo, G.disc, M.dark, 2.6, ly + 4, 0, .6, .15, .6); mk(lo, G.sph, EMBER, 2.6, ly + 4.2, 0, .35, .3, .35);
  work(lo, 0, .4, ly + 4.2, 'watch', 0, { look: 'pirate' });
  // the crew at work and at play
  work(g, -6, shore + 14, deck, 'carry', 0, { load: 'basket', look: 'pirate', floor: 1.6, route: [[0, 0], [0, -14], [12, -22], [17, -24], [12, -22], [0, -14]] });
  work(g, -6, shore + 2, deck, 'carry', 0, { load: 'basket', look: 'pirate', floor: 1.6, route: [[0, 0], [0, -6], [12, -14], [17, -12], [12, -14], [0, -6]] });
  marker(g, -14, shore - 6, { kind: 'spar', a: 'pirate', b: 'pirate' }, at(-14, shore - 6));
  work(g, 6, shore - 8, at(6, shore - 8), 'master', 0, { look: 'captain', route: [[0, 0], [-12, 6], [-12, 18], [0, 6], [8, -4]] });
  const ct = bld(g, 'Captain\'s tent', 'The captain\'s share was the biggest. In the ancient sea the line between trader, raider and navy was thin: many cities hired pirates in wartime.', 8, shore - 22);
  const cty = at(8, shore - 22); roof(ct, M.red, 0, 0, 4.4, 5, cty, 2.6, true, 0); box(ct, M.wood, 0, 3.2, 1.6, .9, .8, cty); box(ct, M.gold, 0, 3.2, .8, .4, .1, cty + .8);
  mk(g, G.disc, M.dark, -8, at(-8, shore - 4) + .05, shore - 4, 1, .1, 1); mk(g, G.sph, M.fire, -8, at(-8, shore - 4) + .2, shore - 4, .45, .3, .45);
  marker(g, -8, shore - 4, { kind: 'crowd', r: 2.2, n: 4, sit: true }, at(-8, shore - 4));
}

// ---------------- Aiaia, the Isle of Witches ----------------
const WITCH = 'witch';
// Circe's hall: a stone house in a forest glade, tame wolves and lions at the door, a sty full of pigs that were once men.
export function circeHall(p, L, S) {
  const R = S.r, g = bld(p, 'Hall of Circe', 'Circe, daughter of the Sun, lived on the island of Aiaia in a hall of polished stone in a forest clearing. Odysseus\'s scouts found wolves and mountain lions round her door, wagging their tails like dogs, for she had bewitched them. She sang at her great loom, gave the men cheese, barley and honey in wine laced with her drugs, and turned them into pigs. The god Hermes gave Odysseus a herb called moly to protect him, and in the end she turned his men back and kept them all as guests for a year.', 0, 0);
  box(g, M.lawn, 0, 0, 2 * R, 2 * R, .08);
  const H = 6;
  box(g, M.marble, 0, -4, 18, 11, .6); steps(g, M.marble, 0, 2.6, 8, 2.6, 3, .2, .35, 0);
  box(g, lam(0xd8d0c4), 0, -5, 16, 9, H, .6); roof(g, M.roofB, 0, -5, 16, 9, H + .6, 2.4);
  for (let x = -7; x <= 7; x += 2.8) column(g, x, 1, .6, H - .2, .28);
  box(g, M.marble, 0, -1.5, 16.4, 6, .5, H + .2); roof(g, M.roofB, 0, -1.5, 16.4, 6, H + .7, 1.2);
  box(g, M.dark, 0, -.48, 2.2, .1, 3.2, .6); for (const x of [-4.5, 4.5]) box(g, WARMLIGHT, x, -.48, 1, .1, 1.4, 2.2);
  // the loom under the porch, Circe weaving and singing
  const lx = -4.5, lz = 1;
  for (const s of [-1, 1]) box(g, M.wood, lx + s * 1.3, lz, .15, .15, 2.6, .6); box(g, M.wood, lx, lz, 2.8, .15, .15, 3.1);
  box(g, M.purple, lx, lz, 2.4, .04, 1.9, 1.1);
  work(g, lx, lz + .9, .6, 'weave', Math.PI, { look: 'circe' });
  // tame wolves and lions lounging round the door
  marker(g, 0, 8, { kind: 'beasts', animal: 'wolf', n: 4, r: 7 }, 0);
  marker(g, 4, 9, { kind: 'beasts', animal: 'lion', n: 2, r: 5 }, 0);
  // the pigsty
  const st = bld(g, 'Pigsty', 'Odysseus\'s crewmen, turned into pigs. They kept their human minds and wept in the sty while Circe threw them acorns.', -12, 10);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; box(st, M.wood, Math.cos(a) * 5, Math.sin(a) * 4, .16, .16, 1.1); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; mk(st, G.box, M.wood, Math.cos(a) * 5, .8, Math.sin(a) * 4, .08, .08, 2.6, -a + Math.PI / 2); }
  box(st, M.dirt, 0, 0, 9, 7, .1); roof(st, M.thatch, 3, -2.6, 3, 2.2, 1.1, 1);
  marker(st, 0, 0, { kind: 'beasts', animal: 'pig', n: 9, r: 3.6 }, .1);
  // herb beds and the wood all round
  for (let k = 0; k < 4; k++) { const x = 9 + (k % 2) * 4, z = 6 + ((k / 2) | 0) * 4; box(g, M.dirt, x, z, 3, 2.6, .15); for (let i = 0; i < 6; i++) mk(g, G.cone, k % 2 ? BLOOM : HERB, x - 1 + (i % 3), .15, z - .7 + ((i / 3) | 0) * 1.4, .25, .55, .25); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = R + 3 + rnd() * 20; tree(g, Math.cos(a) * r, Math.sin(a) * r, rnd() < .6 ? 'oak' : 'pine', .9 + rnd() * .4); }
  marker(g, 0, -5, { kind: 'eagle', r: 14, h: 22, c: 0x1c1c24 });
}
const WARMLIGHT = new THREE.MeshBasicMaterial({ color: 0xffc070 });

// The witches' village: crooked huts down the slope to the shore, cauldrons on green fires, herbs drying,
// and a ring of standing stones where the witches draw down the moon.
export function witchVillage(p, L, S) {
  const gy = grounder(S), R = S.r, sea = -S.y, at = (x, z) => Math.max(gy(x, z), sea + .3);
  const g = bld(p, 'Witches\' village', 'Greek and Roman writers were sure that witches were real. The witches of Thessaly could draw the moon down from the sky with their spells; Medea of Colchis, a priestess of Hecate, brewed herbs that made Jason fireproof and turned an old ram young again. Witches gathered herbs by moonlight, worked at crossroads and graves, and sold love charms and curse tablets.', 0, 0);
  // the huts
  const spots = [[-14, -10], [-4, -16], [8, -14], [16, -4], [-16, 4], [12, 8], [-6, 12]];
  spots.forEach(([x, z], i) => {
    const y = at(x, z), h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(0, Math.atan2(-x, -z), (rnd() - .5) * .08); g.add(h);
    box(h, DARKROCK, 0, 0, 4.4, 4, .8, -.6); box(h, i % 2 ? lam(0x5a4a3a) : lam(0x4a4038), 0, 0, 3.8, 3.4, 2.4, .2);
    const r = roof(h, M.thatch, 0, 0, 3.8, 3.4, 2.6, 2.6); r.rotation.z = (rnd() - .5) * .15;
    box(h, M.dark, 0, 1.72, .9, .1, 1.6, .2); box(h, GREENFIRE, 1.2, 1.72, .4, .1, .4, 1.4);
    for (let k = 0; k < 4; k++) mk(h, G.col, HERB, -1.4 + k * .5, 2.1, 1.9, .06, .4, .06);            // herbs hung under the eaves
    box(h, M.wood, 0, 1.9, 3.6, .08, .08, 2.5);
  });
  // cauldrons on green fires
  [[-4, -4], [5, -2], [0, 5]].forEach(([x, z], i) => {
    const y = at(x, z);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; mk(g, G.sph, ROCK, x + Math.cos(a) * .9, y, z + Math.sin(a) * .9, .25, .2, .25); }
    mk(g, G.cone, GREENFIRE, x, y, z, .5, 1, .5); mk(g, G.sph, M.dark, x, y + .9, z, .6, .45, .6); mk(g, G.disc, GREENFIRE, x, y + 1.25, z, .45, .05, .45);
    work(g, x, z + 1.1, y, 'stir', Math.PI, { look: WITCH });
    if (i === 1) work(g, x + 1.1, z, y, 'sell', -Math.PI / 2, { look: WITCH });
  });
  // drying racks and herb beds
  for (const [x, z] of [[10, -9], [-11, -3]]) {
    const y = at(x, z);
    for (const s of [-1, 1]) box(g, M.wood, x + s * 1.4, z, .12, .12, 1.9, y); box(g, M.wood, x, z, 3, .1, .1, y + 1.8);
    for (let k = 0; k < 7; k++) mk(g, G.cone, k % 2 ? HERB : BLOOM, x - 1.2 + k * .4, y + 1.1, z, .1, .7, .1);
  }
  // the stone ring and the moon drawn down into it
  const sx = 0, sz = -8, sy = at(sx, sz);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, x = sx + Math.cos(a) * 5, z = sz + Math.sin(a) * 5; mk(g, G.box, DARKROCK, x, at(x, z) - .2, z, .7, 2.2 + (k % 3) * .5, .45, -a); }
  box(g, ROCK, sx, sz, 1.4, 1, .9, sy);
  marker(g, sx, sz, { kind: 'orbs', n: 1, r: 0, c: 0xf4f0dc, s: 3.4 }, sy + 7);
  marker(g, sx, sz, { kind: 'dance', n: 7, r: 3.6, look: WITCH }, sy);
  // the landing
  let best = null; for (let a = 0; a < 6.28 && !best; a += .15) for (let r = 10; r < 50; r += 1) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (gy(x, z) < sea + .4) { best = [x, z, a]; break; } }
  if (best) marker(g, best[0] * 1.05, best[1] * 1.05, { kind: 'boat' }, sea, -best[2]);
  // the witches' market, where sailors trade food and wine for charms, and Circe's pigsty (her guests' old companions)
  const my = at(6, 17), mt = bld(g, 'Witches\' market', 'A few stalls by the landing: fish, bread and wine from passing ships traded for herbs, charms and potions.', 6, 17); mt.position.y = my;
  for (const s of [-1, 1]) { box(mt, M.wood, s * 2.2, 0, 2.6, 1, .9); box(mt, M.awning2, s * 2.2, 0, 3, 1.6, .08, 2.2); for (const t of [-1, 1]) box(mt, M.wood, s * 2.2 + t * 1.3, 0, .1, .1, 2.2); }
  work(mt, 0, 1.2, 0, 'sell', Math.PI, { look: WITCH });
  const py = at(-18, 14), pg = bld(g, 'Pigsty', 'Circe\'s pigsty. In the Odyssey she turned Odysseus\'s crew into swine with a potion, and only the herb moly, a gift from Hermes, saved Odysseus himself.', -18, 14); pg.position.y = py;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; box(pg, M.wood, Math.cos(a) * 3, Math.sin(a) * 3, .14, .14, 1.1); }
  box(pg, M.wood, 0, -2, 3, 1.6, 1.4); roof(pg, M.thatch, 0, -2, 3, 1.6, 1.4, .8);
  for (let k = 0; k < 4; k++) mk(pg, G.sph, lam(0xd8a0a0), -1.2 + k * .8, .4, .8, .45, .35, .3);
  marker(g, 0, 0, { kind: 'eagle', r: 18, h: 20, c: 0x1c1c24 });
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, r = R + rnd() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r; if (gy(x, z) > sea + 2) tree(g, x, z, rnd() < .5 ? 'oak' : 'pine', .8 + rnd() * .4).position.y = gy(x, z); }
}

// Hecate's shrine at a meeting of three paths: a three-bodied statue round a pillar, torches and offerings.
export function hecateShrine(p, L, S) {
  const g = bld(p, 'Shrine of Hecate', 'Hecate, goddess of crossroads, magic, the moon and ghosts. Her statues, called hekataia, showed her as three women standing back to back so she could watch all three roads at once. People left suppers for her at crossroads at the new moon, and witches called on her before every spell.', 0, 0);
  box(g, M.pave, 0, 0, 2 * S.r - 1, 2 * S.r - 1, .15);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; mk(g, G.box, M.dirt, Math.sin(a) * 6, .05, Math.cos(a) * 6, 2.4, .1, 8, a); }
  steps(g, DARKROCK, 0, 0, 3.4, 3.4, 2, .3, .3, .15);
  cyl(g, DARKROCK, 0, 0, .35, 3.6, .75);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2, x = Math.sin(a) * .55, z = Math.cos(a) * .55;
    mk(g, G.col, lam(0x2f2d30), x, .75, z, .3, 2.2, .26); mk(g, G.sph, lam(0x2f2d30), x, 3.2, z, .2, .24, .2);
    const t = mk(g, G.col, M.wood, x + Math.sin(a) * .35, 2.2, z + Math.cos(a) * .35, .05, .9, .05); t.rotation.set(Math.cos(a) * .3, 0, -Math.sin(a) * .3);
    mk(g, G.sph, EMBER, x + Math.sin(a) * .5, 3.15, z + Math.cos(a) * .5, .14, .22, .14);
  }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + .5; box(g, M.wood, Math.cos(a) * 3, Math.sin(a) * 3, .12, .12, 1.8, .15); mk(g, G.sph, EMBER, Math.cos(a) * 3, 2, Math.sin(a) * 3, .16, .26, .16); }
  for (let k = 0; k < 5; k++) mk(g, G.disc, M.amphora, (rnd() - .5) * 3, .15, 2 + rnd(), .25, .08, .25);
  work(g, 0, 3.4, .15, 'priest', 0, { look: WITCH, route: [[0, 0], [2.6, -1.8], [0, -3.4], [-2.6, -1.8]] });
}
