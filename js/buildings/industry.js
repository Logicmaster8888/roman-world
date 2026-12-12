// industry.js: the workplaces of the countryside, one for every trade that needs its own ground.
// The winery and the olive farm, the iron, copper and silver mines, the smelter and the Forge of Vulcan,
// the marble quarry and the stonemasons' yard, terrace farms, the potters' kilns, the glassworks,
// the purple dye works, the salt pans, the ropewalk, the apiary, the bronze foundry and the fullery.
// Each one is a site (world.js) and a place in society.js that buys its inputs and sells what it makes.
import { THREE, M, rnd, pick, ROOFS, box, cyl, roof, bld, tree, mk, G, marker } from '../kit.js';
import * as DT from './details.js';

const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const RUST = lam(0x8a4a2a), VERDIGRIS = lam(0x4f8a6a), GALENA = lam(0x8f949a), SLAG = lam(0x2c2622), CHAR = lam(0x231c18);
const LAVA = new THREE.MeshBasicMaterial({ color: 0xff5a1a }), EMBER = new THREE.MeshBasicMaterial({ color: 0xffa040 });
const GLASS = lam(0x9fd8d0, { transparent: true, opacity: .6 }), GLASS2 = lam(0x5aa0c8, { transparent: true, opacity: .6 });
const SALT = lam(0xf4f2ec), BRINE = lam(0x7fb6c8), SHELL = lam(0xe8d8cc), HEMP = lam(0x8a9a4a), ROPE = lam(0xb89a64), CLAY = lam(0xa8643c);
const HIVE = lam(0xb4865a), BLOOM = [lam(0xd86a9a), lam(0xe8c84a), lam(0xf0f0f0), lam(0x9a6ad0)], GRAPE = lam(0x4a2a5a), TILE = lam(0xb85a36);
const BRONZE = lam(0xb07a3a), DARKROCK = lam(0x4a423c), ROCK = M.mazeStone;

function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);
const amphora = (g, x, z, y = 0, s = 1) => { mk(g, G.col, M.amphora, x, y, z, .2 * s, .7 * s, .2 * s); mk(g, G.sph, M.amphora, x, y + .7 * s, z, .26 * s, .26 * s, .26 * s); };
const dolium = (g, x, z, y = 0, s = 1) => mk(g, G.sph, CLAY, x, y + .2 * s, z, .9 * s, .8 * s, .9 * s);
function shed(g, x, z, w, d, h, mat = M.roofB, wall = M.plaster2, open = true) {
  if (open) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.wood, x + sx * (w / 2 - .2), z + sz * (d / 2 - .2), .3, .3, h); box(g, wall, x, z - d / 2 + .2, w, .4, h); }
  else box(g, wall, x, z, w, d, h);
  roof(g, mat, x, z, w, d, h, Math.min(w, d) * .28);
}
function fence(g, x0, z0, x1, z1, y = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2.5)), a = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) box(g, M.wood, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .16, .16, 1.2, y);
  mk(g, G.box, M.wood, (x0 + x1) / 2, y + .9, (z0 + z1) / 2, .08, .08, len, a);
}

// ---------------- the winery ----------------
// Vines trained on stakes, the press house with its treading floor and lever press, and the cellar of half-buried dolia.
export function winery(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Winery', 'A wine estate. Grapes are picked in September, trodden in the press house, pressed again under a great lever, and the must ferments for months in dolia sunk in the ground. Columella and Pliny wrote whole books on the vine; Falernian from Campania was the most famous Roman wine.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  // the vineyard: rows of vines on stakes, with a path down the middle
  const vy = bld(g, 'Vineyard', 'Vines trained on stakes and cross-poles (the jugum), a row every two and a half metres. A good Roman vineyard gave about 600 litres of wine to the iugerum, a quarter of a hectare. The vine dressers prune in winter and pick in early autumn.', -R / 2 - 1, 0);
  const vw = R - 4;
  for (let x = -vw / 2 + 1; x < vw / 2; x += 2.6) for (let z = -R + 3; z < R - 3; z += 1.7) {
    if (Math.abs(z) < 1.6) continue;
    box(vy, M.wood, x, z, .08, .08, 1.7);
    mk(vy, G.box, M.vine, x, .35, z, .75, 1.1, 1.3);
    if (rnd() < .35) mk(vy, G.sph, GRAPE, x + (rnd() < .5 ? .4 : -.4), .6, z, .16, .22, .16);
  }
  for (let x = -vw / 2 + 1; x < vw / 2; x += 2.6) for (const s of [-1, 1]) mk(vy, G.box, M.wood, x, 1.6, s * (R / 2 + .8), .05, .05, R - 5);
  for (let k = 0; k < 4; k++) work(vy, -vw / 2 + 2.3 + k * 5.2, -R / 2 + k * 6, 0, 'cut', Math.PI / 2, { look: 'farmer' });
  for (let k = 0; k < 3; k++) work(g, -6, -R + 6 + k * 14, 0, 'carry', 0, { load: 'basket', look: 'farmer', route: [[0, 0], [-10, 2 - k * 4], [-4, 0], [12, -8 + k * 3]] });
  // the press house: treading floor (calcatorium) and a lever press (torcular) with its stone counterweight
  const ph = bld(g, 'Press house', 'The press house (torcularium). Barefoot treaders crush the grapes on a raised floor and the juice runs to a vat below. The skins then go under a beam twelve metres long, hinged at one end and pulled down by a windlass and a stone weight, for a second, rougher pressing.', 16, -12);
  box(ph, M.plaster2, 0, -4.6, 18, .6, 5); for (const s of [-1, 1]) box(ph, M.plaster2, s * 8.7, 0, .6, 9.6, 5);
  roof(ph, M.roofA, 0, 0, 18, 9.8, 5, 2.4);
  box(ph, M.stone, -4.5, 0, 5, 4, 1); box(ph, GRAPE, -4.5, 0, 4.4, 3.4, .1, 1); box(ph, M.stone, -4.5, 2.6, 2.4, 1.2, .5);
  for (const [x, z] of [[-5.5, -.8], [-3.6, .6], [-4.6, 1]]) work(ph, x, z, 1.1, 'tread', rnd() * 6, { look: 'farmer' });
  const beam = mk(ph, G.box, M.wood, 3, 2.3, 0, 10, .55, .55); beam.rotation.z = -.12;
  box(ph, M.wood, -1.6, 0, .7, .7, 4); box(ph, M.stone, 3, 0, 3, 3, .8); mk(ph, G.disc, GRAPE, 3, .8, 0, 1.2, .2, 1.2);
  box(ph, M.stone, 7.6, 0, 1.6, 1.6, 1.2); cyl(ph, M.wood, 7.6, 0, .25, 3.4, 1.2);
  work(ph, 6.5, 1.4, 0, 'stir', -Math.PI / 2, { look: 'farmer' });
  // the cellar (cella vinaria): an open court of dolia sunk to the shoulder, lids on, and amphorae ready for market
  const ce = bld(g, 'Wine cellar', 'The cella vinaria. The new wine ferments in great clay dolia sunk in the earth to keep it cool, sealed with pitch and lids. In spring it is drawn off into amphorae for sale. Pompeii\'s Villa Regina still has its 18 dolia in the ground.', 16, 12);
  box(ce, M.plaster, 0, -5.7, 18, .5, 2.6); box(ce, M.plaster, 0, 5.7, 18, .5, 2.6); box(ce, M.plaster, -8.7, 0, .5, 11.4, 2.6); box(ce, M.plaster, 8.7, 2.5, .5, 6.4, 2.6);
  for (let x = -6.5; x <= 6.5; x += 2.6) for (const z of [-2.6, .4, 3.4]) { dolium(ce, x, z, -.6); mk(ce, G.disc, M.stone, x, .2, z, .55, .1, .55); }
  for (let k = 0; k < 8; k++) amphora(ce, 7.6, -4.6 + k * .6);
  work(ce, 5, -1, 0, 'sell', Math.PI / 2, { look: 'farmer' });
  // the vintner's house
  const vh = bld(g, 'Vintner\'s house', 'The vintner and his family live on the estate, with a shrine to Bacchus by the door.', 30, 0);
  box(vh, M.plaster, 0, 0, 8, 10, 4.2); roof(vh, M.roofC, 0, 0, 8, 10, 4.2, 1.8); box(vh, M.dark, -4.05, 0, .1, 1.2, 2.2);
  DT.plant(vh, -4.6, 1.6); DT.plant(vh, -4.6, -1.6);
  DT.hayCart(g, 4, 4, 0);
  for (let k = 0; k < 4; k++) tree(g, 26 + (k % 2) * 6, -R + 6 + ((k / 2) | 0) * 6, 'cypress', .8);
}

