// All tunable numbers live here. Game logic must not contain magic numbers.
// Units: distances in tiles, times in seconds, rates per second.

export const GAME = {
  slug: 'supply-line',
  title: 'Supply Line',
  version: '0.4.2',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
    maxFx: 160, // cap for short-lived visual effects kept in state
  },
  world: {
    tile: 48, // px per tile (world units for rendering)
  },
  // Render-only motion values (ART.md "Bewegung"), seconds / radians per second.
  anim: {
    buildGrow: 0.25, // building grows from 0.85 to 1
    turnSpeed: 9, // max tower turn speed
    hitFlash: 0.08,
    deathTime: 0.3,
    deathParticles: 7,
    carrierTail: 0.35, // tiles
    bannerSeconds: 1.5,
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

  // --- Waves (VISION §3) -------------------------------------------------------
  waves: {
    firstBuildSeconds: 75, // time before wave 1 starts on its own
    buildSeconds: 30, // break between waves (wave starts automatically afterwards)
    bonusBase: 15, // gold at the end of every wave ...
    bonusPerWave: 5, // ... plus this times the wave number
    // "Call early": share of the wave's kill value + gold per remaining countdown second.
    earlyValueShare: 0.1,
    earlyPerSecond: 1,
    // Victory for now after this wave (rises to 40 as towers and enemies are added).
    victoryWave: 15,
    // 40-wave skeleton. Each wave: HP multiplier + groups [type, count, interval s, delay s].
    list: [
      { hp: 1.0, groups: [['runner', 8, 1.6, 0]] }, // 1
      { hp: 1.1, groups: [['runner', 11, 1.3, 0]] }, // 2
      { hp: 1.25, groups: [['runner', 14, 1.1, 0]] }, // 3
      { hp: 1.4, groups: [['runner', 10, 1.0, 0], ['swarm', 8, 0.35, 12]] }, // 4
      { hp: 1.6, groups: [['runner', 12, 0.8, 0], ['runner', 8, 0.6, 14]] }, // 5
      { hp: 1.8, groups: [['runner', 22, 0.85, 0]] }, // 6
      { hp: 2.05, groups: [['runner', 12, 0.8, 0], ['swarm', 14, 0.3, 10]] }, // 7
      { hp: 2.5, groups: [['runner', 28, 0.75, 0]] }, // 8
      { hp: 2.95, groups: [['runner', 18, 0.6, 0], ['swarm', 16, 0.3, 12]] }, // 9
      { hp: 3.5, groups: [['runner', 36, 0.6, 0]] }, // 10
      { hp: 3.8, groups: [['swarm', 24, 0.25, 0], ['runner', 16, 0.7, 8]] }, // 11
      { hp: 4.2, groups: [['runner', 30, 0.55, 0], ['swarm', 12, 0.3, 18]] }, // 12
      { hp: 4.6, groups: [['runner', 20, 0.5, 0], ['swarm', 20, 0.25, 12], ['runner', 10, 0.5, 24]] }, // 13
      { hp: 5.1, groups: [['runner', 40, 0.5, 0]] }, // 14
      { hp: 5.6, groups: [['swarm', 30, 0.22, 0], ['runner', 24, 0.5, 10]] }, // 15
      { hp: 6.05, groups: [['runner', 31, 0.5, 0], ['swarm', 17, 0.25, 14]] }, // 16
      { hp: 6.52, groups: [['swarm', 26, 0.22, 0], ['runner', 22, 0.45, 8], ['swarm', 14, 0.22, 22]] }, // 17
      { hp: 7.01, groups: [['runner', 42, 0.45, 0]] }, // 18
      { hp: 7.52, groups: [['runner', 34, 0.5, 0], ['swarm', 20, 0.25, 14]] }, // 19
      { hp: 8.05, groups: [['swarm', 29, 0.22, 0], ['runner', 25, 0.45, 8], ['swarm', 17, 0.22, 22]] }, // 20
      { hp: 8.6, groups: [['runner', 48, 0.45, 0]] }, // 21
      { hp: 9.17, groups: [['runner', 37, 0.5, 0], ['swarm', 23, 0.25, 14]] }, // 22
      { hp: 9.76, groups: [['swarm', 32, 0.22, 0], ['runner', 28, 0.45, 8], ['swarm', 20, 0.22, 22]] }, // 23
      { hp: 10.37, groups: [['runner', 54, 0.45, 0]] }, // 24
      { hp: 11.0, groups: [['runner', 40, 0.5, 0], ['swarm', 26, 0.25, 14]] }, // 25
      { hp: 11.65, groups: [['swarm', 35, 0.22, 0], ['runner', 31, 0.45, 8], ['swarm', 23, 0.22, 22]] }, // 26
      { hp: 12.32, groups: [['runner', 60, 0.45, 0]] }, // 27
      { hp: 13.01, groups: [['runner', 43, 0.5, 0], ['swarm', 29, 0.25, 14]] }, // 28
      { hp: 13.72, groups: [['swarm', 38, 0.22, 0], ['runner', 34, 0.45, 8], ['swarm', 26, 0.22, 22]] }, // 29
      { hp: 14.45, groups: [['runner', 66, 0.45, 0]] }, // 30
      { hp: 15.2, groups: [['runner', 46, 0.5, 0], ['swarm', 32, 0.25, 14]] }, // 31
      { hp: 15.97, groups: [['swarm', 41, 0.22, 0], ['runner', 37, 0.45, 8], ['swarm', 29, 0.22, 22]] }, // 32
      { hp: 16.76, groups: [['runner', 72, 0.45, 0]] }, // 33
      { hp: 17.57, groups: [['runner', 49, 0.5, 0], ['swarm', 35, 0.25, 14]] }, // 34
      { hp: 18.4, groups: [['swarm', 44, 0.22, 0], ['runner', 40, 0.45, 8], ['swarm', 32, 0.22, 22]] }, // 35
      { hp: 19.25, groups: [['runner', 78, 0.45, 0]] }, // 36
      { hp: 20.12, groups: [['runner', 52, 0.5, 0], ['swarm', 38, 0.25, 14]] }, // 37
      { hp: 21.01, groups: [['swarm', 47, 0.22, 0], ['runner', 43, 0.45, 8], ['swarm', 35, 0.22, 22]] }, // 38
      { hp: 21.92, groups: [['runner', 84, 0.45, 0]] }, // 39
      { hp: 22.85, groups: [['runner', 55, 0.5, 0], ['swarm', 41, 0.25, 14]] }, // 40
    ],
  },

  // --- Enemies -------------------------------------------------------------
  enemies: {
    runner: { name: 'Läufer', hp: 22, speed: 1.35, gold: 4, leak: 1, radius: 0.28, hint: 'Der Standardgegner.' },
    swarm: { name: 'Schwarm', hp: 6, speed: 2.2, gold: 1, leak: 1, radius: 0.17, hint: 'Schnell und zahlreich. Fällt mit 1 Bolzen, braucht aber viel Munition.' },
  },

  // --- Goods ---------------------------------------------------------------
  goods: {
    wood: { name: 'Holz' },
    bolts: { name: 'Bolzen' },
  },

  // --- Logistics (VISION §4) -----------------------------------------------
  logistics: {
    carrierSpeed: 6, // tiles per second
    requestBelow: 0.5, // consumers start requesting when stock+incoming < 50 % of capacity
    pushToHqAt: 0.75, // producers send surplus to the HQ when their output is this full
    maxCarriers: 400, // safety cap
    lowAmmoAt: 0.2, // towers below 20 % ammo show a warning
    loadSmoothing: 3, // s – depot load is a moving average over roughly this time
    blockedHold: 2, // s – a depot stays marked as bottleneck this long after a refused delivery
    loadWarn: 0.5, // depot load colours: green below, yellow from here ...
    loadFull: 0.85, // ... red from here (or when deliveries were refused)
  },

  // --- Buildings -----------------------------------------------------------
  // depot: { radius, throughput }  -> part of the network
  // recipe: { in: {good: n}, out: {good: n}, time } -> production
  // tower: { ... } -> shoots, consumes ammo from its input store
  buildings: {
    hq: {
      name: 'Hauptquartier', size: 2, cost: 0, fixed: true,
      depot: { radius: 4, throughput: 6 },
      // Stage II / III (VISION §4), unlocked by research, paid in gold.
      upgrades: [
        { radius: 5, throughput: 10, cost: 80, tech: 'depot2' },
        { radius: 6, throughput: 16, cost: 140, tech: 'depot3' },
      ],
      storageCap: 200,
      storageCapTech: 400, // with research "Lagerhaus"
      startStock: { wood: 0, bolts: 30 },
    },
    depot: {
      name: 'Depot', short: 'Depot', size: 1, cost: 40, category: 'logistik',
      depot: { radius: 3, throughput: 4 },
      upgrades: [
        { radius: 4, throughput: 8, cost: 50, tech: 'depot2' },
        { radius: 5, throughput: 14, cost: 90, tech: 'depot3' },
      ],
      hint: 'Erweitert das Netz um 3 Felder',
    },
    sawmill: {
      name: 'Sägewerk', short: 'Sägewerk', size: 1, cost: 30, category: 'rohstoffe',
      terrain: 'forest',
      recipe: { in: {}, out: { wood: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Wald. 1 Holz pro 3 s',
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
      hint: '1 Bolzen pro Schuss',
    },
    lab: {
      name: 'Labor', short: 'Labor', size: 1, cost: 60, category: 'logistik',
      recipe: { in: { bolts: 1 }, out: {}, time: 3 },
      fp: 1, // research points per finished cycle
      inCap: { bolts: 10 },
      hint: '1 Bolzen → 1 FP pro 3 s',
    },
  },
  // Order of the build bar.
  buildMenu: ['depot', 'sawmill', 'boltshop', 'crossbow', 'lab'],
  // Delivery priority (lower = served first), VISION §4: towers > processors > lab.
  priority: { towerHigh: -1, tower: 0, processor: 1, lab: 2, hq: 3 },
  // Tower targeting modes (VISION §6). First entry is the default.
  targetModes: ['first', 'last', 'strong', 'near'],

  // --- Technology tree (VISION §8) ------------------------------------------
  // Nodes cost research points (FP) and require their predecessors.
  // soon: shown in the tree but not researchable yet (content arrives with a later version).
  tech: {
    branches: [
      { id: 'industrie', name: 'Industrie' },
      { id: 'logistik', name: 'Logistik' },
      { id: 'feuerkraft', name: 'Feuerkraft' },
    ],
    nodes: {
      doubleShift: { branch: 'industrie', name: 'Doppelschicht', cost: 120, requires: [], desc: 'Alle Fabriken arbeiten 25 % schneller.' },
      chainB: { branch: 'industrie', name: 'Kette B: Eisen & Granaten', cost: 100, requires: [], soon: 'v0.5', desc: 'Mine, Zeche, Schmelze, Gießerei und Dampfmörser.' },
      depot2: { branch: 'logistik', name: 'Depot II', cost: 60, requires: [], desc: 'Baue Depots und HQ auf Stufe II aus: größerer Netzradius, doppelter Durchsatz.' },
      storage: { branch: 'logistik', name: 'Lagerhaus', cost: 80, requires: ['depot2'], desc: 'Das HQ lagert 400 statt 200 je Gut.' },
      depot3: { branch: 'logistik', name: 'Depot III', cost: 150, requires: ['depot2'], desc: 'Baue Depots und HQ auf Stufe III aus: noch mehr Netzradius und Durchsatz.' },
      ammoEff: { branch: 'feuerkraft', name: 'Munitionseffizienz', cost: 90, requires: [], desc: 'Türme verbrauchen 20 % weniger Munition.' },
      reserve: { branch: 'feuerkraft', name: 'Notreserve', cost: 80, requires: ['ammoEff'], desc: 'Türme fassen 50 % mehr Munition.' },
    },
    effects: {
      doubleShiftSpeed: 1.25, // production speed factor
      ammoSaving: 0.2, // share of ammo saved per shot
      reserveFactor: 1.5, // tower ammo capacity factor
    },
  },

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
