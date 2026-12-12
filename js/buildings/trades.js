// trades.js: where people work. A fishing cove, the city blacksmith, a logging camp, a hunting lodge.
// Each drops 'work' markers that workers.js turns into animated people: { kind: 'work', job, ... }.
// Countryside sites here sit on natural ground (flat: false): gy(lx, lz) gives the ground height in the site's frame.
import { THREE, M, rnd, pick, box, cyl, roof, steps, bld, face, tree, mk, G, marker } from '../kit.js';
import { goods } from './civic.js';
import * as DT from './details.js';

function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}
const work = (p, x, z, y, job, ry = 0, extra = {}) => marker(p, x, z, { kind: 'work', job, ...extra }, y, ry);
const hut = (p, x, z, y, w, d, h, ry, wallMat = M.mud, roofMat = M.thatch) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, M.stone, 0, 0, w + .4, d + .4, 1.2, -1); box(g, wallMat, 0, 0, w, d, h, .2);
  roof(g, roofMat, 0, 0, w, d, h + .2, Math.min(w, d) * .45);
  box(g, M.dark, 0, d / 2 + .02, 1, .1, 1.9, .2);
  return g;
};

// ---------- fishing cove: the whole chain from net to market ----------
export function fishingCove(p, L, S) {
  const gy = grounder(S), sea = -S.y;
  const g = bld(p, 'Fishing cove', 'Where Atlantis gets its fish, step by step. 1 Boats row out at dawn and cast weighted nets. 2 The catch is landed at the jetty and carried up in baskets. 3 Women and boys gut and clean it at the tables. 4 Most is packed in salt in the stone vats; the guts and small fish ferment in the sun for weeks into garum, the fish sauce Rome loves. 5 Some is smoked over oak in the smokehouse. 6 Fresh fish sells at the stall; salted fish and garum go to the city in amphorae. 7 Between trips the nets are dried and mended on the racks.', 0, 0, S.ry || 0);
  let shore = 0; for (let z = -30; z < 90; z += 1) if (gy(0, z) < sea + .4) { shore = z; break; }
  const at = (x, z) => Math.max(gy(x, z), sea + .3);
  // jetty out into the cove, with boats tied alongside
  const deck = sea + 1.5, j0 = shore - 8, j1 = shore + 36;
  box(g, M.wood, 0, (j0 + j1) / 2, 3.2, j1 - j0, .3, deck);
  for (let z = j0 + 2; z <= j1; z += 4) for (const s of [-1, 1]) box(g, M.wood, s * 1.5, z, .35, .35, deck - sea + 4, sea - 4);
  for (let z = j0 + 6; z < j1; z += 8) for (const s of [-1, 1]) cyl(g, M.dark, s * 1.45, z, .15, .5, deck + .3);
  marker(g, 4, j1 - 8, { kind: 'boat' }, sea, 0); marker(g, -4, j1 - 18, { kind: 'boat' }, sea, Math.PI);
  // beach with boats drawn up, and rocks where men fish with rods
  for (const [x, ry] of [[-11, .2], [-16, -.15]]) { const b = marker(g, x, shore - 3, { kind: 'boat', beached: true }, at(x, shore - 3) + .1, ry); }
  for (const s of [-1, 1]) {
    const rx = s * 26, rz = shore + 3;
    for (let i = 0; i < 6; i++) mk(g, G.sph, M.mazeStone, rx + (rnd() - .5) * 6, sea - .5, rz + (rnd() - .5) * 6, 1.4 + rnd() * 1.6, 1.2 + rnd() * 1.4, 1.4 + rnd() * 1.6);
    work(g, rx, rz, sea + 1.9, 'angler', 0);
  }
  // salting vats (cetariae) by the shore, and the garum tanks fermenting in the sun
  const v = bld(g, 'Salting vats', 'Stone tanks lined with waterproof mortar. Fish are layered with salt here; in the end tanks garum ferments in the sun.', 12, shore - 7);
  const vy = at(12, shore - 7);
  for (let i = 0; i < 6; i++) { const x = -6 + i * 2.6; box(v, M.stone, x, 0, 2.3, 3, 1.1, vy - .4); box(v, i < 4 ? M.white2 : M.amphora, x, 0, 1.9, 2.6, .1, vy + .62); }
  work(v, -2, 2.1, vy, 'stir', Math.PI);
  for (let i = 0; i < 10; i++) mk(v, G.col, M.amphora, 9 + (i % 5) * .55, vy, -1 + ((i / 5) | 0) * .6, .22, .8, .22);
  // gutting tables under an awning
  const t = bld(g, 'Gutting tables', 'The catch is gutted, cleaned and sorted here: big fish for salting, small fish and guts for garum.', -2, shore - 12);
  const ty = at(-2, shore - 12);
  for (const x of [-3, 3]) { box(t, M.wood, x, 0, 3, 1.2, .9, ty); for (let k = 0; k < 4; k++) mk(t, G.sph, M.sky, x - 1 + k * .6, ty + .95, (rnd() - .5) * .5, .25, .1, .12); work(t, x, -1.2, ty, 'gut', 0); }
  for (const x of [-4.6, 4.6]) for (const z of [-1.8, 1.8]) box(t, M.wood, x, z, .2, .2, 2.8, ty);
  mk(t, G.box, M.awning2, 0, ty + 2.8, 0, 9.8, .08, 4.2, 0);
  // net racks
  const n = bld(g, 'Net racks', 'Nets are hung up to dry so they don\'t rot, then mended knot by knot.', -14, shore - 14);
  const ny = at(-14, shore - 14);
  for (let i = 0; i < 3; i++) { const z = -3 + i * 3; for (const x of [-3, 3]) box(n, M.wood, x, z, .18, .18, 2.4, ny); box(n, M.wood, 0, z, 6.4, .12, .12, ny + 2.3); box(n, M.linen, 0, z, 5.8, .04, 1.8, ny + .45); }
  work(n, -1.2, 5, ny, 'mend', Math.PI); work(n, 1.4, 5, ny, 'mend', Math.PI);
  // smokehouse and fishermen's huts up the slope
  const sh = bld(g, 'Smokehouse', 'Fish hang on racks over a smouldering oak fire to keep for months.', 16, shore - 20);
  const sy = at(16, shore - 20); hut(sh, 0, 0, sy, 5, 4, 3, 0, M.stone, M.roofC); box(sh, M.stone, 1.6, -1, .9, .9, 5.2, sy);
  for (let i = 0; i < 4; i++) { const x = -16 + i * 9, z = shore - 26 - (i % 2) * 4; hut(g, x, z, at(x, z), 5.5, 4.5, 2.8, Math.PI + (rnd() - .5) * .3); }
  // fish stall
  const st = bld(g, 'Fish stall', 'Fresh fish sold straight from the morning\'s catch: mullet, tuna, sardines, octopus.', 6, shore - 18);
  const sty = at(6, shore - 18);
  box(st, M.wood, 0, 0, 3, 1.4, .9, sty); for (let k = 0; k < 5; k++) mk(st, G.sph, M.sky, -1.1 + k * .55, sty + .95, 0, .26, .1, .13);
  for (const c of [-1, 1]) box(st, M.wood, c * 1.4, -.65, .12, .12, 2.6, sty);
  mk(st, G.box, M.awning, 0, sty + 2.6, .2, 3.4, .08, 3, 0).rotation.x = -.18;
  work(st, 0, -1.2, sty, 'sell', 0);
  marker(st, 0, 3, { kind: 'crowd', r: 3, n: 6 }, sty);
  // porters carry baskets from the jetty to the tables and vats
  work(g, 0, j0 + 2, deck, 'carry', 0, { load: 'basket', route: [[0, 0], [0, -3], [-2, -4], [10, -1]], floor: 1.5 });
  // fishing boats working offshore
  marker(g, 0, shore + 80, { kind: 'fishboats', n: 4, r: 50 }, sea, 0);
  // a palisade round the landward side against raiders from the sea, with a gate to the road and a watchtower
  const pal = bld(g, 'Palisade', 'A stockade of sharpened oak stakes round the cove. Pirates raided small coastal places for slaves and stores, so fishing villages fenced themselves in and kept a lookout.', 0, 0);
  const zb = shore - 36, xs = 29, stake = (x, z) => { const y = at(x, z); box(pal, M.wood, x, z, .42, .42, 3.1 + rnd() * .5, y - .3); mk(pal, G.cone, M.wood, x, y + 2.9, z, .21, .5, .21); };
  for (let x = -xs; x <= xs; x += .5) if (Math.abs(x) > 2.4) stake(x, zb);
  for (const sx of [-xs, xs]) for (let z = zb + .5; z < shore - 2; z += .5) stake(sx, z);
  for (const x of [-2.6, 2.6]) { const y = at(x, zb); box(pal, M.wood, x, zb, .6, .6, 4.6, y - .3); }
  box(pal, M.wood, 0, zb, 5.8, .5, .45, at(0, zb) + 4);
  const tw = new THREE.Group(), tx = xs - 2.5, tz = zb + 2.5; tw.position.set(tx, at(tx, tz), tz); pal.add(tw);
  for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) box(tw, M.wood, a, b, .3, .3, 6.6);
  box(tw, M.wood, 0, 0, 3.2, 3.2, .25, 5.4); for (const [a, b, w, d] of [[0, -1.5, 3.2, .12], [0, 1.5, 3.2, .12], [-1.5, 0, .12, 3.2], [1.5, 0, .12, 3.2]]) box(tw, M.wood, a, b, w, d, .9, 5.6);
  roof(tw, M.thatch, 0, 0, 3.2, 3.2, 6.6, 1.4);
  work(tw, 0, .4, 5.65, 'sell', Math.PI, { look: 'hunter' });
}

