// units.js: the soldiers you can train, as plain data. army.js draws and drills them.
// look: colours and kit. Lengths in metres. ranks x files = men in the formation.
// slot: where the unit drills on its training ground (lane, range, track, battery, or sea for ships).

export const FACTIONS = {
  rome: { name: 'Rome', ground: 'campus', place: 'Campus Martius', blurb: 'Rome trains on the Campus Martius, the Field of Mars beside the legion camp.',
    life: { Army: 'Paid professionals who sign up for 25 years. Daily drill, 30 km marches in full kit, and a fortified camp built every night.', Food: 'A grain ration ground into bread or porridge, with beans, olive oil, cheese, some salt pork and sour wine (posca).', Dress: 'Red wool tunic, military belt, cloak, hobnailed sandals (caligae) and iron armour.', Leisure: 'The bath house, dice, gladiator games and chariot races.' } },
  greece: { name: 'Greece', ground: 'gymnasium', place: 'Gymnasium', blurb: 'Greek citizens train at the Gymnasium. Triremes are fitted out in the naval harbour.',
    life: { Army: 'Citizen soldiers who buy their own arms and fight for their city, then go home to farm and vote. Macedon later made soldiering a full-time job.', Food: 'Barley bread and porridge, olives, figs, cheese, fish and watered wine. Meat mostly at festivals and sacrifices.', Dress: 'A wool or linen tunic (chiton) and a cloak (himation); bronze armour for the battle line.', Leisure: 'Athletics and wrestling at the gymnasium, plays at the theatre, and the symposium drinking party.' } },
};

const IRON = 0x8a9097, BRONZE = 0xb48a46, STEEL = 0x9aa0a6;

