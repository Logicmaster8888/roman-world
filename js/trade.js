// trade.js: the economy you can see.
//   piles   every place stacks what it makes (and what it keeps to sell) by its door: sacks, crates, amphorae, ingots, logs
//   hauls   when a place sells, a porter (short trips) or a muleteer with a pack mule (long trips) carries the load
//           along the roads to the place that buys it: ore to the smelter, grain to the baker, grapes to the press,
//           everything else to the nearest market. Horses and mules from the stud farm are led to the horse market.
//   riders  whoever buys a horse or a mule at the horse market rides it home.
// society.js fires S.onSell(L, k, qty) and S.onRide(p, L, k); citizens.js gives the road graph and the doors.
import { rnd, pick } from './kit.js';
import { Figures, drawMan, drawHorse, mkFig } from './army.js';
import { LK, turn } from './workers.js';

const WOOD = 0x8a6a48, CRATE = 0x9a7a52;
// how each good looks when it is stacked or carried: shape and colour
const SHAPE = {
  amph: ['wine', 'oil', 'garum', 'honey', 'olives', 'water', 'perfume', 'potions'],
  sack: ['grain', 'barley', 'corn', 'rice', 'salt', 'charcoal', 'wool', 'incense'],
  crate: ['bread', 'fruit', 'veg', 'grapes', 'eggs', 'cheese', 'fish', 'meat', 'herbs', 'meal', 'garlands', 'votives', 'charms', 'wax', 'shoes', 'crystals'],
  logs: ['timber'],
  block: ['marble', 'tiles', 'building', 'statues'],
  ore: ['ironOre', 'copperOre', 'silverOre', 'goldOre'],
  ingot: ['iron', 'bronze', 'bronzeware', 'tools', 'weapons', 'shields', 'armour', 'helmets', 'lavaBlades', 'jewellery', 'signets'],
  jar: ['pottery', 'vases', 'glass'],
  bolt: ['cloth', 'purple', 'clothes', 'leather', 'hides', 'rope', 'papyrus', 'scrolls', 'paintings', 'tack'],
};
const SHAPE_OF = {}; for (const [s, ks] of Object.entries(SHAPE)) for (const k of ks) SHAPE_OF[k] = s;
const COLOR = {
  wine: 0x8a3a2a, oil: 0xc8a050, garum: 0xa0603a, honey: 0xd8a030, olives: 0x6a7a3a, water: 0xb8643a, perfume: 0xd8c8e0, potions: 0x6a4a8a,
  grain: 0xe0cf98, barley: 0xd8c488, corn: 0xe8c060, rice: 0xf0ead8, salt: 0xf4f2ec, charcoal: 0x2a2622, wool: 0xeee8da, incense: 0xd8b890,
  bread: 0xc8904a, fruit: 0xd8782a, veg: 0x6a9a3a, grapes: 0x5a2a5a, eggs: 0xf0e8d8, cheese: 0xe8d070, fish: 0x9ab0b8, meat: 0xa84a3a, herbs: 0x5a8a4a,
  meal: 0xb8743a, garlands: 0xd86a8a, votives: 0xc8a878, charms: 0xd8b040, wax: 0xe8d8a0, shoes: 0x7a5432, crystals: 0x9ad8e8,
  timber: 0x8a6a48, marble: 0xeeeae0, tiles: 0xb8643a, building: 0xc8c0b0, statues: 0xe8e4dc,
  ironOre: 0x7a4a32, copperOre: 0x4a8a6a, silverOre: 0x9a9aa8, goldOre: 0xc8a040,
  iron: 0x6a6a70, bronze: 0xb08040, bronzeware: 0xc89050, tools: 0x6a6a70, weapons: 0x8a8a92, shields: 0xa3322a, armour: 0x9a9aa2, helmets: 0xb08040, lavaBlades: 0xd8502a, jewellery: 0xe0b040, signets: 0xe0b040,
  pottery: 0xb8643a, vases: 0x2a2420, glass: 0x8ad0d0,
  cloth: 0xe9dfc7, purple: 0x6a1a4a, clothes: 0xd8c8a0, leather: 0x7a5432, hides: 0x9a7a5a, rope: 0xb59b5d, papyrus: 0xe8dcb0, scrolls: 0xe8dcb0, paintings: 0x6a8aa8, tack: 0x5a3a22,
};
export const goodColor = k => COLOR[k] ?? 0xb59b5d;