// ---------------- the olive farm ----------------
// An olive grove in rows, the mill (trapetum) turned by a donkey, the beam press and the oil store.
export function oliveFarm(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Olive farm', 'An olive estate. The trees take fifteen years to bear well and then crop for centuries. Olives are knocked from the branches with poles in late autumn: some are cured in brine to eat, most go to the mill and the press. Oil lit the lamps, cooked the food, cleaned the body at the baths and carried the perfumes.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  const gr = bld(g, 'Olive grove', 'Olive trees planted about eight metres apart in rows, with barley sown between them while the trees are young. One tree gives about 20 kg of olives in a good year, and 5 kg of oil.', -8, -2);
  for (let x = -R + 4; x < R - 18; x += 7.5) for (let z = -R + 4; z < R - 4; z += 7.5) { tree(gr, x + rnd() * .6, z + rnd() * .6, 'olive', .75 + rnd() * .3); }
  mk(gr, G.box, M.dirt, 0, 0, 0, .2, .02, .2);
  for (let k = 0; k < 4; k++) work(gr, -R + 8 + k * 11, -6 + (k % 2) * 12, 0, 'cut', rnd() * 6, { look: 'farmer' });
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) mk(gr, G.sph, M.linen, -R + 10 + k * 15 + i * .7, .05, 2 + k * 4, .6, .05, .6);   // cloths spread under the trees to catch the olives
  for (let k = 0; k < 3; k++) work(g, 10, -R + 10 + k * 12, 0, 'carry', 0, { load: 'basket', look: 'farmer', route: [[0, 0], [-14, -4 + k * 6], [-6, 0], [10, 8 - k * 4]] });
  // the mill and press house
  const pr = bld(g, 'Olive press', 'The trapetum, a stone basin with two half-round millstones on a turning beam, crushes the olives without cracking the bitter stones. The paste is packed in rope baskets and pressed under a weighted beam. The first, cold pressing gives the best oil.', 26, -10);
  box(pr, M.plaster2, 0, -4.4, 14, .6, 4.6); box(pr, M.plaster2, 6.7, 0, .6, 9.2, 4.6);
  roof(pr, M.roofB, 0, 0, 14, 9.4, 4.6, 2);
  mk(pr, G.disc, M.stone, -3.5, 0, 0, 2.4, .9, 2.4); mk(pr, G.disc, M.dark, -3.5, .05, 0, 2, .9, 2); cyl(pr, M.stone, -3.5, 0, .35, 2.2);
  for (const s of [-1, 1]) { const st = mk(pr, G.disc, M.stone, -3.5 + s * .9, 1.4, 0, .8, .5, .8); st.rotation.z = Math.PI / 2; }
  marker(pr, -3.5, 0, { kind: 'mill', r: 2.8 }, .1);
  const bm = mk(pr, G.box, M.wood, 2.6, 2, 0, 7, .5, .5); bm.rotation.z = -.1;
  box(pr, M.stone, 2.2, 0, 2.2, 2.2, .7); for (let k = 0; k < 3; k++) mk(pr, G.disc, ROPE, 2.2, .7 + k * .3, 0, .7, .28, .7);
  box(pr, M.stone, 5.6, 0, 1.4, 1.4, 1); work(pr, 4.6, 1.4, 0, 'stir', -Math.PI / 2, { look: 'farmer' });
  // the oil store: dolia and a stack of amphorae ready for market, and a stall for table olives
  const st = bld(g, 'Oil store', 'Oil keeps in sealed dolia and travels in round amphorae. Spain shipped so much oil to Rome that the broken jars built a hill, Monte Testaccio, from 53 million of them.', 26, 12);
  box(st, M.plaster, 0, 0, 12, 8, 3.6); roof(st, M.roofA, 0, 0, 12, 8, 3.6, 1.6); box(st, M.dark, -6.05, 0, .1, 1.6, 2.4);
  for (let k = 0; k < 10; k++) amphora(g, 19 + (k % 5) * .6, 6 + ((k / 5) | 0) * .7, 0, 1.1);
  box(g, M.wood, 19, 18, 3, 1, .9); for (let k = 0; k < 3; k++) mk(g, G.col, M.olivev, 18 + k, .9, 18, .3, .3, .3);
  work(g, 19, 19.1, 0, 'sell', Math.PI, { look: 'farmer' });
  const fh = bld(g, 'Olive grower\'s house', 'The grower\'s farmhouse, with the year\'s first oil in a jar by the hearth.', R - 4, R - 8);
  box(fh, M.plaster2, 0, 0, 7, 6, 3.6); roof(fh, M.thatch, 0, 0, 7, 6, 3.6, 1.8); box(fh, M.dark, 0, 3.05, 1.1, .1, 2.1);
  DT.hayCart(g, 14, 2, Math.PI / 2);
}

// ---------------- mines for iron, copper and silver ----------------
// Cut into the hill: the adit with its timbers, ore heaps in the metal's colour, a crushing floor and the miners' huts.
function oreMine(p, S, name, desc, ORE, extra) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, name, desc, 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .08);
  const ax = R - 2, ay = gy(ax + 6, 0);
  box(g, M.dark, ax, 0, 5, 3.2, 3.2, -.2);
  for (const s of [-1, 1]) box(g, M.wood, ax - 2.4, s * 1.8, .45, .45, 3.6, -.2);
  box(g, M.wood, ax - 2.4, 0, .5, 4.2, .5, 3.4);
  mk(g, G.sph, DARKROCK, ax + 4, Math.max(ay - 3, 0), 0, 6, Math.max(ay, 6), 8);
  for (let k = 0; k < 6; k++) mk(g, G.sph, ORE, ax + 1 + rnd() * 2, 1 + rnd() * 3, -3 + rnd() * 6, .5, .4, .5);   // the vein showing in the rock
  for (let x = ax - 12; x < ax - 2; x += 1) box(g, M.wood, x, 0, .2, 1.6, .1);                                  // plank track
  const cart = new THREE.Group(); cart.position.set(ax - 8, 0, 0); g.add(cart);
  box(cart, M.wood, 0, 0, 1.6, 1, .7, .3); mk(cart, G.sph, ORE, 0, 1, 0, .7, .35, .45);
  mk(g, G.cone, ORE, -R + 6, 0, -R + 6, 4.5, 3.5, 4.5); mk(g, G.cone, DARKROCK, -R + 5, 0, R - 6, 3.5, 2.6, 3.5);
  for (let i = 0; i < 3; i++) { box(g, M.stone, -2 + i * 2.6, -R + 5, 1.2, 1.2, .9); work(g, -2 + i * 2.6, -R + 6.1, 0, 'smith', Math.PI, { look: 'miner' }); }
  for (let k = 0; k < 3; k++) work(g, ax - 4, -1 + k, 0, 'carry', 0, { load: 'basket', look: 'miner', route: [[0, 0], [2, 0], [-10 - k * 3, -6], [-12, -8], [-10 - k * 3, -6]] });
  const hut = bld(g, 'Miners\' huts', 'Stone huts where the miners sleep. Most miners in the Roman world were enslaved people or convicts; free miners worked under contract in Spain and in the Balkans.', -R + 5, 0);
  box(hut, M.stone, 0, 0, 6, 9, 3); roof(hut, M.thatch, 0, 0, 6, 9, 3, 1.6);
  extra && extra(g, R, gy);
}
export function ironMine(p, L, S) {
  oreMine(p, S, 'Iron mine', 'An iron mine. Iron ore (red haematite and brown limonite) is broken out with picks and wedges, carried out in baskets, crushed and sent to the smelter. Elba and Noricum were Rome\'s great iron country: Noric steel was prized for swords.', RUST,
    (g, R) => { for (let k = 0; k < 5; k++) box(g, RUST, 4 + k * 1.2, R - 4, 1, 1, .6 + k * .1); });
}
export function copperMine(p, L, S) {
  oreMine(p, S, 'Copper mine', 'A copper mine. Green malachite and blue azurite mark the vein. Cyprus gave copper its Latin name (cuprum); Rio Tinto in Spain was mined by Romans who drained the galleries with wooden waterwheels. Copper and tin make bronze, and copper makes the as coins.', VERDIGRIS,
    (g, R) => { const w = new THREE.Group(); w.position.set(4, 3, R - 5); g.add(w); const r = mk(w, G.disc, M.wood, 0, 0, 0, 2.6, .5, 2.6); r.rotation.x = Math.PI / 2; work(g, 4, R - 3.2, 0, 'tread', 0, { look: 'miner' }); });
}
export function silverMine(p, L, S) {
  oreMine(p, S, 'Silver mine', 'A silver mine. The silver comes out of galena, a heavy grey lead ore; the lead is burned away in a hearth (cupellation) to leave pure silver. The mines of Laurion paid for the Athenian fleet that won at Salamis, and the denarius was struck from Spanish silver.', GALENA,
    (g, R) => { const tb = mk(g, G.box, M.stone, 4, .5, R - 5, 6, .3, 2.6); tb.rotation.z = .08; box(g, M.water, 7.4, R - 5, 1.2, 2.6, .4, .1); work(g, 4, R - 3.2, 0, 'scrape', Math.PI, { look: 'miner' }); });
}

