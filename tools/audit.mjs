// tools/audit.mjs: builds the whole world in Node (no browser) and reports anything that overlaps where it shouldn't:
// buildings clipping each other, roads running through buildings, crops or trees inside buildings, fields of two farms
// on the same ground. Run after every change to the map:
//   npm i three@0.160.0 && node tools/audit.mjs            (add --all to list every clash, not just the first few)
// Things that are meant to overlap (a gate over its road, a statue on a temple's steps) are listed in OK below.
const ALL = process.argv.includes('--all');
const stub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : stub(), apply: () => stub(), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => stub(), style: {} }) };

const { THREE, seed, bake } = await import('../js/kit.js');
const { WORLD: W } = await import('../js/world.js');
const T = await import('../js/terrain.js');
const { buildSettlement, buildSite } = await import('../js/towns.js');
const { aqueduct } = await import('../js/buildings/aqueduct.js');
const { crops } = await import('../js/buildings/farm.js');

seed(W.seed);
const H = T.makeHeight(W);
T.layTracks(W, H);
const scene = new THREE.Scene(), trees = [], markers = [], picks = [];
// every solid piece (wall, pier, column, stack) with its box, so trees and crops can be tested against the stone itself
const solids = [], SG = 20, sgrid = new Map(), bx = new THREE.Box3();
const add = (root, name) => {
  root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; bx.setFromObject(o); const h = bx.max.y - bx.min.y, a = (bx.max.x - bx.min.x) * (bx.max.z - bx.min.z);
    if (h < 1.2 || a > 600 || a < .02) return; const b = { x0: bx.min.x, x1: bx.max.x, z0: bx.min.z, z1: bx.max.z, y0: bx.min.y, y1: bx.max.y, town: name };
    solids.push(b); for (let i = Math.floor(b.x0 / SG); i <= Math.floor(b.x1 / SG); i++) for (let j = Math.floor(b.z0 / SG); j <= Math.floor(b.z1 / SG); j++) { const k = i + ',' + j; if (!sgrid.has(k)) sgrid.set(k, []); sgrid.get(k).push(b); } });
  const n = picks.length; bake(root, trees, picks, markers); for (let i = n; i < picks.length; i++) picks[i].town = name;
};
const solidAt = (x, z, y, m = .15) => (sgrid.get(Math.floor(x / SG) + ',' + Math.floor(z / SG)) || []).find(b => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m && b.y0 < y + 1 && b.y1 > y + 1.5);
for (const S of W.settlements) add(buildSettlement(S), S.name);
for (const S of W.sites) add(buildSite(S), S.label || S.type);
for (const A of W.aqueducts) { const S = W.settlements[0], end = S.y + T.terraceH(S, -S.terrace.N * S.terrace.P + 1) + 7; add(aqueduct(H, { ...A, y0: Math.max(H(...A.from) + .5, end + 13), y1: end + 3 }), 'Aqueduct'); }
const nTrees = trees.length;
const planted = crops(scene, H, W, trees);
T.scatterTrees(H, W, trees, W._roads);
T.clearTrackTrees(W, trees);

// Pairs that may overlap because it makes sense: a building and the things that belong to it.
const OK = [/gate|arch|entrance|bridge|stairs|steps|wall tower|city wall|aqueduct|castellum|harbour|quay|road|statue|monument|column|herm|altar|fountain|well|boardwalk|beach|mole|pier|crane/i];
const okName = n => OK.some(r => r.test(n));
const PAIRS = [['Library facade', 'Reading hall'], ['Grand Staircase', 'Hall of the Double Axes']];   // rooms built against each other
const okPair = (a, b) => PAIRS.some(([p, q]) => (a === p && b === q) || (a === q && b === p));
const fp = p => ({ x0: p.box.min.x, x1: p.box.max.x, z0: p.box.min.z, z1: p.box.max.z, y0: p.box.min.y, y1: p.box.max.y, a: (p.box.max.x - p.box.min.x) * (p.box.max.z - p.box.min.z) });
// a pick is a "building" if it is small enough to be one structure; big picks are whole sites, which hold many things on purpose
const items = picks.map(p => ({ name: p.info.name, town: p.town, ...fp(p) })).filter(b => isFinite(b.a) && b.a > 0);
const bldgs = items.filter(b => b.a < 2500 && b.y1 - b.y0 > 1.5);
const inside = (b, x, z, m = 0) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m;
const report = (title, list) => { console.log(`\n${title}: ${list.length}`); for (const l of (ALL ? list : list.slice(0, 25))) console.log('  ' + l); };

