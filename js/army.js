// army.js: soldiers you train, their drills, triremes on patrol, and the games in the amphitheatre.
// Everything is drawn with instanced body parts (Figures), so hundreds of men cost a handful of draw calls.
import { THREE, M, rnd, pick, mk, G, mergeGeos } from './kit.js';
import { UNITS, FACTIONS, LOOKS } from './units.js';
import { makeShip } from './buildings/harbor.js';
import { nearView, compact, trackMoving, RING } from './lod.js';

const SKIN = [0xe0b48c, 0xc99a70, 0xa87652, 0xeac2a0, 0x8d5e3c];
const HORSES = [0x6b4a2e, 0x8a5a32, 0x3a2a20, 0xd8d0c0, 0x9a8a78, 0x5a3a22];
const WOOD = 0x6e4e30, LEATHER = 0x7a5232, IRON = 0x8a9097, BRONZE = 0xb48a46, STEEL = 0x9aa0a6;

const GEO = {
  torso: new THREE.CylinderGeometry(.17, .28, 1, 7).translate(0, .5, 0),
  band: new THREE.CylinderGeometry(.215, .235, 1, 7).translate(0, .5, 0),
  head: new THREE.SphereGeometry(.15, 7, 5),
  helm: new THREE.SphereGeometry(.175, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  full: new THREE.SphereGeometry(.19, 8, 6),
  cap: new THREE.ConeGeometry(.17, .34, 7).translate(0, .17, 0),
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0),
  disc: new THREE.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2),
  pelte: new THREE.CylinderGeometry(1, 1, 1, 12, 1, false, Math.PI * 1.2, Math.PI * 1.6).rotateX(Math.PI / 2),
  pole: new THREE.CylinderGeometry(.024, .024, 1, 4).translate(0, .5, 0),
  bow: new THREE.TorusGeometry(.5, .02, 4, 12, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2),
  leg: new THREE.CylinderGeometry(.065, .05, 1, 5).translate(0, -.5, 0),
  oar: new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5),
  bolt: new THREE.CylinderGeometry(.03, .03, 1, 4).rotateX(Math.PI / 2),
  stone: new THREE.SphereGeometry(.07, 5, 4),
};

// ---------- instanced figure renderer ----------
// send only the copies in use to the graphics card, not the whole buffer
export function upload(m, n) {
  for (const a of [m.instanceMatrix, m.instanceColor]) { if (!a) continue; a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
}
const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
const col = new THREE.Color();
export class Figures {
  constructor(scene, cap = 3600) {
    this.parts = {};
    for (const [k, geo] of Object.entries(GEO)) {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), cap);
      m.count = 0; m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, col.setHex(0xffffff)); scene.add(m);
      this.parts[k] = { m, n: 0, cap };
    }
  }
  begin() { for (const k in this.parts) this.parts[k].n = 0; }
  // part k, colour, at (x,y,z) facing ry, offset (ox,oy,oz) in the figure's frame, scale, then pitch rx, roll rz, extra yaw pry
  put(k, c, x, y, z, ry, ox, oy, oz, sx, sy, sz, rx = 0, rz = 0, pry = 0) {
    const P = this.parts[k]; if (P.n >= P.cap || !nearView(x, y, z)) return;   // beyond the people ring a figure is under a pixel
    const cs = Math.cos(ry), sn = Math.sin(ry);
    o.position.set(x + ox * cs + oz * sn, y + oy, z - ox * sn + oz * cs);
    o.rotation.set(rx, ry + pry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    P.m.setMatrixAt(P.n, o.matrix); P.m.setColorAt(P.n, col.setHex(c)); P.n++;
  }
  end() { for (const k in this.parts) { const P = this.parts[k]; P.m.count = P.n; upload(P.m, P.n); } }
}

