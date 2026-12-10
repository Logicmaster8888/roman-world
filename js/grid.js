// grid.js: the map in 100 m squares. Each square keeps what is local: who is standing in it, who lives there,
// how many days of food are on hand within a short walk (and so how dear food is there), open plots and their price,
// and how dangerous it is (raiders, pirates, beasts and monsters nearby). It is recounted in one batch every
// two seconds, not every frame. The overlay paints one layer of it over the ground; click a square to read it.
import { THREE } from './kit.js';
import { bounds } from './terrain.js';
import { GOODS } from './society.js';

export const CELL = 100;
const FOOD = Object.keys(GOODS).filter(k => GOODS[k].food);
const letter = i => i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(65 + i - 26);

// Zones from the optimization plan: what each part of the map is for. The tag is shown on every square.
const ZONES = {
  atlantis: 'Atlantis: trade and civic heart', crete: 'Crete: farming country', magi: 'Wizard\'s isle: high risk, rare goods',
  aeaea: 'Isle of Witches: high risk, rare goods', wilds: 'Northern Wilds: frontier, raid lanes', sea: 'Open sea: boat lanes',
};

// Layers for the overlay. Sequential layers run light to dark in one hue; food runs blue (plenty, cheaper)
// through grey (normal) to red (scarce, dearer).
export const LAYERS = [
  { key: 'people', name: 'People in each square', lo: '0', hi: n => `${n}+`, ramp: ['#cce3fd', '#6aabf1', '#2370cd', '#0e3d7e'] },
  { key: 'food', name: 'Food price nearby', lo: 'Cheaper', hi: () => 'Dearer', ramp: ['#2370cd', '#84b9f3', '#efefef', '#f18a59', '#dc3c3d'], mid: true },
  { key: 'danger', name: 'Danger', lo: 'Safe', hi: () => 'Deadly', ramp: ['#fde2d8', '#f4a582', '#dc3c3d', '#7f1416'] },
  { key: 'plots', name: 'Open plots for sale', lo: '0', hi: n => `${n}+`, ramp: ['#d6f0d0', '#7cc46f', '#2f8a2a', '#145a14'] },
];
const hexes = r => r.map(h => new THREE.Color(h));
const RAMPS = Object.fromEntries(LAYERS.map(L => [L.key, hexes(L.ramp)]));
function ramp(key, t) {
  const R = RAMPS[key], x = Math.max(0, Math.min(1, t)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), f = x - i;
  return R[i].clone().lerp(R[i + 1], f);
}

