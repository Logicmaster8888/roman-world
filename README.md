# Atlantis

A Greek and Roman island world that runs in the browser, built with [Three.js](https://threejs.org) (r160, loaded from a CDN). No build step: open `index.html` through any static web server.

```
npx serve .        # or: python3 -m http.server
```

The island is round, with a mountain in the middle. Atlantis sits on the east coast, terraced down to its harbour. Around it: an acropolis with the Temple of Poseidon, a Greek theatre, an agora, a Roman forum, a bazaar, a merchant harbour with a lighthouse, a round naval harbour, an aqueduct, an amphitheatre, a legion camp, farm villas, wheat, vines and olives, a village, and the Labyrinth of the Minotaur in the far west.

## Controls
- **Map:** drag to move, right-drag or Shift-drag to turn and tilt, wheel to zoom. W A S D move, Q E turn, R F zoom. Click a building to inspect it.
- **Walk the streets:** button in the places panel. W A S D walk, Shift run, drag to look, Esc to return to the map.

## How the code is laid out
| File | What it does |
|---|---|
| `js/world.js` | The world as data: island, settlements and their districts, sites, carved basins, aqueducts, roads. Start here to grow the world. |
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
| `js/life.js` | People on the streets and in crowds, drilling and marching soldiers, herds, ox carts, moored and sailing ships, the lighthouse fire. |
| `js/main.js` | Renderer, sky, light, strategy camera, walk mode, click-to-inspect, labels and HUD. |

### Adding things
- **A new building type:** write `function myBuilding(parent, lot, spec)` in a file under `js/buildings/`, export it, and add the module to `BUILDERS` in `towns.js`. Then name it in a settlement's `special` map, or add it to `WORLD.sites` in `world.js`.
- **A new site outside town:** add `{ type, label, x, z, r }` to `WORLD.sites`. The ground is flattened under it, and a label makes it appear in the places list.
- **Moving things:** buildings can drop a `marker(...)` for crowds, herds, ships or cohorts; `life.js` brings them to life.
- **A new settlement or tier:** add an entry to `WORLD.settlements`, or a layout function to `TIERS` in `towns.js`.

### Planned
The remaining wonders (Statue of Zeus, Temple of Artemis, Mausoleum, Colossus of Rhodes at the harbour, a full-size Pharos), collisions in walk mode, and denser street life.

### Porting later (Unity, Godot, Unreal)
Every building is built from a handful of primitives in `kit.js`, laid out from plain data in `world.js`. A port can reuse `world.js` and the layout logic, and swap the primitives for prefabs or exported glTF models.

## Credits
All geometry and textures are original and generated in code. Inspired by the look of classic ancient-world strategy games; no game assets are used.
