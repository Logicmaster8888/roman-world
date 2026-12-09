// world.js: the world as data. To grow the world, add settlements, special districts, roads or sites here.
// Positions are metres; x runs west to east, z runs north to south. The sea lies east of coastX.
export const WORLD = {
  seed: 11,
  size: 1800,
  coastX: 520,
  settlements: [
    {
      id: 'capua', name: 'Capua', tier: 'city', x: 0, z: 0, r: 150, blocks: 4, farmland: 270,
      // Special districts on the street grid. Key = "blockX,blockZ" (blocks run -blocks..blocks-1, 32 m each).
      special: {
        '1,-1': { type: 'basilica' },
        '1,0': { type: 'macellum' },
        '-2,0': { type: 'baths' },
        '-2,-1': { type: 'garden' },
        '2,-4': { type: 'greekQuarter', span: [2, 2] },
      },
    },
    { id: 'vicus', name: 'Vicus Silvanus', tier: 'village', x: -400, z: 300, r: 46, farmland: 150 },
  ],
  // Flattened building sites for future landmarks (harbor, wonders). Each needs x, z, r.
  sites: [],
  roads: [
    { from: [-146, 0], to: [-354, 300], wob: 25 },
    { from: [146, 0], to: [600, 40], wob: 20 },
    { from: [0, -146], to: [-60, -880], wob: 45 },
    { from: [0, 146], to: [120, 880], wob: 45 },
    { from: [-446, 300], to: [-880, 360], wob: 30 },
  ],
};
