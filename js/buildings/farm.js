// farm.js: countryside — farm villas, the army camp, the Labyrinth, and crops (wheat, vines, olives).
import { THREE, M, rnd, pick, ROOFS, box, cyl, roof, column, colonnade, steps, bld, lot, tree, mk, G, marker } from '../kit.js';
import { courtRing } from './roman.js';
import { statue } from './greek.js';
import { field, fieldAt, farms, slope, inSettlement } from '../terrain.js';
import * as DT from './details.js';
import { thin, RING } from '../lod.js';

export function villa(p, L, S) {
  const g = bld(p, 'Farm villa', 'Villa rustica: the owner\'s house, a barn, a wine press and a threshing floor.', 0, 0, S.ry || 0);
  box(g, M.terrace, 0, 0, 46, 34, .4, -4);                     // levelled yard on uneven ground
  box(g, M.dirt, 0, 0, 46, 34, .1, .3);
  courtRing(g, 22, 20, 5, 4.2, pick(ROOFS), 1);
  box(g, M.garden, 0, 0, 12, 10, .2, .3);
  box(g, M.plaster2, 16, -6, 10, 18, 5); roof(g, M.thatch, 16, -6, 10, 18, 5, 2.6);           // barn
  mk(g, G.disc, M.stone, 15, .3, 11, 4.5, .3, 4.5);                                           // threshing floor
  for (let i = 0; i < 3; i++) mk(g, G.cone, M.hay, -18 + i * 3.4, .3, 12, 1.4, 2.6, 1.4);
  box(g, M.wood, -17, -10, 7, 5, 1.2, .3);                                                     // pen
  marker(g, -12, -22, { kind: 'herd', n: 10 + ((rnd() * 10) | 0), r: 14, animal: rnd() < .6 ? 'sheep' : 'cow' });
  marker(g, 0, 0, { kind: 'crowd', r: 12, n: 4 });
  // the year's work: oxen threshing on the floor, men treading grapes in the vat, a donkey turning the olive mill, bees
  marker(g, 15, 11, { kind: 'thresh', r: 3 }, .6);
  const vat = bld(g, 'Wine press', 'Grapes were trodden by foot in a stone vat (lacus); the juice ran out through a spout into jars, and the skins went under a beam press for a second pressing. Cato says a vineyard of 100 iugera needed a team of 16.', -17, 2);
  box(vat, M.stone, 0, 0, 4.4, 3.4, 1, .3); box(vat, M.purple, 0, 0, 3.8, 2.8, .1, 1.2); box(vat, M.stone, 2.5, 0, .8, .4, .3, .8);
  for (let k = 0; k < 4; k++) mk(vat, G.col, M.amphora, 3.2 + (k % 2) * .5, .3, -.6 + ((k / 2) | 0) * 1.2, .22, .8, .22);
  for (const [x, z] of [[-1, -.6], [.8, .5], [-.2, .7]]) marker(vat, x, z, { kind: 'work', job: 'tread', look: 'farmer' }, 1.15, rnd() * 6);
  const ml = bld(g, 'Olive mill', 'The trapetum: two half-round millstones turning in a stone basin crushed the olives without breaking the bitter stones. The pulp went to the press; the first, cold pressing gave the best oil, for lamps, cooking, bathing and medicine.', 6, 13.5);
  mk(ml, G.disc, M.stone, 0, .3, 0, 2.2, .9, 2.2); mk(ml, G.disc, M.dark, 0, .35, 0, 1.8, .9, 1.8); cyl(ml, M.stone, 0, 0, .35, 2, .3);
  marker(ml, 0, 0, { kind: 'mill', r: 2.6 }, .3);
  for (let k = 0; k < 6; k++) { const hx = -6 + k * 1.1; mk(g, G.col, M.straw, hx, .3, 15.4, .38, .7, .38); mk(g, G.dome, M.straw, hx, 1, 15.4, .38, .3, .38); }
  marker(g, -3, 15.4, { kind: 'work', job: 'sell', look: 'farmer' }, .3, Math.PI);
}