export function createGrid(W, H, ground, S, scene) {
  const B = bounds(W), NX = Math.ceil((B.x1 - B.x0) / CELL), NZ = Math.ceil((B.z1 - B.z0) / CELL);
  const lands = [{ id: 'atlantis', x: W.island.x, z: W.island.z, a: W.size * .42, b: W.size * .42, ry: 0 },
    ...(W.isles || []).map(I => ({ id: I.id, x: I.x, z: I.z, a: I.len / 2, b: I.wid / 2, ry: I.ry || 0 })),
    ...(W.lands || []).map(I => ({ id: I.id, x: I.x, z: I.z, a: I.len / 2, b: I.wid / 2, ry: I.ry || 0 }))];
  const zoneOf = (x, z, land) => {
    if (!land) return 'sea'; let best = 'sea', bd = 1e9;
    for (const L of lands) { const c = Math.cos(L.ry), s = Math.sin(L.ry), u = (x - L.x) * c - (z - L.z) * s, v = (x - L.x) * s + (z - L.z) * c, d = Math.hypot(u / L.a, v / L.b); if (d < bd) { bd = d; best = L.id; } }
    return best;
  };
  const labelled = [...W.settlements.map(T => ({ name: T.name, x: T.x, z: T.z })), ...W.sites.filter(s => s.label).map(s => ({ name: s.label, x: s.x, z: s.z }))];
  const cells = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x0 = B.x0 + i * CELL, z0 = B.z0 + j * CELL, x = x0 + CELL / 2, z = z0 + CELL / 2;
    let land = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (H(x0 + 10 + a * 20, z0 + 10 + b * 20) > .4) land++;
    let near = null, nd = 140; for (const P of labelled) { const d = Math.hypot(P.x - x, P.z - z); if (d < nd) { nd = d; near = P.name; } }
    cells.push({ k: cells.length, i, j, name: `${letter(i)}${j + 1}`, x, z, x0, z0, land: land / 25, zone: zoneOf(x, z, land > 2), near,
      people: 0, residents: 0, places: [], homes: [], plots: [], free: 0, cheapest: 0, food: 0, need: 0, days: 0, price: 1, danger: 0, threats: [] });
  }
  const at = (x, z) => { const i = Math.floor((x - B.x0) / CELL), j = Math.floor((z - B.z0) / CELL); return i >= 0 && j >= 0 && i < NX && j < NZ ? cells[j * NX + i] : null; };
  // places, homes and plots do not move, so they are put in their squares once (new ones are picked up in the batch)
  let nPlaces = 0, nHomes = 0, nPlots = 0;
  const file = () => {
    for (; nPlaces < S.places.length; nPlaces++) { const L = S.places[nPlaces], c = at(L.x, L.z); if (c) c.places.push(L); }
    for (; nHomes < S.homes.length; nHomes++) { const Hm = S.homes[nHomes], c = at(Hm.x, Hm.z); if (c) c.homes.push(Hm); }
    for (; nPlots < S.plots.length; nPlots++) { const q = S.plots[nPlots], c = at(q.x, q.z); if (c) c.plots.push(q); }
  };

  // threats: where each one lives and how far its shadow reaches
  const site = t => W.sites.find(s => s.type === t), sea = k => (W.sea || []).find(s => s.kind === k), isle = id => (W.isles || []).find(I => I.id === id);
  const spot = o => o && { x: o.x, z: o.z };
  const LAIRS = {
    minotaur: [spot(site('labyrinth')), 160], ketos: [spot(sea('ketos')), 380], wolf: [spot(isle('aeaea')), 260], boar: [spot(site('huntingLodge')), 300],
    bull: [isle('crete') && { x: isle('crete').x - 200, z: isle('crete').z }, 360], shark: [spot(site('fishingCove')), 260], scylla: [spot(site('charybdis')), 220],
    serpent: [isle('crete') && { x: isle('crete').x + 300, z: isle('crete').z + 300 }, 380],
  };
  function threatList() {
    const out = [];
    const camp = S.places.find(L => L.black && L.raider), cove = S.places.find(L => L.black && !L.raider);
    const band = kind => S.people.filter(p => p.hh.kind === kind && p.kind === 'adult' && p.hp > 30 && p.state !== 'captive').length;
    if (camp) { const n = band('raider'); if (n) out.push({ name: `raiders (${n})`, x: camp.x, z: camp.z, w: n * 6, r: 520 }); }
    if (cove) { const n = band('pirate'); if (n) out.push({ name: `pirates (${n})`, x: cove.x, z: cove.z, w: n * 5, r: 420 }); }
    for (const [k, B] of Object.entries(S.beasts || {})) {
      const L = LAIRS[k]; if (!B.alive || B.peaceful || !L || !L[0]) continue;
      out.push({ name: B.name, x: L[0].x, z: L[0].z, w: (10 + (B.hits || 1) * 6 + (B.arm || 0) * 3) * (B.pack ? Math.max(1, B.n) / 2 : 1), r: L[1] });
    }
    return out;
  }

  function recount() {
    file();
    for (const c of cells) { c.people = 0; c.residents = 0; c.food = 0; c.need = 0; c.danger = 0; c.threats.length = 0; c.free = 0; c.cheapest = 0; }
    for (const p of S.people) {
      if (p.x != null) { const c = at(p.x, p.z); if (c) c.people++; }
      if (p.state === 'captive') continue;
      const h = at(p.hh.home.x, p.hh.home.z); if (!h) continue; h.residents++;
      const n = S.needs(p); for (const k of FOOD) h.need += n[k] || 0;
    }
    for (const c of cells) {
      for (const L of c.places) for (const k of FOOD) c.food += (L.stock[k] || 0) + (L.out?.[k] || 0) * Math.max(1, L.posts || 1) * .5;
      for (const Hm of c.homes) for (const hh of Hm.households) { for (const k of FOOD) c.food += hh.pantry[k] || 0; c.food += (hh.pantry.grain || 0) * 8; }
      for (const q of c.plots) if (!q.used) { c.free++; if (!c.cheapest || q.price < c.cheapest) c.cheapest = q.price; }
    }
    // food within a short walk: the square and its eight neighbours, as days of food on hand; two days is normal
    for (const c of cells) {
      let f = 0, n = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = cells[(c.j + dj) * NX + c.i + di]; if (c.i + di < 0 || c.i + di >= NX || c.j + dj < 0 || c.j + dj >= NZ || !q) continue; f += q.food; n += q.need; }
      c.days = n > .1 ? f / n : f > 0 ? 99 : 0;
      c.price = n > .1 ? Math.max(.8, Math.min(1.35, Math.pow(2 / Math.max(c.days, .05), .35))) : 1;   // scarcity raises food up to 35%, plenty lowers it up to 20%
    }
    for (const T of threatList()) {
      const i0 = Math.max(0, Math.floor((T.x - T.r - B.x0) / CELL)), i1 = Math.min(NX - 1, Math.floor((T.x + T.r - B.x0) / CELL)), j0 = Math.max(0, Math.floor((T.z - T.r - B.z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((T.z + T.r - B.z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = cells[j * NX + i], d = Math.hypot(c.x - T.x, c.z - T.z); if (d > T.r) continue;
        const v = T.w * (1 - d / T.r); c.danger += v; if (v > 2) c.threats.push(T.name);
      }
    }
    for (const c of cells) c.danger = Math.min(100, Math.round(c.danger));
    G.stamp++;
  }

  // ---------- overlay: one draped patch per square, 9 x 9 points, a little above the ground ----------
  let mesh = null, colors = null, layer = -1;
  const PN = 9;
  function buildMesh() {
    const n = cells.length * PN * PN, P = new Float32Array(n * 3), idx = [];
    let v = 0;
    for (const c of cells) {
      const base = v;
      for (let b = 0; b < PN; b++) for (let a = 0; a < PN; a++) {
        const x = c.x0 + 3 + a * (CELL - 6) / (PN - 1), z = c.z0 + 3 + b * (CELL - 6) / (PN - 1), y = Math.max(ground(x, z), 0) + (c.land > 0 ? 1.6 : .7);
        P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; v++;
      }
      for (let b = 0; b < PN - 1; b++) for (let a = 0; a < PN - 1; a++) { const p0 = base + b * PN + a, p1 = p0 + 1, p2 = p0 + PN, p3 = p2 + 1; idx.push(p0, p2, p1, p1, p2, p3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    colors = new THREE.BufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('color', colors); g.setIndex(idx);
    mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    mesh.renderOrder = 5; mesh.visible = false; mesh.name = 'grid overlay'; scene.add(mesh);
  }
  // the value a layer shows for a square, scaled 0..1, and whether the square has anything to show
  const top = { people: 1, plots: 1 };
  function value(c, key) {
    if (key === 'people') return [c.people / top.people, c.people > 0];
    if (key === 'plots') return [c.free / top.plots, c.free > 0];
    if (key === 'danger') return [c.danger / 60, c.danger > 0];
    if (key === 'food') return [c.price < 1 ? .5 - (1 - c.price) / .2 * .5 : .5 + (c.price - 1) / .35 * .5, c.residents > 0 || c.food > 0];
    return [0, false];
  }
  function paint() {
    if (layer < 0 || !mesh) return;
    const key = LAYERS[layer].key, A = colors.array;
    top.people = Math.max(10, ...cells.map(c => c.people)); top.plots = Math.max(3, ...cells.map(c => c.free));
    for (const c of cells) {
      const [t, has] = value(c, key), col = ramp(key, t), al = has ? .5 : (c.land > 0 ? .07 : 0);
      for (let q = 0; q < PN * PN; q++) { const o = (c.k * PN * PN + q) * 4; A[o] = col.r; A[o + 1] = col.g; A[o + 2] = col.b; A[o + 3] = al; }
    }
    colors.needsUpdate = true;
  }

  let acc = 99;
  const G = {
    cells, NX, NZ, at, stamp: 0, ZONES, LAYERS,
    get layer() { return layer; },
    zone: c => ZONES[c.zone] || '',
    // next layer, or off after the last; returns the layer shown (or null)
    cycle() { layer = layer + 1 >= LAYERS.length ? -1 : layer + 1; if (layer >= 0 && !mesh) buildMesh(); if (mesh) mesh.visible = layer >= 0; paint(); return layer >= 0 ? LAYERS[layer] : null; },
    show(k) { layer = LAYERS.findIndex(L => L.key === k); if (layer >= 0 && !mesh) buildMesh(); if (mesh) mesh.visible = layer >= 0; paint(); return layer >= 0 ? LAYERS[layer] : null; },
    scale() { const L = LAYERS[layer]; if (!L) return null; return { ...L, hiText: L.hi(L.key === 'people' ? top.people : L.key === 'plots' ? top.plots : 0) }; },
    // the square under a screen ray, when the overlay is showing
    pick(ray) { if (!mesh || !mesh.visible) return null; const h = ray.intersectObject(mesh, false)[0]; return h ? at(h.point.x, h.point.z) : null; },
    update(dt) { if ((acc += dt) < 2) return; acc = 0; recount(); paint(); },
    recount,
    // the busiest, dearest, most dangerous and most open squares on an island (for the dashboard)
    rank(island, key, n = 5) {
      const list = cells.filter(c => c.land > 0 && (c.zone === island || island === 'atlantis' && c.zone === 'wilds'));
      const f = { people: c => c.people, food: c => c.residents ? c.price : 0, danger: c => c.danger, plots: c => c.free }[key];
      return list.filter(c => f(c) > 0).sort((a, b) => f(b) - f(a)).slice(0, n);
    },
  };
  recount();
  S.local = (x, z) => { const c = at(x, z); return c ? c.price : 1; };   // food at a stall costs more where little is on hand nearby
  return G;
}
