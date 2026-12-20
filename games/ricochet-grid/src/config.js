// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.

export const CONFIG = {
  version: '0.2.0',
  tickRate: 60,

  field: { w: 1200, h: 840, cell: 40 },
  core: { r: 30, hp: 100 },
  slots: 6,
  // The first workshop always shows these offers (a guided start: every path type is on the table).
  start: { light: 12, unit: 'runner', offers: ['orbiter', 'runner', 'gunner', 'runner'] },
  waves: 10,

  // Pools (fixed size, nothing is allocated during a wave).
  pool: { enemies: 320, shards: 400, shots: 160, walls: 300 },

  units: {
    // path: 'bounce' = straight line, reflects at the frame · 'orbit' = circle around the core ·
    //       'line' = through the core from frame to frame and back
    runner: { name: 'Läufer', path: 'bounce', tags: ['abprall'], price: 8, r: 14, reach: 24, speed: 600, ram: 10,
      text: 'Rammt, was auf seiner Bahn liegt.' },
    orbiter: { name: 'Orbiter', path: 'orbit', tags: ['orbit'], price: 10, r: 14, reach: 24, speed: 200, orbit: 104, ram: 10,
      text: 'Kreist um den Kern und rammt.' },
    gunner: { name: 'Schütze', path: 'bounce', tags: ['abprall', 'schuss'], price: 12, r: 14, reach: 0, speed: 120, ram: 0,
      range: 250, fireEvery: 0.8, shot: 8, shotSpeed: 760,
      text: 'Feuert auf den nächsten Gegner.' },
    shuttle: { name: 'Pendler', path: 'line', tags: ['abprall'], price: 12, r: 14, reach: 18, speed: 760, ram: 8,
      text: 'Jagt durch die Mitte, hin und her.' },
    tracer: { name: 'Spurleger', path: 'bounce', tags: ['abprall', 'spur'], price: 12, r: 14, reach: 0, speed: 340, ram: 0,
      burn: 14, wallLife: 5,
      text: 'Zieht eine Lichtwand. Sie brennt.' },
    splitter: { name: 'Splitter', path: 'bounce', tags: ['abprall', 'schuss'], price: 11, r: 14, reach: 24, speed: 420, ram: 4,
      fan: 7, fanSpread: 1.5, shot: 8, shotSpeed: 520, shotLife: 1,
      text: 'Jeder Abprall wirft sieben Splitter.' },
    pulsar: { name: 'Pulsar', path: 'orbit', tags: ['orbit'], price: 13, r: 14, reach: 0, speed: 200, orbit: 190, ram: 0,
      pulse: 5, pulseRadius: 120, pulseEvery: 1.6,
      text: 'Kreist weit und sendet Schockwellen.' },
  },
  // Two equal units of the same tier merge. Factors per tier I–IV.
  tier: { power: [1, 2.2, 4.8, 10.5], speed: [1, 1.08, 1.16, 1.25], max: 4 },
  wall: { every: 5, check: 6 },   // ticks between two wall segments · ticks between two burn checks
  // The same enemy is hit again by the same unit only after this pause (one pass = one hit).
  ramPause: 0.3,
  collectRadius: 46,
  // New bouncers never start on a flat path: |sin| and |cos| of the start angle stay above this value.
  minSlope: 0.3,
  shotLife: 0.6,

  enemies: {
    runner: { name: 'Läufer', hp: 8, speed: 30, r: 9, hit: 5, light: 1, lightChance: 1 },
    brute: { name: 'Brocken', hp: 60, speed: 16, r: 17, hit: 12, light: 4, lightChance: 1 },
    swarm: { name: 'Schwarm', hp: 2, speed: 24, r: 5, hit: 2, light: 1, lightChance: 0.3 },
  },
  swarmClump: 6,        // swarm enemies arrive in clumps of this size
  swarmSpread: 34,      // radius of one clump
  hpGrowth: 0.06,       // enemy life grows by this share per wave after wave 1 …
  hpGrowth2: 0.012,     // … plus this share times the square of the waves passed

  // One row per wave: spawn window in seconds, edges (N E S W), enemies by type.
  waveTable: [
    { win: 16, edges: 'W', mix: { runner: 7 } },
    { win: 18, edges: 'WE', mix: { runner: 11 } },
    { win: 20, edges: 'N', mix: { runner: 8, swarm: 12 } },
    { win: 22, edges: 'WE', mix: { runner: 12, brute: 2 } },
    { win: 24, edges: 'NS', mix: { runner: 10, swarm: 24, brute: 2 } },
    { win: 26, edges: 'NEW', mix: { runner: 21, brute: 5 } },
    { win: 28, edges: 'ESW', mix: { runner: 17, swarm: 42, brute: 5 } },
    { win: 30, edges: 'NESW', mix: { runner: 28, brute: 9 } },
    { win: 32, edges: 'NESW', mix: { runner: 24, swarm: 54, brute: 10 } },
    { win: 36, edges: 'NESW', mix: { runner: 34, swarm: 48, brute: 14 } },
  ],

  economy: {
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
