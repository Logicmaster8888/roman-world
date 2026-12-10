// stats.js: the numbers behind every fight, every item rank and every unit. Pure data and maths, no drawing.
//
// Every fighter (citizen, soldier, gladiator, pirate, beast, unit) has a stat line:
//   atk   melee attack                       chg   charge bonus, added on the first clash only
//   arm   armour, from every side; halved against armour-piercing (ap) blows
//   def   defence skill: parrying and dodging. Melee only, no use against missiles
//   shd   shield: full from the front and the weapon side, half on the shield side, none from behind
//   hits  blows it takes to bring them down (1 for most people, 2 for champions, many for monsters)
//   mor   morale: it drops with wounds, flanking and terror; at zero the fighter breaks and runs
//   heat  how fast heat and heavy kit tire them (-2 hardy, +5 wilts)
//   ground  attack bonus or penalty on scrub, sand, forest, snow and at sea
//   miss, ammo  missile attack and shots; ap armour-piercing; style decides lethality; arch decides counters
// The numbers are our own, on a 0 to 30 scale.

// ---------- nine ranks for anything that can be improved ----------
export const RANKS = ['Common I', 'Common II', 'Common III', 'Uncommon I', 'Uncommon II', 'Uncommon III', 'Rare I', 'Rare II', 'Rare III'];
export const TIER_NAMES = ['Common', 'Uncommon', 'Rare'];
export const POWER = [1, 1.25, 1.55, 1.95, 2.45, 3.05, 3.8, 4.7, 5.85];        // what a rank is worth in power
export const COSTM = [1, 1.2, 1.45, 2.1, 2.7, 3.45, 5, 6.8, 9.5];               // and in price
export const BONUS = [0, 1, 2, 3, 5, 7, 9, 11, 14];                             // stat points an item gains at each rank
export const MAXRANK = 8;
export const tierOf = r => Math.floor((r || 0) / 3);
export const rankName = r => RANKS[Math.max(0, Math.min(MAXRANK, r || 0))];
export const OUTPUT = r => 1 + (POWER[r || 0] - 1) * .4;                        // output of a building, hold of a ship
export const TOOL = r => 1 + (POWER[r || 0] - 1) * .25;                          // what better tools do for a worker
export const UPKEEP = .01;                                                       // share of value spent on upkeep each day
// price elasticity by tier: staples move slowly, luxuries spike
export const ELASTIC = [.35, .55, .8];

// ---------- fighting styles: how often a blow lands to kill ----------
export const STYLES = {
  dagger: { name: 'short blade, quick thrusts', leth: .56 },
  blade: { name: 'sword', leth: .5 },
  spear: { name: 'spear', leth: .46 },
  heavy: { name: 'heavy two-handed blows', leth: .42 },
  frenzy: { name: 'frenzied, wide swings', leth: .38 },
  brawl: { name: 'bare hands', leth: .2 },
  bite: { name: 'teeth and claws', leth: .5 },
};

// ---------- archetypes and the counter table: attack bonus by facing (front, flank) ----------
// ++ = +4, + = +2, = 0, - = -2, -- = -4
export const ARCH = { spear: 'Spears and phalanx', sword: 'Swords and legion', shock: 'Axes and shock troops', cavalry: 'Shock cavalry', ranged: 'Archers and skirmishers', beast: 'Beasts and chariots' };
const C = (f, k = f) => [f, k];
export const COUNTER = {
  spear: { spear: C(0), sword: C(2, -4), shock: C(2), cavalry: C(4, 0), ranged: C(-4), beast: C(4, 0) },
  sword: { spear: C(-2, 4), sword: C(0), shock: C(-2), cavalry: C(0, 2), ranged: C(2), beast: C(-2) },
  shock: { spear: C(-2), sword: C(4), shock: C(0), cavalry: C(-4), ranged: C(-2), beast: C(-2) },
  cavalry: { spear: C(-4, 4), sword: C(2, 4), shock: C(4), cavalry: C(0), ranged: C(4), beast: C(-2) },
  ranged: { spear: C(4), sword: C(-2), shock: C(4), cavalry: C(-4), ranged: C(0), beast: C(2) },
  beast: { spear: C(-4, 2), sword: C(4), shock: C(2), cavalry: C(4, 0), ranged: C(-2), beast: C(0) },
};
// how much shield and defence skill still count from each side (armour always counts in full)
export const FACING = {
  front: { shd: 1, def: 1, missShd: 1 },
  right: { shd: 1, def: .8, missShd: 1 },
  left: { shd: .5, def: .67, missShd: .5 },
  rear: { shd: .25, def: .5, missShd: 0 },
};
export const GROUNDS = ['scrub', 'sand', 'forest', 'snow', 'sea'];
export const DIFFICULTY = { easy: .7, medium: 1, hard: 1.5, 'very hard': 2 };   // multiplies how hard threats hit