// 1. buildings clipping each other (in plan and in height); nested ones (a stall inside a market) are skipped
const clash = [];
for (let i = 0; i < bldgs.length; i++) for (let j = i + 1; j < bldgs.length; j++) {
  const a = bldgs[i], b = bldgs[j];
  if (okName(a.name) || okName(b.name) || okPair(a.name, b.name)) continue;
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox < .8 || oz < .8 || oy < .5) continue;
  const small = Math.min(a.a, b.a), share = ox * oz / small;
  if (share > .85) continue;                          // one sits wholly inside the other: a room in a hall, a stall in a market
  clash.push(`${a.name} (${a.town}) x ${b.name} (${b.town}): ${ox.toFixed(1)} x ${oz.toFixed(1)} m at ${((Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) / 2).toFixed(0)},${((Math.max(a.z0, b.z0) + Math.min(a.z1, b.z1)) / 2).toFixed(0)}`);
}
report('Buildings clipping each other', clash);

// 2. roads through buildings
const roadHits = new Map();
for (const R of W._roads) for (let i = 0; i < R.length - 1; i++) {
  const [ax, az] = R[i], [bx, bz] = R[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
  const [ex, ez] = R[R.length - 1];
  for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
    if (Math.hypot(x - ex, z - ez) < 6) continue;                 // the last few metres arrive at the place the road leads to
    for (const b of bldgs) if (!okName(b.name) && inside(b, x, z, -2)) { const key = `${R.name} through ${b.name} (${b.town}) near ${x.toFixed(0)},${z.toFixed(0)}`; const k2 = R.name + b.name + b.town; if (!roadHits.has(k2)) roadHits.set(k2, key); } }
}
report('Roads through buildings', [...roadHits.values()]);

