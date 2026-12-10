// world.js: the world as data. To grow the world, add settlements, special districts, sites, roads or aqueducts.
// Metres; x runs west to east, z runs north to south. The island is round; Atlantis sits on its east coast.
export const WORLD = {
  seed: 11,
  size: 2200,
  island: { x: -560, z: 0, r: 760 },
  settlements: [
    {
      id: 'atlantis', name: 'Atlantis', tier: 'city', x: 0, z: 0, r: 172, farmland: 250, walkers: 340,
      terrace: { N: 5, P: 32, rise: 4.2 },          // 10 x 10 blocks stepping down to the harbour in the east
      // Special districts on the street grid. Key = "blockX,blockZ" (blocks run -5..4, 32 m each).
      special: {
        '-5,-4': { type: 'acropolis', span: [2, 2] },
        '-5,1': { type: 'greekTheater', span: [2, 2] },
        '-5,-2': { type: 'garden' },
        '2,-3': { type: 'agora', span: [2, 2] },
        '1,-1': { type: 'basilica' },
        '1,0': { type: 'macellum' },
        '-2,0': { type: 'baths' },
        '-2,-1': { type: 'garden' },
        '-3,3': { type: 'barracks' },
        '4,-1': { type: 'bazaar', span: [1, 2] },
        '4,-4': { type: 'horrea' }, '4,-3': { type: 'horrea' }, '4,2': { type: 'horrea' },
        '4,4': { type: 'seaShrine' },
      },
    },
    { id: 'chora', name: 'Kato Chora', tier: 'village', x: -380, z: 330, r: 46, farmland: 160 },
  ],
  // Landmarks on their own ground. anchor = share a settlement's origin and height (no flattening).
  sites: [
    { type: 'harborWorks', anchor: 'atlantis', x: 0, z: 0, r: 0, flat: false, E: 160 },
    { type: 'cothon', label: 'Naval harbour', x: 60, z: -330, r: 85, basin: 52, mouth: 0 },
    { type: 'amphitheater', label: 'Amphitheatre', x: -280, z: 60, r: 48 },
    { type: 'armyCamp', label: 'Legion camp', x: -200, z: -300, r: 60 },
    { type: 'labyrinth', label: 'Labyrinth', x: -880, z: -220, r: 52, cells: 23 },
    { type: 'villa', x: -440, z: 130, r: 26 }, { type: 'villa', x: -300, z: 440, r: 26, ry: 1 },
    { type: 'villa', x: -150, z: 330, r: 26, ry: .4 }, { type: 'villa', x: -560, z: 330, r: 26 },
    { type: 'villa', x: -470, z: -40, r: 26, ry: 2 }, { type: 'villa', x: -60, z: 470, r: 26 },
  ],
  // Water channels cut into the land (harbour basins). `to` + `w` adds a channel.
  carves: [{ x: 60, z: -330, r: 52, to: [280, -330], w: 22 }],
  aqueducts: [{ from: [-430, -170], to: [-146, -50], wob: 40 }],
  roads: [
    { from: [-178, 0], to: [-336, 330], wob: 25 },
    { from: [0, -182], to: [-180, -238], wob: 15 },
    { from: [0, 182], to: [-110, 560], wob: 40 },
    { from: [-426, 330], to: [-820, -150], wob: 60 },
  ],
};
