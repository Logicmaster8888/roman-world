// Shash: a banker who has come to Atlantis with 100 gold, and everything a buyer can do in the economy.
// He can buy land from the city and going businesses from their owners, at prices set by what they earn and by
// the island's price level, then fit them out and choose what they buy. Kept apart from society.js, which only
// lends it a few of its own helpers (S._in).
import { AUREUS, GOODS, fmt } from './society.js';

// The island's price level: what a basket of everyday goods costs now against its usual price. Land, houses,
// fittings and businesses all cost more when everything else does.
const BASKET = { bread: 30, grain: 10, wine: 10, oil: 6, veg: 8, fish: 4, meat: 4, cheese: 4, cloth: 3, tools: 3, timber: 4, building: 4, tiles: 3 };

// Fittings a house can have. The goods are priced at the island's prices, plus 40% for the work of fitting them.
export const HOUSE_ITEMS = {
  couches: { name: 'Dining couches and cushions', goods: { timber: 3, cloth: 2 }, comfort: 3 },
  lamps: { name: 'Bronze oil lamps', goods: { bronzeware: 2, oil: 4 }, comfort: 1 },
  rugs: { name: 'Wool rugs and wall hangings', goods: { cloth: 2, wool: 2 }, comfort: 2 },
  glass: { name: 'Glass cups and jugs', goods: { glass: 8 }, comfort: 1 },
  vases: { name: 'Painted vases', goods: { vases: 2 }, comfort: 1 },
  scrolls: { name: 'A shelf of scrolls', goods: { scrolls: 4 }, comfort: 1 },
  shrine: { name: 'Household shrine (lararium)', goods: { marble: .5, votives: 6, incense: 1 }, comfort: 2 },
  fresco: { name: 'Painted walls (frescoes)', goods: { paintings: 2 }, comfort: 3 },
  mosaic: { name: 'Mosaic floor', goods: { marble: 1, tiles: 30 }, comfort: 3 },
  fountain: { name: 'Garden fountain', goods: { marble: 1, bronzeware: 2, building: 2 }, comfort: 3 },
  statue: { name: 'Marble statue for the atrium', goods: { statues: 1 }, comfort: 4 },
  strongbox: { name: 'Iron-bound strongbox (arca)', goods: { iron: 2, timber: 1 }, comfort: 0 },
};
// Fittings for a business: more customers (draw), fuller shelves (keep), or a safer till.
export const SHOP_ITEMS = {
  sign: { name: 'Painted sign over the door', goods: { paintings: .3, timber: 1 }, draw: .15 },
  awning: { name: 'Awning and benches outside', goods: { cloth: 2, timber: 2 }, draw: .1 },
  lamps: { name: 'Lamps for evening trade', goods: { bronzeware: 2, oil: 6 }, draw: .05 },
  shelves: { name: 'Bigger counter and shelves', goods: { timber: 4, building: 1 }, keep: .5 },
  strongbox: { name: 'Iron-bound strongbox (arca)', goods: { iron: 2, timber: 1 }, safe: true },
};
// what a household can be told to buy, and what a shop can be told to stock
export const DIET = ['bread', 'veg', 'fruit', 'eggs', 'cheese', 'fish', 'meat', 'olives', 'oil', 'wine', 'honey', 'garum', 'salt'];
export const RETAIL = ['bread', 'fruit', 'veg', 'eggs', 'cheese', 'fish', 'meat', 'olives', 'oil', 'wine', 'honey', 'salt', 'garum', 'pottery', 'vases', 'glass',
  'cloth', 'clothes', 'shoes', 'perfume', 'tools', 'rope', 'wax', 'papyrus', 'scrolls', 'herbs', 'charms', 'votives', 'garlands', 'incense', 'bronzeware'];
export const KEEP = [['Low', .5], ['Normal', 1], ['High', 2]];
export const MARKUP = [['Cheap', .9], ['Usual', 1], ['Dear', 1.15], ['Dearest', 1.3]];