// ---------------- the smelter ----------------
export function smelter(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Smelter', 'The smelting works. Ore and charcoal go into clay shaft furnaces in layers; bellows drive the fire hot enough to melt the metal out, and the slag runs off. Iron comes out as a spongy bloom that the smiths hammer clean; copper and tin are melted together into bronze ingots.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  for (let k = 0; k < 3; k++) {
    const x = -8 + k * 8, z = -6;
    cyl(g, CLAY, x, z, 1.5, 3.6); cyl(g, M.dark, x, z, 1, .3, 3.6); mk(g, G.sph, LAVA, x, 3.7, z, .6, .25, .6);
    mk(g, G.sph, EMBER, x, .5, z + 1.4, .4, .35, .3);
    box(g, M.wood, x + 2, z, 1.4, 1, .8); work(g, x + 2, z + 1.2, 0, 'bellows', Math.PI, { look: 'smith' });
  }
  shed(g, 0, -12, 26, 6, 4.2);
  for (let i = 0; i < 10; i++) mk(g, G.sph, SLAG, 10 + rnd() * 5, .1, 2 + rnd() * 6, .7 + rnd() * .6, .4, .7 + rnd() * .6);
  mk(g, G.cone, RUST, -12, 0, 4, 3, 2.2, 3); mk(g, G.cone, VERDIGRIS, -12, 0, 11, 2.4, 1.8, 2.4);
  // ingots stacked on a rack
  box(g, M.wood, 2, 8, 4, 1.4, .9);
  for (let k = 0; k < 12; k++) box(g, k % 3 ? M.iron : BRONZE, .6 + (k % 6) * .55, 7.7 + ((k / 6) | 0) * .6, .45, .3, .14, .9);
  work(g, 2, 9.4, 0, 'sell', Math.PI, { look: 'smith' });
  for (let k = 0; k < 2; k++) work(g, -10, 6 + k * 3, 0, 'carry', 0, { load: 'basket', look: 'miner', route: [[0, 0], [2, -9], [8, -10], [2, -9]] });
  // the charcoal burners' mounds beside the works
  const cm = bld(g, 'Charcoal mound', 'Wood stacked in a dome, covered with turf and earth and left to smoulder for days without air. Charcoal burns hotter than wood: the smelter eats more of it than anyone.', 12, R - 6);
  for (const [x, z] of [[-3, 0], [3, 0]]) { mk(cm, G.dome, CHAR, x, 0, z, 2.6, 2, 2.6); mk(cm, G.sph, M.dark, x, 2, z, .3, .3, .3); }
  for (let k = 0; k < 8; k++) box(cm, M.wood, -6 + k * .5, -2.6, .3, 2.4, .3);
  work(cm, 0, 2, 0, 'stir', Math.PI, { look: 'logger' });
}

// ---------------- the Forge of Vulcan ----------------
// High on the mountain, where the rock is hot: a vent of molten lava, the forge hall and anvils ringing.
export function lavaForge(p, L, S) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, 'Forge of Vulcan', 'Vulcan (Hephaestus to the Greeks) worked his forge under a volcano, with the one-eyed Cyclopes at his bellows; the Romans placed it under Etna or on the Aeolian island of Vulcano, which gave volcanoes their name. Here smiths quench lava-forged blades in the mountain spring: the finest and dearest steel on the islands.', 0, 0, S.ry || 0);
  box(g, DARKROCK, 0, 0, 2 * R, 2 * R, .1);
  // the vent: a ring of black rock round a pool of glowing lava, and a channel running to the forge
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; mk(g, G.sph, SLAG, -6 + Math.cos(a) * 3.6, .2, -4 + Math.sin(a) * 3.6, 1.2, .9 + rnd() * .6, 1.2); }
  mk(g, G.disc, LAVA, -6, .15, -4, 3, .25, 3); mk(g, G.sph, EMBER, -6, .3, -4, 1.4, .4, 1.4);
  box(g, LAVA, -1.5, -2, 6, .8, .12, .1); box(g, SLAG, -1.5, -2.6, 6, .3, .4); box(g, SLAG, -1.5, -1.4, 6, .3, .4);
  marker(g, -6, -4, { kind: 'orbs', n: 3, r: 1.6, c: 0xff7a2a, s: .5 }, 2.5);
  // the forge hall: thick dark stone, open to the vent
  const fh = bld(g, 'Lava forge hall', 'The forge hall. Blades are folded and hammered at the anvils, heated in the lava channel, and quenched in the trough of cold spring water.', 6, 2);
  box(fh, DARKROCK, 0, -4, 12, 1, 5.5); box(fh, DARKROCK, 5.5, 0, 1, 9, 5.5); box(fh, DARKROCK, -5.5, 2.5, 1, 4, 5.5);
  roof(fh, M.roofC, 0, 0, 12, 9, 5.5, 2);
  for (let k = 0; k < 3; k++) { const x = -3 + k * 3; box(fh, M.iron, x, 0, .9, .5, .9); work(fh, x, 1, 0, 'smith', Math.PI, { look: 'smith', sparks: true }); }
  box(fh, M.stone, 3.5, 2.6, 3, 1, .8); box(fh, M.water, 3.5, 2.6, 2.6, .7, .05, .78);
  DT.swordRack(fh, -3, -3.2, 0, ['spatha', 'gladius', 'xiphos', 'kopis']);
  DT.swordRack(fh, 2, -3.2, 0, ['gladius', 'spatha', 'kopis', 'xiphos']);
  work(g, 8, 8, 0, 'sell', Math.PI, { look: 'smith' });
  box(g, M.wood, 8, 7, 3, 1, .9); for (let k = 0; k < 3; k++) DT.sword(g, 7 + k, 1, 7, Math.PI / 2, 0, 'spatha', 2);
}

// ---------------- the marble quarry ----------------
export function quarry(p, L, S) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, 'Marble quarry', 'A marble quarry. Quarrymen cut channels round each block with picks, drive in wooden wedges and soak them so they swell and split the stone free. Blocks slide down on sledges and timber rollers. Carrara\'s white marble built imperial Rome; Athens took its marble from Mount Pentelikon.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .08);
  // stepped cut faces into the hill (uphill is +x)
  for (let k = 0; k < 5; k++) box(g, M.marble, R - 4 - k * 2.6, 0, 3, 2 * R - 6 - k * 3, 3 + k * 3.2 + Math.max(0, gy(R, 0)), 0);
  for (let k = 0; k < 4; k++) box(g, M.white2, R - 8 - k * 2.6, -R / 2 + k * 3, 1.2, 2, 1.1, 3 + (3 - k) * 3.2 - .2);
  // cut blocks, a sledge and the crane
  for (let k = 0; k < 7; k++) box(g, M.marble, -R + 5 + (k % 4) * 3.2, -R + 5 + ((k / 4) | 0) * 3, 2.4, 1.6, 1.4);
  box(g, M.wood, -4, 6, 1.8, 3.6, .3); box(g, M.marble, -4, 6, 1.6, 2.4, 1.2, .3);
  for (const s of [-1, 1]) box(g, M.wood, -4 + s * .7, 3, .15, 2.4, .15);
  const cr = new THREE.Group(); cr.position.set(2, 0, -8); g.add(cr);
  for (const s of [-1, 1]) { const l = mk(cr, G.box, M.wood, s * 1.6, 0, 0, .3, 9, .3); l.rotation.z = -s * .17; }
  const wh = mk(cr, G.disc, M.wood, 0, 2, -1.4, 2.2, .5, 2.2); wh.rotation.x = Math.PI / 2;
  box(cr, M.dark, 0, 0, .05, .05, 6.4, 1.8);
  work(cr, 0, -1.4, .5, 'tread', 0, { look: 'miner' });
  for (let k = 0; k < 4; k++) work(g, R - 8 - k * 2.6, -R / 2 + k * 3 + 1.4, 3 + (3 - k) * 3.2 + .9, 'smith', -Math.PI / 2, { look: 'miner' });
  work(g, -6, 9, 0, 'carry', 0, { look: 'miner', route: [[0, 0], [6, -8], [-6, -10], [0, 0]] });
  const hut = bld(g, 'Quarrymen\'s huts', 'The quarrymen\'s huts, white with stone dust.', -R + 5, R - 6);
  box(hut, M.stone, 0, 0, 8, 5, 2.8); roof(hut, M.thatch, 0, 0, 8, 5, 2.8, 1.4);
}

