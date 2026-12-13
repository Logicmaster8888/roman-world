// owner.js: the buy and owner panels on the cards. Shash's own card lists his money and holdings; a business, an
// empty house or a 100 m square shows its price and a Buy button; what he owns gets fittings and settings for what
// it buys, stocks and charges. The actions live in player.js; main.js supplies S.ui (refresh, show).
import { GOODS, fmt } from './society.js';
import { HOUSE_ITEMS, SHOP_ITEMS, DIET, RETAIL, KEEP, MARKUP } from './player.js';

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
let note = null;                                                         // the answer to the last button, kept across refreshes
function button(S, txt, fn, { on = false, off = false } = {}) {
  const b = el('button', 'mini' + (on ? ' on' : ''), txt); b.disabled = off;
  b.addEventListener('click', e => { e.stopPropagation(); const r = fn(); if (typeof r === 'string' && r) note = { text: r, at: performance.now() }; S.ui?.refresh?.(); });
  return b;
}
function head(S, box, title) {
  box.append(el('h3', null, title));
  if (note && performance.now() - note.at < 8000) box.append(el('p', 'note', note.text));
}
const row = (...kids) => { const d = el('div', 'orow'); d.append(...kids); return d; };
const gname = k => (GOODS[k]?.name || k).toLowerCase();

export function playerCard(S, p) {
  const box = el('div', 'owner'); if (!S.holdings) return box;
  head(S, box, "Shash's money and holdings");
  const e = S.econ(p.hh.home.island);
  box.append(el('p', null, `${fmt(p.purse, true)} in his purse and ${fmt(Math.max(0, p.hh.savings), true)} in the household chest. Prices on Atlantis are ${e.toFixed(2)}× normal today, so land, houses and businesses cost that much ${e >= 1 ? 'more' : 'less'} too.`));
  const { places, homes, plots } = S.holdings();
  const list = (title, items, line) => { if (!items.length) return; box.append(el('h4', null, title)); for (const x of items) box.append(line(x)); };
  list('Businesses', places, L => row(el('span', null, `${L.title}: about ${fmt(Math.round(L.profitAvg || 0), true)} a day to him${L.boughtFor ? `, bought for ${fmt(L.boughtFor, true)}` : ''}. `), button(S, 'Show', () => S.ui.show(L))));
  list('Houses', homes, H => row(el('span', null, `${H.name}${p.hh.home === H ? ' (his home)' : H.households.length ? `, let to ${H.households[0].name}` : ', empty'}${H.comfort ? `, comfort ${H.comfort}` : ''}${H.rent ? `, rent so far ${fmt(H.rent, true)}` : ''}. `), button(S, 'Show', () => S.ui.show(H))));
  list('Land', plots, q => buildRow(S, q, button(S, 'Show', () => S.ui.show(q))));
  if (!places.length && !homes.length && !plots.length) box.append(el('p', 'hint', 'He owns nothing yet.'));
  box.append(el('p', 'hint', 'To buy: click a shop or workshop, or an empty house, to see its price. For land, turn on Map squares and click a square with open plots.'));
  return box;
}

// building on a plot he owns: a house, or any private business
function buildRow(S, q, ...extra) {
  const d = el('div', 'orow'); d.append(el('span', null, `Plot ${Math.round(q.x)}, ${Math.round(q.z)}${q.farm ? ' (farmland)' : ''}. `), ...extra, button(S, `Build a house · ${fmt(S.buildCost('house'), true)}`, () => S.buildOn(q, 'house')));
  const more = el('details', 'builds'); more.append(el('summary', null, 'Build a business here'));
  for (const [k, B] of Object.entries(S.BUILDS)) if (B.priv) more.append(button(S, `${B.name} · ${fmt(S.buildCost(k), true)}`, () => S.buildOn(q, k)));
  d.append(more); return d;
}