// ---------- items: weapons, armour, shields. A rank adds BONUS to the item's main stat ----------
const Wp = (atk, style, arch, more = {}) => ({ slot: 'weapon', atk, style, arch, ...more });
export const ITEM = {
  fists: Wp(0, 'brawl', 'sword', { dmg: .5, name: 'bare fists' }),
  'wooden sword (rudis)': Wp(1, 'blade', 'sword', { dmg: .5 }),
  club: Wp(2, 'heavy', 'shock', { dmg: .8 }),
  'pugio (dagger)': Wp(3, 'dagger', 'sword'),
  sling: Wp(0, 'brawl', 'ranged', { miss: 5, ammo: 20 }),
  'bow and arrows': Wp(0, 'brawl', 'ranged', { miss: 7, ammo: 30 }),
  javelins: Wp(2, 'spear', 'ranged', { miss: 6, ammo: 4 }),
  harpoon: Wp(4, 'spear', 'spear', { miss: 6, ammo: 2, ap: true }),
  'trident and net': Wp(5, 'spear', 'spear', { def: 2 }),
  pilum: Wp(0, 'spear', 'sword', { miss: 9, ammo: 2, ap: true }),
  'sica (curved sword)': Wp(6, 'blade', 'sword'),
  xiphos: Wp(5, 'dagger', 'sword'),
  'dory (spear)': Wp(5, 'spear', 'spear'),
  axe: Wp(6, 'heavy', 'shock', { ap: true }),
  gladius: Wp(6, 'dagger', 'sword'),
  'spatha (cavalry sword)': Wp(7, 'blade', 'sword', { chg: 2 }),
  'xyston (lance)': Wp(7, 'spear', 'cavalry', { chg: 6 }),
  'sarissa (pike)': Wp(6, 'spear', 'spear', { def: 2 }),
  'labrys (double axe)': Wp(9, 'heavy', 'shock', { ap: true, dmg: 1.5 }),
  'ketos-tooth spear': Wp(9, 'spear', 'spear', { ap: true }),
  'lava-forged blade': Wp(11, 'blade', 'sword', { ap: true, dmg: 1.5 }),
  'serpent-fang dagger': Wp(8, 'dagger', 'sword', { ap: true }),
  // what beasts fight with
  'horns of the Minotaur': Wp(14, 'heavy', 'beast', { chg: 8, ap: true, dmg: 1.5, beast: true }),
  'jaws of the sea monster': Wp(16, 'bite', 'beast', { ap: true, dmg: 2, beast: true }),
  'wolf\'s jaws': Wp(4, 'bite', 'beast', { chg: 2, beast: true }),
  'boar\'s tusks': Wp(5, 'heavy', 'beast', { chg: 6, beast: true }),
  'bull\'s horns': Wp(7, 'heavy', 'beast', { chg: 10, beast: true }),
  'shark\'s teeth': Wp(8, 'bite', 'beast', { chg: 4, beast: true }),
  'whale\'s flukes': Wp(6, 'heavy', 'beast', { chg: 12, dmg: 2, beast: true }),
  'six heads of Scylla': Wp(13, 'bite', 'beast', { attacks: 6, beast: true }),
  'coils of the sea serpent': Wp(12, 'heavy', 'beast', { chg: 4, ap: true, beast: true }),
  'trident of Triton': Wp(11, 'spear', 'spear', { beast: true }),
  'tusks and trunk': Wp(10, 'heavy', 'beast', { chg: 14, dmg: 1.5, beast: true }),
  'scythed wheels': Wp(4, 'heavy', 'beast', { chg: 16, dmg: 1.5, beast: true }),
  'war dog\'s jaws': Wp(5, 'bite', 'beast', { chg: 3, beast: true }),
  // body armour, helmets and limbs
  tunic: { slot: 'body', arm: 0 },
  'leather jerkin': { slot: 'body', arm: 2 },
  'linen cuirass (linothorax)': { slot: 'body', arm: 3 },
  'mail shirt': { slot: 'body', arm: 5 },
  'bronze cuirass': { slot: 'body', arm: 5 },
  'lorica (iron armour)': { slot: 'body', arm: 6 },
  'bronze helmet': { slot: 'head', arm: 2 },
  'iron helmet': { slot: 'head', arm: 2 },
  greaves: { slot: 'legs', arm: 1 },
  'arm guard (manica)': { slot: 'arm', arm: 1, def: 1 },
  // shields
  'small shield (parmula)': { slot: 'shield', shd: 2, def: 1 },
  'pelte (wicker shield)': { slot: 'shield', shd: 2 },
  'oval shield (clipeus)': { slot: 'shield', shd: 4 },
  'aspis (shield)': { slot: 'shield', shd: 4, def: 1 },
  'scutum (shield)': { slot: 'shield', shd: 5 },
};
export const isWeapon = it => ITEM[it]?.slot === 'weapon';
export const isArmour = it => !!ITEM[it] && ITEM[it].slot !== 'weapon';
// the main number an item improves when reworked to a higher rank
export const mainStat = it => { const d = ITEM[it]; if (!d) return null; return d.slot === 'weapon' ? (d.miss && !d.atk ? 'miss' : 'atk') : d.slot === 'shield' ? 'shd' : 'arm'; };
export const itemStats = (it, r = 0) => { const d = ITEM[it]; if (!d) return null; const k = mainStat(it), o = { ...d }; o[k] = (d[k] || 0) + BONUS[r || 0]; if (k === 'atk' && d.miss) o.miss = d.miss + BONUS[r || 0]; return o; };

