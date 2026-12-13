// dashboard.js: the economy panel (numbers for every island), the planner, and the cards shown when you click a person or a building.
// Everything is built with DOM nodes and textContent, so names and log lines are never read as HTML.
import { GOODS, fmt, coins, STATUS, WEAPONS, ARMOUR, worth, DAY, itemName, CREATURES, tradeOf } from './society.js';
import { RANKS, MAXRANK, ARCH, COUNTER, DIFFICULTY, CLASSES, SHIP_CLASSES, BODY, ITEM, itemStats, payGrade, xpRank, POWER } from './stats.js';
import { UNITS } from './units.js';
import { playerCard, ownerCard, plotCard } from './owner.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pct = x => `${Math.round(x * 100)}%`;
const n0 = x => Math.round(x).toLocaleString('en-US');
const hour = t => { const h = Math.floor(t * 24); return `${(h + 11) % 12 + 1} ${h < 12 ? 'am' : 'pm'}`; };
const part = t => t < .23 ? 'night' : t < .34 ? 'early morning' : t < .5 ? 'morning' : t < .6 ? 'midday' : t < .8 ? 'afternoon' : t < .88 ? 'evening' : 'night';
// coins as three coloured chips: gold, silver, copper
function purse(a) { const w = el('span', 'coins'), { neg, g, s, c } = coins(Math.round(a * 4) / 4); if (neg) w.append(el('span', null, '−')); if (g) w.append(el('i', 'au', String(g))); if (s || g) w.append(el('i', 'ag', String(s))); w.append(el('i', 'cu', String(Math.round(c * 4) / 4))); w.title = fmt(a); return w; }
const tile = (label, value, sub) => { const t = el('div', 'tile'); t.append(el('span', 'tl', label)); if (value instanceof Node) t.append(value); else t.append(el('b', null, value)); if (sub) t.append(el('span', 'ts', sub)); return t; };
function table(head, rows, cls = '') { const t = el('table', 'dt ' + cls), h = el('tr'); for (const x of head) h.append(el('th', null, x)); t.append(h); for (const r of rows) { const tr = el('tr'); for (const x of r) { const td = el('td'); if (x instanceof Node) td.append(x); else td.textContent = x; tr.append(td); } t.append(tr); } return t; }
function spark(hist) {                                                   // a tiny price line over the last days
  const w = 64, h = 18, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('class', 'spark'); s.setAttribute('aria-hidden', 'true');
  if (!hist || hist.length < 2) return s; const lo = Math.min(...hist), hi = Math.max(...hist), r = hi - lo || 1;
  const p = document.createElementNS(ns, 'polyline'); p.setAttribute('points', hist.map((v, i) => `${(i / (hist.length - 1) * (w - 4) + 2).toFixed(1)},${(h - 2 - (v - lo) / r * (h - 4)).toFixed(1)}`).join(' ')); s.append(p); return s;
}
const arrow = (now, prev) => { const d = (now - prev) / (prev || 1); const sp = el('span', d > .01 ? 'up' : d < -.01 ? 'down' : 'flat', d > .01 ? `▲ ${pct(d)}` : d < -.01 ? `▼ ${pct(-d)}` : '—'); return sp; };