// Roman marching camp: turf rampart and palisade, rows of leather tents, headquarters, and drilling cohorts.
export function armyCamp(p, L, S) {
  const g = bld(p, 'Army camp', 'Camp of the Atlantean legion. Cohorts drill on the parade ground outside the gates.', 0, 0);
  const r = S.r - 18;
  for (const s of [-1, 1]) { box(g, M.dirt, 0, s * r, 2 * r, 4, 2.2); box(g, M.dirt, s * r, 0, 4, 2 * r, 2.2); }
  for (let t = -r; t <= r; t += 1) for (const [x, z] of [[t, -r], [t, r], [-r, t], [r, t]]) if (Math.abs(t) > 6) box(g, M.wood, x, z, .35, .35, 1.6, 2.2);
  for (let x = -r + 8; x < r - 6; x += 7) for (let z = -r + 8; z < r - 6; z += 6) {
    if (Math.abs(x) < 12 && Math.abs(z) < 12) continue;
    if (Math.abs(x) < 4 || Math.abs(z) < 4) continue;
    if (Math.abs(x - 20) < 9 && Math.abs(z - 18) < 6) continue;              // the armory
    roof(g, M.cloth, x, z, 3, 4, 0, 2.2, true, 0);
  }
  box(g, M.plaster, 0, 0, 16, 12, 5); roof(g, M.roofA, 0, 0, 16, 12, 5, 2);                     // principia
  for (const s of [-1, 1]) { mk(g, G.col, M.wood, s * 4, 0, 8, .12, 6, .12); mk(g, G.sph, M.gold, s * 4, 6.2, 8, .45, .35, .45); box(g, M.red, s * 4 + .5, 8, 1, .05, 1.3, 4.4); }
  DT.armoryHut(g, 20, 18, 0, false);
  for (const s of [-1, 1]) DT.shieldRack(g, s * 10, 9.5, 0, 5, s > 0);
  for (const [x, z] of [[-9, -9], [10, -9]]) DT.shieldPile(g, x, z, rnd() * 6);
  // pay day: the paymaster at his table in front of the principia, the men queuing down the via praetoria
  const pt = bld(g, 'Pay table', 'Pay day. Under Augustus a legionary earned 225 denarii a year, paid in three instalments. Deductions came off first: food, boots, tent, and a sum held back in the standards\' savings bank. Every coin here came from the treasury, and every one of those from the mine and the mint.', 0, 11.4);
  box(pt, M.wood, 0, 0, 2.6, .9, .9); for (const s of [-1, 1]) mk(pt, G.sph, M.gold, s * .7, .95, 0, .16, .12, .16);
  box(pt, M.dark, .2, 0, .6, .4, .3, .9);
  marker(g, 0, 12.1, { kind: 'pay', n: 8, look: 'legionaries', clerk: 'master', amount: -6, what: 'ten days\' pay (stipendium) to a legionary' }, 0, 0);
}

// The Labyrinth of the Minotaur: a walled maze generated from a seed, with the beast's hall at its heart.
export function labyrinth(p, L, S) {
  const g = bld(p, 'Labyrinth of the Minotaur', 'Daedalus built this maze for King Minos of Crete, near his palace at Knossos, to hold the Minotaur: half man, half bull. Every nine years Athens sent seven youths and seven maidens in. Theseus killed the beast and found his way out with Ariadne\'s thread. The name may come from labrys, the double axe carved on the palace walls.', 0, 0, S.ry || 0);
  const n = S.cells || 23, c = 4, half = n * c / 2, wallH = 4.5, mat = M.mazeStone;
  // recursive-backtracker maze
  const seen = Array.from({ length: n }, () => Array(n).fill(false)), right = Array.from({ length: n }, () => Array(n).fill(true)), down = Array.from({ length: n }, () => Array(n).fill(true));
  const mid = n >> 1, hall = 3;
  for (let i = mid - hall; i <= mid + hall; i++) for (let j = mid - hall; j <= mid + hall; j++) { seen[i][j] = true; if (i < mid + hall) right[i][j] = false; if (j < mid + hall) down[i][j] = false; }
  const stack = [[0, mid]]; seen[0][mid] = true;
  while (stack.length) {
    const [i, j] = stack[stack.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[a][b]);
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[(rnd() * nb.length) | 0];
    if (a > i) right[i][j] = false; else if (a < i) right[a][b] = false; else if (b > j) down[i][j] = false; else down[a][b] = false;
    seen[a][b] = true; stack.push([a, b]);
  }
  down[mid][mid - hall - 1] = false;                         // door into the hall
  box(g, M.dirt, 0, 0, n * c + 4, n * c + 4, .12);
  const X = i => -half + i * c, Z = j => -half + j * c;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (right[i][j] && i < n - 1) box(g, mat, X(i + 1), Z(j) + c / 2, .8, c + .8, wallH);
    if (down[i][j] && j < n - 1) box(g, mat, X(i) + c / 2, Z(j + 1), c + .8, .8, wallH);
  }
  const ez = Z(mid) + c / 2;
  for (const s of [-1, 1]) box(g, mat, 0, s * half, n * c + 1.2, 1.2, wallH + 1);
  box(g, mat, half, 0, 1.2, n * c, wallH + 1);
  box(g, mat, -half, (-half + Z(mid)) / 2, 1.2, Z(mid) + half, wallH + 1); box(g, mat, -half, (Z(mid + 1) + half) / 2, 1.2, half - Z(mid + 1), wallH + 1);
  for (const s of [-1, 1]) box(g, mat, -half - 3, ez + s * 3.2, 6, 1.6, 8);           // entrance pylons
  box(g, mat, -half - 3, ez, 6, 8, 1.6, 8);
  const h = bld(g, 'The Minotaur', 'The Minotaur, son of Queen Pasiphae and a white bull from the sea. Theseus came here with a ball of thread.', X(mid) + c / 2, Z(mid) + c / 2);
  box(h, M.stone, -6, -6, 3, 2, 1); for (let k = 0; k < 9; k++) box(h, M.marble, -7 + (k % 3) * .7, -4.5 + ((k / 3) | 0) * .5, .5, .12, .08, 0).rotation.y = k;   // bones of the tribute
  mk(h, G.disc, M.straw, 5, .05, 5, 2, .3, 1.6);
  marker(g, 0, 0, { kind: 'minotaur', n, c, right, down, mid, hall });
}

