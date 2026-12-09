# Roman World

A Roman and Greek 3D world that runs in the browser, built with [Three.js](https://threejs.org) (r160, loaded from a CDN). No build step: open `index.html` through any static web server.

```
npx serve .        # or: python3 -m http.server
```

## Controls
- Drag: move the map. Right-drag or Shift-drag: turn and tilt. Wheel: zoom.
- W A S D move, Q E turn, R F zoom. Click a building to inspect it.

## How the code is laid out
| File | What it does |
|---|---|
| `js/world.js` | The world as data: settlements, special districts, roads, future sites. Start here to grow the world. |
| `js/terrain.js` | Height field, ground colours, farm fields, sea, roads, tree instancing. |
| `js/kit.js` | Materials, primitive helpers (box, roof, column, steps, rail), click registry, and the baker that merges a town into one mesh per material. |
| `js/buildings/roman.js` | Domus, insula, houses, garden, portico, temple, basilica, baths, macellum, forum, walls. |
| `js/buildings/greek.js` | Peripteral temple, tholos, stoa, bronze colossus, Greek civic quarter. |
| `js/towns.js` | Settlement layouts by tier (`city`, `village`) and the `BUILDERS` registry. |
| `js/main.js` | Renderer, sky, light, strategy camera, click-to-inspect, HUD. |

### Adding things
- **A new building type:** write `function myBuilding(parent, lot)` in a file under `js/buildings/`, export it, and it is picked up by `BUILDERS` in `towns.js`. Then name it in a settlement's `special` map in `world.js`.
- **A new settlement:** add an entry to `WORLD.settlements` with `tier`, `x`, `z`, `r`.
- **A new tier:** add a layout function to `TIERS` in `towns.js`.

### Porting later (Unity, Godot, Unreal)
Every building is built from a handful of primitives in `kit.js`, laid out from plain data in `world.js`. A port can reuse `world.js` and the layout logic, and swap the primitives for prefabs or exported glTF models.

## Credits
All geometry is original and generated in code. Inspired by the look of classic Roman strategy games; no game assets are used.