export function dashboard(C, opts = {}) {
  const S = C.S, root = el('section', 'panel'); root.id = 'econ'; root.hidden = true; root.setAttribute('aria-label', 'Economy and population');
  const head = el('div', 'ahead'); head.append(el('h2', null, 'Economy')); const x = el('button', 'x', '×'); x.setAttribute('aria-label', 'Close the economy panel'); x.addEventListener('click', () => close()); head.append(x);
  const clock = el('div', 'clock'), speeds = el('div', 'speeds');
  for (const [k, lab] of [[0, 'Pause'], [1, '1×'], [4, '4×'], [16, '16×'], [60, '60×']]) { const b = el('button', 'mini', lab); b.dataset.s = k; b.addEventListener('click', () => { S.speed = k; render(); }); speeds.append(b); }
  const isles = el('div', 'tabs isles'), tabs = el('div', 'tabs'), body = el('div', 'ebody');
  let isle = 'atlantis', tab = 'overview', msg = '';
  for (const [id, I] of Object.entries(S.islands)) { const b = el('button', null, I.name); b.dataset.i = id; b.addEventListener('click', () => { isle = id; render(); }); isles.append(b); }
  for (const [k, lab] of [['overview', 'Overview'], ['prices', 'Prices'], ['jobs', 'Jobs'], ['people', 'People'], ['forces', 'Forces'], ['planner', 'Planner'], ['squares', 'Squares'], ['events', 'Events']]) { const b = el('button', null, lab); b.dataset.t = k; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { tab = k; render(); }); tabs.append(b); }
  root.append(head, clock, speeds, isles, tabs, body); document.body.append(root);

  function render() {
    if (root.hidden) return;
    clock.textContent = `Day ${S.day + 1}, ${part(S.t)} (about ${hour(S.t)}). A day lasts ${DAY / 60} minutes at 1×.`;
    for (const b of speeds.children) b.setAttribute('aria-pressed', String(+b.dataset.s === S.speed));
    for (const b of isles.children) b.setAttribute('aria-selected', String(b.dataset.i === isle));
    for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.t === tab));
    const keep = body.scrollTop; body.replaceChildren(); ({ overview, prices, jobs, people, forces, planner, squares, events })[tab](); body.scrollTop = keep;
  }
  function overview() {
    const m = S.summary(isle), I = m.island, Tr = I.treasury, st = S.stats;
    const g = el('div', 'tiles');
    g.append(tile('People', n0(m.people), `${m.adults} adults, ${m.children} children, ${m.elders} elders`), tile('Households', n0(m.households), `${m.homes} homes, ${m.empty} empty`),
      tile('Jobs filled', `${m.filled} of ${m.posts}`, `${m.open} open posts, ${m.idle} adults without work`), tile('Treasury', purse(Tr.coins), `yesterday +${fmt(Tr.yesterday.in, true)}, −${fmt(Tr.yesterday.out, true)}`),
      tile('Family savings', purse(m.wealth), `average ${fmt(m.avgSavings, true)} a household`), tile('Health', `${Math.round(m.avgHp)} HP`, `${m.hungry} hungry, ${m.sick} unwell`),
      tile('In debt', n0(m.debtors), `${m.atMine} at the mine, ${m.atLudus} at the ludus`), tile('Enslaved / freed', `${m.enslaved} / ${m.freed}`, `${st.freed} bought their freedom`),
      tile('Captives', n0(m.captives), `${st.raids} pirate raids`), tile('Falls', n0(st.deaths), 'woke at home with an empty purse'),
      tile('Arrivals and births', `${st.arrivals} / ${st.births}`, `${st.opened} new businesses`), tile('Games and hunts', `${st.bouts} bouts`, `${st.voyages} catches landed`));
    body.append(g);
    const fx = I.fx || {}, sg = v => `${v >= 0 ? '+' : ''}${(v || 0).toFixed(1)}`;
    const g2 = el('div', 'tiles');
    g2.append(tile('Public order', sg(fx.orderNet), `temples, games and law against crowding, hunger and pirates${st.thefts ? `; ${st.thefts} thefts` : ''}`), tile('Public health', sg(fx.healthNet), 'baths, doctors and fountains against crowding and hunger'),
      tile('Law', sg(fx.law), 'courts, walls and magistrates'), tile('Growth', sg(fx.growthNet), 'draws new families'), tile('Recruits', `+${fx.recruitXp || 0} rank`, 'experience new units start with, from training grounds'), tile('Trade, farming, mining', `${(fx.trade || 0).toFixed(0)} / ${(fx.farming || 0).toFixed(0)} / ${(fx.mining || 0).toFixed(0)}`, 'building effects'));
    body.append(g2);
    const gv = I.governor; if (gv) body.append(el('p', 'blurb', `${gv.name}: ${gv.title.split('.')[0]}. Seat: ${gv.seat || 'none'}.`));
    const mags = S.places.filter(L => L.island === isle).flatMap(L => L.roles.filter(r => r.flag === 'mag').flatMap(r => r.who.map(p => `${p.name.split(',')[0]}, ${r.t}`)));
    if (mags.length) { body.append(el('h3', null, 'Magistrates this term')); body.append(el('p', 'blurb', mags.join('; ') + '.')); }
    const money = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k, purse(v)]);
    body.append(el('h3', null, 'Where the treasury\'s money comes from'), table(['Source', 'Since day 1'], money(Tr.in)));
    body.append(el('h3', null, 'Where it goes'), table(['Spending', 'Since day 1'], money(Tr.out)));
    const B = Object.values(S.beasts || {}).filter(b => b.island === isle); if (B.length) { body.append(el('h3', null, 'Beasts')); body.append(table(['Beast', 'Where', 'Bounty', 'State'], B.map(b => [b.name, b.where, fmt(b.bounty, true), b.alive ? `at large, ${b.kills} hunters fallen` : `slain (${b.slain}×)`]))); }
  }
  function prices() {
    const I = S.islands[isle], rows = [];
    for (const [k, G] of Object.entries(GOODS)) {
      const p = I.prices[k]; if (p == null) continue;
      rows.push([G.name + (G.svc ? ' (service)' : ''), fmt(p, true) + (G.unit ? ` a ${G.unit}` : ''), arrow(p, I.prev[k]), spark(I.hist[k]), n0(I.lastSupply[k] || 0), n0(I.lastDemand[k] || 0), G.svc ? '—' : n0(I.stock[k] || 0)]);
    }
    body.append(el('p', 'blurb', 'Prices move each morning: when more was wanted than offered yesterday they rise, when goods pile up they fall. Supply and demand are yesterday\'s totals.'));
    body.append(table(['Good', 'Price', 'Change', 'Last days', 'Supply', 'Demand', 'In stock'], rows, 'prices'));
  }
  function jobs() {
    const m = S.summary(isle);
    body.append(el('p', 'blurb', `${m.filled} of ${m.posts} posts are filled. Anyone without work takes the best open post within reach each morning, and people move to better-paid posts.`));
    body.append(table(['Trade', 'Filled', 'Wage a day'], m.jobs.map(j => [j.trade, `${j.filled} / ${j.posts}`, fmt(j.wage / j.n, true)])));
    const open = S.places.filter(L => L.island === isle).flatMap(L => L.roles.filter(r => r.flag !== 'mag' && r.who.length < r.n).map(r => [r.t, L.title, `${r.n - r.who.length}`])).slice(0, 40);
    if (open.length) { body.append(el('h3', null, 'Open posts')); body.append(table(['Post', 'Where', 'Open'], open)); }
  }
  function people() {
    const m = S.summary(isle), hhRow = h => { const b = el('button', 'linkish', h.name); b.addEventListener('click', () => opts.showPerson?.(h.members[0])); return [b, h.home.name, `${h.members.length}`, purse(h.savings)]; };
    body.append(el('h3', null, 'Richest households'), table(['Family', 'Home', 'People', 'Savings'], m.rich.map(hhRow)));
    body.append(el('h3', null, 'Poorest households'), table(['Family', 'Home', 'People', 'Savings'], m.poor.map(hhRow)));
    const named = (list, cols) => list.map(p => { const b = el('button', 'linkish', p.name); b.addEventListener('click', () => opts.showPerson?.(p)); return [b, ...cols(p)]; });
    const glad = S.people.filter(p => p.hh.home.island === isle && (p.gladiator || p.debtTo === 'ludus')).sort((a, b) => (b.wins || 0) - (a.wins || 0));
    if (glad.length) body.append(el('h3', null, 'Gladiators'), table(['Name', 'Wins', 'Weapon', 'Strength', 'HP'], named(glad.slice(0, 12), p => { const L = S.line(p); return [`${p.wins || 0}`, L.weapon, `${L.power}`, `${Math.round(p.hp)}`]; })));
    const heroes = S.people.filter(p => p.slew).sort((a, b) => b.slew - a.slew);
    if (heroes.length) body.append(el('h3', null, 'Beast slayers'), table(['Name', 'Beasts slain', 'Purse'], named(heroes.slice(0, 8), p => [`${p.slew}`, purse(p.purse)])));
    const byClass = {}; for (const p of S.people) { if (p.hh.home.island !== isle || p.kind !== 'adult') continue; const c = S.classOf(p); (byClass[c] ||= []).push(p); }
    body.append(el('h3', null, 'Classes: earn, buy needs first, then better things up to their rank'));
    body.append(table(['Class', 'Adults', 'Income / spend a day', 'Buys up to', 'Average purse'], Object.entries(CLASSES).map(([k, c]) => { const ps = byClass[k] || []; return [c.name, `${ps.length}`, `${fmt(c.income, true)} / ${fmt(c.expense, true)}`, RANKS[c.cap], purse(ps.reduce((a, p) => a + p.purse, 0) / Math.max(1, ps.length))]; })));
    if (S.odysseus && (isle === 'atlantis' || S.odysseus.ship.at === isle)) { const O = S.odysseus, sh = O.ship, b = el('button', 'linkish', O.name); b.addEventListener('click', () => opts.showPerson?.(O, true)); body.append(el('h3', null, 'Odysseus, trader'), table(['Name', 'At', 'Cargo', 'Purse', 'Profit'], [[b, sh.at === 'mainland' ? 'the mainland' : S.islands[sh.at]?.name || sh.at, Object.entries(sh.cargo).map(([k, q]) => `${Math.round(q)} ${GOODS[k].name.toLowerCase()}`).join(', ') || 'empty', purse(O.purse), purse(sh.profit)]])); }
    const owe = S.people.filter(p => p.hh.home.island === isle && (p.state === 'debt' || p.state === 'captive'));
    if (owe.length) body.append(el('h3', null, 'In debt or held by pirates'), table(['Name', 'Where', 'Family savings'], named(owe, p => [p.state === 'captive' ? 'held for ransom at the pirate cove' : p.debtTo === 'mine' ? 'digging at the gold mine' : 'fighting for the ludus', purse(p.hh.savings)])));
  }
  const statRow = L => [`${L.atk ?? 0}`, `${L.chg || 0}`, `${L.arm || 0}`, `${L.def || 0}`, `${L.shd || 0}`, `${L.hits || 1}`, `${L.mor || 0}`, L.miss ? `${L.miss} ×${L.ammo}` : '—', `${L.power ?? ''}`];
  const STAT_HEAD = ['Atk', 'Chg', 'Arm', 'Def', 'Shd', 'Hits', 'Mor', 'Missile', 'Strength'];
  function forces() {
    body.append(el('p', 'blurb', 'Every fighter has a stat line. A blow lands to kill more often by 12% for every point of attack over the target\'s armour, shield and defence. Armour counts from every side but only half against armour-piercing blows; shields count fully in front, half on the shield side, and barely from behind; defence skill fades on the flanks and does nothing against missiles. Strength = hits × (attack + 2 × armour + defence + shield).'));
    if (msg) body.append(el('p', 'msg', msg));
    const dr = el('div', 'field'); dr.append(el('span', null, 'Threats:'));
    for (const d of Object.keys(DIFFICULTY)) { const b = el('button', 'mini', `${d} (×${DIFFICULTY[d]})`); b.setAttribute('aria-pressed', String(S.difficulty === d)); b.addEventListener('click', () => { S.difficulty = d; render(); }); dr.append(b); }
    body.append(dr);
    const army = opts.army?.(); const field = (army?.units || []).filter(u => !u.def.ship);
    body.append(el('h3', null, `Units in the field (${field.length})`));
    if (field.length) body.append(table(['Unit', 'Men', 'Rank', ...STAT_HEAD], field.map(u => [u.def.name, `${S.menOf(u.def)}`, `${u.exp || 0}`, ...statRow({ ...u.def.stats, rank: u.exp || 0, power: S.unitPower(u.def, u.exp || 0) })]), 'wide'));
    else body.append(el('p', 'role', 'None. Train units from the Army panel; they sweep the island for beasts and pirates while they drill.'));
    body.append(el('h3', null, 'Units you can raise (one man\'s stat line, strength for the whole unit)'));
    body.append(table(['Unit', 'Type', ...STAT_HEAD], Object.entries(UNITS).filter(([, d]) => !d.ship).map(([, d]) => [d.name, ARCH[d.stats.arch], ...statRow({ ...d.stats, power: S.unitPower(d) })]), 'wide'));
    const B = Object.values(S.beasts || {});
    body.append(el('h3', null, 'Creatures'));
    body.append(table(['Creature', 'Where', 'State', ...STAT_HEAD], B.map(b => { const L = S.beastLine(b); L.power = CREATURES[b.key].power; return [b.name + (b.n > 1 ? ` (${b.n})` : ''), b.where, b.peaceful ? 'peaceful' : b.alive ? `at large, ${Math.round(b.hp)}% health` : `slain, back in ${Math.max(0, b.back - (S.day - b.day))} days`, ...statRow(L)]; }), 'wide'));
    const pirates = S.people.filter(p => p.hh.kind === 'pirate' && p.kind === 'adult'), pp = pirates.reduce((a, p) => a + S.line(p).power, 0);
    body.append(el('h3', null, 'Pirates of the cove'), el('p', 'role', `${pirates.length} pirates, total strength ${pp}, about ${Math.max(1, Math.ceil(pirates.length / 8))} ships. The cove takes on new hands when it has room; the legion can storm it.`));
    const raiders = S.people.filter(p => p.hh.kind === 'raider' && p.kind === 'adult'), rp = raiders.reduce((a, p) => a + S.line(p).power, 0), lr = S.lastRaid;
    body.append(el('h3', null, 'Raiders of the northern wilds'), el('p', 'role', `${raiders.length} raiders, total strength ${rp}. ${S.stats.landRaids || 0} raids so far${lr ? `; the last fell on the ${lr.at.title.toLowerCase()} on day ${lr.day + 1}` : ''}. They take in deserters, runaways and ruined farmers, raid farms and outlying works within a day's march, and sell the loot at their camp. The frontier fort's garrison fights beside the workers, and the legion can storm the camp.`));
    body.append(el('h3', null, 'Fleet'));
    const rows = S.ships.map(sh => { const up = el('span'); const b = el('button', 'mini', sh.tier >= MAXRANK ? 'Top rank' : `Rank up · ${fmt(S.upgradeCost(sh), true)}`); b.disabled = sh.tier >= MAXRANK; b.addEventListener('click', () => { msg = S.upgrade(sh); render(); }); up.append(b);
      for (const w of ['hold', 'sails', 'ram']) { const U = S.UPGRADES[w], bb = el('button', 'mini', `${w} · ${fmt(U.cost, true)}`); bb.addEventListener('click', () => { msg = S.upgradeShip(sh, w); render(); }); up.append(bb); }
      const sell = el('button', 'mini', 'Sell'); sell.addEventListener('click', () => { msg = S.sellShip(sh); render(); }); up.append(sell);
      return [sh.name, SHIP_CLASSES[sh.cls || 'corbita'].name, RANKS[sh.tier || 0], sh.owner ? sh.owner.hh.name : 'the city', `${S.shipPower(sh)}`, purse(sh.value), up]; });
    body.append(table(['Ship', 'Class', 'Rank', 'Owner', 'Strength', 'Value', ''], rows, 'wide'));
    const bw = el('div', 'builds'); for (const [k, c] of Object.entries(SHIP_CLASSES)) { if (k === 'lembos') continue; const b = el('button', 'mini', `Buy a ${c.name.toLowerCase()} · ${fmt(c.cost * 400, true)}`); b.addEventListener('click', () => { msg = S.buyShip(null, k); render(); }); bw.append(b); } body.append(bw);
    body.append(el('h3', null, 'Who beats whom (attack bonus front / flank)'));
    const ks = Object.keys(ARCH); body.append(table(['Attacker \\ against', ...ks], ks.map(a => [ARCH[a], ...ks.map(d => { const [f, k] = COUNTER[a][d], t = v => v > 0 ? `+${v}` : `${v}`; return f === k ? t(f) : `${t(f)} / ${t(k)}`; })]), 'wide'));
  }
  function squares() {                                                   // the map in 100 m squares, for this island
    const G = opts.grid; if (!G) return;
    body.append(el('p', 'blurb', 'The map is kept in 100 m squares. Each one counts its own people, food on hand within a short walk, open plots and danger, recounted every two seconds. Press a square to fly there.'));
    const go = c => { const b = el('button', 'mini', c.name); b.addEventListener('click', () => opts.showSquare?.(c)); return b; };
    const where = c => c.near || G.zone(c).split(':')[0];
    const sets = [['Busiest squares', 'people', c => [go(c), where(c), `${c.people} people`, `${c.residents} live here`]],
      ['Dearest food', 'food', c => [go(c), where(c), `${c.price.toFixed(2)}×`, `${c.days.toFixed(1)} days of food`]],
      ['Most dangerous', 'danger', c => [go(c), where(c), `${c.danger} of 100`, [...new Set(c.threats)].join(', ')]],
      ['Most open plots', 'plots', c => [go(c), where(c), `${c.free} plots`, `from ${fmt(c.cheapest, true)}`]]];
    for (const [title, key, row] of sets) {
      const list = G.rank(isle, key); body.append(el('h3', null, title));
      if (!list.length) { body.append(el('p', 'role', 'None on this island.')); continue; }
      body.append(table(['Square', 'Near', '', ''], list.map(row), 'wide'));
    }
  }
  function planner() {
    const R = S.ratios(isle), I = S.islands[isle];
    body.append(el('p', 'blurb', 'Add or take away and watch the ratios move over the next days. Building costs come from the treasury; families pay for their own businesses.'));
    if (msg) body.append(el('p', 'msg', msg));
    const row = (label, what, value, cost) => { const r = el('div', 'field'); r.append(el('span', null, `${label}: ${value}`)); for (const [d, s] of [[-1, '−'], [1, '+']]) { const b = el('button', 'mini', s); b.setAttribute('aria-label', `${d < 0 ? 'Fewer' : 'More'} ${label.toLowerCase()}`); b.addEventListener('click', () => { msg = S.adjust(what, d, isle); render(); }); r.append(b); } if (cost) r.append(el('span', 'role', cost)); body.append(r); };
    const sm = S.summary(isle);
    row('Families', 'families', `${sm.households}`, 'they need a free house');
    row('Jobs', 'jobs', `${sm.posts}`);
    row('Houses', 'houses', `${sm.homes} (${sm.empty} empty)`, `${fmt(S.COSTS.house, true)} each`);
    row('Farmland worked', 'land', pct(R.land), `${fmt(S.COSTS.land, true)} per 10%`);
    row('Farms', 'farms', `${R.farms}`, `${fmt(S.COSTS.farm, true)} each`);
    row('Merchant ships', 'ships', `${R.ships}`, `${fmt(S.COSTS.ship, true)} each`);
    body.append(el('h3', null, 'Build on an open plot'));
    const bw = el('div', 'builds');
    for (const k of ['bakery', 'workshop', 'inn', 'warehouse', 'baths', 'temple']) { const b = el('button', 'mini', `${k[0].toUpperCase() + k.slice(1)} · ${fmt(S.COSTS[k], true)}`); b.addEventListener('click', () => { msg = S.build(k, isle); render(); }); bw.append(b); }
    body.append(bw, el('p', 'role', `${R.plotsLeft} open plots left on ${I.name}${R.plotPrices.length ? `, land from ${fmt(Math.min(...R.plotPrices), true)} to ${fmt(Math.max(...R.plotPrices), true)} a plot (dearer near towns and roads; families buy it from the city)` : ''}.`));
    body.append(el('h3', null, 'Ratios'));
    body.append(table(['Ratio', 'Now'], [
      ['People per job', R.peoplePerJob.toFixed(2)], ['Posts filled', pct(R.jobsFilled)], ['Adults without work', `${R.idle}`],
      ['Families per house', R.familiesPerHouse.toFixed(2)], ['Empty houses', `${R.empty}`], ['People per farm', R.peoplePerFarm.toFixed(0)],
      ['Goods landed per ship yesterday', R.cargoPerShip.toFixed(0)], ['Taxes per head yesterday', fmt(R.taxPerHead, true)], ['Days the treasury would last', R.reserveDays > 9999 ? 'years' : n0(R.reserveDays)],
    ]));
    body.append(el('h3', null, 'Food made against food eaten (yesterday)'));
    body.append(table(['Food', 'Made', 'Needed a day', 'Ratio', 'Price'], R.food.map(f => { const r = f.made / Math.max(.01, f.need), s = el('span', r >= 1 ? 'ok' : r >= .6 ? 'warn' : 'bad', `${r >= 1 ? '✓' : r >= .6 ? '!' : '✕'} ${r.toFixed(2)}`); return [f.name, n0(f.made), n0(f.need), s, fmt(f.price, true)]; })));
  }
  function events() {
    const list = el('ol', 'log'); for (const e of S.log.slice(0, 60)) { const li = el('li', 'k-' + e.kind); li.append(el('span', 'when', `Day ${e.day + 1}, ${hour(e.t)}`), el('span', null, e.text)); if (e.who && e.who.hh) { li.classList.add('click'); li.addEventListener('click', () => opts.showPerson?.(e.who)); } list.append(li); }
    body.append(list);
  }
  function open() { root.hidden = false; document.body.classList.add('econ'); render(); }
  function close() { root.hidden = true; document.body.classList.remove('econ'); }
  return { open, close, toggle: () => (root.hidden ? open() : close()), render, get isOpen() { return !root.hidden; } };
}