// ---------------- the stonemasons' yard ----------------
export function masonYard(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Stonemasons\' yard', 'The stonemasons\' yard (officina lapidaria). Blocks from the quarry are squared, column drums turned and fluted, capitals carved with acanthus leaves, and inscriptions cut in neat capitals. Sculptors work alongside on statues for the temples and the rich.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  shed(g, 0, -R + 4, 2 * R - 4, 6, 4, M.roofA);
  for (let k = 0; k < 5; k++) { const x = -R + 5 + k * 5; box(g, M.marble, x, -2, 2.2, 1.6, 1); work(g, x, -.8, 0, 'smith', Math.PI, { look: 'worker' }); }
  for (let k = 0; k < 4; k++) mk(g, G.col, M.marble, -8 + k * 2.4, 0, 5, .7, 1.2, .7);
  mk(g, G.box, M.marble, 4, 0, 5, 1.6, .6, 1.6); for (let k = 0; k < 4; k++) mk(g, G.sph, M.marble, 3.4 + (k % 2) * 1.2, .7, 4.4 + ((k / 2) | 0) * 1.2, .35, .3, .35);   // a Corinthian capital half done
  const st = new THREE.Group(); st.position.set(9, 0, 4); g.add(st);
  box(st, M.marble, 0, 0, 1.2, 1.2, .8); mk(st, G.col, M.marble, 0, .8, 0, .35, 1.4, .3); mk(st, G.sph, M.marble, 0, 2.4, 0, .25, .28, .25);   // a statue in the rough
  work(g, 10.2, 4, 0, 'smith', -Math.PI / 2, { look: 'worker' });
  box(g, M.marble, -8, 10, 4, .4, 1.4); work(g, -8, 11, 0, 'cut', Math.PI, { look: 'worker' });       // an inscription being cut
}

// ---------------- terrace farms ----------------
// Stepped fields cut into the mountainside, held up by dry-stone walls, with a farmhouse at the top.
export function terraceFarm(p, L, S) {
  const gy = grounder(S), R = S.r, step = 1.6;
  const g = bld(p, 'Terraces', 'Terraces cut into the mountainside and held up by dry-stone walls, so the rain soaks in instead of washing the soil away. Barley, vines and fruit trees grow on the narrow steps; goats graze the rough slopes above.', 0, 0, S.ry || 0);
  const lo = Math.min(...[-R, 0, R].flatMap(x => [-R, 0, R].map(z => gy(x, z))));
  for (let x = -R + 3; x < R - 2; x += 6) for (let z = -R + 3; z < R - 2; z += 6) {
    if (Math.hypot(x, z) > R - 2) continue;
    const y = Math.max(lo, Math.floor(gy(x, z) / step) * step);
    box(g, M.terrace, x, z, 6.05, 6.05, y - lo + .5, lo - .5);
    const crop = (Math.abs(Math.round(x / 6)) + Math.abs(Math.round(z / 6))) % 3;
    if (x > R - 10 && z > R - 10) continue;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const cx = x - 2 + i * 2, cz = z - 2 + j * 2;
      if (crop === 0) mk(g, G.cone, M.hay, cx, y, cz, .5, 1, .5);
      else if (crop === 1) mk(g, G.box, M.vine, cx, y, cz, .6, 1, .9);
      else if (i === 1 && j === 1) tree(g, cx, cz, 'olive', .55).position.y = y;
    }
  }
  const fy = Math.max(lo, Math.floor(gy(R - 7, R - 7) / step) * step);
  const fh = bld(g, 'Terrace farm', 'The terrace farmer\'s house, stone below and plaster above, with a goat pen.', R - 7, R - 7);
  fh.position.y = fy; box(fh, M.stone, 0, 0, 6, 5, 3.2); roof(fh, M.thatch, 0, 0, 6, 5, 3.2, 1.6); box(fh, M.dark, 0, 2.55, 1, .1, 2);
  marker(g, -R / 2, -R / 2, { kind: 'herd', n: 6, r: 8, animal: 'sheep' }, gy(-R / 2, -R / 2));
  for (let k = 0; k < 3; k++) { const x = -R / 2 + k * 8, z = k * 4 - 4; work(g, x, z, Math.max(lo, Math.floor(gy(x, z) / step) * step), 'cut', rnd() * 6, { look: 'farmer' }); }
}

// ---------------- the potters' kilns ----------------
export function kilns(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Potters\' kilns', 'A pottery works (figlina): clay dug from the pit, trodden and left to age, thrown on the wheel, dried in the sun and fired in domed kilns. Besides pots and lamps the figlina makes roof tiles and bricks, each stamped with the maker\'s name.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  for (let k = 0; k < 3; k++) {
    const x = -10 + k * 8, z = -8;
    mk(g, G.dome, CLAY, x, 0, z, 2.6, 2.8, 2.6); cyl(g, M.dark, x, z, .5, .4, 2.6);
    box(g, M.dark, x, z + 2.4, 1, .4, .9); mk(g, G.sph, EMBER, x, .4, z + 2.5, .35, .3, .2);
    for (let i = 0; i < 6; i++) box(g, M.wood, x + 2.6 + (i % 2) * .3, z - 1 + i * .4, .25, 1.8, .25);
    work(g, x, z + 3.4, 0, 'stir', Math.PI, { look: 'worker' });
  }
  shed(g, 8, 6, 12, 6, 3.4, M.roofB);
  for (let k = 0; k < 3; k++) { cyl(g, M.wood, 4.5 + k * 3.4, 6, .55, .7); mk(g, G.col, CLAY, 4.5 + k * 3.4, .7, 6, .22, .4, .22); work(g, 4.5 + k * 3.4, 7, 0, 'grind', Math.PI, { look: 'worker' }); }
  // drying racks of pots and stacks of roof tiles
  for (let r = 0; r < 2; r++) { box(g, M.wood, -6, 4 + r * 3, 7, .8, .9); for (let k = 0; k < 10; k++) { const x = -9 + k * .66; mk(g, G.col, k % 3 ? M.amphora : CLAY, x, .9, 4 + r * 3, .2, .45, .2); } }
  for (let k = 0; k < 5; k++) box(g, TILE, -12 + k * 1.3, 12, 1, .8, 1.2);
  box(g, M.water, 12, -8, 6, 6, .1, -.3); mk(g, G.cone, CLAY, 12, 0, -13, 2.4, 1.2, 2.4);       // the clay pit and a heap of dug clay
  work(g, 10, -5, 0, 'tread', 0, { look: 'worker' });
  work(g, -2, 12, 0, 'sell', Math.PI, { look: 'worker' });
}

// ---------------- the glassworks ----------------
export function glassworks(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Glassworks', 'A glassworks (officina vitraria). Glassblowing was invented on the Syrian coast in the 1st century BC and turned glass from a luxury into a cheap, everyday thing: cups, bottles, flasks and window panes. Sand and soda melt in a beehive furnace; the blower gathers a gob on an iron pipe and blows.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  shed(g, 0, -2, 2 * R - 4, 12, 4.6, M.roofC);
  mk(g, G.dome, CLAY, 0, 0, -3, 2.8, 3.2, 2.8); cyl(g, M.dark, 0, -3, .45, .6, 3.1);
  for (const a of [0, 2.1, 4.2]) mk(g, G.sph, EMBER, Math.sin(a) * 2.6, 1.2, -3 + Math.cos(a) * 2.6, .4, .35, .4);
  for (const [x, z, ry] of [[-3.6, 0, -2.4], [3.6, 0, 2.4], [0, 1.4, Math.PI]]) { work(g, x, z, 0, 'stir', ry, { look: 'worker' }); }
  box(g, M.wood, -6, 3, 3, 1, .9); box(g, M.wood, 6, 3, 3, 1, .9);
  for (let k = 0; k < 14; k++) { const x = -7.2 + (k % 7) * .4 + (k > 6 ? 12 : 0), m = k % 2 ? GLASS : GLASS2; mk(g, G.col, m, x, .9, 3, .14, .35, .14); mk(g, G.sph, m, x, 1.3, 3, .16, .16, .16); }
  mk(g, G.cone, M.sand, -7, 0, -8, 2, 1.2, 2);
  work(g, 6, 4.2, 0, 'sell', Math.PI, { look: 'worker' });
}