// ---------- bodies: what training and work give a person before any kit ----------
export const BODY = {
  child: { name: 'child', atk: 0, def: 0, mor: 1, hits: 1, heat: 1 },
  elder: { name: 'elder', atk: 0, def: 1, mor: 2, hits: 1, heat: 2 },
  civilian: { name: 'townsperson', atk: 1, def: 1, mor: 3, hits: 1, heat: 1 },
  labourer: { name: 'labourer', atk: 2, def: 1, mor: 4, hits: 1, heat: 0 },
  sailor: { name: 'sailor', atk: 2, def: 2, mor: 5, hits: 1, heat: 0, ground: { sea: 3 } },
  hunter: { name: 'hunter', atk: 4, def: 3, mor: 6, hits: 1, heat: 0, ground: { forest: 3, scrub: 2 } },
  guard: { name: 'trained guard', atk: 4, def: 4, mor: 7, hits: 1, heat: 1 },
  pirate: { name: 'pirate', atk: 5, def: 3, mor: 6, hits: 1, heat: 0, ground: { sea: 3, sand: 1 } },
  gladiator: { name: 'gladiator', atk: 6, def: 6, mor: 9, hits: 1, heat: 1, ground: { sand: 2 } },
  champion: { name: 'champion', atk: 7, def: 7, mor: 12, hits: 2, heat: 0, ground: { sand: 2 } },
};
// experience: a rank (chevron) for every few wins, worth +1 attack and +1 defence each, up to 9
export const XP_STEPS = [1, 3, 6, 10, 15, 21, 28, 36, 45];
export const xpRank = xp => { let r = 0; while (r < 9 && (xp || 0) >= XP_STEPS[r]) r++; return r; };

