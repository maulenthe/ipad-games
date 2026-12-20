// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.

export const CONFIG = {
  version: '0.3.0',
  tickRate: 60,

  field: { w: 1200, h: 840, cell: 40 },
  core: { r: 30, hp: 100 },
  slots: 6,
  // The first workshop always shows these offers (a guided start: every path type is on the table).
  start: { light: 12, unit: 'runner', offers: ['orbiter', 'runner', 'gunner', 'runner'] },
  waves: 20,

  // Pools (fixed size, nothing is allocated during a wave).
  pool: { enemies: 320, shards: 400, shots: 160, walls: 300 },

  units: {
    // path: 'bounce' = straight line, reflects at the frame · 'orbit' = circle around the core ·
    //       'line' = through the core from frame to frame and back · 'eight' = figure of eight through the core
    // special = what tier IV adds (one sentence on the card).
    runner: { name: 'Läufer', path: 'bounce', tags: ['abprall'], price: 8, r: 14, reach: 24, speed: 600, ram: 10,
      text: 'Rammt, was auf seiner Bahn liegt.', special: 'Nach jedem Abprall trifft er doppelt.' },
    orbiter: { name: 'Orbiter', path: 'orbit', tags: ['orbit'], price: 10, r: 14, reach: 24, speed: 200, orbit: 104, ram: 10,
      text: 'Kreist um den Kern und rammt.', special: 'Ein Zwilling kreist gegenüber.' },
    gunner: { name: 'Schütze', path: 'bounce', tags: ['abprall', 'schuss'], price: 12, r: 14, reach: 0, speed: 120, ram: 0,
      range: 250, fireEvery: 0.8, shot: 8, shotSpeed: 760,
      text: 'Feuert auf den nächsten Gegner.', special: 'Schüsse durchdringen zwei Gegner.' },
    shuttle: { name: 'Pendler', path: 'line', tags: ['abprall'], price: 12, r: 14, reach: 18, speed: 760, ram: 8,
      text: 'Jagt durch die Mitte, hin und her.', special: 'Seine Achse brennt als Lichtwand.', burn: 5, wallLife: 1.4 },
    tracer: { name: 'Spurleger', path: 'bounce', tags: ['abprall', 'spur'], price: 12, r: 14, reach: 0, speed: 340, ram: 0,
      burn: 14, wallLife: 5,
      text: 'Zieht eine Lichtwand. Sie brennt.', special: 'Wände stehen doppelt so lang.' },
    splitter: { name: 'Splitter', path: 'bounce', tags: ['abprall', 'schuss'], price: 11, r: 14, reach: 24, speed: 420, ram: 4,
      fan: 7, fanSpread: 1.5, shot: 8, shotSpeed: 520, shotLife: 1,
      text: 'Jeder Abprall wirft sieben Splitter.', special: 'Splitter prallen einmal am Rand ab.' },
    pulsar: { name: 'Pulsar', path: 'orbit', tags: ['orbit'], price: 13, r: 14, reach: 0, speed: 200, orbit: 190, ram: 0,
      pulse: 5, pulseRadius: 120, pulseEvery: 1.6,
      text: 'Kreist weit und sendet Schockwellen.', special: 'Schockwellen bremsen 2 Sekunden.' },
    lancer: { name: 'Lanze', path: 'line', diagonal: true, tags: ['abprall', 'schuss'], price: 13, r: 14, reach: 0, speed: 380, ram: 0,
      beam: 9, beamLen: 520, beamEvery: 0.8,
      text: 'Pendelt schräg. Ihr Strahl durchdringt.', special: 'Strahl nach vorn und nach hinten.' },
    weaver: { name: 'Weber', path: 'eight', tags: ['kern'], price: 14, r: 14, reach: 0, speed: 330, ram: 0,
      cut: 7, eightW: 250, eightH: 150,
      text: 'Sein Faden zum Kern schneidet.', special: 'Ein zweiter Faden spiegelt den ersten.' },
    hunter: { name: 'Jäger', path: 'bounce', tags: ['abprall'], price: 14, r: 14, reach: 24, speed: 340, ram: 9,
      seek: 260, turn: 1.8,
      text: 'Lenkt auf Gegner in seiner Nähe.', special: 'Spürt doppelt so weit und wendet schneller.' },
    anchor: { name: 'Anker', path: 'bounce', tags: ['kern'], price: 11, r: 14, reach: 0, speed: 24, ram: 0,
      field: 150, slow: [0.4, 0.5, 0.6, 0.7], fieldBurn: 5,
      text: 'Sein Feld bremst Gegner.', special: 'Das Feld brennt.' },
    collector: { name: 'Sammler', path: 'bounce', tags: ['abprall', 'licht'], price: 10, r: 14, reach: 24, speed: 400, ram: 3,
      collect: 130, bonus: [0.25, 0.4, 0.55, 0.7],
      text: 'Sammelt weit und mehrt das Licht.', special: 'Die Nachlese zählt voll.' },
  },
  // Two equal units of the same tier merge. Factors per tier I–IV.
  tier: { power: [1, 2.2, 4.8, 10.5], speed: [1, 1.08, 1.16, 1.25], max: 4 },
  wall: { every: 5, check: 6 },   // ticks between two wall segments · ticks between two burn checks
  // The same enemy is hit again by the same unit only after this pause (one pass = one hit).
  ramPause: 0.3,
  collectRadius: 46,
  chargedFactor: 2,     // runner IV: the first hit after a bounce
  pierce: 2,            // gunner IV: enemies a shot passes through
  beamWidth: 12,        // half width of the lancer beam
  cutWidth: 4,          // half width of the weaver thread
  // New bouncers never start on a flat path: |sin| and |cos| of the start angle stay above this value.
  minSlope: 0.3,
  shotLife: 0.6,

  enemies: {
    runner: { name: 'Läufer', hp: 8, speed: 30, r: 9, hit: 4, light: 1, lightChance: 1 },
    brute: { name: 'Brocken', hp: 48, speed: 16, r: 17, hit: 10, light: 4, lightChance: 1 },
    swarm: { name: 'Schwarm', hp: 2, speed: 24, r: 5, hit: 2, light: 1, lightChance: 0.3 },
    // Teiler: breaks into two halves that walk on.
    divider: { name: 'Teiler', hp: 16, speed: 22, r: 12, hit: 5, light: 1, lightChance: 1, split: 'half', splitGap: 14 },
    half: { name: 'Hälfte', hp: 6, speed: 34, r: 7, hit: 2, light: 1, lightChance: 0.5 },
    // Schildträger: blows from the front lose most of their force (blow against its walking direction).
    shield: { name: 'Schildträger', hp: 18, speed: 22, r: 11, hit: 6, light: 2, lightChance: 1, shield: 0.8, front: -0.25 },
    // Boss of wave 10: charges from frame to frame, calls a swarm at every stop.
    ram: { name: 'Rammbock', boss: true, hp: 280, speed: 0, charge: 250, r: 36, hit: 5, light: 20, lightChance: 1,
      wait: 1.6, miss: 230, missStep: 70, call: 'swarm', callCount: 10 },
  },
  swarmClump: 6,        // swarm enemies arrive in clumps of this size
  swarmSpread: 34,      // radius of one clump
  hpGrowth: 0.06,       // enemy life grows by this share per wave after wave 1 …
  hpGrowth2: 0.006,     // … plus this share times the square of the waves passed
  bossGrowth: 0.5,      // bosses use this share of the growth (their life is set by hand)
  slowShare: 0.5,       // pulsar IV: enemies walk at this share of their speed …
  slowTime: 2,          // … for this many seconds

  // One row per wave: spawn window in seconds, edges (N E S W), enemies by type.
  waveTable: [
    { win: 16, edges: 'W', mix: { runner: 7 } },
    { win: 18, edges: 'WE', mix: { runner: 11 } },
    { win: 20, edges: 'N', mix: { runner: 8, swarm: 12 } },
    { win: 22, edges: 'WE', mix: { runner: 12, brute: 2 } },
    { win: 24, edges: 'NS', mix: { runner: 10, swarm: 18, brute: 1 } },
    { win: 26, edges: 'NEW', mix: { runner: 16, divider: 3 } },
    { win: 28, edges: 'ESW', mix: { runner: 14, swarm: 30, brute: 3 } },
    { win: 30, edges: 'NESW', mix: { runner: 20, shield: 4, brute: 2 } },
    { win: 32, edges: 'NESW', mix: { runner: 18, swarm: 42, divider: 6, brute: 3 } },
    { win: 34, edges: 'NESW', mix: { ram: 1, runner: 16, swarm: 30 } },
    { win: 34, edges: 'NS', mix: { runner: 22, shield: 6, brute: 4 } },
    { win: 36, edges: 'NESW', mix: { runner: 22, swarm: 54, divider: 8 } },
    { win: 38, edges: 'WE', mix: { runner: 26, brute: 8, shield: 7 } },
    { win: 40, edges: 'NESW', mix: { runner: 28, swarm: 66, divider: 10, brute: 4 } },
    { win: 42, edges: 'NESW', mix: { runner: 30, shield: 11, brute: 8 } },
    { win: 44, edges: 'NESW', mix: { runner: 34, swarm: 84, divider: 12, shield: 7 } },
    { win: 46, edges: 'NESW', mix: { runner: 38, brute: 13, shield: 12 } },
    { win: 48, edges: 'NESW', mix: { runner: 40, swarm: 100, divider: 16, brute: 8 } },
    { win: 50, edges: 'NESW', mix: { runner: 46, swarm: 80, shield: 16, divider: 13, brute: 10 } },
    { win: 52, edges: 'NESW', mix: { ram: 2, runner: 34, swarm: 60, shield: 8 } },
  ],

  economy: {
    // Light is scarce: a wave never drops more than base + perWave × wave (drops get rarer in big waves).
    budget: { base: 9, perWave: 2.2 },
    sweepShare: 0.5,     // the core pulls in the light that is left after a wave, at this share
    interestPer: 10,     // +1 light per this much saved light …
    interestCap: 5,      // … up to this cap
    sellShare: 0.5,
    inflation: 0.06,     // prices rise by this share per wave
  },
  shop: { offers: 4, rerollBase: 2, rerollStep: 1 },

  // Title screen: a quiet show match behind the title.
  demo: { units: ['runner', 'orbiter', 'gunner', 'runner'], wave: 4 },
  save: { slug: 'ricochet-grid' },
};