// ---------- the city blacksmith (fabrica) ----------
export function blacksmith(p, L) {
  const { g, w, d } = face(p, 'Blacksmith', 'The great forge of Atlantis, next to the barracks. Smiths hammer out swords, spear heads, helmets and armour for the soldiers, and nails, tools and anchors for the shipyard. Iron bars come in from the harbour; charcoal comes down from the logging camp.', { ...L, dir: 0 });
  const W = w - .6, D = d - .6, bz = -D / 2, depth = 7;
  box(g, M.dirt, 0, 0, W, D, .1);
  for (const s of [-1, 1]) box(g, M.stone, s * W / 2, bz + depth / 2, .7, depth, 5);
  box(g, M.stone, 0, bz, W, .7, 5);
  for (let x = -W / 2 + 4; x < W / 2 - 1; x += 4.6) box(g, M.wood, x, bz + depth, .35, .35, 5);
  roof(g, M.roofC, 0, bz + depth / 2, W, depth, 5, 2);
  for (const fx of [-6, 5]) {
    box(g, M.stone, fx, bz + 2, 3, 2.2, 1); mk(g, G.sph, M.fire, fx, 1, bz + 2, .9, .35, .7);
    box(g, M.stone, fx, bz + 1.1, 1.8, 1.4, 9);                                      // chimney through the roof
    box(g, M.dark, fx - 2.2, bz + 2, 1.2, 1.6, .8);                                   // bellows
    const az = bz + 9;                                                               // anvil out in the light, in front of the shed
    cyl(g, M.wood, fx, az, .4, .6); box(g, M.iron, fx, az, .9, .4, .3, .6);
    box(g, M.stone, fx + 2.4, az - 1, 1.6, .9, .7); box(g, M.water, fx + 2.4, az - 1, 1.3, .6, .05, .67);   // quench trough
    work(g, fx, az + 1.1, 0, 'smith', Math.PI, { sparks: true });
    work(g, fx - 1.1, az, 0, 'striker', Math.PI / 2);
    work(g, fx - 2.2, bz + 3.3, 0, 'bellows', Math.PI);
  }
  // weapons and tools hung on the back wall, shields above them
  for (let i = 0; i < 9; i++) box(g, M.iron, -W / 2 + 2 + i * 1.1, bz + .4, .1, .08, 1.1, 2.4);
  DT.shieldWall(g, W / 2 - 5.4, bz + .42, 2.8, 4, 0, 1.2);
  // the yard: charcoal, iron bars, the stages of the work on a long bench, and the finished arms
  mk(g, G.cone, M.dark, -W / 2 + 2.6, 0, .6, 2, 1.5, 2);
  for (let i = 0; i < 12; i++) box(g, M.iron, -2 + (i % 4) * .3, D / 2 - 6 + ((i / 4) | 0) * .02, .16, 1.4, .1, .1 + ((i / 4) | 0) * .1);
  const gs = mk(g, G.disc, M.stone, 3, .9, D / 2 - 5, .7, .2, .7); gs.rotation.z = Math.PI / 2; box(g, M.wood, 3, D / 2 - 5, 1.2, .4, .5);
  work(g, 3, D / 2 - 3.9, 0, 'grind', Math.PI);
  const st = bld(g, 'Smith\'s bench', 'The stages of the work, left to right. An iron bloom from the furnace is hammered into bars, a bar is forged into a black blank, ground on the stone and polished into a blade. Bronze starts as a flat disc and is raised over a stake, hour after hour, into a bowl, then a helmet.', -3, 1.2);
  DT.stagesBench(st, 0, 0);
  work(g, -3.4, 2.3, 0, 'cut', Math.PI);
  // armour on stands facing the street: Greek bronze and linen, Roman iron bands and mail
  const ar = bld(g, 'Armour for sale', 'Four kinds of body armour. A Greek bronze muscle cuirass with a closed Corinthian helmet; a linothorax of glued linen layers with an open Attic helmet; Roman banded iron (lorica segmentata) with an Imperial Gallic helmet; and a Roman mail shirt (lorica hamata) with a bronze Montefortino helmet.', -6.2, 4.4);
  ['muscle', 'linothorax', 'segmentata', 'mail'].forEach((k, i) => DT.armourStand(ar, -3.6 + i * 2.4, 0, 0, k));
  const wp = bld(g, 'Weapons for sale', 'Swords: the Greek xiphos with its leaf blade, the curved kopis for chopping, the Roman gladius for stabbing, and the long spatha of the cavalry. Spears: the hoplite\'s dory, the Roman pilum with its long soft iron neck, and the Macedonian sarissa, up to 6 m long.', -4, 10.6);
  DT.swordRack(wp, -3.2, 0, 0, ['xiphos', 'kopis', 'gladius', 'spatha', 'gladius']);
  DT.spearRack(wp, 1.4, 0, 0, 9);
  DT.shieldRack(wp, -6.4, -.2, Math.PI / 2, 4, true);
  DT.scutum(g, 5.75, .55, 3.4, -Math.PI / 2, .25); DT.scutum(g, 5.75, .55, 4.3, -Math.PI / 2, .25);
  DT.helmet(g, 3, .9, 4.2, 0, 'gallic'); DT.helmet(g, 3.8, .9, 4.2, 0, 'montefortino'); box(g, M.wood, 3.4, 4.2, 1.8, .7, .9);
  // the smith's house beside the yard
  box(g, M.plaster2, W / 2 - 3.5, D / 2 - 6, 6, 8, 6.5); roof(g, pick([M.roofA, M.roofB]), W / 2 - 3.5, D / 2 - 6, 6, 8, 6.5, 1.6);
  box(g, M.dark, W / 2 - 6.52, D / 2 - 6, .1, 1.1, 2.1);
  marker(g, 0, D / 2 - 4, { kind: 'crowd', r: 2.5, n: 4 });
}