// One man. f = his own colours, p = pose: { mounted, spear: 'up'|'level'|'half'|'none', swing, sling, bob }
export function drawMan(F, L, f, x, y, z, ry, p = {}) {
  const base = p.mounted ? 1.2 : 0, th = p.mounted ? .8 : 1.15, top = base + th, yy = y + (p.bob || 0);
  F.put('torso', f.tunic, x, yy, z, ry, 0, base, 0, 1, th, 1);
  if (L.armour) F.put('band', L.armour, x, yy, z, ry, 0, base + th * .45, 0, 1, th * .45, 1);
  F.put('head', f.skin, x, yy, z, ry, 0, top + .17, 0, 1, 1, 1);
  const h = L.helmet;
  if (h === 'iron' || h === 'bronze') F.put('helm', h === 'iron' ? IRON : BRONZE, x, yy, z, ry, 0, top + .19, 0, 1, 1, 1);
  else if (h === 'cone') F.put('cap', STEEL, x, yy, z, ry, 0, top + .2, 0, .95, .85, .95);
  else if (h === 'cap') F.put('cap', L.capColor, x, yy, z, ry, 0, top + .2, -.04, 1, 1, 1, -.35);
  else if (h === 'full') F.put('full', L.armour || STEEL, x, yy, z, ry, 0, top + .18, 0, 1, 1.05, 1.05);
  if (L.crest === 'roman') F.put('box', L.crestColor, x, yy, z, ry, 0, top + .3, 0, .07, .16, .34);
  else if (L.crest === 'greek') F.put('box', L.crestColor, x, yy, z, ry, 0, top + .28, -.04, .06, .3, .52);
  else if (L.crest === 'plume') F.put('box', L.crestColor, x, yy, z, ry, 0, top + .3, -.02, .08, .38, .12);
  if (L.cloak) F.put('box', L.cloak, x, yy, z, ry, 0, base + th * .1, -.25, .5, th * .85, .05);
  const sc = f.shield, sh = L.shield;
  if (sh && p.mounted) F.put('disc', sc, x, yy, z, ry, -.36, base + .65, 0, .36, .52, .06, 0, 0, Math.PI / 2);
  else if (sh === 'scutum') F.put('box', sc, x, yy, z, ry, -.08, .18, .36, .66, 1.02, .1);
  else if (sh === 'aspis') F.put('disc', sc, x, yy, z, ry, -.1, .86, .38, .47, .47, .08);
  if (sh === 'aspis' && L.emblem === 'lambda' && !p.mounted) { F.put('box', 0x9c3324, x, yy, z, ry, -.22, .66, .43, .06, .5, .02, 0, -.24); F.put('box', 0x9c3324, x, yy, z, ry, .02, .66, .43, .06, .5, .02, 0, .24); }
  else if (sh === 'small') F.put('disc', sc, x, yy, z, ry, 0, .92, .3, .3, .3, .06);
  else if (sh === 'pelte') F.put('pelte', sc, x, yy, z, ry, -.24, .86, .3, .33, .33, .05);
  else if (sh === 'oval') F.put('disc', sc, x, yy, z, ry, -.12, .74, .36, .38, .58, .07);
  else if (sh === 'square') F.put('box', sc, x, yy, z, ry, -.2, .45, .32, .42, .5, .06);
  const len = L.spear || 0, sp = p.spear || 'up';
  if (len && sp !== 'none') {
    if (sp === 'level') F.put('pole', WOOD, x, yy, z, ry, .22, base + .95, -len * .28, 1, len, 1, Math.PI / 2);
    else if (sp === 'half') F.put('pole', WOOD, x, yy, z, ry, .22, base + .8, -.5, 1, len, 1, Math.PI / 4);
    else if (p.mounted) F.put('pole', WOOD, x, yy, z, ry, .34, base + .5, -.6, 1, len, 1, 1.15);
    else F.put('pole', WOOD, x, yy, z, ry, .3, .05, .12, 1, len, 1);
    if (L.trident) F.put('box', STEEL, x, yy, z, ry, .3, .05 + len, .12, .34, .05, .05);
  }
  if (L.bow) F.put('bow', WOOD, x, yy, z, ry, -.28, base + 1, .3, 1, 1, 1);
  if (L.quiver) F.put('box', LEATHER, x, yy, z, ry, .14, base + .55, -.24, .14, .6, .14, 0, .3);
  if (L.bag) F.put('box', LEATHER, x, yy, z, ry, .25, base + .55, .05, .16, .2, .12);
  if (p.sling) F.put('pole', LEATHER, x, yy, z, ry, .25, top + .2, 0, 1, .7, 1, 0, p.sling);
  if (L.sword) F.put('box', STEEL, x, yy, z, ry, .32, base + .7, .2, .06, .6, .04, p.swing || .3);
  if (L.net) F.put('disc', 0xc8b890, x, yy, z, ry, -.38, base + .6, .15, .45, .45, .02, 0, 0, Math.PI / 2);
  if (L.staff) F.put('pole', WOOD, x, yy, z, ry, .3, .05, .25, 1, 1.6, 1, .2);
}
export function drawHorse(F, c, x, y, z, ry, ph, moving) {
  F.put('box', c, x, y, z, ry, 0, .85, 0, .56, .62, 1.75);
  F.put('box', c, x, y, z, ry, 0, 1.2, .78, .3, .78, .4, .55);
  F.put('box', c, x, y, z, ry, 0, 1.62, 1.22, .24, .3, .6, .35);
  F.put('box', 0x2a2420, x, y, z, ry, 0, 1.15, -.85, .1, .6, .12, -2.6);
  const a = moving ? .55 : 0;
  F.put('leg', c, x, y, z, ry, -.17, .92, .68, 1, .92, 1, Math.sin(ph) * a);
  F.put('leg', c, x, y, z, ry, .17, .92, .68, 1, .92, 1, Math.sin(ph + 1.2) * a);
  F.put('leg', c, x, y, z, ry, -.17, .92, -.68, 1, .92, 1, Math.sin(ph + Math.PI) * a);
  F.put('leg', c, x, y, z, ry, .17, .92, -.68, 1, .92, 1, Math.sin(ph + Math.PI + 1.2) * a);
}
function scorpio() {
  const g = new THREE.Group(), w = M.wood;
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, l = mk(g, G.col, w, Math.sin(a) * .5, 0, Math.cos(a) * .5, .05, 1.3, .05); l.rotation.set(Math.cos(a) * .35, 0, -Math.sin(a) * .35); }
  mk(g, G.box, w, 0, 1.2, .2, .22, .25, 2.2);
  mk(g, G.box, M.iron, 0, 1.1, .9, .5, .5, .35);
  for (const s of [-1, 1]) { const arm = mk(g, G.box, w, s * .45, 1.3, .95, .7, .08, .1); arm.rotation.y = s * .5; }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return trackMoving(compact(g, mergeGeos), 750);
}

