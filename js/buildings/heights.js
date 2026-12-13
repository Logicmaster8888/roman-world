// heights.js: high places. The Tower of the Winds in the city, a lookout over the rooftops, and the
// Altar of Zeus on the summit of the island's mountain.
import { THREE, M, rnd, pick, box, cyl, roof, column, steps, bld, tree, mk, G, marker } from '../kit.js';
import * as DT from './details.js';
import { route } from '../terrain.js';

const OCT = new THREE.CylinderGeometry(1, 1, 1, 8).rotateY(Math.PI / 8).translate(0, .5, 0);   // a flat face toward +z
const OCT_CONE = new THREE.ConeGeometry(1, 1, 8).rotateY(Math.PI / 8).translate(0, .5, 0);
const SMOKE = new THREE.MeshLambertMaterial({ color: 0xd8d4cc, transparent: true, opacity: .45, depthWrite: false });
const WINDS = ['Notos, the south wind', 'Euros, the south-east wind', 'Apeliotes, the east wind', 'Kaikias, the north-east wind',
  'Boreas, the north wind', 'Skiron, the north-west wind', 'Zephyros, the west wind', 'Lips, the south-west wind'];

// A winged figure in relief, flying across a frieze panel (facing +z in its group).
function windFigure(g, y, k) {
  const c = k % 2 ? M.ochre : M.stone, lean = (k % 2 ? 1 : -1) * 1.1;
  const b = mk(g, G.box, c, 0, y, .12, .32, 1, .16); b.rotation.z = lean;
  mk(g, G.sph, c, Math.sin(-lean) * -.55, y + .35, .14, .14, .14, .1);
  const w = mk(g, G.box, c, -Math.sign(lean) * .2, y + .2, .1, .9, .22, .1); w.rotation.z = -lean * .4;
  if (k % 3 === 0) { const j = mk(g, G.col, M.amphora, Math.sign(lean) * .5, y - .1, .16, .08, .3, .08); j.rotation.z = lean; }
}