export function ownerCard(S, e) {
  const box = el('div', 'owner'), p = S.player; if (!e || !p || !S.holdings) return box;
  const L = e.place, H = e.home;
  if (L) {
    if (L.owner === p) {
      head(S, box, `Yours: ${L.title}`);
      box.append(el('p', null, `Earns him about ${fmt(Math.round(L.profitAvg || 0), true)} a day. Till ${fmt(L.cash, true)}.${L.boughtFor ? ` Bought for ${fmt(L.boughtFor, true)} on day ${L.boughtOn + 1}.` : ''}`));
      box.append(el('h4', null, 'Fittings'));
      const fit = el('div', 'orow'); for (const [k, it] of Object.entries(SHOP_ITEMS)) fit.append(L.items?.[k] ? el('span', 'chip', `✓ ${it.name}`) : button(S, `${it.name} · ${fmt(S.fitPrice(it, L.island), true)}`, () => S.fitShop(L, k)));
      fit.append(button(S, `Better tools and rooms (next rank) · ${fmt(S.upgradeCost(L), true)}`, () => S.upgradeMine(L))); box.append(fit);
      box.append(el('h4', null, 'What it stocks and sells'));
      const st = el('div', 'orow'); for (const k of RETAIL) if (GOODS[k]) { const on = !!L.retail?.includes(k); st.append(button(S, GOODS[k].name, () => S.setRetail(L, k, !on), { on })); } box.append(st);
      const ins = Object.keys(L.in || {}); if (ins.length) box.append(el('p', 'hint', `Its own trade also buys ${ins.map(gname).join(' and ')} to work with.`));
      const kp = el('div', 'orow'); kp.append(el('span', null, 'Shelves: ')); for (const [n, v] of KEEP) kp.append(button(S, n, () => S.setKeep(L, v), { on: (L.keepSet || 1) === v })); box.append(kp);
      const mk = el('div', 'orow'); mk.append(el('span', null, 'Prices: ')); for (const [n, v] of MARKUP) mk.append(button(S, `${n}${v === 1 ? '' : ` (${v > 1 ? '+' : ''}${Math.round((v - 1) * 100)}%)`}`, () => S.setMarkup(L, v), { on: (L.markup || 1) === v })); box.append(mk);
      box.append(el('p', 'hint', 'Cheaper prices and better fittings bring more customers from further off. Dearer prices earn more on each sale.'));
    } else if (S.forSale(L)) {
      const q = S.priceOf(L);
      head(S, box, `For sale: ${fmt(q.total, true)}`);
      box.append(el('p', null, `What it would cost to build and fit out here today, ${fmt(q.book, true)} (prices ${q.e.toFixed(2)}× normal, this square ${q.loc.toFixed(2)}×), plus about three months of the owner's profit (${fmt(q.earn, true)}), the stock on hand (${fmt(q.stock, true)}) and the till (${fmt(q.till, true)}). The owner wants a tenth on top.`));
      box.append(button(S, S.money() >= q.total ? `Buy it for ${fmt(q.total, true)}` : `Shash has ${fmt(S.money(), true)}: not enough`, () => S.buyPlace(L), { off: S.money() < q.total }));
    }
  }
  if (H) {
    if (H.owner === p.hh) {
      head(S, box, `Yours: ${H.name}`);
      box.append(el('p', null, `${p.hh.home === H ? 'Shash lives here.' : H.households.length ? `Let to ${H.households.map(h => h.name).join(' and ')}. Rent so far ${fmt(H.rent || 0, true)}.` : 'Empty. A family may rent it, or he can move in.'} Comfort ${H.comfort || 0}: every point adds health each night.`));
      if (p.hh.home !== H && !H.households.length) box.append(button(S, 'Move in', () => S.moveIn(H)));
      box.append(el('h4', null, 'Furnish it'));
      const fit = el('div', 'orow'); for (const [k, it] of Object.entries(HOUSE_ITEMS)) fit.append(H.items?.[k] ? el('span', 'chip', `✓ ${it.name}`) : button(S, `${it.name} · ${fmt(S.fitPrice(it, H.island), true)}`, () => S.fitHouse(H, k))); box.append(fit);
      box.append(el('h4', null, 'What the household buys each day'));
      const tb = el('table', 'diet'); for (const k of DIET) if (GOODS[k]) {
        const m = H.diet?.[k] ?? 1, tr = el('tr'), td = el('td'); tr.append(el('th', null, GOODS[k].name));
        for (const [n, v] of [['None', 0], ['Usual', 1], ['Extra', 2]]) td.append(button(S, n, () => S.setDiet(H, k, v), { on: m === v }));
        tr.append(td); tb.append(tr);
      }
      box.append(tb);
      const lx = el('div', 'orow'); lx.append(el('span', null, 'Better things when there is money to spare: '), button(S, 'Yes', () => S.setLux(H, true), { on: !H.noLux }), button(S, 'No', () => S.setLux(H, false), { on: !!H.noLux })); box.append(lx);
    } else if (H.vacant && !H.owner) {
      const q = S.homePrice(H);
      head(S, box, `Empty house for sale: ${fmt(q.total, true)}`);
      box.append(el('p', null, `The city sells empty houses at their value (prices ${q.e.toFixed(2)}× normal, this square ${q.loc.toFixed(2)}×).`));
      box.append(button(S, S.money() >= q.total ? `Buy it for ${fmt(q.total, true)}` : `Shash has ${fmt(S.money(), true)}: not enough`, () => S.buyHome(H), { off: S.money() < q.total }));
    }
  }
  return box;
}

export function plotCard(S, G, c) {
  const box = el('div', 'owner'), p = S.player; if (!p || !S.holdings) return box;
  const free = c.plots.filter(q => !q.used).sort((a, b) => a.price - b.price), mine = c.plots.filter(q => q.owner === p.hh && q.used === 'held');
  if (!free.length && !mine.length) return box;
  head(S, box, 'Land in this square');
  for (const q of mine) box.append(buildRow(S, q, el('span', 'chip', 'Yours')));
  for (const q of free.slice(0, 4)) { const pr = S.plotPrice(q); box.append(row(el('span', null, `Plot ${Math.round(q.x)}, ${Math.round(q.z)}${q.farm ? ' (farmland)' : ''}${q.road ? ', by a road' : ''}: ${fmt(pr.total, true)}. `), button(S, S.money() >= pr.total ? 'Buy' : 'Not enough money', () => S.buyPlot(q), { off: S.money() < pr.total }))); }
  if (free.length) box.append(el('p', 'hint', `Land is priced by how close it is to a town and a road, times the island's prices (${S.econ(c.plots[0].island).toFixed(2)}× normal) and this square (${(S.local ? S.local(c.x, c.z) : 1).toFixed(2)}×).`));
  return box;
}