// ---------- logging camp on the edge of the forest ----------
export function loggingCamp(p, L, S) {
  const gy = grounder(S);
  const g = bld(p, 'Logging camp', 'Woodcutters fell oak and pine on the forest edge. The breakdown: trees are felled with axes, trimmed, and dragged to the camp; the sawpit cuts trunks into planks for houses and the shipyard; offcuts are stacked to dry; the charcoal mound slow-burns wood into charcoal for the forges; ox carts haul it all down to Atlantis.', 0, 0, S.ry || 0);
  const at = (x, z) => gy(x, z);
  box(g, M.dirt, 0, 0, 18, 18, .2, at(0, 0) - .1);
  // standing trees being felled, with stumps where others were
  for (const [x, z, ry] of [[-12, -11, .6], [13, -12, -.7], [14, 10, -2.4]]) {
    tree(g, x, z, 'pine', 1.1).position.y = at(x, z);
    work(g, x + Math.sin(ry + Math.PI) * 1.3, z + Math.cos(ry + Math.PI) * 1.3, at(x, z), 'logger', ry, { tree: [x, z] });
  }
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 9 + rnd() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r; cyl(g, M.wood, x, z, .35, .5, at(x, z) - .1); }
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r; tree(g, x, z, rnd() < .6 ? 'pine' : 'oak', .9 + rnd() * .4).position.y = at(x, z); }
  // log piles
  for (const [px, pz, ry] of [[-5, 5, .2], [5, -3, 1.4]]) {
    const pg = new THREE.Group(); pg.position.set(px, at(px, pz), pz); pg.rotation.y = ry; g.add(pg);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) { const l = mk(pg, G.col, M.wood, -1.3 + i * .8 + row * .4, .35 + row * .62, -3, .35, 6, .35); l.rotation.x = Math.PI / 2; }
  }
  // the sawpit: a trunk on trestles over a pit, one sawyer above and one below
  const sp = bld(g, 'Sawpit', 'Two sawyers rip trunks into planks: the top man guides the saw, the pit man pulls it down and eats the sawdust.', -6, -5);
  const sy = at(-6, -5);
  box(sp, M.dark, 0, 0, 2, 5, .05, sy + .02);
  for (const z of [-2, 2]) for (const x of [-1, 1]) box(sp, M.wood, x, z, .2, .2, 1.3, sy);
  const tr = mk(sp, G.col, M.wood, 0, sy + 1.6, -3.2, .35, 6.4, .35); tr.rotation.x = Math.PI / 2;
  work(sp, 0, .6, sy + 1.3, 'sawyer', 0, { top: true }); work(sp, 0, -.6, sy - 1.2, 'sawyer', Math.PI);
  // tool shed, charcoal mound, ox cart
  const sh = new THREE.Group(); sh.position.set(6, at(6, 6), 6); g.add(sh);
  for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) box(sh, M.wood, x, z, .25, .25, 2.6);
  roof(sh, M.thatch, 0, 0, 4.6, 3.6, 2.6, 1.2);
  for (let i = 0; i < 4; i++) { const a = mk(sh, G.col, M.wood, -1.4 + i * .5, .2, -1.2, .04, 1.1, .04); a.rotation.x = -.25; }
  const ch = bld(g, 'Charcoal mound', 'Wood stacked and covered in earth, smouldering for days to make charcoal for the blacksmiths.', -9, 9);
  mk(ch, G.dome, M.dark, 0, at(-9, 9), 0, 3, 2.2, 3); mk(ch, G.col, M.dirt, 0, at(-9, 9) + 2, 0, .3, .4, .3);
  const cx = 2, cz = 12, cart = new THREE.Group(); cart.position.set(cx, at(cx, cz), cz); cart.rotation.y = .4; g.add(cart);
  box(cart, M.wood, 0, 0, 1.6, 3.4, .25, .8);
  for (const s of [-1, 1]) for (const z of [-1, 1]) { const w = mk(cart, G.disc, M.wood, s * .85, .55, z * 1, .55, .14, .55); w.rotation.z = Math.PI / 2; w.position.x = s * .92; }
  for (let i = 0; i < 3; i++) { const l = mk(cart, G.col, M.wood, -.5 + i * .5, 1.3, -1.8, .22, 3.6, .22); l.rotation.x = Math.PI / 2; }
  work(g, -3, 2, at(-3, 2), 'carry', 0, { load: 'log', route: [[0, 0], [-8, -12], [0, 0], [5, 7]] });
}