export function towerWinds(p, L) {
  const g = bld(p, 'Tower of the Winds', 'A copy of the Horologion of Andronikos of Kyrrhestos, built in the Roman Agora of Athens in the 1st century BC. The marble octagon is about 12 m tall and 8 m across. It was a public clock: a sundial on each face, a water clock inside fed from a spring on the Acropolis, and a bronze Triton on the roof that turned with the wind. The frieze shows the eight winds as flying figures, from Boreas in the north to Notos in the south. Here the beam under the roof is a lookout, and the hay cart below is there for anyone brave enough to jump.', L.x, L.z);
  box(g, M.pave, 0, 0, L.w, L.d, .12);
  const R = 4.3, base = .12;
  for (let i = 0; i < 3; i++) mk(g, OCT, M.marble, 0, base + i * .3, 0, R + 1.1 - i * .35, .3, R + 1.1 - i * .35);
  const y0 = base + .9, H = 8.6;
  mk(g, OCT, M.marble, 0, y0, 0, R, H, R);
  mk(g, OCT, M.white2, 0, y0 + H - 1.3, 0, R + .1, 1.2, R + .1);                    // frieze band
  mk(g, OCT, M.marble, 0, y0 + H - .1, 0, R + .45, .5, R + .45);                    // cornice
  mk(g, OCT_CONE, M.marble, 0, y0 + H + .4, 0, R + .2, 2.3, R + .2);                // marble roof
  const top = y0 + H + 2.7;
  // the bronze Triton weather vane
  cyl(g, M.bronze, 0, 0, .1, .5, top); mk(g, G.cone, M.bronze, 0, top + .5, 0, .28, .9, .22);
  mk(g, G.sph, M.bronze, 0, top + 1.55, 0, .16, .18, .16); const rod = mk(g, G.col, M.bronze, .25, top + 1, 0, .03, 1.6, .03); rod.rotation.z = -.6;
  const fin = mk(g, G.box, M.bronze, -.3, top + .4, 0, .7, .1, .3); fin.rotation.z = .5;
  // each face: a wind in the frieze and a sundial below it
  const ap = R * Math.cos(Math.PI / 8);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, f = new THREE.Group(); f.position.set(Math.sin(a) * ap, 0, Math.cos(a) * ap); f.rotation.y = a; g.add(f);
    windFigure(f, y0 + H - .9, k);
    for (let q = -3; q <= 3; q++) { const l = mk(f, G.box, M.dark, q * .28, y0 + H - 3.4, .03, .03, 1.4, .02); l.rotation.z = q * .22; }   // sundial lines
    box(f, M.dark, 0, .03, 2.2, .03, .03, y0 + H - 2.05);
  }
  // porches on the north-east and north-west faces, and the round water-clock turret on the south
  for (const a of [3 * Math.PI / 4, 5 * Math.PI / 4]) {
    const f = new THREE.Group(); f.position.set(Math.sin(a) * ap, 0, Math.cos(a) * ap); f.rotation.y = a; g.add(f);
    box(f, M.dark, 0, .03, 1.4, .06, 3.2, y0);
    for (const s of [-1, 1]) column(f, s * 1.2, 2, y0, 4.4, .24);
    box(f, M.marble, 0, 1, 3.2, 2.4, .45, y0 + 4.4); roof(f, M.marble, 0, 1, 3.2, 2.4, y0 + 4.85, .7, true, .1);
  }
  mk(g, G.col, M.marble, 0, base, ap + .5, 2.1, 6.5, 1.6); mk(g, G.dome, M.marble, 0, base + 6.5, ap + .5, 2.1, .9, 1.6);
  // the lookout beam and the hay cart below it
  box(g, M.wood, R + 1.3, 0, 3, .35, .3, y0 + H - .4);
  box(g, M.wood, R + .6, 0, .3, .3, 1.4, y0 + H - 1.6);
  DT.hayCart(g, R + 2.4, 0, 0);
  marker(g, 0, 0, { kind: 'eagle', r: 11, h: 17 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tree(g, sx * (L.w / 2 - 2.5), sz * (L.d / 2 - 2.5), 'cypress', .8);
  for (const sx of [-1, 1]) box(g, M.marble, sx * (L.w / 2 - 5), -L.d / 2 + 3, 2.4, .5, .45);
  marker(g, -6, 4, { kind: 'crowd', r: 4, n: 8 });
}

// The summit sanctuary: a paved terrace walled round, a great stone altar with its fire, a cone of ash
// from centuries of sacrifice, and two columns topped with gilded eagles facing the sunrise.
export function summitAltar(p, L, S) {
  const g = bld(p, 'Altar of Zeus', 'Greeks worshipped Zeus on mountain tops, closest to the sky. On Mount Lykaion in Arcadia his altar was a mound of earth on the summit, with two columns in front of it facing the sunrise, each topped by a gilded eagle (Pausanias saw them in the 2nd century AD). At Olympia his altar grew from the ash of the thighs of sacrificed animals, mixed with water from the Alpheios, until it stood about 7 m high. This one combines the two: a marble altar with an ash cone behind it, a priest tending the fire, and pilgrims who have climbed up from the city.', 0, 0);
  const R = L.w / 2 - .5;
  box(g, M.pave, 0, 0, 2 * R, 2 * R, .2);
  // the temenos wall, open to the east
  for (const s of [-1, 1]) { box(g, M.wall, 0, s * (R - .3), 2 * R, .6, 1.3); box(g, M.wall, -(R - .3), 0, .6, 2 * R, 1.3); box(g, M.wall, R - .3, s * (R / 2 + 2), .6, R - 4, 1.3); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(g, M.marble, s * (R - .3), t * (R - .3), 1, 1, 1.8);
  // the altar on its steps, with volutes at the ends, the fire, and the ash cone behind
  const top = steps(g, M.marble, -2, 0, 9, 6, 3, .3, .35, .2);
  box(g, M.marble, -2, 0, 6.4, 3.2, 1.3, top);
  for (const s of [-1, 1]) { const v = mk(g, G.col, M.marble, -2 + s * 3, top + 1.3, -1.6, .35, 3.2, .35); v.rotation.x = Math.PI / 2; }
  box(g, M.dark, -2, 0, 5.6, 2.6, .12, top + 1.3);
  mk(g, G.sph, M.fire, -1.4, top + 1.55, 0, .7, .45, .55); mk(g, G.sph, M.fire, -2.4, top + 1.5, .3, .5, .35, .4);
  for (let i = 0; i < 6; i++) mk(g, G.sph, SMOKE, -1.8 - i * .5, top + 2.4 + i * 1.6, i * .25, .6 + i * .35, .6 + i * .3, .6 + i * .35);
  mk(g, G.cone, M.dark, -6.5, .2, 0, 2.6, 3.6, 2.6); mk(g, G.cone, M.stone, -6.5, 2.6, 0, 1.2, 1.5, 1.2);
  // two columns with gilded eagles, facing the sunrise
  for (const s of [-1, 1]) {
    column(g, 5, s * 3.2, .2, 6.5, .42);
    const y = 6.75;
    mk(g, G.sph, M.gold, 5, y + .45, s * 3.2, .35, .45, .3);
    mk(g, G.sph, M.gold, 5.3, y + .95, s * 3.2, .17, .17, .17);
    for (const w of [-1, 1]) { const b = mk(g, G.box, M.gold, 5 - .1, y + .55, s * 3.2 + w * .45, .3, .08, .7); b.rotation.x = -w * .7; }
  }
  // bronze tripods either side of the altar
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const a = k * 2.09, l = mk(g, G.col, M.bronze, 2 + Math.sin(a) * .35, .2, s * 4 + Math.cos(a) * .35, .04, 1.5, .04); l.rotation.set(-Math.cos(a) * .2, 0, Math.sin(a) * .2); }
    const bowl = mk(g, G.cone, M.bronze, 2, 2.1, s * 4, .55, .45, .55); bowl.rotation.x = Math.PI;
  }
  marker(g, 3, 0, { kind: 'work', job: 'priest', floor: S.y + .2, route: [[0, 0], [0, -3.4], [-4, -3.4], [0, -3.4], [0, 3.4], [-4, 3.4], [0, 3.4]] }, .2);
  marker(g, 6, 0, { kind: 'crowd', r: 3.5, n: 9 }, .2);
  marker(g, 7, 6, { kind: 'herd', animal: 'cow', n: 1, r: 1.5 });
  marker(g, 0, 0, { kind: 'eagle', r: 22, h: 26 });
}