// one load, drawn in the frame of whoever carries it (ox, oy, oz), s = scale
function load(F, k, x, y, z, ry, ox, oy, oz, s = 1) {
  const c = goodColor(k);
  switch (SHAPE_OF[k] || 'crate') {
    case 'amph': F.put('head', c, x, y, z, ry, ox, oy + .3 * s, oz, 1.5 * s, 2.6 * s, 1.5 * s); F.put('pole', c, x, y, z, ry, ox, oy + .6 * s, oz, 2.4 * s, .22 * s, 2.4 * s); break;
    case 'sack': F.put('head', c, x, y, z, ry, ox, oy + .2 * s, oz, 2 * s, 1.5 * s, 1.7 * s); break;
    case 'logs': for (const d of [-.12, .12]) F.put('pole', c, x, y, z, ry, ox + d * s, oy + .12 * s, oz - .9 * s, 6 * s, 1.8 * s, 6 * s, Math.PI / 2); break;
    case 'block': F.put('box', c, x, y, z, ry, ox, oy, oz, .5 * s, .4 * s, .45 * s); break;
    case 'ore': F.put('box', WOOD, x, y, z, ry, ox, oy, oz, .55 * s, .22 * s, .45 * s); F.put('head', c, x, y, z, ry, ox, oy + .2 * s, oz, 1.6 * s, .8 * s, 1.4 * s); break;
    case 'ingot': for (let i = 0; i < 2; i++) F.put('box', c, x, y, z, ry, ox, oy + i * .1 * s, oz, .42 * s, .09 * s, .2 * s, 0, 0, i * 1.57); break;
    case 'jar': for (const d of [-.13, .13]) F.put('head', c, x, y, z, ry, ox + d * s, oy + .15 * s, oz, 1 * s, 1.4 * s, 1 * s); break;
    case 'bolt': F.put('disc', c, x, y, z, ry, ox, oy + .14 * s, oz, .15 * s, .15 * s, .55 * s, 0, 0, Math.PI / 2); break;
    default: F.put('box', CRATE, x, y, z, ry, ox, oy, oz, .55 * s, .3 * s, .45 * s); F.put('box', c, x, y, z, ry, ox, oy + .3 * s, oz, .5 * s, .1 * s, .4 * s);
  }
}

