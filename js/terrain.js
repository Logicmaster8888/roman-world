// terrain.js: height field, ground colours (grass, farm fields, rock, sand), sea, roads and tree instancing.
import { THREE, rnd, TX } from './kit.js';
import { track, thin, RING } from './lod.js';

function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, o = 5) { let t = 0, a = 1, f = 1, n = 0; for (let i = 0; i < o; i++) { t += vn(x * f, z * f) * a; n += a; a *= .5; f *= 2.03; } return t / n; }
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Raw landscape: a round island with a central mountain, broad rolling hills and a ragged coast.
// Few noise octaves and low frequencies keep the ground smooth.
function raw(x, z, W) {
  const I = W.island, dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz);
  let h = 10 + (fbm(x * .0024 + 3, z * .0024 + 9, 3) - .5) * 40;
  h += Math.pow(Math.max(0, 1 - d / (I.r * .5)), 1.6) * 190 * (.6 + .7 * fbm(x * .004 + 5, z * .004, 3));
  const a = Math.atan2(dz, dx), rc = I.r + (fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9, 4) - .5) * 140;
  h -= sm(rc - 130, rc + 30, d) * (h + 16);
  for (const S of W.isles || []) h = Math.max(h, isleH(x, z, S));
  for (const S of W.lands || []) h = Math.max(h, isleH(x, z, S));                // regions joined to Atlantis (the northern wilds)
  return h;
}
// Other islands (world.js `isles`): long islands with a spine of peaks, like Crete.
// u runs along the island's length, v across it; peaks are [u, height, spread].
function isleH(x, z, S) {
  const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0), dx = x - S.x, dz = z - S.z;
  const u = dx * c - dz * s, v = dx * s + dz * c, b = S.wid / 2, e = Math.hypot(u / (S.len / 2), v / b);
  if (e > 1.5) return -16;
  let h = 12 + (fbm(x * .003 + 1, z * .003 + 4, 3) - .5) * 30;
  const across = Math.max(0, 1 - (v / b) ** 2) ** 2;
  for (const [pu, ph, pw] of S.peaks || []) h += ph * Math.exp(-(((u - pu) / pw) ** 2)) * across * (.75 + .5 * fbm(x * .006, z * .006 + 2, 3));
  const ec = 1 + (fbm(u * .004 + 13, v * .01 + 7, 4) - .5) * .7;
  return h - sm(ec - .22, ec + .03, e) * (h + 16);
}
// The rectangle that holds every island: terrain, road raster, trees and the camera all use it.
export function bounds(W) {
  if (W._B) return W._B;
  const I = W.island, B = { x0: I.x - W.size / 2, x1: I.x + W.size / 2, z0: I.z - W.size / 2, z1: I.z + W.size / 2 };
  for (const S of [...(W.isles || []), ...(W.lands || [])]) {
    const c = Math.cos(S.ry || 0), s = Math.sin(S.ry || 0), a = S.len / 2 * 1.2, b = S.wid / 2 * 1.3;
    for (const [u, v] of [[a, b], [a, -b], [-a, b], [-a, -b]]) {
      const x = S.x + u * c + v * s, z = S.z - u * s + v * c;
      B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x); B.z0 = Math.min(B.z0, z); B.z1 = Math.max(B.z1, z);
    }
  }
  for (const k of ['x0', 'z0']) B[k] = Math.floor(B[k] / 10) * 10;
  for (const k of ['x1', 'z1']) B[k] = Math.ceil(B[k] / 10) * 10;
  return (W._B = B);
}
// Terraces: a city can step down toward the sea in columns of blocks (see world.js `terrace`).
// Returns the extra height of the column holding local x. forTerrain shifts the step so the
// smoothed ground always sits under the higher platform, never poking through the lower one.
export function terraceH(T, lx, forTerrain = false) {
  if (!T.terrace) return 0;
  const { N, P, rise } = T.terrace;
  const bi = Math.max(-N, Math.min(N - 1, Math.floor((lx + (forTerrain ? 11 : 0)) / P)));
  return (bi >= 0 ? N - 1 - bi : N - 2 - bi) * rise;
}
// Smooth version of the terraces for open ground outside the walls: straight ramps between column centres.
function terraceRamp(T, lx) {
  const { N, P } = T.terrace, f = Math.max(-N + .5, Math.min(N - .5, lx / P - .5)), i = Math.floor(f), t = f - i;
  const at = c => terraceH(T, (Math.max(-N, Math.min(N - 1, c)) + .5) * T.terrace.P);
  return at(i) + (at(i + 1) - at(i)) * t;
}
// Smooth curve through control points (Catmull-Rom), sampled about every `step` metres.
export function route(ctrl, step = 4) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]); return out;
}
export const ROAD_W = 7;
// Height function: raw land, flattened (or terraced) under settlements and sites, carved basins,
// then a level bed along every road so roads read as clear, gently graded ways.
export function makeHeight(W) {
  const flats = [...W.settlements, ...(W.sites || [])].filter(f => f.flat !== false);
  for (const T of W.settlements) T.y ??= Math.max(raw(T.x, T.z, W), T.minY ?? 4);
  for (const S of W.sites || []) {
    const A = S.anchor && W.settlements.find(t => t.id === S.anchor);
    S.y ??= A ? A.y + (S.at !== undefined ? terraceH(A, S.at) : 0) : Math.max(raw(S.x, S.z, W), S.minY ?? 4);
  }
  const carves = [], beaches = beachSites(W);
  for (const c of W.carves || []) {
    carves.push(c);
    if (c.to) { const L = Math.hypot(c.to[0] - c.x, c.to[1] - c.z); for (let t = 0; t <= L; t += c.w / 2) carves.push({ x: c.x + (c.to[0] - c.x) * t / L, z: c.z + (c.to[1] - c.z) * t / L, r: c.w / 2 }); }
  }
  const base = (x, z) => {
    let h = raw(x, z, W);
    for (const f of flats) {
      const ax = Math.abs(x - f.x), az = Math.abs(z - f.z), e = Math.hypot(Math.max(ax - f.r, 0), Math.max(az - f.r, 0));
      const w = 1 - (f.cliff ? sm(1, f.cliff, e) : sm(4, 70, e)); if (w <= 0) continue;   // cliff: a sharp edge instead of a long blend
      let t = 0;
      if (f.terrace) { const cheb = Math.max(ax, az), st = terraceH(f, x - f.x, true); t = cheb < f.r - 2 ? st : st + (terraceRamp(f, x - f.x) - st) * sm(f.r - 2, f.r + 24, cheb); }
      h += (f.y + t - h) * w;
    }
    for (const c of carves) { const e = Math.hypot(x - c.x, z - c.z); if (e < c.r + 14) h = Math.min(h, -7 + (h + 7) * sm(c.r - 3, c.r + 14, e)); }
    for (const b of beaches) {                                                     // a gently shelving beach, seaward along ry
      const dx = x - b.x, dz = z - b.z, e = Math.hypot(dx, dz); if (e > b.r) continue;
      const s = dx * Math.sin(b.ry) + dz * Math.cos(b.ry), t = .9 - .05 * s;
      h += (t - h) * (1 - sm(b.r * .55, b.r, e));
    }
    return h;
  };
  // Roads: smooth routes with a graded height profile, rasterised so any point can ask how far the nearest road is.
  // A road with `join: 'Other road'` branches off that road: it starts on its nearest point, at the same height.
  const roads = [];
  for (const r of W.roads || []) {
    let a = r.from, jh = null;
    if (r.join) {
      const J = roads.find(q => q.name === r.join); let bi = 0, bd = 1e9;
      J.forEach(([x, z], i) => { const d = Math.hypot(x - a[0], z - a[1]); if (d < bd) { bd = d; bi = i; } });
      a = J[bi]; jh = J.prof[bi];
    }
    const p = route([a, ...(r.via || []), r.to]); p.name = r.name; p.walk = r.walk; roads.push(p);
    const g = p.map(([x, z]) => Math.max(base(x, z), .8)), n = g.length;
    p.prof = g.map((v, i) => { let s = 0, c = 0; for (let k = -15; k <= 15; k++) { const j = i + k; if (j >= 0 && j < n) { s += g[j]; c++; } } return s / c; });
    p.prof[0] = jh ?? g[0]; p.prof[n - 1] = g[n - 1];                             // meet the gates (or the parent road) exactly
    const G = .14, d = i => Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    for (let pass = 0; pass < 3; pass++) {                                         // no stretch steeper than 14%
      for (let i = 1; i < n - 1; i++) p.prof[i] = Math.min(p.prof[i - 1] + G * d(i), Math.max(p.prof[i - 1] - G * d(i), p.prof[i]));
      for (let i = n - 2; i > 0; i--) p.prof[i] = Math.min(p.prof[i + 1] + G * d(i + 1), Math.max(p.prof[i + 1] - G * d(i + 1), p.prof[i]));
    }
  }
  const C = 3, B = bounds(W), x0 = B.x0, z0 = B.z0, nx = Math.ceil((B.x1 - x0) / C) + 2, nz = Math.ceil((B.z1 - z0) / C) + 2;
  const RD = new Float32Array(nx * nz).fill(99), RH = new Float32Array(nx * nz), reach = ROAD_W / 2 + 18;
  for (const p of roads) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / C)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / C));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / C)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + reach - z0) / C));
    for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) {
      const px = x0 + a * C, pz = z0 + b * C, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
      const d = Math.hypot(px - ax - dx * t, pz - az - dz * t), k = b * nx + a;
      if (d < RD[k]) { RD[k] = d; RH[k] = p.prof[i] + (p.prof[i + 1] - p.prof[i]) * t; }
    }
  }
  const bil = (A, x, z) => {
    const fx = (x - x0) / C, fz = (z - z0) / C, a = Math.floor(fx), b = Math.floor(fz);
    if (a < 0 || b < 0 || a >= nx - 1 || b >= nz - 1) return 99;
    const u = fx - a, v = fz - b, k = b * nx + a;
    return A[k] * (1 - u) * (1 - v) + A[k + 1] * u * (1 - v) + A[k + nx] * (1 - u) * v + A[k + nx + 1] * u * v;
  };
  const rd = (x, z) => bil(RD, x, z);
  W._roads = roads; W._roadD = rd;
  const Hf = (x, z) => {
    let h = base(x, z); const d = rd(x, z);
    if (d < ROAD_W / 2 + 11) h += (bil(RH, x, z) - h) * (1 - sm(ROAD_W / 2 + 1.5, ROAD_W / 2 + 11, d));
    return h;
  };
  // Sites that straddle a road (a triumphal arch) snap onto it and turn to follow it.
  // Sites on natural ground (flat: false, not anchored) take the real ground height; builders can ask S._H.
  for (const S of W.sites || []) {
    if (S.road) {
      const R = roads.find(r => r.name === S.road); let bi = 0, bd = 1e9;
      R.forEach(([x, z], i) => { const d = Math.hypot(x - S.x, z - S.z); if (d < bd) { bd = d; bi = i; } });
      const i = Math.max(1, Math.min(R.length - 2, bi));
      S.x = R[bi][0]; S.z = R[bi][1]; S.y = R.prof[bi]; S.ry = Math.atan2(R[i + 1][0] - R[i - 1][0], R[i + 1][1] - R[i - 1][1]);
    } else if (S.flat === false && !S.anchor) S.y = Hf(S.x, S.z);
    S._H = Hf;
  }
  for (const T of W.settlements) T._H = Hf;                                        // the city walls step their footings down to it
  return Hf;
}
export const slope = (H, x, z) => { const e = 2; return Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e); };

