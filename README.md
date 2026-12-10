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
**Countryside:** the Theatre of Epidaurus, the Theatre of Marcellus, Hadrian's Villa with the Maritime Theater, the Arch of Constantine on the road to the Campus Martius, an amphitheatre with gladiators and beast hunts, a legion camp, an aqueduct, farm villas, a fishing cove, a logging camp, a hunting lodge and a village, all linked by roads.

## Controls
- **Map:** drag to move, right-drag or Shift-drag to turn and tilt, wheel to zoom. W A S D move, Q E turn, R F zoom. Click a building to inspect it.
- **Walk the streets:** button in the places panel. W A S D walk, Shift run, drag to look, Esc to return to the map.
- **Train units:** button in the places panel, or click the Campus Martius, legion camp, gymnasium or naval harbour. Pick Rome or Greece, queue up to five units, then watch them march out to drill. Each unit has a short history; each side has notes on how its soldiers lived.

## How the code is laid out
| File | What it does |
|---|---|
| `js/world.js` | The world as data: islands, settlements and their districts, sites, carved basins, aqueducts, roads (with branches), sea lanes. Start here to grow the world. |
| `js/terrain.js` | Island height field, terraces, ground colours, farm fields, sea, roads, tree instancing. |
| `js/kit.js` | Materials, primitive helpers (box, roof, column, steps, rail), click registry, markers, and the baker that merges a town into one mesh per material. |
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
| `js/units.js` | Roman and Greek units as data, with how each side's soldiers lived. |
| `js/army.js` | Training queue, unit spawning and drill, and the instanced figure renderer used by all moving people. |
| `js/armyui.js` | The training panel. |
| `js/workers.js` | People at work: fishers, smiths, loggers, sawyers, shipwrights, the ship master, hunters and deer, theatre audiences. |
| `js/life.js` | People on the streets and in crowds, drilling and marching soldiers, herds, ox carts, moored and sailing ships, the lighthouse fire. |
| `js/main.js` | Renderer, sky, light, strategy camera, walk mode, click-to-inspect, labels and HUD. |

### Adding things
- **A new building type:** write `function myBuilding(parent, lot, spec)` in a file under `js/buildings/`, export it, and add the module to `BUILDERS` in `towns.js`. Then name it in a settlement's `special` map, or add it to `WORLD.sites` in `world.js`.
- **A new site outside town:** add `{ type, label, x, z, r }` to `WORLD.sites`. The ground is flattened under it, and a label makes it appear in the places list.
- **Moving things:** buildings can drop a `marker(...)` for crowds, herds, ships or cohorts; `life.js` brings them to life. A `{ kind: 'work', job }` marker puts a worker on the spot; `workers.js` animates each job.
- **Sites on a road or on rough ground:** `road: 'Road name'` snaps a site onto that road and turns it to follow it. `flat: false` leaves the ground as it is; the builder can read heights from `S._H`.
- **A new settlement or tier:** add an entry to `WORLD.settlements`, or a layout function to `TIERS` in `towns.js`.

### Planned
The remaining wonders (Statue of Zeus, Temple of Artemis, Mausoleum, Colossus of Rhodes at the harbour), collisions in walk mode, and battles between trained units.

### Porting later (Unity, Godot, Unreal)
Every building is built from a handful of primitives in `kit.js`, laid out from plain data in `world.js`. A port can reuse `world.js` and the layout logic, and swap the primitives for prefabs or exported glTF models.

## Credits
All geometry and textures are original and generated in code. Inspired by the look of classic ancient-world strategy games; no game assets are used.