// 3. crops and wild trees inside buildings or on roads
const cropHits = new Map(), bump = (k) => cropHits.set(k, (cropHits.get(k) || 0) + 1);
const grid = new Map(), G = 40, key = (x, z) => `${Math.floor(x / G)},${Math.floor(z / G)}`;
for (const b of bldgs) for (let gx = Math.floor(b.x0 / G); gx <= Math.floor(b.x1 / G); gx++) for (let gz = Math.floor(b.z0 / G); gz <= Math.floor(b.z1 / G); gz++) { const k = `${gx},${gz}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
const near = (x, z) => grid.get(key(x, z)) || [];
for (const [kind, list] of [['wheat', planted.wheat], ['vines', planted.vines], ['hay', planted.hay]]) for (const [x, z] of list) {
  for (const b of near(x, z)) if (inside(b, x, z, -.3)) bump(`${kind} inside ${b.name} (${b.town})`);
  if (W._roadD(x, z) < 4.5) bump(`${kind} on a road`);
}
for (const t of trees.slice(nTrees)) {
  for (const b of near(t.x, t.z)) if (inside(b, t.x, t.z, .5) && b.y1 > t.y + 1) bump(`${t.type} tree inside ${b.name} (${b.town})`);
  if (W._roadD(t.x, t.z) < 4) bump(`${t.type} tree on a road`);
}
report('Crops and wild trees where they should not be', [...cropHits].map(([k, n]) => `${k}: ${n}`));

// 3b. trees the builders planted that stand inside a building's walls
const wallTrees = new Map();
for (const t of trees) { const b = solidAt(t.x, t.z, t.y); if (b) { const k = `${t.type} tree in a wall or pier at ${b.town} (${t.x.toFixed(0)},${t.z.toFixed(0)})`; wallTrees.set(k, (wallTrees.get(k) || 0) + 1); } }
for (const [kind, list] of [['wheat', planted.wheat], ['vines', planted.vines], ['hay', planted.hay]]) for (const [x, z] of list) { const b = solidAt(x, z, H(x, z), 0); if (b) { const k = `${kind} in a wall or pier at ${b.town}`; wallTrees.set(k, (wallTrees.get(k) || 0) + 1); } }
report('Trees and crops standing inside walls, piers or columns', [...wallTrees].map(([k, n]) => `${k}: ${n}`));

// 3c. roads: two roads crossing without a junction, and roads running into the sea
const joined = (a, b) => W.roads.some(r => (r.name === a && r.join === b) || (r.name === b && r.join === a));
const cross = [];
for (let i = 0; i < W._roads.length; i++) for (let j = i + 1; j < W._roads.length; j++) {
  const A = W._roads[i], B = W._roads[j]; if (joined(A.name, B.name)) continue;
  let m = 1e9, at = null; for (const [x, z] of A) for (const [u, v] of B) { const d = Math.hypot(x - u, z - v); if (d < m) { m = d; at = [x, z]; } }
  if (m < 10) cross.push(`${A.name} x ${B.name}: ${m.toFixed(1)} m apart near ${at[0].toFixed(0)},${at[1].toFixed(0)}`);
}
report('Roads crossing or touching without a junction', cross);
const wet = [];
for (const R of W._roads) { let n = 0; for (const [x, z] of R) if (H(x, z) < .6) n++; if (n) wet.push(`${R.name}: ${n} points at sea level`); }
report('Roads in the water', wet);

// 4. fields of two farms on the same ground (checked on a 3 m grid over every farm's ring)
let shared = 0;
const farms = T.farms(W);
for (const F of farms) {
  const R = F.r + (F.farmland || 200);
  for (let x = F.x - R; x < F.x + R; x += 3) for (let z = F.z - R; z < F.z + R; z += 3) {
    const q = T.fieldAt(W, x, z); if (!q || q.T !== F) continue;
    for (const F2 of farms) if (F2 !== F) { const d = Math.max(Math.abs(x - F2.x), Math.abs(z - F2.z)); if (d < F2.r + 6) shared++; }
  }
}
console.log(`\nField ground inside another farm's buildings: ${shared} points`);

// 5. sites whose squares overlap (a site's ground is flattened to its square)
const sites = [...W.settlements, ...W.sites].filter(s => s.r > 2 && s.type !== 'beach' && !s.anchor);
const siteClash = [];
for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) {
  const a = sites[i], b = sites[j], gap = Math.max(Math.abs(a.x - b.x) - a.r - b.r, Math.abs(a.z - b.z) - a.r - b.r);
  if (gap < 0) siteClash.push(`${a.label || a.name || a.type} x ${b.label || b.name || b.type}: ${(-gap).toFixed(1)} m`);
}
report('Sites on the same ground', siteClash);

// 6. dirt tracks: not through buildings, not into the sea, no crops or trees left standing on them
const trackHits = [];
for (const R of W._tracks || []) {
  let wet = 0; const hit = new Set();
  for (let i = 0; i < R.length - 1; i++) { const [ax, az] = R[i], [bx, bz] = R[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5);
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (H(x, z) < 1) wet++;
      for (const b of bldgs) if (!okName(b.name) && b.town !== R.name.replace('Track to ', '') && inside(b, x, z, -T.TRACK_W / 2)) hit.add(`${b.name} (${b.town})`); } }   // it may reach into the place it serves
  if (wet) trackHits.push(`${R.name}: ${wet} points in the water`); for (const h of hit) trackHits.push(`${R.name} through ${h}`);
}
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const onT = (x, z, m) => (W._tracks || []).some(R => R.some((q, i) => i > 0 && Math.abs(q[0] - x) < 60 && Math.abs(q[1] - z) < 60 && segD(x, z, R[i - 1], q) < m));
let onTrackCrops = 0, onTrackTrees = 0;
for (const [x, z] of [...planted.wheat, ...planted.vines]) if (T.onTrack(W, x, z) && onT(x, z, T.TRACK_W / 2 + .3)) onTrackCrops++;
for (const t of trees) if (onT(t.x, t.z, T.TRACK_W / 2 + 1)) onTrackTrees++;
if (onTrackCrops) trackHits.push(`${onTrackCrops} crop plants on tracks`); if (onTrackTrees) trackHits.push(`${onTrackTrees} trees on tracks`);
report(`Dirt tracks (${(W._tracks || []).length} laid) through buildings, water, crops or trees`, trackHits);
console.log(`\n${picks.length} buildings, ${trees.length} trees, ${planted.wheat.length} wheat, ${planted.vines.length} vines, ${markers.length} markers`);