// Farm fields in a ring around each settlement (and any site with `farmland`). Returns 0 (none) or a field kind:
// 1 wheat, 2 vines, 3 fallow, 4 olives. `fields: [..]` on a settlement or site sets its own mix.
//   the farm villas come first: the ring of fields closest round a villa belongs to that villa, the wider town rings take the rest
export const farms = W => (W._farms ??= [...(W.sites || []).filter(s => s.farmland && s.type === 'villa'), ...W.settlements, ...(W.sites || []).filter(s => s.farmland && s.type !== 'villa')]);
const beachSites = W => (W._beaches ??= (W.sites || []).filter(s => s.type === 'beach'));
// Ground already taken: every settlement and site (with a margin) and the aqueduct's line. Fields and wild trees keep off it.
export function occupied(W, x, z) {
  if (!W._occ) {
    const B = bounds(W), C = 4, nx = Math.ceil((B.x1 - B.x0) / C) + 2, nz = Math.ceil((B.z1 - B.z0) / C) + 2, A = new Uint8Array(nx * nz);
    const fill = (x0, z0, x1, z1) => {
      for (let i = Math.max(0, Math.floor((x0 - B.x0) / C)); i <= Math.min(nx - 1, Math.ceil((x1 - B.x0) / C)); i++)
        for (let j = Math.max(0, Math.floor((z0 - B.z0) / C)); j <= Math.min(nz - 1, Math.ceil((z1 - B.z0) / C)); j++) A[j * nx + i] = 1;
    };
    for (const T of [...W.settlements, ...(W.sites || [])]) { if (!(T.r > 0) || T.type === 'beach') continue; const p = T.r + (T.pad ?? 6); fill(T.x - p, T.z - p, T.x + p, T.z + p); }
    for (const Q of W.aqueducts || []) {
      const pts = aqueductPath(Q);
      for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; fill(x - 6, z - 6, x + 6, z + 6); } }
    }
    W._occ = { A, nx, nz, C, x0: B.x0, z0: B.z0 };
  }
  const O = W._occ, i = Math.floor((x - O.x0) / O.C), j = Math.floor((z - O.z0) / O.C);
  return i >= 0 && j >= 0 && i < O.nx && j < O.nz && O.A[j * O.nx + i] === 1;
}
// Which farm field a point is in: { T, cx, cz, f } or null. Each point belongs to at most one farm's field, so fields never overlap.
export function fieldAt(W, x, z) {
  if (W._roadD && W._roadD(x, z) < ROAD_W / 2 + 5) return null;
  if (onTrack(W, x, z)) return null;                                     // a dirt track runs here: no crops on it
  for (const b of beachSites(W)) if (Math.hypot(x - b.x, z - b.z) < b.r) return null;
  if (occupied(W, x, z)) return null;
  for (const T of farms(W)) {
    const d = Math.max(Math.abs(x - T.x), Math.abs(z - T.z));
    if (d < T.r + 14 || d > T.r + (T.farmland || 200)) continue;
    const fx = (x - T.x) / 38, fz = (z - T.z) / 52, cx = Math.floor(fx), cz = Math.floor(fz);
    if (fx - cx < .06 || fz - cz < .05) return null;     // hedgerow / track
    const h = hash(cx + T.x * .013, cz - T.z * .017);
    if (h < .62) { const mix = T.fields || [1, 2, 3, 4]; return { T, cx, cz, f: mix[((h * 37) | 0) % mix.length] }; }
    return null;                                         // the first farm whose ring holds the point owns it, field or not
  }
  return null;
}
export const field = (W, x, z) => fieldAt(W, x, z)?.f || 0;
// A whole field: its centre and its four inset corners all belong to the same farm cell (nothing cuts into it).
export function wholeField(W, T, cx, cz) {
  for (const [u, v] of [[19, 26], [4, 4], [34, 4], [4, 48], [34, 48]]) { const q = fieldAt(W, T.x + cx * 38 + u, T.z + cz * 52 + v); if (!q || q.T !== T || q.cx !== cx || q.cz !== cz) return 0; }
  return fieldAt(W, T.x + cx * 38 + 19, T.z + cz * 52 + 26).f;
}
export const aqueductPath = Q => path(Q.from, Q.to, Q.wob ?? 30, 9, Q.f ?? 1);