// ---------- the card for a person ----------
export function personCard(S, p, { follow } = {}) {
  const f = document.createDocumentFragment();
  const h = el('h2', null, p.name); f.append(h);
  const what = p.ship ? `Trading by sea in ${p.ship.name}` : p.state === 'captive' ? 'Held for ransom by the pirates' : p.state === 'debt' ? (p.debtTo === 'mine' ? 'Digging at the gold mine to pay off the family\'s debt' : 'Fighting for the gladiator school to pay off a debt')
    : p.path ? ({ work: 'On the way to work', home: 'Going home', shop: 'Going to the market', lunch: 'Going for lunch', leisure: 'Going out', school: 'Walking to school', debt: 'On the way to work off a debt', doctor: 'Going to the doctor', play: 'Running about' })[p.plan] || 'Walking'
    : p.atWork ? `At work: ${p.office ? p.office.role.t : p.tag}` : p.plan === 'play' ? 'Playing in the street' : p.inside ? `Inside ${p.inside.title || p.inside.name}` : 'Out and about';
  const age = p.kind === 'child' ? `${p.age}, a child` : `${p.age}`;
  f.append(el('p', 'sub', `${p.sex === 'f' ? 'Woman' : 'Man'}${p.kind === 'child' ? '' : ''}, age ${age}. ${p.status === 'enslaved' ? 'Enslaved. ' : p.status === 'freed' ? 'Freed. ' : ''}${what}.`));
  const dl = el('dl', 'kv'); const kv = (k, v) => { dl.append(el('dt', null, k)); const d = el('dd'); if (v instanceof Node) d.append(v); else d.textContent = v; dl.append(d); };
  kv('Purse', purse(p.purse));
  if (p.status === 'enslaved') kv('Savings (peculium)', el('span', null, `${fmt(p.peculium)} of ${fmt(p.price * 1.05)} to buy freedom`));
  const hp = el('span', 'hpbar'); const fill = el('i'); fill.style.width = `${Math.max(0, Math.min(100, p.hp))}%`; fill.className = p.hp > 60 ? 'ok' : p.hp > 30 ? 'warn' : 'bad'; hp.append(fill); const hpw = el('span'); hpw.append(hp, el('span', null, ` ${Math.round(p.hp)} HP${p.hunger > 1 ? ', hungry' : ''}`)); kv('Health', hpw);
  if (p.office) kv('Office', `${p.office.role.t} at ${p.office.place.title}`);
  if (p.job) kv('Work', `${p.tag} at ${p.job.title}${p.job.owner === p ? ' (owner)' : ''}`); else if (p.domestic || p.hero) kv('Work', p.tag); else if (p.kind === 'adult') kv('Work', 'none yet; looks for an open post every morning');
  if (p.job && p.role) kv('Wage', `${fmt(S.pay(p.job, p.role))} a day${p.lastWage ? `, last paid ${fmt(p.lastWage)}` : ''}`);
  const note = STATUS[p.role?.t] || STATUS[p.role?.flag] || STATUS[p.office?.role.flag] || STATUS[p.note] || (p.domestic === 'paedagogus' ? STATUS.paedagogus : '');
  if (note) kv('In their time', note);
  if (p.hh.members && !p.soldier) { const c = CLASSES[S.classOf(p)]; kv('Class', `${c.name}: buys needs first, then better things up to ${RANKS[c.cap]}`); }
  if (p.tag && p.kind === 'adult') kv('Pay grade', p.gladiator ? 'prize money: 2 aurei a win in the arena' : p.hero ? 'trade profits' : payGrade(p.tag));
  if (p.ship) kv('Ship', `${p.ship.name} (${SHIP_CLASSES[p.ship.cls].name.toLowerCase()}), ${p.ship.crew} crew, at ${p.ship.at === 'mainland' ? 'the mainland' : S.islands[p.ship.at]?.name}; hold: ${Object.entries(p.ship.cargo).map(([k, q]) => `${Math.round(q)} ${GOODS[k].name.toLowerCase()}`).join(', ') || 'empty'}; profit so far ${fmt(p.ship.profit)}`);
  f.append(dl);
  if (p.player) f.append(playerCard(S, p));             // his money and holdings first
  // the stat line
  const L = p.line && !p.hh ? p.line : p.soldier ? p.line : S.line(p);
  f.append(el('h3', null, `Stats: ${L.body || ''}${L.rank ? `, ${'★'.repeat(Math.min(9, L.rank))} rank ${L.rank}` : ''}`));
  const st = el('table', 'dt stats'), hr = el('tr'), vr = el('tr');
  for (const [k, v, t] of [['Atk', L.atk, 'attack'], ['Chg', L.chg || 0, 'charge bonus'], ['Arm', L.arm || 0, 'armour'], ['Def', L.def || 0, 'defence skill'], ['Shd', L.shd || 0, 'shield'], ['Hits', L.hits || 1, 'blows to bring down'], ['Mor', L.mor, 'morale'], ['Str', L.power ?? '', 'strength']]) { const th = el('th', null, k); th.title = t; hr.append(th); vr.append(el('td', null, String(v))); }
  st.append(hr, vr); f.append(st);
  const dl2 = el('dl', 'kv'); const kv2 = (k, v) => { dl2.append(el('dt', null, k)); const d = el('dd'); if (v instanceof Node) d.append(v); else d.textContent = v; dl2.append(d); };
  kv2('Fights with', `${L.weapon || 'bare fists'}${L.ap ? ', armour-piercing' : ''}${L.missile ? `; throws or shoots ${L.missile} (${L.miss}, ${L.ammo} shots)` : L.miss ? `; missiles ${L.miss}` : ''}`);
  if (L.kit?.length) kv2('Wears', L.kit.join(', '));
  if (L.flags?.length) kv2('Abilities', L.flags.join(', '));
  if (p.inv) {
    const inv = el('span'); p.inv.forEach((e, i) => {
      const [it, n, r] = e, line = el('span', 'item', `${itemName(e)} (${fmt(worth(it, r), true)})`); inv.append(line);
      const s2 = itemStats(it, r); if (s2) line.title = Object.entries(s2).filter(([k, v]) => typeof v === 'number').map(([k, v]) => `${k} ${v}`).join(', ');
      if (p.hh && !p.soldier && (ITEM[it] && !ITEM[it].beast || it === 'tools') && (r || 0) < MAXRANK) { const b = el('button', 'mini', `Rework to ${RANKS[(r || 0) + 1]} · ${fmt(S.itemUpgradeCost(e), true)}`); b.addEventListener('click', () => { b.textContent = S.upgradeItem(p, i); }); inv.append(b); }
      inv.append(document.createTextNode(' '));
    });
    kv2('Carries', p.inv.length ? inv : 'nothing');
    if (p.inv.some(e => e[0] === 'tools')) kv2('Tools', `${RANKS[S.toolRank(p)]}: work output ×${(1 + (POWER[S.toolRank(p)] - 1) * .25).toFixed(2)}`);
  }
  if (p.lastWant) kv2('Last treat', p.lastWant);
  f.append(dl2);
  if (!p.hh || !p.hh.members) return f;
  const dl3 = el('dl', 'kv'); const kv3 = (k, v) => { dl3.append(el('dt', null, k)); dl3.append(el('dd', null, v)); };
  const needs = S.needs(p); kv3('Needs a day', Object.entries(needs).map(([k, q]) => `${q} ${GOODS[k].unit}${q > 1 ? 's' : ''} of ${GOODS[k].name.toLowerCase()}`).join(', '));
  if (p.lastBuy) kv3('Last bought', p.lastBuy);
  if (p.wins || p.slew || p.deaths) kv3('Record', [p.wins ? `${p.wins} wins in the arena` : '', p.slew ? `${p.slew} beasts slain` : '', p.deaths ? `fell ${p.deaths}×` : ''].filter(Boolean).join(', '));
  const hh = p.hh; kv3('Household', `${hh.name}, ${hh.members.length} people, savings ${fmt(hh.savings)}`);
  kv3('Home', `${hh.home.name}${hh.home.town ? `, ${hh.home.town}` : ''}`);
  f.append(dl3);
  const fam = el('p', 'role', `Family: ${hh.members.filter(m => m !== p).map(m => `${m.name.split(',')[0]} (${m.age})`).join(', ') || 'none'}`); f.append(fam);
  if (follow) { const b = el('button', 'mini', 'Follow'); b.addEventListener('click', () => follow(p)); f.append(b); }
  return f;
}

