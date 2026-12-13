// life.js: everything that moves — townsfolk, market crowds, soldiers, ox carts, ships and grazing herds.
import { THREE, M, rnd, pick, mk, G, mergeGeos } from './kit.js';
import { compact, trackMoving } from './lod.js';
import { makeShip } from './buildings/harbor.js';
import { route } from './terrain.js';

const o = new THREE.Object3D(), col = new THREE.Color();
function inst(scene, geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); return m;
}
const place = (m, i, x, y, z, ry, s = 1, ox = 0, oy = 0, oz = 0, rx = 0) => {
  const c = Math.cos(ry), sn = Math.sin(ry);
  o.position.set(x + ox * c + oz * sn, y + oy, z - ox * sn + oz * c); o.rotation.set(rx, ry, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
};
const TUNICS = [0xe9dfc7, 0xd8c9a0, 0x9c4a2f, 0x5c6f8f, 0x7b8a4a, 0xc79a4a, 0xf2efe6, 0x8a5a7a, 0x4f7f7a];
const SKIN = [0xe0b48c, 0xc99a70, 0xa87652, 0xeac2a0];

export function createLife(scene, W, H, ground, markers, roads) {
  const people = [], soldiers = [], animals = { sheep: [], cow: [] }, movers = [];

  // ---- townsfolk walking the street grid ----
  for (const T of W.settlements) {
    const Lg = T.layout; if (!Lg) continue;
    const { N, P, E, Hc, hw } = Lg, n = T.walkers ?? 280;
    for (let k = 0; k < n; k++) {
      const a = { kind: 'walk', T, axis: rnd() < .5 ? 'x' : 'z', line: Math.round((rnd() * 2 - 1) * N), t: (rnd() * 2 - 1) * E, dir: rnd() < .5 ? 1 : -1, sp: .9 + rnd() * .7, ph: rnd() * 6 };
      a.lane = (rnd() - .5) * 2 * (hw(a.line) - .6);
      people.push(a);
    }
  }
  // ---- crowds at markets, squares and the theatre ----
  for (const m of markers.filter(m => m.kind === 'crowd')) for (let k = 0; k < m.n; k++) {
    const r = Math.sqrt(rnd()) * m.r, an = rnd() * 6.28;
    people.push({ kind: 'idle', m, cx: m.x, cz: m.z, cy: m.y, r: m.r, x: m.x + Math.cos(an) * r, z: m.z + Math.sin(an) * r, tx: m.x, tz: m.z, wait: rnd() * 5, sp: .5 + rnd() * .5, ph: rnd() * 6, sit: m.sit });
  }
  // ---- soldiers: drilling cohorts at the camp, and a column marching the west road ----
  const cohorts = [];
  for (const m of markers.filter(m => m.kind === 'cohort')) cohorts.push({ ...m, s: 0, dir: 1, len: 34, ox: m.x, oz: m.z });
  if (roads[0]) cohorts.push({ rows: 8, cols: 4, route: roads[0], s: 0, dir: 1, march: true });
  for (const c of cohorts) for (let r = 0; r < c.rows; r++) for (let q = 0; q < c.cols; q++) soldiers.push({ c, r, q, ph: rnd() * .3 });

  const bodyG = new THREE.CylinderGeometry(.17, .3, 1.15, 6).translate(0, .575, 0), headG = new THREE.SphereGeometry(.16, 6, 5).translate(0, 1.33, 0);
  const pb = inst(scene, bodyG, new THREE.MeshLambertMaterial({ color: 0xffffff }), people.length), ph = inst(scene, headG, new THREE.MeshLambertMaterial({ color: 0xffffff }), people.length);
  people.forEach((p, i) => { pb.setColorAt(i, col.set(pick(TUNICS))); ph.setColorAt(i, col.set(pick(SKIN))); });
  const sb = inst(scene, bodyG, new THREE.MeshLambertMaterial({ color: 0xa3322a }), soldiers.length), sh = inst(scene, headG, M.iron, soldiers.length);
  const ss = inst(scene, new THREE.BoxGeometry(.08, 1.05, .7), new THREE.MeshLambertMaterial({ color: 0xb0302a }), soldiers.length);
  const sp = inst(scene, new THREE.CylinderGeometry(.025, .025, 2.4, 4), M.wood, soldiers.length);
  const crest = inst(scene, new THREE.BoxGeometry(.06, .14, .32), new THREE.MeshLambertMaterial({ color: 0xc23a2a }), soldiers.length);

  // ---- herds ----
  for (const m of markers.filter(m => m.kind === 'herd')) for (let k = 0; k < m.n; k++)
    animals[m.animal].push({ cx: m.x, cz: m.z, r: m.r, x: m.x + (rnd() - .5) * m.r, z: m.z + (rnd() - .5) * m.r, tx: m.x, tz: m.z, wait: rnd() * 8, ry: rnd() * 6 });
  const sheepB = inst(scene, new THREE.SphereGeometry(1, 7, 5), M.wool, animals.sheep.length), sheepH = inst(scene, new THREE.BoxGeometry(.22, .25, .32), M.dark, animals.sheep.length);
  const cowB = inst(scene, new THREE.BoxGeometry(.8, .8, 1.9), M.cow, animals.cow.length), cowH = inst(scene, new THREE.BoxGeometry(.4, .45, .55), M.cow, animals.cow.length);

  // ---- ox carts along the country roads and the city's main street ----
  const carts = [];
  roads.forEach((pts, ri) => { for (let k = 0; k < 2; k++) { const c = makeCart(); scene.add(c); carts.push({ g: c, pts, s: rnd() * (pts.length - 1), dir: rnd() < .5 ? 1 : -1, sp: 1.3 + rnd() * .4 }); } });

  // ---- ships ----
  for (const m of markers.filter(m => m.kind === 'ship')) { const s = makeShip(m.type); s.position.set(m.x, 0, m.z); s.rotation.y = m.ry; scene.add(s); movers.push({ g: s, moored: true, ph: rnd() * 6 }); }
  const I = W.island;
  for (let k = 0; k < 9; k++) {
    const s = makeShip(rnd() < .6 ? 'merchant' : 'galley'); scene.add(s);
    movers.push({ g: s, orbit: I.r + 240 + rnd() * 100, a: rnd() * 6.28, w: (rnd() < .5 ? 1 : -1) * (.004 + rnd() * .004), ph: rnd() * 6 });
  }
  // sea lanes between the islands: ships sail one way, rest in port, then sail back
  for (const lane of W.lanes || []) {
    const pts = route(lane.pts, 6), acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = acc[acc.length - 1];
    for (let k = 0; k < (lane.ships || 1); k++) {
      const s = makeShip(k % 2 ? 'galley' : 'merchant'); scene.add(s);
      movers.push({ g: s, lane: { pts, acc, L }, d: (k + .5) / (lane.ships || 1) * L, dir: k % 2 ? -1 : 1, wait: 0, sp: 7, i: 0, ry: 0, ph: rnd() * 6 });
    }
  }
  const beacon = markers.find(m => m.kind === 'beacon'); let light = null;
  if (beacon) { light = new THREE.PointLight(0xffa040, 140, 340, 1.3); light.position.set(beacon.x, beacon.y + 1, beacon.z); scene.add(light); }

  function step(a, tx, tz, dt) { const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), v = Math.min(d, a.sp * dt); if (d > .01) { a.x += dx / d * v; a.z += dz / d * v; a.ry = Math.atan2(dx, dz); } return d < .2; }

  return function update(dt, time) {
    // townsfolk
    people.forEach((a, i) => {
      let x, y, z;
      if (a.kind === 'walk') {
        const { N, P, E, Hc } = a.T.layout, prev = a.t; a.t += a.dir * a.sp * dt;
        if (Math.floor(prev / P) !== Math.floor(a.t / P) && rnd() < .35) {
          const m = Math.round(a.t / P); if (Math.abs(m) <= N) { const old = a.line; a.line = m; a.t = old * P; a.axis = a.axis === 'x' ? 'z' : 'x'; a.dir = rnd() < .5 ? 1 : -1; }
        }
        if (Math.abs(a.t) > E) { a.dir = -Math.sign(a.t); a.t = Math.sign(a.t) * E; }
        const lx = a.axis === 'x' ? a.t : a.line * P + a.lane, lz = a.axis === 'x' ? a.line * P + a.lane : a.t;
        x = a.T.x + lx; z = a.T.z + lz;
        const ty = a.T.y + Hc(Math.floor((lx + 3.1) / P)) + .06; a.y = a.y === undefined ? ty : a.y + (ty - a.y) * Math.min(1, dt * 5); y = a.y;
        a.ry = a.axis === 'x' ? (a.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (a.dir > 0 ? 0 : Math.PI);
      } else {
        if (a.wait > 0) a.wait -= dt; else if (step(a, a.tx, a.tz, dt)) { a.wait = 2 + rnd() * 8; const r = Math.sqrt(rnd()) * a.r, an = rnd() * 6.28; a.tx = a.cx + Math.cos(an) * r; a.tz = a.cz + Math.sin(an) * r; }
        x = a.x; z = a.z; y = a.cy + .14;
        if (a.m.claimed) { place(pb, i, x, -500, z, 0, 0); place(ph, i, x, -500, z, 0, 0); return; }   // real visitors stand here now
      }
      const moving = a.kind === 'walk' || a.wait <= 0, bob = moving ? Math.abs(Math.sin(time * 7 + a.ph)) * .06 : 0;
      place(pb, i, x, y + bob, z, a.ry || 0, a.sit ? .8 : 1); place(ph, i, x, y + bob, z, a.ry || 0, a.sit ? .8 : 1);
    });
    pb.instanceMatrix.needsUpdate = ph.instanceMatrix.needsUpdate = true;
    // soldiers
    for (const c of cohorts) {
      if (c.march) {
        c.s += c.dir * dt * 1.4 / 5; if (c.s > c.route.length - 2 || c.s < 0) { c.dir *= -1; c.s = Math.max(0, Math.min(c.route.length - 2, c.s)); }
        const i0 = Math.floor(c.s), f = c.s - i0, [x0, z0] = c.route[i0], [x1, z1] = c.route[i0 + 1];
        c.x = x0 + (x1 - x0) * f; c.z = z0 + (z1 - z0) * f; c.ry = Math.atan2((x1 - x0) * c.dir, (z1 - z0) * c.dir);
      } else {
        c.s += c.dir * dt * 1.2; if (Math.abs(c.s) > c.len / 2) { c.dir *= -1; c.s = Math.sign(c.s) * c.len / 2; }
        c.x = c.ox + c.s; c.z = c.oz; c.ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }
    soldiers.forEach((s, i) => {
      const c = s.c, ox = (s.q - (c.cols - 1) / 2) * 1.5, oz = -(s.r - (c.rows - 1) / 2) * 1.6, cs = Math.cos(c.ry), sn = Math.sin(c.ry);
      const x = c.x + ox * cs + oz * sn, z = c.z - ox * sn + oz * cs, y = ground(x, z) + Math.abs(Math.sin(time * 6 + s.ph)) * .07;
      place(sb, i, x, y, z, c.ry); place(sh, i, x, y + .04, z, c.ry, 1.1); place(crest, i, x, y + 1.52, z, c.ry);
      place(ss, i, x, y + .35, z, c.ry, 1, -.36, .1, .15); place(sp, i, x, y + .2, z, c.ry, 1, .34, 1.1, 0);
    });
    for (const m of [sb, sh, ss, sp, crest]) m.instanceMatrix.needsUpdate = true;
    // herds
    for (const [kind, list, B, Hd] of [['sheep', animals.sheep, sheepB, sheepH], ['cow', animals.cow, cowB, cowH]]) {
      list.forEach((a, i) => {
        a.sp = kind === 'cow' ? .3 : .4;
        if (a.wait > 0) a.wait -= dt; else if (step(a, a.tx, a.tz, dt)) { a.wait = 3 + rnd() * 10; a.tx = a.cx + (rnd() - .5) * 2 * a.r; a.tz = a.cz + (rnd() - .5) * 2 * a.r; }
        const y = H(a.x, a.z);
        if (kind === 'sheep') { o.position.set(a.x, y + .55, a.z); o.rotation.set(0, a.ry, 0); o.scale.set(.42, .38, .62); o.updateMatrix(); B.setMatrixAt(i, o.matrix); place(Hd, i, a.x, y + .6, a.z, a.ry, 1, 0, 0, .62); }
        else { place(B, i, a.x, y + .55, a.z, a.ry); place(Hd, i, a.x, y + 1.1, a.z, a.ry, 1, 0, 0, 1.1); }
      });
      B.instanceMatrix.needsUpdate = Hd.instanceMatrix.needsUpdate = true;
    }
    // carts
    for (const c of carts) {
      c.s += c.dir * dt * c.sp / 5; if (c.s > c.pts.length - 2 || c.s < 0) { c.dir *= -1; c.s = Math.max(0, Math.min(c.pts.length - 2, c.s)); }
      const i0 = Math.floor(c.s), f = c.s - i0, [x0, z0] = c.pts[i0], [x1, z1] = c.pts[i0 + 1], x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
      c.g.position.set(x, H(x, z) + .25, z); c.g.rotation.y = Math.atan2((x1 - x0) * c.dir, (z1 - z0) * c.dir);
      for (const w of c.g.userData.wheels) w.rotation.x += dt * c.sp * 1.6;
    }
    // ships
    for (const m of movers) {
      if (m.moored) { m.g.position.y = Math.sin(time * .8 + m.ph) * .12; m.g.rotation.z = Math.sin(time * .6 + m.ph) * .02; continue; }
      if (m.lane) {
        const { pts, acc, L } = m.lane;
        if (m.wait > 0) m.wait -= dt;
        else { m.d += m.dir * m.sp * dt; if (m.d >= L || m.d <= 0) { m.d = Math.max(0, Math.min(L, m.d)); m.dir *= -1; m.wait = 14; } }
        while (m.i < acc.length - 2 && acc[m.i + 1] < m.d) m.i++;
        while (m.i > 0 && acc[m.i] > m.d) m.i--;
        const a = pts[m.i], b = pts[m.i + 1], f = (m.d - acc[m.i]) / ((acc[m.i + 1] - acc[m.i]) || 1), x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
        if (m.wait <= 0) m.ry = Math.atan2((b[0] - a[0]) * m.dir, (b[1] - a[1]) * m.dir) - Math.PI / 2;
        m.g.position.set(x, Math.sin(time + m.ph) * .25, z); m.g.rotation.y = m.ry; m.g.rotation.z = Math.sin(time * .7 + m.ph) * .04;
        continue;
      }
      m.a += m.w * dt; const x = I.x + Math.cos(m.a) * m.orbit, z = I.z + Math.sin(m.a) * m.orbit;
      m.g.position.set(x, Math.sin(time + m.ph) * .25, z); m.g.rotation.y = Math.atan2(-Math.sin(m.a) * Math.sign(m.w), Math.cos(m.a) * Math.sign(m.w)) - Math.PI / 2;
      m.g.rotation.z = Math.sin(time * .7 + m.ph) * .04;
    }
    if (light) light.intensity = 130 + Math.sin(time * 9) * 18 + Math.sin(time * 23) * 10;
  };
}

function makeCart() {
  const g = new THREE.Group(), wheels = [];
  mk(g, G.box, M.wood, 0, .8, -.6, 1.5, .25, 2.4);
  for (const s of [-1, 1]) { mk(g, G.box, M.wood, s * .72, 1.05, -.6, .08, .4, 2.4); const w = mk(g, new THREE.CylinderGeometry(.55, .55, .14, 10), M.wood, s * .85, .55, -.6); w.rotation.z = Math.PI / 2; wheels.push(w); }
  const load = rnd();
  if (load < .5) for (let i = 0; i < 6; i++) mk(g, G.col, M.amphora, (i % 2 - .5) * .6, 1.05, -1.4 + (i >> 1) * .7, .2, .7, .2);
  else mk(g, G.sph, M.hay, 0, 1.4, -.6, .75, .5, 1.1);
  mk(g, G.box, M.wood, 0, .85, 1.3, .12, .12, 2);
  mk(g, G.box, M.cloth, 0, .75, 2.6, .75, .75, 1.7); mk(g, G.box, M.cloth, 0, 1.15, 3.55, .38, .4, .55);
  for (const [lx, lz] of [[-.25, 2], [.25, 2], [-.25, 3.2], [.25, 3.2]]) mk(g, G.box, M.dark, lx, 0, lz, .14, .78, .14);
  mk(g, new THREE.CylinderGeometry(.16, .26, 1.0, 6).translate(0, .5, 0), M.blue, 0, 1.0, .1); mk(g, G.sph, M.cow, 0, 2.15, .1, .15, .15, .15);
  g.userData.wheels = wheels; g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return trackMoving(compact(g, mergeGeos, wheels), 750);   // the wheels keep turning; the rest is one mesh per material
}