// ---------- creatures ----------
export const BEAST_STATS = {
  wolf: { atk: 0, def: 3, arm: 0, hits: 1, mor: 4, heat: -1, ground: { forest: 2, snow: 3 }, arch: 'beast' },
  boar: { atk: 0, def: 1, arm: 2, hits: 2, mor: 7, heat: 0, ground: { forest: 2 }, arch: 'beast' },
  bull: { atk: 0, def: 0, arm: 3, hits: 4, mor: 10, heat: 0, big: true, arch: 'beast' },
  minotaur: { atk: 0, def: 6, arm: 4, hits: 6, mor: 20, heat: 0, big: true, terror: true, arch: 'beast' },
  ketos: { atk: 0, def: 2, arm: 6, hits: 8, mor: 16, big: true, terror: true, sea: true, arch: 'beast' },
  shark: { atk: 0, def: 3, arm: 1, hits: 2, mor: 6, sea: true, arch: 'beast' },
  whale: { atk: 0, def: 0, arm: 3, hits: 10, mor: 5, big: true, sea: true, arch: 'beast' },
  scylla: { atk: 0, def: 8, arm: 5, hits: 8, mor: 20, big: true, terror: true, sea: true, arch: 'beast' },
  serpent: { atk: 0, def: 4, arm: 5, hits: 6, mor: 14, big: true, terror: true, sea: true, arch: 'beast' },
  triton: { atk: 0, def: 8, arm: 3, shd: 3, hits: 4, mor: 15, sea: true, arch: 'spear' },
  // war beasts that can serve with an army
  wardog: { atk: 0, def: 2, arm: 1, hits: 1, mor: 6, arch: 'beast' },
  elephant: { atk: 0, def: 2, arm: 6, hits: 12, mor: 9, big: true, terror: true, arch: 'beast' },
  chariot: { atk: 0, def: 1, arm: 4, hits: 4, mor: 8, big: true, arch: 'beast' },
};

// ---------- ships ----------
export const SHIP_CLASSES = {
  corbita: { name: 'Merchant ship (corbita)', hull: 20, ram: 0, marines: 0, crew: 20, speed: 4, hold: 1, cost: 200 },
  lembos: { name: 'Pirate ship (lembos)', hull: 15, ram: 4, marines: 40, crew: 50, speed: 9, hold: .3, cost: 120 },
  bireme: { name: 'Bireme', hull: 25, ram: 6, marines: 20, crew: 100, speed: 7, hold: .2, cost: 260 },
  trireme: { name: 'Trireme', hull: 30, ram: 9, marines: 30, crew: 170, speed: 8, hold: .1, cost: 400 },
  quinquereme: { name: 'Quinquereme', hull: 45, ram: 12, marines: 120, crew: 300, speed: 6, hold: .2, cost: 700 },
};
export const shipPower = (cls, rank = 0, extra = {}) => { const c = SHIP_CLASSES[cls] || SHIP_CLASSES.corbita; return Math.round((c.hull / 2 + (c.ram + (extra.ram ? 6 : 0)) * 2 + (c.marines + (extra.ram ? 20 : 0)) / 5 + c.speed) * POWER[rank || 0]); };

// ---------- what a stat line is worth in an auto-resolved fight: armour counts double ----------
export const power = (L, n = 1) => Math.round(n * (L.hits || 1) * ((L.atk || 0) + (L.miss || 0) / 2 + 2 * (L.arm || 0) + (L.def || 0) + (L.shd || 0) + (L.chg || 0) / 3));

// ---------- the kill roll ----------
// chance a blow takes one hit off: grows by 12% for every point of attack over defence
const K = .45;
export function killChance(att, tgt, o = {}) {
  const F = FACING[o.facing || 'front'], missile = !!o.missile;
  let atk = missile ? (att.miss || 0) : (att.atk || 0) + (o.charge ? (att.chg || 0) : 0);
  atk += (att.rank || 0) + (o.ground ? (att.ground?.[o.ground] ?? (o.ground === 'sea' && !att.sea ? -2 : 0)) : 0) - (att.tired || 0) + (att.sea && o.ground === 'sea' ? 3 : 0);
  if (!missile) atk += (COUNTER[att.arch || 'sword']?.[tgt.arch || 'sword']?.[o.facing === 'front' || !o.facing ? 0 : 1] || 0);
  const arm = (tgt.arm || 0) * ((missile ? att.missAp : att.ap) ? .5 : 1);
  const def = arm + (tgt.shd || 0) * (missile ? F.missShd : F.shd) + (missile ? 0 : ((tgt.def || 0) + (tgt.rank || 0) - (tgt.tired || 0)) * F.def);
  const leth = missile ? .5 : STYLES[att.style || 'brawl'].leth;
  return Math.max(.004, Math.min(.9, K * leth * Math.pow(1.12, atk - def) * (o.dlf || 1)));
}