// ---------- what a click on a building adds ----------
// One 100 m square of the map: who is there, food on hand nearby and its price, open plots, and what threatens it.
export function squareCard(S, G, c) {
  const f = document.createDocumentFragment();
  f.append(el('h2', null, `Square ${c.name}`), el('p', null, `${G.zone(c)}${c.near ? `. By ${c.near}` : ''}.`));
  const dl = el('dl', 'kv'); const kv = (k, v) => { dl.append(el('dt', null, k)); dl.append(el('dd', null, v)); };
  kv('People here now', `${c.people}`);
  if (c.homes.length) kv('Live here', `${c.residents} people in ${c.homes.length} home${c.homes.length > 1 ? 's' : ''}`);
  if (c.places.length) { const names = [...new Set(c.places.map(L => L.title))]; kv('Places', `${names.slice(0, 5).join(', ')}${names.length > 5 ? ` and ${names.length - 5} more` : ''}`); }
  if (c.residents || c.food) {
    kv('Food nearby', c.days >= 99 ? 'Food is kept here, but nobody nearby needs it' : `${c.days.toFixed(1)} days on hand within a short walk (2 is normal)`);
    const p = c.price; kv('Food price here', Math.abs(p - 1) < .05 ? 'About the island price' : `${p.toFixed(2)}× the island price, ${p > 1 ? 'dearer: little food on hand' : 'cheaper: plenty on hand'}`);
  }
  kv('Open plots', c.free ? `${c.free} for sale, from ${fmt(c.cheapest, true)}` : c.plots.length ? 'All taken' : 'None');
  kv('Danger', c.danger ? `${c.danger} of 100, from ${[...new Set(c.threats)].join(', ') || 'threats further off'}` : 'Safe');
  kv('Land', c.land >= .99 ? 'All land' : c.land ? `${Math.round(c.land * 100)}% land, the rest water` : 'Open water');
  f.append(dl, plotCard(S, G, c)); return f;
}