export const UNITS = {
  // ---------------- Greece ----------------
  hoplites: {
    faction: 'greece', name: 'Hoplites', role: 'Citizen heavy infantry', ranks: 8, files: 12, time: 14, slot: 'lane', drill: 'phalanx',
    desc: 'Self-funded citizens in a bronze helmet, cuirass and greaves, with a 2.5 m thrusting spear (dory), a short sword (xiphos) and a big round shield (aspis). They fight in a phalanx 8 ranks deep, each shield covering the man to the left.',
    look: { tunic: 0xd8d0bc, armour: BRONZE, helmet: 'bronze', crest: 'greek', crestColor: 0x2a2420, shield: 'aspis', shieldColor: [0xb5883e, 0x9c3324, 0x2d4f7a, 0xe2d7b8], spear: 2.5, greaves: true },
  },
  spartans: {
    faction: 'greece', name: 'Spartan hoplites', role: 'Spartiates', ranks: 8, files: 12, time: 18, slot: 'lane', drill: 'phalanx',
    desc: 'Full Spartan citizens, trained from the age of seven in the agoge and forbidden any trade but war. Red cloaks, long hair, bronze helmets and the lambda (for Lakedaimon) on every shield. At Thermopylae in 480 BC three hundred of them under King Leonidas held the pass against the Persian army for three days.',
    look: { tunic: 0x9c3324, armour: BRONZE, helmet: 'bronze', crest: 'greek', crestColor: 0x9c3324, cloak: 0xa3322a, shield: 'aspis', shieldColor: 0xb5883e, emblem: 'lambda', spear: 2.6, greaves: true },
  },
  phalangites: {
    faction: 'greece', name: 'Macedonian phalangites', role: 'Pike phalanx', ranks: 16, files: 8, time: 18, slot: 'lane', drill: 'pike',
    desc: 'Full-time soldiers from the reforms of Philip II and Alexander. A two-handed pike (sarissa) 4 to 6 m long and a small shield on a neck strap make a hedge of spear points 16 ranks deep.',
    look: { tunic: 0x9c3324, armour: 0xe8e0c8, helmet: 'bronze', crest: 'plume', crestColor: 0xe8e0c8, shield: 'small', shieldColor: 0xb5883e, spear: 5.5 },
  },
  peltasts: {
    faction: 'greece', name: 'Peltasts', role: 'Light skirmishers', ranks: 3, files: 12, time: 8, slot: 'range', drill: 'javelin',
    desc: 'Agile skirmishers with a bundle of javelins and a light crescent shield of wicker (pelte). They harass slow phalanxes on rough ground.',
    look: { tunic: 0xc89b55, helmet: 'cap', capColor: 0x9c3324, shield: 'pelte', shieldColor: 0xa88b52, spear: 1.6 },
  },
  companions: {
    faction: 'greece', name: 'Companion cavalry', role: 'Shock cavalry (hetairoi)', ranks: 2, files: 12, time: 16, slot: 'track', drill: 'ride', mounted: true,
    desc: 'Elite Macedonian heavy cavalry with long lances (xyston), riding without stirrups. The hammer that strikes an enemy pinned by the phalanx anvil.',
    look: { tunic: 0xd9b84a, armour: 0xe8e0c8, helmet: 'bronze', crest: 'plume', crestColor: 0xffffff, cloak: 0x6e3a7e, spear: 3.6 },
  },
  trireme: {
    faction: 'greece', name: 'Trireme', role: 'Warship', time: 20, slot: 'sea', ship: true, crew: 170,
    desc: 'Warship powered by 170 citizen rowers on three stacked benches, with a bronze ram at the bow to hole enemy ships. Fitted out in the naval harbour, then rowed out to patrol the coast.',
  },
  // ---------------- Rome ----------------
  legionaries: {
    faction: 'rome', name: 'Legionaries', role: 'A century of heavy infantry', ranks: 8, files: 10, time: 14, slot: 'lane', drill: 'pila',
    desc: 'Career soldiers on a 25-year enlistment, with a curved rectangular shield (scutum), two weighted javelins (pila) that bend on impact, a short sword (gladius) and segmented iron armour. 80 men make a century; six centuries make a cohort.',
    look: { tunic: 0xa3322a, armour: IRON, helmet: 'iron', crest: 'roman', crestColor: 0xc23a2a, shield: 'scutum', shieldColor: 0xa8302a, spear: 2.0 },
  },
  praetorians: {
    faction: 'rome', name: 'Praetorian Guard', role: 'Elite bodyguard', ranks: 6, files: 10, time: 16, slot: 'lane', drill: 'march',
    desc: 'The emperor\'s own guard, stationed in and around Rome. Better pay, 16-year terms, and enough power to make or break emperors.',
    look: { tunic: 0xf0ece0, armour: 0xc9a54e, helmet: 'iron', crest: 'roman', crestColor: 0xf6f3ec, shield: 'oval', shieldColor: 0x3a4e8c, spear: 2.1 },
  },
  archers: {
    faction: 'rome', name: 'Auxiliary archers', role: 'Sagittarii', ranks: 3, files: 12, time: 10, slot: 'range', drill: 'archery',
    desc: 'Non-citizen recruits from the eastern provinces with powerful composite bows. After 25 years of service they and their children become Roman citizens.',
    look: { tunic: 0x6b7d4a, armour: STEEL, helmet: 'cone', bow: true, quiver: true },
  },
  slingers: {
    faction: 'rome', name: 'Auxiliary slingers', role: 'Funditores', ranks: 3, files: 12, time: 8, slot: 'range', drill: 'sling',
    desc: 'Provincial slingers who hurl lead bullets further and harder than a javelin flies. Earn citizenship after 25 years.',
    look: { tunic: 0xd8c9a0, helmet: null, bag: true },
  },
  ala: {
    faction: 'rome', name: 'Auxiliary cavalry', role: 'Ala', ranks: 2, files: 12, time: 14, slot: 'track', drill: 'ride', mounted: true,
    desc: 'Heavy horsemen recruited in the provinces, in mail shirts with oval shields and spears. A wing (ala) of about 500 men served with each legion.',
    look: { tunic: 0xa3322a, armour: STEEL, helmet: 'iron', crest: 'roman', crestColor: 0xe0d090, shield: 'oval', shieldColor: 0x4a6b3a, spear: 2.6, cloak: 0x7a2a22 },
  },
  scorpio: {
    faction: 'rome', name: 'Scorpio crews', role: 'Legion artillery', machines: 3, crew: 3, time: 12, slot: 'battery', drill: 'battery',
    desc: 'Legionary artillery specialists with torsion-powered bolt-throwers. They give covering fire in battle and batter walls at a siege.',
    look: { tunic: 0xa3322a, armour: IRON, helmet: 'iron', crest: null },
  },
};

// Figures that are not soldiers you train: the amphitheatre and its crowd.
export const LOOKS = {
  murmillo: { tunic: 0xc9b48a, armour: STEEL, helmet: 'full', crest: 'greek', crestColor: 0x9c3324, shield: 'scutum', shieldColor: 0x9c3324, sword: true },
  thraex: { tunic: 0xd8c9a0, armour: BRONZE, helmet: 'full', crest: 'greek', crestColor: 0xd8a940, shield: 'square', shieldColor: 0x2d4f7a, sword: true, greaves: true },
  retiarius: { tunic: 0xe8dcc0, net: true, spear: 2.2, trident: true },
  secutor: { tunic: 0xb6a27a, armour: STEEL, helmet: 'full', shield: 'scutum', shieldColor: 0x6b7d4a, sword: true },
  referee: { tunic: 0xf6f3ec, staff: true },
  citizen: { tunic: [0xe9dfc7, 0xd8c9a0, 0x9c4a2f, 0x5c6f8f, 0x7b8a4a, 0xc79a4a, 0xf2efe6, 0x8a5a7a, 0x4f7f7a, 0xf6f3ec] },
};