// ---------- a fight between two sides (one against one, a pack against hunters, a squad against pirates) ----------
// Each fighter: { line, hp (0-100), name }. Options: ground, lethal (fight to the end) or not (yield below 25 health),
// charge ('a', 'b' or both), dlf (how hard side b hits, for threats), rnd (random source).
// Returns { winner: 'a'|'b', fallen: [fighters], routed: [fighters], rounds, notes }
export function battle(A, B, o = {}) {
  const r = o.rnd || Math.random, notes = new Set();
  const all = [...A.map(f => wrap(f, 'a')), ...B.map(f => wrap(f, 'b'))];
  function wrap(f, side) { const L = f.line; return { f, side, L, hp: f.hp ?? 100, mor: (L.mor || 3) + Math.floor((L.rank || 0) / 2), fat: 0, ammo: L.ammo || 0, out: null }; }
  const alive = s => all.filter(x => x.side === s && !x.out);
  // terror: monsters shake the nerve of all but the bravest
  for (const s of ['a', 'b']) if (alive(s === 'a' ? 'b' : 'a').some(x => x.L.terror)) for (const x of alive(s)) if (x.L.mor < 12) { x.mor -= 3; notes.add('terror'); }
  const wound = (att, tgt, facing) => {
    tgt.hp -= 100 / (tgt.L.hits || 1) * (att.L.dmg || 1); tgt.mor -= facing === 'rear' ? 3 : 2;
    if (tgt.hp <= 0) { tgt.out = 'fallen'; for (const y of alive(tgt.side)) y.mor -= 1; return; }
    if (!o.lethal && tgt.hp < 25 && tgt.f.hh) { tgt.out = 'yielded'; return; }
    if (tgt.mor <= 0) { tgt.out = 'routed'; notes.add('rout'); const p = killChance(att.L, tgt.L, { facing: 'rear', ground: o.ground }); if (r() < p) { tgt.hp -= 100 / (tgt.L.hits || 1); if (tgt.hp <= 0) tgt.out = 'fallen'; } }
  };
  // missiles first: two volleys each
  for (let v = 0; v < 2; v++) for (const x of all) {
    if (x.out || !x.L.miss || x.ammo <= 0) continue; const foes = alive(x.side === 'a' ? 'b' : 'a'); if (!foes.length) break;
    const t = foes[Math.floor(r() * foes.length)]; x.ammo--; notes.add('missiles');
    if (r() < killChance(x.L, t.L, { missile: true, ground: o.ground, dlf: x.side === 'b' ? o.dlf : 1 })) wound(x, t, 'front');
  }
  let rounds = 0;
  while (alive('a').length && alive('b').length && rounds++ < 80) {
    const engaged = new Map();
    for (const x of all) {
      if (x.out) continue; const foes = alive(x.side === 'a' ? 'b' : 'a'); if (!foes.length) break;
      // pick the foe with the fewest attackers already on them; extra attackers come round the flanks and behind
      foes.sort((p, q) => (engaged.get(p) || 0) - (engaged.get(q) || 0) + (r() - .5) * .5); const t = foes[0];
      const k = engaged.get(t) || 0; engaged.set(t, k + 1); const facing = ['front', 'right', 'left', 'rear'][Math.min(3, k)];
      if (k >= 1) notes.add('flank');
      const charge = rounds === 1 && (o.charge === x.side || o.charge === 'both' || (x.L.chg || 0) >= 6); if (charge && x.L.chg) notes.add('charge');
      for (let n = 0; n < (x.L.attacks || 1) && !t.out; n++) {
        const L = { ...x.L, tired: tiredOf(x) }, T = { ...t.L, tired: tiredOf(t) };
        if (r() < killChance(L, T, { facing, charge, ground: o.ground, dlf: x.side === 'b' ? o.dlf : 1 })) wound(x, t, facing);
      }
      x.fat += 1 + Math.max(0, x.L.heat || 0) * .25 + (x.L.arm || 0) / 25;
    }
  }
  const aLeft = alive('a').length, bLeft = alive('b').length;
  const winner = aLeft && !bLeft ? 'a' : bLeft && !aLeft ? 'b' : (sumHp('a') >= sumHp('b') ? 'a' : 'b');
  function sumHp(s) { return all.filter(x => x.side === s && !x.out).reduce((t, x) => t + x.hp * (x.L.hits || 1), 0); }
  for (const x of all) x.f.hp = Math.max(0, x.hp);
  return { winner, fallen: all.filter(x => x.out === 'fallen').map(x => x.f), routed: all.filter(x => x.out === 'routed' || x.out === 'yielded').map(x => x.f), rounds, notes: [...notes] };
}
const tiredOf = x => x.fat > 30 ? 3 : x.fat > 20 ? 2 : x.fat > 12 ? 1 : 0;