// ---------------- the purple dye works ----------------
export function dyeWorks(p, L, S) {
  const gy = grounder(S), R = S.r - 2;
  const g = bld(p, 'Dye works', 'A purple dye works by the sea. Murex sea snails are crushed and left to steep in salt in lead vats; ten thousand snails give a single gram of dye. Tyrian purple never fades, and cost more than gold: only senators wore the purple stripe, and only the emperor a whole purple cloak. The works stank, so they stood outside towns.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
    const x = -9 + k * 4, z = -6 + r * 5;
    cyl(g, M.stone, x, z, 1.3, 1); mk(g, G.disc, M.purple, x, .9, z, 1.1, .1, 1.1);
    if (k % 2 === r) work(g, x + 1.6, z, 0, 'stir', -Math.PI / 2, { look: 'worker' });
  }
  for (let k = 0; k < 6; k++) mk(g, G.cone, SHELL, 8 + rnd() * 5, 0, -8 + k * 1.8, 1 + rnd(), .7 + rnd() * .4, 1 + rnd());   // heaps of crushed murex shells
  for (let r = 0; r < 3; r++) { for (const s of [-1, 1]) box(g, M.wood, s * 8, 6 + r * 2.4, .12, .12, 2.4); const y = 2.2; mk(g, G.box, M.dark, 0, y, 6 + r * 2.4, 16, .03, .03);
    for (let k = 0; k < 9; k++) mk(g, G.box, k % 3 ? M.purple : M.red, -7 + k * 1.75, y - .7, 6 + r * 2.4, 1.2, 1.3, .03); }
  const sh = bld(g, 'Dyer\'s shed', 'Where the dyed wool and cloth are rinsed, dried and sold by the pound.', -10, 10);
  box(sh, M.plaster2, 0, 0, 6, 5, 3); roof(sh, M.roofB, 0, 0, 6, 5, 3, 1.4);
  work(g, -6, 10, 0, 'sell', Math.PI / 2, { look: 'worker' });
  for (let k = 0; k < 2; k++) work(g, 10, 4 + k * 2, 0, 'carry', 0, { load: 'basket', look: 'sailor', route: [[0, 0], [6, 2], [-2, -4], [0, -8]] });
}

// ---------------- the salt pans ----------------
export function saltPans(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Salt pans', 'The salt pans (salinae). Sea water is let into shallow clay beds and left for the sun to dry, then the salt is raked into white heaps. Salt preserved fish and meat, made garum and cheese, and fed the animals; the Via Salaria, the salt road, is one of Rome\'s oldest roads, and the word salary may come from it.', 0, 0, S.ry || 0);
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const x = i * 6, z = j * 6, done = (i + j + 9) % 3 === 0;
    box(g, M.dirt, x, z, 6, 6, .3, -.1); box(g, done ? SALT : BRINE, x, z, 5.2, 5.2, .05, .2);
  }
  for (let k = 0; k < 6; k++) mk(g, G.cone, SALT, -18 + k * 3.2, .2, R - 3, 1.2, 1.4, 1.2);
  for (let k = 0; k < 4; k++) work(g, -12 + k * 8, -3 + (k % 2) * 6, .25, 'scrape', rnd() * 6, { look: 'worker' });
  const sh = bld(g, 'Salt store', 'Salt in sacks, sold by the modius to the fish salters, the cheesemakers and the butchers.', 20, R - 4);
  box(sh, M.wood, 0, 0, 6, 4, 2.6); roof(sh, M.thatch, 0, 0, 6, 4, 2.6, 1.3);
  for (let k = 0; k < 4; k++) mk(g, G.sph, M.cloth, 16 + k * .7, .3, R - 2, .35, .4, .35);
  work(g, 16, R - 6, 0, 'sell', Math.PI, { look: 'worker' });
}

// ---------------- the ropewalk ----------------
export function ropewalk(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Ropewalk', 'A ropewalk: a long shed where hemp and flax fibres are spun into yarn and the yarns twisted together, walked backwards the whole length of the shed. A trireme needed miles of rope for its rigging and the great girdle (hypozoma) that held the hull together.', 0, 0, S.ry || 0);
  const len = 2 * R - 4;
  box(g, M.dirt, 0, -2, len, 6, .06);
  for (let x = -len / 2; x <= len / 2; x += 4) for (const s of [-1, 1]) box(g, M.wood, x, -2 + s * 2.6, .25, .25, 2.8);
  roof(g, M.thatch, 0, -2, len, 5.6, 2.8, 1.4);
  for (const z of [-3, -2, -1]) box(g, ROPE, 0, z, len - 2, .08, .08, 1);
  for (let x = -len / 2 + 2; x < len / 2; x += 6) box(g, M.wood, x, -2, .15, 2.6, .1, .9);
  const wh = mk(g, G.disc, M.wood, -len / 2 - .5, 1.2, -2, 1, .2, 1); wh.rotation.z = Math.PI / 2;
  work(g, -len / 2 + .5, -2, 0, 'stir', Math.PI / 2, { look: 'worker' });
  for (let k = 0; k < 3; k++) work(g, -len / 2 + 8 + k * 14, -2, 0, 'carry', -Math.PI / 2, { look: 'worker', route: [[0, 0], [len - 16 - k * 14, 0]] });
  // the hemp field and coils ready for the shipyards
  for (let x = -len / 2 + 2; x < len / 2 - 8; x += 1.5) for (let z = 4; z < R - 1; z += 1.5) mk(g, G.cone, HEMP, x + rnd() * .5, 0, z + rnd() * .5, .35, 1.6 + rnd() * .5, .35);
  for (let k = 0; k < 6; k++) mk(g, G.disc, ROPE, len / 2 - 4 + (k % 3) * 1.4, .05 + ((k / 3) | 0) * .3, 6, .6, .3, .6);
  work(g, len / 2 - 3, 4, 0, 'sell', Math.PI, { look: 'worker' });
}

// ---------------- the apiary ----------------
export function apiary(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Apiary', 'An apiary (alvearium). The hives are clay tubes and wicker skeps laid on stone benches facing the morning sun, among thyme and flowers. Honey was the only sweetener; wax made writing tablets, candles, seals and the encaustic paint of portraits. Virgil gave a whole book of his Georgics to bees.', 0, 0, S.ry || 0);
  box(g, M.garden, 0, 0, 2 * R, 2 * R, .06);
  for (let r = 0; r < 3; r++) {
    const z = -6 + r * 5; box(g, M.stone, -2, z, 12, 1, .6);
    for (let k = 0; k < 7; k++) { const h = mk(g, G.col, HIVE, -7 + k * 1.7, .9, z, .4, 1.3, .4); h.rotation.z = Math.PI / 2; h.position.x += .65; }
  }
  for (let k = 0; k < 40; k++) { const x = (rnd() - .5) * 2 * (R - 1), z = (rnd() - .5) * 2 * (R - 1); if (Math.abs(z + 1) < 9 && Math.abs(x + 2) < 8) continue; mk(g, G.sph, pick(BLOOM), x, .25, z, .3, .25, .3); }
  marker(g, -2, -1, { kind: 'orbs', n: 10, r: 6, c: 0xe8c040, s: .06 }, 1.4);
  const hh = bld(g, 'Honey house', 'Where the combs are cut and the honey drained into jars, and the wax melted into cakes.', 8, 8);
  box(hh, M.plaster2, 0, 0, 5, 4, 2.8); roof(hh, M.roofA, 0, 0, 5, 4, 2.8, 1.2);
  for (let k = 0; k < 5; k++) mk(g, G.col, M.amphora, 5 + k * .5, 0, 11, .18, .45, .18);
  work(g, -2, 4.4, 0, 'stir', Math.PI, { look: 'farmer' }); work(g, 5.4, 10.4, 0, 'sell', Math.PI, { look: 'farmer' });
}

