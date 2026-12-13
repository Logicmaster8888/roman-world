// creatures.js: animals and beings of the island and the sea, brought to life from building markers and world data.
//   horses { n, r, wild, foals, stalls, mule }   lunge { r }   eagle { r, h, c }   beasts { animal: wolf|lion|pig, n, r }
//   thresh { r }: oxen treading grain        mill { r }: a donkey turning the olive mill
//   hull { type, tilt }: a ship on a slipway  wheel { r, w, saw }: a water wheel driving a frame saw
//   orbs { n, r, c, s }: glowing spheres     minotaur: the beast walking the Labyrinth      mermaids { n, r }: swimmers
// From world.js `sea`: ketos, hippocamps, dolphins, whirlpool, and Odysseus's ship on its long loop.
import { THREE, rnd, pick } from './kit.js';
import { Figures, drawMan, mkFig } from './army.js';
import { BEAST, LK, drawBeast, tool, turn, TAILS, HAIR, drawMermaidSwimming } from './workers.js';
import { route, slope } from './terrain.js';
import { makeShip } from './buildings/harbor.js';

const WOOD = 0x6e4e30, IRON = 0x55575c;
const COATS = [0x6b4a2e, 0x8a5a32, 0x3a2a20, 0xd8d0c0, 0x9a8a78, 0x5a3a22, 0xb08050];
const SKINS = [0xe0b48c, 0xc99a70, 0xa87652, 0xeac2a0];