// ---------- auto-resolve between armies or fleets: strength against strength with luck ----------
export function autoresolve(powA, powB, r = Math.random) {
  const a = powA * (.75 + r() * .5), b = powB * (.75 + r() * .5), win = a >= b ? 'a' : 'b';
  const ratio = Math.min(a, b) / Math.max(a, b, 1);                     // the closer the fight, the heavier the losses
  return { winner: win, lossWinner: .05 + ratio * .3, lossLoser: .35 + ratio * .3 };
}

// ---------- the economic classes: daily income and spend (asses), and the highest rank they buy as a matter of course ----------
export const CLASSES = {
  peasant: { name: 'Peasant or villager', income: 15, expense: 12, cap: 2,
    wants: [['tools', 1], ['clothes', 0], ['shoes', 0], ['tools', 3], ['garum', 3], ['cloth', 3], ['cattle', 6], ['votives', 0], ['charms', 1], ['honey', 1], ['svc_writing', 2]] },
  labourer: { name: 'Labourer, porter or docker', income: 22, expense: 19, cap: 3,
    wants: [['meal', 0], ['clothes', 0], ['shoes', 1], ['meat', 3], ['shoes', 3], ['svc_bath', 3], ['garlands', 0], ['votives', 0], ['charms', 1], ['svc_training', 2]] },
  artisan: { name: 'Artisan or craftsman', income: 40, expense: 28, cap: 5,
    wants: [['mules', 5], ['tools', 2], ['clothes', 1], ['tools', 4], ['glass', 3], ['vases', 4], ['tools', 5], ['jewellery', 6], ['svc_writing', 2], ['bronzeware', 3], ['svc_exchange', 1], ['scrolls', 5]] },
  merchant: { name: 'Merchant or shopkeeper', income: 55, expense: 38, cap: 7,
    wants: [['mules', 4], ['clothes', 2], ['wine', 3], ['glass', 4], ['purple', 6], ['perfume', 6], ['signets', 7], ['jewellery', 7], ['svc_escort', 3], ['svc_storage', 2], ['svc_exchange', 1], ['svc_counsel', 4], ['bronzeware', 4]] },
  soldier: { name: 'Soldier, guard or fighter', income: 30, expense: 18, cap: 6,
    wants: [['tack', 4], ['wine', 0], ['meat', 3], ['weapons', 3], ['helmets', 3], ['shields', 4], ['armour', 4], ['weapons', 6], ['horses', 6], ['charms', 1], ['svc_repair', 3], ['lavaBlades', 6]] },
  specialist: { name: 'Specialist: doctor, teacher, priest or performer', income: 45, expense: 27, cap: 7,
    wants: [['clothes', 2], ['wine', 3], ['paintings', 4], ['perfume', 5], ['horses', 6], ['statues', 7], ['scrolls', 3], ['svc_horoscope', 4], ['crystals', 7], ['herbs', 0]] },
  elite: { name: 'Aristocrat, magistrate or patron', income: 110, expense: 70, cap: 8,
    wants: [['tack', 5], ['wine', 4], ['meat', 4], ['horses', 6], ['purple', 6], ['paintings', 7], ['statues', 7], ['jewellery', 8], ['dogs', 5], ['svc_counsel', 4], ['bronzeware', 5], ['scrolls', 5], ['crystals', 7], ['honey', 2], ['garlands', 1]] },
};
// pay grades, after the ratios of Athens and of Diocletian's price edict: 1 for a day labourer
export const PAY_GRADES = [
  [/doctor|physician|medicus|surgeon|advocate|logographos|rhetor|sophist|architect|charioteer|banker|publicanus|tax farmer|sculptor|goldsmith/i, 'professional or master (3 to 10 times a labourer)'],
  [/painter|mosaic|teacher|grammar|scribe|clerk|copyist|librarian|midwife|surveyor|engraver|glass|armou?rer|bronzesmith/i, 'skilled specialist (about 3 times a labourer)'],
  [/smith|mason|carpenter|shipwright|baker|pistor|potter|weaver|dyer|fuller|tanner|cobbler|cook|butcher|perfumer|tailor|builder/i, 'craftsman (about 2 times a labourer)'],
  [/./, 'labourer (a denarius a day, or 3 obols in Athens)'],
];
export const payGrade = t => PAY_GRADES.find(([re]) => re.test(t || ''))[1];
