// All tunable numbers live here. Game logic must not contain magic numbers.
// Units: distances in tiles, times in seconds, rates per second.

export const GAME = {
  slug: 'supply-line',
  title: 'Supply Line',
  version: '0.1.0',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
    maxFx: 120, // cap for short-lived visual effects kept in state
  },
  world: {
    tile: 48, // px per tile (world units for rendering)
  },
  camera: {
    minZoom: 0.45,
    maxZoom: 2.5,
    startZoom: 1,
    start: { col: 12, row: 9 }, // shows HQ and the path entrance
  },
  save: {
    autosaveSeconds: 15,
  },

  // --- Economy -------------------------------------------------------------
  economy: {
    startGold: 260,
    startLives: 20,
    refundRate: 0.7, // demolish returns 70 % of the build cost
  },

  // --- Waves (wave rhythm gets refined in SL-002) ----------------------------
  waves: {
    firstBuildSeconds: 75, // time before wave 1 starts on its own
    buildSeconds: 30, // break between waves (wave starts automatically afterwards)
    bonusBase: 15, // gold at the end of every wave ...
    bonusPerWave: 5, // ... plus this times the wave number
    // Each wave: list of groups { type, count, interval, delay } and an HP multiplier.
    list: [
      { hp: 1.0, groups: [{ type: 'runner', count: 8, interval: 1.6, delay: 0 }] },
      { hp: 1.1, groups: [{ type: 'runner', count: 11, interval: 1.3, delay: 0 }] },
      { hp: 1.25, groups: [{ type: 'runner', count: 14, interval: 1.1, delay: 0 }] },
      { hp: 1.4, groups: [{ type: 'runner', count: 16, interval: 1.0, delay: 0 }] },
      { hp: 1.6, groups: [{ type: 'runner', count: 12, interval: 0.8, delay: 0 }, { type: 'runner', count: 8, interval: 0.6, delay: 14 }] },
      { hp: 1.8, groups: [{ type: 'runner', count: 22, interval: 0.85, delay: 0 }] },
      { hp: 2.05, groups: [{ type: 'runner', count: 14, interval: 0.7, delay: 0 }, { type: 'runner', count: 12, interval: 0.55, delay: 13 }] },
      { hp: 2.5, groups: [{ type: 'runner', count: 28, interval: 0.75, delay: 0 }] },
      { hp: 2.95, groups: [{ type: 'runner', count: 18, interval: 0.6, delay: 0 }, { type: 'runner', count: 14, interval: 0.5, delay: 14 }] },
      { hp: 3.5, groups: [{ type: 'runner', count: 36, interval: 0.6, delay: 0 }] },
    ],
  },

  // --- Enemies -------------------------------------------------------------
  enemies: {
    runner: { name: 'Läufer', hp: 22, speed: 1.35, gold: 4, leak: 1, radius: 0.28, color: '#d9604c' },
  },

  // --- Goods ---------------------------------------------------------------
  goods: {
    wood: { name: 'Holz', color: '#8a5a33' },
    bolts: { name: 'Bolzen', color: '#e8c48a' },
  },

  // --- Logistics (VISION §4) -----------------------------------------------
  logistics: {
    carrierSpeed: 6, // tiles per second
    requestBelow: 0.5, // consumers start requesting when stock+incoming < 50 % of capacity
    pushToHqAt: 0.75, // producers send surplus to the HQ when their output is this full
    maxCarriers: 400, // safety cap
    lowAmmoAt: 0.2, // towers below 20 % ammo show a warning
  },

  // --- Buildings -----------------------------------------------------------
  // depot: { radius, throughput }  -> part of the network
  // recipe: { in: {good: n}, out: {good: n}, time } -> production
  // tower: { ... } -> shoots, consumes ammo from its input store
  buildings: {
    hq: {
      name: 'Hauptquartier', size: 2, cost: 0, fixed: true,
      depot: { radius: 4, throughput: 6 },
      storageCap: 200,
      startStock: { wood: 0, bolts: 30 },
    },
    depot: {
      name: 'Depot', short: 'Depot', size: 1, cost: 40, category: 'logistik',
      depot: { radius: 3, throughput: 4 },
      hint: 'Erweitert das Netz (Radius 3)',
    },
    sawmill: {
      name: 'Sägewerk', short: 'Sägewerk', size: 1, cost: 30, category: 'rohstoffe',
      terrain: 'forest',
      recipe: { in: {}, out: { wood: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Wald · 1 Holz / 3 s',
    },
    boltshop: {
      name: 'Bolzenwerkstatt', short: 'Werkstatt', size: 1, cost: 45, category: 'verarbeitung',
      recipe: { in: { wood: 1 }, out: { bolts: 3 }, time: 2 },
      inCap: { wood: 4 },
      outCap: 12,
      hint: '1 Holz → 3 Bolzen',
    },
    crossbow: {
      name: 'Repetier-Armbrust', short: 'Armbrust', size: 1, cost: 50, category: 'tuerme',
      tower: { range: 3.2, interval: 0.55, damage: 7, ammo: 'bolts', ammoPerShot: 1 },
      inCap: { bolts: 20 },
      hint: 'Verbraucht 1 Bolzen pro Schuss',
    },
  },
  // Order of the build bar.
  buildMenu: ['depot', 'sawmill', 'boltshop', 'crossbow'],
  // Delivery priority (lower = served first), VISION §4: towers > processors > lab.
  priority: { tower: 0, processor: 1, hq: 2 },

  // --- Map 1 "Kohlental" (VISION §10) -----------------------------------------
  maps: {
    kohlental: {
      name: 'Kohlental',
      cols: 40,
      rows: 26,
      // Waypoints in tile coordinates; the path runs through tile centres. Ends lie off-map.
      path: [[-1, 4], [33, 4], [33, 12], [6, 12], [6, 20], [40, 20]],
      hq: { col: 8, row: 7 }, // top-left tile of the 2×2 HQ
      // Resource fields as rectangles [col, row, w, h].
      resources: {
        forest: [[11, 7, 2, 3], [3, 6, 3, 4], [14, 14, 3, 3], [27, 6, 3, 3], [24, 22, 3, 2], [9, 23, 3, 2]],
        ore: [[18, 15, 3, 2]],
        coal: [[22, 15, 2, 3]],
        oil: [[36, 8, 2, 3]],
        copper: [[1, 22, 3, 2]],
      },
    },
  },
};