// ---------- hunting lodge in the wild ----------
export function huntingLodge(p, L, S) {
  const gy = grounder(S);
  const g = bld(p, 'Hunting lodge', 'Base of the island\'s hunters. The breakdown: scouts find the deer herd\'s tracks at dawn; the hounds are loosed to drive the herd; spearmen and an archer close in downwind; meat is hung and hides are scraped and stretched on frames here, antlers become tool handles, and venison goes to the villas and the city market.', 0, 0, S.ry || 0);
  const at = (x, z) => gy(x, z);
  hut(g, 0, -3, at(0, -3), 7, 5, 3, 0, M.wood, M.thatch);
  box(g, M.wood, 0, -.45, 1.4, .2, .2, at(0, -3) + 3);
  for (const s of [-1, 1]) { const a = mk(g, G.col, M.wood, s * .5, at(0, -3) + 3.1, -.4, .05, .9, .05); a.rotation.z = s * .7; }
  for (const x of [5, 7.5]) { const y = at(x, 2); for (const s of [-1, 1]) box(g, M.wood, x + s * 1, 2, .15, .15, 2.2, y); box(g, M.wood, x, 2, 2.2, .1, .1, y + 2.1); box(g, M.cow, x, 2, 1.6, .05, 1.3, y + .7); }
  for (const s of [-1, 1]) box(g, M.wood, -6 + s * 1.2, 3, .15, .15, 2.4, at(-6, 3));
  box(g, M.wood, -6, 3, 2.6, .12, .12, at(-6, 3) + 2.3);
  for (let i = 0; i < 2; i++) box(g, M.cow, -6.6 + i * 1.2, 3, .5, .4, 1, at(-6, 3) + 1.2);
  mk(g, G.disc, M.dark, -1, at(-1, 4), 4, 1, .1, 1); mk(g, G.sph, M.fire, -1, at(-1, 4) + .2, 4, .4, .3, .4);
  box(g, M.wood, 4, -5, 2.4, 1.8, 1, at(4, -5));                                       // kennel
  marker(g, 0, 0, { kind: 'hunt', r: 95 }, at(0, 0));
  // the archery range: a shooting line and straw butts with painted faces at 25 m
  const rg = bld(g, 'Archery range', 'Hunters and archers practise here between hunts. A good archer with a composite bow could hit a man-sized mark at 50 to 60 m; on the hunt most shots were taken well inside 30 m.', 8, 10);
  for (let k = 0; k < 4; k++) {
    const z = -3 + k * 2.4, y0 = at(8, 10 + z), tx = 25, ty = at(8 + tx, 10 + z);
    box(rg, M.dirt, 0, z, 1.2, 1.4, .1, y0 - .05);
    work(rg, 0, z, y0, 'shoot', Math.PI / 2, { look: k % 2 ? 'archer' : 'archers', dist: tx });
    const t = new THREE.Group(); t.position.set(tx, ty, z); t.rotation.y = -Math.PI / 2; rg.add(t);
    for (const s2 of [-1, 1]) { const l = mk(t, G.box, M.wood, s2 * .55, 0, -.3, .1, 1.6, .1); l.rotation.x = .25; }
    mk(t, G.disc, M.straw, 0, 1.1, 0, .7, .35, .7).rotation.x = Math.PI / 2 - .2;
    for (const [r, c] of [[.55, M.white], [.38, M.target], [.2, M.white], [.08, M.target]]) mk(t, G.disc, c, 0, 1.1, .36 + (.6 - r) * .02, r, .02, r).rotation.x = Math.PI / 2 - .2;
  }
  box(rg, M.wood, -2, -1, .9, .5, .8, at(6, 9)); for (let k = 0; k < 6; k++) mk(rg, G.box, M.wood, -2.2 + k * .08, at(6, 9) + .8, -1, .03, .7, .03);
}
