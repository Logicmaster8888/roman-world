// society.js: the people of the islands and their economy, as plain data with no drawing, so it can move to another engine.
//   Coins: 1 aureus (gold) = 25 denarii (silver) = 400 asses (copper). Every sum is kept in asses (a quadrans is a quarter as).
//   Each island has a market. Prices follow supply and demand: what was offered and what was wanted each day.
//   Homes hold households (a family with a shared purse). Every person also carries a purse, an inventory and health points.
//   Every building has a purpose: a home with families, a place of work with an owner and posts to fill, or a monument the city keeps.
//   Places buy their inputs and sell what they make. Farms raise herds that breed, and buy stock when they run short.
//   Taxes: 1% on market sales, harbour dues, tickets at public places, and the tributum collected from each household.
//   Debt: a household that owes too much sends someone to dig at the mine, or to sign on at the gladiator school.
//   Fights use the weapons and armour people carry. Whoever falls wakes at home with an empty purse; the winner takes their things.
//   Enslaved people save a peculium and can buy their freedom, paying the 5% freedom tax (vicesima libertatis).
// citizens.js moves and draws the people; this file decides what they do and keeps the books.
import { rnd, pick } from './kit.js';
import { farms as farmRings, wholeField } from './terrain.js';
import { ITEM, itemStats, isWeapon, isArmour, BODY, BEAST_STATS, xpRank, power, battle, autoresolve, RANKS, POWER, COSTM, MAXRANK, OUTPUT, TOOL, UPKEEP, ELASTIC, rankName, tierOf, CLASSES, DIFFICULTY, SHIP_CLASSES, shipPower, payGrade } from './stats.js';
export { RANKS, rankName } from './stats.js';

export const AS = 1, DENARIUS = 16, AUREUS = 400;
export const DAY = 1200;                                           // seconds of play in one day at normal speed
export function coins(a) { const neg = a < 0, b = Math.abs(a), g = Math.floor(b / AUREUS), s = Math.floor((b - g * AUREUS) / DENARIUS), c = b - g * AUREUS - s * DENARIUS; return { neg, g, s, c }; }
const FR = { .25: '¼', .5: '½', .75: '¾' };
function asText(c) { const w = Math.floor(c + 1e-6), f = Math.round((c - w) * 4) / 4; return f && f < 1 ? `${w || ''}${FR[f]}` : `${Math.round(c)}`; }
export function fmt(a, short = false) {
  const { neg, g, s, c } = coins(Math.round(a * 4) / 4), out = [];
  if (g) out.push(short ? `${g}g` : `${g} ${g === 1 ? 'aureus' : 'aurei'}`);
  if (s) out.push(short ? `${s}s` : `${s} ${s === 1 ? 'denarius' : 'denarii'}`);
  if (c >= .25 || !out.length) { const t = asText(c); out.push(short ? `${t}c` : `${t} ${t === '1' ? 'as' : 'asses'}`); }
  return (neg ? '−' : '') + out.join(short ? ' ' : ', ');
}

// ---------- goods: base price in asses ----------
const g = (name, unit, base, o = {}) => ({ name, unit, base, ...o });
export const GOODS = {
  grain: g('Wheat', 'modius', 12), barley: g('Barley', 'modius', 7), corn: g('Millet (corn)', 'modius', 6), rice: g('Rice (from Egypt)', 'modius', 40, { import: true }),
  bread: g('Bread', 'loaf', 2, { food: true }), fruit: g('Fruit', 'basket', 1, { food: true }), veg: g('Vegetables', 'bunch', 1, { food: true }),
  eggs: g('Eggs', 'dozen', 3, { food: true }), fish: g('Fish', 'fish', 3, { food: true }), meat: g('Meat', 'pound', 6, { food: true }),
  cheese: g('Cheese', 'wedge', 2, { food: true }), garum: g('Garum (fish sauce)', 'jar', 12), meal: g('Hot meal', 'bowl', 3, { food: true }),
  oil: g('Olive oil', 'sextarius', 4), wine: g('Wine', 'jug', 2),
  wool: g('Wool', 'fleece', 16), cloth: g('Cloth', 'bolt', 64), clothes: g('Tunic', 'tunic', 120), hides: g('Hides', 'hide', 20), leather: g('Leather', 'skin', 40), shoes: g('Sandals', 'pair', 40),
  pottery: g('Pottery', 'jar', 4), vases: g('Painted vase', 'vase', 64), statues: g('Marble statue', 'statue', 3200), paintings: g('Painted panel', 'panel', 320),
  perfume: g('Perfume', 'flask', 48), potions: g('Potions', 'phial', 64),
  timber: g('Timber', 'beam', 40), charcoal: g('Charcoal', 'sack', 6), marble: g('Marble', 'block', 200),
  ironOre: g('Iron ore', 'basket', 24), copperOre: g('Copper ore', 'basket', 32), silverOre: g('Silver ore', 'basket', 160), goldOre: g('Gold ore', 'basket', 800),
  iron: g('Iron bars', 'bar', 64), bronze: g('Bronze ingots', 'ingot', 96),
  tools: g('Tools', 'tool', 120), weapons: g('Swords and spears', 'weapon', 400), shields: g('Shields', 'shield', 320), armour: g('Armour', 'cuirass', 1600), helmets: g('Helmets', 'helmet', 480),
  lavaBlades: g('Lava-forged blades', 'blade', 3200), building: g('Building work', 'day of work', 64),
  jewellery: g('Gold jewellery', 'piece', 1200), signets: g('Signet rings', 'ring', 400), glass: g('Glassware', 'cup', 12), purple: g('Purple-dyed cloth', 'bolt', 640),
  sheep: g('Sheep', 'head', 160, { animal: true }), pigs: g('Pigs', 'head', 200, { animal: true }), cattle: g('Oxen', 'head', 1600, { animal: true }), goats: g('Goats', 'head', 120, { animal: true }),
  chickens: g('Chickens', 'bird', 6, { animal: true }), horses: g('Horses', 'head', 3200, { animal: true }), mules: g('Mules', 'head', 1400, { animal: true }), tack: g('Saddle and bridle', 'set', 180),
  grapes: g('Grapes', 'basket', 1), olives: g('Olives', 'jar', 2, { food: true }), salt: g('Salt', 'modius', 4), honey: g('Honey', 'jar', 8, { food: true }), wax: g('Beeswax', 'cake', 10),
  rope: g('Rope', 'coil', 12), tiles: g('Roof tiles', 'stack', 8), bronzeware: g('Bronze lamps and pots', 'piece', 80), herbs: g('Herbs', 'bunch', 2), water: g('Water (from the fountains)', 'jar', .25),
  papyrus: g('Papyrus (from Egypt)', 'roll', 16, { import: true }), incense: g('Incense (from Arabia)', 'pound', 40, { import: true }), scrolls: g('Books (scrolls)', 'scroll', 120),
  votives: g('Votive figurines', 'figure', 3), garlands: g('Flower garlands', 'garland', 1), charms: g('Charms and amulets', 'charm', 8), crystals: g('Crystals', 'stone', 400),
  dogs: g('Hounds', 'dog', 80, { animal: true }), cats: g('Cats', 'cat', 24, { animal: true }), wolves: g('Wolves (for the arena hunts)', 'wolf', 400, { animal: true }),
};
const FOODS = ['bread', 'fruit', 'veg', 'eggs', 'fish', 'meat', 'cheese'];
// services: paid on the spot, nothing kept. They have prices that move with supply (staffed posts) and demand (customers) like goods.
// Tickets: what a public place charges at the door (0 = free tokens paid by the sponsor of the games).
export const SERVICES = { bath: { name: 'a bath', price: .25, hp: 4 }, haircut: { name: 'a shave', price: 2, hp: 0 }, doctor: { name: 'a doctor', price: 32, hp: 35 }, lesson: { name: 'a lesson', price: 8, hp: 0 }, prayer: { name: 'an offering', price: 2, hp: 1 }, laundry: { name: 'washing at the fullery', price: 4, hp: 0 }, massage: { name: 'a massage', price: 2, hp: 3 },
  escort: { name: 'an armed escort', price: 16, hp: 0 }, writing: { name: 'a letter or contract written', price: 4, hp: 0 }, counsel: { name: 'legal advice', price: 32, hp: 0 }, storage: { name: 'storage in a warehouse', price: 4, hp: 0 },
  repair: { name: 'repairs to a boat', price: 24, hp: 0 }, exchange: { name: 'money changing', price: 1, hp: 0 }, training: { name: 'a session at the gymnasium', price: 2, hp: 3 }, horoscope: { name: 'a horoscope', price: 8, hp: 0 } };
for (const [k, v] of Object.entries(SERVICES)) GOODS['svc_' + k] = { name: v.name[0].toUpperCase() + v.name.slice(1).replace(/^An? /, '').replace(/^A /, ''), unit: 'visit', base: v.price, svc: k };
// every good is Common (staples), Uncommon or Rare: it decides how sharply its price answers supply and demand
const UNCOMMON = ['mules', 'tack', 'meat', 'garum', 'clothes', 'leather', 'iron', 'bronze', 'copperOre', 'silverOre', 'weapons', 'shields', 'helmets', 'tools', 'glass', 'sheep', 'pigs', 'goats', 'dogs', 'cats', 'vases', 'rice', 'marble', 'cheese', 'svc_doctor', 'svc_lesson', 'svc_massage', 'svc_bath', 'honey', 'wax', 'bronzeware', 'scrolls', 'incense', 'papyrus', 'charms', 'svc_counsel', 'svc_escort', 'svc_horoscope', 'svc_repair'];
const RARE = ['armour', 'lavaBlades', 'jewellery', 'signets', 'purple', 'statues', 'paintings', 'perfume', 'potions', 'horses', 'cattle', 'wolves', 'goldOre', 'crystals'];
for (const [k, G] of Object.entries(GOODS)) G.t = RARE.includes(k) ? 2 : UNCOMMON.includes(k) ? 1 : 0;

// ---------- weapons and armour: their stat lines live in stats.js ----------
export const WEAPONS = Object.fromEntries(Object.entries(ITEM).filter(([, v]) => v.slot === 'weapon'));
export const ARMOUR = Object.fromEntries(Object.entries(ITEM).filter(([, v]) => v.slot !== 'weapon'));
// creatures that can be hunted: their strength, the governor's bounty and the loot only they carry
// stat lines come from stats.js (BEAST_STATS) plus the natural weapon; hits decide how many wounds they take
export const CREATURES = {
  minotaur: { name: 'the Minotaur', island: 'crete', weapon: 'horns of the Minotaur', bounty: 50 * 400, loot: ['Minotaur\'s horns', 'labrys (double axe)'], back: 8, where: 'in the Labyrinth', ground: null },
  ketos: { name: 'the sea monster (ketos)', island: 'atlantis', weapon: 'jaws of the sea monster', bounty: 80 * 400, loot: ['ketos scales', 'ketos-tooth spear'], back: 12, where: 'off the north coast', sea: true, ground: 'sea' },
  wolf: { name: 'the wolf pack', island: 'aeaea', weapon: 'wolf\'s jaws', bounty: 2 * 16, loot: ['wolf pelt'], back: 1, where: 'on the Isle of Witches', pack: 4, ground: 'forest' },
  boar: { name: 'a wild boar', island: 'atlantis', weapon: 'boar\'s tusks', bounty: 3 * 16, loot: ['boar tusks'], meat: 40, back: 1, where: 'in the western woods', ground: 'forest' },
  bull: { name: 'the white bull of Crete', island: 'crete', weapon: 'bull\'s horns', bounty: 20 * 400, loot: ['bull hide'], meat: 120, back: 6, where: 'in the hills of Crete', ground: 'scrub' },
  shark: { name: 'a shark', island: 'atlantis', weapon: 'shark\'s teeth', bounty: 4 * 16, loot: ['shark skin'], meat: 30, back: 1, where: 'in the fishing grounds', sea: true, ground: 'sea' },
  whale: { name: 'a sperm whale', island: 'atlantis', weapon: 'whale\'s flukes', bounty: 0, loot: ['ambergris', 'whalebone'], meat: 400, back: 3, where: 'off the east coast', sea: true, ground: 'sea', prey: true },
  scylla: { name: 'Scylla', island: 'atlantis', weapon: 'six heads of Scylla', bounty: 120 * 400, loot: ['scales of Scylla', 'serpent-fang dagger'], back: 14, where: 'in the narrows below her rock', sea: true, ground: 'sea' },
  serpent: { name: 'the sea serpent (drakon)', island: 'crete', weapon: 'coils of the sea serpent', bounty: 60 * 400, loot: ['serpent scales', 'serpent-fang dagger'], back: 10, where: 'off the Cretan coast', sea: true, ground: 'sea' },
  triton: { name: 'Triton, herald of the sea', island: 'atlantis', weapon: 'trident of Triton', bounty: 0, loot: [], back: 99, where: 'in the deep water beyond the harbour', sea: true, ground: 'sea', peaceful: true },
};
for (const [k, c] of Object.entries(CREATURES)) Object.assign(c, { key: k, ...BEAST_STATS[k] });
// three tiers for anything that can be upgraded: buildings, homes, ships, weapons and armour
export const TIERS = RANKS;
export const itemName = ([it, n, r]) => `${it}${r ? ` (${rankName(r)})` : ''}${n > 1 ? ` ×${n}` : ''}`;
// what loose things are worth, for loot and the black market
const ITEMS = { 'shark skin': 60, ambergris: 4000, whalebone: 300, 'scales of Scylla': 6000, 'serpent scales': 3000, 'Minotaur\'s horns': 4000, 'ketos scales': 2400, 'wolf pelt': 80, 'boar tusks': 60, 'bull hide': 120, 'gold ring': 800, 'gold earrings': 600, 'seal ring': 400, 'silver cup': 320, 'tunic': 120, 'sandals': 40, 'caligae (boots)': 60 };
const itemBase = it => { const d = ITEM[it]; if (!d) return 20; return d.slot === 'weapon' ? ((d.atk || 0) + (d.miss || 0) * .6 + (d.chg || 0) * .3 + 2) * 40 : ((d.arm || 0) + (d.shd || 0) + (d.def || 0) + .5) * 160; };
export const worth = (it, r = 0) => (GOODS[it]?.base ?? ITEMS[it] ?? itemBase(it)) * COSTM[r || 0];