function grounder(S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0);
  return (lx, lz) => (S._H ? S._H(S.x + lx * c + lz * s, S.z - lx * s + lz * c) : S.y) - S.y;
}

// The pilgrims' stairway: stone steps that follow the mountainside from the Grand entrance to the summit,
// with parapets, landings every 40 m with a herm or a bench, and pilgrims climbing and coming down.
export function stairway(p, L, S) {
  const H = S._H, pts = route(S.pts, .5);
  const g = bld(p, 'Mountain stairs', 'The sacred way to the Altar of Zeus: about half a kilometre of stone steps that zigzag up the mountainside at an easy one-in-three, with wide landings at every turn to rest at, and herms of Hermes, god of travellers, to watch over the climb. Pilgrims came up at dawn with offerings.', -S.x, -S.z);
  g.position.y = -S.y;
  let run = 0;
  const head = i => { i = Math.max(0, Math.min(pts.length - 2, i)); const a = pts[i], b = pts[i + 1]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  const bend = i => Math.abs(((head(i + 8) - head(i - 8)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);   // turn across 8 m
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), nx = -dz / l, nz = dx / l;
    const turn = bend(i) > 1.1, half = turn ? 3.5 : 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const hs = [H(cx - nx * half, cz - nz * half), H(cx + nx * half, cz + nz * half), H(cx, cz)], y = Math.max(...hs) + .3;
    run += l;
    const landing = !turn && run % 40 < .5 && i > 20 && i < pts.length - 20;
    // the stone bed runs down to the ground on the low side, so steps cut across the slope sit on a retaining wall
    const deep = Math.max(2.2, y - Math.min(...hs) + 1);
    mk(g, G.box, M.stone, cx, y - deep, cz, landing || turn ? 7 : 4, deep, l + .04, a);
    if (i % 4 === 0 && !turn) for (const s of [-1, 1]) mk(g, G.box, M.wall, cx + nx * s * 2.2, y - .6, cz + nz * s * 2.2, .45, 1.3, 2.1, a);
    if (landing) {
      const s = (Math.floor(run / 40) % 2) ? 1 : -1, hx = cx + nx * s * 3, hz = cz + nz * s * 3;
      if (s > 0) { box(g, M.marble, hx, hz, .5, .5, 1.6, y); mk(g, G.sph, M.marble, hx, y + 1.85, hz, .24, .28, .24); }
      else mk(g, G.box, M.marble, hx, y, hz, .6, .45, 2.4, a);
      tree(g, cx + nx * s * 4.6, cz + nz * s * 4.6, 'cypress', .75);
    }
  }
  const path = pts.filter((_, i) => i % 10 === 0 || i === pts.length - 1);
  for (let k = 0; k < 7; k++) marker(g, path[0][0], path[0][1], { kind: 'work', job: 'stroll', path, lift: .3, look: k < 2 ? 'priest' : 'citizen', load: k % 3 === 0 ? 'basket' : undefined }, 0);
}

// The mountain inn: a two-storey courtyard inn beside the stairs, with a stable for the mules,
// tables outside and smoke from the kitchen.
export function mountainInn(p, L, S) {
  const R = S.r - 1, g = bld(p, 'Mountain inn', 'A mountain inn. Greek travellers stopped at a pandocheion, "the place that takes in everyone"; on Roman roads a mansio offered a bed, a meal, a bath and fresh animals. Innkeepers had a reputation for watered wine and fleas. This one feeds the pilgrims climbing to the Altar of Zeus: bread, cheese, lentil stew and wine, with straw beds upstairs and a stable for the mules.', 0, 0);
  box(g, M.pave, 0, 0, 2 * R, 2 * R, .1);
  // U-shaped building round a yard, open toward the stairs (-z)
  box(g, M.plaster2, 0, R - 3, 2 * R, 6, 7); roof(g, M.roofA, 0, R - 3, 2 * R, 6, 7, 2);
  for (const s of [-1, 1]) { box(g, M.plaster2, s * (R - 2.5), 0, 5, 2 * R - 12, 6.2); roof(g, M.roofA, s * (R - 2.5), 0, 5, 2 * R - 12, 6.2, 1.8); }
  DT.balcony(g, 0, R - 6.02, 3.2, 2 * R - 12);
  for (let x = -R + 7; x < R - 6; x += 2.8) { box(g, M.dark, x, R - 6.03, .9, .1, 2.1); box(g, M.dark, x, R - 6.03, .7, .1, .8, 4.6); }
  cyl(g, M.dark, R - 3, R - 2, .5, 9.5);
  for (let i = 0; i < 5; i++) mk(g, G.sph, SMOKE, R - 3 + i * .3, 10 + i * 1.3, R - 2 - i * .2, .5 + i * .3, .5 + i * .25, .5 + i * .3);
  box(g, M.wood, -R + .2, -R + 6, .3, 2.4, 1.2, 2.6); box(g, M.red, -R + .05, -R + 6, .05, 2, .9, 2.75);      // sign
  // tables and benches in the yard, the innkeeper at the cauldron
  for (const [x, z] of [[-3, -2], [3, -2], [0, 3]]) { mk(g, G.disc, M.wood, x, .75, z, .9, .08, .9); cyl(g, M.wood, x, z, .1, .75); for (const s of [-1, 1]) box(g, M.wood, x + s * 1.4, z, .4, 1.6, .45); }
  marker(g, 0, 0, { kind: 'crowd', r: 4.5, n: 9, sit: true });
  box(g, M.stone, 5.5, 4, 1.2, 1.2, .7); mk(g, G.sph, M.fire, 5.5, .8, 4, .4, .3, .4); mk(g, G.sph, M.dark, 5.5, 1.1, 4, .5, .4, .5);
  marker(g, 5.5, 5.1, { kind: 'work', job: 'stir' }, 0, Math.PI);
  // the stable and the mules
  for (const z of [-R + 1.5, -R + 7]) box(g, M.wood, R - 3, z, 5, .15, 1.3);
  marker(g, R - 3, -R + 4.2, { kind: 'horses', n: 2, r: 1.5, mule: true });
  // the path down to the stairs
  const gy = grounder(S);
  for (let z = -R - 1; z > -R - 12; z -= .6) { const y = gy(0, z); box(g, M.stone, 0, z, 2.4, .62, 1.6, y - 1.3); }
}

// The spring lake at the head of the aqueduct: a stone-edged basin fed by a spring house on the hillside,
// with a settling tank where the water enters the channel.
export function springLake(p, L, S) {
  const R = S.r, b = R * .8, g = bld(p, 'Spring lake', 'The spring that feeds the aqueduct. Roman engineers searched for clean, steady springs high enough for water to run downhill all the way to the city, and tested them by looking at the health of the people who drank there. The water collects in this basin, then passes through a settling tank (piscina limaria), where silt and sand sink before it enters the channel.', 0, 0);
  mk(g, G.disc, M.water, 0, -.55, 0, b * .99, .1, b * .99);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; mk(g, G.box, M.stone, Math.cos(a) * b, -.6, Math.sin(a) * b, .9, .75, b * .17, -a); }
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = b * (.8 + rnd() * .15); mk(g, G.cone, M.green, Math.cos(a) * r, -.5, Math.sin(a) * r, .18, 1.2 + rnd(), .18); }
  // the spring house on the uphill side, water spilling from lion spouts
  const sh = bld(g, 'Spring house', 'A small shrine to the nymphs of the spring, with the water pouring out through bronze lion heads.', -R + 2, 0);
  box(sh, M.marble, 0, 0, 3, 8, 3.4); box(sh, M.marble, .2, 0, 3.4, 8.4, .4, 3.4); roof(sh, M.roofA, 0, 0, 3, 8, 3.8, .8, true, .2);
  for (const z of [-2.5, 0, 2.5]) { box(sh, M.gold, 1.55, z, .3, .4, .4, 1.6); box(sh, M.water, 1.85, z, .3, .25, 1.5, .1); }
  // settling tank and the aqueduct's intake on the east
  const tk = bld(g, 'Settling tank', 'Piscina limaria: the water slows in these chambers so the silt sinks before it enters the aqueduct.', R - 2, 4);
  box(tk, M.stone, 0, 0, 4, 6, 1.4); box(tk, M.water, 0, 0, 3.4, 5.4, .05, 1.36); box(tk, M.wall, 0, 0, .3, 5.4, .5, 1.4);
  box(g, M.stone, R - 4.5, 4, 3, 1.4, .7); box(g, M.water, R - 4.5, 4, 3, .9, .05, .66);
  marker(g, 4, -6, { kind: 'herd', animal: 'sheep', n: 8, r: 5 });
  for (const [x, z] of [[-6, -14], [8, -13], [-12, 10]]) tree(g, x, z, 'oak', .8);
}

