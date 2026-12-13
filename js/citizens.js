// citizens.js: the people of society.js living their day. They leave home through the front door, walk the street grid and the
// country roads to work, the market, the baths or the theatre, and go home again at dusk. Children play in the street outside.
// It also builds new houses and farms on open plots when the planner adds them, sails the merchant fleet,
// draws gold labels over people and houses, and finds the person under the mouse.
import { THREE, rnd, pick, M, G, mk, mergeGeos } from './kit.js';
import { createSociety, DAY, fmt } from './society.js';
import { occupied, field, slope, inSettlement, onTrack, trackFor, markTrack, buildTrackSet } from './terrain.js';
import { makeShip } from './buildings/harbor.js';
import { upload } from './army.js';
import { goodColor } from './trade.js';
import { nearView, liveTiles } from './lod.js';
import { createPlayer } from './player.js';

const o3 = new THREE.Object3D(), col = new THREE.Color();
const TUNIC = { rich: [0xf6f3ec, 0xf2efe6, 0xe9e4d8], mid: [0xd8c9a0, 0x5c6f8f, 0x7b8a4a, 0xc79a4a, 0x4f7f7a, 0xb08850], poor: [0x9c8a6a, 0x8a7a5a, 0xa8946c, 0x7a6a50, 0x9c4a2f] };
const DRESS = [0x8a5a7a, 0x5c6f8f, 0xc79a4a, 0x9c4a2f, 0x4f7f7a, 0xd8b0a0, 0x7a8ab0];
const SKIN = [0xe0b48c, 0xc99a70, 0xa87652, 0xeac2a0, 0x8a5a3a];