// ---- dirt tracks: every farm, villa, workshop, village and new house off the paved roads gets a beaten-earth track ----
// to the nearest road, or to a track already laid. Each runs straight, on land, clear of other sites; it may cross its own
// farm's fields (the crops make way) but never another farm's. Laid before the fields are sown, so fields, trees and plots keep off.
export const TRACK_W = 3;
const NO_TRACK = new Set(['beach', 'monument', 'boardwalk', 'stairway', 'sirens', 'charybdis', 'shipwreck', 'wildHorses', 'summitAltar', 'springLake', 'pirateCove', 'raidersCamp']);
function trackGrid(W) {
  if (!W._trkG) { const B = bounds(W), C = 3, nx = Math.ceil((B.x1 - B.x0) / C) + 2, nz = Math.ceil((B.z1 - B.z0) / C) + 2; W._trkG = { A: new Uint8Array(nx * nz), nx, nz, C, x0: B.x0, z0: B.z0 }; }
  return W._trkG;
}
export function onTrack(W, x, z) {
  const G = W._trkG; if (!G) return false; const i = Math.floor((x - G.x0) / G.C), j = Math.floor((z - G.z0) / G.C);
  return i >= 0 && j >= 0 && i < G.nx && j < G.nz && G.A[j * G.nx + i] === 1;
}
export function markTrack(W, pts, m = TRACK_W / 2 + 2) {
  const G = trackGrid(W);
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5);
    for (let t = 0; t <= n; t++) { const x = ax + (bx - ax) * t / n, z = az + (bz - az) * t / n;
      for (let i = Math.floor((x - m - G.x0) / G.C); i <= Math.floor((x + m - G.x0) / G.C); i++) for (let j = Math.floor((z - m - G.z0) / G.C); j <= Math.floor((z + m - G.z0) / G.C); j++)
        if (i >= 0 && j >= 0 && i < G.nx && j < G.nz) G.A[j * G.nx + i] = 1; }
  }
}
// the track from ground of half-size r at (x, z) to the road net, or null when it is next to a road already or cannot get through
export function trackFor(W, H, x, z, r = 4, own = null, pad = 6, block = null) {   // block(x, z): more ground to keep off (new houses: crops, trees, other houses)
  const cands = [], add = q => cands.push([q[0], q[1], Math.hypot(q[0] - x, q[1] - z)]);
  for (const R of W._roads || []) R.forEach(add);
  for (const T of W._tracks || []) T.forEach(add);
  for (const S of W.sites || []) if (S.type === 'stairway') S.pts.forEach(add);   // the mountain stairs are a way too
  cands.sort((a, b) => a[2] - b[2]);
  if (!cands.length || cands[0][2] < r + pad + ROAD_W / 2 + 3) return null;   // a road runs by already
  const own2 = (px, pz) => Math.max(Math.abs(px - x), Math.abs(pz - z)) < r + pad + 1;
  // one straight leg: points every 3 m, or null if it hits water or another site; stops early where it meets a road
  const leg = (ax, az, bx, bz, end) => {
    const d = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / d, uz = (bz - az) / d, pts = []; let crop = 0, met = false;
    for (let s = 0; s < d; s += 3) {
      const px = ax + ux * s, pz = az + uz * s, tail = end && d - s < 12;
      if (H(px, pz) < 1.2) return null;
      if (!own2(px, pz) && W._roadD(px, pz) < ROAD_W / 2 + .5) { pts.push([px, pz]); met = true; break; }
      if (!tail && !own2(px, pz) && (occupied(W, px, pz) || inSettlement(W, px, pz, 4) || (block && block(px, pz)))) return null;
      const f = fieldAt(W, px, pz); if (f) crop += f.T === own ? 1 : 2.5;   // farm tracks may cross fields: the crops make way
      pts.push([px, pz]);
    }
    return { pts, crop, met };
  };
  const edge = (tx, tz) => { const d = Math.hypot(tx - x, tz - z), ux = (tx - x) / d, uz = (tz - z) / d, e = (r + pad) / Math.max(Math.abs(ux), Math.abs(uz)); return [x + ux * e, z + uz * e]; };
  const tried = []; let best = null;
  const consider = (cx, cz, via) => {
    const [sx, sz] = edge(...(via || [cx, cz])); let pts, crop = 0;
    if (via) { const a = leg(sx, sz, via[0], via[1], false); if (!a) return; if (a.met) { pts = a.pts; crop = a.crop; } else { const b = leg(via[0], via[1], cx, cz, true); if (!b) return; pts = [...a.pts, ...b.pts]; crop = a.crop + b.crop; if (!b.met) pts.push([cx, cz]); } }
    else { const a = leg(sx, sz, cx, cz, true); if (!a) return; pts = a.pts; crop = a.crop; if (!a.met) pts.push([cx, cz]); }
    if (pts.length < 2) return;
    let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const cost = len + crop * 3 + (via ? 25 : 0); if (!best || cost < best.cost) best = { pts, cost };
  };
  for (const [cx, cz, d] of cands) {
    if (d > 600 || tried.length > 48) break;
    if (tried.some(([a, b]) => Math.hypot(a - cx, b - cz) < 16)) continue; tried.push([cx, cz]);
    consider(cx, cz);
  }
  if (!best) for (const [cx, cz] of tried.slice(0, 14)) {                 // nothing straight gets through: try one bend round the obstacle
    const mx = (x + cx) / 2, mz = (z + cz) / 2, d = Math.hypot(cx - x, cz - z), nx = -(cz - z) / d, nz = (cx - x) / d;
    for (const k of [40, -40, 80, -80, 130, -130]) consider(cx, cz, [mx + nx * k, mz + nz * k]);
  }
  return best ? best.pts : null;
}
export function clearTrackTrees(W, trees) { for (let i = trees.length - 1; i >= 0; i--) if (onTrack(W, trees[i].x, trees[i].z)) trees.splice(i, 1); }   // a site's own trees by its gate
export function layTracks(W, H) {
  W._tracks = [];
  const list = [...(W.sites || []).filter(s => s.r > 0 && !s.anchor && !s.road && !s.pts && !NO_TRACK.has(s.type)), ...W.settlements.filter(t => t.tier !== 'city')];
  const roadPts = (W._roads || []).flatMap(R => R.filter((_, i) => i % 3 === 0));
  const near = s => Math.min(...roadPts.map(([a, b]) => Math.hypot(a - s.x, b - s.z)));
  for (const [s] of list.map(s => [s, near(s)]).sort((a, b) => a[1] - b[1])) {     // nearest first, so the far ones can join them
    const t = trackFor(W, H, s.x, s.z, s.r, s, s.pad ?? 6); if (!t) continue;
    t.name = `Track to ${s.label || s.name || s.type}`; W._tracks.push(t); markTrack(W, t);
  }
  return W._tracks;
}
const trackMat = new THREE.MeshLambertMaterial({ color: 0x9c7d58, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
// a ribbon of beaten earth laid on the ground, a little above it so the coarser far ground does not swallow it
export function trackGeo(H, pts, w = TRACK_W) {
  const P = [], dense = [];
  for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)); for (let t = 0; t < n; t++) dense.push([ax + (bx - ax) * t / n, az + (bz - az) * t / n]); }
  dense.push(pts[pts.length - 1]);
  const rows = dense.map((q, i) => { const a = dense[Math.max(0, i - 1)], b = dense[Math.min(dense.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { x: q[0], z: q[1], nx: -dz / l, nz: dx / l }; });
  const at = (r, o) => { const x = r.x + r.nx * o, z = r.z + r.nz * o; return [x, H(x, z) + .14, z]; };
  for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1]; P.push(...at(a, -w / 2), ...at(a, w / 2), ...at(b, -w / 2), ...at(a, w / 2), ...at(b, w / 2), ...at(b, -w / 2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  for (let i = 0; i < g.attributes.normal.count; i++) if (g.attributes.normal.getY(i) < 0) g.attributes.normal.setXYZ(i, -g.attributes.normal.getX(i), -g.attributes.normal.getY(i), -g.attributes.normal.getZ(i));
  return g;
}
export function buildTracks(scene, H, W, merge) {                        // merge: kit.js mergeGeos, so all the tracks are one draw
  if (!W._tracks?.length) return null;
  const m = merge(trackMat, W._tracks.map(t => trackGeo(H, t))); m.castShadow = false; m.receiveShadow = true; scene.add(m); return m;
}
// the tracks to houses built later: one merged mesh, rebuilt when a track is added (old: the mesh it replaces)
export function buildTrackSet(scene, H, tracks, merge, old) {
  if (old) { scene.remove(old); old.geometry.dispose(); }
  if (!tracks.length) return null;
  const m = merge(trackMat, tracks.map(t => trackGeo(H, t))); m.castShadow = false; m.receiveShadow = true; scene.add(m); return m;
}
export const inSettlement = (W, x, z, pad = 0) => [...W.settlements, ...(W.sites || [])].some(T => Math.max(Math.abs(x - T.x), Math.abs(z - T.z)) < T.r + pad);

// The ground is sampled once on a 5 m grid, then cut into 200 m tiles. Each tile has four meshes (5, 10, 20 and 40 m
// spacing) and lod.js shows the one that fits the camera's distance. Skirts hang under every tile edge so no gap
// shows where a fine tile meets a coarse one. Normals come from the whole grid, so the light has no seams.
export const GROUND_LEVELS = [[1, 0, 500], [2, 500, 1100], [4, 1100, 2000], [8, 2000, Infinity]];
export function buildTerrain(scene, H, W) {
  const B = bounds(W), SX = B.x1 - B.x0, SZ = B.z1 - B.z0, NX = Math.round(SX / 5), NZ = Math.round(SZ / 5), dx = SX / NX, dz = SZ / NZ, W1 = NX + 1;
  const hy = new Float32Array(W1 * (NZ + 1));
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) hy[j * W1 + i] = H(B.x0 + i * dx, B.z0 + j * dz);
  const at = (i, j) => hy[Math.min(NZ, Math.max(0, j)) * W1 + Math.min(NX, Math.max(0, i))];
  const nor = new Float32Array(hy.length * 3), col = new Float32Array(hy.length * 3), c = new THREE.Color();
  const C = h => new THREE.Color(h);
  const track_ = C(0xb5a27c), sand = C(0xd9cb9c), g1 = C(0x83a44c), g2 = C(0x5e8a3a), dry = C(0xa9a65e), rock = C(0x8d877a), town = C(0x93ad5c);
  const fields = [null, C(0xcfb560), C(0x98b04e), C(0x8f7149), C(0xb7b45c)];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * W1 + i, x = B.x0 + i * dx, z = B.z0 + j * dz, y = hy[k];
    let nx = (at(i - 1, j) - at(i + 1, j)) / (2 * dx), nz = (at(i, j - 1) - at(i, j + 1)) / (2 * dz), ny = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
    if (y < 1.6) c.copy(sand);
    else {
      c.copy(g1).lerp(g2, fbm(x * .015, z * .015)).lerp(dry, sm(20, 60, y) * .7);
      const f = field(W, x, z); if (f && ny > .93) c.copy(fields[f]).lerp(g2, fbm(x * .1, z * .1) * .25);
      if (inSettlement(W, x, z, 2)) c.copy(town);
      c.lerp(rock, Math.max(sm(.85, .65, ny), sm(70, 110, y)));
      const rdist = W._roadD ? W._roadD(x, z) : 99; if (rdist < 9) c.lerp(track_, 1 - sm(4, 9, rdist));
    }
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const gt = TX.ground.clone(); gt.repeat.set(SX / 9, SZ / 9); gt.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: gt }), group = new THREE.Group(), T = 40;
  let tiles = 0, tris0 = 0;
  for (let tj = 0; tj < NZ; tj += T) for (let ti = 0; ti < NX; ti += T) {
    const i1 = Math.min(NX, ti + T), j1 = Math.min(NZ, tj + T);
    let lo = Infinity; for (let j = tj; j <= j1; j += 4) for (let i = ti; i <= i1; i += 4) lo = Math.min(lo, hy[j * W1 + i]);
    const deep = lo < -12 && Math.max(...[[ti, tj], [i1, tj], [ti, j1], [i1, j1]].map(([i, j]) => hy[j * W1 + i])) < -6;   // open sea: the coarse levels will do
    tiles++;
    for (const [st, near, far] of GROUND_LEVELS) {
      if (deep && st < 4) continue;
      const is = [], js = []; for (let i = ti; i < i1; i += st) is.push(i); is.push(i1); for (let j = tj; j < j1; j += st) js.push(j); js.push(j1);
      const nu = is.length, nv = js.length, nvert = nu * nv + 2 * (nu + nv) * 2;
      const P = new Float32Array(nvert * 3), N = new Float32Array(nvert * 3), Cc = new Float32Array(nvert * 3), U = new Float32Array(nvert * 2), idx = [];
      let v = 0;
      const put = (i, j, drop = 0) => { const k = j * W1 + i; P[v * 3] = B.x0 + i * dx; P[v * 3 + 1] = hy[k] - drop; P[v * 3 + 2] = B.z0 + j * dz;
        N.set(nor.subarray(k * 3, k * 3 + 3), v * 3); Cc.set(col.subarray(k * 3, k * 3 + 3), v * 3); U[v * 2] = i / NX; U[v * 2 + 1] = 1 - j / NZ; return v++; };
      for (const j of js) for (const i of is) put(i, j);
      for (let b = 0; b < nv - 1; b++) for (let a = 0; a < nu - 1; a++) { const p0 = b * nu + a, p1 = p0 + 1, p2 = p0 + nu, p3 = p2 + 1; idx.push(p0, p2, p1, p1, p2, p3); }
      // skirts: each edge gets a strip that hangs 14 m down, faced both ways
      const edge = (list) => { for (let e = 0; e < list.length - 1; e++) { const [ia, ja] = list[e], [ib, jb] = list[e + 1], a0 = ja * nu + ia, b0 = jb * nu + ib;
        const a1 = put(is[ia], js[ja], 14), b1 = put(is[ib], js[jb], 14); idx.push(a0, a1, b0, b0, a1, b1, a0, b0, a1, b0, b1, a1); } };
      edge(is.map((_, a) => [a, 0])); edge(is.map((_, a) => [a, nv - 1])); edge(js.map((_, b) => [0, b])); edge(js.map((_, b) => [nu - 1, b]));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.subarray(0, v * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(Cc.subarray(0, v * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U.subarray(0, v * 2), 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
      track(m, deep && st === 4 ? 0 : near, far);
      if (st === 1) tris0 += idx.length / 3;
    }
  }
  scene.add(group); group.userData = { tiles, tris0 };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshPhongMaterial({ color: 0x2b7fae, shininess: 80, specular: 0x9fd6f0, transparent: true, opacity: .9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0; scene.add(sea);
  return { ground: group, sea };
}

// A winding path from a to b, sampled every 5 m.
export function path(a, b, wob = 30, step = 5, f = .5 + rnd()) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(L / step)), px = -dz / L, pz = dx / L, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * Math.PI * 2 * f) * Math.sin(t * Math.PI) * wob; pts.push([a[0] + dx * t + px * o, a[1] + dz * t + pz * o]); }
  return pts;
}
// Roads: a paved stone way with raised kerbs, laid on the graded bed from makeHeight.
const roadTex = TX.paving.clone(); roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.needsUpdate = true;
const roadMat = new THREE.MeshLambertMaterial({ map: roadTex, color: 0xe2d6bc, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const kerbMat = new THREE.MeshLambertMaterial({ color: 0x9c9384 });
export function buildRoad(scene, pts) {
  const hw = ROAD_W / 2, P = [], UV = [], K = [], rows = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    rows.push({ x: pts[i][0], z: pts[i][1], y: pts.prof[i] + .1, nx: -dz, nz: dx, s });
  }
  const at = (r, o, dy = 0) => [r.x + r.nx * o, r.y + dy, r.z + r.nz * o];
  const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...b, ...d, ...c);
  for (let i = 0; i < rows.length - 1; i++) {
    const r0 = rows[i], r1 = rows[i + 1];
    quad(P, at(r0, -hw), at(r0, hw), at(r1, -hw), at(r1, hw));
    const v0 = r0.s / 5, v1 = r1.s / 5; UV.push(0, v0, 1.4, v0, 0, v1, 1.4, v0, 1.4, v1, 0, v1);
    for (const sd of [-1, 1]) {
      const i0 = sd * hw, o0 = sd * (hw + .55);
      quad(K, at(r0, i0, .2), at(r0, o0, .2), at(r1, i0, .2), at(r1, o0, .2));      // kerb top
      quad(K, at(r0, o0, .2), at(r0, o0, -1.6), at(r1, o0, .2), at(r1, o0, -1.6));  // outer face, skirting into the ground
      quad(K, at(r0, i0, 0), at(r0, i0, .2), at(r1, i0, 0), at(r1, i0, .2));        // inner face
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
  for (let i = 0; i < g.attributes.normal.count; i++) if (g.attributes.normal.getY(i) < 0) g.attributes.normal.setXYZ(i, -g.attributes.normal.getX(i), -g.attributes.normal.getY(i), -g.attributes.normal.getZ(i));
  const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(K, 3)); k.computeVertexNormals();
  const road = new THREE.Mesh(g, roadMat), kerb = new THREE.Mesh(k, new THREE.MeshLambertMaterial({ color: 0x9c9384, side: THREE.DoubleSide }));
  road.receiveShadow = kerb.receiveShadow = true; kerb.castShadow = true; scene.add(road, kerb);
  // milestones every 120 m
  for (let i = 1; i < rows.length - 1; i++) if (Math.floor(rows[i].s / 120) !== Math.floor(rows[i - 1].s / 120)) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, 1.5, 8).translate(0, .75, 0), kerbMat); m.position.set(...at(rows[i], hw + 1.6, -.1)); m.castShadow = true; scene.add(m);
  }
}

