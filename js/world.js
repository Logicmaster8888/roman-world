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
        // Greek quarter (north)
        '-5,-4': { type: 'acropolis', span: [3, 2] },           // Parthenon, Erechtheion, Propylaia
        '-2,-4': { type: 'library', span: [2, 2] },
        '-5,1': { type: 'greekTheater', span: [2, 2] },
        '-5,-2': { type: 'garden' }, '-5,-5': { type: 'garden' },
        '1,-3': { type: 'hephaestion', span: [1, 2] },          // on its hill above the agora
        '2,-3': { type: 'agora', span: [2, 2] },
        '4,-5': { type: 'stoaAttalos', span: [1, 4] },          // closes the agora's east side
        '-2,-1': { type: 'garden' },
        // civic centre and Roman quarter (south)
        '1,-1': { type: 'basilica' },
        '1,0': { type: 'macellum' },
        '-2,0': { type: 'baths' },
        '-3,1': { type: 'trajanMarket', span: [2, 2] },
        '-3,3': { type: 'barracks' },
        '-2,3': { type: 'blacksmith' },
        '1,2': { type: 'templeBacchus', span: [2, 2] },
        '4,-1': { type: 'bazaar', span: [1, 2] },
        '4,2': { type: 'horrea' }, '4,3': { type: 'horrea' },
        '4,4': { type: 'seaShrine' },
      },
    },
    { id: 'chora', name: 'Kato Chora', tier: 'village', x: -380, z: 330, r: 46, farmland: 160 },
  ],
  // Landmarks on their own ground. anchor = share a settlement's origin and height (no flattening);
  // anchor + at = sit at the height of the city's terrace at local x = at.
  sites: [
    { type: 'harborWorks', anchor: 'atlantis', x: 0, z: 0, r: 0, flat: false, E: 160 },
    { type: 'entrance', label: 'Grand entrance', anchor: 'atlantis', at: -165, x: -228, z: 0, r: 40 },
    { type: 'cothon', label: 'Naval harbour', x: 60, z: -330, r: 85, basin: 52, mouth: 0 },
    { type: 'amphitheater', label: 'Amphitheatre', x: -235, z: 150, r: 48 },
    { type: 'armyCamp', label: 'Legion camp', x: -200, z: -300, r: 60 },
    { type: 'campusMartius', label: 'Campus Martius', x: -372, z: -300, r: 80 },
    { type: 'gymnasium', label: 'Gymnasium', x: -172, z: 332, r: 80 },
    { type: 'labyrinth', label: 'Labyrinth', x: -880, z: -220, r: 52, cells: 23, ry: Math.PI / 2 },
    { type: 'archConstantine', label: 'Arch of Constantine', road: 'Field road', x: -276, z: -300, r: 10, flat: false },
    { type: 'marcellus', label: 'Theatre of Marcellus', x: -290, z: -430, r: 36, ry: Math.PI },
    { type: 'hadrianVilla', label: 'Hadrian\'s Villa', x: -430, z: -520, r: 85 },
    { type: 'epidaurus', label: 'Theatre of Epidaurus', x: -860, z: 440, r: 55, ry: Math.PI },
    { type: 'fishingCove', label: 'Fishing cove', x: -330, z: 640, r: 22, flat: false, ry: .35 },
    { type: 'loggingCamp', label: 'Logging camp', x: -120, z: -420, r: 14, flat: false },
    { type: 'huntingLodge', label: 'Hunting lodge', x: -790, z: -470, r: 10, flat: false },
    { type: 'villa', x: -300, z: 470, r: 26, ry: 1 }, { type: 'villa', x: -40, z: 460, r: 26 },
    { type: 'villa', x: -480, z: 410, r: 26, ry: .4 }, { type: 'villa', x: -700, z: 430, r: 26 },
    { type: 'villa', x: -900, z: 250, r: 26, ry: 2 }, { type: 'villa', x: -560, z: -420, r: 26, ry: 1.2 },
    { type: 'villa', x: -760, z: -330, r: 26 },
  ],
  // Water channels cut into the land (harbour basins). `to` + `w` adds a channel.
  carves: [{ x: 60, z: -330, r: 52, to: [280, -330], w: 22 }, { x: 214, z: -175, r: 30, to: [214, 175], w: 60 }],
  aqueducts: [{ from: [-430, -170], to: [-150, -150], wob: 40 }],
  // Roads run from gate to gate through optional `via` points, on a smooth curve.
  roads: [
    { name: 'West road', from: [-272, 0], via: [[-305, 90], [-322, 210]], to: [-336, 330] },
    { name: 'North road', from: [0, -177], via: [[-80, -246]], to: [-156, -300] },
    { name: 'Field road', from: [-244, -300], to: [-290, -300] },
    { name: 'South road', from: [0, 177], via: [[-30, 256]], to: [-90, 332] },
    { name: 'Labyrinth road', from: [-424, 330], via: [[-600, 372], [-800, 262], [-925, 60]], to: [-880, -164] },
  ],
};