// ---------------- the Wizard's isle ----------------
const STONE = new THREE.MeshLambertMaterial({ color: 0x6a6470 }), SLATE = new THREE.MeshLambertMaterial({ color: 0x3a3f5a });
const GLOW = new THREE.MeshBasicMaterial({ color: 0xc8a0ff }), WARM = new THREE.MeshBasicMaterial({ color: 0xffc860 }), GREENFIRE = new THREE.MeshBasicMaterial({ color: 0x7dff9a });
const VIOLET = new THREE.MeshLambertMaterial({ color: 0x4a2a6a, side: THREE.DoubleSide }), NIGHT = new THREE.MeshLambertMaterial({ color: 0x23305a, side: THREE.DoubleSide });

export function wizardTower(p, L, S) {
  const g = bld(p, 'Wizard\'s tower', 'The tower of the island\'s magi. Ancient writers told of Persian magi who read the stars, of Circe on her island of Aiaia turning Odysseus\'s men into pigs, and of Medea brewing herbs that could make an old man young. Here the magi keep a library of star charts on the lower floors and an observatory under the roof, and sailors swear the light at the top moves on stormy nights.', 0, 0);
  box(g, STONE, 0, 0, 2 * S.r - 1, 2 * S.r - 1, .2);
  mk(g, OCT, STONE, 0, 0, 0, 5.2, 3, 5.2);
  const tiers = [[3.6, 8], [3.25, 8], [2.9, 8]];
  let y = 3;
  for (const [r, h] of tiers) {
    mk(g, G.disc, STONE, 0, y, 0, r, h, r); mk(g, G.disc, M.stone, 0, y + h - .4, 0, r + .25, .4, r + .25);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + y * .3; box(g, WARM, Math.sin(a) * (r + .02), Math.cos(a) * (r + .02), .5, .5, 1.1, y + h / 2 - .6); }
    y += h;
  }
  // balcony with merlons, the slate cone, the spire and its glowing orb
  mk(g, G.disc, M.stone, 0, y, 0, 4.1, .4, 4.1);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; box(g, STONE, Math.cos(a) * 3.9, Math.sin(a) * 3.9, .5, .5, .9, y + .4); }
  mk(g, G.disc, STONE, 0, y + .4, 0, 2.6, 3, 2.6);
  mk(g, G.cone, SLATE, 0, y + 3.4, 0, 3.4, 8, 3.4);
  cyl(g, M.gold, 0, 0, .1, 3, y + 11); mk(g, G.sph, GLOW, 0, y + 14.4, 0, .7, .7, .7);
  marker(g, 0, 0, { kind: 'orbs', n: 5, r: 5.5 }, y + 6);
  // spiral stair round the base, the door, and the ring of rune stones
  for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 1.6 - .3, yy = 3 + k * .3; mk(g, G.box, M.stone, Math.sin(a) * 4.3, yy - .3, Math.cos(a) * 4.3, 1.4, .3, .7, a + Math.PI / 2); }
  box(g, M.dark, 0, 5.2, 1.6, .1, 2.6, .2); steps(g, STONE, 0, 6.2, 2.6, 1.6, 3, .1, .2);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .2, x = Math.cos(a) * 7.4, z = Math.sin(a) * 7.4;
    mk(g, G.box, STONE, x, 0, z, .8, 2.4 + (k % 3) * .5, .5, -a + Math.PI / 2); mk(g, G.box, GLOW, x - Math.cos(a) * .27, 1.2, z - Math.sin(a) * .27, .3, .5, .04, -a + Math.PI / 2);
  }
  marker(g, 0, 0, { kind: 'eagle', r: 12, h: 38, c: 0x1c1c24 });
}

