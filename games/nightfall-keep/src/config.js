// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'nightfall-keep',
  title: 'Nightfall Keep',
  version: '0.2.0',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  camera: {
    minZoom: 0.3,
    maxZoom: 2.5,
    // Start zoom fits the owned land plus this margin factor on screen.
    fitMargin: 1.45,
  },
  save: {
    autosaveSeconds: 15,
  },

  // --- Map --------------------------------------------------------------
  // Regions are large pointy-top hexes in axial coordinates (q, r).
  map: {
    regionSize: 300, // centre-to-corner of a region hex, world units
    castle: { radius: 44 },
    regions: [
      { id: 'heart', q: 0, r: 0, owned: true },
      { id: 'east', q: 1, r: 0 },
      { id: 'northeast', q: 1, r: -1 },
      { id: 'northwest', q: 0, r: -1 },
      { id: 'west', q: -1, r: 0 },
      { id: 'southwest', q: -1, r: 1 },
      { id: 'southeast', q: 0, r: 1 },
    ],
    // Roads run from the far side of each dark neighbour straight to the castle.
    spawnDistance: 780, // from the castle, along the road
    // Build slots of the heart region, polar (distance, angle in degrees; 0° = east, 90° = south).
    buildSlots: [
      { dist: 150, angle: 30 }, { dist: 150, angle: 90 }, { dist: 150, angle: 150 },
      { dist: 150, angle: 210 }, { dist: 150, angle: 270 }, { dist: 150, angle: 330 },
      { dist: 82, angle: 90 }, { dist: 82, angle: 270 },
    ],
    // One wall slot sits on every road where it enters the heart region.
    wallSlotDistance: 225,
    slotRadius: 26, // drawn radius
    tapRadius: 40, // touch tolerance, world units
  },

  // --- Economy ----------------------------------------------------------
  economy: {
    startGold: 50,
    castleIncome: 25, // gold every morning
    rebuildFactor: 0.5, // ruins cost this fraction of the build cost
  },

  // --- Buildings ----------------------------------------------------------
  // slot: which slot kind accepts the building.
  buildings: {
    house: {
      name: 'Haus', icon: '⌂', slot: 'build', cost: 15, hp: 60,
      income: 6,
      desc: 'Bringt jeden Morgen Gold.',
    },
    archer: {
      name: 'Bogenturm', icon: '➶', slot: 'build', cost: 25, hp: 90,
      range: 175, damage: 10, interval: 1.0, projectileSpeed: 520,
      desc: 'Schießt automatisch auf Gegner in Reichweite.',
    },
    palisade: {
      name: 'Palisade', icon: '▥', slot: 'wall', cost: 10, hp: 150,
      desc: 'Sperrt die Straße. Gegner müssen sie erst zerschlagen.',
    },
  },

  castle: {
    name: 'Burg', hp: 260,
    // The keep has a small archer post of its own.
    range: 160, damage: 8, interval: 1.0, projectileSpeed: 520,
  },

  // --- Enemies ------------------------------------------------------------
  enemies: {
    raider: {
      name: 'Plünderer', hp: 32, speed: 42, damage: 6, interval: 1.0,
      reach: 30, // attack distance to walls/castle edge
      aggroRadius: 42, // attacks buildings this close to the road
      laneSpread: 14, // random sideways offset on the road (looks like a crowd)
    },
  },

  // --- Nights -------------------------------------------------------------
  // dirs: number of different roads attacked; groups are sent along every chosen road.
  nights: {
    victoryNight: 5, // provisional: win after surviving this night
    spawnInterval: 1.4, // seconds between enemies of a group
    groupGap: 6, // seconds between consecutive groups on the same road
    waves: [
      { dirs: 1, groups: [{ type: 'raider', count: 4 }] },
      { dirs: 2, groups: [{ type: 'raider', count: 3 }] },
      { dirs: 2, groups: [{ type: 'raider', count: 4 }, { type: 'raider', count: 2 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 4 }, { type: 'raider', count: 2 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 5 }, { type: 'raider', count: 4 }] },
    ],
  },

  // --- King's abilities -----------------------------------------------------
  abilities: {
    fireRain: {
      name: 'Feuerregen', icon: '☄',
      radius: 75, damage: 40, delay: 0.6, cooldown: 25,
      desc: 'Tippe auf ein Ziel: Feuer fällt nach kurzer Zeit auf alle Gegner im Kreis.',
    },
  },

  // Hard caps per entity type (STANDARDS §3); keep the iPad at 60 FPS.
  limits: {
    enemies: 250,
    projectiles: 300,
    fx: 120,
    strikes: 4,
  },

  fx: {
    hitFlash: 0.15,
    explosion: 0.5,
    death: 0.4,
  },
};
