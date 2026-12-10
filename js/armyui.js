// armyui.js: the training panel. Pick Rome or Greece, train units (a queue of up to five per side),
// watch them march out to drill, find them on the map or send them home.
import { UNITS, FACTIONS } from './units.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const men = d => d.ship ? `${d.crew} crew` : d.machines ? `${d.machines} machines, ${d.machines * d.crew} crew` : `${d.ranks * d.files} men`;

export function armyPanel(army, { flyTo, goTo }) {
  const root = document.getElementById('army'), body = root.querySelector('.abody'), tabs = [...root.querySelectorAll('.tabs button')];
  let side = 'rome', bars = [];
  tabs.forEach(b => b.addEventListener('click', () => { side = b.dataset.f; render(); }));
  root.querySelector('.x').addEventListener('click', () => close());

  function render() {
    if (root.hidden) return;
    tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.f === side)));
    const F = FACTIONS[side]; body.replaceChildren(); bars = [];
    const top = el('p', 'blurb', F.blurb + ' ');
    const go = el('button', 'mini', `Go to the ${F.place}`); go.addEventListener('click', () => goTo(F.place)); top.append(go);
    body.append(top);
    const q = army.queue[side], full = q.length >= 5;
    body.append(el('h3', null, `In training (${q.length} of 5)`));
    if (!q.length) body.append(el('p', 'blurb', 'Nobody in training. Press Train to start.'));
    q.forEach((it, i) => {
      const row = el('div', 'q'); row.append(el('span', null, UNITS[it.type].name), el('span', 'role', i ? 'waiting' : 'training'));
      const bar = el('div', 'bar'), fill = el('i'); bar.append(fill); row.append(bar); body.append(row); bars.push([fill, it]);
    });
    const life = el('details', 'life'); life.append(el('summary', null, `How a ${side === 'rome' ? 'Roman' : 'Greek'} soldier lived`));
    const dl = el('dl'); for (const [k, v] of Object.entries(F.life)) dl.append(el('dt', null, k), el('dd', null, v)); life.append(dl); body.append(life);
    body.append(el('h3', null, 'Units you can train'));
    for (const [type, d] of Object.entries(UNITS)) {
      if (d.faction !== side) continue;
      const card = el('div', 'unit'), head = el('div');
      head.append(el('b', null, d.name), el('div', 'role', `${d.role} · ${men(d)} · ${d.time} s`));
      const btn = el('button', 'train', 'Train'); btn.disabled = full; btn.setAttribute('aria-label', `Train ${d.name}`);
      btn.addEventListener('click', () => { army.train(type); });
      const more = el('details'); more.append(el('summary', null, 'About this unit'), el('p', null, d.desc));
      card.append(head, btn, more); body.append(card);
    }
    const mine = army.units.filter(u => u.def.faction === side);
    body.append(el('h3', null, `In the field (${mine.length})`));
    for (const u of mine) {
      const row = el('div', 'field'); row.append(el('span', null, `${u.def.name}: ${army.status(u)}`));
      const show = el('button', 'mini', 'Show'); show.addEventListener('click', () => { const p = army.where(u.id); if (p) flyTo({ x: p.x, z: p.z, r: 30, dist: u.def.ship ? 260 : 150 }); });
      const off = el('button', 'mini', u.state === 'leave' ? 'Leaving' : 'Dismiss'); off.disabled = u.state === 'leave'; off.addEventListener('click', () => army.dismiss(u.id));
      row.append(show, off); body.append(row);
    }
    tick();
  }
  function tick() { for (const [fill, it] of bars) fill.style.width = `${Math.min(100, it.t / it.time * 100)}%`; }
  function open(f) { if (f) side = f; root.hidden = false; document.body.classList.add('army'); render(); }
  function close() { root.hidden = true; document.body.classList.remove('army'); }
  army.onChange(render);
  return { open, close, toggle: () => (root.hidden ? open() : close()), tick, get open_() { return !root.hidden; } };
}