export function createCreatures(scene, W, ground, markers, H) {
  const F = new Figures(scene, 3000), movers = [];
  const at = (m, dx, dz) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + dx * c + dz * s, m.z - dx * s + dz * c]; };
  const of = k => markers.filter(m => m.kind === k);
  const land = (x, z) => H(x, z) > 2 && slope(H, x, z) < .45;

  // ---- horses: stalls, paddocks, a mule or two, and a wild herd that gallops off across the plain ----
  const herds = of('horses').map(m => {
    const list = [], wild = !!m.wild, home = wild ? 14 : m.r;
    for (const [dx, dz] of m.stalls || []) { const [x, z] = at(m, dx, dz); list.push({ x, z, ry: m.ry, c: pick(COATS), B: BEAST.horse, stall: true, ph: rnd() * 6, t: rnd() * 9 }); }
    const add = (B, c) => { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * home; list.push({ x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r, tx: m.x, tz: m.z, ry: rnd() * 6, c, B, ph: rnd() * 6, wait: rnd() * 6, graze: 0 }); };
    for (let i = 0; i < (m.n || 0); i++) add(BEAST.horse, m.mule ? 0x7a6a5a : pick(COATS));
    for (let i = 0; i < (m.foals || 0); i++) add(BEAST.foal, pick(COATS));
    return { m, list, wild, home, cx: m.x, cz: m.z, gx: m.x, gz: m.z, run: 0, cool: 15 + rnd() * 25 };
  });
  function updateHerd(h, dt, time) {
    const m = h.m;
    if (h.wild) {
      h.cool -= dt;
      if (h.cool < 0 && h.run <= 0) { for (let k = 0; k < 20; k++) { const a = rnd() * 6.28, r = rnd() * m.r, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r; if (land(x, z) && Math.hypot(x - h.cx, z - h.cz) > 40) { h.gx = x; h.gz = z; h.run = 1; break; } } h.cool = 30 + rnd() * 30; }
      if (h.run > 0) { const dx = h.gx - h.cx, dz = h.gz - h.cz, d = Math.hypot(dx, dz); if (d < 2) h.run = 0; else { const v = Math.min(d, 8 * dt); h.cx += dx / d * v; h.cz += dz / d * v; } }
    }
    for (const a of h.list) {
      if (a.stall) { a.t += dt; drawBeast(F, a.B, a.c, a.x, ground(a.x, a.z), a.z, a.ry, 0, 0, false, Math.max(0, Math.sin(a.t * .4 + a.ph)) * .7); continue; }
      let sp = .45, moving = false;
      if (h.run > 0) { a.tx = h.cx + Math.sin(a.ph * 7) * 7; a.tz = h.cz + Math.cos(a.ph * 7) * 7; sp = 9; a.wait = 0; }
      if (a.wait > 0) { a.wait -= dt; a.graze = Math.min(1, a.graze + dt); }
      else {
        const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
        if (d < .5) { a.wait = 3 + rnd() * 9; const cx = h.wild ? h.cx : m.x, cz = h.wild ? h.cz : m.z; for (let k = 0; k < 6; k++) { const an = rnd() * 6.28, r = Math.sqrt(rnd()) * h.home; a.tx = cx + Math.cos(an) * r; a.tz = cz + Math.sin(an) * r; if (!h.wild || land(a.tx, a.tz)) break; } }
        else { const v = Math.min(d, sp * dt); a.x += dx / d * v; a.z += dz / d * v; a.ry = turn(a.ry, Math.atan2(dx, dz), dt * 4); moving = true; a.graze = Math.max(0, a.graze - dt * 3); }
      }
      a.ph += dt * (sp > 2 ? 13 : 5) * (moving ? 1 : 0);
      drawBeast(F, a.B, a.c, a.x, ground(a.x, a.z), a.z, a.ry, a.ph, moving ? (sp > 2 ? .75 : .3) : 0, false, a.graze);
    }
  }
  // ---- a young horse on the lunge line ----
  const lunges = of('lunge').map(m => ({ m, th: 0, ph: 0, c: pick(COATS), f: mkFig(LK.groom) }));
  function updateLunge(l, dt, time) {
    const m = l.m, r = m.r; l.th += dt * 4.2 / r; l.ph += dt * 11;
    const x = m.x + Math.cos(l.th) * r, z = m.z + Math.sin(l.th) * r, y = ground(x, z);
    drawBeast(F, BEAST.horse, l.c, x, y, z, Math.atan2(-Math.sin(l.th), Math.cos(l.th)), l.ph, .55, false);
    const face = Math.atan2(x - m.x, z - m.z);
    drawMan(F, LK.groom, l.f, m.x, m.y, m.z, face, { spear: 'none' });
    F.put('pole', 0x8a7a5a, m.x, m.y, m.z, face, .3, 1.1, .1, .6, r - .5, .6, Math.PI / 2 - .05);
    tool(F, m.x, m.y, m.z, face, .3 + Math.sin(l.ph * .3) * .2, 1.6, null);
  }
  // ---- eagles (and crows) circling high places ----
  const eagles = of('eagle').map(m => ({ m, th: rnd() * 6, sp: (.22 + rnd() * .1) * (rnd() < .5 ? 1 : -1), c: m.c ?? 0x5a4030 }));
  function updateEagle(e, dt, time) {
    const m = e.m; e.th += dt * e.sp; const sg = Math.sign(e.sp), r = m.r;
    const x = m.x + Math.cos(e.th) * r, z = m.z + Math.sin(e.th) * r, y = m.y + m.h + Math.sin(time * .5 + e.th) * 1.5;
    const ry = Math.atan2(-Math.sin(e.th) * sg, Math.cos(e.th) * sg), bank = -sg * .3, flap = Math.max(0, Math.sin(time * 2.2 + e.th * 3)) > .7 ? Math.sin(time * 14) * .4 : 0;
    F.put('box', e.c, x, y, z, ry, 0, 0, -.25, .22, .18, .8, 0, bank);
    F.put('stone', m.c === undefined ? 0xf0ece0 : e.c, x, y, z, ry, 0, .1, .25, 1.6, 1.4, 1.8);
    F.put('box', e.c, x, y, z, ry, 0, .02, -.7, .32, .04, .3, 0, bank);
    for (const s of [-1, 1]) F.put('box', e.c, x, y, z, ry, s * .7, .08 + s * Math.sin(bank) * -.6, -.25, 1.3, .04, .42, 0, bank + s * flap);
  }
  // ---- tame beasts at Circe's door, pigs in her sty ----
  const beasts = of('beasts').flatMap(m => Array.from({ length: m.n }, () => {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * m.r;
    return { m, B: BEAST[m.animal], c: m.animal === 'wolf' ? pick([0x7a7470, 0x5a5550, 0x8a8478]) : m.animal === 'lion' ? pick([0xc8964a, 0xb98a44]) : pick([0xd8a090, 0xc89080, 0x8a6a5a]), x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r, tx: m.x, tz: m.z, ry: rnd() * 6, ph: rnd() * 6, wait: rnd() * 8 };
  }));
  function updateBeast(b, dt, time) {
    const m = b.m, slow = m.animal === 'lion' ? .5 : m.animal === 'pig' ? .4 : .9; let moving = false;
    if (b.wait > 0) b.wait -= dt;
    else { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d < .3) { b.wait = (m.animal === 'lion' ? 10 : 3) + rnd() * 8; const a = rnd() * 6.28, r = Math.sqrt(rnd()) * m.r; b.tx = m.x + Math.cos(a) * r; b.tz = m.z + Math.sin(a) * r; } else { const v = Math.min(d, slow * dt); b.x += dx / d * v; b.z += dz / d * v; b.ry = turn(b.ry, Math.atan2(dx, dz), dt * 4); moving = true; } }
    b.ph += moving ? dt * 7 : 0;
    const graze = m.animal === 'pig' ? .7 + Math.sin(time * 2 + b.ph) * .2 : m.animal === 'wolf' && !moving ? .2 : 0;
    drawBeast(F, b.B, b.c, b.x, m.y + (m.animal === 'lion' && !moving ? -.25 : 0), b.z, b.ry, b.ph, moving ? .4 : 0, false, graze);
  }
  // ---- oxen treading out the grain on the threshing floor; a donkey turning the olive mill ----
  const threshers = of('thresh').map(m => ({ m, th: rnd() * 6, f: mkFig(LK.farmer), g: mkFig(LK.farmer) }));
  function updateThresh(t, dt, time, bits) {
    const m = t.m; t.th += dt * .9 / m.r;
    for (const k of [-.65, .65]) { const r = m.r + k, x = m.x + Math.cos(t.th) * r, z = m.z + Math.sin(t.th) * r; drawBeast(F, BEAST.bull, 0x8a6a48, x, m.y, z, Math.atan2(-Math.sin(t.th), Math.cos(t.th)), time * 5 + k, .3, 'horns'); }
    const face = Math.atan2(Math.cos(t.th), Math.sin(t.th));
    drawMan(F, LK.farmer, t.f, m.x, m.y, m.z, face, { spear: 'none' }); tool(F, m.x, m.y, m.z, face, .2 + Math.sin(time * 2) * .3, 1.4, null);
    const wx = m.x + m.r + 3.5, wz = m.z, c = (time * .7) % 1;                                          // the winnower tossing grain to the wind
    drawMan(F, LK.farmer, t.g, wx, ground(wx, wz), wz, Math.PI / 2, { spear: 'none' }); tool(F, wx, ground(wx, wz), wz, Math.PI / 2, c < .3 ? 1.3 - c * 5 : -.2 + (c - .3) * 2, .9, [.4, .05, .3], WOOD);
    if (c < .02) for (let k = 0; k < 6; k++) bits.push({ x: wx + .9, y: ground(wx, wz) + 2, z: wz, vx: 1 + rnd() * 2, vy: rnd(), vz: (rnd() - .5) * 2, t: 0, c: 0xe0cc88 });
  }
  const mills = of('mill').map(m => ({ m, th: rnd() * 6 }));
  function updateMill(ml, dt, time) {
    const m = ml.m; ml.th += dt * .8 / m.r;
    const ca = Math.cos(ml.th), sa = Math.sin(ml.th), axle = Math.atan2(ca, sa);
    for (const s of [-1, 1]) F.put('disc', 0x9a9284, m.x + ca * s * .75, m.y + .1, m.z + sa * s * .75, axle, 0, .55, 0, .55, .55, .35);
    F.put('pole', WOOD, m.x, m.y, m.z, axle, 0, .6, 0, 1.4, m.r + .4, 1.4, Math.PI / 2);
    const x = m.x + ca * (m.r + .4), z = m.z + sa * (m.r + .4);
    drawBeast(F, BEAST.donkey, 0x8a8078, x, ground(x, z), z, Math.atan2(-sa, ca), time * 5, .3, false);
  }
  // ---- ships on the slipways, and the sawmill's water wheel and frame saw ----
  for (const m of of('hull')) { const s = makeShip(m.type); s.position.set(m.x, m.y, m.z); s.rotation.set(0, m.ry, m.tilt || 0); scene.add(s); }
  const wood = new THREE.MeshLambertMaterial({ color: WOOD });
  const wheels = of('wheel').map(m => {
    const g = new THREE.Group(); g.position.set(m.x, m.y, m.z); g.rotation.y = m.ry || 0; scene.add(g);
    const rot = new THREE.Group(); g.add(rot);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.14, m.r * 2, .14), wood); sp.rotation.z = k * Math.PI / 6; rot.add(sp); }
    for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(m.r, .09, 4, 28), wood); rim.position.z = s * m.w / 2; rot.add(rim); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, p = new THREE.Mesh(new THREE.BoxGeometry(.7, .1, m.w), wood); p.position.set(Math.cos(a) * m.r, Math.sin(a) * m.r, 0); p.rotation.z = a; rot.add(p); }
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, m.w + 1.2, 8), wood); ax.rotation.x = Math.PI / 2; rot.add(ax);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const [sx, sz] = at(m, 5.2, 0);
    return { m, rot, sx, sz, sy: ground(sx, sz) };
  });
  function updateWheel(w, dt, time) {
    w.rot.rotation.z += dt * .9;
    const k = Math.sin(w.rot.rotation.z * 2);
    F.put('box', 0xc0c4c8, w.sx, w.sy + 1.1 + k * .4, w.sz, w.m.ry, 0, 0, 0, .05, 1.5, .5);
    F.put('box', WOOD, w.sx, w.sy + 2.6 + k * .4, w.sz, w.m.ry, 0, 0, 0, .18, .18, 1.4);
    F.put('pole', WOOD, w.m.x, w.m.y, w.m.z, (w.m.ry || 0) + Math.PI / 2, 0, Math.sin(w.rot.rotation.z) * .8, Math.cos(w.rot.rotation.z) * .8, 2.4, 5.2, 2.4, Math.PI / 2 - .4 * k);
  }
  // ---- glowing orbs: the wizard's lights, and the moon the witches draw down ----
  const orbs = of('orbs'), nOrb = orbs.reduce((a, m) => a + m.n, 0);
  const orbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(1, nOrb));
  orbMesh.frustumCulled = false; scene.add(orbMesh);
  const ob = new THREE.Object3D(), oc = new THREE.Color();
  { let i = 0; for (const m of orbs) for (let k = 0; k < m.n; k++) orbMesh.setColorAt(i++, oc.setHex(m.c ?? 0xc8a0ff)); orbMesh.count = nOrb; }
  function updateOrbs(time) {
    let i = 0;
    for (const m of orbs) for (let k = 0; k < m.n; k++) {
      const a = time * .6 + k / m.n * Math.PI * 2, s = m.s ?? .55;
      ob.position.set(m.x + Math.cos(a) * m.r, m.y + Math.sin(time * 1.3 + k) * .8, m.z + Math.sin(a) * m.r); ob.scale.setScalar(s * (1 + Math.sin(time * 2 + k) * .08)); ob.updateMatrix(); orbMesh.setMatrixAt(i++, ob.matrix);
    }
    orbMesh.instanceMatrix.needsUpdate = true;
  }
  // ---- the Minotaur walks his maze, cell by cell, and stops to roar ----
  const minos = of('minotaur').map(m => {
    const half = m.n * m.c / 2, cell = (i, j) => at(m, -half + i * m.c + m.c / 2, -half + j * m.c + m.c / 2), [x, z] = cell(m.mid, m.mid);
    return { m, cell, i: m.mid, j: m.mid, pi: -1, pj: -1, ti: m.mid, tj: m.mid, x, z, ry: 0, ph: 0, wait: 3, roar: 0, seen: new Map(), f: { tunic: 0x4a3020, skin: 0x3a2618, shield: 0, horse: 0 } };
  });
  function updateMinotaur(t, dt, time) {
    const m = t.m, n = m.n;
    if (t.wait > 0) { t.wait -= dt; t.roar = Math.max(0, t.roar - dt); }
    else {
      const [tx, tz] = t.cell(t.ti, t.tj), dx = tx - t.x, dz = tz - t.z, d = Math.hypot(dx, dz);
      if (d < .1) {
        t.pi = t.i; t.pj = t.j; t.i = t.ti; t.j = t.tj; const key = t.i * n + t.j; t.seen.set(key, (t.seen.get(key) || 0) + 1);
        const i = t.i, j = t.j, nb = [];
        if (i < n - 1 && !m.right[i][j]) nb.push([i + 1, j]); if (i > 0 && !m.right[i - 1][j]) nb.push([i - 1, j]);
        if (j < n - 1 && !m.down[i][j]) nb.push([i, j + 1]); if (j > 0 && !m.down[i][j - 1]) nb.push([i, j - 1]);
        let opts = nb.filter(([a, b]) => a !== t.pi || b !== t.pj); if (!opts.length) opts = nb;
        const low = Math.min(...opts.map(([a, b]) => t.seen.get(a * n + b) || 0)); opts = opts.filter(([a, b]) => (t.seen.get(a * n + b) || 0) === low);
        [t.ti, t.tj] = pick(opts);
        if (rnd() < .03) { t.wait = 3.5; t.roar = 3.5; }
      } else { const v = Math.min(d, 1.6 * dt); t.x += dx / d * v; t.z += dz / d * v; t.ry = turn(t.ry, Math.atan2(dx, dz), dt * 6); t.ph += dt * 7; }
    }
    const y = m.y, roar = t.roar > 0, bob = roar ? 0 : Math.abs(Math.sin(t.ph)) * .07;
    drawMan(F, LK.minotaur, t.f, t.x, y, t.z, t.ry, { bob, spear: 'none' });
    F.put('torso', 0x4a3020, t.x, y + bob, t.z, t.ry, 0, .35, 0, 1.35, .85, 1.25);
    F.put('box', 0x3a2618, t.x, y + bob, t.z, t.ry, 0, 1.18, .12, .3, .28, .44, roar ? -.5 : 0);
    for (const s of [-1, 1]) F.put('pole', 0xe8e0cc, t.x, y + bob, t.z, t.ry, s * .14, 1.42, 0, 2.6, .5, 2.6, roar ? -.3 : 0, s * 1.15);
    tool(F, t.x, y + bob, t.z, t.ry, roar ? -1 : .4 + Math.sin(t.ph) * .1, 1.1, [.6, .32, .06], IRON);
  }
  // ---- mermaids swimming round the wreck, rising and diving ----
  const swimmers = of('mermaids').flatMap(m => Array.from({ length: m.n }, (_, k) => ({ m, th: k / m.n * 6.28, r: m.r * (.6 + rnd() * .5), sp: (.12 + rnd() * .1) * (rnd() < .5 ? 1 : -1), ph: rnd() * 6, c: pick(TAILS), hair: pick(HAIR), skin: pick(SKINS) })));
  function updateSwimmer(s, dt, time) {
    s.th += dt * s.sp; const sg = Math.sign(s.sp), p = time * 1.1 + s.ph;
    const x = s.m.x + Math.cos(s.th) * s.r, z = s.m.z + Math.sin(s.th) * s.r, y = -.3 + Math.sin(p) * .45;
    drawMermaidSwimming(F, s.c, s.skin, s.hair, x, y, z, Math.atan2(-Math.sin(s.th) * sg, Math.cos(s.th) * sg), Math.cos(p) * .45, time, s.ph);
  }

  // ---- the sea of stories: from world.js `sea` ----
  const sea = W.sea || [];
  const ketoi = sea.filter(s => s.kind === 'ketos').map(s => ({ s, th: rnd() * 6, t: rnd() * 60 }));
  function updateKetos(k, dt, time) {
    const s = k.s; k.t += dt; k.th += dt * 5.5 / s.r;
    const cyc = k.t % 60, up = cyc < 40 ? Math.min(1, cyc / 4, (40 - cyc) / 4) : 0;
    if (up <= 0) return;
    const sink = (1 - up) * 7, seg = 18, gap = 2.6 / s.r;
    for (let i = seg - 1; i >= 0; i--) {
      const a = k.th - i * gap, x = s.x + Math.cos(a) * s.r, z = s.z + Math.sin(a) * s.r, w = Math.sin(time * 1.6 - i * .55), sz = (i === 0 ? 1.3 : 1.25 - i / seg * .9) * 9;
      F.put('full', i % 2 ? 0x2a5a5a : 0x2f6464, x, w * 1.1 - 1.4 - sink + (i === 0 ? .6 : 0), z, 0, 0, 0, 0, sz, sz * .85, sz);
      if (i % 3 === 1 && i < 13) F.put('cap', 0x3a7a6a, x, w * 1.1 - 1.4 - sink + sz * .16, z, Math.atan2(-Math.sin(a), Math.cos(a)), 0, 0, 0, 2.2, 3.2, .6);
    }
    const x = s.x + Math.cos(k.th) * s.r, z = s.z + Math.sin(k.th) * s.r, ry = Math.atan2(-Math.sin(k.th), Math.cos(k.th)), hy = Math.sin(time * 1.6) * 1.1 - .2 - sink, jaw = Math.max(0, Math.sin(time * .7)) * .5;
    F.put('box', 0x2f6464, x, hy, z, ry, 0, 0, 1.6, 2.2, 1.3, 3.4, -.15);
    F.put('box', 0x4a8a7a, x, hy, z, ry, 0, -.5, 1.8, 1.9, .5, 3, jaw);
    for (const sd of [-1, 1]) { F.put('stone', 0xffd84a, x, hy, z, ry, sd * .9, 1.05, 2.2, 2.5, 2.5, 2.5); F.put('cap', 0xe8e0cc, x, hy, z, ry, sd * .7, 1.2, .8, 1.4, 2.4, 1.4, -.6, sd * .5); }
  }
  const hippos = sea.filter(s => s.kind === 'hippocamps').flatMap(s => Array.from({ length: s.n }, (_, k) => ({ s, th: k * .5, off: (rnd() - .5) * 10, ph: rnd() * 6 })));
  function updateHippo(h, dt, time) {
    const s = h.s; h.th += dt * 3.2 / s.r;
    const r = s.r + h.off, x = s.x + Math.cos(h.th) * r, z = s.z + Math.sin(h.th) * r, ry = Math.atan2(-Math.sin(h.th), Math.cos(h.th)), y = -.55 + Math.sin(time * 2 + h.ph) * .15, c = 0x5a9a8a, p = time * 6 + h.ph;
    F.put('box', c, x, y, z, ry, 0, 0, .3, .55, .6, 1.1);
    F.put('box', c, x, y, z, ry, 0, .45, .75, .26, .8, .34, .5);
    F.put('box', 0xe0f0f0, x, y, z, ry, 0, .5, .58, .08, .85, .12, .5);
    F.put('box', c, x, y, z, ry, 0, 1.05, 1.15, .22, .26, .6, .3);
    for (const sd of [-1, 1]) F.put('leg', c, x, y, z, ry, sd * .18, .25, .7, 1, .8, 1, Math.sin(p + sd) * .9 - .6);
    F.put('leg', c, x, y, z, ry, 0, .2, -.2, 4, .9, 4, Math.PI / 2 + Math.sin(p) * .2);
    F.put('leg', c, x, y, z, ry, 0, .2 - Math.cos(Math.PI / 2) * .9, -1.1, 2.6, .8, 2.6, Math.PI / 2 + Math.sin(p - 1) * .4);
    F.put('box', 0x8ac0b0, x, y, z, ry, 0, .2, -1.9, .9, .4, .05, -Math.PI / 2 + Math.sin(p - 2) * .4);
  }
  const dolphins = sea.filter(s => s.kind === 'dolphins').flatMap(s => Array.from({ length: s.n }, (_, k) => ({ s, th: k * .35 + rnd() * .2, off: (rnd() - .5) * 8, ph: k * .9 + rnd(), sp: 9 + rnd() * 2 })));
  function updateDolphin(d, dt, time) {
    const s = d.s; d.th += dt * d.sp / s.r;
    const r = s.r + d.off, x = s.x + Math.cos(d.th) * r, z = s.z + Math.sin(d.th) * r, ry = Math.atan2(-Math.sin(d.th), Math.cos(d.th));
    const p = time * 1.7 + d.ph, y = Math.sin(p) * 1.5 - .5, pitch = Math.cos(p) * .7;
    if (y < -1.1) return;
    const c = 0x6a7a8a, fx = Math.cos(pitch), fy = Math.sin(pitch);
    F.put('full', c, x, y, z, ry, 0, 0, 0, 1.8, 1.8, 5.6, -pitch);
    F.put('cap', c, x, y, z, ry, 0, .3 * fx + .1, -.3 * fx, .5, 1.1, 1.4, -pitch - .5);
    F.put('box', c, x, y, z, ry, 0, -fy * 1.05, -fx * 1.05, .7, .35, .05, -Math.PI / 2 - pitch);
    F.put('cap', 0x8a9aa8, x, y, z, ry, 0, fy * 1.1, fx * 1.1, .4, 1, .4, Math.PI / 2 - pitch);
  }
  const whirls = sea.filter(s => s.kind === 'whirlpool');
  function updateWhirl(s, time) {
    F.put('disc', 0x1f3f4f, s.x, -.4, s.z, 0, 0, 0, 0, s.r * .35, s.r * .35, .1, Math.PI / 2);
    for (let k = 0; k < 48; k++) {
      const rr = 2 + k * (s.r - 2) / 48, a = k * .55 + time * (5 / Math.max(rr, 3)), x = s.x + Math.cos(a) * rr, z = s.z + Math.sin(a) * rr;
      F.put('box', k % 3 ? 0xe8f0f0 : 0x9ac0d0, x, -.08 - (1 - rr / s.r) * .3, z, Math.atan2(-Math.sin(a), Math.cos(a)), 0, 0, 0, .35, .06, 1.4 + rr * .12);
    }
  }
  // Odysseus's black ship: rowers on the benches and the hero tied to the mast, straining as he passes the Sirens
  const ody = sea.filter(s => s.kind === 'odysseus').map(s => {
    const path = route([...s.pts, s.pts[0], s.pts[1]], 8).slice(0, -12), g = makeShip('galley'); scene.add(g);
    const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const P = { name: 'Odysseus\'s ship', kind: 'hero', desc: 'Odysseus sails home from Troy, ten years on the way.', x: path[0][0], z: path[0][1], y: 0, r: 15, dist: 110, lift: 16, near: 1400 };
    movers.push(P);
    const sir = W.sites.find(t => t.type === 'sirens');
    return { s, g, path, len, d: rnd() * len[len.length - 1], crew: Array.from({ length: 10 }, () => mkFig(LK.sailor)), hero: mkFig(LK.odysseus), P, sir };
  });
  function updateOdysseus(o, dt, time) {
    const L = o.len[o.len.length - 1]; o.d = (o.d + dt * 6) % L;
    let i = 1; while (i < o.len.length - 1 && o.len[i] < o.d) i++;
    const t = (o.d - o.len[i - 1]) / (o.len[i] - o.len[i - 1] || 1), [ax, az] = o.path[i - 1], [bx, bz] = o.path[i], x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const want = Math.atan2(-(bz - az), bx - ax); o.g.rotation.y = turn(o.g.rotation.y, want, dt * .8);
    const y = Math.sin(time * .9) * .15, ry = o.g.rotation.y; o.g.position.set(x, y, z); o.g.rotation.z = Math.sin(time * .7) * .03;
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], deck = y + 1.6;
    o.crew.forEach((f, k) => { const [px, pz] = P(-8 + (k >> 1) * 3.4, (k % 2 ? 1 : -1) * 1.2); drawMan(F, LK.sailor, f, px, deck - .45, pz, ry - Math.PI / 2, { spear: 'none', bob: Math.abs(Math.sin(time * 2.4)) * .1 }); });
    const near = o.sir && Math.hypot(x - o.sir.x, z - o.sir.z) < 260, [hx, hz] = P(0, 0), strain = near ? Math.sin(time * 5) * .35 : 0;
    drawMan(F, LK.odysseus, o.hero, hx + .35, deck, hz, ry + Math.PI / 2 + strain, { spear: 'none', bob: near ? Math.abs(Math.sin(time * 7)) * .08 : 0 });
    for (const yy of [.45, .85, 1.2]) F.put('band', 0xb8a070, hx + .35, deck, hz, ry, 0, yy, 0, 1.15, .05, 1.15);
    o.P.x = x; o.P.z = z;
  }

  const bits = [];
  function update(dt, time) {
    F.begin();
    for (const h of herds) updateHerd(h, dt, time);
    for (const l of lunges) updateLunge(l, dt, time);
    for (const e of eagles) updateEagle(e, dt, time);
    for (const b of beasts) updateBeast(b, dt, time);
    for (const t of threshers) updateThresh(t, dt, time, bits);
    for (const m of mills) updateMill(m, dt, time);
    for (const w of wheels) updateWheel(w, dt, time);
    for (const t of minos) updateMinotaur(t, dt, time);
    for (const s of swimmers) updateSwimmer(s, dt, time);
    for (const k of ketoi) updateKetos(k, dt, time);
    for (const h of hippos) updateHippo(h, dt, time);
    for (const d of dolphins) updateDolphin(d, dt, time);
    for (const s of whirls) updateWhirl(s, time);
    for (const o of ody) updateOdysseus(o, dt, time);
    for (let i = bits.length - 1; i >= 0; i--) { const s = bits[i]; s.t += dt; if (s.t > 1.2) { bits.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 2 * dt; F.put('stone', s.c, s.x, s.y, s.z, 0, 0, 0, 0, .6, .6, .6); }
    F.end();
    if (nOrb) updateOrbs(time);
  }
  update.movers = movers;
  return update;
}