export function buildingCard(S, e) {
  const f = document.createDocumentFragment(); if (!e) return f;
  const dl = el('dl', 'kv'); const kv = (k, v) => { dl.append(el('dt', null, k)); const d = el('dd'); if (v instanceof Node) d.append(v); else d.textContent = v; dl.append(d); };
  if (e.monument) { kv('Kept by', 'the city: a monument with no posts to fill'); f.append(dl); return f; }
  const H = e.home, L = e.place;
  const X = L || H; if (X) {
    const r = X.tier || 0, up = el('span', null, `${RANKS[r]}. Worth about ${fmt(S.valueOf(X), true)}. `);
    if (r < MAXRANK) { const b = el('button', 'mini', `Upgrade to ${RANKS[r + 1]} · ${fmt(S.upgradeCost(X), true)}`); b.addEventListener('click', () => { b.textContent = S.upgrade(X); }); up.append(b); }
    kv('Rank', up);
    if (L) { const fx = S.effectsOf(L), t = Object.entries(fx).map(([k, v]) => `${k} +${v.toFixed(1)}`).join(', '); if (t) kv('Effects on the island', t); if (r) kv('Upkeep', `${fmt(S.valueOf(L) * .01 * (POWER[r] - 1) / POWER[r], true)} a day`); }
  }
  if (H) {
    if (H.vacant) kv('Home', 'Empty. Waiting for a family to move in, or for someone to turn it into a business.');
    else for (const hh of H.households) kv(hh.name, el('span', null, `${hh.members.length} people (${hh.members.map(m => m.name.split(',')[0]).join(', ')}). Savings ${fmt(hh.savings)}.`));
    if (H.converted) kv('Now', `a ${H.converted} since it stood empty`);
  }
  if (L) {
    const own = L.owner?.city ? `${L.owner.name}, run for the city by ${S.islands[L.island].magistrate}` : L.owner ? `${L.owner.name} (${L.owner.hh.name})` : 'nobody';
    kv('Owner', own);
    const staff = L.roles.filter(r => r.flag !== 'mag');
    if (staff.length) kv('Posts', staff.map(r => `${r.t}: ${r.who.length} of ${r.n}${r.who.length < r.n ? ` (needs ${r.n - r.who.length})` : ''}`).join('; '));
    const mags = L.roles.filter(r => r.flag === 'mag'); if (mags.length) kv('Office holders', mags.map(r => `${r.t}: ${r.who.map(p => p.name.split(',')[0]).join(', ') || 'none'}`).join('; '));
    if (L.workers.length) kv('Working here', L.workers.slice(0, 8).map(p => p.name.split(',')[0]).join(', ') + (L.workers.length > 8 ? ` and ${L.workers.length - 8} more` : ''));
    const outs = Object.entries(L.out || {}); if (outs.length) kv('Makes', outs.map(([k, q]) => `${q} ${GOODS[k].unit}${q === 1 ? '' : 's'} of ${GOODS[k].name.toLowerCase()} a worker a day`).join(', ') + (Object.keys(L.in || {}).length ? `, from ${Object.keys(L.in).map(k => GOODS[k].name.toLowerCase()).join(' and ')}` : ''));
    if (L.short) kv('Short of', GOODS[L.short]?.name || L.short);
    { const td = tradeOf(L), nm = k => GOODS[k] ? `${GOODS[k].name}${S.islands[L.island].prices[k] != null ? ' ' + fmt(S.islands[L.island].prices[k], true) : ''}` : k;
      kv('Sells', td.sells.map(nm).join(', ') || 'nothing'); kv('Buys', td.buys.map(nm).join(', ') || 'nothing'); }
    if (L.seats?.length) kv('In the stands now', `${L.seats.filter(q => q.p).length} of ${L.seats.length} places taken`);
    if (L.service) kv('Service', `${L.service} at ${fmt(S.islands[L.island].prices['svc_' + L.service], true)}`);
    if (L.ticket != null) kv('Entry', L.ticket ? `${fmt(L.ticket)}${L.greek ? ' (two obols, as at a Greek theatre)' : ''}` : 'free tokens (tesserae), paid for by the sponsor of the games');
    if (L.fields) kv('Fields joined to it', Object.entries(L.fields).filter(([, n]) => n).map(([k, n]) => `${n} ${k === 'wheat' ? 'of wheat' : k === 'vines' ? 'of vines' : k === 'olives' ? 'of olives' : 'lying fallow'}`).join(', ') || 'none yet');
    if (L.herd) kv('Herd', Object.entries(L.herd).map(([k, n]) => `${Math.round(n)} ${GOODS[k].name.toLowerCase()}`).join(', ') + (L.boughtStock ? `. Last bought ${L.boughtStock}` : ''));
    if (L.stalls?.length) kv('Stalls', L.stalls.map(s => `${s.name} (${s.owner.name}, rent ${fmt(s.rent, true)} a day)`).join('; '));
    if (L.loot?.length) kv('Loot for sale', L.loot.slice(-6).join(', '));
    if (L.note) kv('Note', L.note);
    kv('Till', el('span', null, `${fmt(L.cash)}. Sold ${fmt(L.earned)} so far, wages paid ${fmt(L.paid)}${L.tickets ? `, tickets ${fmt(L.tickets)}` : ''}.`));
  }
  if (H?.owner && H.owner !== S.player?.hh) kv('Landlord', H.owner.name);
  f.append(dl, ownerCard(S, e)); return f;
}