export function createCitizens(scene, W, H, ground, picks, markers, trees = []) {
  // ---------- the walking network ----------
  const nodes = [], adj = [];
  const addNode = (x, z) => { nodes.push([x, z]); adj.push([]); return nodes.length - 1; };
  const link = (a, b) => { if (a === b || adj[a].some(e => e[0] === b)) return; const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); };
  const T = W.settlements.find(s => s.layout), Lg = T.layout, { N, P, E, hw } = Lg;
  const gi = (i, j) => (i + N) * (2 * N + 1) + (j + N);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) addNode(T.x + i * P, T.z + j * P);
  const span = new Map();                                               // blocks covered by one big district: no street runs through
  for (const [key, sp] of Object.entries(T.special || {})) { const [bx, bz] = key.split(',').map(Number), [sx, sz] = sp.span || [1, 1]; for (let a = 0; a < sx; a++) for (let b = 0; b < sz; b++) span.set(`${bx + a},${bz + b}`, key); }
  const same = (a, b) => { const p = span.get(a), q = span.get(b); return p && p === q; };
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    if (i < N && !same(`${i},${j - 1}`, `${i},${j}`)) link(gi(i, j), gi(i + 1, j));
    if (j < N && !same(`${i - 1},${j}`, `${i},${j}`)) link(gi(i, j), gi(i, j + 1));
  }
  const gridN = nodes.length;
  const roadNodes = [];
  for (const R of W._roads || []) {
    const ids = []; let last = null;
    R.forEach(([x, z], k) => { if (!last || Math.hypot(x - last[0], z - last[1]) > 9 || k === R.length - 1) { ids.push(addNode(x, z)); last = [x, z]; } });
    for (let k = 1; k < ids.length; k++) link(ids[k - 1], ids[k]);
    roadNodes.push(ids);
  }
  const NG = 30, ngrid = new Map(), cellOf = (x, z) => `${Math.floor(x / NG)},${Math.floor(z / NG)}`;
  nodes.forEach(([x, z], i) => { const k = cellOf(x, z); if (!ngrid.has(k)) ngrid.set(k, []); ngrid.get(k).push(i); });
  const nearNodes = (x, z, r) => { const out = [], cx = Math.floor(x / NG), cz = Math.floor(z / NG), k = Math.ceil(r / NG); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (const i of ngrid.get(`${cx + a},${cz + b}`) || []) { const d = Math.hypot(nodes[i][0] - x, nodes[i][1] - z); if (d <= r) out.push([i, d]); } return out.sort((p, q) => p[1] - q[1]); };
  // junctions: road points that touch another road or the city, and road ends that stop at a gate
  roadNodes.forEach((ids, r) => {
    for (const i of ids) for (const [j] of nearNodes(nodes[i][0], nodes[i][1], 11)) if (!ids.includes(j)) link(i, j);
    for (const i of [ids[0], ids[ids.length - 1]]) { const nb = nearNodes(nodes[i][0], nodes[i][1], 130).filter(([j]) => !ids.includes(j)); if (nb.length && !adj[i].some(([j]) => !ids.includes(j))) link(i, nb[0][0]); }
  });
  // footpaths: a road that ends at an estate's wall is walked on through the grounds to the road named in its 'walk'
  (W._roads || []).forEach((R, r) => { if (!R.walk) return; const k = (W._roads || []).findIndex(Q => Q.name === R.walk); if (k < 0) return;
    const a = roadNodes[r][0], ids = roadNodes[k]; let bj = -1, bd = 1e9; for (const j of ids) { const d = Math.hypot(nodes[j][0] - nodes[a][0], nodes[j][1] - nodes[a][1]); if (d < bd) { bd = d; bj = j; } } if (bj >= 0) link(a, bj); });
  const nearest = (x, z) => { for (const r of [40, 120, 400, 1500]) { const n = nearNodes(x, z, r); if (n.length) return n[0][0]; } return -1; };
  // shortest paths, remembered
  const cache = new Map();
  function route(a, b) {
    const key = a * 100000 + b; if (cache.has(key)) return cache.get(key);
    const dist = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), heap = [[0, a]]; dist[a] = 0;
    while (heap.length) {
      let m = 0; for (let k = 1; k < heap.length; k++) if (heap[k][0] < heap[m][0]) m = k;       // small graph: a plain scan is fast enough
      const [d, u] = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop();
      if (u === b) break; if (d > dist[u]) continue;
      for (const [v, w] of adj[u]) { const nd = d + w; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; heap.push([nd, v]); } }
    }
    let out = null; if (dist[b] < Infinity) { out = []; for (let u = b; u !== -1; u = prev[u]) out.push(u); out.reverse(); }
    if (cache.size > 6000) cache.clear(); cache.set(key, out); return out;
  }

  // ---------- doors: where a building is entered from the street ----------
  const inCity = (x, z) => Math.abs(x - T.x) <= E + 6 && Math.abs(z - T.z) <= E + 6;
  function door(x, z, p) {
    const b = p?.box; const x0 = b ? b.min.x : x - 2, x1 = b ? b.max.x : x + 2, z0 = b ? b.min.z : z - 2, z1 = b ? b.max.z : z + 2;
    if (inCity(x, z)) {                                                 // the nearest street in front of the building
      let best = null, bd = 1e9;
      for (let i = -N; i <= N; i++) {
        const X = T.x + i * P, dxl = Math.max(0, x0 - X, X - x1); if (dxl < bd) { bd = dxl; const s = x < X ? -1 : 1, zc = Math.max(z0 + 1, Math.min(z1 - 1, z)); best = { st: [X + s * (hw(i) - .7), zc], face: [x < X ? x1 : x0, zc] }; }
        const Z = T.z + i * P, dzl = Math.max(0, z0 - Z, Z - z1); if (dzl < bd) { bd = dzl; const s = z < Z ? -1 : 1, xc = Math.max(x0 + 1, Math.min(x1 - 1, x)); best = { st: [xc, Z + s * (hw(i) - .7)], face: [xc, z < Z ? z1 : z0] }; }
      }
      if (best && bd < 40) return [best.st[0], best.st[1], best.face[0], best.face[1]];
    }
    const n = nearest(x, z), [nx, nz] = n >= 0 ? nodes[n] : [x, z + 10];   // out in the country: the side facing the road
    const fx = Math.max(x0, Math.min(x1, nx)), fz = Math.max(z0, Math.min(z1, nz)), dx = nx - fx, dz = nz - fz, d = Math.hypot(dx, dz) || 1;
    return [fx + dx / d * 2, fz + dz / d * 2, fx, fz];
  }

  // ---------- open plots where new houses and farms can go ----------
  const plots = [], treeNear = (x, z, r) => trees.some(t => Math.abs(t.x - x) < r && Math.abs(t.z - z) < r);
  // every clear patch on every island: off roads, fields, buildings, trees and steep ground. Each has a price by how close it is to a town.
  const lands = [{ x: W.island.x, z: W.island.z, r: W.island.r - 60, id: 'atlantis' }, ...(W.isles || []).map(I => ({ ...I, id: I.id })), ...(W.lands || []).map(I => ({ ...I, id: 'atlantis' }))];
  const towns = [...W.settlements.map(T => [T.x, T.z, T.tier === 'city' ? 1 : .6]), ...W.sites.filter(s => s.label).map(s => [s.x, s.z, .35])];
  for (const Ld of lands) {
    const round = !Ld.len, step = 28, n = round ? 48 : 24;
    for (let gx = -1; gx <= 1; gx += 2 / n) for (let gz = -1; gz <= 1; gz += 2 / n) {
      let x, z;
      if (!round) { const a = gx * Ld.len / 2 * .85, b = gz * Ld.wid / 2 * .72, c = Math.cos(Ld.ry || 0), s = Math.sin(Ld.ry || 0); x = Ld.x + a * c + b * s; z = Ld.z - a * s + b * c; }
      else { x = Ld.x + gx * Ld.r; z = Ld.z + gz * Ld.r; if (Math.hypot(x - Ld.x, z - Ld.z) > Ld.r) continue; }
      const h = H(x, z), rd = W._roadD ? W._roadD(x, z) : 99;
      if (h < 3 || h > 80 || slope(H, x, z) > .24 || rd < 12 || inCity(x, z) || inSettlement(W, x, z, 12) || occupied(W, x, z) || field(W, x, z) || treeNear(x, z, 6) || onTrack(W, x, z)) continue;
      if (plots.some(q => Math.hypot(q.x - x, q.z - z) < step)) continue;
      const flat = [[12, 0], [-12, 0], [0, 12], [0, -12]].every(([a, b]) => !occupied(W, x + a, z + b) && !field(W, x + a, z + b) && slope(H, x + a, z + b) < .2 && H(x + a, z + b) > 3 && !treeNear(x + a, z + b, 6));
      const near = Math.max(0, ...towns.map(([tx, tz, w]) => w * Math.max(0, 1 - Math.hypot(tx - x, tz - z) / 700)));
      plots.push({ x, z, farm: flat, island: Ld.id, price: Math.round((12 + 60 * near + (rd < 40 ? 8 : 0)) * 400), road: rd < 40 });
    }
  }

  // ---------- the society ----------
  const S = createSociety(W, picks, markers, { door, plots });
  const people = S.people;
  const homeOf = p => p.hh.home;
  // ---------- seats and standing room: the crowd at the arena, the theatres and every sight is made of the townsfolk who came and paid ----------
  const at = (m, dx, dz) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + dx * c + dz * s, m.z - dx * s + dz * c]; };
  const nearestPlace = (m, test, max) => { let best = null, bd = max; for (const L of S.places) if (test(L)) { const d = Math.hypot(L.x - m.x, L.z - m.z); if (d < bd) { bd = d; best = L; } } return best; };
  for (const m of markers) {
    if (m.kind !== 'arena' && m.kind !== 'theatre') continue;
    const L = nearestPlace(m, m.kind === 'arena' ? L => L.arena : L => /actor/.test(L.trade), 90); if (!L) continue;
    const seats = [];
    if (m.kind === 'arena') {                                          // eight tiers: the rich at the front, the middling above, standing room at the top
      const { A, B, ar } = m;
      for (let k = 0; k < 8; k++) { const f = ar + .06 + k * (1 - ar - .08) / 8 + .012, n = Math.floor(2 * Math.PI * Math.sqrt((A * A + B * B) / 2) * f / .9);
        for (let i = 0; i < n; i++) { const t = (i + (k % 2) * .5) / n * Math.PI * 2, x = m.x + Math.cos(t) * A * f, z = m.z + Math.sin(t) * B * f; seats.push({ x, z, y: m.y - .3 + 1.6 + k * 1.6, ry: Math.atan2(m.x - x, m.z - z), band: k < 2 ? 0 : k < 6 ? 1 : 2, sit: k < 7 }); } }
    } else {
      const [sx, sz] = at(m, m.stage[0], m.stage[1]), R = m.rows.length;
      m.rows.forEach((row, k) => { const n = Math.floor((m.a1 - m.a0) * row.r / .8);
        for (let i = 0; i < n; i++) { const ph = m.a0 + (i + .5) / n * (m.a1 - m.a0), [x, z] = at(m, Math.sin(ph) * row.r, Math.cos(ph) * row.r); seats.push({ x, z, y: m.y + row.y - .42, ry: Math.atan2(sx - x, sz - z), band: k < R / 4 ? 0 : k < R * .7 ? 1 : 2, sit: true }); } });
    }
    L.seats = (L.seats || []).concat(seats);
    for (const q of S.places) if (q !== L && q.arena && m.kind === 'arena' && Math.hypot(q.x - m.x, q.z - m.z) < 90) q.seats = L.seats;   // the imperial box shares the stands
  }
  // other sights, baths, temples and gardens: their painted crowds give way to the visitors who are really there
  for (const m of markers) {
    if (m.kind !== 'crowd') continue;
    const L = nearestPlace(m, L => L.leisure && !L.market && !L.seats, 45); if (!L) continue;
    m.claimed = true; const spots = L.seats || (L.seats = []);
    for (let k = 0; k < Math.max(3, m.n * 1.5); k++) { const r = Math.sqrt(rnd()) * m.r, an = rnd() * 6.28; spots.push({ x: m.x + Math.cos(an) * r, z: m.z + Math.sin(an) * r, y: m.y + .14, ry: rnd() * 6.28, band: 1, sit: !!m.sit, stand: true }); }
  }
  function takeSeat(p, L) {
    const want = S.seatClass(p), list = L.seats; let seat = null;
    for (let k = 0; k < 24 && !seat; k++) { const q = list[Math.floor(rnd() * list.length)]; if (!q.p && (q.stand || q.band === want || k > 16)) seat = q; }
    if (!seat) return false;
    seat.p = p; p.seat = seat; p.seatAt = L; p.x = seat.x; p.z = seat.z; p.y = seat.y; p.ry = seat.ry; p.inside = null; p.plan = 'watch';
    p.leave = S.showOn(L) ? S.showEnds(L) + rnd() * .012 : S.t + .05 + rnd() * .04; return true;
  }
  function leaveSeat(p) {                                              // out through the gate with the rest of the crowd
    const q = p.seat; if (!q) return; q.p = null; p.seat = null; const D = p.seatAt?.door; if (D) { p.x = D[0]; p.z = D[1]; } p.y = undefined; p.seatAt = null;
  }
  S.seated = L => (L.seats || []).filter(q => q.p).length;
  for (const p of people) init(p);
  function init(p) {
    if (p.seat) leaveSeat(p);
    const H0 = homeOf(p); p.x = H0.door[0]; p.z = H0.door[1]; p.inside = H0; p.path = null; p.plan = 'home'; p.next = 0; p.acc = 0;
    p.sp = p.kind === 'child' ? 1.5 + rnd() * .3 : p.kind === 'elder' ? 1.1 + rnd() * .2 : 1.6 + rnd() * .4; p.lane = (rnd() - .5) * 2.2; p.o = p.seed * .05;
    const c = p.hh.kind === 'pirate' ? [0x3a2a2a, 0x7a2a22, 0x2a3a4a] : p.gladiator ? [0xc9b48a] : p.status === 'enslaved' ? [0xa89a7a, 0x9a8c6c] : p.sex === 'f' && p.kind !== 'child' ? DRESS : TUNIC[p.hh.cls];
    p.color = pick(c); p.skin = pick(SKIN);
  }

  // ---------- walking ----------
  function walkTo(p, x, z, plan, target, face) {
    if (p.seat) leaveSeat(p);
    const a = nearest(p.x, p.z), b = nearest(x, z), r = a >= 0 && b >= 0 && Math.hypot(p.x - x, p.z - z) > 30 ? route(a, b) : null;
    const pts = [[p.x, p.z]]; if (p.inside?.door) pts.push([p.inside.door[0], p.inside.door[1]]);
    if (r) for (const n of r) pts.push(nodes[n]);
    pts.push([x, z]); if (face) pts.push(face);
    p.path = pts; p.pi = 1; p.plan = plan; p.target = target; p.inside = null; p.face = !!face; p.leave = 0; p.atWork = false;
  }
  const goPlace = (p, L, plan) => walkTo(p, L.door[0], L.door[1], plan, L, L.door.length > 2 ? [L.door[2], L.door[3]] : null);
  const goHome = p => { const H0 = homeOf(p); walkTo(p, H0.door[0], H0.door[1], 'home', H0, H0.door.length > 2 ? [H0.door[2], H0.door[3]] : null); };
  function stepPath(p, dist) {
    while (dist > 0 && p.path) {
      const [tx, tz] = p.path[p.pi], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d <= dist) { p.x = tx; p.z = tz; dist -= d; p.pi++; if (p.pi >= p.path.length) { p.path = null; arrive(p); } }
      else { p.x += dx / d * dist; p.z += dz / d * dist; p.ry = Math.atan2(dx, dz); dist = 0; }
    }
  }
  // what happens on arrival
  function arrive(p) {
    const L = p.target;
    switch (p.plan) {
      case 'home': p.inside = homeOf(p); S.endShift(p); S.home(p); break;
      case 'work': p.atWork = true; p.inside = (L.outdoor || L.onsite || L.market || L.guard || p.seed < .35) ? null : L; p.wander = [p.x, p.z]; break;
      case 'shop': S.shop(p, L); p.inside = L; p.leave = S.t + .02; break;
      case 'lunch': S.lunch(p, L); p.inside = L; p.leave = S.t + .025; p.lunched = S.day; break;
      case 'leisure': S.visit(p, L); if (L.seats?.length && takeSeat(p, L)) break; p.inside = L; p.leave = S.t + .05 + rnd() * .04; break;
      case 'school': S.visit(p, L); p.inside = L; p.leave = .44 + p.o; break;
      case 'doctor': S.shop(p, L); p.inside = L; p.leave = S.t + .03; break;
      case 'debt': p.atWork = true; p.inside = null; p.wander = [p.x, p.z]; break;
      default: p.inside = null;
    }
  }
  // the day's plan
  function decide(p) {
    const t = S.t, o = p.o;
    if (p.respawn) { p.respawn = false; p.path = null; init(p); return; }
    if (p.state === 'captive') { const c = p.captiveAt; p.path = null; p.inside = c; if (c) { p.x = c.door[0]; p.z = c.door[1]; } return; }
    if (p.state === 'debt') { const D = S.debtPlace(p); if (D && p.target !== D && !p.path) goPlace(p, D, 'debt'); return; }
    if (p.goHome) { p.goHome = false; p.atWork = false; goHome(p); return; }
    const atHome = p.inside === homeOf(p) && !p.path;
    if (t < .23 + o || t > .86 + o) { if (!atHome && !p.path && p.plan !== 'home') { p.atWork = false; goHome(p); } return; }
    if (p.leave && t > p.leave && !p.path) { p.leave = 0; if (p.plan === 'lunch' && (p.job || p.office)) { goPlace(p, p.office?.place || p.job, 'work'); return; } if (p.kind === 'child' && p.plan === 'school') { p.plan = 'play'; p.inside = null; walkTo(p, homeOf(p).door[0], homeOf(p).door[1], 'play', null); return; }
      if ((p.plan === 'watch' || p.plan === 'leisure') && p.kind !== 'child' && p.hh.shopDay !== S.day && t < .84) { p.hh.shopDay = S.day; const F = S.grocer(p); if (F) { goPlace(p, F, 'shop'); return; } }
      goHome(p); return; }
    if (p.path || p.leave) return;
    if (p.hp < 45 && p.plan !== 'doctor' && p.kind !== 'child' && (p.purse + p.hh.savings) > 40) { const D = S.doctor(p); if (D) { goPlace(p, D, 'doctor'); return; } }
    const work = p.office?.place || p.job;
    if (p.kind === 'adult' && work && !p.domestic) {
      const fest = S.festival() && !p.office && !work.arena && !/actor/.test(work.trade) && !work.guard, end = fest ? .56 + o * .4 : .79 + o;   // on festival days work stops early for the games
      if (t < .53 + o || (t > .64 && t < end)) { if (!(p.atWork && p.target === work)) goPlace(p, work, 'work'); return; }
      if (t < .64 && p.lunched !== S.day) { const F = S.foodStop(p); if (F) { p.atWork = false; goPlace(p, F, 'lunch'); return; } }
      if (t >= end) {
        p.atWork = false;
        if (fest && p.outed !== S.day && rnd() < .75) { p.outed = S.day; const Lz = S.leisure(p); if (Lz) { goPlace(p, Lz, 'leisure'); return; } }
        if (p.hh.shopDay !== S.day) { p.hh.shopDay = S.day; const F = S.grocer(p); if (F) { goPlace(p, F, 'shop'); return; } }   // someone buys the family's food on the way home
        const Lz = rnd() < .3 && S.leisure(p); if (Lz) goPlace(p, Lz, 'leisure'); else goHome(p); return;
      }
      return;
    }
    if (p.kind === 'child') {
      if (t < .3 + o) return;
      if (t < .33 + o && p.plan !== 'school' && p.schooled !== S.day && p.hh.cls !== 'poor' && p.age >= 6) { p.schooled = S.day; const Sc = S.school(p); if (Sc) { goPlace(p, Sc, 'school'); return; } }
      if (t < .8) { if (atHome || p.plan === 'home') { p.inside = null; p.plan = 'play'; p.wander = [homeOf(p).door[0], homeOf(p).door[1]]; } return; }
      if (p.plan === 'play') goHome(p); return;
    }
    // homemakers, elders, household servants: the morning shopping, an errand, an afternoon out
    if (t > .3 + o && t < .5 && p.hh.shopDay !== S.day && p.kind !== 'child') { p.hh.shopDay = S.day; const F = S.grocer(p); if (F) { goPlace(p, F, 'shop'); return; } }
    if (t > .5 && t < .56 && p.errand !== S.day && rnd() < .25) { p.errand = S.day; const E = S.errand(p); if (E) { goPlace(p, E, 'shop'); return; } }
    if (t > .56 && t < .7 && p.outed !== S.day && rnd() < (S.festival() ? .85 : .5)) { p.outed = S.day; const Lz = S.leisure(p); if (Lz) { goPlace(p, Lz, 'leisure'); return; } }
  }

  // ---------- drawing ----------
  const CAP = 2000;
  const bodyG = new THREE.CylinderGeometry(.17, .3, 1.15, 6).translate(0, .575, 0), headG = new THREE.SphereGeometry(.16, 6, 5).translate(0, 1.33, 0);
  const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, CAP); m.count = 0; m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const body = inst(bodyG, new THREE.MeshLambertMaterial({ color: 0xffffff })), head = inst(headG, new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const basket = inst(new THREE.BoxGeometry(.34, .22, .26), new THREE.MeshLambertMaterial({ color: 0xffffff }));   // tinted by what was bought
  const shown = [];

  // Shash has his own figure: white sweater, dark trousers, round glasses. Faces +z like everyone else.
  const heroFig = (() => {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), sweater = lam(0xf3f1ea), rib = lam(0xe2ded2), trousers = lam(0x2f3644), shoe = lam(0x5a3a24), skin = lam(0xc99a70), hair = lam(0x241a14), black = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const g = new THREE.Group(), add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const limb = (x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); g.add(piv); return piv; };
    const legs = [-1, 1].map(s => { const L = limb(s * .095, .8); add(new THREE.CapsuleGeometry(.075, .58, 3, 8), trousers, 0, -.4, 0, L); add(new THREE.BoxGeometry(.12, .08, .24), shoe, 0, -.78, .04, L); return L; });
    const torso = add(new THREE.CapsuleGeometry(.2, .4, 4, 10), sweater, 0, 1.1, 0); torso.scale.set(1.05, 1, .74);
    add(new THREE.CylinderGeometry(.205, .205, .07, 10), rib, 0, .84, 0).scale.set(1.05, 1, .74);
    add(new THREE.TorusGeometry(.075, .022, 6, 12).rotateX(Math.PI / 2), rib, 0, 1.4, 0);
    const arms = [-1, 1].map(s => { const A = limb(s * .26, 1.32); add(new THREE.CapsuleGeometry(.062, .44, 3, 8), sweater, 0, -.26, 0, A); add(new THREE.SphereGeometry(.052, 8, 6), skin, 0, -.54, 0, A); return A; });
    add(new THREE.CylinderGeometry(.055, .06, .1, 8), skin, 0, 1.46, 0);
    add(new THREE.SphereGeometry(.15, 12, 10), skin, 0, 1.6, 0);
    add(new THREE.SphereGeometry(.157, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, 1.62, -.012);
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(.04, .009, 5, 14), black, s * .055, 1.61, .142); add(new THREE.BoxGeometry(.008, .008, .13), black, s * .1, 1.615, .08); }
    add(new THREE.BoxGeometry(.03, .008, .008), black, 0, 1.615, .146);
    g.scale.setScalar(1.06); g.visible = false; scene.add(g);
    return { g, legs, arms };
  })();

  // new houses and farms on open plots
  const builtMeshes = new Map(), live = liveTiles(scene, mergeGeos), newTracks = []; let tracksDirty = false, trackMesh = null;
  const hip = (g, w, d, y, h, mat = M.roofA) => { const r = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0), mat); r.position.y = y; r.scale.set(w * 1.08, h, d * 1.08); g.add(r); };
  const DRAW = {
    house: g => { mk(g, G.box, M.plaster, 0, 0, 0, 7, 3.4, 6); hip(g, 7, 6, 3.4, 1.6); mk(g, G.box, M.dark, 0, 0, 3.02, 1.1, 2.1, .06); },
    farm: g => { mk(g, G.box, M.plaster2, 0, 0, 0, 9, 3.4, 7); hip(g, 9, 7, 3.4, 1.8); mk(g, G.box, M.dark, 0, 0, 3.52, 1.1, 2.1, .06);
      for (let k = -2; k <= 2; k++) mk(g, G.box, M.hay, 14 + k * 2.2, 0, 0, 1.2, .35, 13); for (const zz of [-7.4, 7.4]) mk(g, G.box, M.wood, 14, 0, zz, 12, .9, .12); },
    bakery: g => { DRAW.workshop(g); mk(g, G.dome, M.plaster2, -5.6, 0, 0, 1.6, 1.4, 1.6); mk(g, G.col, M.stone, -5.6, 1.2, 0, .3, 1.4, .3); },
    workshop: g => { mk(g, G.box, M.plaster, 0, 0, 0, 9, 4, 7); hip(g, 9, 7, 4, 1.6, M.roofB); mk(g, G.box, M.awning, 0, 2.6, 4, 7, .12, 1.6); mk(g, G.box, M.wood, 0, 0, 3.7, 5, .9, .7); mk(g, G.box, M.dark, 3, 0, 3.52, 1.2, 2.3, .06); },
    inn: g => { mk(g, G.box, M.ochreWall, 0, 0, 0, 10, 6.4, 8); hip(g, 10, 8, 6.4, 1.8, M.roofC); mk(g, G.box, M.wood, 0, 3, 4.3, 9, .2, .9); mk(g, G.box, M.dark, 0, 0, 4.02, 1.4, 2.4, .06); },
    warehouse: g => { mk(g, G.box, M.wall, 0, 0, 0, 16, 5, 8); hip(g, 16, 8, 5, 1.6, M.roofB); for (const xx of [-4, 0, 4]) mk(g, G.box, M.dark, xx, 0, 4.02, 1.8, 3, .06); },
    baths: g => { mk(g, G.box, M.plaster, 0, 0, 0, 12, 5, 10); mk(g, G.dome, M.plaster2, 0, 5, 0, 3.6, 2.6, 3.6); mk(g, G.box, M.dark, 0, 0, 5.02, 1.6, 2.6, .06); mk(g, G.col, M.stone, 4.6, 5, -3.6, .4, 2, .4); },
    temple: g => { mk(g, G.box, M.marble, 0, 0, 0, 8, 1.2, 13); mk(g, G.box, M.marble, 0, 1.2, -1.5, 6.4, 5, 8.6); for (let k = 0; k < 4; k++) mk(g, G.col, M.marble, -2.7 + k * 1.8, 1.2, 4.9, .32, 5, .32); hip(g, 8, 13, 6.2, 1.6, M.roofA); },
  };
  S.onBuild = (Hm, kind) => {
    const g = new THREE.Group(), y = H(Hm.x, Hm.z) - .2; g.position.set(Hm.x, y, Hm.z);
    (DRAW[kind] || DRAW.workshop)(g);
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    live.add(Hm, g); builtMeshes.set(Hm, g);                              // merged into its 200 m tile with the other new houses
    if (W._tracks) { const others = [...S.homes, ...S.places].filter(o => o !== Hm && o !== Hm.place && (o.plot || o.pick < 0)), block = (x, z) => field(W, x, z) || treeNear(x, z, 2.5) || others.some(o => Math.abs(o.x - x) < 9 && Math.abs(o.z - z) < 9);
      const t = trackFor(W, H, Hm.x, Hm.z, 7, null, 2, block); if (t) { t.name = `Track to ${Hm.name || 'a new house'}`; W._tracks.push(t); markTrack(W, t); newTracks.push(t); tracksDirty = true; } }   // a dirt track out to the road
    const box = new THREE.Box3().setFromObject(g), idx = picks.length, L = Hm.place || null;
    const desc = { house: 'A new house raised on an open plot.', farm: 'A new farm cleared on open land: a farmhouse, a fence and rows of crops.', bakery: 'A new bakery with its domed oven, built as the town grew.', workshop: 'A new workshop with a shop counter under an awning.', inn: 'A new inn (caupona) with rooms upstairs and a bar below.', warehouse: 'A new warehouse (horrea) for grain, oil and wine.', baths: 'New public baths (balnea), paid for by the city.', temple: 'A new temple, paid for by the city.' }[kind] || 'A new building on an open plot.';
    picks.push({ box, info: { name: L ? L.title : Hm.name, desc }, town: 'New plots' });
    const dr = door(Hm.x, Hm.z, { box }); Hm.pick = idx; Hm.door = dr;
    const e = S.byPick.get(idx) || {}; if (Hm.households) e.home = Hm; if (L) { e.place = L; L.door = dr; L.pick = idx; } S.byPick.set(idx, e);
  };
  // Shash takes his empty house near the banker's table before the first wave of settlers comes
  const hero = createPlayer(S);
  // the first wave of settlers: families come for the open posts and build on open plots (now that houses can be drawn)
  S.arrivals?.(true);
  // open farmland with no farm on it gets one: a family clears the plot, builds a farmhouse and sows it
  for (const [id, n] of [['atlantis', 6], ['crete', 3]]) for (let k = 0; k < n; k++) S.adjust?.('farms', 1, id);
  S.onRemove = Hm => { const g = builtMeshes.get(Hm); if (g) { live.remove(Hm); builtMeshes.delete(Hm); } if (Hm.pick >= 0 && picks[Hm.pick]) picks[Hm.pick].box.makeEmpty(); };

  // the merchant fleet on the sea lane, as many ships as the planner says
  const fleet = [], lane = (W.lanes || [])[0];
  let lanePts = null, laneAcc = null;
  if (lane) { lanePts = lane.pts.map(([x, z]) => [x, z]); laneAcc = [0]; for (let i = 1; i < lanePts.length; i++) laneAcc.push(laneAcc[i - 1] + Math.hypot(lanePts[i][0] - lanePts[i - 1][0], lanePts[i][1] - lanePts[i - 1][1])); }
  S.onShips = n => {
    if (!lanePts) return; const Lw = laneAcc[laneAcc.length - 1];
    while (fleet.length < Math.min(n, 12)) { const g = makeShip('merchant'); scene.add(g); fleet.push({ g, d: rnd() * Lw, dir: rnd() < .5 ? 1 : -1, wait: 0, i: 0 }); }
    while (fleet.length > Math.min(n, 12)) { const f = fleet.pop(); scene.remove(f.g); }
  };
  S.onShips(S.mod.ships);

  // ---------- labels ----------
  const pool = (cls, n) => Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = cls; d.style.display = 'none'; document.body.append(d); return d; });
  const purseL = pool('gold purse', 36), homeL = pool('gold house', 36);
  const show = { purses: false, homes: false };
  const v3 = new THREE.Vector3();
  function labels(camera) {
    const cx = camera.position.x, cz = camera.position.z;
    const put = (el, x, y, z, text) => { v3.set(x, y, z).project(camera); if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) { el.style.display = 'none'; return false; } el.textContent = text; el.style.display = 'block'; el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`; return true; };
    let k = 0;
    if (show.purses) { const list = shown.filter(p => p.kind !== 'child' || p.purse > 0).map(p => [p, Math.hypot(p.x - cx, p.z - cz)]).filter(a => a[1] < 220).sort((a, b) => a[1] - b[1]); for (const [p] of list) { if (k >= purseL.length) break; if (put(purseL[k], p.x, p.y + 2.1, p.z, fmt(p.status === 'enslaved' ? p.peculium : p.purse, true))) k++; } }
    for (; k < purseL.length; k++) purseL[k].style.display = 'none';
    k = 0;
    if (show.homes) { const list = S.homes.filter(Hm => !Hm.vacant && Hm.households.length).map(Hm => [Hm, Math.hypot(Hm.x - cx, Hm.z - cz)]).filter(a => a[1] < 600).sort((a, b) => a[1] - b[1]); for (const [Hm] of list) { if (k >= homeL.length) break; const sum = Hm.households.reduce((a, h) => a + h.savings, 0); if (put(homeL[k], Hm.x, ground(Hm.x, Hm.z) + 10, Hm.z, fmt(sum, true))) { homeL[k].classList.toggle('neg', sum < 0); k++; } } }
    for (; k < homeL.length; k++) homeL[k].style.display = 'none';
  }

  // ---------- picking a person ----------
  const ray = new THREE.Raycaster(), pv = new THREE.Vector3();
  function pickPerson(nx, ny, camera) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera); let best = null, bd = 1e9;
    for (const p of shown) { pv.set(p.x, p.y + .9, p.z); const dc = pv.distanceTo(camera.position), tol = Math.max(.7, dc * .008); if (ray.ray.distanceSqToPoint(pv) < tol * tol && dc < bd) { bd = dc; best = p; } }
    return best;
  }

  // ---------- update ----------
  let acc = 0;
  function update(dt, time, camera, focus) {
    const sdt = dt * S.speed; S.tick(sdt); acc += sdt;
    if (S.speed > 0 && acc > DAY / 400) { const n = Math.floor(acc / (DAY / 400)); acc -= n * DAY / 400; if (S.t > .4 && S.t < .75 && rnd() < .02 * n) S.bout(); }
    const fx = focus.x, fz = focus.z, seen = Math.min(650, Math.max(160, (camera.position?.y || 200) * 2.4)), seen2 = seen * seen;   // out of sight, people walk the long way faster
    shown.length = 0;
    for (const p of people) {
      if (p.sp === undefined) init(p);                                   // born or arrived since the last frame
      if (p.ride) continue;                                              // riding home on a new horse (drawn by trade.js)
      if (S.speed > 0) {
        if (!p.path && (p.next -= sdt) <= 0) { p.next = 2 + rnd() * 3; decide(p); }
        if (p.path) { const dx = p.x - fx, dz = p.z - fz, offscreen = dx * dx + dz * dz > seen2; stepPath(p, p.sp * sdt * (offscreen ? 5 : 1)); }
        else if (p.atWork) { p.acc += sdt; if (p.acc > 1) { if (p.state === 'debt') S.debtWork(p, p.acc); else S.work(p, p.acc); p.acc = 0; } }
        if (!p.path && !p.inside && p.wander && (p.atWork || p.plan === 'play')) {   // idle about the door, or play in the street
          if (!p.wt || (p.wt -= sdt) <= 0) { p.wt = 2 + rnd() * 5; const r = p.plan === 'play' ? 7 : 3.5; p.wx = p.wander[0] + (rnd() - .5) * 2 * r; p.wz = p.wander[1] + (rnd() - .5) * 2 * r; }
          const dx = p.wx - p.x, dz = p.wz - p.z, d = Math.hypot(dx, dz); if (d > .2) { const v = Math.min(d, (p.plan === 'play' ? 2.2 : .8) * sdt); p.x += dx / d * v; p.z += dz / d * v; p.ry = Math.atan2(dx, dz); p.moving = true; } else p.moving = false;
        }
      }
      if (p.inside || p.state === 'captive') continue;
      if (!nearView(p.x, p.y ?? 0, p.z) || shown.length >= CAP) continue;   // only people inside the camera's people ring are drawn
      shown.push(p);
    }
    // draw
    const n = shown.length;
    for (let i = 0; i < n; i++) {
      const p = shown[i], q = p.seat; if (q) p.y = q.y; else { const gy = ground(p.x, p.z); p.y = p.y === undefined || Math.abs(p.y - gy) > 3 ? gy : p.y + (gy - p.y) * Math.min(1, dt * 6); }
      const s = p.kind === 'child' ? .6 + Math.min(p.age, 14) * .022 : 1, walking = !!p.path || p.moving, bob = walking ? Math.abs(Math.sin(time * 7 + p.seed * 9)) * .06 : q && !q.stand && S.showOn(p.seatAt) ? Math.max(0, Math.sin(time * 8 + p.seed * 9)) * .07 : 0;
      let ox = 0, oz = 0; if (p.path) { const c = Math.cos(p.ry || 0), sn = Math.sin(p.ry || 0); ox = c * p.lane; oz = -sn * p.lane; }
      o3.position.set(p.x + ox, p.y + bob, p.z + oz); o3.rotation.set(0, p.ry || 0, 0); o3.scale.set(s, q?.sit ? s * .8 : s, s); if (p.player) o3.scale.setScalar(0); o3.updateMatrix();
      body.setMatrixAt(i, o3.matrix); head.setMatrixAt(i, o3.matrix); body.setColorAt(i, col.set(p.color)); head.setColorAt(i, col.set(p.skin));
      if ((p.plan === 'home' && p.lastBuy && p.path) || p.plan === 'shop') { o3.position.set(p.x + ox + Math.cos(p.ry || 0) * .3, p.y + bob + .75, p.z + oz - Math.sin(p.ry || 0) * .3); o3.updateMatrix(); }
      else o3.scale.setScalar(0), o3.updateMatrix();
      basket.setMatrixAt(i, o3.matrix); basket.setColorAt(i, col.set(goodColor(p.carry)));
    }
    for (const m of [body, head, basket]) { m.count = n; upload(m, n); }
    if (tracksDirty) { tracksDirty = false; trackMesh = buildTrackSet(scene, H, newTracks, mergeGeos, trackMesh); }   // new houses' tracks, one draw
    { const p = hero, F = heroFig, out = !p.inside && p.state !== 'captive' && !p.ride;          // Shash's own figure
      F.g.visible = out; if (out) {
        const gy = ground(p.x, p.z); if (p.y === undefined || Math.abs(p.y - gy) > 3) p.y = gy;
        const walking = !!p.path || p.moving, sw = walking ? Math.sin(time * 8.5) : 0, c = Math.cos(p.ry || 0), sn = Math.sin(p.ry || 0), ln = p.path ? p.lane : 0;
        F.g.position.set(p.x + c * ln, p.y + (walking ? Math.abs(sw) * .04 : 0), p.z - sn * ln); F.g.rotation.y = p.ry || 0;
        F.legs[0].rotation.x = sw * .55; F.legs[1].rotation.x = -sw * .55; F.arms[0].rotation.x = -sw * .4; F.arms[1].rotation.x = sw * .4;
      } }
    // the merchant fleet
    if (lanePts) { const Lw = laneAcc[laneAcc.length - 1]; for (const f of fleet) {
      if (f.wait > 0) f.wait -= sdt; else { f.d += f.dir * 7 * sdt; if (f.d >= Lw || f.d <= 0) { f.d = Math.max(0, Math.min(Lw, f.d)); f.dir *= -1; f.wait = 20; } }
      while (f.i < laneAcc.length - 2 && laneAcc[f.i + 1] < f.d) f.i++; while (f.i > 0 && laneAcc[f.i] > f.d) f.i--;
      const a = lanePts[f.i], b = lanePts[f.i + 1], u = (f.d - laneAcc[f.i]) / ((laneAcc[f.i + 1] - laneAcc[f.i]) || 1);
      f.g.position.set(a[0] + (b[0] - a[0]) * u, Math.sin(time + f.i) * .25, a[1] + (b[1] - a[1]) * u); if (f.wait <= 0) f.g.rotation.y = Math.atan2((b[0] - a[0]) * f.dir, (b[1] - a[1]) * f.dir) - Math.PI / 2;
    } }
  }

  return { S, update, labels, show, pickPerson, people, plots, nodes, route, door, shown, hero, go: (p, L, plan) => { if (p.sp === undefined) init(p); goPlace(p, L, plan); } };
}