export function createTrade(scene, W, ground, citizens) {
  const S = citizens.S, F = new Figures(scene, 1400), nodes = citizens.nodes, route = citizens.route;
  const hauls = [], riders = [];
  const nearNode = (x, z) => { let bi = -1, bd = 1e9; for (let i = 0; i < nodes.length; i++) { const d = Math.hypot(nodes[i][0] - x, nodes[i][1] - z); if (d < bd) { bd = d; bi = i; } } return bi; };   // off the roads, they cut across country to the nearest one, as the townsfolk do
  function pathBetween(A, B) {                                          // door to door along the roads
    const a = nearNode(A[0], A[1]), b = nearNode(B[0], B[1]), pts = [[A[0], A[1]]];
    if (a >= 0 && b >= 0 && a !== b) { const r = route(a, b); if (!r) return null; for (const n of r) pts.push(nodes[n]); }
    else if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 160) return null;
    pts.push([B[0], B[1]]);
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, len, L: len[len.length - 1] };
  }
  const posAt = (P, d) => {
    let i = 1; while (i < P.len.length - 1 && P.len[i] < d) i++;
    const t = (d - P.len[i - 1]) / ((P.len[i] - P.len[i - 1]) || 1), [ax, az] = P.pts[i - 1], [bx, bz] = P.pts[i];
    return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az)];
  };
  // who buys a good from this place: a workshop that needs it, else the nearest market (the horse market for horses and mules)
  function buyerOf(L, k) {
    let best = null, bd = 900;
    const wants = q => q !== L && q.island === L.island && !q.closed && q.door && (q.in?.[k] || q.uses?.[k] || ((k === 'horses' || k === 'mules') && q.retail?.includes(k)));
    for (const q of S.places) if (wants(q)) { const d = Math.hypot(q.x - L.x, q.z - L.z); if (d < bd) { bd = d; best = q; } }
    if (best || k === 'horses' || k === 'mules') return best;
    for (const q of S.places) if (q.market && !q.black && q !== L && q.island === L.island && q.door) { const d = Math.hypot(q.x - L.x, q.z - L.z) * .9; if (d < bd + 300) { bd = d - 300; best = q; } }
    return best;
  }
  let focus = { x: 0, z: 0 }, clock = 0;
  const LOOKS = [LK.worker, LK.farmer || LK.worker], porterLook = () => pick(LOOKS);
  S.onSell = (L, k, qty) => {
    if (!L.door || qty < .5 || hauls.length >= 70 || S.GOODS?.[k]?.svc) return;
    if (Math.hypot(L.x - focus.x, L.z - focus.z) > 520) return;          // only near where you are looking
    L._haul = L._haul || {}; if (clock - (L._haul[k] || -1e9) < 30) return; L._haul[k] = clock;
    const B = buyerOf(L, k); if (!B) return;
    const P = pathBetween(L.door, B.door); if (!P || P.L < 8) return;
    const animal = k === 'horses' || k === 'mules', mule = !animal && P.L > 260, L0 = porterLook();
    hauls.push({ k, P, d: 0, ry: 0, ph: rnd() * 6, from: L, to: B, n: Math.max(1, Math.round(qty)), animal, mule, L: animal ? LK.groom || L0 : L0, f: mkFig(animal ? (LK.groom || L0) : L0), coat: pick([0x6a4a32, 0x8a6a48, 0x4a3a2a, 0x7a6a5a]), sp: animal || mule ? 1.6 : 1.35 });
  };
  S.onRide = (p, L, k) => {
    if (riders.length >= 20 || !L.door) return;
    const H = p.hh.home; if (!H?.door) return;
    const P = pathBetween(L.door, H.door); if (!P) return;
    const f = mkFig(LK.worker); f.tunic = p.color ?? f.tunic; f.skin = p.skin ?? f.skin;
    p.ride = true; riders.push({ p, k, P, d: 0, ry: 0, ph: rnd() * 6, f, coat: k === 'mules' ? 0x7a6a5a : pick([0x5a3a22, 0x8a5a32, 0x2a2420, 0xb89a6a, 0x6a4a32]) });
  };

  // piles by the doors: rebuilt once a second for the places near the camera
  let piles = [], pileT = 0;
  function rebuildPiles() {
    piles = [];
    for (const L of S.places) {
      if (!L.door || L.closed || Math.hypot(L.x - focus.x, L.z - focus.z) > 280) continue;
      const I = S.islands[L.island], keys = [...new Set([...Object.keys(L.out || {}), ...(L.retail || []), ...(L.market ? L.sells : [])])].filter(k => !S.GOODS?.[k]?.animal && !S.GOODS?.[k]?.svc && k !== 'meal');
      if (!keys.length) continue;
      const [dx, dz, fx = dx + 1, fz = dz] = L.door, ux = fx - dx, uz = fz - dz, ul = Math.hypot(ux, uz) || 1, ix = ux / ul, iz = uz / ul;   // ix,iz: toward the wall
      const wx = dx + ix * Math.max(0, ul - .9), wz = dz + iz * Math.max(0, ul - .9), ry = Math.atan2(ix, iz);
      keys.slice(0, L.market ? 8 : 4).forEach((k, j) => {
        const st = L.market ? (I.stock[k] || 0) / 6 : (L.stock?.[k] || 0) + (L.made?.[k] ? 1 : 0);
        const n = st <= .05 ? 0 : Math.min(4, 1 + Math.floor(Math.log2(1 + st)));
        const side = (j % 2 ? -1 : 1) * (1.6 + Math.floor(j / 2) * 1.1);
        for (let i = 0; i < n; i++) piles.push({ k, x: wx - iz * side, z: wz + ix * side, ry, oy: Math.floor(i / 2) * .42, ox: (i % 2) * .62 - .31 });
      });
    }
  }

  function update(dt, time, fc) {
    focus = fc; clock += dt;
    const sdt = dt * (S.speed || 0);
    F.begin();
    if ((pileT -= dt) <= 0) { pileT = 1; rebuildPiles(); }
    for (const q of piles) load(F, q.k, q.x, ground(q.x, q.z), q.z, q.ry, q.ox, q.oy, 0, 1);
    for (let i = hauls.length - 1; i >= 0; i--) {
      const h = hauls[i]; h.d += h.sp * sdt; if (h.d >= h.P.L) { hauls.splice(i, 1); continue; }
      const [x, z, a] = posAt(h.P, h.d); h.ry = turn(h.ry, a, dt * 6); h.ph += sdt * 7;
      if (Math.hypot(x - focus.x, z - focus.z) > 600) continue;
      const y = ground(x, z), bob = Math.abs(Math.sin(h.ph)) * .05, cs = Math.cos(h.ry), sn = Math.sin(h.ry);
      if (h.animal || h.mule) {                                         // a groom or muleteer walks at the beast's head
        const mx = x + cs * 1.1, mz = z - sn * 1.1;
        drawHorse(F, h.animal ? h.coat : 0x7a6a5a, x, y, z, h.ry, h.ph, true);
        if (h.mule) for (const s of [-1, 1]) load(F, h.k, x, y, z, h.ry, s * .42, .95, -.1, .8);
        drawMan(F, h.L, h.f, mx + sn * .9, ground(mx, mz), mz + cs * .9, h.ry, { bob, spear: 'none' });
      } else {
        drawMan(F, h.L, h.f, x, y, z, h.ry, { bob, spear: 'none' });
        load(F, h.k, x, y + bob, z, h.ry, 0, 1.52, 0, .8);                 // on the head or the shoulder, as porters did
      }
    }
    for (let i = riders.length - 1; i >= 0; i--) {
      const r = riders[i]; r.d += 2.6 * sdt;
      if (r.d >= r.P.L) { const p = r.p, H = p.hh.home; p.ride = false; p.path = null; p.x = H.door[0]; p.z = H.door[1]; p.inside = H; p.plan = 'home'; p.leave = 0; riders.splice(i, 1); continue; }
      const [x, z, a] = posAt(r.P, r.d); r.ry = turn(r.ry, a, dt * 6); r.ph += sdt * 9;
      if (Math.hypot(x - focus.x, z - focus.z) > 600) continue;
      const y = ground(x, z) + Math.abs(Math.sin(r.ph)) * .08;
      drawHorse(F, r.coat, x, y, z, r.ry, r.ph, true); drawMan(F, LK.worker, r.f, x, y, z, r.ry, { mounted: true, spear: 'none' });
    }
    F.end();
  }
  const describe = () => ({ hauls: hauls.length, riders: riders.length, piles: piles.length, loads: hauls.slice(0, 5).map(h => `${h.k} ${h.from.title} → ${h.to.title}`) });
  return { update, describe, hauls, riders, pos: h => posAt(h.P, h.d) };
}