// ---------------- the bronze foundry ----------------
export function foundry(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Bronze foundry', 'A bronze foundry. Statues are cast hollow by the lost-wax method: a clay core, a wax skin modelled in detail, a clay mould over it, then the wax melted out and molten bronze poured in. Lamps, mirrors, pots, buckles and armour fittings are cast in stone moulds by the dozen.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  shed(g, 0, -4, 2 * R - 4, 8, 4.2, M.roofC);
  box(g, M.dark, -4, -4, 4, 4, .1); mk(g, G.col, CLAY, -4, .1, -4, .9, 2.8, .9); mk(g, G.sph, CLAY, -4, 3.1, -4, .5, .5, .5);   // a statue mould in the casting pit
  cyl(g, M.stone, 4, -5, 1.1, 1.6); mk(g, G.sph, LAVA, 4, 1.65, -5, .7, .2, .7); work(g, 5.4, -5, 0, 'bellows', -Math.PI / 2, { look: 'smith' });
  work(g, 2, -3, 0, 'stir', Math.PI / 2, { look: 'smith' });
  box(g, M.wood, 0, 5, 5, 1.2, .9);
  for (let k = 0; k < 8; k++) { const x = -2 + (k % 4) * 1.3, z = 4.7 + ((k / 4) | 0) * .6; if (k % 2) mk(g, G.sph, BRONZE, x, 1, z, .22, .12, .14); else mk(g, G.col, BRONZE, x, .9, z, .15, .4, .15); }
  work(g, 0, 6.2, 0, 'sell', Math.PI, { look: 'smith' });
}

// ---------------- the fullery ----------------
export function fullery(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Fullery', 'A fullery (fullonica). Woollen cloth and dirty togas are trodden in vats of water, fuller\'s earth and stale urine, which the fullers collected in jars from passers-by; the emperor Vespasian even taxed it. Then the cloth is rinsed, brushed, bleached over sulphur and pressed flat.', 0, 0, S.ry || 0);
  box(g, M.pave, 0, 0, 2 * R, 2 * R, .08);
  for (const s of [-1, 1]) box(g, M.plaster, s * (R - .3), 0, .6, 2 * R, 3); box(g, M.plaster, 0, -R + .3, 2 * R, .6, 3);
  for (let k = 0; k < 5; k++) { const x = -8 + k * 4; box(g, M.stone, x, -6, 2.4, 2, 1); box(g, M.water, x, -6, 2, 1.6, .05, .9); work(g, x, -6, .95, 'tread', 0, { look: 'worker' }); }
  for (let k = 0; k < 3; k++) { box(g, M.stone, -6 + k * 6, 1, 4.5, 2.4, .8); box(g, M.water, -6 + k * 6, 1, 4.1, 2, .05, .75); }
  const pr = new THREE.Group(); pr.position.set(8, 0, 7); g.add(pr);
  for (const s of [-1, 1]) box(pr, M.wood, s * 1, 0, .3, .3, 2.6); box(pr, M.wood, 0, 0, 2.3, .4, .3, 2.4); box(pr, M.wood, 0, 0, 1.8, .9, .5, .9); cyl(pr, M.wood, 0, 0, .12, 1.2, 1.3);
  DT.laundry(g, -10, 6, 4, 6, 2.4); DT.laundry(g, -10, 9, 4, 9, 2.4);
  for (const x of [-10, 4]) for (const z of [6, 9]) box(g, M.wood, x, z, .1, .1, 2.5);
  for (let k = 0; k < 4; k++) amphora(g, 10, -8 + k * .6);
  work(g, 6, 9, 0, 'sell', Math.PI, { look: 'worker' });
}

// ---------------- the raiders' camp ----------------
// In the wild hills of the north: a ragged stockade, hide tents, a fire, a lookout, stolen loot and a cage for captives.
export function raidersCamp(p, L, S) {
  const gy = grounder(S), R = S.r - 2;
  const g = bld(p, 'Raiders\' camp', 'A camp of raiders (latrones). Bandits haunted the hills of every Roman province: runaway slaves, deserters and ruined farmers who robbed travellers on the roads and swept down on lonely farms. Governors hunted them with soldiers and crucified those they caught; the rich travelled with armed guards.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283; if (Math.abs(a - 1.6) < .2 || rnd() < .1) continue; const x = Math.cos(a) * R, z = Math.sin(a) * R; box(g, M.wood, x, z, .5, .5, 2.6 + rnd() * 1.2, gy(x, z) - .3); }
  const tent = (x, z, i) => { const y = gy(x, z), t = bld(g, 'Raider tent', 'A tent of hides on poles. A raider and whoever follows him sleep here, with their share of the loot under the blankets.', x, z, rnd() * 6); t.position.y = y; mk(t, G.cone, i % 2 ? lam(0x6a5040) : lam(0x4a3a30), 0, 0, 0, 2.2, 2.8, 2.2); mk(t, G.box, M.dark, 0, 0, 2, .9, 1.4, .1); };
  [[-12, -10], [-4, -15], [6, -14], [14, -6], [-15, 2], [12, 8], [-10, 12]].forEach(([x, z], i) => tent(x, z, i));
  const fy = gy(0, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; mk(g, G.sph, ROCK, Math.cos(a) * 1.3, fy, Math.sin(a) * 1.3, .35, .28, .35); }
  mk(g, G.cone, M.fire, 0, fy, 0, .7, 1.4, .7); for (let k = 0; k < 3; k++) box(g, M.wood, 0, 0, .15, 2.4, .15, fy + .1).rotation.y = k;
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + .3; box(g, M.wood, Math.cos(a) * 3.2, Math.sin(a) * 3.2, 1.4, .4, .45, gy(Math.cos(a) * 3.2, Math.sin(a) * 3.2)).rotation.y = -a; }
  const lp = bld(g, 'Loot pile', 'What the raiders have stolen: amphorae of wine and oil, sacks of grain, a farmer\'s tools, a merchant\'s strongbox. Their fence sells it cheap to anyone who will come and ask no questions.', 6, 4);
  lp.position.y = gy(6, 4);
  for (let k = 0; k < 8; k++) amphora(lp, -1.5 + (k % 4) * .7, -.6 + ((k / 4) | 0) * .8);
  box(lp, M.wood, 1.8, 0, 1.2, .8, .7); box(lp, M.iron, 1.8, 0, 1.25, .1, .1, .5); for (let k = 0; k < 6; k++) mk(lp, G.sph, M.gold, 1.4 + (k % 3) * .3, .8, -.2 + ((k / 3) | 0) * .3, .12, .08, .12);
  for (let k = 0; k < 4; k++) mk(lp, G.sph, M.cloth, -2.6 + k * .6, .3, 1.6, .35, .4, .35);
  work(lp, 0, 1.6, 0, 'sell', Math.PI, { look: 'raider' });
  // a cage for captives held for ransom, and a lookout platform
  const cx = -6, cz = 6, cy = gy(cx, cz);
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; box(g, M.wood, cx + Math.cos(a) * 1.5, cz + Math.sin(a) * 1.5, .14, .14, 2.2, cy); }
  mk(g, G.disc, M.wood, cx, cy + 2.2, cz, 1.6, .15, 1.6);
  const lx = R - 6, lz = -R + 8, ly = gy(lx, lz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, M.wood, lx + sx * 1.2, lz + sz * 1.2, .3, .3, 7, ly);
  box(g, M.wood, lx, lz, 3, 3, .3, ly + 7); for (const s of [-1, 1]) box(g, M.wood, lx + s * 1.4, lz, .15, 3, 1, ly + 7.3);
  work(g, lx, lz, ly + 7.3, 'watch', Math.PI / 2, { look: 'raider' });
  work(g, 0, 0, fy, 'stroll', 0, { look: 'raider', route: [[2, 2], [-8, 4], [-2, -9], [9, -2]] });
  marker(g, 10, 14, { kind: 'horses', n: 4, r: 4 }, gy(10, 14));
  DT.spearRack(g, -14, -2, Math.PI / 2, 6, ['dory', 'pilum']);
}

