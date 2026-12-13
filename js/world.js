// world.js: the world as data. To grow the world, add settlements, special districts, sites, roads or aqueducts.
// Metres; x runs west to east, z runs north to south. The island is round; Atlantis sits on its east coast.
// Crete lies across the strait to the south, with Knossos, its harbour at Amnisos, and the Labyrinth.
// The Wizard's isle lies off the west coast and the Isle of Witches to the south-west. `sea` holds the creatures of the old stories and Odysseus's voyage.
export const WORLD = {
  seed: 11,
  size: 2200,
  island: { x: -560, z: 0, r: 760 },
  // Other islands: long, with a spine of peaks [along, height, spread] (White Mountains, Mount Ida, Mount Dikti).
  isles: [
    { id: 'crete', name: 'Crete', x: -350, z: 1420, len: 1400, wid: 400, ry: 0, peaks: [[-520, 150, 110], [-230, 185, 100], [440, 130, 100]] },
    { id: 'magi', name: 'Wizard\'s isle', x: -1440, z: -260, len: 230, wid: 170, ry: .5, peaks: [[10, 46, 48]] },
    { id: 'aeaea', name: 'Isle of Witches', x: -1330, z: 1010, len: 300, wid: 210, ry: -.4, peaks: [[-60, 64, 60], [70, 30, 40]] },
  ],
  // Regions joined to Atlantis by land: the northern wilds, forest and high moor where the raiders hide.
  lands: [
    { id: 'wilds', name: 'The Northern Wilds', x: -660, z: -880, len: 920, wid: 450, ry: .05, peaks: [[-300, 70, 120], [60, 105, 120], [330, 55, 90]] },
  ],
  settlements: [
    {
      id: 'atlantis', name: 'Atlantis', tier: 'city', x: 0, z: 0, r: 172, farmland: 250, walkers: 220, patrols: 8,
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
        '-2,-1': { type: 'towerWinds' },                        // the city's lookout
        // civic centre and Roman quarter (south)
        '1,-1': { type: 'basilica' },
        '1,0': { type: 'macellum' },
        '-2,0': { type: 'baths' },
        '-3,1': { type: 'trajanMarket', span: [2, 2] },
        '-3,3': { type: 'barracks' },
        '-2,3': { type: 'blacksmith' },                         // the street of military crafts
        '-1,3': { type: 'leatherWorks' },
        '0,3': { type: 'armory' },
        '1,2': { type: 'templeBacchus', span: [2, 2] },
        '4,-1': { type: 'bazaar', span: [1, 2] },
        '4,2': { type: 'horrea' }, '4,3': { type: 'horrea' },
        '4,4': { type: 'seaShrine' },
        '-4,-2': { type: 'governorPalace', span: [2, 2] },
        '0,-2': { type: 'mint' },                              // the mint and treasury, north of the forum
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
    { type: 'archConstantine', label: 'Arch of Constantine', road: 'Field road', x: -276, z: -300, r: 10, flat: false },
    { type: 'marcellus', label: 'Theatre of Marcellus', x: -290, z: -430, r: 36, ry: Math.PI },
    { type: 'hadrianVilla', label: 'Hadrian\'s Villa', x: -430, z: -520, r: 85 },
    { type: 'epidaurus', label: 'Theatre of Epidaurus', x: -860, z: 440, r: 55, ry: Math.PI },
    { type: 'fishingCove', label: 'Fishing cove', x: -330, z: 640, r: 22, flat: false, ry: .35 },
    { type: 'loggingCamp', label: 'Logging camp', x: -120, z: -420, r: 14, flat: false },
    { type: 'sawmill', label: 'Sawmill', x: -95, z: -458, r: 16, flat: false },
    { type: 'mine', label: 'Mine', x: -800, z: 190, r: 16, cliff: 6 },
    { type: 'agoge', label: 'Spartan agoge', x: -960, z: 40, r: 55 },
    { type: 'pirateCove', label: 'Pirate cove', x: -1075, z: 190, r: 30, flat: false, ry: -Math.PI / 2 },
    { type: 'huntingLodge', label: 'Hunting lodge', x: -790, z: -470, r: 10, flat: false, pad: 26 },
    // farm villas, each with its own ring of fields (wheat, vines, fallow, olives) joined to it
    { type: 'villa', x: -300, z: 470, r: 26, ry: 1, farmland: 90 }, { type: 'villa', x: -40, z: 460, r: 26, farmland: 90 },
    { type: 'villa', x: -480, z: 410, r: 26, ry: .4, farmland: 90 }, { type: 'villa', x: -700, z: 430, r: 26, farmland: 90 },
    { type: 'villa', x: -900, z: 250, r: 26, ry: 2, farmland: 90 }, { type: 'villa', x: -560, z: -420, r: 26, ry: 1.2, farmland: 90 },
    { type: 'villa', x: -760, z: -330, r: 26, farmland: 90 },
    // Crete
    { type: 'knossos', label: 'Palace of Knossos', x: -290, z: 1400, r: 72, farmland: 170, fields: [4, 2, 4, 1, 4] },
    { type: 'labyrinth', label: 'Labyrinth', x: -110, z: 1430, r: 52, cells: 23 },
    { type: 'minoanPort', label: 'Amnisos', x: -390, z: 1250, r: 46, flat: false, ry: Math.PI },
    { type: 'beach', label: 'Crete beach', x: -160, z: 1243, r: 40, flat: false, ry: Math.PI },
    { type: 'boardwalk', x: -330, z: 1228, r: 2, flat: false, pts: [[-336, 1229], [-308, 1228], [-284, 1227], [-260, 1226], [-236, 1228], [-212, 1231], [-190, 1234]] },
    // the south coast of Atlantis: clifftop gladiator school, a boardwalk under the cliffs and a beach
    { type: 'ludus', label: 'Gladiator school', x: 45, z: 330, r: 30, minY: 22, cliff: 8 },
    { type: 'beach', label: 'Atlantis beach', x: 50, z: 422, r: 42, flat: false, ry: 1.22 },
    { type: 'boardwalk', label: 'Boardwalk', x: 112, z: 290, r: 2, flat: false, pts: [[160, 208], [138, 222], [127, 236], [122, 250], [119, 264], [116, 280], [111, 294], [106, 308], [100, 320], [94, 332], [88, 344], [83, 356], [78, 368], [72, 380], [66, 392]] },
    // the mountain: stairs from the Grand entrance up past an inn to the Altar of Zeus on the summit
    { type: 'summitAltar', label: 'Altar of Zeus', x: -560, z: 0, r: 12, y: 199, cliff: 14 },   // summit levelled a little so the last flights stay gentle
    { type: 'mountainInn', label: 'Mountain inn', x: -440, z: 24, r: 12, cliff: 6 },
    { type: 'stairway', label: 'Mountain stairs', x: -420, z: 0, r: 2, flat: false, pts: [[-290, 0], [-293, 7], [-296, 15], [-300, 22], [-303, 29], [-306, 37], [-307, 38], [-315, 43], [-321, 49], [-326, 55], [-332, 62], [-337, 68], [-343, 74], [-350, 80], [-357, 83], [-359, 84], [-361, 76], [-365, 68], [-369, 61], [-373, 54], [-378, 47], [-382, 40], [-386, 32], [-390, 25], [-395, 17], [-399, 10], [-403, 4], [-408, -3], [-413, -9], [-418, -15], [-423, -21], [-430, -27], [-435, -33], [-442, -39], [-449, -45], [-457, -50], [-464, -54], [-472, -58], [-480, -61], [-486, -64], [-485, -56], [-484, -48], [-484, -40], [-485, -32], [-486, -24], [-489, -16], [-492, -7], [-495, 0], [-499, 7], [-505, 14], [-512, 20], [-518, 24], [-525, 28], [-527, 29], [-526, 20], [-526, 11], [-528, 2], [-532, -6], [-538, -13], [-543, -16], [-540, -8], [-541, 0], [-547, 0]] },
    { type: 'springLake', label: 'Spring lake', x: -462, z: -186, r: 20, cliff: 8 },
    // horses on the western plains
    // workplaces for every trade (industry.js): each buys its inputs and sells what it makes
    { type: 'winery', label: 'Winery', x: -240, z: -560, r: 40 },
    { type: 'oliveFarm', label: 'Olive farm', x: -660, z: -380, r: 40 },
    { type: 'ironMine', label: 'Iron mine', x: -700, z: -160, r: 16, cliff: 6, ry: -.86 },
    { type: 'copperMine', label: 'Copper mine', x: -660, z: 200, r: 16, cliff: 6, ry: 1.17 },
    { type: 'silverMine', label: 'Silver mine', x: -490, z: -240, r: 16, cliff: 6, ry: -1.9 },
    { type: 'smelter', label: 'Smelter', x: -830, z: -100, r: 20 },
    { type: 'foundry', label: 'Bronze foundry', x: -830, z: 120, r: 14 },
    { type: 'lavaForge', label: 'Forge of Vulcan', x: -560, z: -100, r: 16, cliff: 6 },
    { type: 'quarry', label: 'Marble quarry', x: -450, z: -120, r: 22, cliff: 6, ry: -2.42 },
    { type: 'masonYard', label: 'Stonemasons\' yard', x: -490, z: -290, r: 16 },
    { type: 'terraceFarm', label: 'Terrace farm', x: -420, z: 190, r: 24, flat: false },
    { type: 'terraceFarm', label: 'Terrace farm', x: -640, z: -200, r: 24, flat: false },
    { type: 'kilns', label: 'Potters\' kilns', x: -610, z: 330, r: 20 },
    { type: 'glassworks', label: 'Glassworks', x: -480, z: 310, r: 14 },
    { type: 'fullery', label: 'Fullery', x: -540, z: -250, r: 14 },
    { type: 'apiary', label: 'Apiary', x: -600, z: 520, r: 14 },
    { type: 'ropewalk', label: 'Ropewalk', x: -160, z: -520, r: 26 },
    { type: 'dyeWorks', label: 'Dye works', x: -1150, z: -150, r: 18 },
    { type: 'saltPans', label: 'Salt pans', x: -460, z: 630, r: 26 },
    // the northern wilds: a fort on the land bridge, and the raiders' camp up in the hills
    { type: 'frontierFort', label: 'Frontier fort', x: -650, z: -660, r: 22 },
    { type: 'raidersCamp', label: 'Raiders\' camp', x: -830, z: -960, r: 30, flat: false },
    // the wizards' quarter beside their camp, and a hill village on Crete
    { type: 'wizardQuarter', label: 'Wizards\' quarter', x: -1490, z: -290, r: 22, flat: false },
    { type: 'hamlet', label: 'Archanes', x: -730, z: 1440, r: 34 },
    { type: 'horseFarm', label: 'Horse farm', x: -900, z: -400, r: 46 },
    { type: 'horseMarket', label: 'Horse market', x: -710, z: -480, r: 20 },
    { type: 'wildHorses', label: 'Wild horses', x: -1000, z: -200, r: 4, flat: false, range: 130 },
    // beside the naval harbour: the navy yard on the north shore and the sailors' training camp
    { type: 'navyYard', label: 'Navy yard', x: 60, z: -446, r: 26, flat: false },
    { type: 'sailorCamp', label: 'Sailors\' camp', x: -49, z: -428, r: 22, cliff: 6 },
    // the Wizard's isle
    { type: 'wizardTower', label: 'Wizard\'s tower', x: -1440, z: -260, r: 9, cliff: 5 },
    { type: 'wizardCamp', label: 'Wizard camp', x: -1400, z: -205, r: 12, flat: false },
    // the Isle of Witches (Aeaea, Circe's island in the Odyssey)
    { type: 'circeHall', label: 'Hall of Circe', x: -1330, z: 1050, r: 22, cliff: 6 },
    { type: 'witchVillage', label: 'Witches\' village', x: -1250, z: 960, r: 26, flat: false },
    { type: 'hecateShrine', label: 'Shrine of Hecate', x: -1405, z: 975, r: 8, cliff: 4 },
    // the sea of the old stories
    { type: 'shipwreck', label: 'Shipwreck', x: 330, z: 520, r: 14, flat: false },
    { type: 'sirens', label: 'Rocks of the Sirens', x: 470, z: 620, r: 10, flat: false },
    { type: 'charybdis', label: 'Charybdis', x: -700, z: 980, r: 10, flat: false },
    // statues at gates, harbour, crossroads and landmarks
    { type: 'monument', who: 'founder', x: -246, z: -18, r: 2, flat: false, ry: -Math.PI / 2 },
    { type: 'monument', who: 'poseidon', x: 164, z: -184, r: 2, flat: false, ry: Math.PI / 2 },
    { type: 'monument', who: 'hermes', x: -310, z: 196, r: 2, flat: false, ry: 0 },
    { type: 'monument', who: 'hermes', x: -36, z: -214, r: 2, flat: false, ry: 0 },
    { type: 'monument', who: 'nike', x: -292, z: 172, r: 2, flat: false, ry: -2.2 },
    { type: 'monument', who: 'ares', x: -147, z: -306, r: 2, flat: false, ry: -Math.PI / 2 },
    { type: 'monument', who: 'artemis', x: -778, z: -462, r: 2, flat: false, ry: 1 },
    { type: 'monument', who: 'asclepius', x: -792, z: 386, r: 2, flat: false, ry: Math.PI / 2 },
    { type: 'monument', who: 'minos', x: -300, z: 1308, r: 2, flat: false, ry: Math.PI / 2 },
    { type: 'monument', who: 'theseus', x: -176, z: 1424, r: 2, flat: false, ry: Math.PI / 2 },
    { type: 'monument', who: 'aphrodite', x: 22, z: 404, r: 2, flat: false, ry: 1.2 },
    { type: 'monument', who: 'demeter', x: -330, z: 386, r: 2, flat: false, ry: 0 },
  ],
  // Water channels cut into the land (harbour basins). `to` + `w` adds a channel.
  carves: [{ x: 60, z: -330, r: 52, to: [280, -330], w: 22 }, { x: 214, z: -175, r: 30, to: [214, 175], w: 60 },
    { x: -1092, z: 190, r: 20, to: [-1230, 182], w: 26 }],              // the pirates' hidden cove
  aqueducts: [{ from: [-442, -182], to: [-150, -150], wob: 40 }],
  // Roads run from gate to gate through optional `via` points, on a smooth curve.
  roads: [
    { name: 'West road', from: [-272, 0], via: [[-305, 90], [-322, 210]], to: [-336, 330] },
    { name: 'North road', from: [0, -177], via: [[-80, -246]], to: [-156, -300] },
    { name: 'Field road', from: [-244, -300], to: [-290, -300] },
    { name: 'South road', from: [0, 177], via: [[-30, 256]], to: [-90, 332] },
    { name: 'Epidaurus road', from: [-424, 330], via: [[-600, 372], [-760, 372]], to: [-860, 380] },
    // branches, so every landmark in the countryside is on the network
    { name: 'Arena road', join: 'West road', from: [-322, 205], to: [-286, 182] },
    { name: 'Naval road', join: 'North road', from: [-20, -196], via: [[-52, -238], [-48, -282]], to: [-28, -300] },
    { name: 'Tibur road', from: [-200, -362], via: [[-248, -398], [-245, -472], [-300, -486]], to: [-343, -486] },
    { name: 'Timber road', join: 'Tibur road', from: [-215, -375], to: [-136, -418] },
    { name: 'Hunters\' track', from: [-517, -520], via: [[-640, -545]], to: [-780, -480], walk: 'Tibur road' },   // walk: a footpath through Hadrian's Villa joins it to the Tibur road
    { name: 'Cove road', from: [-380, 378], via: [[-352, 500]], to: [-338, 614] },
    { name: 'Knossos road', from: [-390, 1286], via: [[-340, 1306]], to: [-280, 1326] },
    { name: 'Labyrinth road', from: [-216, 1452], to: [-166, 1430] },
    { name: 'Ludus road', join: 'South road', from: [-19, 233], via: [[-6, 290]], to: [12, 330] },
    { name: 'Horse fair lane', join: 'Hunters\' track', from: [-724, -511], to: [-718.6, -499.1] },
    { name: 'Horse road', join: 'Hunters\' track', from: [-780, -480], via: [[-795, -490], [-822, -480], [-842, -447]], to: [-852, -420] },
    { name: 'Sailors\' road', join: 'Naval road', from: [-36, -290], to: [-46, -404] },
    { name: 'Mine road', join: 'Epidaurus road', from: [-760, 372], via: [[-745, 300], [-790, 250]], to: [-800, 206] },
    { name: 'Vineyard road', join: 'Tibur road', from: [-245, -472], to: [-240, -517] },
    { name: 'Frontier road', join: 'Hunters\' track', from: [-640, -545], via: [[-646, -600]], to: [-650, -636] },
    { name: 'Sparta road', join: 'Mine road', from: [-790, 250], via: [[-850, 230], [-878, 150]], to: [-905, 64] },
  ],
  // Sea lanes: ships sail back and forth along these, resting at each end.
  lanes: [{ name: 'Atlantis to Amnisos', pts: [[285, 20], [330, 10], [440, 300], [380, 850], [0, 1120], [-300, 1165], [-385, 1180]], ships: 2 }],
  // Creatures of myth in the sea, and Odysseus's black ship on a long loop round the islands.
  sea: [
    { kind: 'ketos', x: 300, z: -760, r: 110 },
    { kind: 'hippocamps', x: -250, z: 960, r: 90, n: 4 },
    { kind: 'dolphins', x: 390, z: 120, r: 70, n: 6 },
    { kind: 'dolphins', x: -1250, z: 620, r: 80, n: 5 },
    { kind: 'whirlpool', x: -700, z: 980, r: 26 },
    { kind: 'odysseus', pts: [[470, -60], [380, -620], [120, -1260], [-700, -1320], [-1300, -1180], [-1560, -420], [-1560, 120], [-1300, 640], [-1130, 840], [-900, 1000], [-560, 1060], [-80, 1090], [330, 900], [520, 560], [520, 200]] },
  ],
};