export const mkFig = (L, k = 0) => ({ tunic: Array.isArray(L.tunic) ? pick(L.tunic) : L.tunic, skin: pick(SKIN), shield: Array.isArray(L.shieldColor) ? L.shieldColor[k % L.shieldColor.length] : L.shieldColor, horse: pick(HORSES) });

export function createArmy(scene, W, ground, markers) {
  const F = new Figures(scene);
  const grounds = {};
  for (const m of markers.filter(m => m.kind === 'drill')) {
    const g = grounds[m.ground] ??= { lanes: [], ranges: [] };
    if (m.slot === 'lane') g.lanes[m.idx] = m; else if (m.slot === 'range') g.ranges[m.idx] = m; else g[m.slot] = m;
  }
  const units = [], shots = [], ships = [], listeners = [];
  const queue = { rome: [], greece: [] };
  let nid = 1;
  const changed = () => listeners.forEach(f => f());
  const fwd = ry => [Math.sin(ry), Math.cos(ry)];

  // ---- the naval harbour: triremes row out through the channel and patrol the coast ----
  const coth = W.sites.find(s => s.type === 'cothon'), I = W.island, orbit = I.r + 230;
  function launchShip(instant) {
    const s = makeShip('trireme'); scene.add(s);
    const exitX = coth.x + coth.basin + 160, phi0 = Math.atan2(coth.z - I.z, exitX + 100 - I.x);
    const sh = { id: nid++, type: 'trireme', def: UNITS.trireme, g: s, path: [[coth.x, coth.z], [coth.x + coth.basin, coth.z], [exitX, coth.z], [I.x + Math.cos(phi0) * orbit, I.z + Math.sin(phi0) * orbit]], leg: 0, x: coth.x, z: coth.z, ry: 0, ph: rnd() * 6, state: 'launch', phi: phi0 };
    if (instant) { sh.state = 'patrol'; sh.phi = phi0 + 1.6 + rnd(); }
    ships.push(sh); units.push(sh); return sh;
  }

  // ---- land units ----
  function slotFor(def) {
    const g = grounds[FACTIONS[def.faction].ground]; if (!g) return null;
    const mine = units.filter(u => u.ground === g && u.state !== 'leave' && u.def.slot === def.slot);
    if (def.slot === 'track') { if (mine.length >= 3) dismiss(mine[0].id, true); return { m: g.track, k: units.filter(u => u.ground === g && u.def.slot === 'track').length }; }
    const list = def.slot === 'lane' ? g.lanes : def.slot === 'range' ? g.ranges : [g.battery];
    for (const m of list) if (m && !mine.some(u => u.slot.m === m)) return { m };
    const old = mine[0]; dismiss(old.id, true); return { m: old.slot.m };
  }
  function spawn(type, instant = false) {
    const def = UNITS[type]; if (def.ship) return launchShip(instant);
    const g = grounds[FACTIONS[def.faction].ground], slot = slotFor(def); if (!g || !slot) return null;
    const L = def.look, u = { id: nid++, type, def, L, ground: g, slot, men: [], state: instant ? 'drill' : 'march', t: rnd() * 5, k: slot.k || 0 };
    if (def.slot === 'battery') {
      u.machines = [-6, 0, 6].map(dz => { const s = scorpio(); scene.add(s); return { g: s, dz }; });
      for (let i = 0; i < def.machines * def.crew; i++) u.men.push({ f: mkFig(L), i });
    } else {
      const loose = def.drill === 'javelin';
      const sx = def.mounted ? 2.2 : loose ? 2 : def.drill === 'phalanx' || def.drill === 'pike' ? 1.05 : 1.35, sz = def.mounted ? 3.4 : loose ? 2.2 : def.drill === 'pike' ? 1.15 : 1.5;
      for (let r = 0; r < def.ranks; r++) for (let q = 0; q < def.files; q++)
        u.men.push({ f: mkFig(L, q + r), r, q, ox: (q - (def.files - 1) / 2) * sx + (loose ? (rnd() - .5) : 0), oz: ((def.ranks - 1) / 2 - r) * sz + (loose ? (rnd() - .5) : 0), ph: rnd() * 6 });
      u.depth = def.ranks * sz;
    }
    const m = slot.m, gate = g.gate;
    u.x = instant ? m.x : gate.x; u.z = instant ? m.z : gate.z; u.ry = instant ? m.ry : gate.ry;
    if (instant && def.slot === 'track') u.theta = slot.k * 2.1;
    units.push(u); return u;
  }
  function dismiss(id, quiet) {
    const u = units.find(u => u.id === id); if (!u) return;
    if (u.def.ship) { u.state = 'leave'; } else { u.state = 'leave'; u.target = u.ground.gate; }
    if (!quiet) changed();
  }
  const remove = u => {
    units.splice(units.indexOf(u), 1);
    if (u.machines) for (const m of u.machines) scene.remove(m.g);
    if (u.g) { scene.remove(u.g); ships.splice(ships.indexOf(u), 1); }
    changed();
  };
  function fire(x, y, z, tx, tz, kind, peak, T) { if (shots.length < 1500) shots.push({ x0: x, y0: y, z0: z, x1: tx, z1: tz, y1: ground(tx, tz) + (kind === 'stone' ? .1 : 1.2), t: 0, T, peak, kind }); }
  // move a unit's centre toward (tx,tz) at speed v, facing the way it walks; returns true on arrival
  function walk(u, tx, tz, v, dt) {
    const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
    if (d < .3) return true;
    const s = Math.min(d, v * dt); u.x += dx / d * s; u.z += dz / d * s; u.ry = turn(u.ry, Math.atan2(dx, dz), dt * 3); return false;
  }
  const turn = (a, b, k) => { let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * Math.min(1, k); };

  // ---- the amphitheatre ----
  const arena = markers.find(m => m.kind === 'arena'), fights = [], fans = [];
  if (arena) {
    const pairs = [['murmillo', 'thraex'], ['retiarius', 'secutor'], ['thraex', 'secutor'], ['murmillo', 'retiarius']];
    pairs.forEach((p, i) => fights.push({ cx: arena.x + (i % 2 ? 1 : -1) * arena.a * .42, cz: arena.z + (i < 2 ? -1 : 1) * arena.b * .38, th: rnd() * 6, dir: rnd() < .5 ? 1 : -1, lunge: 0, who: 0, next: 1 + rnd() * 3, a: p[0], b: p[1], fa: mkFig(LOOKS[p[0]]), fb: mkFig(LOOKS[p[1]]), ref: mkFig(LOOKS.referee) }));
    const { A, B, ar } = arena;
    for (let k = 0; k < 0; k++) {                                         // the fans are real citizens now (citizens.js)
      const f = ar + .06 + k * (1 - ar - .08) / 8 + .012, n = Math.floor(2 * Math.PI * Math.sqrt((A * A + B * B) / 2) * f / .8);
      for (let i = 0; i < n; i++) {
        if (rnd() < .3) continue;
        const t = i / n * Math.PI * 2, x = arena.x + Math.cos(t) * A * f, z = arena.z + Math.sin(t) * B * f;
        fans.push({ x, z, y: arena.y - .3 + 1.6 + k * 1.6, ry: Math.atan2(arena.x - x, arena.z - z), f: mkFig(LOOKS.citizen), ph: rnd() * 6 });
      }
    }
  }
  let roar = 0;

  // ---- initial garrison so the grounds are busy from the start ----
  for (const t of ['legionaries', 'archers', 'ala', 'scorpio', 'hoplites', 'spartans', 'peltasts', 'companions']) spawn(t, true);
  launchShip(true);

  function updateUnit(u, dt, time) {
    const def = u.def, m = u.slot.m;
    u.t += dt;
    if (u.state === 'leave') { if (walk(u, u.target.x, u.target.z, 1.8, dt)) { remove(u); } return 'walk'; }
    if (u.state === 'march') {
      const dest = def.slot === 'track' ? { x: m.x + m.a, z: m.z } : m;
      if (walk(u, dest.x, dest.z, 1.8, dt)) { u.state = 'drill'; u.t = 0; u.theta = 0; changed(); }
      return 'walk';
    }
    const [fx, fz] = fwd(m.ry);
    switch (def.drill) {
      case 'march': case 'pila': case 'phalanx': case 'pike': {
        const half = m.len / 2, period = m.len / 1.1 * 2 + 8, c = u.t % period, legT = m.len / 1.1;
        let s, face = m.ry, stance = 'walk';
        if (c < legT) { s = -half + c * 1.1; u.adv = true; }
        else if (c < legT + 4) { s = half; u.adv = true; stance = 'halt'; if (def.drill === 'pila' && !u.thrown && c > legT + 1) { u.thrown = true; volley(u, 'bolt', 22, 3, 1.6, r => r < 2); } }
        else if (c < legT * 2 + 4) { s = half - (c - legT - 4) * 1.1; face = m.ry + Math.PI; u.adv = false; u.thrown = false; }
        else { s = -half; stance = 'halt'; }
        u.x = m.x + fx * s; u.z = m.z + fz * s; u.ry = turn(u.ry, face, dt * 4);
        return stance;
      }
      case 'archery': case 'sling': case 'javelin': {
        u.ry = turn(u.ry, m.ry, dt * 3);
        if (def.drill === 'javelin') {
          const c = u.t % 10; let s = 0;
          if (c < 3) s = c * 3.5; else if (c < 4.5) { s = 10.5; if (!u.thrown && c > 3.6) { u.thrown = true; volley(u, 'bolt', m.dist - 10, 4, 1.5); } } else if (c < 8) { s = 10.5 - (c - 4.5) * 3; } else { s = 0; u.thrown = false; }
          u.x = m.x + fx * s; u.z = m.z + fz * s;
          return c < 3 || (c > 4.5 && c < 8) ? 'run' : 'halt';
        }
        u.x = m.x; u.z = m.z;
        const per = def.drill === 'archery' ? 5 : 4, c = u.t % per;
        if (c < dt * 1.5 && u.t > 1) volley(u, def.drill === 'archery' ? 'bolt' : 'stone', m.dist, def.drill === 'archery' ? m.dist * .2 : m.dist * .07, def.drill === 'archery' ? 2.2 : 1.4);
        u.windup = c > per - 1.2 ? (time * 16) : 0;
        return 'halt';
      }
      case 'ride': {
        u.theta = (u.theta ?? 0) + dt * 6 / ((m.a + m.b) / 2);
        return 'ride';
      }
      case 'battery': {
        u.x = m.x; u.z = m.z; u.ry = m.ry;
        u.machines.forEach((mc, i) => {
          const [px, pz] = [m.x - fz * mc.dz, m.z + fx * mc.dz];
          mc.g.position.set(px, ground(px, pz), pz); mc.g.rotation.y = m.ry;
          const c = (u.t + i * 1.3) % 4.5;
          if (c < dt * 1.5 && u.t > 1) fire(px + fx * 1.2, ground(px, pz) + 1.25, pz + fz * 1.2, m.x + fx * m.dist - fz * mc.dz, m.z + fz * m.dist + fx * mc.dz, 'bolt', 2, 1.4);
        });
        return 'halt';
      }
    }
  }
  // throw or shoot from every man (or ranks passing `who`) toward the range in front
  function volley(u, kind, dist, peak, T, who) {
    const [fx, fz] = fwd(u.ry), cs = Math.cos(u.ry), sn = Math.sin(u.ry);
    for (const n of u.men) {
      if (who && !who(n.r)) continue;
      const x = u.x + n.ox * cs + n.oz * sn, z = u.z - n.ox * sn + n.oz * cs;
      fire(x + fx * .5, ground(x, z) + 1.5, z + fz * .5, x + fx * dist + (rnd() - .5) * 3, z + fz * dist + (rnd() - .5) * 3, kind, peak, T * (.9 + rnd() * .2));
    }
  }

  function drawUnit(u, stance, time) {
    const def = u.def, L = u.L;
    if (def.slot === 'battery') {
      const m = u.slot.m, [fx, fz] = fwd(m.ry);
      u.men.forEach(n => {
        const mc = u.machines[(n.i / def.crew) | 0], j = n.i % def.crew, px = mc.g.position.x, pz = mc.g.position.z;
        const ox = [-.9, .9, 0][j], oz = [.2, .2, -1.4][j], x = px + ox * Math.cos(m.ry) + oz * fx, z = pz - ox * Math.sin(m.ry) + oz * fz;
        drawMan(F, L, n.f, x, ground(x, z), z, m.ry, { spear: 'none' });
      });
      return;
    }
    if (stance === 'ride' && u.state === 'drill') {
      const m = u.slot.m, R = (m.a + m.b) / 2;
      u.men.forEach((n, i) => {
        const th = u.theta + u.k * 2.1 - ((i / 2) | 0) * 3.4 / R, lat = (i % 2 ? 1 : -1) * 1.1;
        const tx = -m.a * Math.sin(th), tz = m.b * Math.cos(th), tl = Math.hypot(tx, tz), nx = tz / tl, nz = -tx / tl;
        const x = m.x + m.a * Math.cos(th) + nx * lat, z = m.z + m.b * Math.sin(th) + nz * lat, ry = Math.atan2(tx, tz), y = ground(x, z), ph = time * 9 + n.ph;
        drawHorse(F, n.f.horse, x, y + Math.abs(Math.sin(ph)) * .12, z, ry, ph, true);
        drawMan(F, L, n.f, x, y + Math.abs(Math.sin(ph)) * .12, z, ry, { mounted: true });
      });
      return;
    }
    const cs = Math.cos(u.ry), sn = Math.sin(u.ry), moving = stance !== 'halt';
    for (const n of u.men) {
      const x = u.x + n.ox * cs + n.oz * sn, z = u.z - n.ox * sn + n.oz * cs, y = ground(x, z), ph = time * (stance === 'run' ? 11 : 7) + n.ph;
      if (def.mounted) { drawHorse(F, n.f.horse, x, y, z, u.ry, ph, moving); drawMan(F, L, n.f, x, y, z, u.ry, { mounted: true }); continue; }
      let spear = 'up';
      if ((def.drill === 'phalanx' || def.drill === 'pike') && u.adv && u.state === 'drill') spear = n.r < (def.drill === 'pike' ? 5 : 2) ? 'level' : def.drill === 'pike' ? 'half' : 'up';
      drawMan(F, L, n.f, x, y, z, u.ry, { spear, bob: moving ? Math.abs(Math.sin(ph)) * .06 : 0, sling: u.windup || 0 });
    }
  }

  function updateShip(s, dt, time) {
    if (s.state === 'launch' || s.state === 'leave') {
      const path = s.state === 'leave' ? [...s.path].reverse() : s.path, tgt = path[Math.min(s.leg, path.length - 1)];
      const dx = tgt[0] - s.x, dz = tgt[1] - s.z, d = Math.hypot(dx, dz), v = 4.5 * dt;
      if (d < 2) { s.leg++; if (s.leg >= path.length) { if (s.state === 'leave') return remove(s); s.state = 'patrol'; s.phi = Math.atan2(s.z - I.z, s.x - I.x); changed(); } }
      else { s.x += dx / d * Math.min(v, d); s.z += dz / d * Math.min(v, d); s.ry = turn(s.ry, Math.atan2(-dz, dx), dt * 1.5); }
    } else {
      s.phi += dt * 5 / orbit; s.x = I.x + Math.cos(s.phi) * orbit; s.z = I.z + Math.sin(s.phi) * orbit;
      s.ry = turn(s.ry, Math.atan2(-Math.cos(s.phi), -Math.sin(s.phi)), dt * 2);
      if (s.wantHome) { s.state = 'leave'; s.leg = 0; s.path[s.path.length - 1] = [s.x, s.z]; }
    }
    s.g.position.set(s.x, Math.sin(time * .9 + s.ph) * .15, s.z); s.g.rotation.y = s.ry;
    const O = s.g.userData.oars, cs = Math.cos(s.ry), sn = Math.sin(s.ry), stroke = time * 2.6 + s.ph;
    for (let b = 0; b < 3; b++) for (const sd of [-1, 1]) for (let i = 0; i < 25; i++) {
      const lx = -O.L / 2 + i * O.L / 24, lz = sd * (O.Wd / 2 + .15 + b * .3), ly = O.H - 1.9 + b * .45;
      F.put('oar', WOOD, s.x, s.g.position.y, s.z, s.ry, lx, ly, lz, .07, .07, 3.6 + b * .6, .5 - b * .05, 0, (sd > 0 ? 0 : Math.PI) + Math.sin(stroke) * .3 * sd);
    }
  }

  return {
    queue, units,
    onChange(f) { listeners.push(f); },
    train(type, exp = 0) {
      const def = UNITS[type], q = queue[def.faction];
      if (q.length >= 5) return false;
      q.push({ type, t: 0, time: def.time, exp }); changed(); return true;
    },
    dismiss(id) { const u = units.find(u => u.id === id); if (!u) return; if (u.def.ship) { u.wantHome = true; if (u.state === 'launch') { u.state = 'leave'; u.leg = 0; } changed(); } else dismiss(id); },
    where(id) { const u = units.find(u => u.id === id); return u && { x: u.x, z: u.z }; },
    status(u) { return u.state === 'march' ? 'Marching to the field' : u.state === 'leave' ? (u.def.ship ? 'Returning to harbour' : 'Marching off') : u.state === 'launch' ? 'Rowing out' : u.state === 'patrol' ? 'On patrol' : 'Drilling'; },
    update(dt, time) {
      for (const f of Object.keys(queue)) { const q = queue[f]; if (!q.length) continue; q[0].t += dt; if (q[0].t >= q[0].time) { const it = q.shift(); const u = spawn(it.type); if (u) u.exp = it.exp || 0; changed(); } }
      F.begin();
      for (const u of [...units]) { if (u.def.ship) { updateShip(u, dt, time); continue; } const st = updateUnit(u, dt, time); if (units.includes(u) && nearView(u.x, 0, u.z, RING.people + 80)) drawUnit(u, st, time); }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.t += dt / s.T;
        if (s.t > 1 + (s.kind === 'bolt' ? 2.5 / s.T : 0)) { shots.splice(i, 1); continue; }
        const t = Math.min(1, s.t), x = s.x0 + (s.x1 - s.x0) * t, z = s.z0 + (s.z1 - s.z0) * t, y = s.y0 + (s.y1 - s.y0) * t + s.peak * 4 * t * (1 - t);
        if (s.kind === 'stone') { if (s.t < 1) F.put('stone', 0x8a8a8a, x, y, z, 0, 0, 0, 0, 1, 1, 1); continue; }
        const vh = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), vy = (s.y1 - s.y0) + s.peak * 4 * (1 - 2 * t);
        F.put('bolt', 0x5a4530, x, y, z, Math.atan2(s.x1 - s.x0, s.z1 - s.z0), 0, 0, 0, 1, 1, .95, -Math.atan2(vy, vh));
      }
      if (arena) {
        let hits = 0;
        for (const fg of fights) {
          fg.th += dt * .5 * fg.dir; fg.next -= dt;
          if (fg.next < 0 && fg.lunge <= 0) { fg.lunge = 1; fg.who = rnd() < .5 ? 0 : 1; fg.next = 1.5 + rnd() * 3; if (rnd() < .3) fg.dir *= -1; hits++; }
          fg.lunge = Math.max(0, fg.lunge - dt * 1.6);
          const k = Math.sin(fg.lunge * Math.PI), d = 1.7 - k * .8, ca = Math.cos(fg.th), sa = Math.sin(fg.th), y = arena.y;
          const ax = fg.cx + ca * d / 2 * (fg.who ? 1 : 1 - k * .4), az = fg.cz + sa * d / 2, bx = fg.cx - ca * d / 2, bz = fg.cz - sa * d / 2 * (fg.who ? 1 - k * .4 : 1);
          drawMan(F, LOOKS[fg.a], fg.fa, ax, y, az, Math.atan2(bx - ax, bz - az), { swing: fg.who === 0 ? -k * 1.6 + .3 : .3, bob: Math.abs(Math.sin(time * 6 + fg.th)) * .05, spear: 'up' });
          drawMan(F, LOOKS[fg.b], fg.fb, bx, y, bz, Math.atan2(ax - bx, az - bz), { swing: fg.who === 1 ? -k * 1.6 + .3 : .3, bob: Math.abs(Math.sin(time * 6 + fg.th + 1)) * .05, spear: fg.who === 1 && k > .2 ? 'level' : 'up' });
          drawMan(F, LOOKS.referee, fg.ref, fg.cx - sa * 3, y, fg.cz + ca * 3, Math.atan2(sa * 3, -ca * 3), {});
        }
        roar = Math.min(1, roar * Math.exp(-dt * .8) + hits * .35);
        for (const f of fans) drawMan(F, LOOKS.citizen, f.f, f.x, f.y, f.z, f.ry, { bob: Math.max(0, Math.sin(time * 9 + f.ph)) * (.03 + roar * .14) });
      }
      F.end();
    },
  };
}