// Crops on the farm-field cells round each settlement: wheat tufts, vine rows, olive groves, haystacks.
export function crops(scene, H, W, trees) {
  const wheat = [], vines = [], hay = [];
  for (const T of farms(W)) {
    const range = T.r + (T.farmland || 200), nx = Math.ceil(range / 38) + 1, nz = Math.ceil(range / 52) + 1;
    for (let cx = -nx; cx < nx; cx++) for (let cz = -nz; cz < nz; cz++) {
      const x0 = T.x + cx * 38, z0 = T.z + cz * 52, mx = x0 + 19, mz = z0 + 26, q = fieldAt(W, mx, mz), f = q && q.T === T ? q.f : 0;
      if (!f || H(mx, mz) < 2.5 || slope(H, mx, mz) > .35 || inSettlement(W, mx, mz, 10)) continue;
      // every plant must stand in this farm's own cell: not on a road, a site, the aqueduct or a neighbour's field
      const clear = (x, z) => { const p = fieldAt(W, x, z); return p && p.T === T && p.cx === cx && p.cz === cz && W._roadD(x, z) > 8 && H(x, z) > 2; };
      if (f === 1) { for (let x = x0 + 3; x < x0 + 36; x += 1.5) for (let z = z0 + 3; z < z0 + 50; z += 1.5) { const wx = x + rnd() * .8, wz = z + rnd() * .8; if (clear(wx, wz)) wheat.push([wx, wz]); } if (rnd() < .5) { const hx = mx + (rnd() - .5) * 20, hz = mz + (rnd() - .5) * 30; if (clear(hx, hz)) hay.push([hx, hz]); } }
      else if (f === 2) { for (let x = x0 + 3; x < x0 + 36; x += 2.6) for (let z = z0 + 3; z < z0 + 50; z += 1.7) if (clear(x, z)) vines.push([x, z]); }
      else if (f === 4) { for (let x = x0 + 5; x < x0 + 35; x += 7.5) for (let z = z0 + 5; z < z0 + 49; z += 7.5) if (clear(x, z)) trees.push({ x: x + rnd() * .5, z: z + rnd() * .5, y: H(x, z), type: 'olive', s: .7 + rnd() * .3 }); }
    }
  }
  const o = new THREE.Object3D(), c = new THREE.Color();
  const put = (list, geo, mat, fn) => {
    if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, z], i) => { o.position.set(x, H(x, z), z); o.rotation.set(0, rnd() * 6, 0); o.scale.set(1, 1, 1); fn && fn(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; scene.add(im); return im;
  };
  const tuft = new THREE.ConeGeometry(.55, 1.3, 5, 1, true).translate(0, .65, 0);
  const wm = put(wheat, tuft, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), (o) => { o.scale.setScalar(.8 + rnd() * .5); });
  if (wm) { wheat.forEach((_, i) => { c.setHSL(.12 + rnd() * .03, .55, .55 + rnd() * .12); wm.setColorAt(i, c); }); }
  const vm = put(vines, new THREE.BoxGeometry(.7, 1.3, .9).translate(0, .65, 0), M.vine);
  if (vm) vm.castShadow = true;
  const hm = put(hay, new THREE.ConeGeometry(1.6, 2.8, 8).translate(0, 1.4, 0), M.hay);
  if (hm) hm.castShadow = true;
  // far fields show their colour on the ground; the tufts and rows are only drawn inside their rings
  if (wm) thin(wm, 0, RING.wheat); if (vm) thin(vm, 0, RING.vines); if (hm) thin(hm, 0, RING.vines);
  return { wheat, vines, hay };
}