export function createPlayer(S) {
  const In = S._in, isl = 'atlantis', d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const econ = (id = isl) => { const I = S.islands[id]; let a = 0, b = 0; for (const [k, w] of Object.entries(BASKET)) { if (!GOODS[k]) continue; a += w * (I.prices[k] ?? GOODS[k].base); b += w * GOODS[k].base; } return Math.max(.5, Math.min(3, a / b)); };
  const local = (x, z) => S.local ? S.local(x, z) : 1;
  S.econ = econ;

  // ---- Shash himself: a house near a banker's table, a post there, 100 gold ----
  const banks = S.places.filter(L => L.island === isl && L.roles.some(r => /banker/.test(r.t)));
  const bank = banks.find(L => /^Banker's table/.test(L.title)) || banks[0] || S.places.find(L => L.island === isl && !L.owner?.city);
  let H = S.homes.filter(h => h.vacant && h.island === isl && !h.kind && h.pick >= 0).sort((a, b) => d2(a, bank) - d2(b, bank))[0];
  if (!H) { const pl = S.plots.filter(q => !q.used && q.island === isl).sort((a, b) => d2(a, bank) - d2(b, bank))[0]; if (pl) { pl.used = 'house'; H = In.newHome(pl, 'house'); H.name = "Shash's house"; } }
  H = H || S.homes.find(h => h.island === isl && !h.kind);
  H.vacant = false; H.cls = 'mid';
  const hh = { id: S.households.length, home: H, cls: 'mid', kind: '', members: [], savings: 0, fam: { nomen: 'Shash', father: 'Shash', greek: false }, taxed: 0, pantry: {}, owns: [], since: S.day, player: true, name: "Shash's household" };
  H.households.push(hh); S.households.push(hh); H.owner = hh;
  const p = In.person(hh, 'm', 32, 'adult');
  Object.assign(p, { name: 'Shash', player: true, purse: 100 * AUREUS, inv: [['white wool sweater', 1], ['dark wool trousers', 1], ['glasses', 1], ['leather shoes', 1]], from: 'New York' });
  for (const [k, q] of Object.entries(S.needs(p))) hh.pantry[k] = q * 3;
  const role = bank.roles.find(r => /banker/.test(r.t)) || bank.roles.find(r => r.flag !== 'mag');
  if (role) { if (role.who.length >= role.n) { role.n++; bank.posts++; } In.take(p, bank, role, role.t); } else In.take(p, bank, null, 'banker (argentarius)');
  S.player = p;
  S.say(`Shash, a banker from New York, arrived with 100 gold and took a post at the ${bank.title.toLowerCase()}.`, 'arrival', p);

  // ---- money ----
  const money = (q = p) => q.purse + Math.max(0, q.hh.savings);
  const spend = (amt, q = p) => { const a = Math.min(Math.max(0, q.purse), amt); q.purse -= a; q.hh.savings -= amt - a; };
  S.money = money;

  // ---- what things cost ----
  S.forSale = L => !!L && !!L.roles && !(L.owner?.city || L.public || L.mon || L.pirate || L.raider || L.black || L.mint || L.seat || L.guard || L.closed) && L.owner !== p;
  S.priceOf = L => {
    const I = S.islands[L.island], e = econ(L.island), loc = local(L.x, L.z);
    const book = S.valueOf(L) * e * loc;                                  // what it would cost to build and fit out here, today
    const earn = Math.max(0, L.profitAvg || 0) * 90;                       // about three months of the owner's takings
    const stock = Object.entries(L.stock || {}).reduce((a, [k, q]) => a + Math.max(0, q) * (I.prices[k] || 0), 0);
    const till = Math.max(0, L.cash);                                     // the till goes with the business
    return { total: Math.round((book + earn + stock + till) * 1.1), book, earn, stock, till, e, loc };   // and the seller wants a tenth on top
  };
  S.homePrice = H2 => { const e = econ(H2.island), loc = local(H2.x, H2.z); return { total: Math.round(S.valueOf(H2) * (H2.n || 1) * e * loc), e, loc }; };
  S.plotPrice = q => { const e = econ(q.island), loc = local(q.x, q.z); return { total: Math.round((q.price || 20 * AUREUS) * e * loc), e, loc }; };
  S.buildCost = what => Math.round((S.COSTS[what] || S.COSTS.house) * econ());
  const fitPrice = (it, island = isl) => { const I = S.islands[island]; return Math.round(Object.entries(it.goods).reduce((a, [k, q]) => a + q * (I.prices[k] ?? GOODS[k]?.base ?? 20), 0) * 1.4); };
  S.fitPrice = fitPrice;
  // the money for fittings goes to whoever makes the main good; the goods leave the market
  const craft = (island, goods, cost) => {
    const I = S.islands[island], main = Object.entries(goods).sort((a, b) => b[1] * (GOODS[b[0]]?.base || 1) - a[1] * (GOODS[a[0]]?.base || 1))[0][0];
    for (const [k, q] of Object.entries(goods)) { I.demand[k] = (I.demand[k] || 0) + q; I.stock[k] = Math.max(0, (I.stock[k] || 0) - q); }
    const maker = S.places.find(L => L.island === island && !L.closed && (L.out?.[main] || L.retail?.includes(main) || L.sells?.includes(main)));
    if (maker) { maker.cash += cost; maker.earned += cost; } else S.earn(island, cost, 'fittings brought in from the mainland');
  };

  // ---- buying ----
  S.buyPlace = L => {
    if (!S.forSale(L)) return 'That is not for sale.';
    const q = S.priceOf(L).total; if (money() < q) return `It costs ${fmt(q, true)}. Shash has ${fmt(money(), true)}.`;
    spend(q); const seller = L.owner;
    if (seller?.hh) { seller.hh.savings += q; const i = seller.hh.owns.indexOf(L); if (i >= 0) seller.hh.owns.splice(i, 1); if (seller.job === L && /^owner/.test(seller.tag)) seller.tag = L.trade || 'manager'; }
    L.owner = p; hh.owns.push(L); L.boughtFor = q; L.boughtOn = S.day;
    S.say(`Shash bought the ${L.title.toLowerCase()} from ${seller?.name || 'its owner'} for ${fmt(q)}.`, 'business', p);
    return `Bought for ${fmt(q, true)}. It's yours.`;
  };
  S.buyHome = H2 => {
    if (H2.owner) return H2.owner === hh ? 'Already yours.' : 'Families own the houses they live in.';
    if (!H2.vacant) return 'Families own the houses they live in. Only empty houses are for sale.';
    const q = S.homePrice(H2).total; if (money() < q) return `It costs ${fmt(q, true)}. Shash has ${fmt(money(), true)}.`;
    spend(q); S.earn(H2.island, q, 'sales of empty houses'); H2.owner = hh; H2.boughtFor = q;
    S.say(`Shash bought the empty ${H2.name.toLowerCase()} from the city for ${fmt(q)}.`, 'business', p);
    return `Bought for ${fmt(q, true)}. Move in, or let a family rent it.`;
  };
  S.buyPlot = q => {
    if (q.used) return q.owner === hh ? 'Already yours.' : 'That plot is taken.';
    const c = S.plotPrice(q).total; if (money() < c) return `It costs ${fmt(c, true)}. Shash has ${fmt(money(), true)}.`;
    spend(c); S.earn(q.island, c, 'sales of public land (plots)'); q.used = 'held'; q.owner = hh; q.boughtFor = c;
    S.say(`Shash bought a plot of land from the city for ${fmt(c)}.`, 'business', p);
    return `Bought for ${fmt(c, true)}. Build on it whenever you like.`;
  };
  S.buildOn = (q, what) => {
    if (q.owner !== hh || q.used !== 'held') return 'Build only on your own empty plot.';
    const c = S.buildCost(what); if (money() < c) return `Building costs ${fmt(c, true)}. Shash has ${fmt(money(), true)}.`;
    spend(c); const builders = S.places.find(L => /builders/.test(L.trade || '') && L.island === q.island); if (builders) { builders.cash += c * .4; builders.earned += c * .4; }
    if (what === 'house') {
      q.used = 'house'; const H2 = In.newHome(q, 'house'); H2.name = "Shash's new house"; H2.cls = 'mid'; H2.vacant = true; H2.owner = hh;
      S.say(`Shash built a house on his plot for ${fmt(c)}.`, 'business', p); return `House built for ${fmt(c, true)}.`;
    }
    q.used = false; const msg = S.build(what, q.island, { backer: hh, plot: q, owner: p, paid: true });
    if (!q.used) { q.used = 'held'; return msg || 'Could not build that here.'; }
    return msg;
  };
  S.moveIn = H2 => {
    if (H2.owner !== hh) return 'Shash can only move into a house he owns.';
    if (hh.home === H2) return 'He already lives here.';
    if (H2.households.length) return 'A family rents it. Wait until it stands empty.';
    const old = hh.home; old.households.splice(old.households.indexOf(hh), 1); if (!old.households.length) old.vacant = true;
    H2.households.push(hh); H2.vacant = false; hh.home = H2; for (const m of hh.members) { if (m.inside === old) m.inside = null; m.next = 0; }
    return `Shash moved into ${H2.name.toLowerCase()}.`;
  };

  // ---- fitting out and running what he owns ----
  S.fitHouse = (H2, key) => {
    const it = HOUSE_ITEMS[key]; if (!it || H2.owner !== hh) return '';
    H2.items ||= {}; if (H2.items[key]) return 'Already fitted.';
    const c = fitPrice(it, H2.island); if (money() < c) return `Costs ${fmt(c, true)}. Shash has ${fmt(money(), true)}.`;
    spend(c); craft(H2.island, it.goods, c); H2.items[key] = c; H2.comfort = (H2.comfort || 0) + it.comfort; if (key === 'strongbox') H2.safe = true;
    return `${it.name}: fitted for ${fmt(c, true)}.`;
  };
  S.fitShop = (L, key) => {
    const it = SHOP_ITEMS[key]; if (!it || L.owner !== p) return '';
    L.items ||= {}; if (L.items[key]) return 'Already fitted.';
    const c = fitPrice(it, L.island); if (money() < c) return `Costs ${fmt(c, true)}. Shash has ${fmt(money(), true)}.`;
    spend(c); craft(L.island, it.goods, c); L.items[key] = c;
    if (it.draw) L.draw = (L.draw || 1) + it.draw; if (it.keep) L.keepBonus = (L.keepBonus || 0) + it.keep; if (it.safe) L.safe = true;
    L.keep = (L.keepSet || 1) * (1 + (L.keepBonus || 0));
    return `${it.name}: fitted for ${fmt(c, true)}.`;
  };
  S.upgradeMine = X => {                                                  // the usual rank upgrade, paid from his purse
    const c = S.upgradeCost(X); if (money() < c) return `Costs ${fmt(c, true)}. Shash has ${fmt(money(), true)}.`;
    const top = Math.max(0, c - hh.savings); p.purse -= top; hh.savings += top; return S.upgrade(X, hh);
  };
  S.setDiet = (H2, k, m) => { if (H2.owner !== hh) return; H2.diet ||= {}; if (m === 1) delete H2.diet[k]; else H2.diet[k] = m; };
  S.setLux = (H2, on) => { if (H2.owner === hh) H2.noLux = !on; };
  S.setRetail = (L, k, on) => {
    if (L.owner !== p) return; L.sells0 ||= [...L.sells]; L.retail ||= [];
    if (on) { if (!L.retail.includes(k)) L.retail.push(k); if (!L.sells.includes(k)) L.sells.push(k); }
    else { L.retail = L.retail.filter(x => x !== k); if (!L.sells0.includes(k) && !L.out?.[k]) L.sells = L.sells.filter(x => x !== k); }
  };
  S.setKeep = (L, v) => { if (L.owner !== p) return; L.keepSet = v; L.keep = v * (1 + (L.keepBonus || 0)); };
  S.setMarkup = (L, v) => { if (L.owner === p) L.markup = v; };
  S.holdings = () => ({ places: S.places.filter(L => L.owner === p), homes: S.homes.filter(H2 => H2.owner === hh), plots: S.plots.filter(q => q.owner === hh && q.used === 'held') });
  return p;
}
