# Atlantis

A Greek and Roman island world that runs in the browser, built with [Three.js](https://threejs.org) (r160, loaded from a CDN). No build step: open `index.html` through any static web server.

```
npx serve .        # or: python3 -m http.server
```

The island is round, with a mountain in the middle. Atlantis sits on the east coast, terraced down to its harbour, entered through a grand gate.

**Greek quarter:** the Acropolis (Parthenon, Erechtheion with its caryatid porch, Propylaia, Athena Nike, Athena Promachos), a large library, the agora with the Temple of Hephaestus and the Stoa of Attalos, a Greek theatre, and Greek houses and workshops.
**Roman quarter:** forum, basilica, baths, macellum, Trajan's Market, the Temple of Bacchus, a blacksmith, Roman houses and insulae.
**Harbour:** a bazaar, warehouses, a shipyard with its market and a ship master, a round naval harbour, and a lighthouse on its own islet.
**Crete**, across the strait to the south: the Palace of Knossos (central court with bull-leaping, Throne Room, Grand Staircase, West Magazines, frescoes), the harbour town of Amnisos, and the Labyrinth of the Minotaur. Ships sail between Atlantis and Amnisos.
**City life:** fancier walls with towers and militia on patrol, laundry, ladders and scaffolds in the streets, a governor's palace, a mint and treasury, a leather worker and an armorer, a blacksmith with arms and armour at every stage of the work, a pay table in the legion camp and a customs house on the quay.
**Gold:** ore from the mine goes by guarded ox-cart to the mint; the treasury pays the legion and takes harbour dues. Its balance shows in the places panel.
**Myth and the sea:** a pirate cove, the Isle of Witches (Circe's hall, a witches' village, the Shrine of Hecate), a shipwreck with mermaids, the Rocks of the Sirens, Charybdis, the Ketos, hippocamps, dolphins, and Odysseus's ship sailing round the islands. The Minotaur walks the Labyrinth.
**Training:** the Spartan agoge, the Campus Martius, the gymnasium and the clifftop gladiator school all have armories and shield racks. A named champion of every unit walks their training ground.
**Countryside:** the Altar of Zeus on the summit with stairs and an inn, beaches and boardwalks, a horse farm and wild horses, a navy yard and sailors' camp, a wizard's tower, a sawmill and a gold mine, farm work in the fields, the Theatre of Epidaurus, the Theatre of Marcellus, Hadrian's Villa with the Maritime Theater, the Arch of Constantine on the road to the Campus Martius, an amphitheatre with gladiators and beast hunts, a legion camp, an aqueduct, farm villas, a fishing cove, a logging camp, a hunting lodge and a village, all linked by roads.

## Controls
- **Map:** drag to move, right-drag or Shift-drag to turn and tilt, wheel to zoom. W A S D move, Q E turn, R F zoom. Click a building to inspect it.
- **Shash:** the world opens following Shash, a banker from New York with 100 gold. His card lists his money and what he owns; the Shash button in the places list picks him up again. Click a shop or workshop (or an empty house) to see its price and buy it; with Map squares on, click a square to buy a plot and build on it. What he owns gets an owner panel: fittings, what a house buys each day, what a shop stocks, how full its shelves are and what it charges.
- **Walk the streets:** button in the places panel. W A S D walk, Shift run, drag to look, Esc to return to the map.
- **Map squares:** button in the places panel. Each press shows the next layer over the map in 100 m squares: people, food prices nearby, danger, open plots, then off. Click a square to read it. The economy panel's Squares tab lists the busiest, dearest, most dangerous and most open squares.
- **Train units:** button in the places panel, or click the Campus Martius, legion camp, gymnasium or naval harbour. Pick Rome or Greece, queue up to five units, then watch them march out to drill. Each unit has a short history; each side has notes on how its soldiers lived.

## How the code is laid out
| File | What it does |
|---|---|
| `js/world.js` | The world as data: islands, settlements and their districts, sites, carved basins, aqueducts, roads (with branches), sea lanes. Start here to grow the world. |
| `js/terrain.js` | Island height field, terraces, ground colours, farm fields, sea, roads, dirt tracks, tree instancing. The ground is drawn in 200 m tiles at four levels of detail. Every farm, villa, workshop and new house off the paved roads gets a dirt track to the nearest road or track; fields, trees and plots keep off them. |
| `js/player.js` | Shash, and buying: the island's price level from a basket of goods, prices for businesses (cost to build here today, three months of profit, stock and till, plus a tenth), plots and empty houses, building on owned plots, fittings, and owner settings. |
| `js/owner.js` | The buy and owner panels on the cards. |
| `js/kit.js` | Materials, primitive helpers (box, roof, column, steps, rail), click registry, markers, and the baker that merges buildings into one mesh per material. |
| `js/lod.js` | Detail by distance: building pieces in 100 m tiles by size, rings that hide small pieces far from the camera, thinned crops and trees, merged ships and carts, and tiles for houses built during play. |
| `js/grid.js` | The map in 100 m squares: people, residents, food on hand nearby (which sets local food prices), open plots and danger in each, recounted every two seconds, and the overlay that paints them. |
| `js/textures.js` | Procedural canvas textures: roof tiles, paving, ground, sail. |
| `js/towns.js` | Settlement layouts by tier (`city` with terraces and walls, `village`) and the `BUILDERS` registry. |
| `js/buildings/roman.js` | Domus, insula, houses, garden, portico, temple, basilica, baths, macellum, forum. |
| `js/buildings/greek.js` | Greek temple, tholos, stoa, statues, whitewashed houses, theatre, acropolis, agora, sea shrine. |
| `js/buildings/civic.js` | Amphitheatre, barracks, fountain, honorific column, goods, well. |
| `js/buildings/harbor.js` | Bazaar, warehouses, quay and piers, moles, lighthouse, naval harbour, ships. |
| `js/buildings/aqueduct.js` | Aqueduct that follows the ground from a spring to the city's water tower. |
| `js/buildings/farm.js` | Farm villas, legion camp, the Labyrinth, and crop fields. |
| `js/buildings/landmarks.js` | Named monuments: Acropolis and Parthenon, Erechtheion, Temple of Hephaestus, Stoa of Attalos, library, Theatre of Epidaurus, Theatre of Marcellus, Arch of Constantine, Trajan's Market, Temple of Bacchus, Hadrian's Villa. Shared column orders (Doric, Ionic, Corinthian) and a generic Greek temple. |
| `js/buildings/neighborhood.js` | Greek and Roman neighbourhood buildings (houses, workshops, taverns, shops). |
| `js/buildings/training.js` | Training grounds (Campus Martius, gymnasium) and the grand entrance to Atlantis. |
| `js/buildings/minoan.js` | Bronze Age Crete: the Palace of Knossos and the harbour town of Amnisos. Minoan columns, horns of consecration, frescoes. |
| `js/buildings/trades.js` | Working sites: fishing cove, blacksmith, logging camp, hunting lodge. |
| `js/buildings/crafts.js` | Leather works, armorer, sawmill, mine, mint and treasury, governor's palace, monuments. |
| `js/buildings/coast.js` | Beaches, boardwalks, the gladiator school, navy yard, sailors' camp. |
| `js/buildings/heights.js` | The summit: Altar of Zeus, mountain stairs and inn, wizard's tower and camp, horse farm. |
| `js/buildings/streets.js` | Street dressing: laundry, ladders, scaffolds, hay carts, signs. |
| `js/buildings/details.js` | Small kit shared by many buildings: shields (aspis, scutum), helmets, armour stands, weapon racks, the smith's bench, triumphal ship arches. |
| `js/buildings/myth.js` | Pirate cove, Isle of Witches, shipwreck, Sirens, Charybdis. |
| `js/buildings/industry.js` | Workplaces for every trade: winery, olive farm, iron, copper and silver mines, smelter, Forge of Vulcan, marble quarry, stonemasons' yard, terrace farms, potters' kilns, glassworks, dye works, salt pans, ropewalk, apiary, bronze foundry, fullery, horse market, the raiders' camp, the frontier fort, the wizards' quarter and the Cretan village of Archanes. |
| `js/units.js` | Roman and Greek units as data, with how each side's soldiers lived. |
| `js/army.js` | Training queue, unit spawning and drill, and the instanced figure renderer used by all moving people. |
| `js/armyui.js` | The training panel. |
| `js/workers.js` | People at work: fishers, smiths, loggers, sawyers, shipwrights, the ship master, hunters and deer, theatre audiences. |
| `js/creatures.js` | Animals and sea beings: horses, oxen, the olive-mill donkey, eagles, the Minotaur, mermaids, the Ketos, hippocamps, dolphins, the whirlpool, Odysseus's ship. |
| `js/economy.js` | The gold convoy from mine to mint, pay and customs queues, and the treasury shown in the HUD. |
| `js/society.js` | The people and their economy as plain data (no drawing): homes and households, jobs and owners, goods and services with supply-and-demand prices, taxes, debt, the arena and betting, pirates, hunts, fleets, upgrades, classes, Odysseus the trader, and the planner. |
| `js/stats.js` | The numbers behind fights and ranks: stat lines (attack, charge, armour, defence, shield, hits, morale, heat, ground), item ranks Common I to Rare III, the counter table, facing, the kill roll, group battles, auto-resolve, ship classes and the economic classes. |
| `js/citizens.js` | Moves and draws every citizen on a walking graph, open plots for new buildings, gold labels over heads and houses, and the merchant fleet. |
| `js/dashboard.js` | The economy panel (overview, prices, jobs, people, forces, planner, events) and the cards for a clicked person or building. |
| `js/life.js` | People on the streets and in crowds, drilling and marching soldiers, herds, ox carts, moored and sailing ships, the lighthouse fire. |
| `js/trade.js` | The economy you can see: goods piled by every door, porters and pack mules carrying each sale to the place that buys it, riders taking home a horse they bought. |
| `js/main.js` | Renderer, sky, light, strategy camera, walk mode, click-to-inspect, labels and HUD. |

### Adding things
- **A new building type:** write `function myBuilding(parent, lot, spec)` in a file under `js/buildings/`, export it, and add the module to `BUILDERS` in `towns.js`. Then name it in a settlement's `special` map, or add it to `WORLD.sites` in `world.js`.
- **A new site outside town:** add `{ type, label, x, z, r }` to `WORLD.sites`. The ground is flattened under it, and a label makes it appear in the places list.
- **Moving things:** buildings can drop a `marker(...)` for crowds, herds, ships or cohorts; `life.js` brings them to life. A `{ kind: 'work', job }` marker puts a worker on the spot; `workers.js` animates each job.
- **Sites on a road or on rough ground:** `road: 'Road name'` snaps a site onto that road and turns it to follow it. `flat: false` leaves the ground as it is; the builder can read heights from `S._H`.
- **A new settlement or tier:** add an entry to `WORLD.settlements`, or a layout function to `TIERS` in `towns.js`.

### Checking the map
`node tools/audit.mjs` builds the whole world in Node (after `npm i three@0.160.0`) and lists anything that overlaps where it shouldn't: buildings clipping each other, roads through buildings, crops or trees inside walls, two farms' fields on the same ground, roads crossing without a junction, sites on the same ground. Run it after every change to the map; it should report zero everywhere. Fields belong to exactly one farm, keep off every site and the aqueduct, and trees never grow inside a wall.

### The economy and fights
Sums are kept in asses (1 aureus = 25 denarii = 400 asses). A day lasts 20 minutes at 1×. Prices follow base × (demand ÷ supply) ^ e, with e = 0.35 for staples, 0.55 for Uncommon goods and 0.8 for Rare ones. People buy their needs first and better things only with money to spare, up to the rank their class routinely buys. A fight's kill roll grows by 12% for every point of attack over the target's armour, shield and defence, with facing, ground, charges, fatigue and morale. To try the economy headless, build the world in Node as `tools/audit.mjs` does and call `createCitizens(...)` then `update(dt)` in a loop.

### Who works, who watches
Every place sells something and buys something (`tradeOf` in `society.js` lists both, and the building card shows them). Where posts stand open and no local can reach them, families arrive by sea and settle on a plot within walking distance, on every island. The crowds at the arena, the theatres, the baths, temples and sights are townsfolk who walked there and paid: the rich sit at the front, the middling above, the poor stand at the top. Every fourth day is a festival; work stops early for the games. Farm villas each work their own ring of fields; when food is dear, a family clears open farmland and starts a farm. Raiders from the camp in the Northern Wilds fall on farms and outlying works; the fort's garrison and the workers fight back, and the legion can storm the camp.

### Detail by distance
Every building piece is filed by size: tiny detailed ones (cups, lamps, shields) are drawn within 190 m of the camera, small ones (carts, stalls, doors, statues) within 650 m, and big ones (walls, roofs, temples) everywhere, so far towns show as silhouettes. Wheat is drawn within 650 m, vines within 850 m, and trees within 800 m, with plain eight-sided shapes beyond. People and figures are drawn within 720 m. The ground uses 5 m points near the camera and 10, 20 and 40 m further off. Plain coloured materials share one material with the colour in the vertices, so a 100 m tile costs a few draw calls. The rings are in `RING` in `lod.js`. `window.__atlantis.perf` shows draw calls, triangles and the time each part of a frame takes.

### Planned
Batched ticks for people far off screen, zone multipliers per island, then the Greek island with the Greek buildings moved there (Atlantis becomes fully Roman), with a Roman and a Greek version of every feature. Craft villages and philosophers on each island, the Titans' island, the remaining wonders, walk-mode collisions, battles between trained units.

### Porting later (Unity, Godot, Unreal)
Every building is built from a handful of primitives in `kit.js`, laid out from plain data in `world.js`. A port can reuse `world.js` and the layout logic, and swap the primitives for prefabs or exported glTF models.

## Credits
All geometry and textures are original and generated in code. Inspired by the look of classic ancient-world strategy games; no game assets are used.