// ---------------- the frontier fort ----------------
// A small stone fort with corner towers where the road enters the wild north, garrisoned against the raiders.
export function frontierFort(p, L, S) {
  const R = S.r - 4, g = bld(p, 'Frontier fort', 'A frontier fort (castellum) on the edge of the wild north: a stone wall with corner towers, a gate, barracks for a century of eighty men, and a watchtower to signal the city with smoke by day and fire by night when raiders come down.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  for (const [x, z, w, d] of [[0, -R, 2 * R, 1.4], [-R, 0, 1.4, 2 * R], [R, 0, 1.4, 2 * R]]) box(g, M.stone, x, z, w, d, 4.5);
  for (const s of [-1, 1]) box(g, M.stone, s * (R / 2 + 2.5), R, R - 5, 1.4, 4.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = bld(g, 'Fort tower', 'A corner tower of the fort, with a ballista on the top floor.', sx * R, sz * R); box(t, M.stone, 0, 0, 4, 4, 7.5); roof(t, M.roofA, 0, 0, 4, 4, 7.5, 1.6); }
  for (const s of [-1, 1]) box(g, M.stone, s * 3, R, 2.4, 2.4, 6.5);
  const bk = bld(g, 'Fort barracks', 'The barracks block: ten rooms of eight men each, with the centurion\'s quarters at the end.', -R / 2 + 2, -R / 2 + 4);
  box(bk, M.plaster2, 0, 0, 14, 6, 3.6); roof(bk, M.roofB, 0, 0, 14, 6, 3.6, 1.6);
  const hq = bld(g, 'Fort headquarters', 'The headquarters (principia), with the strongroom and the standards.', R / 2 - 3, -R / 2 + 4);
  box(hq, M.plaster, 0, 0, 10, 7, 4.4); roof(hq, M.roofA, 0, 0, 10, 7, 4.4, 1.8);
  for (const s of [-1, 1]) DT.shieldRack(g, s * 6, 4, 0, 5, false);
  for (let k = 0; k < 3; k++) work(g, -4 + k * 4, 4, 0, 'stroll', 0, { look: 'legionaries', route: [[0, 0], [0, 8], [6 - k * 4, 10], [0, 4]] });
  work(g, 0, R + 1.6, 0, 'watch', 0, { look: 'legionaries' }); work(g, R - 1, -R + 1, 7.6, 'watch', -Math.PI / 4, { look: 'legionaries' });
}

// ---------------- the wizards' quarter ----------------
// Beside the wizard camp: the library of the magi, a potion shop, an herb garden, a star tower, a crystal grotto and their houses.
export function wizardQuarter(p, L, S) {
  const gy = grounder(S), R = S.r;
  const VIOLET = lam(0x4a2f6e), NIGHT = lam(0x1f2a4a), GLOW = new THREE.MeshBasicMaterial({ color: 0x8fe8ff }), GREEN = new THREE.MeshBasicMaterial({ color: 0x5aff8a });
  const g = bld(p, 'Wizards\' quarter', 'Where the magi live and work. The word magic comes from the magi, the learned priests of Persia; Greek and Roman writers credited them with astrology, dream reading and spells. Pythagoras was said to have studied with them.', 0, 0, S.ry || 0);
  const at = (x, z) => gy(x, z);
  // the library of the magi: a round tower of shelves, scrolls in pigeonholes, a reading table
  const lb = bld(g, 'Library of the magi', 'A round library of scrolls in pigeonholes from floor to roof: star tables from Babylon, herbals, books of dreams and the secret writings of the Pythagoreans. The magi lend them for a fee and copy them for sale.', -8, -6);
  lb.position.y = at(-8, -6);
  cyl(lb, M.stone, 0, 0, 4.5, 7); mk(lb, G.cone, NIGHT, 0, 7, 0, 5, 3.4, 5); box(lb, M.dark, 0, 4.4, 1.4, .2, 2.4);
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; if (Math.abs(a - 1.57) < .4) continue; box(lb, M.wood, Math.cos(a) * 4.6, Math.sin(a) * 4.6, .3, .5, 1.4, 2.2).rotation.y = -a; }
  for (let k = 0; k < 4; k++) { const sc = mk(lb, G.col, M.linen, -1 + k * .6, 1, 5.4, .08, .5, .08); sc.rotation.z = Math.PI / 2; }
  box(lb, M.wood, 0, 5.4, 3, .9, .9); work(lb, 0, 6.3, 0, 'sell', Math.PI, { look: 'wizard' });
  // the potion shop
  const ps = bld(g, 'Potion shop', 'Remedies, love charms, sleeping draughts and potions against storms, sold in little glass phials. Most were herbs in wine and honey; a few really worked.', 8, -6);
  ps.position.y = at(8, -6);
  box(ps, VIOLET, 0, 0, 6, 5, 3.4); roof(ps, M.thatch, 0, 0, 6, 5, 3.4, 2.2); box(ps, M.wood, 0, 3, 4.4, .8, .9);
  for (let k = 0; k < 8; k++) mk(ps, G.sph, k % 2 ? GREEN : GLOW, -1.6 + k * .45, 1, 3, .14, .2, .14);
  for (let k = 0; k < 5; k++) mk(ps, G.col, M.wood, -2 + k, 2.6, 2.6, .05, .5, .05);
  work(ps, 0, 3.8, 0, 'sell', Math.PI, { look: 'wizard' });
  // the herb garden
  const hg = bld(g, 'Herb garden', 'Beds of rue, mandrake, hellebore, wormwood, mint, sage and poppy, every one with a use in a remedy or a spell.', 0, 8);
  hg.position.y = at(0, 8);
  box(hg, M.garden, 0, 0, 14, 7, .15);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) mk(hg, G.sph, j % 2 ? M.green : pick(BLOOM), -5.5 + i * 2.2, .3, -2 + j * 2, .5, .35, .5);
  work(hg, -3, 0, .1, 'cut', rnd() * 6, { look: 'wizard' }); work(hg, 3, 1, .1, 'cut', rnd() * 6, { look: 'wizard' });
  // the star tower
  const tw = bld(g, 'Star tower', 'An observatory. From the top the magi chart the planets against the fixed stars and cast horoscopes; emperors from Tiberius on kept astrologers close, and banished them when they grew nervous.', R - 6, 2);
  tw.position.y = at(R - 6, 2);
  cyl(tw, M.stone, 0, 0, 2, 11); box(tw, M.stone, 0, 0, 5, 5, .4, 11);
  const ring = new THREE.TorusGeometry(1, .05, 6, 24);
  for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [.4, .9]]) { const t = mk(tw, ring, M.gold, 0, 13, 0, 1, 1, 1); t.rotation.set(rx, ry, 0); }
  work(tw, 1.6, 1.6, 11.4, 'watch', 0, { look: 'wizard' });
  // the crystal grotto
  const cg = bld(g, 'Crystal grotto', 'A cave in the rock where crystals grow: quartz, amethyst and a blue stone that glows at night. The magi cut them for scrying and sell them dear.', -R + 6, 8);
  cg.position.y = at(-R + 6, 8);
  mk(cg, G.dome, DARKROCK, 0, -.5, 0, 4, 3.4, 3.4); box(cg, M.dark, 0, 3.2, 2, .4, 2);
  for (let k = 0; k < 9; k++) { const c = mk(cg, G.cone, k % 3 ? GLOW : VIOLET, -2 + rnd() * 4, 0, 3.6 + rnd() * 1.6, .2 + rnd() * .2, .8 + rnd(), .2); c.rotation.z = (rnd() - .5) * .7; }
  work(cg, 1, 4.4, 0, 'smith', 0, { look: 'wizard' });
  // houses of the magi and a little market
  [[-R + 5, -R + 6], [0, -R + 4], [R - 7, -R + 8]].forEach(([x, z], i) => {
    const h = bld(g, 'Wizard\'s house', 'A house of one of the magi, with a star painted over the door.', x, z); h.position.y = at(x, z);
    box(h, i % 2 ? NIGHT : VIOLET, 0, 0, 5, 4.4, 3); roof(h, M.thatch, 0, 0, 5, 4.4, 3, 2.2); box(h, M.gold, 0, 2.25, .6, .05, .6, 2.2); box(h, M.dark, 0, 2.22, .9, .05, 1.8);
  });
  const mk2 = bld(g, 'Wizards\' market', 'A ring of stalls where the islanders and passing sailors trade fish, bread and wine for charms and remedies.', 2, -1);
  mk2.position.y = at(2, -1);
  for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + .4, x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4; box(mk2, M.wood, x, z, 1.8, 1, .9).rotation.y = -a; box(mk2, pick([M.awning, VIOLET, M.awning2]), x, z, 2.2, 1.4, .08, 2.2).rotation.y = -a; for (const s of [-1, 1]) box(mk2, M.wood, x + Math.cos(a + 1.57) * s * .9, z + Math.sin(a + 1.57) * s * .9, .1, .1, 2.2); }
  work(mk2, 0, 3.4, 0, 'sell', -Math.PI / 2, { look: 'wizard' });
}