// Countryside trees: forests on hills, scattered cypress and pines, cypress rows along roads.
export function scatterTrees(H, W, trees, roads) {
  const B = bounds(W), n = Math.round(9000 * (B.x1 - B.x0) * (B.z1 - B.z0) / (W.size * W.size));
  // paths drawn as sites (the mountain stairs, boardwalks) keep their verges clear too
  const paths = (W.sites || []).filter(s => s.pts), segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const onPath = (x, z) => paths.some(s => s.pts.some((q, i) => i > 0 && segD(x, z, s.pts[i - 1], q) < 8));
  for (let i = 0; i < n; i++) {
    const x = B.x0 + 20 + rnd() * (B.x1 - B.x0 - 40), z = B.z0 + 20 + rnd() * (B.z1 - B.z0 - 40), h = H(x, z);
    if (h < 2.5 || h > 150 || inSettlement(W, x, z, 12) || occupied(W, x, z) || field(W, x, z) || slope(H, x, z) > .8 || W._roadD(x, z) < 9 || onPath(x, z) || onTrack(W, x, z)) continue;
    const forest = fbm(x * .008 + 7, z * .008) > .55;
    if (!forest && rnd() > .12) continue;
    trees.push({ x, z, y: h, type: forest ? (rnd() < .6 ? 'pine' : 'oak') : (rnd() < .5 ? 'cypress' : 'olive'), s: .8 + rnd() * .6 });
  }
  for (const pts of roads) for (let i = 2; i < pts.length - 1; i += 3) {
    const [x, z] = pts[i], [x2, z2] = pts[i + 1], l = Math.hypot(x2 - x, z2 - z) || 1;
    for (const s of [-1, 1]) {
      if (rnd() < .45) continue;
      const tx = x + (-(z2 - z) / l) * 8 * s, tz = z + ((x2 - x) / l) * 8 * s;
      if (!inSettlement(W, tx, tz, 8) && !occupied(W, tx, tz) && !field(W, tx, tz) && W._roadD(tx, tz) > 6 && H(tx, tz) > 1.5 && !onTrack(W, tx, tz)) trees.push({ x: tx, z: tz, y: H(tx, tz), type: 'cypress', s: .9 + rnd() * .4 });
    }
  }
}