export function wizardCamp(p, L, S) {
  const gy = grounder(S), R = S.r;
  const g = bld(p, 'Wizard camp', 'The camp of travelling magi and their apprentices below the tower. They brew remedies over a fire that burns green, chart the stars with an armillary sphere, and sell charms against storms and the evil eye to any sailor brave enough to land.', 0, 0);
  const tent = (x, z, mat) => { const y = gy(x, z); mk(g, G.cone, mat, x, y - .2, z, 2.1, 3.6, 2.1); cyl(g, M.wood, x, z, .06, 4.2, y); box(g, M.gold, x, z + 2.02, .9, .05, .15, y + .9); };
  [[-6, -4, VIOLET], [6, -5, NIGHT], [-7, 5, NIGHT], [7, 4, VIOLET]].forEach(([x, z, m]) => tent(x, z, m));
  const fy = gy(0, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mk(g, G.sph, M.mazeStone, Math.cos(a) * 1.1, fy, Math.sin(a) * 1.1, .3, .25, .3); }
  mk(g, G.cone, GREENFIRE, 0, fy, 0, .6, 1.4, .6); mk(g, G.sph, M.dark, .2, fy + .9, .1, .55, .45, .55);
  for (const s of [-1, 1]) box(g, M.wood, s * .9, 0, .1, .1, 1.8, fy);
  marker(g, .2, 1.2, { kind: 'work', job: 'stir', look: 'wizard' }, fy, Math.PI);
  marker(g, 0, 0, { kind: 'crowd', r: 4, n: 4, sit: true }, fy);
  // a table of scrolls and an armillary sphere
  const tx = 3.5, tz = 7, ty = gy(tx, tz);
  box(g, M.wood, tx, tz, 2.4, 1, .85, ty);
  for (let k = 0; k < 4; k++) { const sc = mk(g, G.col, M.linen, tx - .9 + k * .5, ty + .9, tz, .07, .5, .07); sc.rotation.z = Math.PI / 2; }
  const ring = new THREE.TorusGeometry(.5, .03, 6, 24);
  for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [.4, .9]]) { const t = mk(g, ring, M.gold, tx + .8, ty + 1.55, tz, 1, 1, 1); t.rotation.set(rx, ry, 0); }
  // crystals growing from the rock, and a wizard walking the camp
  for (let k = 0; k < 7; k++) { const x = -9 + rnd() * 4, z = 8 + rnd() * 3, c = mk(g, G.cone, GLOW, x, gy(x, z) - .1, z, .25 + rnd() * .2, 1 + rnd() * 1.2, .25); c.rotation.z = (rnd() - .5) * .6; }
  marker(g, 0, -2, { kind: 'work', job: 'priest', look: 'wizard', route: [[0, 0], [-6, -1], [-4, 6], [4, 4], [6, -2]] }, gy(0, -2));
  // a boat drawn up on the shore below
  let best = null; for (let a = 0; a < 6.28 && !best; a += .2) for (let r = 6; r < 40; r += 1) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = gy(x, z) + S.y; if (h > .2 && h < .7) { best = [x, z, a]; break; } }
  if (best) marker(g, best[0], best[1], { kind: 'boat', beached: true }, gy(best[0], best[1]) + .1, -best[2]);
}