// ---------------- a hill village ----------------
// A village of white houses round a little square: a market, a bakery, a tavern, a shrine, an olive press and a potter.
// Used for Archanes on Crete, so every island has homes, food and work of its own.
export function hamlet(p, L, S) {
  const R = S.r - 2, g = bld(p, S.label || 'Village', 'A hill village of white houses round a square, with its own market, bakery, tavern and shrine. Villagers farm the slopes, press olives, keep goats and bees, and carry their surplus down to market.', 0, 0, S.ry || 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06); box(g, M.pave, 0, 0, 16, 16, .08);
  const mkt = bld(g, 'Village market', 'The village square on market day: stalls of bread, cheese, olives, honey, eggs and wine, and a farmer selling a goat.', 0, 0);
  for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + .78, x = Math.cos(a) * 5, z = Math.sin(a) * 5; box(mkt, M.wood, x, z, 2, 1, .9).rotation.y = -a; box(mkt, pick([M.awning, M.awning2]), x, z, 2.4, 1.6, .08, 2.2).rotation.y = -a; for (const s of [-1, 1]) box(mkt, M.wood, x + Math.cos(a + 1.57) * s, z + Math.sin(a + 1.57) * s, .1, .1, 2.2); }
  marker(mkt, 0, 0, { kind: 'crowd', r: 3, n: 4 });
  const house = (name, desc, x, z, ry, w, d, h, fn) => { const b = bld(g, name, desc, x, z, ry); box(b, rnd() < .5 ? M.plaster : M.white, 0, 0, w, d, h); roof(b, pick(ROOFS), 0, 0, w, d, h, 1.4); box(b, M.dark, 0, d / 2 + .02, 1, .06, 2); DT.shutters(b, w / 2 - 1.2, d / 2 + .02, 2.2); fn && fn(b); return b; };
  house('Bakery', 'The village bakery: a domed oven and a donkey mill for the grain.', -13, 0, Math.PI / 2, 7, 6, 3.6, b => { mk(b, G.dome, M.plaster2, 0, 0, -4.2, 1.5, 1.4, 1.5); });
  house('Popina', 'The village tavern: hot food from a counter of sunken jars, wine by the cup, dice in the back.', 13, 0, -Math.PI / 2, 7, 6, 3.6, b => { box(b, M.wood, 0, 3.6, 4, .7, .9); });
  house('Village shrine', 'A small shrine to the mountain goddess, with offerings of oil, honey and little clay figures.', 0, -13, 0, 5, 4, 3.4, b => { box(b, M.stone, 0, 2.6, 1, .6, .9); });
  house('Potter\'s workshop', 'A potter at the wheel, with jars drying in the sun outside.', 0, 13, Math.PI, 7, 6, 3.4, b => { for (let k = 0; k < 5; k++) mk(b, G.col, M.amphora, -2 + k, 0, 3.8, .2, .55, .2); });
  const press = bld(g, 'Olive press', 'The village olive mill and press, shared by every family at harvest time.', -11, -12);
  mk(press, G.disc, M.stone, 0, 0, 0, 2, .8, 2); cyl(press, M.stone, 0, 0, .3, 1.8); marker(press, 0, 0, { kind: 'mill', r: 2.4 }, .1);
  const spots = [[-R + 5, -R + 5], [-R + 5, -6], [-R + 5, 8], [-R + 6, R - 5], [-8, R - 4], [8, R - 4], [R - 6, R - 5], [R - 5, 8], [R - 5, -6], [R - 5, -R + 5], [8, -R + 4], [-8, -R + 4]];
  spots.forEach(([x, z], i) => house('Village house', 'A family house of the village: one room below for the animals and the stores, rooms above, and a flat roof for drying figs.', x, z, Math.atan2(-x, -z), 6 + (i % 2), 5, 3.4 + (i % 3) * .4, b => DT.plant(b, 1.8, 2.9)));
  for (let k = 0; k < 6; k++) tree(g, (rnd() - .5) * 2 * (R - 3), (rnd() - .5) * 2 * (R - 3), rnd() < .6 ? 'olive' : 'cypress', .6);
  for (let k = 0; k < 3; k++) marker(g, -6 + k * 6, 6, { kind: 'work', job: 'sell', look: 'farmer' }, 0, Math.PI);
}

// ---------------- horse market ----------------
// The horse fair: the stud farm's horses and mules are shown in a sale ring and sold off a block, a saddler makes
// the tack, and a buyer rides his new horse home. Romans rode without stirrups on a four-horned saddle.
export function horseMarket(p, L, S) {
  const R = S.r - 2, g = bld(p, 'Horse market', 'The horse fair. Dealers show the horses and mules of the stud farm in the ring, a crier takes the bids from the block, and a saddler sells saddle cloths, four-horned saddles, bridles and harness. A good riding horse cost as much as a labourer earned in two years; cavalry mounts and race horses far more.', 0, 0);
  box(g, M.dirt, 0, 0, 2 * R, 2 * R, .06);
  // the sale ring: a fenced oval of sand where the horses are walked and trotted for the buyers
  const rx = 9, rz = 6.5, cz = 2;
  box(g, M.sand, 0, cz, rx * 1.9, rz * 1.9, .05);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; if (i === 22) continue; box(g, M.wood, Math.cos(a) * rx, cz + Math.sin(a) * rz, .2, .2, 1.4); const a2 = (i + .5) / 30 * Math.PI * 2; mk(g, G.box, M.wood, Math.cos(a2) * rx, 1.1, cz + Math.sin(a2) * rz, .1, .1, 2 * Math.PI * Math.sqrt((rx * rx + rz * rz) / 2) / 30 + .1, Math.atan2(-Math.sin(a2) * rz, Math.cos(a2) * rx) + Math.PI / 2); }
  marker(g, 0, cz, { kind: 'horses', n: 4, r: 4.5 });
  marker(g, 0, cz, { kind: 'lunge', r: 4 }, .05);
  // the auction block and the crier
  const blk = bld(g, 'Auction block', 'The crier (praeco) calls the bids from the block; the dealer pays him a cut of every sale.', -rx - 3, cz);
  box(blk, M.stone, 0, 0, 2.4, 2, 1); box(blk, M.stone, 1.5, 0, .8, 1.2, .5);
  work(blk, 0, 0, 1, 'sell', Math.PI / 2, { look: 'merchant' });
  // the saddler's shop: tack hung on the wall, a bench with a half-sewn saddle cloth
  const sd = bld(g, 'Saddler', 'The saddler (ephippiarius) buys leather from the tannery and sells saddles, saddle cloths, bridles and harness to the riders.', 9, -R + 4);
  shed(sd, 0, 0, 9, 5, 3.4, M.roofB);
  for (let k = 0; k < 4; k++) { box(sd, M.dark, -3 + k * 2, -2.2, 1.2, .2, .8, 1.6); }
  box(sd, M.wood, 0, .4, 3, 1, .8); work(sd, 0, 1.3, 0, 'scrape', Math.PI, { look: 'worker' });
  // the mule pen and a water trough
  const pen = bld(g, 'Mule pen', 'Mules (a donkey sire, a mare dam) carry loads on the mountain tracks and pull the carts; merchants and farmers buy them here.', -9, -R + 6);
  fence(pen, -5, -3.5, 5, -3.5); fence(pen, -5, 3.5, 5, 3.5); fence(pen, -5, -3.5, -5, 3.5); fence(pen, 5, -3.5, 5, -1); fence(pen, 5, 1, 5, 3.5);
  box(pen, M.wood, 0, 2.6, 3, .8, .7); box(pen, M.water, 0, 2.6, 2.7, .6, .05, .66);
  marker(pen, 0, -.5, { kind: 'horses', n: 3, r: 2.5, mule: true });
  // the dealer's stable and house
  const st = bld(g, 'Dealer\'s stable', 'Horses brought in from the stud farm wait here to be shown. The dealer lives above.', 0, R - 5);
  box(st, M.plaster2, 0, 0, 14, 6, 4.2); roof(st, M.roofC, 0, 0, 14.4, 6.4, 4.2, 1.8);
  for (let x = -5; x <= 5; x += 2.5) box(st, M.dark, x, -3.02, 1.6, .08, 2.2);
  marker(st, 0, -4.2, { kind: 'horses', stalls: [-5, -2.5, 0, 2.5, 5].map(x => [x, .4]) });
  // buyers looking the horses over at the rail
  for (const [x, z, ry] of [[-4, cz - rz - 1, 0], [3, cz - rz - 1.2, 0], [rx + 1.2, cz + 2, -Math.PI / 2], [rx + 1.2, cz - 1, -Math.PI / 2]]) work(g, x, z, 0, 'watch', ry, { look: 'merchant' });
  work(g, -2, cz + rz + 1.5, 0, 'carry', Math.PI, { look: 'groom', route: [[0, 0], [-10, 0]] });
}