// One InstancedMesh per tree part.
export function buildTrees(scene, list) {
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const kinds = {
    cypress: { geo: new THREE.SphereGeometry(1, 8, 6).translate(0, 1, 0), low: new THREE.OctahedronGeometry(1).translate(0, 1, 0), sc: [1.25, 5.2, 1.25], y: 0, hue: [.28, .35, .16] },
    pine: { geo: new THREE.SphereGeometry(1, 9, 5).translate(0, 0, 0), low: new THREE.OctahedronGeometry(1), sc: [4.2, 1.6, 4.2], y: 7.5, hue: [.25, .4, .2] },
    oak: { geo: new THREE.IcosahedronGeometry(1, 1), low: new THREE.OctahedronGeometry(1), sc: [3.4, 3, 3.4], y: 4.5, hue: [.22, .42, .22] },
    olive: { geo: new THREE.IcosahedronGeometry(1, 1), low: new THREE.OctahedronGeometry(1), sc: [2.4, 1.8, 2.4], y: 2.8, hue: [.18, .22, .38] },
  };
  const trunkGeo = new THREE.CylinderGeometry(.2, .32, 1, 6).translate(0, .5, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, lam(0x5c4330), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color(); let ti = 0;
  for (const [k, K] of Object.entries(kinds)) {
    const items = list.filter(t => t.type === k); if (!items.length) continue;
    const im = new THREE.InstancedMesh(K.geo, lam(0xffffff), items.length);
    items.forEach((t, i) => {
      o.position.set(t.x, t.y + K.y * t.s + (k === 'cypress' ? .3 : 0), t.z); o.rotation.set(0, rnd() * 6, 0); o.scale.set(K.sc[0] * t.s, K.sc[1] * t.s, K.sc[2] * t.s);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      c.setHSL(K.hue[0] + rnd() * .04, K.hue[1], K.hue[2] + rnd() * .06); im.setColorAt(i, c);
      if (k !== 'cypress') { o.position.set(t.x, t.y, t.z); o.scale.set(t.s, K.y * t.s, t.s); o.updateMatrix(); trunks.setMatrixAt(ti++, o.matrix); }
    });
    im.castShadow = im.receiveShadow = true; scene.add(im);
    // far away the same tree is a plain eight-sided shape with no trunk: the silhouette ring
    const far = new THREE.InstancedMesh(K.low, im.material, items.length);
    far.instanceMatrix.array.set(im.instanceMatrix.array); far.instanceColor = im.instanceColor.clone(); far.receiveShadow = true; scene.add(far);
    thin(im, 0, RING.trees); thin(far, RING.trees, Infinity, 40);
  }
  trunks.count = ti; trunks.castShadow = true; scene.add(trunks); thin(trunks, 0, RING.trees);
}