// ---------- what each kind of place does ----------
//   staff: posts to fill; wage: asses a day; out: goods one worker makes in a day; in: inputs per unit of output; sells: goods sold here
//   retail: bought from the market and sold on; service: sold on the spot; ticket: asses at the door; herd: animals a farm keeps
const P = (o) => ({ staff: 2, wage: 16, out: {}, in: {}, sells: [], ...o });
const SHOPS = {
  baker: P({ trade: 'baker', title: 'Bakery (pistrinum)', staff: 3, wage: 18, out: { bread: 220 }, in: { grain: .1 }, sells: ['bread'] }),
  greengrocer: P({ trade: 'greengrocer', title: 'Greengrocer', staff: 1, retail: ['fruit', 'veg'], sells: ['fruit', 'veg'] }),
  butcher: P({ trade: 'butcher', title: 'Butcher (lanius)', staff: 2, wage: 18, out: { meat: 30 }, in: { pigs: .02, sheep: .01 }, sells: ['meat'] }),
  fishmonger: P({ trade: 'fishmonger', title: 'Fishmonger', staff: 1, retail: ['fish', 'garum', 'salt'], sells: ['fish', 'garum', 'salt'] }),
  cheesemonger: P({ trade: 'cheesemonger', title: 'Cheese shop', staff: 1, retail: ['cheese'], sells: ['cheese'] }),
  poulterer: P({ trade: 'poulterer', title: 'Poultry and eggs', staff: 1, retail: ['eggs', 'chickens'], sells: ['eggs', 'chickens'] }),
  grainSeller: P({ trade: 'grain dealer', title: 'Grain dealer (frumentarius)', staff: 1, retail: ['grain', 'barley', 'corn', 'rice'], sells: ['grain', 'barley', 'corn', 'rice'] }),
  potter: P({ trade: 'potter', title: 'Potter', staff: 2, out: { pottery: 14 }, sells: ['pottery'] }),
  vasePainter: P({ trade: 'vase painter', title: 'Vase painter', staff: 1, wage: 20, out: { vases: 1 }, in: { pottery: 1 }, sells: ['vases'] }),
  sculptor: P({ trade: 'sculptor', title: 'Sculptor\'s workshop', staff: 2, wage: 28, out: { statues: .06 }, in: { marble: 2 }, sells: ['statues'] }),
  painter: P({ trade: 'painter', title: 'Painter\'s studio (pictor)', staff: 1, wage: 24, out: { paintings: .3 }, in: { oil: .3, wax: .3 }, sells: ['paintings'] }),
  cobbler: P({ trade: 'cobbler', title: 'Cobbler (sutor)', staff: 1, wage: 20, out: { shoes: 3 }, in: { leather: .5 }, sells: ['shoes'] }),
  weaver: P({ trade: 'weaver', title: 'Weaver', staff: 2, out: { cloth: 1 }, in: { wool: 3 }, sells: ['cloth'] }),
  tailor: P({ trade: 'tailor', title: 'Tailor (vestiarius)', staff: 1, wage: 20, out: { clothes: 1 }, in: { cloth: .5 }, sells: ['clothes'] }),
  barber: P({ trade: 'barber', title: 'Barber (tonsor)', staff: 1, service: 'haircut' }),
  perfumer: P({ trade: 'perfumer', title: 'Perfumer (unguentarius)', staff: 1, wage: 20, out: { perfume: 4 }, in: { oil: .6 }, sells: ['perfume'] }),
  doctor: P({ trade: 'doctor', title: 'Doctor\'s shop (taberna medica)', staff: 1, wage: 40, service: 'doctor' }),
  teacher: P({ trade: 'teacher', title: 'School (ludus litterarius)', staff: 1, wage: 20, service: 'lesson' }),
  wineshop: P({ trade: 'wine seller', title: 'Wine shop', staff: 1, retail: ['wine'], sells: ['wine'] }),
  animalDealer: P({ trade: 'animal dealer', title: 'Animal dealer', staff: 2, retail: ['dogs', 'cats', 'goats', 'chickens', 'sheep', 'pigs'], sells: ['dogs', 'cats', 'wolves', 'goats', 'chickens', 'sheep', 'pigs'] }),
  goldsmith: P({ trade: 'goldsmith (aurifex)', title: 'Goldsmith (aurifex)', staff: 1, wage: 32, out: { jewellery: .4 }, in: { goldOre: .3 }, sells: ['jewellery'] }),
  gemEngraver: P({ trade: 'gem engraver (scalptor)', title: 'Gem engraver (scalptor)', staff: 1, wage: 28, out: { signets: .5 }, in: { goldOre: .1 }, sells: ['signets'] }),
  glassblower: P({ trade: 'glassblower (vitrarius)', title: 'Glassblower (vitrarius)', staff: 2, wage: 22, out: { glass: 6 }, in: { charcoal: .5 }, sells: ['glass'] }),
  fuller: P({ trade: 'fuller (fullo)', title: 'Fullery (fullonica)', staff: 2, wage: 16, service: 'laundry' }),
  dyer: P({ trade: 'dyer (tinctor)', title: 'Dyer (tinctor)', staff: 2, wage: 20, out: { purple: .5 }, in: { cloth: 1 }, sells: ['purple'] }),
  builders: P({ trade: 'builder', title: 'Builders\' yard', staff: 5, wage: 20, out: { building: 1 }, in: { timber: .3, marble: .1, tiles: .3 }, roles: [['stonemason (lapidarius)', 1, 22], ['bricklayer (structor)', 1, 18], ['carpenter (faber tignarius)', 1, 20], ['fresco painter (pictor)', 1, 24], ['mosaicist (musivarius)', 1, 26]] }),
  banker: P({ trade: 'banker (argentarius)', title: 'Banker\'s table (argentaria)', staff: 1, wage: 40, bank: true, note: 'Bankers tested coins, changed foreign money, took deposits and lent to ship owners at high interest, because a lost ship meant a lost loan.' }),
};
const SHOP_KINDS = Object.keys(SHOPS);
// how often each kind turns up in a row of shops (tabernae): bakers and greengrocers everywhere, banks and gem engravers rare
const SHOP_MIX = ['baker', 'baker', 'baker', 'baker', 'greengrocer', 'greengrocer', 'greengrocer', 'butcher', 'fishmonger', 'cheesemonger', 'poulterer', 'grainSeller', 'wineshop', 'wineshop', 'potter', 'cobbler', 'weaver', 'tailor', 'barber', 'perfumer', 'doctor', 'teacher', 'animalDealer', 'goldsmith', 'glassblower', 'fuller', 'dyer', 'banker', 'builders', 'vasePainter', 'sculptor', 'painter', 'gemEngraver'];
const COOK = P({ trade: 'cook', title: 'Cookshop', staff: 2, wage: 18, out: { meal: 40 }, in: { bread: .2, veg: .2, meat: .05, fish: .05 }, sells: ['meal', 'wine'], retailToo: ['wine'] });
const MARKET = P({ trade: 'merchant', market: true, staff: 3, wage: 20, sells: [...FOODS, 'oil', 'wine', 'garum', 'pottery', 'cloth', 'shoes', 'grain', 'barley', 'corn', 'rice', 'olives', 'honey', 'salt', 'herbs', 'garlands'] });
const GUARD = P({ trade: 'guard', staff: 2, wage: 16, public: true, guard: true });
const KEEP = (trade, o = {}) => P({ trade, staff: 1, wage: 12, public: true, ...o });
// every building name is matched here, top first. mon = a monument: no posts, kept by the city.
const TYPES = [
  // the countryside workplaces (industry.js): each buys its inputs at the market and sells what it makes
  [/^Winery$|^Olive farm$|^Wizards' quarter$|^Raiders' camp$|^Frontier fort$|^Archanes$|^Terraces$|^Forge of Vulcan$|^Salt store$|^Honey house$|^Dyer's shed$|^Miners' camp$/, { mon: true }],
  [/^Vineyard$/, P({ trade: 'vine dresser', staff: 4, wage: 14, out: { grapes: 40 }, outdoor: true, farm: true, sells: ['grapes'], uses: { tools: .02 } })],
  [/^Press house$/, P({ trade: 'vintner', title: 'Press house (torcularium)', staff: 3, wage: 16, out: { wine: 40 }, in: { grapes: .5 }, sells: ['wine'], uses: { pottery: .3 } })],
  [/^Wine cellar$/, P({ trade: 'wine merchant', staff: 1, wage: 18, retail: ['wine'], sells: ['wine'] })],
  [/^Olive grove$/, P({ trade: 'olive picker', staff: 3, wage: 14, out: { olives: 30 }, outdoor: true, farm: true, sells: ['olives'], uses: { tools: .02 } })],
  [/^Olive press$/, P({ trade: 'oil presser', staff: 2, wage: 16, out: { oil: 30 }, in: { olives: .8 }, sells: ['oil'], uses: { rope: .05 } })],
  [/^Oil store$/, P({ trade: 'oil merchant', staff: 1, wage: 18, retail: ['oil', 'olives'], sells: ['oil', 'olives'] })],
  [/^Lava forge hall$/, P({ trade: 'lava smith', staff: 3, wage: 32, out: { lavaBlades: .15, weapons: .6 }, in: { iron: 1.5 }, sells: ['lavaBlades', 'weapons'], onsite: true })],
  [/^Stonemasons' yard$/, P({ trade: 'stonemason', title: 'Stonemasons\' yard (officina lapidaria)', staff: 4, wage: 22, out: { building: 1.2 }, in: { marble: .25 }, sells: ['building'], outdoor: true, roles: [['stonemason (lapidarius)', 3, 22], ['sculptor (marmorarius)', 1, 28]] })],
  [/^Potters' kilns$/, P({ trade: 'potter', title: 'Potters\' kilns (figlina)', staff: 4, wage: 16, out: { pottery: 14, tiles: 5 }, in: { charcoal: .1 }, sells: ['pottery', 'tiles'], outdoor: true, roles: [['potter (figulus)', 3, 16], ['tile maker', 1, 14]] })],
  [/^Glassworks$/, P({ trade: 'glassblower (vitrarius)', title: 'Glassworks (officina vitraria)', staff: 3, wage: 22, out: { glass: 6 }, in: { charcoal: .5 }, sells: ['glass'] })],
  [/^Dye works$/, P({ trade: 'dyer (tinctor)', title: 'Purple dye works', staff: 4, wage: 20, out: { purple: .5 }, in: { cloth: 1, salt: .3 }, sells: ['purple'], outdoor: true, onsite: true })],
  [/^Salt pans$/, P({ trade: 'salt maker (salinator)', staff: 4, wage: 14, out: { salt: 20 }, outdoor: true, onsite: true, sells: ['salt'], uses: { tools: .02 } })],
  [/^Ropewalk$/, P({ trade: 'rope maker', staff: 4, wage: 16, out: { rope: 5 }, outdoor: true, sells: ['rope'], uses: { tools: .02 } })],
  [/^Apiary$/, P({ trade: 'beekeeper (apiarius)', staff: 2, wage: 14, out: { honey: 6, wax: 1.5 }, outdoor: true, farm: true, sells: ['honey', 'wax'], uses: { pottery: .2 } })],
  [/^Bronze foundry$/, P({ trade: 'bronze caster', staff: 3, wage: 26, out: { bronzeware: 1 }, in: { bronze: .5, charcoal: 1 }, sells: ['bronzeware'] })],
  [/^Fullery$/, P({ trade: 'fuller (fullo)', title: 'Fullery (fullonica)', staff: 4, wage: 16, service: 'laundry', uses: { water: 4, salt: .2 } })],
  [/^Horse market$|^Auction block$/, P({ trade: 'horse dealer', staff: 2, wage: 30, retail: ['horses', 'mules', 'tack'], sells: ['horses', 'mules', 'tack'], uses: { barley: 1 }, outdoor: true })],
  [/^Saddler$/, P({ trade: 'saddler', staff: 2, wage: 22, out: { tack: .5 }, in: { leather: 1.5 }, sells: ['tack'] })],
  [/^Mule pen$|^Dealer's stable$/, P({ trade: 'groom', staff: 1, wage: 12, retail: ['mules'], sells: ['mules'], uses: { barley: .5 }, outdoor: true })],
  [/^Loot pile$/, P({ trade: 'fence', staff: 1, black: true, raider: true, retail: ['bread', 'wine'], sells: ['bread', 'wine'] })],
  [/^Fort tower$/, P({ trade: 'guard', staff: 2, wage: 16, public: true, guard: true, fort: true })],
  [/^Fort barracks$|^Fort headquarters$/, P({ trade: 'soldier', staff: 4, wage: 18, public: true, guard: true, fort: true, service: 'escort', uses: { bread: 2, weapons: .01 } })],
  [/^Library of the magi$/, P({ trade: 'librarian of the magi', staff: 2, wage: 24, out: { scrolls: .3 }, in: { papyrus: 2 }, sells: ['scrolls'], ticket: 1, leisure: true, roles: [['librarian of the magi', 1, 24], ['copyist (librarius)', 1, 18]] })],
  [/^Potion shop$/, P({ trade: 'potion seller', staff: 1, wage: 20, out: { potions: 2 }, in: { herbs: 1, honey: .2 }, sells: ['potions'] })],
  [/^Herb garden$/, P({ trade: 'herbalist', staff: 2, wage: 14, out: { herbs: 8, veg: 3, fruit: 2 }, outdoor: true, farm: true, sells: ['herbs'] })],
  [/^Star tower$/, P({ trade: 'astrologer', staff: 1, wage: 28, service: 'horoscope', uses: { papyrus: .1, oil: .2 }, leisure: true, ticket: .5 })],
  [/^Crystal grotto$/, P({ trade: 'crystal cutter', staff: 1, wage: 24, out: { crystals: .05 }, sells: ['crystals'], onsite: true, uses: { tools: .02 } })],
  [/^Wizards' market$|^Witches' market$|^Village market$/, MARKET],
  [/^Bakery$/, SHOPS.baker],
  [/^Potter's workshop$/, SHOPS.potter],
  [/^Village shrine$/, P({ trade: 'priest', staff: 1, wage: 14, public: true, service: 'prayer', leisure: true })],
  [/^Popina$|^Thermopolium$|^Kapelion$|^Beach taverna$|^Mountain inn$/, { ...COOK, title: null }],
  [/^Pirates' tavern$/, { ...COOK, title: null, pirate: true }],
  [/^Macellum$|^Bazaar$|^Agora$|^Harbour market$|^Trajan's Market$|^Forum$|^Animal market$/, MARKET],
  [/^Fish stall$/, P({ trade: 'fishmonger', staff: 1, retail: ['fish'], sells: ['fish'] })],
  [/^Salting vats$|^Smokehouse$/, P({ trade: 'fish salter', staff: 2, out: { garum: 4 }, in: { fish: 2, salt: .4 }, onsite: true })],
  [/^Gutting tables$|^Net racks$/, P({ trade: 'fisher', staff: 2, out: { fish: 10 }, outdoor: true, onsite: true })],
  [/^Blacksmith$/, P({ trade: 'smith', staff: 4, wage: 24, out: { tools: 1, weapons: .5, shields: .4 }, in: { iron: .6, charcoal: 2 }, sells: ['tools', 'weapons', 'shields'] })],
  [/^Armorer$/, P({ trade: 'armourer', staff: 2, wage: 28, out: { armour: .2, helmets: .4 }, in: { iron: 2, bronze: 1, leather: 1 }, sells: ['armour', 'helmets'] })],
  [/^Leather works$/, P({ trade: 'tanner', staff: 3, out: { leather: 4 }, in: { hides: 1 } })],
  [/^Smelter$/, P({ trade: 'smelter', staff: 3, wage: 22, out: { iron: 2, bronze: .6 }, in: { ironOre: 1.2, copperOre: .6, charcoal: 2 }, onsite: true })],
  [/^Mint$/, P({ trade: 'moneyer', public: true, staff: 6, wage: 24, mint: true })],
  [/^Striking hall$|^Temple of Juno Moneta$/, KEEP('moneyer')],
  [/^Mine$/, P({ trade: 'gold miner', staff: 10, wage: 20, out: { goldOre: .12 }, outdoor: true, onsite: true, title: 'Gold mine' })],
  [/^Silver mine$/, P({ trade: 'silver miner', staff: 8, wage: 20, out: { silverOre: .3 }, outdoor: true, onsite: true })],
  [/^Copper mine$/, P({ trade: 'copper miner', staff: 8, wage: 18, out: { copperOre: 3 }, outdoor: true, onsite: true })],
  [/^Iron mine$/, P({ trade: 'iron miner', staff: 8, wage: 18, out: { ironOre: 4 }, outdoor: true, onsite: true })],
  [/^Marble quarry$/, P({ trade: 'quarryman', staff: 6, wage: 18, out: { marble: 1 }, outdoor: true, onsite: true })],
  [/^Gold store$/, GUARD],
  [/^Logging camp$|^Sawmill$|^Sawpit$/, P({ trade: 'logger', staff: 4, out: { timber: 2 }, outdoor: true, onsite: true })],
  [/^Charcoal mound$/, P({ trade: 'charcoal burner', staff: 1, out: { charcoal: 16 }, in: { timber: .08 }, outdoor: true, onsite: true })],
  [/^Fishing cove$|^Fishing grounds$/, P({ trade: 'fisher', staff: 6, out: { fish: 14 }, outdoor: true, onsite: true })],
  [/^Hunting lodge$|^Archery range$/, P({ trade: 'hunter', staff: 3, out: { meat: 6, hides: 1 }, outdoor: true, onsite: true })],
  [/^Farm villa$/, P({ trade: 'farmer', staff: 6, wage: 14, out: { grain: 5, barley: 2, corn: 2, fruit: 6, veg: 6, grapes: 3, olives: 2 }, outdoor: true, farm: true, herd: { sheep: 14, goats: 6, pigs: 6, chickens: 40, cattle: 2 } })],
  [/^Farmhouse$/, P({ trade: 'farmer', staff: 2, wage: 14, out: { grain: 4, corn: 2, veg: 5, fruit: 3 }, outdoor: true, farm: true, herd: { chickens: 30, goats: 4, pigs: 3 } })],
  [/^Terrace farm$/, P({ trade: 'farmer', staff: 4, wage: 14, out: { grain: 3, barley: 3, fruit: 4 }, outdoor: true, farm: true, herd: { goats: 10, chickens: 20 } })],
  [/^Wine press$/, P({ trade: 'vintner', staff: 1, out: { wine: 30 }, in: { grapes: .5 }, outdoor: true, farm: true })],
  [/^Olive mill$/, P({ trade: 'oil presser', staff: 1, out: { oil: 14 }, in: { olives: .8 }, outdoor: true, farm: true })],
  [/^Horse farm$|^Stable$/, P({ trade: 'groom', staff: 3, out: { horses: .04, mules: .03 }, outdoor: true, onsite: true })],
  [/^Pigsty$/, P({ trade: 'swineherd', staff: 1, out: { pigs: .3 }, outdoor: true, onsite: true })],
  [/^Shipyard$|^Navy yard$|^Arsenal$|^Ship sheds$|^Arch of the Shipwrights$/, P({ trade: 'shipwright', staff: 4, wage: 24, public: true, service: 'repair', uses: { timber: 2, rope: .5 } })],
  [/^Harbour$|^Horrea$|^Amnisos$|^West Magazines$/, P({ trade: 'porter', staff: 4, wage: 14, public: true })],
  [/^Customs house$|^Treasury$|^Pay table$|^Ship master's office$/, P({ trade: 'clerk', staff: 2, wage: 20, public: true })],
  [/^Thermae$|^Balnea$|^Great Baths$/, P({ trade: 'bath attendant', staff: 2, wage: 12, service: 'bath', public: true, ticket: .25, leisure: true })],
  [/^Infirmary$|^Valetudinarium$|^City infirmary$/, P({ trade: 'doctor', staff: 2, wage: 40, service: 'doctor', public: true })],
  [/^Temple|^Parthenon$|^Erechtheion$|^Shrine|^Altar|^Tripartite Shrine$|^Village shrine$/, P({ trade: 'priest', staff: 1, wage: 16, public: true, service: 'prayer', leisure: true })],
  [/^Great Library$|^Scriptorium$|^Greek Library$|^Latin Library$|^Reading hall$/, P({ trade: 'scribe', staff: 2, wage: 20, public: true, ticket: 1, leisure: true })],
  [/^Library facade$/, KEEP('librarian')],
  [/^Lecture hall$|^Lesche$|^Scholars' garden$/, P({ trade: 'philosopher', staff: 1, wage: 20, service: 'lesson' })],
  [/^Basilica$|^Tribunal$|^Village hall$/, P({ trade: 'lawyer', staff: 2, wage: 40, public: true })],
  [/^Governor's palace$/, P({ trade: 'governor\'s clerk', staff: 3, wage: 32, public: true, seat: 'atlantis' })],
  [/^Palace of Knossos$/, P({ trade: 'governor\'s clerk', staff: 2, wage: 28, public: true, seat: 'crete' })],
  [/^Hall of Circe$/, P({ trade: 'witch', staff: 2, out: { potions: 2 }, in: { herbs: 1 }, sells: ['potions'], onsite: true, seat: 'aeaea' })],
  [/^Wizard's tower$/, P({ trade: 'wizard', staff: 1, wage: 30, out: { potions: 1 }, in: { herbs: .5, crystals: .01 }, sells: ['potions'], onsite: true, seat: 'magi' })],
  [/^Throne Room$|^Queen's Megaron$|^Hall of the Double Axes$|^Grand Staircase$|^North Pillar Hall$|^Villa of the Lilies$/, KEEP('palace servant')],
  [/^East wing workshops$/, SHOPS.potter],
  [/^Theatre$|^Theatre of Epidaurus$|^Skene$/, P({ trade: 'actor', staff: 3, wage: 20, public: true, ticket: 5, greek: true, leisure: true })],     // two obols at a Greek theatre
  [/^Theatre of Marcellus$|^Scaenae frons$|^Maritime Theatre$|^Theatral Area$/, P({ trade: 'actor', staff: 3, wage: 20, public: true, ticket: 3, leisure: true })],
  [/^Amphitheatre$|^Imperial box$/, P({ trade: 'arena hand', staff: 3, wage: 16, arena: true, ticket: 4, leisure: true })],
  [/^Gladiator school$/, P({ trade: 'trainer', staff: 2, wage: 24, ludus: true })],
  [/^Gladiators' cells$/, KEEP('gladiator', { staff: 0, public: false })],
  [/^Gymnasium$|^Spartan agoge$|^Palaestra$|^Platanistas$|^Campus Martius$|^Sailors' training camp$|^Rowing frame$/, P({ trade: 'trainer', staff: 1, wage: 20, public: true })],
  [/^Barracks$|^Army camp$|^Armamentarium$|^Armory$|^Barracks of the herds$|^Mess hall/, P({ trade: 'quartermaster', staff: 1, wage: 20, public: true })],
  [/^Pirates' grotto$/, P({ trade: 'fence', staff: 1, black: true, sells: [] })],
  [/^Captain's tent$|^Lookout$/, P({ trade: 'pirate', staff: 2, wage: 10, pirate: true })],
  [/^Witches' village$/, P({ trade: 'witch', staff: 2, out: { potions: 2, herbs: 4 }, in: { herbs: .5 }, sells: ['potions'], onsite: true })],
  [/^Wizard camp$/, P({ trade: 'apprentice', staff: 2, wage: 12, onsite: true })],
  [/^Labyrinth of the Minotaur$/, P({ trade: 'guide', staff: 2, wage: 14, public: true, ticket: 4, leisure: true })],
  [/Wall tower$|^City wall$|gate$|Gate$|^Fort tower$|^Harbour tower$|^Altar tower$|^Pharos$|^Palisade$|^North Entrance$|^South Propylaeum$|^Propylaia$|^West Porch$/, GUARD],
  [/^Fountain$|^Krene$|^Well$|^Castellum aquae$|^Aqueduct$|^Spring house$|^Settling tank$|^Spring lake$/, KEEP('water keeper (aquarius)')],
  [/^Latrinae$/, KEEP('latrine keeper', { ticket: .25 })],
  [/^Garden$|^Canopus$|^Pecile$|^Kolonos hill$/, KEEP('gardener')],
  [/^Portico$|^North stoa$|^West stoa$|^Stoa of Attalos$|^Great Hemicycle$|^Great Hall$/, P({ trade: 'merchant', staff: 2, wage: 18, retail: ['oil', 'wine', 'pottery'], sells: ['oil', 'wine', 'pottery', 'cloth'] })],
  [/^Tower of the Winds$/, KEEP('keeper of the water clock')],
  [/^Imperial Palace$|^Hadrian's Villa$/, KEEP('house servant', { staff: 3, public: false })],
  [/^Shipwreck$/, P({ trade: 'salvage diver (urinator)', staff: 2, wage: 18, out: { timber: .4, wine: 1.5, oil: 1 }, outdoor: true, note: 'Roman salvage divers (urinatores) worked wrecks for a share of what they brought up.' })],
  [/^Acropolis$|^Kouloures$|^Processional way$|^Mountain stairs$|^Boardwalk$|beach$|^Rocks of the Sirens$|^Charybdis$|^The Minotaur$|^Naval harbour$|Smith's bench|for sale$/, { mon: true }],
  [/Statue|statue|Herm|Hero of|Bronze|column|Column|Athena Promachos|Golden Poseidon|^Herakles$|^Lycurgus$|^Poseidon$|^Nike$|^Ares$|^Artemis$|^Asclepius$|^King Minos$|^Theseus$|^Aphrodite$|^Demeter$|Fresco|relief|Prince of the Lilies|Horns of Consecration|^Arch|^Mountain/, { mon: true }],
];
// every place sells something and buys something. Places that only kept a building or a gate get a trade here:
// what they sell (a good they make, a service or a ticket) and what they use up each day (uses: per day, bought at the market).
const FILL = {
  priest: { out: { votives: 2 }, in: { pottery: .2 }, sells: ['votives'], uses: { incense: .2, oil: .3, garlands: 1 } },
  guard: { service: 'escort', uses: { bread: .6, oil: .2 } },
  'water keeper (aquarius)': { out: { water: 30 }, sells: ['water'], uses: { tools: .01 } },
  'latrine keeper': { uses: { water: 2 } },
  gardener: { out: { garlands: 8, veg: 1 }, sells: ['garlands', 'veg'], uses: { water: 1 } },
  caretaker: { out: { building: .2 }, in: { timber: .05 }, sells: ['building'] },
  'palace servant': { leisure: true, ticket: 1, uses: { oil: .4, wine: .5 } },
  'house servant': { leisure: true, ticket: 2, uses: { oil: .4, wine: .5 } },
  moneyer: { service: 'exchange', uses: { charcoal: .5 } },
  clerk: { service: 'writing', uses: { papyrus: .3 } },
  lawyer: { service: 'counsel', uses: { papyrus: .3 } },
  "governor's clerk": { service: 'writing', uses: { papyrus: .4, wax: .1 } },
  porter: { service: 'storage', uses: { rope: .1 } },
  trainer: { service: 'training', uses: { oil: .8 } },
  quartermaster: { service: 'escort', uses: { bread: 1, weapons: .01 } },
  'arena hand': { retail: ['bread', 'wine'], sells: ['bread', 'wine'], uses: { wolves: .04 } },
  actor: { retail: ['wine', 'fruit'], sells: ['wine', 'fruit'], uses: { cloth: .05 } },
  guide: { retail: ['bread'], sells: ['bread'], uses: { oil: .3 } },
  scribe: { out: { scrolls: .25 }, in: { papyrus: 2 }, sells: ['scrolls'] },
  librarian: { out: { scrolls: .2 }, in: { papyrus: 2 }, sells: ['scrolls'] },
  'keeper of the water clock': { leisure: true, ticket: .25, uses: { oil: .1 } },
  philosopher: { uses: { papyrus: .2 } },
  pirate: { out: { fish: 4 }, sells: ['fish'], uses: { wine: .5, bread: .5 } },
  fence: { uses: { wine: .3 } },
  apprentice: { out: { charms: 2 }, in: { herbs: .3 }, sells: ['charms'] },
  'salvage diver (urinator)': { uses: { rope: .1 } },
  fisher: { uses: { rope: .05 } }, logger: { uses: { tools: .02 } }, hunter: { uses: { tools: .02 } }, farmer: { uses: { tools: .02 } }, 'charcoal burner': { uses: { tools: .01 } },
  groom: { uses: { barley: 1.5 } }, swineherd: { uses: { barley: .8 } },
  'bath attendant': { retail: ['oil'], uses: { charcoal: 2, water: 4 } },
  doctor: { uses: { herbs: .4, wine: .2 } }, teacher: { uses: { wax: .1 } }, barber: { uses: { oil: .1 } }, 'banker (argentarius)': { service: 'exchange' },
  'fuller (fullo)': { uses: { water: 3 } }, cook: { uses: { water: 1, salt: .05 } }, baker: { uses: { salt: .05 } }, tanner: { uses: { salt: .1 } },
  'gold miner': { uses: { tools: .03, oil: .3 } }, 'silver miner': { uses: { tools: .03, oil: .3 } }, 'copper miner': { uses: { tools: .03, oil: .3 } }, 'iron miner': { uses: { tools: .03, oil: .3 } }, quarryman: { uses: { tools: .04 } },
  wizard: { uses: { papyrus: .1 } }, witch: { uses: { honey: .1 } },
};
function fill(t) {
  const f = FILL[t.trade]; if (!f || t.mon) return;
  for (const [k, v] of Object.entries(f)) {
    if (k === 'uses' || k === 'out' || k === 'in') t[k] = { ...v, ...(t[k] || {}) };
    else if (k === 'sells' || k === 'retail') t[k] = [...new Set([...(t[k] || []), ...v])];
    else if (t[k] === undefined || (k === 'ticket' && !t[k])) t[k] = v;
  }
}
for (const [, t] of TYPES) fill(t);
for (const t of Object.values(SHOPS)) fill(t);
fill(COOK); fill(GUARD);
// what a place sells and what it buys, for the building card and the checks
export function tradeOf(L) {
  const sells = new Set([...(L.sells || []), ...Object.keys(L.out || {}), ...(L.retail || [])]);
  if (L.service) sells.add('svc_' + L.service); if (L.market) for (const k of L.sells) sells.add(k);
  const buys = new Set([...Object.keys(L.in || {}), ...Object.keys(L.uses || {}), ...(L.retail || [])]);
  if (L.mint) for (const k of ['goldOre', 'silverOre', 'copperOre']) buys.add(k);
  if (L.black) { buys.add('loot'); sells.add('loot'); } if (L.ticket) sells.add('ticket');
  if (L.market) for (const k of L.sells) buys.add(k);                  // markets buy wholesale from the makers and sell on
  if (L.service === 'exchange' || /banker/.test(L.trade)) { buys.add('gold coin'); sells.add('loans'); }
  if (L.ludus || /gladiator/.test(L.trade)) { buys.add('meal'); sells.add('fights'); }
  if (!buys.size && L.farm) buys.add('water'); if (!buys.size && L.out) buys.add('tools');
  return { sells: [...sells], buys: [...buys] };
}

// the posts at each kind of place, with Roman or Greek titles: [title, how many, wage in asses a day, flag]
//   flag 'mag' = an elected office held by a rich citizen (Roman offices were unpaid; Greek ones paid a small stipend)
const R = (...a) => a;
const ROLES = [
  [/^Basilica$/, R(['praetor (judge)', 1, 0, 'mag'], ['advocate (advocatus)', 2, 48], ['jurist (iurisconsultus)', 1, 56], ['clerk (scriba)', 2, 24], ['stenographer (notarius)', 1, 24])],
  [/^Governor's palace$/, R(['quaestor (treasury)', 1, 0, 'mag'], ['aedile (public works and games)', 1, 0, 'mag'], ['architect', 1, 48], ['land surveyor (agrimensor)', 1, 32], ['clerk (scriba)', 2, 24], ['name-caller (nomenclator)', 1, 16], ['doorkeeper (ostiarius)', 1, 12])],
  [/^Forum$/, R(['consul', 2, 0, 'mag'], ['censor', 1, 0, 'mag'], ['banker (argentarius)', 2, 40], ['crier and auctioneer (praeco)', 1, 24])],
  [/^Agora$/, R(['archon (chief magistrate)', 1, 8, 'mag'], ['general (strategos)', 1, 8, 'mag'], ['council member (bouleutes)', 3, 8, 'mag'], ['banker (trapezites)', 2, 40], ['peddler (kapelos)', 2, 14], ['civic secretary (grammateus)', 1, 24])],
  [/^Customs house$/, R(['tax farmer (publicanus)', 1, 60], ['clerk (scriba)', 1, 24])],
  [/^Harbour$/, R(['stevedore (saccarius)', 4, 14], ['grain shipper (navicularius)', 1, 40], ['sailor (nauta)', 3, 14])],
  [/^Harbour market$/, R(['sea merchant (negotiator)', 2, 32], ['stevedore (saccarius)', 2, 14], ['speechwriter (logographos)', 1, 32])],
  [/^Horrea$/, R(['stevedore (saccarius)', 3, 14], ['muleteer (mulio)', 1, 14])],
  [/^Macellum$|^Trajan's Market$|^Bazaar$/, R(['market trader', 3, 20], ['crier and auctioneer (praeco)', 1, 24])],
  [/^Great Library$|^Greek Library$|^Latin Library$/, R(['librarian', 1, 24], ['copyist (librarius)', 2, 20])],
  [/^Scriptorium$/, R(['copyist (librarius)', 3, 20], ['stenographer (notarius)', 1, 24])],
  [/^Lecture hall$/, R(['teacher of rhetoric (rhetor)', 1, 40], ['sophist', 1, 40])],
  [/^Lesche$|^Scholars' garden$/, R(['grammarian (grammatikos)', 1, 28])],
  [/^Infirmary$|^Valetudinarium$|^City infirmary$/, R(['physician (medicus)', 2, 48], ['surgeon (chirurgus)', 1, 56], ['midwife (obstetrix)', 1, 24], ['wet nurse (nutrix)', 1, 12])],
  [/^Temple of Jupiter$|^Temple of Mars$/, R(['priest (flamen)', 1, 16], ['augur (reads the flight of birds)', 1, 32], ['haruspex (reads entrails)', 1, 32])],
  [/^Parthenon$|^Erechtheion$|^Temple of Hephaestus$|^Temple of Athena Nike$|^Temple of Artemis Orthia$/, R(['priestess (hiereia)', 1, 16], ['temple servant', 1, 12])],
  [/^Altar of Zeus$|^Shrine of Hecate$|^Shrine of Nemesis$/, R(['dream interpreter (oneirokrites)', 1, 24])],
  [/^Thermae$|^Balnea$|^Great Baths$/, R(['bath keeper (balneator)', 1, 14], ['masseur (aliptes)', 1, 16], ['barber (tonsor)', 1, 14])],
  [/^Theatre$|^Theatre of Epidaurus$/, R(['actor (hypokrites)', 3, 24, 'gkactor'], ['musician (aulos and kithara)', 2, 16], ['chorus singer', 2, 12])],
  [/^Theatre of Marcellus$|^Maritime Theatre$/, R(['actor (histrio)', 3, 24, 'infamis'], ['pantomime dancer', 1, 24, 'infamis'], ['musician (aulos and kithara)', 1, 16])],
  [/^Amphitheatre$/, R(['arena hand', 2, 14], ['musician (horn and water organ)', 1, 16], ['crier (praeco)', 1, 20])],
  [/^Gymnasium$|^Palaestra$/, R(['athletic trainer (paidotribes)', 1, 24], ['athlete', 2, 16])],
  [/^Blacksmith$/, R(['blacksmith (faber ferrarius)', 4, 24])],
  [/^Armorer$/, R(['bronzesmith (chalkeus)', 2, 28])],
  [/^Mint$/, R(['mint worker (monetarius)', 6, 24])],
  [/^Shipyard$|^Navy yard$/, R(['shipwright (faber navalis)', 3, 24], ['caulker', 1, 16], ['sailmaker', 1, 18])],
  [/^Leather works$/, R(['tanner (coriarius)', 3, 16, 'tanner'])],
  [/^Farm villa$/, R(['estate overseer (vilicus)', 1, 20], ['farmer (colonus)', 3, 14], ['shepherd (pastor)', 1, 12], ['swineherd', 1, 12])],
  [/^Farmhouse$|^Terrace farm$/, R(['farmer (colonus)', 2, 14])],
  [/^Mine$|^Silver mine$|^Copper mine$|^Iron mine$/, R(['miner', 7, 20, 'miner'], ['mine overseer', 1, 28])],
  [/^Popina$|^Thermopolium$|^Kapelion$|^Beach taverna$/, R(['tavern keeper (popinarius)', 1, 18], ['cook (coquus)', 1, 18])],
  [/^Mountain inn$/, R(['innkeeper (caupo)', 1, 18], ['cook (coquus)', 1, 18])],
  [/^Horse farm$/, R(['groom', 2, 14], ['charioteer (auriga)', 1, 80, 'infamis'])],
  [/^Barracks$/, R(['night watchman and firefighter (vigil)', 4, 16, 'vigil'])],
  [/^Vineyard$/, R(['vine dresser (vinitor)', 4, 14])],
  [/^Press house$/, R(['wine maker (vinarius)', 1, 18], ['treader (calcator)', 2, 12])],
  [/^Olive grove$/, R(['olive picker', 3, 14])],
  [/^Olive press$/, R(['oil presser (olearius)', 2, 16])],
  [/^Salt pans$/, R(['salt maker (salinator)', 4, 14])],
  [/^Ropewalk$/, R(['rope maker (restio)', 4, 16])],
  [/^Glassworks$/, R(['glassblower (vitrarius)', 3, 22])],
  [/^Dye works$/, R(['purple dyer (purpurarius)', 3, 20], ['murex fisher', 1, 14])],
  [/^Fullery$/, R(['fuller (fullo)', 4, 16])],
  [/^Bronze foundry$/, R(['bronze caster (aerarius)', 3, 26])],
  [/^Apiary$/, R(['beekeeper (apiarius)', 2, 14])],
  [/^Fort barracks$|^Fort headquarters$/, R(['soldier of the frontier', 3, 18, 'vigil'], ['centurion', 1, 40])],
  [/^Horse market$/, R(['horse dealer (mango)', 1, 30], ['crier (praeco)', 1, 18])], [/^Saddler$/, R(['saddler (ephippiarius)', 2, 22])],
  [/^Loot pile$/, R(['fence for the raiders', 1, 10])],
  [/^Star tower$/, R(['astrologer (mathematicus)', 1, 28])],
  [/^Herb garden$/, R(['herbalist (rhizotomos)', 2, 14])],
  [/^Potion shop$/, R(['potion maker (pharmakis)', 1, 20])],
  [/^Crystal grotto$/, R(['crystal cutter', 1, 24])],
];
// shop kinds get one role named after the trade, with its Latin or Greek name
const SHOP_ROLES = { baker: 'miller and baker (pistor)', potter: 'potter (figulus)', weaver: 'weaver (textor)', cobbler: 'cobbler (sutor)', teacher: 'elementary teacher (litterator)', doctor: 'physician (medicus)', perfumer: 'perfumer and pharmacist (unguentarius)', barber: 'barber (tonsor)', sculptor: 'sculptor (agalmatopoios)', painter: 'painter (pictor)', wineshop: 'wine seller (vinarius)', butcher: 'butcher (lanius)' };
// what people of the time thought of a job
export const STATUS = {
  infamis: 'In Rome actors, dancers and charioteers were infames: barred from voting and holding office, though the stars grew rich and famous.',
  gkactor: 'In Greece actors were respected citizens, and were let off military service during the festivals.',
  mag: 'An elected office. Roman magistrates were unpaid and climbed the ladder of offices (cursus honorum); Greek ones drew a small stipend.',
  miner: 'In the Roman world most miners were enslaved people or convicts sentenced to the mines (damnati in metalla).',
  tanner: 'Tanneries were usually kept outside the city walls because of the smell.',
  vigil: 'Rome\'s vigiles were mostly freedmen, who fought fires and kept watch at night.',
  'physician (medicus)': 'Most doctors in Rome were Greeks, many of them freedmen or enslaved household doctors. Emperors later let them off taxes.',
  'banker (argentarius)': 'A respectable trade in the Forum, though senators were barred from trade by law.',
  'banker (trapezites)': 'In Greece bankers were often resident foreigners (metics) or freedmen, like the rich Pasion of Athens.',
  'advocate (advocatus)': 'In Rome pleading cases was a career for the well born, though fees were later capped by law.',
  'speechwriter (logographos)': 'Athens banned paid advocates, so people spoke for themselves with speeches written for them to learn by heart.',
  'paedagogus': 'Usually an educated enslaved man who walked the children to school and saw to their homework and manners.',
  gladiator: 'Gladiators were infames: enslaved men, prisoners of war or desperate volunteers. The best were celebrities.',
};
// household posts in rich homes, held by enslaved servants
const DOMESTIC = ['cook (coquus)', 'doorkeeper (ostiarius)', 'name-caller (nomenclator)', 'litter-bearer (lecticarius)', 'household doctor (medicus)'];

// homes and how many households each holds
const HOMES = [[/^Insula$/, 4, 'poor'], [/^Synoikia$/, 2, 'mid'], [/^Workshops and homes$/, 2, 'mid'], [/^Greek houses$/, 3, 'mid'], [/^Pastas house$/, 1, 'mid'],
  [/^Domus$/, 1, 'rich'], [/^Farmhouse$/, 1, 'mid'], [/^Farm villa$/, 2, 'rich'], [/^Terrace farm$/, 1, 'mid'], [/^Ergasterion$/, 1, 'mid'], [/^Lanista's house$/, 1, 'rich'], [/^Mountain inn$/, 1, 'mid'],
  [/^Miners' barracks$/, 3, 'poor'], [/^Stable$/, 1, 'poor'], [/^Hunting lodge$/, 1, 'poor'], [/^Logging camp$/, 2, 'poor'], [/^Fishing cove$/, 2, 'poor'], [/^Witches' village$/, 2, 'mid'], [/^Wizard's tower$/, 1, 'mid'],
  [/^Villa of the Lilies$/, 1, 'rich'], [/^East wing workshops$/, 2, 'mid'], [/^Amnisos$/, 3, 'poor'], [/^Gladiators' cells$/, 3, 'poor', 'gladiators'], [/^Captain's tent$/, 2, 'poor', 'pirate'], [/^Pirate house$/, 1, 'poor', 'pirate'],
  [/^Village house$/, 1, 'poor'], [/^Hall of Circe$/, 1, 'rich'], [/^Miners' huts$/, 2, 'poor'],
  [/^Vintner's house$/, 1, 'mid'], [/^Olive grower's house$/, 1, 'mid'], [/^Quarrymen's huts$/, 2, 'poor'], [/^Wizard's house$/, 1, 'mid'], [/^Raider tent$/, 2, 'poor', 'raider'], [/^Fort barracks$/, 2, 'poor']];

// ---------- names ----------
const PRAE = ['Gaius', 'Lucius', 'Marcus', 'Publius', 'Quintus', 'Titus', 'Gnaeus', 'Sextus', 'Aulus', 'Decimus', 'Tiberius', 'Servius', 'Manius', 'Numerius'];
const NOMEN = ['Julius', 'Cornelius', 'Fabius', 'Valerius', 'Claudius', 'Aemilius', 'Junius', 'Licinius', 'Sempronius', 'Antonius', 'Caecilius', 'Domitius', 'Flavius', 'Octavius', 'Pompeius', 'Sulpicius', 'Tullius', 'Vettius', 'Calpurnius', 'Plautius', 'Livius', 'Terentius', 'Marius', 'Horatius'];
const COGN = ['Rufus', 'Celer', 'Felix', 'Niger', 'Paullus', 'Priscus', 'Longus', 'Crispus', 'Varus', 'Bassus', 'Macer', 'Pulcher', 'Severus', 'Verus'];
const FEM = ['Prima', 'Secunda', 'Tertia', 'Maior', 'Minor', 'Paulla', 'Maxima'];
const GKM = ['Nikias', 'Demetrios', 'Theodoros', 'Kallias', 'Lysandros', 'Philon', 'Aristides', 'Dion', 'Glaukos', 'Menon', 'Hipparchos', 'Kleon', 'Timon', 'Xenon', 'Alexis', 'Straton'];
const GKF = ['Aspasia', 'Theano', 'Eirene', 'Kallisto', 'Melissa', 'Phaedra', 'Hipparchia', 'Korinna', 'Myrto', 'Thais', 'Nikarete', 'Agathe'];
const SERVM = ['Eros', 'Felix', 'Hermes', 'Philargyrus', 'Syrus', 'Tychicus', 'Onesimus', 'Pharnaces', 'Dama', 'Stephanus', 'Chrestus'];
const SERVF = ['Chloe', 'Daphne', 'Lalage', 'Phyllis', 'Iris', 'Helena', 'Syra', 'Selene'];
const RAIDER = ['Bulla', 'Maternus', 'Corocotta', 'Gavius', 'Scaeva', 'Lycon', 'Tiburtius', 'Brennus', 'Draco', 'Sabinus'];
const PIRATE = ['Zenicetes', 'Isidoros', 'Heracleon', 'Lampon', 'Kleodemos', 'Pyrrhos', 'Agron', 'Demas', 'Teuta', 'Nikon'];
const GLAD = [['Spiculus', 'murmillo'], ['Flamma', 'secutor'], ['Priscus', 'thraex'], ['Verus', 'murmillo'], ['Tetraites', 'secutor'], ['Hermes', 'retiarius'], ['Carpophorus', 'venator'], ['Celadus', 'thraex'], ['Crescens', 'retiarius']];
const GLADKIT = { murmillo: ['gladius', 'scutum (shield)', 'bronze helmet', 'arm guard (manica)'], secutor: ['gladius', 'scutum (shield)', 'iron helmet'], thraex: ['sica (curved sword)', 'small shield (parmula)', 'bronze helmet', 'greaves'], retiarius: ['trident and net', 'arm guard (manica)'], venator: ['dory (spear)', 'leather jerkin'] };
const fem = n => n.replace(/ius$/, 'ia').replace(/us$/, 'a');
const romanName = (fam, sex) => sex === 'm' ? `${pick(PRAE)} ${fam.nomen} ${pick(COGN)}` : `${fem(fam.nomen)} ${pick(FEM)}`;
const greekName = (fam, sex) => sex === 'm' ? `${pick(GKM)}, son of ${fam.father}` : `${pick(GKF)}, daughter of ${fam.father}`;

// ---------- the society ----------
export function createSociety(W, picks, markers, opts = {}) {
  const S = { mod: { land: 1, ships: 4 }, plots: opts.plots || [], built: [], day: 0, t: .2, speed: 1, people: [], households: [], homes: [], places: [], monuments: 0, islands: {}, log: [], byPick: new Map(), soldiers: new Map(), stats: { deaths: 0, freed: 0, arrivals: 0, births: 0, opened: 0, bouts: 0, raids: 0, voyages: 0 } };
  S.COSTS = { house: 40 * AUREUS, farm: 120 * AUREUS, ship: 200 * AUREUS, land: 60 * AUREUS, inn: 70 * AUREUS, warehouse: 90 * AUREUS, baths: 160 * AUREUS, temple: 240 * AUREUS, infirmary: 180 * AUREUS, market: 200 * AUREUS, smithy: 120 * AUREUS, school: 50 * AUREUS };
  for (const [k, t] of Object.entries(SHOPS)) S.COSTS[k] ??= (40 + (t.staff || 1) * 15) * AUREUS;
  const say = (text, kind = 'note', who = null) => { S.log.unshift({ day: S.day, t: S.t, text, kind, who }); if (S.log.length > 80) S.log.pop(); };
  S.say = say; S.fmt = fmt;

  // islands: which one a point is on, with its market, treasury and governor
  const isles = [{ id: 'atlantis', name: 'Atlantis', x: W.island.x, z: W.island.z, r: W.island.r + 40 }, ...(W.isles || []).map(I => ({ id: I.id, name: I.name, x: I.x, z: I.z, r: Math.max(I.len, I.wid) * .62 }))];
  const islandOf = (x, z) => { let best = isles[0], bd = 1e9; for (const I of isles) { const d = Math.hypot(x - I.x, z - I.z) / I.r; if (d < bd) { bd = d; best = I; } } return best.id; };
  for (const I of isles) {
    const prices = {}, stock = {}; for (const [k, G] of Object.entries(GOODS)) { prices[k] = G.base; stock[k] = G.food ? 80 : G.base > 1000 ? 2 : 12; }
    S.islands[I.id] = { ...I, prices, stock, supply: {}, demand: {}, lastSupply: {}, lastDemand: {}, prev: { ...prices }, hist: {}, made: {}, lastMade: {},
      treasury: { coins: I.id === 'atlantis' ? 180000 * DENARIUS : 20000 * DENARIUS, in: {}, out: {}, today: { in: 0, out: 0 }, yesterday: { in: 0, out: 0 } }, governor: null, markets: [], magistrate: `${pick(PRAE)} ${pick(NOMEN)} ${pick(COGN)}` };
  }
  const T = id => S.islands[id].treasury;
  S.treasury = (id = 'atlantis') => T(id);
  S.spend = (id, amt, what) => { const t = T(id); t.coins -= amt; t.out[what] = (t.out[what] || 0) + amt; t.today.out += amt; };
  S.earn = (id, amt, what) => { const t = T(id); t.coins += amt; t.in[what] = (t.in[what] || 0) + amt; t.today.in += amt; };

  // ---- homes, places and monuments from the buildings ----
  const center = p => [(p.box.min.x + p.box.max.x) / 2, (p.box.min.z + p.box.max.z) / 2];
  const door = opts.door || ((x, z) => [x, z]);
  const area = p => (p.box.max.x - p.box.min.x) * (p.box.max.z - p.box.min.z);
  function addPlace(i, name, type, x, z, island, dr, town) {
    const L = { id: S.places.length, tier: 0, pick: i, name, ...type, title: type.title || name, x, z, door: dr, island, posts: 0, workers: [], owner: null, cash: type.public ? 0 : 400 + rnd() * 800, stock: {}, made: {}, sold: 0, earned: 0, paid: 0, visits: 0, tickets: 0, town, herd: type.herd ? { ...type.herd } : null, since: S.day };
    if (L.retailToo) L.retail = L.retailToo;
    const kind = Object.keys(SHOPS).find(k => SHOPS[k] === type || (type.title && SHOPS[k].title && type.title.startsWith(SHOPS[k].title)));
    const spec = type.roles || ROLES.find(([re]) => re.test(name))?.[1] || (type.staff ? [[kind && SHOP_ROLES[kind] || type.trade, type.staff, type.wage]] : []);
    L.roles = spec.map(([t, n, w, flag]) => ({ t, n, w: w ?? type.wage, flag: flag || '', who: [] }));
    L.posts = L.roles.reduce((a, r) => a + (r.flag === 'mag' ? 0 : r.n), 0);
    S.places.push(L); const e = S.byPick.get(i) || {}; e.place = L; S.byPick.set(i, e);
    if (L.market) { S.islands[island].markets.push(L); L.stalls = []; }
    return L;
  }
  // every kind of shop gets at least one row of tabernae, so no trade is left without a counter; the rest follow the usual mix
  const MUST = ['baker', 'greengrocer', 'butcher', 'fishmonger', 'cheesemonger', 'poulterer', 'grainSeller', 'wineshop', 'cobbler', 'tailor', 'barber', 'perfumer', 'doctor', 'teacher', 'animalDealer', 'goldsmith', 'gemEngraver', 'banker', 'vasePainter', 'painter', 'sculptor', 'builders', 'weaver', 'dyer', 'fuller', 'glassblower'];
  const tabs = picks.map((p, i) => /^Tabernae$/.test(p.info.name) ? i : -1).filter(i => i >= 0), mustAt = new Map();
  MUST.forEach((k, j) => { if (j < tabs.length) mustAt.set(tabs[Math.floor(j * tabs.length / Math.min(MUST.length, tabs.length))], k); });
  picks.forEach((p, i) => {
    const name = p.info.name, [x, z] = center(p), island = islandOf(x, z), dr = door(x, z, p);
    const home = HOMES.find(([re]) => re.test(name));
    if (home) { const H = { id: S.homes.length, pick: i, name, x, z, door: dr, island, n: home[1], cls: home[2], kind: home[3] || '', households: [], town: p.town }; S.homes.push(H); S.byPick.set(i, { home: H }); }
    let type = TYPES.find(([re]) => re.test(name))?.[1];
    if (/^Tabernae$/.test(name)) type = SHOPS[mustAt.get(i) || SHOP_MIX[Math.abs(Math.floor(x * 13 + z * 7 + i)) % SHOP_MIX.length]];
    if (/^Workshops and homes$|^Ergasterion$/.test(name)) type = SHOPS[pick(['potter', 'cobbler', 'weaver', 'tailor', 'perfumer', 'barber', 'vasePainter', 'painter', 'sculptor'])];
    if (type?.mon) { S.byPick.set(i, { ...(S.byPick.get(i) || {}), monument: true }); S.monuments++; return; }
    if (!type && !home) { if (area(p) > 3000 || area(p) < 4) { S.byPick.set(i, { monument: true }); S.monuments++; return; } type = KEEP('caretaker'); }   // anything else still needs someone to look after it
    if (!type) return;
    addPlace(i, name, type, x, z, island, dr, p.town);
  });
  // the village and anywhere else that marks its own houses
  for (const m of markers.filter(m => m.kind === 'home')) { const island = islandOf(m.x, m.z); S.homes.push({ id: S.homes.length, pick: -1, name: m.name || 'House', x: m.x, z: m.z, door: door(m.x + Math.sin(m.ry || 0) * 3, m.z + Math.cos(m.ry || 0) * 3), island, n: m.n || 1, cls: m.cls || 'poor', kind: m.who || '', households: [], town: m.town || '' }); }

  // ---- households: a family per home slot; some old houses stand empty ----
  let pid = 0;
  const greekHome = H => /Pastas|Synoikia|Greek houses|Ergasterion|Amnisos|East wing|Lilies/.test(H.name);
  function person(hh, sex, age, kind, status = 'free') {
    const fam = hh.fam, P0 = { id: pid++, hh, sex, age, kind, status, name: '', purse: 0, peculium: 0, hp: 100, hunger: 0, inv: [], job: null, state: 'home', debt: 0, tired: 0, x: hh.home.door[0], z: hh.home.door[1], seed: rnd(), tag: '' };
    if (status === 'enslaved') P0.name = pick(sex === 'm' ? SERVM : SERVF);
    else if (hh.kind === 'pirate') P0.name = `${pick(PIRATE)} the Cilician`;
    else if (hh.kind === 'raider') P0.name = `${pick(RAIDER)} the brigand`;
    else P0.name = fam.greek ? greekName(fam, sex) : romanName(fam, sex);
    if (kind === 'child') P0.name = P0.name.split(',')[0].replace(/ \w+$/, m => fam.greek ? '' : m);
    const rich = hh.cls === 'rich', poor = hh.cls === 'poor';
    P0.purse = status === 'enslaved' ? 0 : kind === 'child' ? Math.floor(rnd() * 4) : Math.floor((rich ? 400 : poor ? 20 : 80) * (.5 + rnd()));
    P0.inv.push(['tunic', 1]); if (kind !== 'child' || rnd() < .5) P0.inv.push(['sandals', 1]);
    if (rich && kind === 'adult' && status === 'free') P0.inv.push([sex === 'm' ? 'gold ring' : 'gold earrings', 1]);
    if (kind === 'adult' && status === 'free' && rnd() < .25) P0.inv.push(['pugio (dagger)', 1]);
    if (hh.kind === 'pirate' && kind === 'adult') P0.inv.push([pick(['sica (curved sword)', 'axe', 'pugio (dagger)', 'club']), 1]);
    if (hh.kind === 'raider' && kind === 'adult') { P0.inv.push([pick(['axe', 'club', 'sica (curved sword)', 'dory (spear)']), 1]); if (rnd() < .5) P0.inv.push(['javelins', 1]); if (rnd() < .4) P0.inv.push(['leather jerkin', 1]); }
    S.people.push(P0); hh.members.push(P0); return P0;
  }
  function household(H, cls, opts2 = {}) {
    const greek = opts2.greek ?? greekHome(H), hh = { id: S.households.length, home: H, cls, kind: H.kind, members: [], savings: 0, fam: { nomen: opts2.nomen || pick(NOMEN), father: pick(GKM), greek }, taxed: 0, pantry: {}, owns: [], since: S.day };
    hh.savings = Math.floor((cls === 'rich' ? 12000 : cls === 'mid' ? 1600 : 240) * (.4 + rnd() * 1.2)) + (opts2.bonus || 0);
    if (H.kind === 'gladiators') {                                        // the troupe: one fighter per slot, kit by style
      const [nm, style] = GLAD[S.households.filter(h => h.kind === 'gladiators').length % GLAD.length], p = person(hh, 'm', 22 + Math.floor(rnd() * 12), 'adult');
      p.name = `${nm} the ${style}`; p.style = style; p.inv.push(...GLADKIT[style].map(it => [it, 1])); p.gladiator = true; hh.savings = 200; hh.name = `${nm}'s cell`;
    } else {
      const twoParents = H.kind === 'raider' ? rnd() < .3 : rnd() < .8, kids = H.kind === 'raider' ? 0 : H.kind === 'pirate' ? Math.floor(rnd() * 3) : Math.floor(rnd() * (cls === 'poor' ? 4 : 3.2));
      person(hh, 'm', 22 + Math.floor(rnd() * 30), 'adult'); if (twoParents) person(hh, 'f', 19 + Math.floor(rnd() * 26), 'adult');
      for (let c = 0; c < kids; c++) person(hh, rnd() < .5 ? 'm' : 'f', 2 + Math.floor(rnd() * 13), 'child');
      if (rnd() < .18) person(hh, rnd() < .5 ? 'm' : 'f', 58 + Math.floor(rnd() * 15), 'elder');
      // rich houses kept enslaved servants; each saves a peculium towards the price of freedom
      const nServ = cls === 'rich' ? 1 + Math.floor(rnd() * 3) : cls === 'mid' && rnd() < .2 ? 1 : 0;
      for (let k = 0; k < nServ; k++) { const sv = person(hh, rnd() < .55 ? 'm' : 'f', 16 + Math.floor(rnd() * 30), 'adult', 'enslaved'); sv.peculium = Math.floor(rnd() * 1200); sv.price = (cls === 'rich' ? 6 : 4) * AUREUS; }
      hh.name = hh.fam.greek ? `the household of ${hh.members[0].name.split(',')[0]}` : `the ${hh.fam.nomen.replace(/us$/, 'i')}`;
    }
    for (const m of hh.members) for (const [k, q] of Object.entries(needs(m))) hh.pantry[k] = (hh.pantry[k] || 0) + q * 2;
    H.households.push(hh); S.households.push(hh); return hh;
  }
  for (const H of S.homes) {
    if (H.pick >= 0 && !H.kind && H.n === 1 && H.cls !== 'rich' && !/Farm|inn|Stable|lodge|tower|Hall/.test(H.name) && rnd() < .1) { H.vacant = true; continue; }   // an old house nobody lives in
    for (let k = 0; k < H.n; k++) household(H, H.cls);
  }
  const adults = () => S.people.filter(p => p.kind === 'adult');
  S.free = p => p.status !== 'enslaved';

  // ---- owners: farms go to the family that lives there; rich homes own the big places; the city owns the public ones ----
  const city = id => ({ city: true, name: `the city of ${S.islands[id].name}`, hh: null });
  const pool = { rich: [], mid: [], poor: [] }; for (const hh of S.households) if (!hh.kind) pool[hh.cls].push(hh);
  const takeOwner = (L, prefer) => {
    const near = (hh) => Math.hypot(hh.home.x - L.x, hh.home.z - L.z) + (hh.home.island !== L.island ? 1e6 : 0);
    for (const cls of prefer) { const list = pool[cls].filter(h => h.owns.length < (cls === 'rich' ? 4 : 1)).sort((a, b) => near(a) - near(b)); if (list.length && near(list[0]) < 900) { const hh = list[0]; hh.owns.push(L); return hh.members[0]; } }
    return null;
  };
  for (const L of S.places) {
    const homeHere = S.homes.find(H => H.pick === L.pick);
    if (L.raider) { const ph = S.households.find(h => h.kind === 'raider'); L.owner = ph ? ph.members[0] : city(L.island); if (ph) ph.owns.push(L); continue; }
    if (L.pirate || L.black) { const ph = S.households.find(h => h.kind === 'pirate'); L.owner = ph ? ph.members[0] : city(L.island); if (ph) ph.owns.push(L); continue; }
    if (homeHere && homeHere.households.length && !homeHere.kind) { L.owner = homeHere.households[0].members[0]; homeHere.households[0].owns.push(L); }
    else if (L.public || L.mint || L.seat || L.guard) L.owner = city(L.island);
    else L.owner = takeOwner(L, L.market || L.arena || L.ludus || L.outdoor ? ['rich', 'mid'] : ['mid', 'rich', 'poor']) || city(L.island);
  }
  // every market has stalls, each run by a family that pays a daily stall rent and keeps a margin on what it sells
  const STALLS = [['Bread stall', ['bread']], ['Fruit and vegetable stall', ['fruit', 'veg']], ['Fish stall', ['fish', 'garum']], ['Meat stall', ['meat']], ['Cheese and egg stall', ['cheese', 'eggs']], ['Oil and wine stall', ['oil', 'wine']], ['Grain stall', ['grain', 'barley', 'corn', 'rice']], ['Pots, cloth and sandals', ['pottery', 'cloth', 'shoes']]];
  for (const L of S.places) if (L.market) for (const [nm, goods] of STALLS) {
    const cand = S.households.filter(h => !h.kind && h.home.island === L.island && h.cls !== 'rich').sort((a, b) => Math.hypot(a.home.x - L.x, a.home.z - L.z) * (.5 + rnd()) - Math.hypot(b.home.x - L.x, b.home.z - L.z) * (.5 + rnd()));
    const hh = cand.find(h => !h.stall) || cand[0]; if (!hh) continue; hh.stall = true;
    L.stalls.push({ name: nm, goods, owner: hh, rent: L.name === 'Forum' || L.name === 'Agora' ? 2 * DENARIUS : DENARIUS, sold: 0, earned: 0, paidRent: 0 });
  }
  // a governor for every island, seated at its palace
  const govs = { atlantis: ['Quintus Caecilius Metellus', 'Governor of Atlantis'], crete: ['Quintus Metellus Creticus', 'Governor of Crete. In 69 to 67 BC a Quintus Caecilius Metellus conquered Crete for Rome and took the name Creticus.'], aeaea: ['Circe', 'Mistress of the Isle of Witches'], magi: ['Archytas the Wise', 'Keeper of the Wizard\'s isle'] };
  for (const [id, [name, title]] of Object.entries(govs)) if (S.islands[id]) {
    const seat = S.places.find(L => L.seat === id) || S.places.find(L => L.island === id && (L.public || L.onsite));
    S.islands[id].governor = { name, title, seat: seat ? seat.title : '', purse: 40 * AUREUS, hp: 100, inv: [['tunic', 2], ['gold ring', 1], ['seal ring', 1]] };
  }

  // ---- jobs: everyone of working age finds the best-paid post they can reach ----
  const reach = (p, L) => Math.hypot(p.hh.home.x - L.x, p.hh.home.z - L.z);
  const pay = (L, r) => (r ? r.w : L.wage) * (L.public ? 1 : 1 + Math.min(.6, (L.profit || 0) / 2000));
  S.pay = pay;
  const openRole = L => L.roles.find(r => r.flag !== 'mag' && r.who.length < r.n);
  function quit(p) { const o = p.job; if (!o) return; let k = o.workers.indexOf(p); if (k >= 0) o.workers.splice(k, 1); if (p.role) { k = p.role.who.indexOf(p); if (k >= 0) p.role.who.splice(k, 1); } p.job = null; p.role = null; p.tag = ''; }
  function take(p, L, r, tag) { p.job = L; p.role = r; L.workers.push(p); if (r) r.who.push(p); p.tag = tag || (r ? r.t : L.trade); }
  const band = L => L.pirate ? 'pirate' : L.raider ? 'raider' : '', bandOf = p => p.hh.kind === 'pirate' || p.hh.kind === 'raider' ? p.hh.kind : '';
  S.outlaw = p => !!bandOf(p);
  function seekJob(p, tellLog) {
    let best = null, br = null, bs = -1e9;
    for (const L of S.places) {
      if (L.island !== p.hh.home.island || band(L) !== bandOf(p) || L === p.job) continue;
      const r = openRole(L); if (!r) continue;
      const d = reach(p, L); if (L.onsite && d > 160) continue; if (!L.onsite && d > 600) continue;
      const sc = pay(L, r) - d / 25 + (L.workers.length === 0 ? 3 : 0); if (sc > bs) { bs = sc; best = L; br = r; }
    }
    if (!best) return false;
    if (p.job && bs <= pay(p.job, p.role) - reach(p, p.job) / 25 + 4) return false;
    if (p.job && tellLog && rnd() < .25) say(`${p.name} left the post of ${p.tag} at ${p.job.title} for better pay as ${/^[aeiou]/.test(br.t) ? 'an' : 'a'} ${br.t} at ${best.title}.`, 'job', p);
    if (!p.job && tellLog === 'new' && rnd() < .3) say(`${p.name} had no work and took the open post of ${br.t} at ${best.title}.`, 'job', p);
    quit(p); take(p, best, br); return true;
  }
  S.seekJob = seekJob;
  function hire(hh, all) {
    for (const p of hh.members) {
      if (p.gladiator) { const l = S.places.find(L => L.ludus && L.island === hh.home.island); if (l) { p.job = l; p.tag = 'gladiator'; p.note = 'gladiator'; } continue; }
      if (p.kind !== 'adult' || p.age >= 60) continue;
      if (p.status === 'enslaved') {
        const o = hh.owns[0], kids = hh.members.some(m => m.kind === 'child');
        if (o && rnd() < .5) { take(p, o, o.roles[0] || null, `${o.roles[0]?.t || o.trade} (enslaved)`); continue; }
        p.domestic = kids && !hh.members.some(m => m.domestic === 'paedagogus') ? 'paedagogus' : pick(DOMESTIC); p.tag = `${p.domestic} (enslaved)`; continue;
      }
      if (p.sex === 'm' || all || rnd() < .7) seekJob(p);
    }
  }
  // every farm villa works the ring of fields joined to it (see terrain.js): more fields, a bigger harvest of that crop
  const CROP = { 1: 'wheat', 2: 'vines', 3: 'fallow', 4: 'olives' };
  for (const T of farmRings(W)) {
    if (T.type !== 'villa') continue;
    let L = null, bd = 60; for (const q of S.places) if (q.name === 'Farm villa') { const d = Math.hypot(q.x - T.x, q.z - T.z); if (d < bd) { bd = d; L = q; } }
    if (!L) continue; const n = { wheat: 0, vines: 0, fallow: 0, olives: 0 }, R = T.r + T.farmland;
    for (let cx = Math.floor(-R / 38) - 1; cx <= Math.ceil(R / 38); cx++) for (let cz = Math.floor(-R / 52) - 1; cz <= Math.ceil(R / 52); cz++) { const k = wholeField(W, T, cx, cz); if (k) n[CROP[k]]++; }
    L.fields = n; const sc = (k, c) => { if (L.out[k] != null) L.out[k] = +(L.out[k] * (.4 + Math.min(1.4, c * .2))).toFixed(1); };
    L.out = { ...L.out }; sc('grain', n.wheat); sc('barley', n.wheat); sc('corn', n.wheat); sc('grapes', n.vines); sc('olives', n.olives);
  }
  for (const hh of S.households) hire(hh);
  for (const L of S.places) if (L.owner && !L.owner.city && !L.owner.job) { L.owner.job = L; L.owner.tag = `owner, ${L.trade}`; }

  // ---- elections: the rich stand for office; offices are held for a term of twelve days ----
  function elections() {
    const lines = [];
    for (const L of S.places) for (const r of L.roles) {
      if (r.flag !== 'mag') continue;
      for (const p of r.who) p.office = null; r.who = [];
      const cands = S.people.filter(p => p.hh.home.island === L.island && p.kind === 'adult' && p.sex === 'm' && p.age >= 27 && p.status === 'free' && !p.office && p.hh.cls !== 'poor' && !p.hh.kind && p.state !== 'debt')
        .sort((a, b) => (b.hh.savings + (b.honours || 0) * 4000) * (.6 + rnd() * .8) - (a.hh.savings + (a.honours || 0) * 4000) * (.6 + rnd() * .8));
      for (let k = 0; k < r.n && cands[k]; k++) { const p = cands[k]; p.office = { role: r, place: L }; p.honours = (p.honours || 0) + 1; r.who.push(p); lines.push(`${p.name.split(',')[0]} ${r.t.split(' (')[0]}`); }
    }
    if (lines.length) say(`Elections: ${lines.join(', ')}.`, 'election');
  }
  elections();
  S.elections = elections;

  // ---- what a person needs each day ----
  S.needs = needs;
  const EXTRA_FOOD = { meat: .2, fish: .2, cheese: .2, eggs: .1, honey: .03, garum: .05, olives: .1, fruit: .3, veg: .5, wine: .5, oil: .1, salt: .02 };
  S.EXTRA_FOOD = EXTRA_FOOD;
  function needs(p) {
    if (p.kind === 'child') return { bread: .5, fruit: .3, eggs: .1 };
    const n = { bread: 1, veg: .5, fruit: .3, wine: p.kind === 'elder' ? .3 : .5, oil: .1, olives: .1, salt: .02 }, c = p.hh.cls;
    if (c !== 'poor') { n.cheese = .2; n.eggs = .1; n.fish = .1; n.honey = .03; }
    if (c === 'rich') { n.meat = .2; n.fish = .2; n.garum = .05; }
    if (p.gladiator) { n.barley = .3; delete n.wine; }                 // the barley men
    const diet = p.hh.home?.diet; if (diet) for (const [k, m] of Object.entries(diet)) { if (!m) delete n[k]; else n[k] = (n[k] ?? EXTRA_FOOD[k] ?? .1) * m; }   // set by the owner of the house
    return n;
  }
  S.makes = p => { const L = p.job; if (!L) return {}; return { ...L.out }; };

  // ---- the market ----
  const M = id => S.islands[id];
  const svcKey = L => L.service ? 'svc_' + L.service : null;
  const stallFor = (L, k) => L.stalls?.find(st => st.goods.includes(k));
  function buy(p, k, qty, L) {                                       // a person buys goods at a place (or the island market)
    const I = M(L ? L.island : p.hh.home.island), black = L && L.black, price = I.prices[k] * (black ? .7 : L && !L.market ? 1.05 * (L.markup || 1) : 1) * (GOODS[k].food && S.local ? S.local(L ? L.x : p.x, L ? L.z : p.z) : 1), from = L && (L.stock[k] || 0) > 0 ? L.stock : I.stock;
    I.demand[k] = (I.demand[k] || 0) + qty;
    const got = Math.min(qty, Math.floor(from[k] || 0)); if (got <= 0) return 0; if (!GOODS[k].svc) p.carry = k;   // what they carry home
    const cost = price * got, tax = black ? 0 : cost * .01;
    let need = cost; const fromPurse = Math.min(Math.max(0, p.purse), need); p.purse -= fromPurse; need -= fromPurse; p.hh.savings -= need;   // the rest from the family purse, or on credit
    from[k] -= got;
    if (L) { const st = L.market && stallFor(L, k); if (st) { const m = cost * .15; st.owner.savings += m; st.sold += cost; st.earned += m; L.cash += cost - tax - m; } else L.cash += cost - tax; L.sold += cost; }
    if (tax) S.earn(I.id, tax, 'sales tax (1%)');
    return got;
  }
  function sell(L, k, qty) {                                           // a place sells its make to the island market
    if (L.farm || L.herd) qty *= S.mod.land;
    const I = M(L.island), price = I.prices[k] * .92, value = price * qty, tax = L.black ? 0 : value * .01, tithe = (L.farm || L.herd) && !L.owner?.city ? value * .1 : 0;
    I.supply[k] = (I.supply[k] || 0) + qty; I.stock[k] = (I.stock[k] || 0) + qty; I.made[k] = (I.made[k] || 0) + qty;
    L.cash += value - tax - tithe; L.earned += value; if (tax) S.earn(I.id, tax, 'sales tax (1%)'); if (tithe) S.earn(I.id, tithe, 'land tax (decuma, a tenth of the harvest)');
    S.onSell?.(L, k, qty);                                             // trade.js: a porter or a mule carries it to the buyer
  }
  // a service bought on the spot: the price follows how many customers come and how many staff are on duty
  function service(p, L) {
    const k = svcKey(L), I = M(L.island), Sv = SERVICES[L.service], price = I.prices[k];
    I.demand[k] = (I.demand[k] || 0) + 1; if (p.purse + p.hh.savings < price) return 0;
    pay2(p, L, price); p.hp = Math.min(100, p.hp + Sv.hp); return price;
  }
  function stockUp(L, k, qty) {                                        // a place buys inputs from the market
    const I = M(L.island), price = I.prices[k], got = Math.min(qty, I.stock[k] || 0); I.demand[k] = (I.demand[k] || 0) + qty;
    if (got <= 0) return 0; const cost = price * got;
    if (L.cash < cost) { if (L.owner?.city) S.spend(L.island, cost, 'supplies for public buildings'); else return 0; } else L.cash -= cost;
    I.stock[k] -= got; L.stock[k] = (L.stock[k] || 0) + got; return got;
  }
  S.buy = buy; S.sell = sell;

  // ---- work: called by citizens.js while a person is at their post; produces, pays and sells ----
  const toolRank = p => { let r = -1; for (const e of p.inv) if (e[0] === 'tools') r = Math.max(r, e[2] || 0); return Math.max(0, r); };
  S.toolRank = toolRank;
  S.work = (p, dt) => {
    const L = p.job; if (!L) return; const f = dt / DAY / .3;          // a full shift is 30% of the day
    p.shift = (p.shift || 0) + f; p.tired = Math.min(1, p.tired + f * .6);
    if (/miner|quarry/.test(L.trade)) p.hp = Math.max(30, p.hp - f * 4);
    if (L.uses) for (const [k, per] of Object.entries(L.uses)) {      // the day's supplies: lamp oil, rations, papyrus, incense, rope...
      const q = per * f / Math.max(1, L.posts || 1); if ((L.stock[k] || 0) < q) stockUp(L, k, Math.max(q * 8, per));
      const u = Math.min(q, L.stock[k] || 0); L.stock[k] = (L.stock[k] || 0) - u; L.used = L.used || {}; L.used[k] = (L.used[k] || 0) + u; if (u < q * .5) L.short = k;
    }
    if (L.mint) { const I = M(L.island); for (const [ore, rate] of [['goldOre', 1], ['silverOre', 3], ['copperOre', 10]]) { const q = Math.min(I.stock[ore] || 0, rate * f); if (q > 0) { I.stock[ore] -= q; I.demand[ore] = (I.demand[ore] || 0) + q; S.earn(L.island, q * I.prices[ore] * 1.25, 'coins struck at the mint'); } } return; }
    if (L.service) { const k = svcKey(L), I = M(L.island); I.supply[k] = (I.supply[k] || 0) + 25 * f * OUTPUT(L.tier) * TOOL(toolRank(p)); }
    if (L.retail) { const kp = L.keep || 1; for (const k of L.retail) if ((L.stock[k] || 0) < 6 * kp) stockUp(L, k, 10 * kp); if (!Object.keys(L.out).length) return; }
    const outs = Object.entries(L.out); if (!outs.length) return;
    for (const [k, rate] of outs) {
      let q = rate * f * OUTPUT(L.tier) * TOOL(toolRank(p));            // build output = base yield x workshop rank x the worker's tools
      for (const [ik, per] of Object.entries(L.in)) { if ((L.stock[ik] || 0) < per * q) stockUp(L, ik, Math.max(per * q * 6, 1)); q = Math.min(q, (L.stock[ik] || 0) / per); }
      if (q <= 0) { L.short = Object.keys(L.in).find(ik => (L.stock[ik] || 0) < .01); continue; }
      L.short = null; for (const [ik, per] of Object.entries(L.in)) L.stock[ik] -= per * q;
      L.stock[k] = (L.stock[k] || 0) + q; L.made[k] = (L.made[k] || 0) + q;
      const keep = L.sells.includes(k) ? 8 : 0; if (L.stock[k] > keep + 1) { const s = L.stock[k] - keep; L.stock[k] = keep; sell(L, k, s); }
    }
  };
  // end of a shift: wages. Owners keep the profit instead; enslaved workers get a little for their peculium.
  S.endShift = (p) => {
    const L = p.job, s = Math.min(1.2, p.shift || 0); p.shift = 0;
    if (p.office && p.office.role.w) { const w = Math.round(p.office.role.w * s); S.spend(p.office.place.island, w, 'stipends of magistrates'); p.purse += w; }
    if (!L || s <= 0 || L.owner === p) return;
    if (p.status === 'enslaved') { const tip = Math.round(3 * s); p.peculium += tip; L.cash -= tip; return; }
    const w = Math.round(pay(L, p.role) * s);
    if (L.owner?.city) S.spend(L.island, w, 'wages of public workers'); else { if (L.cash < w) { const top = Math.min(w - L.cash, Math.max(0, L.owner.hh.savings)); L.owner.hh.savings -= top; L.cash += top; } L.cash -= w; }
    p.purse += w; L.paid += w; p.lastWage = w; p.earned = (p.earned || 0) + w;
  };
  // shopping for the household: called when a person reaches a shop or market
  // ---- classes: what a person earns from, and what they buy once the needs are met ----
  S.classOf = p => {
    if (p.kind !== 'adult') { const h = p.hh.members.find(m => m.kind === 'adult' && m.status === 'free'); return h && h !== p ? S.classOf(h) : 'labourer'; }
    const t = p.tag || '';
    if (p.hero) return 'elite';
    if (p.gladiator || /vigil|guard|soldier|watch|pirate|centurion/.test(t) || p.hh.kind === 'pirate' || p.hh.kind === 'raider') return 'soldier';
    if (p.office || p.hh.cls === 'rich') return 'elite';
    if (/doctor|physician|medicus|surgeon|midwife|teacher|rhetor|sophist|gramma|scribe|clerk|copyist|librarian|priest|augur|haruspex|interpreter|actor|histrio|musician|charioteer|athlete|dancer|singer|advocate|logographos|architect|surveyor|trainer/i.test(t)) return 'specialist';
    if (/merchant|trader|seller|banker|peddler|kapelos|negotiator|shipper|innkeeper|tavern|publicanus|crier|monger|grocer|poulterer|wine seller|dealer/i.test(t) || (p.job?.owner === p && p.job.retail)) return 'merchant';
    if (/farmer \(colonus|owner, farmer|shepherd|swineherd|vintner|presser|groom|fisher|gardener|herd|overseer \(vilicus/i.test(t)) return 'peasant';
    if (/smith|potter|weaver|tailor|cobbler|tanner|baker|pistor|cook|butcher|mason|carpenter|shipwright|sculptor|painter|glass|dyer|fuller|perfumer|goldsmith|engraver|mint|builder|caulker|sailmaker|salter|saddler/i.test(t)) return 'artisan';
    return 'labourer';
  };
  S.CLASSES = CLASSES;
  // durable things bought as wants go into the inventory at a rank; the rest is eaten, drunk or used up
  const WANT_ITEM = { tools: () => 'tools', clothes: () => 'tunic', shoes: () => 'sandals', jewellery: p => p.sex === 'f' ? 'gold earrings' : 'gold ring', signets: () => 'signet ring', glass: () => 'glass cups', vases: () => 'painted vase', paintings: () => 'panel painting', statues: () => 'marble statue', purple: () => 'purple cloak', horses: () => 'horse', mules: () => 'mule', tack: () => 'saddle and bridle', dogs: () => 'hound', cats: () => 'cat', cattle: () => 'share in an ox',
    weapons: p => p.hh.fam?.greek ? 'xiphos' : 'gladius', helmets: p => p.hh.fam?.greek ? 'bronze helmet' : 'iron helmet', shields: p => p.hh.fam?.greek ? 'aspis (shield)' : 'scutum (shield)', armour: p => p.hh.fam?.greek ? 'bronze cuirass' : 'mail shirt' };
  const hasAt = (p, it, r) => p.inv.some(e => e[0] === it && (e[2] || 0) >= r);
  function wants(p, L) {
    if (p.status === 'enslaved' || p.kind !== 'adult' || p.hh.home?.noLux) return null; const hh = p.hh, cl = CLASSES[S.classOf(p)];
    const reserve = cl.expense * 8 * hh.members.length, surplus = hh.savings + Math.max(0, p.purse) - reserve; if (surplus <= 0 || rnd() > .35) return null;
    const I = M(L.island), opts2 = cl.wants.filter(([k, r]) => r <= cl.cap && GOODS[k] && (L.market || L.sells.includes(k) || L.retail?.includes(k) || (L.service && k === 'svc_' + L.service)) && !(WANT_ITEM[k] && hasAt(p, WANT_ITEM[k](p), r)));
    for (const [k, r] of opts2) {
      const price = I.prices[k] * COSTM[r]; if (price > surplus * .25) continue;
      if (GOODS[k].svc) { if (L.service && service(p, L)) return `${GOODS[k].name.toLowerCase()}`; continue; }
      const before = p.purse + hh.savings; if (!buy(p, k, 1, L)) continue;
      const extra = I.prices[k] * (COSTM[r] - 1); if (extra > 0) { if (p.purse >= extra) p.purse -= extra; else hh.savings -= extra; L.cash += extra; }   // the better the rank, the dearer the piece
      const it = WANT_ITEM[k]?.(p);
      if (it) { const old = p.inv.findIndex(e => e[0] === it); if (old >= 0 && (isWeapon(it) || isArmour(it) || ['tools', 'tunic', 'sandals'].includes(it))) p.inv.splice(old, 1); p.inv.push([it, 1, r]); if (it === 'share in an ox') { const farm = hh.owns.find(x => x.herd); if (farm) farm.herd.cattle = (farm.herd.cattle || 0) + 1; } }
      else hh.pantry[k] = (hh.pantry[k] || 0) + 1;
      p.lastWant = `${it || GOODS[k].name.toLowerCase()} (${RANKS[r]})`; S.stats.wants = (S.stats.wants || 0) + 1;
      if (k === 'horses' || k === 'mules') { S.onRide?.(p, L, k); S.stats.horses = (S.stats.horses || 0) + 1; if (rnd() < .5) say(`${p.name.split(',')[0]} bought a ${k === 'horses' ? 'horse' : 'mule'} at the ${L.title.toLowerCase()} for ${fmt(price)} and rode it home.`, 'buy', p); }
      if (r >= 6 && rnd() < .3) say(`${p.name.split(',')[0]} bought a ${it || GOODS[k].name.toLowerCase()} of ${RANKS[r]} quality for ${fmt(price)}.`, 'buy', p);
      return p.lastWant;
    }
    return null;
  }
  S.shop = (p, L) => {
    const hh = p.hh, bought = [], start = p.purse + hh.savings; let spent = 0;
    const need = {}; for (const m of hh.members) for (const [k, q] of Object.entries(S.needs(m))) need[k] = (need[k] || 0) + q;
    for (const [k, q] of Object.entries(need)) {
      const here = L.market || L.sells.includes(k); if (!here && !GOODS[k].food && k !== 'wine' && k !== 'oil') continue;   // staples not sold here come from the stalls next door
      const have = hh.pantry[k] || 0, want = Math.max(0, q * 2 - have); if (want < .5) continue;
      const before = p.purse + hh.savings, got = buy(p, k, Math.ceil(want), here ? L : null); if (got) { hh.pantry[k] = have + got; spent += before - p.purse - hh.savings; bought.push(`${got} ${GOODS[k].name.toLowerCase()}`); }
    }
    // when the bakers can't keep up, families buy grain and bake at home (one modius makes about eight loaves)
    const bshort = (need.bread || 0) * 2 - (hh.pantry.bread || 0) - (hh.pantry.grain || 0) * 8;
    if (bshort > 1) { const before = p.purse + hh.savings, got = buy(p, 'grain', Math.ceil(bshort / 8), L.market || L.sells.includes('grain') ? L : null); if (got) { hh.pantry.grain = (hh.pantry.grain || 0) + got; spent += before - p.purse - hh.savings; bought.push(`${got} grain to bake at home`); } }
    if (L.service && (L.service !== 'doctor' || p.hp < 75)) { const c = service(p, L); if (c) { bought.push(SERVICES[L.service].name); spent += c; } }
    const w = wants(p, L); if (w) bought.push(w);                       // needs first; then, with money left over, something better
    // well-off families buy art, pets and luxuries now and then
    if (hh.cls !== 'poor' && hh.savings > 3000 && rnd() < .3) for (const k of L.sells) if (['vases', 'paintings', 'dogs', 'cats', 'perfume', 'statues'].includes(k) && (L.stock[k] || 0) >= 1 && hh.savings > GOODS[k].base * 6) {
      const before = p.purse + hh.savings; if (buy(p, k, 1, L)) { p.inv.push([GOODS[k].name.replace(/s$/, '').replace(/^Hound$/, 'hound'), 1]); spent += before - p.purse - hh.savings; bought.push(`a ${GOODS[k].unit}`); }
    }
    spent = Math.max(spent, start - p.purse - hh.savings);
    p.lastBuy = bought.length ? `${bought.join(', ')} at the ${L.title.toLowerCase()} for ${fmt(spent)}` : p.lastBuy;
    if (bought.length && rnd() < .08) say(`${p.name} bought ${p.lastBuy}.`, 'buy', p);
    L.visits++;
  };
  S.lunch = (p, L) => {
    const k = (L.stock.meal || 0) >= 1 || L.sells.includes('meal') ? 'meal' : 'bread'; const got = buy(p, k, 1, L);
    if (got) { p.fed = S.day; p.lastBuy = `a ${k === 'meal' ? 'hot meal' : 'loaf'} for lunch at the ${L.title.toLowerCase()}`; } else S.shop(p, L); L.visits++;
  };
  function pay2(p, L, amt) { if (p.purse >= amt) p.purse -= amt; else p.hh.savings -= amt; if (L.owner?.city) { S.earn(L.island, amt, `tickets and fees`); L.tickets += amt; } else L.cash += amt; L.earned += amt; }
  // a visit for leisure: pay the ticket (if any), feel better
  //   at the arena and the theatres the seat goes by class: the front rows for the rich, the middle for the middling, standing room at the top for the poor
  S.seatClass = p => p.hh.cls === 'rich' || p.office ? 0 : p.hh.cls === 'mid' ? 1 : 2;
  S.visit = (p, L) => {
    L.visits++; const seated = L.arena || /actor/.test(L.trade);
    if (L.ticket) { const t = L.ticket * (seated ? [4, 1, .25][S.seatClass(p)] : 1); pay2(p, L, t); p.paid = t; }
    if (L.service && L.service !== 'doctor' && L.service !== 'lesson') service(p, L);
    if (L.retail && rnd() < .6) { const k = pick(L.retail), got = buy(p, k, 1, L); if (got) p.lastBuy = `${GOODS[k].name.toLowerCase()} from a hawker at the ${L.title.toLowerCase()}`; }   // hawkers sell food and wine in the stands
    p.tired = Math.max(0, p.tired - .2); p.lastVisit = L.title;
  };
  // shows: games in the arena every afternoon, plays in the theatres later on; every fourth day is a festival (ludi) and work stops early
  S.festival = () => S.day % 4 === 3;
  S.showOn = L => L.arena ? S.t > .42 && S.t < S.showEnds(L) : /actor/.test(L.trade) ? S.t > .5 && S.t < .84 : false;
  S.showEnds = L => L.arena ? (S.festival() ? .85 : .8) : .84;
  // where a person goes to buy food: the nearest market, cookshop or food shop on their island
  const near = (p, test) => { let best = null, bd = 1e9; for (const L of S.places) if (L.island === p.hh.home.island && test(L)) { const d = Math.hypot(L.x - p.x, L.z - p.z) * (.7 + rnd() * .6) * (L.markup || 1) ** 2 / (L.draw || 1); if (d < bd) { bd = d; best = L; } } return best; };
  S.grocer = p => p.hh.kind === 'raider' ? near(p, L => L.raider && L.black) : near(p, L => (L.market || L.sells.includes('bread')) && (!L.pirate || p.hh.kind === 'pirate') && !L.raider && !L.onsite && !L.black) || S.foodStop(p);
  S.foodStop = p => p.hh.kind === 'raider' ? near(p, L => L.raider && L.black) : near(p, L => (L.market || L.sells.some(k => GOODS[k]?.food)) && (!L.pirate || p.hh.kind === 'pirate') && !L.raider && !L.onsite && !L.black);
  S.leisure = p => {
    if (S.outlaw(p)) return null;
    const list = S.places.filter(L => L.island === p.hh.home.island && L.leisure && !L.closed && (Math.hypot(L.x - p.x, L.z - p.z) < 300 || (S.showOn(L) && Math.hypot(L.x - p.x, L.z - p.z) < 900)) && (!L.ticket || p.purse + p.hh.savings > L.ticket * 20));
    if (!list.length) return null;
    const w = list.map(L => S.showOn(L) ? (L.arena ? 14 : 6) * (S.festival() ? 2 : 1) : 1), tot = w.reduce((a, b) => a + b, 0); let r = rnd() * tot;
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; } return list[list.length - 1];
  };
  // an errand: a person with money to spare goes to the one place on the island that sells something they want (a service, a tool, a book, a charm)
  S.errand = p => {
    if (p.status === 'enslaved' || p.kind !== 'adult' || S.outlaw(p)) return null; const cl = CLASSES[S.classOf(p)], hh = p.hh;
    if (hh.savings + p.purse < cl.expense * 8 * hh.members.length) return null;
    const keys = new Set(cl.wants.filter(([, r]) => r <= cl.cap).map(([k]) => k));
    const list = S.places.filter(L => L.island === hh.home.island && !L.market && !L.black && !L.pirate && !L.raider && !L.closed && ((L.service && keys.has('svc_' + L.service)) || L.sells.some(k => keys.has(k)) || L.retail?.some(k => keys.has(k))) && Math.hypot(L.x - p.x, L.z - p.z) < 700);
    return list.length ? pick(list) : null;
  };
  S.doctor = p => near(p, L => L.service === 'doctor');
  S.school = p => near(p, L => L.service === 'lesson');

  // ---- evening at home: the day's pay goes into the family purse ----
  S.home = (p) => { const hh = p.hh; if (!p.player && p.kind === 'adult' && p.purse > 40 && p.status !== 'enslaved') { const k = Math.floor(p.purse * .7); p.purse -= k; hh.savings += k; } };
  function eat(hh) {
    for (const m of hh.members) {
      if (m.state === 'captive') continue;
      const need = { ...S.needs(m) }; let fed = 0, want = 0; if (m.fed === S.day) need.bread = (need.bread || 0) * .3;
      for (const [k, q] of Object.entries(need)) { if (!GOODS[k].food && k !== 'barley') { hh.pantry[k] = Math.max(0, (hh.pantry[k] || 0) - q); continue; }   // wine, oil and salt are used up too
        want += q; const has = hh.pantry[k] || 0, e = Math.min(has, q); fed += e; hh.pantry[k] = has - e; }
      // bread can stand in for anything else
      if (fed < want && (hh.pantry.bread || 0) > 0) { const e = Math.min(hh.pantry.bread, want - fed); hh.pantry.bread -= e; fed += e; }
      if (fed < want && (hh.pantry.grain || 0) > 0) { const e = Math.min(hh.pantry.grain * 8, want - fed); hh.pantry.grain -= e / 8; fed += e; }   // home-baked loaves
      const ratio = want ? fed / want : 1; m.hunger = Math.max(0, Math.min(3, m.hunger + (1 - ratio) - .3));
      if (m.hunger > 1) m.hp = Math.max(5, m.hp - 8 * m.hunger); else m.hp = Math.min(100, m.hp + 6 + (hh.home.tier || 0) + (hh.home.comfort || 0) * .5 + Math.max(0, (S.islands[hh.home.island]?.fx?.healthNet || 0) * .3));
      m.tired = 0;
    }
  }

  // ---- stats: every person's stat line comes from their body (age, trade, training), their kit and their experience ----
  S.difficulty = 'medium';
  const bodyOf = p => p.kind === 'child' ? 'child' : p.kind === 'elder' ? 'elder' : p.hero ? 'champion' : p.gladiator ? ((p.wins || 0) >= 5 ? 'champion' : 'gladiator') : (p.slew || 0) >= 2 ? 'champion'
    : p.hh.kind === 'pirate' || p.hh.kind === 'raider' ? 'pirate' : /hunter|venator/.test(p.tag) ? 'hunter' : /vigil|guard|watch|soldier/.test(p.tag) ? 'guard' : /sailor|nauta|fisher|stevedore|diver|shipwright/.test(p.tag) ? 'sailor'
    : /miner|farmer \(colonus|porter|smith|mason|builder|groom|shepherd|swineherd|muleteer|quarry|tanner|caulker|vintner|presser|stevedore/.test(p.tag) ? 'labourer' : 'civilian';
  S.bodyOf = bodyOf;
  S.line = p => {
    const B = BODY[bodyOf(p)], L = { body: B.name, atk: B.atk, def: B.def, arm: 0, shd: 0, chg: 0, hits: B.hits, mor: B.mor, heat: B.heat, ground: { ...(B.ground || {}) }, rank: xpRank(p.xp), style: 'brawl', arch: 'sword', dmg: 1 };
    let melee = null, mv = -1, missile = null, ms = -1; const slots = {};
    p.inv.forEach(([it, , r], i) => {
      const s = itemStats(it, r); if (!s) return;
      if (s.slot === 'weapon') { if (s.atk > 0 || !s.miss) { const v = s.atk + (s.chg || 0) / 3 + (s.ap ? 1 : 0) + (s.def || 0) / 2; if (v > mv) { mv = v; melee = { it, r, i, s }; } } if (s.miss && s.miss > ms) { ms = s.miss; missile = { it, r, i, s }; } }
      else { const v = (s.arm || 0) + (s.shd || 0) + (s.def || 0); if (!slots[s.slot] || v > slots[s.slot].v) slots[s.slot] = { it, r, i, s, v }; }
    });
    const w = melee ? melee.s : itemStats('fists');
    L.atk += w.atk; L.chg += w.chg || 0; L.def += w.def || 0; L.style = w.style; L.arch = w.arch; L.ap = !!w.ap; L.dmg = w.dmg || 1; if (w.attacks) L.attacks = w.attacks;
    if (missile) { L.miss = missile.s.miss; L.ammo = missile.s.ammo; L.missAp = !!missile.s.ap; }
    for (const k of Object.values(slots)) { L.arm += k.s.arm || 0; L.shd += k.s.shd || 0; L.def += k.s.def || 0; }
    if (L.arm > 6) L.heat += 1;
    if (p.hunger > 1) { L.atk -= 1; L.mor -= 1; }
    L.weapon = melee ? itemName([melee.it, 1, melee.r]) : 'bare fists'; L.weaponAt = melee ? melee.i : -1;
    L.missile = missile && missile !== melee ? itemName([missile.it, 1, missile.r]) : null;
    L.kit = Object.values(slots).map(k => itemName([k.it, 1, k.r]));
    L.power = power(L); return L;
  };
  S.beastLine = B => { const w = itemStats(B.weapon), b = BEAST_STATS[B.key] || {}; return { ...b, body: B.name, atk: (b.atk || 0) + w.atk, chg: w.chg || 0, ap: !!w.ap, dmg: w.dmg || 1, attacks: w.attacks, style: w.style, arch: b.arch || w.arch, weapon: B.weapon, ground: { ...(b.ground || {}) }, rank: b.rank || 0, power: 0 }; };
  for (const c of Object.values(CREATURES)) c.power = power(S.beastLine(c), c.pack || 1);
  S.weapon = p => { const L = S.line(p); return [L.weaponAt >= 0 ? p.inv[L.weaponAt][0] : 'fists', L.atk, L.weaponAt, L.weapon]; };
  S.armour = p => { const L = S.line(p); return L.arm + L.shd; };
  const lineOf = x => x.line || (x.hh ? S.line(x) : x.key ? S.beastLine(x) : x.lineFn ? x.lineFn() : S.beastLine(x));
  // a fight: one person or a group against another. Facing, ground, charges, fatigue, morale and the kill roll decide it (stats.js).
  S.fight = (a, b, why = 'fight', lethal = true, o = {}) => {
    const A = [].concat(a), B = [].concat(b);
    const wrap = x => ({ ref: x, line: lineOf(x), hp: x.hp ?? 100, hh: x.hh, name: x.name });
    const fa = A.map(wrap), fb = B.map(wrap);
    const threat = B.some(x => !x.hh || x.hh.kind === 'pirate');
    const r = battle(fa, fb, { ground: o.ground, lethal, charge: o.charge, dlf: threat ? DIFFICULTY[S.difficulty] : 1, rnd });
    for (const f of [...fa, ...fb]) f.ref.hp = f.hp;
    const winSide = r.winner === 'a' ? fa : fb, loseSide = r.winner === 'a' ? fb : fa;
    const standing = winSide.filter(f => !r.fallen.includes(f));
    const winner = (standing[0] || winSide[0]).ref, loser = loseSide[0].ref;
    for (const f of winSide) if (f.hh) f.ref.xp = (f.ref.xp || 0) + 1 + loseSide.filter(x => r.fallen.includes(x)).length;
    const out = { winner, loser, weapons: [fa[0].line.weapon, fb[0].line.weapon], lines: [fa[0].line, fb[0].line], died: false, notes: r.notes, fallen: r.fallen.map(f => f.ref), routed: r.routed.map(f => f.ref), rounds: r.rounds, winSide: winSide.map(f => f.ref), loseSide: loseSide.map(f => f.ref) };
    for (const f of r.fallen) {
      if (!f.hh) continue;                                              // beasts are handled by the hunt
      const killer = (f.ref === loser || loseSide.includes(f)) ? winner : (loseSide.find(x => !r.fallen.includes(x)) || loseSide[0]).ref;
      if (lethal) { S.die(f.ref, killer, why); if (f.ref === loser) out.died = true; } else f.ref.hp = 5;
    }
    for (const f of [...fa, ...fb]) if (f.hh && f.ref.hp > 0) f.ref.hp = Math.max(5, f.ref.hp);
    if (!lethal) loser.hp = Math.max(5, loser.hp);
    return out;
  };
  const things = list => { const u = [...new Set(list.map(i => i[0]))]; return u.length > 3 ? `${u.slice(0, 3).join(', ')} and ${u.length - 3} more` : u.join(', '); };
  S.things = things;
  S.die = (p, killer, why) => {
    if (p.hero) { p.hp = 60; p.inv = p.kit.map(e => [...e]); say(`${p.name} was beaten ${why || ''}, but the gods carried him off to fight another day.`, 'death', p); return; }
    const loot = p.inv.filter(([it]) => it !== 'tunic'), purse = Math.max(0, p.purse);
    if (killer && !killer.hh && killer.key && S.beasts?.[killer.key]) killer = S.beasts[killer.key];
    if (killer) { killer.purse = (killer.purse || 0) + purse; (killer.inv ||= []).push(...loot); }
    if (!p.hh) { p.hp = 0; return; }                                  // a beast falls: the hunt deals with it
    p.purse = 0; p.inv = [['tunic', 1]]; p.hp = 60; p.hunger = 0; p.deaths = (p.deaths || 0) + 1; p.respawn = true;
    if (p.hero) p.inv = p.kit.map(e => [...e]);                         // the gods look after their favourites
    if (p.gladiator && p.style) { p.inv.push(...GLADKIT[p.style].map(it => [it, 1])); const l = S.places.find(L => L.ludus); if (l) l.cash -= 200; }   // the lanista re-arms his fighters
    if (p.state === 'captive') p.state = 'home';
    S.stats.deaths++;
    say(`${p.name} fell${why ? ` (${why})` : ''}${killer ? ` to ${killer.name}, who took ${fmt(purse)} and ${loot.length ? things(loot) : 'nothing else'}` : ''}. ${p.sex === 'f' ? 'She' : 'He'} wakes at home with an empty purse, but keeps the house, the job and the family savings.`, 'death', p);
  };
  // spare weapons and armour go to market (pirates sell at the black market)
  function sellLoot(p) {
    const L = S.line(p), keep = new Set(['tunic', 'sandals', 'tools']); if (L.weaponAt >= 0) keep.add(p.inv[L.weaponAt][0]);
    const mi = p.inv.findIndex(e => e[0] && ITEM[e[0]]?.miss && itemName([e[0], 1, e[2]]) === L.missile); if (mi >= 0) keep.add(p.inv[mi][0]);
    const seen = new Set(); const extra = p.inv.filter(([it]) => { if (!(isWeapon(it) || isArmour(it)) || ITEM[it].beast) return false; if (!keep.has(it) && isWeapon(it)) return true; if (isArmour(it)) { const sl = ITEM[it].slot; if (seen.has(sl)) return true; seen.add(sl); } return false; });
    for (const e of extra.slice(0, 2)) { const v = Math.round(worth(e[0], e[2]) * .5); p.purse += v; p.inv.splice(p.inv.indexOf(e), 1); const fence = p.hh.kind === 'pirate' ? S.places.find(L => L.black && !L.raider) : p.hh.kind === 'raider' ? S.places.find(L => L.black && L.raider) : null; if (fence) { (fence.loot ||= []).push(e[0]); fence.cash -= v; } }
  }

  // ---- debt: the mine or the gladiator school ----
  const goldMine = () => S.places.find(L => L.name === 'Mine'), ludusOn = id => S.places.find(L => L.ludus && L.island === id), arenaOn = id => S.places.find(L => L.arena && L.name === 'Amphitheatre' && L.island === id);
  S.debtPlace = p => p.debtTo === 'ludus' ? ludusOn(p.hh.home.island) || ludusOn('atlantis') : goldMine();
  function debts(hh) {
    if (hh.player && hh.savings < 0) { const a = hh.members[0], t = Math.min(Math.max(0, a.purse), -hh.savings); a.purse -= t; hh.savings += t; }   // Shash keeps his money in his purse
    if (hh.savings > -30 * DENARIUS || hh.kind) return;
    if (hh.members.some(m => m.state === 'debt')) return;
    const a = hh.members.filter(m => m.kind === 'adult' && m.state !== 'captive' && m.status !== 'enslaved').sort((x, y) => y.hp - x.hp)[0]; if (!a) return;
    const fight = a.sex === 'm' && a.age < 36 && a.hp > 70 && rnd() < .4 && ludusOn('atlantis');
    a.debtTo = fight ? 'ludus' : 'mine'; a.state = 'debt'; a.debtOwed = -hh.savings;
    if (fight) { a.purse += 200; hh.savings += 200; say(`${a.name} owed ${fmt(a.debtOwed)} and signed on at the gladiator school for the signing fee and the prize money.`, 'debt', a); a.inv.push(['wooden sword (rudis)', 1]); }
    else say(`${a.name} owed ${fmt(a.debtOwed)} and has gone to dig at the gold mine until the debt is paid.`, 'debt', a);
  }
  // working off a debt: the mine pays straight to the creditors; the arena pays prizes
  S.debtWork = (p, dt) => {
    const f = dt / DAY;
    if (p.debtTo === 'mine') { p.hh.savings += 24 * f / .3 * .3 * 3; p.hp = Math.max(20, p.hp - 6 * f); const m = goldMine(); if (m) { const I = M(m.island); I.stock.goldOre = (I.stock.goldOre || 0) + .03 * f; } }
    if (p.hh.savings >= 0) { p.state = 'home'; p.debtTo = null; p.goHome = true; say(`${p.name} has paid off the family's debt and comes home.`, 'debt', p); }
  };

  // ---- the games: bouts in the arena between the troupe and anyone working off a debt; the crowd bets ----
  S.bout = (island = 'atlantis') => {
    const A = arenaOn(island); if (!A) return null;
    const pool2 = S.people.filter(p => p.hh.home.island === island && p.hp > 45 && p.state !== 'captive' && (p.gladiator || (p.debtTo === 'ludus' && p.state === 'debt')));
    if (pool2.length < 2) return null;
    const a = pick(pool2); let b = pick(pool2); for (let k = 0; b === a && k < 6; k++) b = pick(pool2); if (a === b) return null;
    const ra = (a.wins || 0) + 1, rb = (b.wins || 0) + 1, oddsA = ra / (ra + rb);
    const r = S.fight(a, b, 'in the arena', rnd() < .5, { ground: 'sand' }); const W2 = r.winner, Lz = r.loser;
    W2.wins = (W2.wins || 0) + 1; const prize = 800; W2.purse += prize; S.spend(island, prize, 'prizes at the games'); S.stats.bouts++;
    say(`In the arena ${W2.name} (${r.weapons[W2 === a ? 0 : 1]}) beat ${Lz.name} (${r.weapons[W2 === a ? 1 : 0]}) and won ${fmt(prize)}.${r.died ? '' : ` ${Lz.name} was spared and carried to the infirmary.`}`, 'arena', W2);
    // bets: people with spare silver stake some of it at the betting tables; the house keeps a tenth
    let house = 0, n = 0;
    for (const hh of S.households) {
      if (hh.home.island !== island || hh.savings < 100 * DENARIUS || rnd() > .06) continue;
      const p = hh.members[0], stake = Math.floor(hh.savings * (.02 + rnd() * .05)), onA = rnd() < oddsA, won = (onA ? a : b) === W2, odds = onA ? 1 / oddsA : 1 / (1 - oddsA);
      if (won) { const w = Math.floor(stake * (odds - 1) * .9); hh.savings += w; house -= w; } else { hh.savings -= stake; house += stake; }
      n++; if (rnd() < .25) say(`${p.name} bet ${fmt(stake)} on ${(onA ? a : b).name} and ${won ? 'won' : 'lost'}.`, 'bet', p);
    }
    const owner = A.owner; if (owner && !owner.city) owner.hh.savings += house; else if (house > 0) S.earn(island, house, 'betting tables (the house)');
    A.earned += Math.max(0, house); A.bets = (A.bets || 0) + n; A.house = (A.house || 0) + house;
    return r;
  };

  // ---- pirates: now and then they seize a merchant for ransom and sell the cargo on the black market ----
  S.raid = () => {
    const cove = S.places.find(L => L.black && !L.raider); if (!cove) return;
    const pirates = S.people.filter(p => p.hh.kind === 'pirate' && p.kind === 'adult' && p.hp > 40);
    const victims = S.people.filter(p => p.kind === 'adult' && p.state !== 'captive' && p.state !== 'debt' && p.job && /merchant|porter|fisher|clerk/.test(p.job.trade));
    if (!victims.length || !pirates.length) return;
    const pirateFleet = Math.max(1, Math.ceil(pirates.length / 8)) * shipPower('lembos'), escorts = S.ships.filter(sh => sh.ram || SHIP_CLASSES[sh.cls]?.ram).reduce((a, sh) => a + S.shipPower(sh), 0);
    if (escorts && autoresolve(escorts, pirateFleet, rnd).winner === 'a' && rnd() < .5) { say(`Pirates came out of the cove, but turned back when they saw the rams of the merchant fleet.`, 'pirate'); return; }
    const v = pick(victims), pr = pick(pirates); S.stats.raids++;
    const band = pirates.filter(x => x !== pr && x.hp > 40).slice(0, Math.floor(rnd() * 3)); band.unshift(pr);
    const guards = rnd() < .5 ? S.people.filter(g => /vigil|guard/.test(g.tag) && g.hh.home.island === v.hh.home.island && g.hp > 50 && g.state !== 'debt').slice(0, 2) : [];
    if (S.weapon(v)[1] > 3 || guards.length) {                       // armed men and the watch fight back
      const r = S.fight([v, ...guards], band, 'fighting off pirates', true, { ground: 'sand' });
      if (r.winSide.includes(v) || r.winSide.some(x => guards.includes(x))) { say(`${v.name}${guards.length ? ` and ${guards.length} of the watch` : ''} fought off ${band.length > 1 ? `${band.length} pirates under ${pr.name}` : pr.name}${r.notes.includes('flank') ? ', taking them on the flank,' : ''} and kept the cargo.`, 'pirate', v); return; }
      if (r.died || v.state === 'home' && v.hp <= 5) return;
    }
    const ransom = 20 * AUREUS, cargo = pick(['wine', 'oil', 'cloth', 'pottery', 'garum']);
    v.state = 'captive'; v.ransom = ransom; v.captiveAt = cove; v.heldSince = S.day; v.heldBy = 'pirates';
    cove.stock[cargo] = (cove.stock[cargo] || 0) + 30; cove.sells = [...new Set([...cove.sells, cargo])];
    const lost = v.inv.filter(([it]) => it !== 'tunic'); v.inv = v.inv.filter(i => !lost.includes(i)); for (const [it] of lost) (cove.loot ||= []).push(it);
    pr.purse += Math.max(0, v.purse); v.purse = 0;
    say(`Pirates under ${pr.name} seized ${v.name} with a cargo of ${GOODS[cargo].name.toLowerCase()}. They want a ransom of ${fmt(ransom)}. The cargo is on sale at the black market.`, 'pirate', v);
  };
  // ---- raiders: out of the northern wilds they fall on lonely farms and workplaces, take what they can carry and sometimes a captive ----
  S.landRaid = () => {
    const camp = S.places.find(L => L.black && L.raider); if (!camp) return;
    const raiders = S.people.filter(p => p.hh.kind === 'raider' && p.kind === 'adult' && p.hp > 40 && p.state !== 'captive');
    if (raiders.length < 2) return;
    const targets = S.places.filter(L => L.island === 'atlantis' && !L.public && !L.raider && !L.pirate && (L.farm || L.herd || L.outdoor || L.onsite) && Math.hypot(L.x - camp.x, L.z - camp.z) < 1300);
    if (!targets.length) return;
    const T = pick(targets), band = raiders.sort(() => rnd() - .5).slice(0, 2 + Math.floor(rnd() * Math.min(5, raiders.length - 1))), chief = band[0];
    S.stats.landRaids = (S.stats.landRaids || 0) + 1; S.lastRaid = { at: T, band, day: S.day, t: S.t };
    const able = p => p.kind === 'adult' && p.hp > 40 && p.state !== 'captive' && p.state !== 'debt';
    const fort = S.places.filter(L => L.fort).flatMap(L => L.workers).filter(able);
    const fortNear = S.places.some(L => L.fort && Math.hypot(L.x - T.x, L.z - T.z) < 700);
    const side = [...T.workers.filter(able).slice(0, 4), ...(fortNear && rnd() < .6 ? fort.slice(0, 3) : [])];
    if (side.length) {
      const r = S.fight(side, band, 'fighting off raiders', true, { ground: 'scrub' });
      if (r.winSide.includes(side[0]) || r.winSide.some(x => side.includes(x))) { say(`Raiders under ${chief.name} came down on the ${T.title.toLowerCase()}, but ${side[0].name.split(',')[0]}${side.length > 1 ? ` and ${side.length - 1} others` : ''}${fortNear && side.some(x => fort.includes(x)) ? ', with soldiers from the frontier fort,' : ''} drove them off${r.fallen.some(x => band.includes(x)) ? ' and left raiders dead in the fields' : ''}.`, 'pirate', side[0]); return; }
    }
    // what they carry off: goods from the stores, animals from the pens, coin from the strongbox
    const took = [];
    const goods = Object.entries(T.stock).filter(([k, q]) => q >= 1 && GOODS[k]).sort((a, b) => b[1] * GOODS[b[0]].base - a[1] * GOODS[a[0]].base).slice(0, 2);
    for (const [k, q] of goods) { const n = Math.min(q, Math.ceil(q * .6)); T.stock[k] -= n; camp.stock[k] = (camp.stock[k] || 0) + n; camp.sells = [...new Set([...camp.sells, k])]; took.push(`${Math.round(n)} ${GOODS[k].name.toLowerCase()}`); }
    if (T.herd) for (const a of ['sheep', 'goats', 'pigs', 'cattle']) if ((T.herd[a] || 0) >= 2) { const n = Math.min(T.herd[a] - 1, 2 + Math.floor(rnd() * 3)); T.herd[a] -= n; camp.stock[a] = (camp.stock[a] || 0) + n; took.push(`${n} ${a}`); break; }
    const coin = Math.floor(Math.max(0, T.cash) * (T.safe ? .1 : .4)); if (coin > 0) { T.cash -= coin; chief.purse += coin; took.push(fmt(coin)); }
    let cap = '';
    const vs = T.workers.filter(p => p.state !== 'captive' && p.kind === 'adult' && p.status !== 'enslaved' && p.hp > 5);
    if (vs.length && rnd() < .35) { const v = pick(vs); v.state = 'captive'; v.ransom = 8 * AUREUS; v.captiveAt = camp; v.heldSince = S.day; v.heldBy = 'raiders'; cap = ` and took ${v.name} into the hills for a ransom of ${fmt(v.ransom)}`; }
    say(`Raiders under ${chief.name} fell on the ${T.title.toLowerCase()} and carried off ${took.length ? took.join(', ') : 'what little they found'}${cap}. The stolen goods are on sale at the raiders' camp.`, 'pirate', chief);
    for (const p of band) p.goRaid = T;
  };
  function raiderRecruits() {
    const homes = S.households.filter(h => h.kind === 'raider'); if (!homes.length) return;
    const n = S.people.filter(p => p.hh.kind === 'raider' && p.kind === 'adult').length, cap = homes.length * 3;
    const poor = S.islands.atlantis.fx?.orderNet < 0 ? .6 : .3;
    if (n < cap && rnd() < poor) { const hh = pick(homes), p = person(hh, rnd() < .9 ? 'm' : 'f', 18 + Math.floor(rnd() * 22), 'adult'); p.tag = 'raider'; S.stats.recruits = (S.stats.recruits || 0) + 1; if (rnd() < .4) say(`${p.name} ran off to the raiders in the northern wilds: a deserter, a runaway or a ruined farmer.`, 'pirate', p); }
  }
  function ransoms() {
    for (const v of S.people) {
      if (v.state !== 'captive') continue;
      if (v.hh.savings > v.ransom) { v.hh.savings -= v.ransom; v.captiveAt.cash += v.ransom; v.state = 'home'; v.respawn = true; say(`The family of ${v.name} paid ${fmt(v.ransom)} and the ${v.heldBy || 'pirates'} let ${v.sex === 'f' ? 'her' : 'him'} go.`, 'pirate', v); }
      else if (S.day - v.heldSince > 3) { S.spend(v.hh.home.island, v.ransom, 'ransoms'); v.captiveAt.cash += v.ransom; v.state = 'home'; v.respawn = true; say(`The governor paid ${fmt(v.ransom)} from the treasury to free ${v.name} from the ${v.heldBy || 'pirates'}.`, 'pirate', v); }
    }
  }

  // ---- hunts: a hunting party (heroes, gladiators, hunters; sailors with harpoons at sea) goes after the creatures for the bounty and the loot ----
  S.beasts = Object.fromEntries(Object.entries(CREATURES).map(([k, c]) => [k, { ...c, alive: true, hp: 100, n: c.pack || 1, inv: [[c.weapon, 1], ...c.loot.map(l => [l, 1])], purse: 0, slain: 0, kills: 0, day: 0 }]));
  const pack = B => Array.from({ length: B.n || 1 }, (_, i) => ({ key: B.key, name: B.name, weapon: B.weapon, hp: i ? 100 : B.hp, line: S.beastLine(B) }));
  S.party = (B, size) => {
    const able = p => p.kind === 'adult' && p.hp > 60 && p.state !== 'captive' && p.state !== 'debt' && p.status !== 'enslaved' && !p.hh.kind?.match(/pirate|raider/);
    const sea = B.sea, pool = S.people.filter(p => able(p) && (p.hero || p.gladiator || /hunter|vigil|guard/.test(p.tag) || (sea && /sailor|fisher|nauta/.test(p.tag)) || S.line(p).atk >= 9 || (p.slew || 0) > 0));
    return pool.map(p => [p, S.line(p).power + (p.hh.home.island === B.island ? 20 : 0) + rnd() * 20]).sort((a, b) => b[1] - a[1]).slice(0, size).map(x => x[0]);
  };
  S.hunt = (key, party) => {
    const B = S.beasts[key]; if (!B || !B.alive || B.peaceful) return null;
    party ||= S.party(B, B.prey ? 5 : Math.min(5, 1 + Math.ceil((B.hits || 1) * (B.n || 1) / 3)));
    if (!party.length) return null;
    const ours = party.reduce((a, p) => a + S.line(p).power, 0); if (ours < CREATURES[key].power * .5 && !B.prey) return null;   // nobody sets out against odds that bad
    if (B.sea) for (const p of party) if (!p.inv.some(e => ITEM[e[0]]?.miss)) p.inv.push(['harpoon', 1, 0]);   // the hunting boat hands out harpoons
    const foes = pack(B), r = S.fight(party, foes, `hunting ${B.name}`, true, { ground: B.ground, charge: (B.chg || 0) >= 6 ? 'b' : null });
    const killed = foes.filter(f => r.fallen.includes(f)).length, hero = r.winSide.includes(party[0]) ? (party.find(p => p.hp > 5) || party[0]) : party[0];
    if (B.n > 1 && killed) { B.n -= killed; for (const p of party) p.xp = (p.xp || 0) + killed; }
    if (r.winSide.includes(party[0]) && (B.n <= 1 || killed >= (B.n || 1) || !foes.some(f => !r.fallen.includes(f) && !r.routed.includes(f)))) {
      const escaped = foes.some(f => r.routed.includes(f)) && !killed;
      if (escaped) { B.hp = Math.max(30, foes[0].hp); say(`${B.name[0].toUpperCase() + B.name.slice(1)} broke away from ${hero.name.split(',')[0]}'s party ${B.where} and escaped, wounded.`, 'hunt', hero); return r; }
      B.alive = false; B.day = S.day; B.slain++; B.hp = 100; B.n = CREATURES[key].pack ? 2 : 1;
      const used = S.line(hero).weapon, loot = B.inv.filter(([it]) => !WEAPONS[it]?.beast); B.inv = [[CREATURES[key].weapon, 1], ...CREATURES[key].loot.map(l => [l, 1])];
      for (const it of loot) hero.inv.push([it[0], it[1] || 1, WEAPONS[it[0]] ? 6 : it[2] || 0]); hero.purse += B.purse; B.purse = 0;
      for (const p of party) { p.slew = (p.slew || 0) + 1; p.xp = (p.xp || 0) + (B.hits || 1); }
      const id = CREATURES[key].island, share = Math.round(B.bounty / party.length); if (B.bounty) { S.spend(S.islands[id] ? id : 'atlantis', B.bounty, 'bounties for slain beasts'); for (const p of party) p.purse += share; }
      if (CREATURES[key].meat) S.landCatch(hero.hh.home.island, B.prey ? { meat: CREATURES[key].meat, oil: 60 } : { meat: CREATURES[key].meat, hides: 2 }, `${hero.name} and the hunters`);
      say(`${hero.name.split(',')[0]}${party.length > 1 ? ` and ${party.length - 1} others` : ''} ${B.prey ? 'took' : 'slew'} ${B.name} ${B.where}${r.notes.includes('flank') ? ', closing in from the flanks,' : ''} with ${used}${loot.length ? `, took ${things(loot)}` : ''}${B.bounty ? `, and shared a bounty of ${fmt(B.bounty)}` : ''}.`, 'hunt', hero);
    } else {
      B.kills += r.fallen.filter(x => x.hh).length; B.hp = Math.min(100, Math.max(B.hp, 60));
      if (rnd() < .5) say(`${B.name[0].toUpperCase() + B.name.slice(1)} drove off a hunting party under ${hero.name.split(',')[0]} ${B.where}.`, 'hunt', hero);
    }
    return r;
  };
  // threats grow: packs breed, beasts come back, pirates recruit; and they go after people
  function beasts() {
    for (const B of Object.values(S.beasts)) {
      if (!B.alive && S.day - B.day >= B.back) { B.alive = true; B.hp = 100; if (B.back > 3) say(`Word comes that ${B.name} is back ${B.where}.`, 'hunt'); }
      if (B.alive && CREATURES[B.key].pack && B.n < 9 && rnd() < .5) B.n++;
      if (B.alive && B.hp < 100) B.hp = Math.min(100, B.hp + 15);
    }
    if (rnd() < .45) { const alive = Object.keys(S.beasts).filter(k => S.beasts[k].alive && !S.beasts[k].peaceful); if (alive.length) S.hunt(pick(alive)); }
    threats();
  }
  // beasts attack people at work; whoever is near joins in with what they carry
  function threats() {
    const at = (B, re) => S.people.filter(p => p.kind === 'adult' && p.state !== 'captive' && p.hh.home.island === B.island && p.job && re.test(p.tag));
    const attack = (B, victims, where) => {
      if (!victims.length) return; const v = pick(victims), helpers = victims.filter(x => x !== v && x.job === v.job).slice(0, 2), side = [v, ...helpers];
      const foes = pack(B).slice(0, B.pack ? Math.min(B.n, 4) : 1), r = S.fight(side, foes, `attacked by ${B.name}`, true, { ground: B.ground, charge: 'b' });
      const killed = foes.filter(f => r.fallen.includes(f)).length; if (B.n > 1) B.n = Math.max(1, B.n - killed);
      if (r.winSide.includes(v)) { if (killed && !B.pack) { B.alive = false; B.day = S.day; B.slain++; } say(`${B.name[0].toUpperCase() + B.name.slice(1)} attacked ${v.name.split(',')[0]} ${where}, ${killed ? `and ${side.length > 1 ? 'they' : (v.sex === 'f' ? 'she' : 'he')} killed ${B.pack ? `${killed} of the pack` : 'it'}` : 'but was driven off'}.`, 'hunt', v); }
      else { B.kills++; S.stats.attacks = (S.stats.attacks || 0) + 1; say(`${B.name[0].toUpperCase() + B.name.slice(1)} attacked ${v.name.split(',')[0]} ${where}.${r.died ? '' : ` ${v.sex === 'f' ? 'She' : 'He'} got away hurt.`}`, 'hunt', v); }
    };
    const W2 = S.beasts;
    if (W2.wolf?.alive && W2.wolf.n >= 3 && rnd() < .25) attack(W2.wolf, at(W2.wolf, /./), W2.wolf.where);
    if (W2.boar?.alive && rnd() < .2) attack(W2.boar, at(W2.boar, /farmer|shepherd|swineherd|groom/), 'out in the fields');
    if (W2.shark?.alive && rnd() < .15) attack(W2.shark, at(W2.shark, /fisher|diver/), 'at the fishing grounds');
    // sea monsters fall on merchant ships: the crew and marines fight; a beaten ship loses cargo and men
    for (const k of ['scylla', 'serpent', 'ketos']) {
      const B = W2[k]; if (!B?.alive || rnd() > .08 || !S.ships.length) continue; const sh = pick(S.ships);
      const res = autoresolve(S.shipPower(sh), CREATURES[k].power, rnd);
      if (res.winner === 'a') say(`${B.name[0].toUpperCase() + B.name.slice(1)} rose against the ${sh.name}, but the crew${sh.ram ? ' and marines' : ''} beat it off with spears and oars.`, 'hunt');
      else { const lost = Math.round(sh.value * .05); sh.value -= lost; sh.lost = (sh.lost || 0) + 1; S.stats.attacks = (S.stats.attacks || 0) + 1; say(`${B.name[0].toUpperCase() + B.name.slice(1)} struck the ${sh.name} ${B.where}. Men were lost and the hold was damaged (${fmt(lost)}).`, 'hunt'); }
    }
    // army units in the field sweep the island for beasts and pirates
    const forces = S.forces ? S.forces() : [];
    for (const u of forces) {
      if (rnd() > .15) continue; const def = u.def, st = def.stats; if (!st || def.ship) continue;
      const targets = Object.values(W2).filter(B => B.alive && !B.sea && !B.peaceful && B.island === 'atlantis');
      const pirates = S.people.filter(p => p.hh.kind === 'pirate' && p.kind === 'adult' && p.hp > 30);
      const raiders = S.people.filter(p => p.hh.kind === 'raider' && p.kind === 'adult' && p.hp > 30 && p.state !== 'captive');
      if (raiders.length > 4 && rnd() < .4) {
        const P2 = power({ ...st, rank: u.exp || 0 }, menOf(def) / 10), res = autoresolve(P2, raiders.reduce((a, p) => a + S.line(p).power, 0), rnd), camp = S.places.find(L => L.black && L.raider);
        if (res.winner === 'a') { const n = Math.max(1, Math.round(raiders.length * res.lossLoser)); for (const p of raiders.slice(0, n)) S.die(p, null, `when the ${def.name} stormed the raiders' camp`); if (camp) { const back = Object.entries(camp.stock).filter(([, q]) => q >= 1); for (const [k, q] of back) { S.landCatch('atlantis', { [k]: q }, ''); camp.stock[k] = 0; } } u.exp = Math.min(9, (u.exp || 0) + 1); say(`The ${def.name} marched into the northern wilds and stormed the raiders' camp. ${n} raiders fell; the stolen goods went back to market.`, 'army'); }
        else say(`The raiders ambushed the ${def.name} in the northern wilds and drove them back.`, 'army');
        continue;
      }
      const P = power({ ...st, rank: u.exp || 0 }, menOf(def) / 10);
      if (pirates.length > 6 && rnd() < .5) {
        const res = autoresolve(P, pirates.reduce((a, p) => a + S.line(p).power, 0), rnd);
        if (res.winner === 'a') { const n = Math.max(1, Math.round(pirates.length * res.lossLoser)); const cove = S.places.find(L => L.black && !L.raider); for (const p of pirates.slice(0, n)) S.die(p, null, `when the ${def.name} stormed the cove`); if (cove && cove.loot?.length) { const v = cove.loot.length * 200; S.earn('atlantis', v, 'loot seized from the pirates'); cove.loot = []; } say(`The ${def.name} swept the pirate cove: ${n} pirates fell and their loot went to the treasury.`, 'army'); u.exp = Math.min(9, (u.exp || 0) + 1); }
        else say(`The pirates beat back the ${def.name} at the cove.`, 'army');
      } else if (targets.length) {
        const B = pick(targets), res = autoresolve(P, CREATURES[B.key].power, rnd);
        if (res.winner === 'a') { B.alive = false; B.day = S.day; B.slain++; B.n = CREATURES[B.key].pack ? 2 : 1; if (rnd() < .5) u.exp = Math.min(9, (u.exp || 0) + 1); if (CREATURES[B.key].meat) S.landCatch('atlantis', { meat: CREATURES[B.key].meat }, `The ${def.name}`); say(`The ${def.name} hunted down ${B.name} ${B.where}.`, 'army'); }
      }
    }
  }
  // the pirate cove recruits: runaways, deserters and the desperate sign on when there is room
  function pirateRecruits() {
    const homes = S.households.filter(h => h.kind === 'pirate'); if (!homes.length) return;
    const n = S.people.filter(p => p.hh.kind === 'pirate' && p.kind === 'adult').length, cap = homes.length * 5;
    if (n < cap && rnd() < .45) { const hh = pick(homes), p = person(hh, rnd() < .85 ? 'm' : 'f', 18 + Math.floor(rnd() * 20), 'adult'); p.tag = 'pirate'; S.stats.recruits = (S.stats.recruits || 0) + 1; if (rnd() < .4) say(`${p.name} joined the pirates at the cove. They are ${n + 1} now.`, 'pirate', p); }
  }

  // ---- freedom: an enslaved person who has saved enough buys their freedom and pays the 5% tax ----
  function manumission() {
    for (const p of S.people) {
      if (p.status !== 'enslaved' || p.peculium < p.price * 1.05) continue;
      const hh = p.hh, tax = Math.ceil(p.price * .05); p.peculium -= p.price + tax; hh.savings += p.price; S.earn(hh.home.island, tax, 'freedom tax (vicesima libertatis)');
      p.status = 'freed'; p.purse += p.peculium; p.peculium = 0; S.stats.freed++;
      const nm = hh.fam.greek ? p.name : `${p.sex === 'm' ? pick(PRAE) : ''} ${p.sex === 'm' ? hh.fam.nomen : fem(hh.fam.nomen)} ${p.name}`.trim();
      say(`${p.name} paid ${fmt(p.price)} to ${hh.name} and ${fmt(tax)} in freedom tax, and is now free, as ${nm}. Freed people took their former owner's family name.`, 'freedom', p);
      p.name = nm; p.tag = p.job ? p.job.trade : '';
      if (p.job) { quit(p); } seekJob(p);
    }
  }

  // ---- empty houses: newcomers move in when work is waiting; families with money turn them into new businesses ----
  const BUSINESS = ['baker', 'butcher', 'potter', 'sculptor', 'painter', 'vasePainter', 'animalDealer', 'poulterer', 'grainSeller', 'cheesemonger', 'weaver', 'cobbler'];
  function openBusiness() {
    const empty = S.homes.filter(H => H.vacant && H.pick >= 0); if (!empty.length) return;
    const backers = S.households.filter(h => !h.kind && h.savings > 30 * AUREUS && h.owns.length < 4); if (!backers.length) return;
    const I = S.islands.atlantis, score = k => { const t = SHOPS[k]; const gs = [...Object.keys(t.out), ...(t.retail || [])]; return Math.max(...gs.map(x => I.prices[x] / GOODS[x].base + (I.lastDemand[x] || 0) / ((I.lastSupply[x] || 0) + 5) * .2)); };
    const kind = BUSINESS.slice().sort((a, b) => score(b) - score(a))[rnd() < .7 ? 0 : 1 + Math.floor(rnd() * 3)];
    const H = pick(empty), hh = backers.sort((a, b) => Math.hypot(a.home.x - H.x, a.home.z - H.z) - Math.hypot(b.home.x - H.x, b.home.z - H.z))[0];
    const cost = 20 * AUREUS; hh.savings -= cost;
    H.vacant = false; H.converted = kind;
    const L = addPlace(H.pick, H.name, { ...SHOPS[kind], title: `${SHOPS[kind].title} (was an empty house)` }, H.x, H.z, H.island, H.door, H.town);
    L.owner = hh.members[0]; hh.owns.push(L); L.cash = 600; S.stats.opened++;
    say(`${hh.members[0].name} bought an empty house for ${fmt(cost)} and opened ${/^[AEIOU]/.test(SHOPS[kind].title) ? 'an' : 'a'} ${SHOPS[kind].title.toLowerCase()} there, because ${Object.keys(SHOPS[kind].out)[0] || SHOPS[kind].retail?.[0] ? `${GOODS[Object.keys(SHOPS[kind].out)[0] || SHOPS[kind].retail[0]].name.toLowerCase()} sells well` : 'the street needs one'}.`, 'business', hh.members[0]);
    for (const p of adults()) if (!p.job && p.hh.home.island === L.island && L.workers.length < L.posts && p.status === 'free') seekJob(p);
  }
  // ---- arrivals: where posts stand open and nobody local is free to fill them, families come by sea to work (every island) ----
  //   they move into an empty house, or build one on an open plot (the island's treasury lends the cost, paid back in taxes)
  function arrivals(first) {
    for (const id of Object.keys(S.islands)) {
      const free = p => p.kind === 'adult' && !p.job && !p.domestic && p.status === 'free' && p.age < 60 && !p.hh.kind && p.state !== 'debt' && p.state !== 'captive';
      const idle = S.people.filter(p => free(p) && p.hh.home.island === id);
      // the open posts that no free local can reach: a family comes for each, and settles within walking distance of it
      const lim = L => L.onsite ? 150 : 560;
      for (const p of idle) seekJob(p);                                   // the locals first
      const want = S.places.filter(L => L.island === id && !L.raider && !L.pirate && !L.closed && openRole(L)).map(L => [L, L.posts - L.workers.length]).sort((a, b) => b[1] - a[1]);
      let n = first ? 160 : 5;
      for (let k = 0; k < want.length * 4 && n > 0 && S.people.length < 1800; k++) {
        const wk = want[k % want.length]; if (wk[1] <= .5) continue; wk[1] -= 1.6;
        if (!first && rnd() > .6 + (S.islands[id].fx?.growthNet || 0) * .03) continue;
        const L = wk[0], dist = q => Math.hypot(q.x - L.x, q.z - L.z);
        let H = S.homes.filter(h => h.vacant && h.island === id && dist(h) < lim(L)).sort((a, b) => dist(a) - dist(b))[0];
        if (!H) {
          let bi = -1, bd = lim(L); S.plots.forEach((q, i) => { if (!q.used && q.island === id) { const d = dist(q); if (d < bd) { bd = d; bi = i; } } });
          if (bi < 0) continue; const hc = (S.COSTS?.house || 0) / 4;   // a plain settler's house: the city lends the land and a quarter of the cost
          if (!first) { if (T(id).coins < hc * 6) continue; S.spend(id, hc, 'settlers\' houses'); } S.plots[bi].used = 'house'; H = newHome(S.plots[bi], 'house');
        }
        H.vacant = false; n--; const from = pick(['Corinth', 'Alexandria', 'Massilia', 'Ostia', 'Rhodes', 'Carthage', 'Syracuse', 'Antioch', 'Neapolis', 'Tarentum', 'Cyrene', 'Ephesus']);
        const hh = household(H, 'poor', { bonus: 400 }); hire(hh, true); S.stats.arrivals++;
        if (first) continue;
        const w = hh.members.find(m => m.job);
        say(`A family from ${from} came to ${S.islands[id].name || id} for work and moved into the ${H.name.toLowerCase()}: ${hh.members.map(m => m.name.split(',')[0]).join(', ')}. ${w ? `${w.name.split(',')[0]} starts tomorrow as ${/^[aeiou]/.test(w.job.trade) ? 'an' : 'a'} ${w.job.trade}.` : ''}`, 'arrival', hh.members[0]);
      }
    }
  }
  S.arrivals = arrivals;
  function births() {
    for (const hh of S.households) {
      if (hh.kind || rnd() > .004) continue; const mum = hh.members.find(m => m.sex === 'f' && m.kind === 'adult' && m.age < 40 && m.status === 'free'); if (!mum || hh.members.length > 7) continue;
      const c = person(hh, rnd() < .5 ? 'm' : 'f', 0, 'child'); c.newborn = true; S.stats.births++; say(`A baby, ${c.name}, was born to ${hh.name}.`, 'birth', c);
    }
  }

  // ---- farms: herds breed, the surplus goes to market, and farms buy stock when they run short ----
  function herds() {
    for (const L of S.places) {
      if (!L.herd) continue; const I = M(L.island), target = TYPES.find(([re]) => re.test(L.name))?.[1].herd || {}, staffed = L.workers.length > 0;
      for (const [a, n] of Object.entries(L.herd)) {
        const want = target[a] || 0; L.herd[a] = n * (staffed ? 1.03 : .99);
        if (a === 'chickens') { const e = L.herd[a] * .05; sell(L, 'eggs', e); }
        if (a === 'sheep') sell(L, 'wool', L.herd[a] * .02);
        if (a === 'goats' || a === 'sheep') sell(L, 'cheese', L.herd[a] * .15);
        if (L.herd[a] > want * 1.2) { const s = Math.floor(L.herd[a] - want); if (s >= 1) { L.herd[a] -= s; sell(L, a, s); } }
        else if (L.herd[a] < want * .7) { const got = stockUp(L, a, Math.ceil(want * .8 - L.herd[a])); if (got) { L.herd[a] += got; L.stock[a] -= got; L.boughtStock = `${Math.round(got)} ${GOODS[a].name.toLowerCase()}`; if (rnd() < .3) say(`The owner of ${L.title} bought ${L.boughtStock} at market for the farm.`, 'farm', L.owner?.city ? null : L.owner); } }
      }
    }
  }

  // ---- trade between islands: merchants ship goods from where they are cheap to where they are dear ----
  // ---- merchants import food from the mainland when it sells dear here: bought cheap abroad, freight and harbour dues paid, sold at the island price ----
  function needOf(id) { const n = {}; for (const p of S.people) { if (p.hh.home.island !== id || p.state === 'captive') continue; for (const [k, q] of Object.entries(S.needs(p))) n[k] = (n[k] || 0) + q; } return n; }
  S.needOf = needOf;
  function shareProfit(profit) { const cap = S.cargo() || 1; for (const sh of S.ships) { const share = profit * sh.hold * (1 + (sh.sails - 1) * .25) * OUTPUT(sh.tier) / cap; if (sh.owner) sh.owner.hh.savings += share; else S.earn('atlantis', share, 'profits of city ships'); } }
  function imports() {
    const cap = S.cargo();
    for (const id of Object.keys(S.islands)) {
      const I = S.islands[id], need = needOf(id); I.imported = {}; if (!Object.keys(need).length) continue;
      let room = cap * 120 * (id === 'atlantis' ? 1 : .35), total = 0;
      for (const k of [...FOODS, 'wine', 'oil', 'grain']) {
        const G = GOODS[k], dear = I.prices[k] / G.base, short = Math.max((need[k] || 0) * 1.1 - (I.lastMade[k] || 0) - (I.stock[k] || 0) * .3, dear > 1.1 ? (need[k] || 0) * Math.min(.6, dear - 1) : 0); if (short <= 1 || room <= 0) continue;
        const cost = G.base * .9, sellAt = I.prices[k] * .92; if (sellAt < cost * 1.05) continue;   // only when the margin beats freight and dues
        const q = Math.min(short, room); room -= q; total += q;
        I.stock[k] = (I.stock[k] || 0) + q; I.supply[k] = (I.supply[k] || 0) + q; I.imported[k] = q;
        const dues = q * I.prices[k] * .025; S.earn(id, dues, 'harbour dues (portorium)'); shareProfit(q * (sellAt - cost) - dues);
      }
      for (const k of ['papyrus', 'incense', 'rice']) {                  // goods no island makes come by sea, when someone wants them
        const G = GOODS[k], short = (I.lastDemand[k] || 0) * 1.1 - (I.stock[k] || 0) * .5; if (short <= .5 || room <= 0) continue;
        const q = Math.min(Math.ceil(short), room); room -= q; I.stock[k] = (I.stock[k] || 0) + q; I.supply[k] = (I.supply[k] || 0) + q; I.imported[k] = q;
        const dues = q * I.prices[k] * .025; S.earn(id, dues, 'harbour dues (portorium)'); shareProfit(q * (I.prices[k] * .92 - G.base * .9) - dues);
      }
      if (total > 50 && rnd() < .3) say(`Merchant ships brought ${Math.round(total)} loads of food from the mainland to ${I.name}, where it sells dearer.`, 'ship');
    }
  }
  // ---- Odysseus trades between the islands and the mainland in his black ship ----
  const ODY_KIT = [['bow and arrows', 1, 7], ['xiphos', 1, 5], ['bronze helmet', 1, 3], ['aspis (shield)', 1, 4], ['bronze cuirass', 1, 3], ['tunic', 1, 0]];
  S.odysseus = { id: -1, name: 'Odysseus, son of Laertes', sex: 'm', age: 45, kind: 'adult', status: 'free', hero: true, hp: 100, hunger: 0, xp: 36, purse: 40 * AUREUS, peculium: 0, inv: ODY_KIT.map(e => [...e]), kit: ODY_KIT, tag: 'king of Ithaca, sea trader', state: 'home', job: null,
    hh: { kind: 'hero', cls: 'rich', name: 'Odysseus and his crew', savings: 0, members: [], home: { island: 'atlantis', name: 'the black ship' }, pantry: {} },
    ship: { name: 'the black ship', cls: 'bireme', crew: 44, hold: 60, cargo: {}, at: 'atlantis', to: null, profit: 0, trips: 0 } };
  S.odysseus.hh.members.push(S.odysseus);
  function odysseus() {
    const O = S.odysseus, sh = O.ship, ports = [...Object.keys(S.islands).filter(id => S.islands[id].markets.length), 'mainland'];
    const priceAt = (id, k) => id === 'mainland' ? GOODS[k].base * (k === 'wine' || k === 'oil' ? 1.4 : 1) : S.islands[id].prices[k];
    // sell what is in the hold here
    let sold = 0; for (const [k, q] of Object.entries(sh.cargo)) { if (q <= 0) continue; const v = q * priceAt(sh.at, k) * .95; O.purse += v; sold += v; if (sh.at !== 'mainland') { const I = S.islands[sh.at]; I.stock[k] = (I.stock[k] || 0) + q; I.supply[k] = (I.supply[k] || 0) + q; S.earn(sh.at, v * .025, 'harbour dues (portorium)'); O.purse -= v * .025; } delete sh.cargo[k]; }
    // buy the cargo with the best margin to another port, as much as the purse and hold allow
    let best = null; for (const to of ports) { if (to === sh.at) continue; for (const k of Object.keys(GOODS)) { if (GOODS[k].svc || GOODS[k].animal && k !== 'horses') continue; const buy = priceAt(sh.at, k), sell = priceAt(to, k); const have = sh.at === 'mainland' ? 999 : (S.islands[sh.at].stock[k] || 0) * .5; const q = Math.min(sh.hold * (GOODS[k].base > 200 ? .1 : 1), have, O.purse * .6 / buy); const gain = q * (sell * .95 - buy * 1.03); if (q > 1 && (!best || gain > best.gain)) best = { to, k, q, gain, buy }; } }
    if (best && best.gain > 20) { O.purse -= best.q * best.buy; sh.cargo[best.k] = best.q; if (sh.at !== 'mainland') { const I = S.islands[sh.at]; I.stock[best.k] -= best.q; I.demand[best.k] = (I.demand[best.k] || 0) + best.q; } sh.to = best.to; }
    else sh.to = pick(ports.filter(p => p !== sh.at));
    const crewPay = sh.crew * 4; O.purse -= crewPay; sh.profit += sold - crewPay; sh.trips++;
    const nm = id => id === 'mainland' ? 'the mainland' : S.islands[id].name;
    if (best && rnd() < .35) say(`Odysseus sold his cargo at ${nm(sh.at)} for ${fmt(sold)} and loaded ${Math.round(best.q)} ${GOODS[best.k].name.toLowerCase()} for ${nm(best.to)}.`, 'ship');
    sh.at = sh.to; O.hh.home.island = sh.at === 'mainland' ? 'atlantis' : sh.at;
  }
  // ---- patrons and clients: rich households hand out the daily dole (sportula) to poor families who wait on them ----
  function patrons() {
    const poor = S.households.filter(h => h.cls === 'poor' && !h.kind); let total = 0;
    for (const hh of S.households) {
      if (hh.cls !== 'rich' || hh.kind || hh.savings < 3000) continue;
      if (!hh.clients) hh.clients = poor.filter(c => c.home.island === hh.home.island).sort(() => rnd() - .5).slice(0, 2 + Math.floor(rnd() * 3));
      for (const c of hh.clients) { hh.savings -= 6; c.savings += 6; total += 6; }
    }
    S.stats.doles = total; if (S.day % 5 === 0 && total) say(`Patrons handed out ${fmt(total)} in daily doles (sportulae) to their clients.`, 'note');
  }
  // ---- what buildings do for their island: health, public order, law, trade, farming, mining, growth, recruits ----
  const FX = [
    [L => L.service === 'bath' || /Thermae|Balnea|Baths/.test(L.name), { health: 2, order: 1 }],
    [L => L.service === 'doctor' || /Infirmary|Valetudinarium/.test(L.name), { health: 3 }],
    [L => /Temple|Shrine|Altar|Parthenon|Erechtheion|Tholos|Pantheon/.test(L.name), { order: 2, law: 1 }],
    [L => L.arena || /Theatre|Circus|Stadium|Odeon/.test(L.name), { games: 1, order: 2 }],
    [L => L.market, { trade: 2 }],
    [L => L.farm, { farming: 1 }],
    [L => /Mine|Quarry/.test(L.name), { mining: 1 }],
    [L => /[Ww]all|[Tt]ower|[Gg]ate|Barracks|Fort/.test(L.name), { law: 1, defence: 2 }],
    [L => /Latrinae|Fountain|Krene|Aqueduct|Nymphaeum|Cistern/.test(L.name), { health: 1 }],
    [L => /Library|Lecture|School|Scriptorium|Lesche/.test(L.name) || L.service === 'lesson', { growth: 1, law: .5 }],
    [L => /Governor|Forum|Agora|Basilica|Curia|Bouleuterion/.test(L.name), { law: 2, order: 1 }],
    [L => L.ludus || /Campus|Gymnasium|Palaestra|camp|Agoge|Training|Archery/.test(L.name), { recruit: 1 }],
    [L => /Harbour|Customs|Horrea|Warehouse/.test(L.name), { trade: 1 }],
  ];
  S.effectsOf = L => { const o = {}; for (const [f, e] of FX) if (f(L)) for (const [k, v] of Object.entries(e)) o[k] = (o[k] || 0) + v * POWER[L.tier || 0]; return o; };
  function effects() {
    for (const I of Object.values(S.islands)) I.fx = { health: 0, order: 0, law: 0, trade: 0, farming: 0, mining: 0, growth: 0, recruit: 0, defence: 0, games: 0 };
    for (const L of S.places) { if (L.closed) continue; const I = S.islands[L.island]; for (const [k, v] of Object.entries(S.effectsOf(L))) I.fx[k] += v; }
    for (const [id, I] of Object.entries(S.islands)) {
      const ppl = S.people.filter(p => p.hh.home.island === id), n = ppl.length || 1, hungry = ppl.filter(p => p.hunger > 1).length, pirates = ppl.filter(p => p.hh.kind === 'pirate' || p.hh.kind === 'raider').length;
      const f = I.fx; f.people = n;
      const per = n / 100, hs = hungry / n;
      f.healthNet = Math.max(-10, Math.min(10, f.health / per - 3 - hs * 20));
      f.orderNet = Math.max(-10, Math.min(10, (f.order + f.games + f.law * .5) / per - 6 - hs * 20 - pirates / 4));
      f.growthNet = Math.max(-5, Math.min(10, f.growth / per + f.healthNet * .3 + f.orderNet * .2 - 1));
      f.recruitXp = Math.max(0, Math.min(3, Math.floor((f.recruit - 6) / 3)));
      if (f.orderNet < 0 && rnd() < -f.orderNet * .05) { const v = pick(ppl.filter(p => p.purse > 20) || []); if (v) { const k = Math.floor(v.purse * .5); v.purse -= k; S.stats.thefts = (S.stats.thefts || 0) + 1; say(`With order slipping on ${I.name}, a thief cut ${v.name.split(',')[0]}'s purse and got away with ${fmt(k)}.`, 'note', v); } }
    }
  }
  S.recruitXp = (id = 'atlantis') => S.islands[id]?.fx?.recruitXp || 0;

  function shipping() {
    const ids = Object.keys(S.islands).filter(id => S.islands[id].markets.length); if (ids.length < 2) return;
    for (const k of Object.keys(GOODS)) {
      const ps = ids.map(id => [id, S.islands[id].prices[k]]).sort((a, b) => a[1] - b[1]); const [lo, hi] = [S.islands[ps[0][0]], S.islands[ps[ps.length - 1][0]]];
      if (hi.prices[k] < lo.prices[k] * 1.3 || (lo.stock[k] || 0) < 10) continue;
      const q = Math.min(5 * S.cargo(), lo.stock[k] * .3); lo.stock[k] -= q; hi.stock[k] = (hi.stock[k] || 0) + q; lo.demand[k] = (lo.demand[k] || 0) + q; hi.supply[k] = (hi.supply[k] || 0) + q;
      const dues = q * hi.prices[k] * .025; S.earn(hi.id, dues, 'harbour dues (portorium)');
      const profit = q * (hi.prices[k] - lo.prices[k]) * .8, cap = S.cargo() || 1; for (const sh of S.ships) { const share = profit * sh.hold * (1 + (sh.sails - 1) * .25) / cap; sh.carried += q / S.ships.length; if (sh.owner) sh.owner.hh.savings += share; else S.earn('atlantis', share, 'profits of city ships'); }
    }
    const I = S.islands.atlantis; for (const k of ['rice', 'marble', 'wolves', 'cats']) { const q = (k === 'rice' ? 3 : .5) * S.cargo(); I.stock[k] = (I.stock[k] || 0) + q; I.supply[k] = (I.supply[k] || 0) + q; S.earn('atlantis', q * I.prices[k] * .025, 'harbour dues (portorium)'); }
  }

  // ---- taxes: the collector takes the tributum from each household every few days ----
  function tributum() {
    let total = 0;
    for (const hh of S.households) { if (hh.kind || hh.home.island === 'aeaea' || hh.home.island === 'magi') continue; const adultsN = hh.members.filter(m => m.kind === 'adult' && m.status !== 'enslaved').length, due = adultsN * 2 + Math.max(0, Math.floor(hh.savings * .01)); hh.savings -= due; hh.taxed += due; total += due; S.earn(hh.home.island, due, 'tributum (household tax)'); }
    say(`The tax collectors went door to door: two asses a head and one part in a hundred of each family's savings, ${fmt(total)} in all.`, 'tax');
  }

  // ---- once a day: prices move, owners take profits, people look for better jobs, families eat ----
  function newDay() {
    S.day++;
    for (const I of Object.values(S.islands)) {
      I.prev = { ...I.prices }; I.lastSupply = { ...I.supply }; I.lastDemand = { ...I.demand }; I.lastMade = { ...I.made };
      for (const k of Object.keys(GOODS)) {
        // price = base x (demand / supply) ^ elasticity, where stock on hand counts towards supply; prices move a third of the way each day
        const G = GOODS[k], sup = (I.supply[k] || 0) + (I.stock[k] || 0) * .25 + 1, dem = (I.demand[k] || 0) + 1, target = G.base * Math.pow(dem / sup, ELASTIC[G.t || 0]);
        I.prices[k] = Math.max(G.base * .3, Math.min(G.base * 5, I.prices[k] + (target - I.prices[k]) * .35));
        (I.hist[k] ||= []).push(I.prices[k]); if (I.hist[k].length > 30) I.hist[k].shift();
      }
      I.supply = {}; I.demand = {}; I.made = {};
      for (const k of FOODS) I.stock[k] = Math.max(I.stock[k] || 0, 6);    // the off-map farms keep a little in the market so nobody starves
      I.treasury.yesterday = I.treasury.today; I.treasury.today = { in: 0, out: 0 };
    }
    for (const L of S.places) {
      const reserve = 30 * DENARIUS * Math.max(1, L.posts); L.profit = 0;
      if (L.owner && !L.owner.city && L.cash > reserve) { const k = Math.floor((L.cash - reserve) * .6); L.cash -= k; L.owner.hh.savings += k; L.profit = k; }
      L.profitAvg = L.profitAvg === undefined ? L.profit : L.profitAvg * .85 + L.profit * .15;
      if (L.owner?.city && L.cash > 0) { S.earn(L.island, Math.floor(L.cash * .5), 'income of public buildings'); L.cash *= .5; }
    }
    herds();
    for (const H of S.homes) if (H.owner) for (const hh of H.households) if (hh !== H.owner) {   // tenants pay the owner of the house
      const rent = Math.max(1, Math.round(S.valueOf(H) * .0005 * (1 + (H.comfort || 0) * .05))); hh.savings -= rent; H.owner.savings += rent; H.rent = (H.rent || 0) + rent;
    }
    for (const L of S.places) for (const st of L.stalls || []) { st.owner.savings -= st.rent; st.paidRent += st.rent; if (L.owner?.city) S.earn(L.island, st.rent, 'stall rents'); else L.owner.hh.savings += st.rent; }
    for (const hh of S.households) { eat(hh); debts(hh); }
    for (const p of adults()) { if (p.player || p.state === 'debt' || p.state === 'captive' || p.age >= 60 || p.status === 'enslaved' || p.gladiator || p.domestic) continue; if (!p.job || (p.job.owner !== p && rnd() < .12)) seekJob(p, p.job ? true : 'new'); sellLoot(p); }
    for (const p of S.people) if (p.status === 'enslaved') p.peculium += 4;   // a small allowance, tips and side work
    ransoms(); manumission(); arrivals(); births(); shipping(); imports(); odysseus(); beasts(); pirateRecruits(); raiderRecruits(); upgrades(); patrons(); upkeep(); effects();
    if (S.day % 12 === 0) elections();
    if (rnd() < .5) openBusiness();
    for (const id of Object.keys(S.islands)) { const sm = S.summary(id), I2 = S.islands[id], dear = Object.keys(SHOPS).some(k => [...Object.keys(SHOPS[k].out || {}), ...(SHOPS[k].retail || [])].some(g => I2.prices[g] > GOODS[g].base * 1.3)); if ((sm.idle > 8 || dear) && rnd() < .5) S.build(growthPick(id), id); if (['grain', 'veg', 'fruit', 'bread'].some(g => I2.prices[g] > GOODS[g].base * 1.4) && rnd() < .35 && S.plots.some(q => !q.used && q.island === id && q.farm)) { const r = S.adjust('farms', 1, id); if (/started/.test(r)) say(`Food is dear, so ${r.charAt(0).toLowerCase() + r.slice(1)}`, 'business'); } if (sm.empty === 0 && rnd() < .2 && S.plots.some(q => !q.used && q.island === id)) S.adjust('houses', 1, id); }
    if (S.day % 4 === 0) tributum();
    if (rnd() < .35) S.raid();
    if (rnd() < .3) S.landRaid();
    say(`Day ${S.day + 1} begins. Bread costs ${fmt(S.islands.atlantis.prices.bread)} a loaf, wheat ${fmt(S.islands.atlantis.prices.grain)} a modius.`, 'day');
  }
  S.tick = (dt) => { S.t += dt / DAY; if (S.t >= 1) { S.t -= 1; newDay(); } };

  // ---- soldiers: each man in a unit gets health, kit and pay the first time anyone asks ----
  S.soldier = (u, man) => {
    let s = S.soldiers.get(man); if (s) return s;
    const L = u.def.look || {}, rome = u.def.faction === 'rome', kit = [['tunic', 1], [rome ? 'caligae (boots)' : 'sandals', 1]];
    if (L.helmet) kit.push([L.helmet === 'bronze' ? 'bronze helmet' : 'iron helmet', 1]); if (L.shield) kit.push([L.shield === 'scutum' ? 'scutum (shield)' : L.shield === 'aspis' ? 'aspis (shield)' : 'small shield (parmula)', 1]);
    if (L.armour) kit.push([rome ? (u.def.mounted ? 'mail shirt' : 'lorica (iron armour)') : 'bronze cuirass', 1]);
    if (L.spear) kit.push([L.spear > 4 ? 'sarissa (pike)' : rome ? 'pilum' : 'dory (spear)', 1]); if (L.bow) kit.push(['bow and arrows', 1]); if (L.bag) kit.push(['sling', 1]);
    kit.push([u.def.mounted && rome ? 'spatha (cavalry sword)' : rome ? 'gladius' : 'xiphos', 1]);
    s = { name: `${rome ? `${pick(PRAE)} ${pick(NOMEN)}` : pick(GKM)}`, unit: u.def.name, hp: 100, purse: Math.floor(20 + rnd() * 120), inv: kit, soldier: true, line: { ...(u.def.stats || {}), rank: u.exp || 0, body: u.def.role, power: power({ ...(u.def.stats || {}), rank: u.exp || 0 }) } };
    S.soldiers.set(man, s); return s;
  };
  // training costs coin: kit for every man at market prices, plus a bounty. It also draws arms from the market.
  S.menOf = def => menOf(def);
  const menOf = def => def.ship ? def.crew : def.machines ? def.machines * def.crew : def.ranks * def.files;
  S.unitPower = (def, exp = 0) => def.ship ? shipPower('trireme', 0) * 3 : power({ ...(def.stats || {}), rank: exp }, menOf(def));
  S.trainCost = (def) => { const I = S.islands.atlantis, men = menOf(def), kit = def.ship ? 30 : (I.prices.weapons + I.prices.shields + I.prices.helmets) / 8 + 20; return Math.round(men * kit + (def.ship ? 40 * AUREUS : def.machines ? 10 * AUREUS : 0)); };
  S.payTraining = (def) => {
    const c = S.trainCost(def), id = 'atlantis', I = S.islands[id]; if (T(id).coins < c) return false; S.spend(id, c, 'training troops');
    const men = menOf(def); for (const k of def.ship ? ['timber'] : ['weapons', 'shields', 'helmets']) { const q = def.ship ? 20 : men / 8; I.demand[k] = (I.demand[k] || 0) + q; I.stock[k] = Math.max(0, (I.stock[k] || 0) - q); }
    say(`The treasury paid ${fmt(c)} to raise and equip ${def.name}.`, 'army'); return true;
  };
  // hunting voyages and fishing trips bring their catch to market
  S.landCatch = (island, goods, who) => { const I = M(island); for (const [k, q] of Object.entries(goods)) { I.stock[k] = (I.stock[k] || 0) + q; I.supply[k] = (I.supply[k] || 0) + q; I.made[k] = (I.made[k] || 0) + q; } S.stats.voyages++; say(`${who} came home with ${Object.entries(goods).map(([k, q]) => `${Math.round(q)} ${GOODS[k].name.toLowerCase()}`).join(', ')} for the market.`, 'voyage'); };

  // ---- numbers for the dashboard ----
  S.summary = (id = 'atlantis') => {
    const ppl = S.people.filter(p => p.hh.home.island === id), hhs = S.households.filter(h => h.home.island === id), pl = S.places.filter(L => L.island === id);
    const c = k => ppl.filter(k).length, posts = pl.reduce((a, L) => a + L.posts, 0), filled = pl.reduce((a, L) => a + Math.min(L.posts, L.workers.length), 0);
    const jobs = {}; for (const L of pl) { const j = (jobs[L.trade] ||= { trade: L.trade, posts: 0, filled: 0, wage: 0, n: 0 }); j.posts += L.posts; j.filled += Math.min(L.posts, L.workers.length); j.wage += L.wage; j.n++; }
    const wealth = hhs.reduce((a, h) => a + h.savings, 0) + ppl.reduce((a, p) => a + Math.max(0, p.purse), 0);
    return {
      people: ppl.length, adults: c(p => p.kind === 'adult'), children: c(p => p.kind === 'child'), elders: c(p => p.kind === 'elder'), enslaved: c(p => p.status === 'enslaved'), freed: c(p => p.status === 'freed'),
      households: hhs.length, homes: S.homes.filter(H => H.island === id).length, empty: S.homes.filter(H => H.island === id && H.vacant).length,
      places: pl.length, posts, filled, open: posts - filled, idle: c(p => p.kind === 'adult' && !p.job && p.age < 60 && p.status === 'free'),
      debtors: c(p => p.state === 'debt'), atMine: c(p => p.state === 'debt' && p.debtTo === 'mine'), atLudus: c(p => p.state === 'debt' && p.debtTo === 'ludus'), captives: c(p => p.state === 'captive'),
      hungry: c(p => p.hunger > 1), sick: c(p => p.hp < 50), avgHp: ppl.reduce((a, p) => a + p.hp, 0) / Math.max(1, ppl.length),
      wealth, avgSavings: wealth / Math.max(1, hhs.length), jobs: Object.values(jobs).sort((a, b) => b.posts - a.posts),
      rich: hhs.slice().sort((a, b) => b.savings - a.savings).slice(0, 6), poor: hhs.slice().sort((a, b) => a.savings - b.savings).slice(0, 4),
      island: S.islands[id], monuments: S.monuments,
    };
  };

  // ---- upgrades: nine ranks, Common I to Rare III. Each step costs more (COSTM) and gives more (POWER) ----
  const baseValue = x => x.roles ? (x.posts + 3) * 10 * AUREUS : x.households ? 30 * AUREUS : x.hold != null ? x.base || S.COSTS.ship : 0;
  S.valueOf = x => Math.round(baseValue(x) * COSTM[x.tier || 0]);
  S.upgradeCost = x => { const r = x.tier || 0; return r >= MAXRANK ? 0 : Math.round(baseValue(x) * (COSTM[r + 1] - COSTM[r]) * 3); };
  S.upgrade = (x, payer) => {
    const t = x.tier || 0; if (t >= MAXRANK) return `Already ${RANKS[MAXRANK]}.`;
    const c = S.upgradeCost(x), hh = payer || (x.roles ? (x.owner?.city ? null : x.owner?.hh) : x.households ? x.households.slice().sort((a, b) => b.savings - a.savings)[0] : x.owner?.hh), island = x.island || 'atlantis';
    if (hh) { if (hh.savings < c) return `${hh.name} cannot afford ${fmt(c)}.`; hh.savings -= c; } else { if (T(island).coins < c) return `The treasury cannot afford ${fmt(c)}.`; S.spend(island, c, 'upgrades of public buildings and ships'); }
    x.tier = t + 1;
    if (x.roles && x.tier % 3 === 0) { const r = x.roles.find(r => r.flag !== 'mag'); if (r) { r.n++; x.posts++; } for (const p of adults()) if (!p.job && p.status === 'free' && p.age < 60 && p.hh.home.island === x.island && openRole(x)) seekJob(p); }
    if (x.hold != null) { x.value += c * .8; S.onShips?.(); }
    const builders = S.places.find(L => /builders/.test(L.trade || '') && L.island === island); if (builders) { builders.cash += c * .3; builders.earned += c * .3; }
    const what = x.title || x.name; say(`${hh ? hh.name : 'The city'} paid ${fmt(c)} to bring ${what} up to ${RANKS[x.tier]}.`, 'upgrade', hh?.members[0]);
    return `${what} is now ${RANKS[x.tier]}.`;
  };
  // weapons, armour and tools: the smith reworks them one rank at a time
  S.itemUpgradeCost = e => { const r = e[2] || 0; return r >= MAXRANK ? 0 : Math.round(worth(e[0], 0) * (COSTM[r + 1] - COSTM[r]) * 1.2 + 8); };
  S.upgradeItem = (p, i) => {
    const e = p.inv[i]; if (!e || !(isWeapon(e[0]) || isArmour(e[0]) || e[0] === 'tools') || ITEM[e[0]]?.beast) return 'Only weapons, armour and tools can be reworked.'; const t = e[2] || 0; if (t >= MAXRANK) return `Already ${RANKS[MAXRANK]}.`;
    const c = S.itemUpgradeCost(e), smith = S.places.find(L => /^Blacksmith$|^Forge of Vulcan$|^Armorer$/.test(L.name) && L.island === p.hh.home.island) || S.places.find(L => L.name === 'Blacksmith');
    if (p.purse + Math.max(0, p.hh.savings) < c) return `${p.name.split(',')[0]} cannot afford ${fmt(c)}.`;
    if (p.purse >= c) p.purse -= c; else { p.hh.savings -= c - p.purse; p.purse = 0; } if (smith) { smith.cash += c; smith.earned += c; const I = M(smith.island); I.demand.iron = (I.demand.iron || 0) + 1; }
    e[2] = t + 1; say(`${p.name} paid ${fmt(c)} to have the ${e[0]} reworked to ${RANKS[e[2]]} at the ${smith ? smith.title.toLowerCase() : 'smithy'}.`, 'upgrade', p);
    return `${e[0]} is now ${RANKS[e[2]]}.`;
  };
  function upgrades() {                                                  // owners with money to spare improve their places; fighters their arms; workers their tools
    for (const L of S.places) { if ((L.tier || 0) >= MAXRANK || !L.owner || L.owner.city || rnd() > .05) continue; const c = S.upgradeCost(L); if (L.owner.hh.savings > c * 3) S.upgrade(L); }
    for (const p of S.people) {
      if (rnd() > .1 || p.kind !== 'adult') continue; const cap = CLASSES[S.classOf(p)].cap;
      const i = p.gladiator || p.slew || p.hero || /vigil|guard|hunter/.test(p.tag) ? S.line(p).weaponAt : p.inv.findIndex(e => e[0] === 'tools');
      if (i >= 0 && (p.inv[i][2] || 0) < cap && p.purse + Math.max(0, p.hh.savings) * .2 > S.itemUpgradeCost(p.inv[i]) * 2) S.upgradeItem(p, i);
    }
    for (const H of S.homes) { if ((H.tier || 0) >= MAXRANK || !H.households.length || rnd() > .02) continue; const rich = H.households.find(h => h.savings > S.upgradeCost(H) * 4); if (rich) S.upgrade(H, rich); }
  }
  // upkeep: every building, home and ship above Common I costs a little each day to keep at its rank
  function upkeep() {
    for (const L of S.places) if (L.tier) { const c = S.valueOf(L) * UPKEEP * (POWER[L.tier] - 1) / POWER[L.tier]; if (L.owner?.city) S.spend(L.island, c, 'upkeep of public buildings'); else L.cash -= c; }
    for (const sh of S.ships) { const c = sh.value * UPKEEP * .5; if (sh.owner) sh.owner.hh.savings -= c; else S.spend('atlantis', c, 'upkeep of city ships'); }
  }

  // ---- the merchant fleet: ships are bought from the shipyard, sold back to it, and upgraded there ----
  const SHIPNAMES = ['Fortuna', 'Isis', 'Concordia', 'Felicitas', 'Europa', 'Tyche', 'Delphinus', 'Aurora', 'Navis Victrix', 'Ceres', 'Salus', 'Spes', 'Pax', 'Minerva'];
  S.UPGRADES = { hold: { name: 'a bigger hold', cost: 60 * AUREUS, max: 3 }, sails: { name: 'better sails', cost: 40 * AUREUS, max: 3 }, ram: { name: 'a bronze ram and marines', cost: 80 * AUREUS, max: 1 } };
  S.ships = [];
  const yard = () => S.places.find(L => L.name === 'Shipyard');
  function newShip(owner, cls = 'corbita') { const sh = { cls, base: SHIP_CLASSES[cls].cost * AUREUS, tier: 0, island: 'atlantis', name: SHIPNAMES[S.ships.length % SHIPNAMES.length] + (S.ships.length >= SHIPNAMES.length ? ' II' : ''), owner, hold: 1, sails: 1, ram: 0, trips: 0, carried: 0, value: SHIP_CLASSES[cls].cost * AUREUS }; sh.hold = SHIP_CLASSES[cls].hold; S.ships.push(sh); S.mod.ships = S.ships.length; return sh; }
  S.shipPower = sh => shipPower(sh.cls || 'corbita', sh.tier, { ram: sh.ram });
  S.SHIP_CLASSES = SHIP_CLASSES;
  S.buyShip = (hh, cls = 'corbita') => {
    const Y = yard(), c = SHIP_CLASSES[cls].cost * AUREUS; if (!Y) return 'There is no shipyard.';
    if (hh) { if (hh.savings < c) return 'That family cannot afford a ship.'; hh.savings -= c; } else { if (T('atlantis').coins < c) return `The treasury cannot pay ${fmt(c)} for a ship.`; S.spend('atlantis', c, 'ships bought from the shipyard'); }
    Y.cash += c * .4; Y.earned += c; const I = S.islands.atlantis; I.demand.timber = (I.demand.timber || 0) + 40; I.stock.timber = Math.max(0, (I.stock.timber || 0) - 40);
    const sh = newShip(hh ? hh.members[0] : null, cls); S.onShips?.(); say(`The shipyard launched the ${sh.name} (${SHIP_CLASSES[cls].name.toLowerCase()}) for ${hh ? hh.name : 'the city'}, at ${fmt(c)}.`, 'ship'); return `Bought the ${sh.name} for ${fmt(c)}.`;
  };
  S.sellShip = (sh) => {
    sh ||= S.ships[S.ships.length - 1]; if (!sh) return 'No ship to sell.'; const Y = yard(), v = Math.round(sh.value * .6);
    S.ships.splice(S.ships.indexOf(sh), 1); S.mod.ships = S.ships.length; if (sh.owner) sh.owner.hh.savings += v; else S.earn('atlantis', v, 'ships sold to the shipyard');
    if (Y) Y.cash -= v * .3; S.onShips?.(); say(`The ${sh.name} was sold back to the shipyard for ${fmt(v)}.`, 'ship'); return `Sold the ${sh.name} for ${fmt(v)}.`;
  };
  S.upgradeShip = (sh, what) => {
    const U = S.UPGRADES[what]; if (!sh || !U) return ''; if (sh[what] >= U.max + (what === 'ram' ? 0 : 1)) return `The ${sh.name} already has the best ${what === 'ram' ? 'ram' : what}.`;
    if (sh.owner) { if (sh.owner.hh.savings < U.cost) return `${sh.owner.hh.name} cannot afford it.`; sh.owner.hh.savings -= U.cost; } else { if (T('atlantis').coins < U.cost) return 'The treasury cannot afford it.'; S.spend('atlantis', U.cost, 'ship upgrades'); }
    sh[what]++; sh.value += U.cost * .8; const Y = yard(); if (Y) { Y.cash += U.cost * .4; Y.earned += U.cost; }
    S.onShips?.(); say(`The shipyard fitted the ${sh.name} with ${U.name} for ${fmt(U.cost)}.`, 'ship'); return `The ${sh.name} now has ${U.name}.`;
  };
  S.cargo = () => S.ships.reduce((a, sh) => a + sh.hold * (1 + (sh.sails - 1) * .25) * OUTPUT(sh.tier), 0);
  { const merchants = S.households.filter(h => h.cls === 'rich' && !h.kind); for (let k = 0; k < 4; k++) newShip(merchants[k] ? merchants[k].members[0] : null); }

  // ---- the planner: add or take away families, jobs, houses, farmland, farms and ships, and watch the ratios ----
  const plotFor = (kind, island = 'atlantis') => { const i = S.plots.findIndex(q => !q.used && q.island === island && (kind !== 'farm' || q.farm)); if (i < 0) return null; S.plots[i].used = kind; return S.plots[i]; };
  function newHome(plot, kind) {
    const H = { id: S.homes.length, pick: -1, name: kind === 'farm' ? 'New farmhouse' : 'New house', x: plot.x, z: plot.z, door: door(plot.x, plot.z + 4), island: islandOf(plot.x, plot.z), n: 1, cls: kind === 'farm' ? 'mid' : 'poor', kind: '', households: [], town: 'New plots', built: S.day, plot };
    S.homes.push(H); S.built.push(H); S.onBuild?.(H, kind); return H;
  }
  // what things cost, paid from the treasury (public works) or by the family that builds
  const BUILDS = {
    ...Object.fromEntries(Object.entries(SHOPS).map(([k, t]) => [k, { name: t.title, type: () => t, priv: true, draw: k === 'baker' ? 'bakery' : 'workshop' }])),
    inn: { name: 'Inn', type: () => ({ ...COOK, title: 'Inn (caupona)', roles: [['innkeeper (caupo)', 1, 18], ['cook (coquus)', 1, 18]] }), priv: true, draw: 'inn' },
    smithy: { name: 'Smithy', type: () => TYPES.find(([re]) => re.test('Blacksmith'))[1], priv: true, draw: 'workshop' },
    warehouse: { name: 'Warehouse (horrea)', type: () => P({ trade: 'porter', staff: 3, wage: 14, public: true, store: true }), draw: 'warehouse' },
    market: { name: 'Market hall', type: () => ({ ...MARKET, title: 'Market hall (macellum)' }), draw: 'warehouse' },
    baths: { name: 'Balnea', type: () => TYPES.find(([re]) => re.test('Balnea'))[1], draw: 'baths' },
    temple: { name: 'Temple', type: () => TYPES.find(([re]) => re.test('Temple'))[1], draw: 'temple' },
    infirmary: { name: 'City infirmary', type: () => TYPES.find(([re]) => re.test('City infirmary'))[1], draw: 'baths' },
    school: { name: 'School', type: () => SHOPS.teacher, draw: 'workshop' },
  };
  S.BUILDS = Object.fromEntries(Object.entries(BUILDS).map(([k, B]) => [k, { name: B.name, cost: S.COSTS[k], priv: !!B.priv }]));
  function growthPick(id) {
    const I = S.islands[id], sc = k => { const t = SHOPS[k]; if (!t) return 0; const gs = [...Object.keys(t.out || {}), ...(t.retail || [])]; return gs.length ? Math.max(...gs.map(x => I.prices[x] / GOODS[x].base)) : t.service ? I.prices['svc_' + t.service] / GOODS['svc_' + t.service].base : 0; };
    return Object.keys(SHOPS).sort((a, b) => sc(b) - sc(a))[Math.floor(rnd() * 3)];
  }
  const payFor = (what, hh) => { const c = S.COSTS[what]; if (hh) { if (hh.savings < c) return false; hh.savings -= c; return true; } if (T('atlantis').coins < c) return false; S.spend('atlantis', c, `building: ${what}`); return true; };
  S.build = (what, island = 'atlantis', o = {}) => {                 // o: { backer, plot, owner, paid } when a buyer chooses the plot and has paid already
    const B = BUILDS[what]; if (!B) return '';
    const backer = o.backer || (B.priv ? S.households.filter(h => !h.kind && h.home.island === island && h.savings > S.COSTS[what] * 1.2 && h.owns.length < 4).sort((a, b) => b.savings - a.savings)[0] : null);
    if (B.priv && !backer) return `No family can afford ${fmt(S.COSTS[what])} for a ${B.name.toLowerCase()} yet.`;
    const free = S.plots.filter(q => !q.used && q.island === island).sort((a, b) => (b.price || 0) - (a.price || 0)), pl = o.plot || (backer ? free.find(q => backer.savings > S.COSTS[what] + (q.price || 0)) || free[free.length - 1] : free[0]); if (!pl) return 'No open plot left.';
    if (!o.paid && !payFor(what, backer)) return `The treasury cannot pay ${fmt(S.COSTS[what])}.`;
    if (backer && pl.price && !o.paid) { backer.savings -= pl.price; S.earn(island, pl.price, 'sales of public land (plots)'); }   // families buy the land from the city
    pl.used = what; const type = B.type(), x = pl.x, z = pl.z;
    const L = addPlace(-1, B.name, { ...type, title: `New ${(type.title || B.name).replace(/^New /, '')}`, roles: type.roles || ROLES.find(([re]) => re.test(B.name))?.[1] }, x, z, island, door(x, z + 5), 'New plots');
    if (L.market) { for (const [nm, goods] of STALLS) { const hh = S.households.filter(h => !h.kind && h.home.island === island && !h.stall)[0]; if (hh) { hh.stall = true; L.stalls.push({ name: nm, goods, owner: hh, rent: DENARIUS, sold: 0, earned: 0, paidRent: 0 }); } } }
    L.plot = pl; L.owner = o.owner || (backer ? backer.members[0] : city(island)); S.lastBuilt = L; if (backer) { backer.owns.push(L); } L.cash = 600; S.stats.opened++;
    S.onBuild?.({ x, z, name: L.title, place: L, plot: pl, island }, B.draw || what);
    for (const p of adults()) if (!p.job && p.status === 'free' && p.age < 60 && p.hh.home.island === island && openRole(L)) seekJob(p);
    say(`${backer ? backer.members[0].name : 'The city'} paid ${fmt(S.COSTS[what])} to build ${/^[AEIOU]/.test(B.name) ? 'an' : 'a'} ${B.name.toLowerCase()} on an open plot${backer && pl.price ? `, after buying the land for ${fmt(pl.price)}` : ''}.`, 'business', backer?.members[0]);
    return `Built ${L.title} for ${fmt(S.COSTS[what])}.`;
  };
  S.adjust = (what, d, island = 'atlantis') => {
    const I = island;
    if (what === 'families') {
      if (d > 0) { let H = S.homes.find(h => h.vacant && h.island === I); if (!H) { const pl = plotFor('house', I); if (!pl) return 'No empty house or open plot left. Add houses first.'; if (!payFor('house')) { pl.used = false; return 'The treasury cannot pay for a new house.'; } H = newHome(pl, 'house'); } H.vacant = false; const hh = household(H, 'poor', { bonus: 400 }); hire(hh); S.stats.arrivals++; return `${hh.name} moved into ${H.name.toLowerCase()} with ${hh.members.length} people.`; }
      const hh = S.households.filter(h => !h.kind && !h.player && h.home.island === I && !h.owns.length && !h.stall).sort((a, b) => a.savings - b.savings)[0]; if (!hh) return 'No family can leave.';
      for (const m of hh.members) { quit(m); if (m.office) { const r = m.office.role; r.who.splice(r.who.indexOf(m), 1); } S.people.splice(S.people.indexOf(m), 1); }
      hh.home.households.splice(hh.home.households.indexOf(hh), 1); if (!hh.home.households.length) hh.home.vacant = true; S.households.splice(S.households.indexOf(hh), 1);
      say(`${hh.name} packed up and sailed away to find work elsewhere.`, 'arrival'); return `${hh.name} left the island.`;
    }
    if (what === 'jobs') {
      const list = S.places.filter(L => L.island === I && !L.owner?.city && L.roles.length && !L.mon);
      if (d > 0) { const L = pick(list); const r = L.roles.find(r => r.flag !== 'mag'); r.n++; L.posts++; for (const p of adults()) if (!p.job && p.status === 'free' && p.age < 60 && p.hh.home.island === I && openRole(L)) seekJob(p); return `${L.title} took on another ${r.t}.`; }
      const L = list.filter(L => L.posts > 1).sort((a, b) => (b.posts - b.workers.length) - (a.posts - a.workers.length))[0]; if (!L) return 'No post can go.';
      const r = L.roles.filter(r => r.flag !== 'mag' && r.n > 0).pop(); r.n--; L.posts--; if (r.who.length > r.n) quit(r.who[r.who.length - 1]); return `${L.title} cut one ${r.t}.`;
    }
    if (what === 'houses') {
      if (d > 0) { const pl = plotFor('house', I); if (!pl) return 'No open plot left.'; if (!payFor('house')) { pl.used = false; return `The treasury cannot pay ${fmt(S.COSTS.house)}.`; } const H = newHome(pl, 'house'); H.vacant = true; return `A new house went up on an open plot for ${fmt(S.COSTS.house)}. It stands empty until a family moves in.`; }
      const H = S.homes.find(h => h.vacant && h.pick < 0 && h.plot) || S.homes.find(h => h.vacant); if (!H) return 'Every house is lived in.'; H.gone = true; H.vacant = false; S.homes.splice(S.homes.indexOf(H), 1); if (H.plot) H.plot.used = false; S.onRemove?.(H); return `An empty ${H.name.toLowerCase()} was pulled down.`;
    }
    if (what === 'land') { if (d > 0 && !payFor('land')) return `The treasury cannot pay ${fmt(S.COSTS.land)} to clear and drain more land.`; S.mod.land = Math.max(.2, Math.round((S.mod.land + d * .1) * 10) / 10); return `Farms now work ${Math.round(S.mod.land * 100)}% of their land${d > 0 ? `, after ${fmt(S.COSTS.land)} spent clearing and draining` : ''}.`; }
    if (what === 'farms') {
      if (d > 0) {
        const pl = plotFor('farm', I); if (!pl) return 'No open farmland left.'; if (!payFor('farm')) { pl.used = false; return `The treasury cannot pay ${fmt(S.COSTS.farm)} for a new farm.`; }
        const H = newHome(pl, 'farm'); const hh = household(H, 'mid'); const L = addPlace(H.pick, 'Farmhouse', TYPES.find(([re]) => re.test('Farmhouse'))[1], H.x, H.z, H.island, H.door, 'New plots');
        L.title = 'New farm'; L.owner = hh.members[0]; hh.owns.push(L); hh.members[0].job = L; hh.members[0].tag = 'owner, farmer'; hire(hh);
        for (const p of adults()) if (!p.job && p.status === 'free' && p.age < 60 && p.hh.home.island === I && openRole(L)) seekJob(p);
        return `${hh.name} cleared an open plot and started a farm.`;
      }
      const L = S.places.filter(L => L.farm && L.island === I && !L.closed).pop(); if (!L) return 'No farm left.'; L.closed = true; for (const p of [...L.workers]) quit(p); L.roles.forEach(r => { r.n = 0; }); L.posts = 0; L.herd = null; L.out = {}; return `${L.title} was abandoned and its workers let go.`;
    }
    if (what === 'ships') return d > 0 ? S.buyShip(null) : S.sellShip();
    return '';
  };
  S.ratios = (id = 'atlantis') => {
    const I = S.islands[id], ppl = S.people.filter(p => p.hh.home.island === id && p.state !== 'captive'), need = {};
    for (const p of ppl) for (const [k, q] of Object.entries(S.needs(p))) need[k] = (need[k] || 0) + q;
    const food = Object.keys(need).map(k => ({ k, name: GOODS[k].name, need: need[k], made: I.lastMade[k] || 0, price: I.prices[k], base: GOODS[k].base }));
    const sm = S.summary(id), homes = S.homes.filter(H => H.island === id), farms = S.places.filter(L => L.island === id && L.farm && !L.closed).length;
    return { food, peoplePerJob: sm.adults / Math.max(1, sm.posts), jobsFilled: sm.filled / Math.max(1, sm.posts), idle: sm.idle, familiesPerHouse: sm.households / Math.max(1, homes.length - sm.empty), empty: sm.empty, plotsLeft: S.plots.filter(q => !q.used && q.island === id).length, plotPrices: S.plots.filter(q => !q.used && q.island === id).map(q => q.price || 0),
      farms, land: S.mod.land, peoplePerFarm: sm.people / Math.max(1, farms), ships: S.mod.ships, cargoPerShip: Object.values(I.lastSupply).reduce((a, b) => a + b, 0) / Math.max(1, S.mod.ships),
      taxPerHead: I.treasury.yesterday.in / Math.max(1, sm.people), reserveDays: I.treasury.coins / Math.max(1, I.treasury.yesterday.out) };
  };

  S.islandOf = islandOf; S.GOODS = GOODS;
  S._in = { person, household, take, quit, openRole, seekJob, newHome, door, city, BUILDS, adults };   // for player.js
  effects();
  say('The treasury is sealed and counted. Day 1 begins.', 'day');
  return S;
}
