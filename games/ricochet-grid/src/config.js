// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.

export const CONFIG = {
  version: '0.11.0',
  tickRate: 60,

  field: { w: 1200, h: 840, cell: 40 },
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
    runner: { name: 'Läufer', role: 'jagd', path: 'bounce', tags: ['abprall'], price: 8, r: 22, reach: 36, speed: 600, ram: 10,
      text: 'Rammt, was auf seiner Bahn liegt.', special: 'Nach jedem Abprall trifft er doppelt.' },
    orbiter: { name: 'Orbiter', role: 'nah', path: 'orbit', tags: ['orbit'], price: 10, r: 22, reach: 36, speed: 200, orbit: 104, ram: 10,
      text: 'Kreist um den Kern und rammt.', special: 'Ein Zwilling kreist gegenüber.' },
    gunner: { name: 'Schütze', role: 'jagd', path: 'bounce', tags: ['abprall', 'schuss'], price: 12, r: 22, reach: 0, speed: 120, ram: 0,
      range: 250, fireEvery: 0.8, shot: 8, shotSpeed: 760,
      text: 'Feuert auf den nächsten Gegner.', special: 'Schüsse durchdringen zwei Gegner.' },
    shuttle: { name: 'Pendler', role: 'jagd', path: 'line', tags: ['abprall'], price: 12, r: 22, reach: 28, speed: 760, ram: 8,
      text: 'Jagt durch die Mitte, hin und her.', special: 'Seine Achse brennt als Lichtwand.', burn: 5, wallLife: 1.4 },
    tracer: { name: 'Spurleger', role: 'flaeche', path: 'bounce', tags: ['abprall', 'spur'], price: 12, r: 22, reach: 0, speed: 340, ram: 0,
      burn: 14, wallLife: 5,
      text: 'Zieht eine Lichtwand. Sie brennt.', special: 'Wände stehen doppelt so lang.' },
    splitter: { name: 'Splitter', role: 'flaeche', path: 'bounce', tags: ['abprall', 'schuss'], price: 11, r: 22, reach: 36, speed: 420, ram: 4,
      fan: 7, fanSpread: 1.5, shot: 8, shotSpeed: 520, shotLife: 1,
      text: 'Jeder Abprall wirft sieben Splitter.', special: 'Splitter prallen einmal am Rand ab.' },
    pulsar: { name: 'Pulsar', role: 'flaeche', path: 'orbit', tags: ['orbit'], price: 13, r: 22, reach: 0, speed: 200, orbit: 190, ram: 0,
      pulse: 5, pulseRadius: 120, pulseEvery: 1.6,
      text: 'Kreist weit und sendet Schockwellen.', special: 'Schockwellen bremsen 2 Sekunden.' },
    lancer: { name: 'Lanze', role: 'flaeche', path: 'line', diagonal: true, tags: ['abprall', 'schuss'], price: 13, r: 22, reach: 0, speed: 380, ram: 0,
      beam: 9, beamLen: 520, beamEvery: 0.8,
      text: 'Pendelt schräg. Ihr Strahl durchdringt.', special: 'Strahl nach vorn und nach hinten.' },
    weaver: { name: 'Weber', role: 'nah', path: 'eight', tags: ['kern'], price: 14, r: 22, reach: 0, speed: 330, ram: 0,
      cut: 7, eightW: 250, eightH: 150,
      text: 'Sein Faden zum Kern schneidet.', special: 'Ein zweiter Faden spiegelt den ersten.' },
    hunter: { name: 'Jäger', role: 'jagd', path: 'bounce', tags: ['abprall'], price: 14, r: 22, reach: 36, speed: 340, ram: 9,
      seek: 260, turn: 1.8,
      text: 'Lenkt auf Gegner in seiner Nähe.', special: 'Spürt doppelt so weit und wendet schneller.' },
    anchor: { name: 'Anker', role: 'nah', path: 'bounce', tags: ['kern'], price: 11, r: 22, reach: 0, speed: 24, ram: 0,
      field: 150, slow: [0.4, 0.5, 0.6, 0.7], fieldBurn: 5,
      text: 'Sein Feld bremst Gegner.', special: 'Das Feld brennt.' },
    collector: { name: 'Sammler', role: 'licht', path: 'bounce', tags: ['abprall', 'licht'], price: 10, r: 22, reach: 36, speed: 400, ram: 3,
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
    runner: { name: 'Läufer', hp: 8, speed: 30, r: 14, hit: 4, light: 1, lightChance: 1 },
    brute: { name: 'Brocken', hp: 48, speed: 16, r: 27, hit: 10, light: 4, lightChance: 1, late: 0.3 },
    swarm: { name: 'Schwarm', hp: 2, speed: 24, r: 8, hit: 2, light: 1, lightChance: 0.3 },
    // Teiler: breaks into two halves that walk on.
    divider: { name: 'Teiler', hp: 16, speed: 22, r: 19, hit: 5, light: 1, lightChance: 1, split: 'half', splitGap: 14 },
    half: { name: 'Hälfte', hp: 6, speed: 34, r: 11, hit: 2, light: 1, lightChance: 0.5 },
    // Schildträger: blows from the front lose most of their force (blow against its walking direction).
    shield: { name: 'Schildträger', hp: 18, speed: 22, r: 18, hit: 6, light: 2, lightChance: 1, shield: 0.8, front: -0.25, late: 0.3 },
    // Springer: leaps over walls of light and mirror walls (nothing on the ground stops it).
    jumper: { name: 'Springer', hp: 7, speed: 38, r: 13, hit: 4, light: 1, lightChance: 1, leap: true },
    // Löscher: puts out every wall of light in its reach.
    eraser: { name: 'Löscher', hp: 22, speed: 18, r: 21, hit: 5, light: 3, lightChance: 1, erase: 95, late: 0.25 },
    // Störer: units in its reach lose most of their speed.
    jammer: { name: 'Störer', hp: 20, speed: 20, r: 19, hit: 5, light: 3, lightChance: 1, jam: 130, late: 0.25 },
    // Dieb: walks to lying light, takes up to `bag` pieces and flees to the frame. Its loot falls when it dies.
    thief: { name: 'Dieb', hp: 14, speed: 62, r: 14, hit: 2, light: 1, lightChance: 1, bag: 4, late: 0.45 },
    // Elite: large and slow; its light always falls (it is not part of the wave budget).
    elite: { name: 'Elite', rose: true, hp: 110, speed: 13, r: 35, hit: 16, light: 9, lightChance: 1, bonus: true, late: 0.4 },
    // Boss of wave 10: charges from frame to frame, calls a swarm at every stop.
    ram: { name: 'Rammbock', boss: true, rose: true, hp: 260, speed: 0, charge: 250, r: 50, hit: 4, light: 20, lightChance: 1,
      wait: 1.6, miss: 230, missStep: 70, call: 'swarm', callCount: 10 },
    // Boss of wave 20: a core of its own. It circles the core and spirals in; its satellites take most of every blow;
    // at each quarter of its life the frame closes in by one step and the satellites return.
    anticore: { name: 'Gegen-Kern', boss: true, rose: true, hp: 1300, speed: 0, r: 48, hit: 60, light: 30, lightChance: 1,
      hold: 330, sink: 2.7, turn: 0.16, sats: 3, satRing: 62, satTurn: 1.5, guarded: 0.3, stages: 3,
      callEvery: 5, call: ['runner', 'swarm', 'half'], callCount: 6 },
    sat: { name: 'Trabant', rose: true, hp: 30, speed: 34, r: 13, hit: 5, light: 0, lightChance: 0 },
  },
  shrink: 55,           // Gegen-Kern: every stage moves the frame in by this much on all four sides
  jamShare: 0.45,       // units in reach of a Störer keep this share of their speed
  swarmClump: 6,        // swarm enemies arrive in clumps of this size
  swarmSpread: 34,      // radius of one clump
  hpGrowth: 0.1,       // enemy life grows by this share per wave after wave 1 …
  hpGrowth2: 0.025,     // … plus this share times the square of the waves passed
  speedGrowth: 0.009,   // enemies walk faster by this share per wave after wave 1
  bossGrowth: 0.5,      // bosses use this share of the growth (their life is set by hand)
  slowShare: 0.5,       // pulsar IV: enemies walk at this share of their speed …
  slowTime: 2,          // … for this many seconds

  // One row per wave: spawn window in seconds, edges (N E S W), enemies by type.
  waveTable: [
    // hp / rush / hit: the first waves bring more enemies that are weaker and faster and hurt the core less
    // (there is something to hit from second 3, and a beginner survives his first mistakes).
    { win: 9, edges: 'WE', mix: { runner: 14 }, hp: 0.6, rush: 1.5, hit: 0.5 },
    { win: 14, edges: 'NS', mix: { runner: 20, swarm: 12 }, hp: 0.65, rush: 1.35, hit: 0.5 },
    { win: 18, edges: 'NEW', mix: { runner: 20, swarm: 30 }, hp: 0.7, rush: 1.2, hit: 0.75 },
    { win: 22, edges: 'WE', mix: { runner: 26, brute: 4 }, hp: 0.75 },
    { win: 24, edges: 'NSW', mix: { runner: 20, swarm: 48, brute: 3 }, hp: 0.75 },
    { win: 26, edges: 'NEW', mix: { runner: 34, divider: 7 }, hp: 0.8 },
    { win: 28, edges: 'ESW', mix: { runner: 16, swarm: 42, brute: 4, jumper: 6 } },
    { win: 30, edges: 'NESW', mix: { runner: 26, shield: 6, brute: 3, thief: 1 } },
    { win: 32, edges: 'NESW', mix: { runner: 22, swarm: 54, divider: 8, brute: 4, jammer: 2 } },
    { win: 34, edges: 'NESW', mix: { ram: 1, runner: 16, swarm: 30 } },
    { win: 34, edges: 'NS', mix: { runner: 24, shield: 8, brute: 5, eraser: 2, thief: 2 } },
    { win: 36, edges: 'NESW', mix: { runner: 26, swarm: 70, divider: 10, jumper: 8, elite: 1 } },
    { win: 38, edges: 'WE', mix: { runner: 34, brute: 12, shield: 11, jammer: 4 } },
    { win: 40, edges: 'NESW', mix: { runner: 38, swarm: 96, divider: 16, brute: 7, eraser: 4, thief: 2 } },
    { win: 42, edges: 'NESW', mix: { runner: 46, shield: 22, brute: 14, jumper: 14, elite: 1 } },
    { win: 44, edges: 'NESW', mix: { runner: 54, swarm: 140, divider: 22, shield: 14, jammer: 5 } },
    { win: 46, edges: 'NESW', mix: { runner: 60, brute: 24, shield: 22, eraser: 6, thief: 3, elite: 1 } },
    { win: 48, edges: 'NESW', mix: { runner: 64, swarm: 170, divider: 28, brute: 16, jumper: 20, jammer: 4 } },
    { win: 50, edges: 'NESW', mix: { runner: 76, swarm: 140, shield: 30, divider: 24, brute: 20, eraser: 5, elite: 2 } },
    { win: 52, edges: 'NESW', mix: { anticore: 1, runner: 50, swarm: 100, shield: 14, jumper: 12 } },
  ],

  economy: {
    // Light is scarce: a wave never drops more than base + perWave × wave (drops get rarer in big waves).
    budget: { base: 9, perWave: 2.4 },
    sweepShare: 0.5,     // the core pulls in the light that is left after a wave, at this share
    interestPer: 10,     // +1 light per this much saved light …
    interestCap: 5,      // … up to this cap
    sellShare: 0.5,
    inflation: 0.06,     // prices rise by this share per wave
  },
  shop: { offers: 4, rerollBase: 2, rerollStep: 1, moduleShare: 0.45, hehlerCut: 0.5 },

  // Keywords tie units and modules together. A set counts every unit type and every module with the keyword.
  // Bonus at 2 / 4 / 6 parts (the values are effect deltas, see sim/mods.js).
  sets: {
    abprall: { name: 'Abprall', at: [2, 4, 6], fx: 'dmg.abprall', values: [0.1, 0.25, 0.45], text: 'Abpraller-Schaden' },
    spur: { name: 'Spur', at: [2, 4, 6], fx: 'burn', values: [0.15, 0.35, 0.6], text: 'Brand der Wände' },
    orbit: { name: 'Orbit', at: [2, 4, 6], fx: 'speed.orbit', values: [0.1, 0.2, 0.35], text: 'Orbit-Tempo' },
    schuss: { name: 'Schuss', at: [2, 4, 6], fx: 'rate', values: [0.1, 0.2, 0.35], text: 'Feuerrate' },
    kern: { name: 'Kern', at: [2, 4, 6], fx: 'coreHp', values: [6, 14, 24], text: 'Integrität', flat: true },
    licht: { name: 'Licht', at: [2, 4, 6], fx: 'waveLight', values: [2, 5, 9], text: 'Licht je Welle', flat: true },
  },

  // Modules: one advantage, often a price. rarity 0 common · 1 rare · 2 epic · 3 legendary. fx = effect deltas (sim/mods.js).
  // once = the player can own it only once.
  modules: {
    spring: { name: 'Federrahmen', tags: ['abprall'], rarity: 0, price: 14, fx: { 'speed.abprall': 0.2, 'dmg.abprall': -0.1 }, text: 'Abpraller +20 % Tempo, −10 % Schaden.' },
    force: { name: 'Wucht', tags: ['abprall'], rarity: 0, price: 16, fx: { 'dmg.abprall': 0.25, 'speed.abprall': -0.1 }, text: 'Abpraller +25 % Schaden, −10 % Tempo.' },
    shock: { name: 'Prallwelle', tags: ['abprall'], rarity: 1, price: 22, fx: { bounceShock: 6 }, text: 'Jeder Abprall: Schockwelle, 6 Schaden.' },
    fly: { name: 'Schwungrad', tags: ['abprall'], rarity: 1, price: 20, fx: { bounceBoost: 0.5 }, text: 'Nach einem Abprall 1 s lang +50 % Tempo.' },
    dynamo: { name: 'Dynamo', tags: ['abprall', 'licht'], rarity: 0, price: 15, fx: { dynamo: 1 }, text: '+1 Licht je 20 Abpraller.' },
    glow: { name: 'Glutspur', tags: ['spur'], rarity: 0, price: 14, fx: { burn: 0.4 }, text: 'Lichtwände brennen 40 % stärker.' },
    linger: { name: 'Langes Glühen', tags: ['spur'], rarity: 0, price: 12, fx: { wallLife: 0.5 }, text: 'Lichtwände stehen 50 % länger.' },
    after: { name: 'Nachbild', tags: ['spur'], rarity: 1, price: 22, once: true, fx: { afterimage: 4 }, text: 'Jeder Abpraller zieht eine kurze Lichtwand.' },
    tight: { name: 'Enger Orbit', tags: ['orbit'], rarity: 0, price: 12, fx: { orbitR: -0.2, 'dmg.orbit': 0.2 }, text: 'Ringe 20 % enger, Orbit +20 % Schaden.' },
    wide: { name: 'Weiter Orbit', tags: ['orbit'], rarity: 0, price: 12, fx: { orbitR: 0.25, 'speed.orbit': 0.15 }, text: 'Ringe 25 % weiter, Orbit +15 % Tempo.' },
    mass: { name: 'Schwungmasse', tags: ['orbit'], rarity: 1, price: 20, fx: { 'speed.orbit': 0.35, coreHp: -10 }, text: 'Orbit +35 % Tempo. Kern −10 Integrität.' },
    rapid: { name: 'Schnellfeuer', tags: ['schuss'], rarity: 0, price: 16, fx: { rate: 0.25, shot: -0.15 }, text: '+25 % Feuerrate, Schüsse −15 % Schaden.' },
    hollow: { name: 'Hohlspitze', tags: ['schuss'], rarity: 0, price: 16, fx: { shot: 0.3 }, text: 'Schüsse, Splitter und Strahl +30 % Schaden.' },
    lens: { name: 'Prisma-Linse', tags: ['schuss'], rarity: 2, price: 30, once: true, fx: { pierce: 1 }, text: 'Schüsse durchdringen einen Gegner mehr.' },
    plate: { name: 'Panzerung', tags: ['kern'], rarity: 0, price: 14, once: true, fx: { coreHp: 12 }, text: 'Kern +12 Integrität.' },
    guard: { name: 'Schild', tags: ['kern'], rarity: 1, price: 24, fx: { shield: 2 }, text: 'Der Kern fängt je Welle 2 Treffer ab.' },
    thorns: { name: 'Dornen', tags: ['kern'], rarity: 1, price: 20, fx: { thorns: 12 }, text: 'Treffer am Kern: Schockwelle, 12 Schaden.' },
    surge: { name: 'Notstrom', tags: ['kern'], rarity: 2, price: 28, once: true, fx: { surge: 0.4 }, text: 'Unter 30 % Integrität: +40 % Schaden.' },
    repair: { name: 'Reparatur', tags: ['kern'], rarity: 1, price: 22, fx: { repair: 2 }, text: '+2 Integrität nach einer Welle ohne Treffer.' },
    savings: { name: 'Sparbuch', tags: ['licht'], rarity: 0, price: 14, fx: { interestCap: 5 }, text: 'Zins-Deckel +5.' },
    bounty: { name: 'Prämie', tags: ['licht'], rarity: 0, price: 12, fx: { bounty: 6 }, text: '+6 Licht für eine Welle ohne Treffer.' },
    recycler: { name: 'Recycler', tags: ['licht'], rarity: 0, price: 10, once: true, fx: { sellShare: 0.5 }, text: 'Verkauf bringt den vollen Preis.' },
    fence: { name: 'Hehler', tags: ['licht'], rarity: 1, price: 18, once: true, fx: { deal: 1, rerollAdd: 2 }, text: 'Ein Angebot zum halben Preis. Würfeln +2.' },
    loan: { name: 'Kredit', tags: ['licht'], rarity: 0, price: 0, fx: {}, text: 'Sofort +40 Licht. 10 Wellen lang −6 je Welle.' },
    stock: { name: 'Aktie', tags: ['licht'], rarity: 1, price: 20, fx: {}, text: 'Wert schwankt je Welle: −20 bis +35 %.' },
    magnet: { name: 'Magnet', tags: ['licht'], rarity: 0, price: 12, fx: { collect: 0.6 }, text: 'Sammel-Radius +60 %.' },
    // v0.6.5 – path shape and bounce effects.
    curve: { name: 'Kurve', tags: ['abprall'], rarity: 1, price: 20, once: true, fx: { curve: 0.55, 'dmg.abprall': 0.15 }, text: 'Abpraller fliegen Kurven. +15 % Schaden.' },
    seeker: { name: 'Zielsuche', tags: ['abprall'], rarity: 1, price: 22, fx: { homing: 0.5, 'speed.abprall': -0.1 }, text: 'Abpraller lenken zu Gegnern. −10 % Tempo.' },
    stack: { name: 'Aufladung', tags: ['abprall'], rarity: 1, price: 22, once: true, fx: { stack: 0.3 }, text: 'Je Abprall +30 % auf den nächsten Stoß (bis 4).' },
    twin: { name: 'Zwillingsfunke', tags: ['abprall', 'schuss'], rarity: 2, price: 30, once: true, fx: { twin: 5 }, text: 'Jeder Abprall wirft zwei Funken nach vorn.' },
    echo: { name: 'Echo', tags: ['schuss'], rarity: 1, price: 24, fx: { echo: 0.25 }, text: 'Jeder vierte Schuss des Schützen fällt doppelt.' },
    scope: { name: 'Fernrohr', tags: ['schuss'], rarity: 0, price: 14, fx: { range: 0.3, rate: -0.1 }, text: '+30 % Reichweite, −10 % Feuerrate.' },
    tinder: { name: 'Zunder', tags: ['spur'], rarity: 2, price: 28, once: true, fx: { wallSlow: 1 }, text: 'Lichtwände bremsen Gegner 1 s lang.' },
    resonance: { name: 'Resonanz', tags: ['orbit'], rarity: 1, price: 20, fx: { pulseR: 0.25, 'speed.orbit': -0.1 }, text: 'Schockwellen 25 % weiter. Orbit −10 % Tempo.' },
    bulwark: { name: 'Bollwerk', tags: ['kern'], rarity: 2, price: 26, once: true, fx: { coreHp: 20, 'speed.all': -0.08 }, text: 'Kern +20 Integrität. Alles −8 % Tempo.' },
    rim: { name: 'Goldrand', tags: ['licht'], rarity: 2, price: 26, once: true, fx: { edgeLight: 1 }, text: 'Gegner nah am Rand lassen +1 Licht fallen.' },
    tithe: { name: 'Zehnt', tags: ['licht'], rarity: 1, price: 18, once: true, fx: { interestPer: 2, waveLight: -1 }, text: 'Zins schon je 8 Licht. −1 Licht je Welle.' },
    sale: { name: 'Schlussverkauf', tags: ['licht'], rarity: 1, price: 16, once: true, fx: { discount: 0.12, offers: -1 }, text: 'Alles 12 % billiger. Ein Angebot weniger.' },
    insurance: { name: 'Versicherung', tags: ['licht'], rarity: 0, price: 12, fx: { insure: 4 }, text: '+4 Licht nach einer Welle mit Kern-Treffer.' },
    // Legendary (rarity 3): one of a kind, late in a run.
    lastlight: { name: 'Letztes Licht', tags: ['kern'], rarity: 3, price: 40, once: true, fx: { revive: 1 }, text: 'Einmal fällt der Kern nicht. Er schlägt zurück.' },
    glass: { name: 'Glaskanone', tags: [], rarity: 3, price: 38, once: true, fx: { 'dmg.all': 0.5, coreHp: -50 }, text: 'Alles +50 % Schaden. Kern −50.' },
    jackpot: { name: 'Hauptgewinn', tags: ['licht'], rarity: 3, price: 36, once: true, fx: { wagerLight: 1, coreHp: -15 }, text: 'Wette: +100 % Licht mehr. Kern −15.' },
    overclock: { name: 'Übertakt', tags: [], rarity: 2, price: 30, once: true, fx: { 'dmg.all': 0.2, 'speed.all': 0.2, coreHp: -25 }, text: 'Alles +20 % Schaden und Tempo. Kern −25.' },
  },
  loan: { gain: 40, pay: 6, waves: 10 },
  stock: { low: 0.8, high: 1.35 },
  // Weight of each rarity in the shop: base + perWave × wave (epic from wave 4, legendary from wave 9).
  rarity: [{ base: 100, perWave: 0 }, { base: 14, perWave: 4 }, { base: -6, perWave: 2 }, { base: -12, perWave: 1.5 }],
  bounce: { shockRadius: 70, boostTime: 1, dynamoEvery: 20, afterLife: 1, stackMax: 4,
    twinSpread: 0.45, twinSpeed: 460, twinLife: 0.7 },
  core: { r: 38, hp: 100, thornsRadius: 150, surgeBelow: 0.3, reviveShare: 0.25, reviveBlast: 80, reviveRadius: 320 },
  edgeBand: 130,        // module "Goldrand": this close to the frame counts as "at the rim"

  // Level-up: collected light is experience. Level n costs base + step × n. Each level: 1 of 3 cards, free.
  level: { base: 14, step: 10, cards: 3 },
  perks: {
    dmg: { name: 'Schärfe', fx: { 'dmg.all': 0.06 }, text: 'Schaden', value: '+6 %' },
    speed: { name: 'Antrieb', fx: { 'speed.all': 0.06 }, text: 'Tempo', value: '+6 %' },
    rate: { name: 'Takt', fx: { rate: 0.1 }, text: 'Feuerrate', value: '+10 %' },
    burn: { name: 'Glut', fx: { burn: 0.15 }, text: 'Brand', value: '+15 %' },
    hull: { name: 'Hülle', fx: { coreHp: 3 }, text: 'Integrität', value: '+3' },
    reach: { name: 'Sog', fx: { collect: 0.2 }, text: 'Sammel-Radius', value: '+20 %' },
    cap: { name: 'Zinsfuß', fx: { interestCap: 1 }, text: 'Zins-Deckel', value: '+1' },
    heal: { name: 'Flicken', fx: {}, heal: 4, text: 'Integrität jetzt', value: '+4' },
    cash: { name: 'Fund', fx: {}, cash: 8, text: 'Licht jetzt', value: '+8' },
  },
  // Skill tree inside a run: three branches, eight nodes each, paid with light.
  // A node opens when its parent has one level. Shape of a branch (rows top to bottom): 1 – 2 – 3 – 2 nodes.
  // fx/step: every level adds `step` to the effect key (sim/mods.js). pct = shown as per cent.
  tree: {
    costs: [[8, 14, 22], [12, 20, 30], [16, 26, 38], [24, 36, 50]], // price of level 1–3 by row
    rows: [0, 1, 1, 2, 2, 2, 3, 3],
    cols: [1, 0.5, 1.5, 0, 1, 2, 0, 2],
    parent: [-1, 0, 0, 1, 1, 2, 3, 5],
    branches: {
      bahn: { name: 'Bahn', nodes: [
        { id: 'tempo', name: 'Tempo', fx: 'speed.all', step: 0.04, pct: true, text: 'Tempo aller Einheiten' },
        { id: 'leit', name: 'Leitstand', fx: 'place', step: 2, text: 'Start frei setzen, Vorschau +2 Abpraller' },
        { id: 'sog', name: 'Sog', fx: 'collect', step: 0.15, pct: true, text: 'Sammel-Radius' },
        { id: 'bande', name: 'Banden', fx: 'walls', step: 1, text: 'Spiegelwände im Feld' },
        { id: 'prall', name: 'Abprall-Kraft', fx: 'dmg.abprall', step: 0.06, pct: true, text: 'Schaden der Abpraller' },
        { id: 'umlauf', name: 'Umlauf', fx: 'speed.orbit', step: 0.06, pct: true, text: 'Tempo im Orbit' },
        { id: 'ring', name: 'Innenring', fx: 'innerRing', step: 1, max: 1, text: 'Ring um den Kern: Abpraller prallen ab' },
        { id: 'suche', name: 'Zielsuche', fx: 'homing', step: 0.25, text: 'Abpraller lenken zu Gegnern' },
      ] },
      kraft: { name: 'Kraft', nodes: [
        { id: 'schaden', name: 'Schaden', fx: 'dmg.all', step: 0.05, pct: true, text: 'Schaden aller Einheiten' },
        { id: 'takt', name: 'Takt', fx: 'rate', step: 0.06, pct: true, text: 'Feuerrate' },
        { id: 'huelle', name: 'Hülle', fx: 'coreHp', step: 6, text: 'Integrität des Kerns' },
        { id: 'kaliber', name: 'Kaliber', fx: 'shot', step: 0.08, pct: true, text: 'Schaden von Schuss und Strahl' },
        { id: 'glut', name: 'Glut', fx: 'wallLife', step: 0.15, pct: true, text: 'Dauer der Lichtwände' },
        { id: 'schild', name: 'Schild', fx: 'shield', step: 1, text: 'Treffer, die der Kern je Welle abfängt' },
        { id: 'guss', name: 'Guss', fx: 'partDiscount', step: 0.08, pct: true, text: 'Rabatt auf Teile eigener Einheiten' },
        { id: 'dornen', name: 'Dornen', fx: 'thorns', step: 4, text: 'Schockwelle bei Treffer am Kern' },
      ] },
      geld: { name: 'Wirtschaft', nodes: [
        { id: 'deckel', name: 'Zins-Deckel', fx: 'interestCap', step: 2, text: 'höchster Zins je Welle' },
        { id: 'satz', name: 'Zins-Satz', fx: 'interestPer', step: 1, text: 'weniger Licht je Zins-Punkt' },
        { id: 'rabatt', name: 'Rabatt', fx: 'discount', step: 0.04, pct: true, text: 'Rabatt im Shop' },
        { id: 'einsatz', name: 'Einsatz', fx: 'wagerLight', step: 0.15, pct: true, text: 'mehr Licht aus der Wette' },
        { id: 'wurf', name: 'Wurf', fx: 'rerollAdd', step: -1, text: 'Preis für Neu würfeln' },
        { id: 'lese', name: 'Nachlese', fx: 'sweep', step: 0.17, pct: true, text: 'mehr vom Rest-Licht' },
        { id: 'fuenf', name: 'Fünftes Angebot', fx: 'offers', step: 1, max: 1, text: 'Angebote im Shop' },
        { id: 'sold', name: 'Sold', fx: 'waveLight', step: 2, text: 'Licht nach jeder Welle' },
      ] },
    },
  },
  // Mirror walls ("Banden"): units bounce off them, enemies walk around. Angle in steps.
  band: { len: 150, step: Math.PI / 12, coreGap: 130, margin: 40, stuck: 3,
    spots: [[-270, -170, 3], [270, -170, -3], [0, -240, 0], [-360, 60, 6]] }, // default place (dx, dy from the core, angle steps)
  innerRing: 170,       // radius of the ring of the tree node "Innenring"
  homingReach: 170,     // tree node "Zielsuche": bouncers look this far
  // Units may start in the upper part of the field only: the workshop dock covers the rest.
  homeArea: { top: 0.06, bottom: 0.6, side: 0.04 },
  // Wager before a wave: more enemies for more light from this wave.
  // From wave `eliteFrom` on, every even wave offers an elite instead (its light always falls).
  wager: { enemies: 0.3, light: 0.5, eliteFrom: 6 },

  // Six cores (like characters): a strong advantage, a clear drawback. Two are free; `need` names the feat that opens one.
  // `start` = units of a new run (default: one start unit) · `ban` = types the shop never offers · `bias` = types it offers more often.
  // fx = effect deltas (sim/mods.js). `@path` keys count for units on that kind of path (bounce, orbit, line, eight).
  cores: {
    prisma: { name: 'Prisma', plus: 'Ausgewogen.', minus: 'Kein Nachteil.', fx: {} },
    magnet: { name: 'Magnet', plus: 'Doppelter Sammel-Radius.', minus: '−15 % Schaden.', fx: { collect: 1, 'dmg.all': -0.15 } },
    pendel: { name: 'Pendel', need: 'boss', plus: 'Zwei Pendler zum Start. Achsen: +60 % Tempo.', minus: 'Alle anderen: −15 % Schaden.',
      start: ['shuttle', 'shuttle'], bias: { shuttle: 3, lancer: 4 },
      fx: { 'speed@line': 0.6, 'dmg@bounce': -0.15, 'dmg@orbit': -0.15, 'dmg@eight': -0.15 } },
    bank: { name: 'Bankhaus', need: 'rich', plus: 'Doppelte Zinsen.', minus: 'Nur 4 Plätze.', slots: 4, fx: { interestCap: 5, interestPer: 5 } },
    spiegel: { name: 'Spiegel', need: 'win', plus: 'Zwei Banden gratis. Abpraller +20 % Schaden.', minus: 'Kein Orbiter, kein Pulsar.', ban: ['orbiter', 'pulsar'], swap: 'hunter', fx: { walls: 2, 'dmg.abprall': 0.2 } },
    glut: { name: 'Glutkern', need: 'danger', plus: 'Der Kern schießt selbst.', minus: 'Halbe Integrität.', fx: { coreHp: -50, coreGun: 1 } },
  },
  feats: {
    boss: { text: 'Besiege den Rammbock', wave: 10 },
    rich: { text: 'Sammle 300 Licht in einer Partie', light: 300 },
    win: { text: 'Gewinne eine Partie' },
    danger: { text: 'Gewinne auf Gefahr 1' },
  },
  // Glutkern: the core fires at the nearest enemy. The shot grows with the wave.
  coreGun: { range: 260, every: 0.8, shot: 4, speed: 700, growth: 0.09 },
  // Danger levels 1–5: every level adds one rule to the ones below it. A level opens with a win one level lower (per core).
  danger: {
    rules: [
      { name: 'Mehr Elite', text: 'Ab Welle 6 kommt in jeder Welle eine Elite dazu.' },
      { name: 'Teuerung', text: 'Der Shop ist 15 % teurer.' },
      { name: 'Eile', text: 'Gegner sind 12 % schneller.' },
      { name: 'Zähigkeit', text: 'Gegner halten 25 % mehr aus.' },
      { name: 'Doppelspitze', text: 'Welle 10 und 20 bringen einen zweiten Boss.' },
    ],
    eliteFrom: 6, price: 0.15, speed: 0.12, hp: 0.25,
  },
  // Endless (after a win): the last five waves repeat with more enemies; every fifth wave brings a boss.
  endless: { rows: 5, more: 0.15, bossEvery: 5, winAdd: 2, winMax: 70 },
  // Archive (lasting progress): core splinters from every run buy small boni. No value rises by more than 15 %.
  // Splinters = cleared waves × perWave × (1 + danger × dangerShare), plus `win` for a won run.
  archive: {
    perWave: 1, win: 15, dangerShare: 0.5,
    items: {
      edge: { name: 'Schliff', text: 'Schaden', fx: 'dmg.all', step: 0.03, pct: true, costs: [10, 20, 35, 55] },
      drive: { name: 'Antrieb', text: 'Tempo', fx: 'speed.all', step: 0.03, pct: true, costs: [10, 20, 35] },
      hull: { name: 'Fassung', text: 'Integrität', fx: 'coreHp', step: 5, costs: [10, 20, 35] },
      pull: { name: 'Sog', text: 'Sammel-Radius', fx: 'collect', step: 0.05, pct: true, costs: [8, 16, 28] },
      seed: { name: 'Startlicht', text: 'Licht zum Start', fx: 'startLight', step: 3, costs: [8, 16, 28] },
      cap: { name: 'Zinsfuß', text: 'Zins-Deckel', fx: 'interestCap', step: 1, costs: [15, 30] },
      vault: { name: 'Tresor', text: 'Legendäre Module im Shop', fx: 'legend', step: 1, costs: [40] },
      fourth: { name: 'Vierte Karte', text: 'Karten je Level-up', fx: 'cards', step: 1, costs: [45] },
    },
  },

  // Picture: device pixel ratios the canvas may use, best first. When a wave runs slower than `slow` ms per frame
  // for `frames` frames in a row, the canvas steps down once (60 FPS goes before sharpness).
  render: { sharp: [2, 1.5, 1], slow: 21, frames: 90 },
  // Focus: three stores at the core. One flick costs one; kills and time fill them again.
  focus: { max: 3, perSecond: 0.16, perKill: 0.02 },
  // Flick (in a wave): touch a unit and drag. While the finger holds, time runs at `slow` (it eases in by `ease` per tick,
  // and lets go by itself after `hold` seconds). Letting go sets the new course and gives a push: `time` seconds of
  // `speed` × pace and `dmg` × damage. `catch` = how far from a unit a finger still takes it, `min` = shortest drag that counts (field px).
  flick: { slow: 0.15, ease: 0.3, hold: 4, time: 1.2, speed: 1.6, dmg: 2.5, catch: 90, min: 26 },
  // Core pulse: a tap on the core throws back and hurts every enemy within `radius`. Damage grows with the wave.
  pulse: { radius: 240, dmg: 12, growth: 0.15, push: 170, pushTime: 0.25, cooldown: 20 },
  // Aiming in the workshop: bounces the path preview shows (the Leitstand adds one per freed unit).
  aim: { bounces: 3, catch: 70 },
  // First run ever: one thing at a time. A part opens with the wave named here (99 = not in the first run).
  intro: { shop: 2, cards: 3, mods: 3, tree: 5, wager: 99, bands: 99 },
  // Roles of the units (the sign on every shop card). `need` = the order in which a young board misses them.
  roles: {
    nah: { name: 'Nahschutz' }, flaeche: { name: 'Fläche' }, jagd: { name: 'Jäger' }, licht: { name: 'Wirtschaft' },
  },
  roleNeed: ['jagd', 'nah', 'flaeche', 'licht'],
  menuRuns: 3,          // the title shows cores, danger and archive after the first win or this many runs
  fitUntil: 5,          // waves 1–5: one offer carries the mark "passt"
  // End screen: every edge has this many sections that remember the damage that came through them.
  leakParts: 3,
  advice: {
    runner: 'Läufer kommen in Reihen: Lege eine Bahn quer durch ihren Weg.',
    swarm: 'Schwärme brauchen Fläche: Spurleger, Splitter oder Pulsar.',
    brute: 'Brocken halten viel aus: Verschmilz eine Einheit und schnippe sie hinein.',
    divider: 'Teiler zerfallen: Halte den Kern-Puls für die Hälften bereit.',
    half: 'Teiler zerfallen: Halte den Kern-Puls für die Hälften bereit.',
    shield: 'Schilde halten vorn: Triff Schildträger von hinten.',
    jumper: 'Springer überspringen Bahnen: Ein Orbiter am Kern fängt sie.',
    eraser: 'Löscher löschen Lichtwände: Schnippe eine Einheit zuerst auf sie.',
    jammer: 'Störer bremsen Einheiten: Triff sie aus der Ferne.',
    thief: 'Diebe sind schnell: Sammle Licht früh ein.',
    elite: 'Die Elite ist zäh: Spare Fokus und Kern-Puls für sie.',
    ram: 'Der Rammbock zeigt seine Bahn: Räume den Schwarm mit dem Kern-Puls.',
    anticore: 'Der Gegen-Kern hat Trabanten: Schnippe zuerst auf sie.',
    sat: 'Der Gegen-Kern hat Trabanten: Schnippe zuerst auf sie.',
  },
  // Guided first run: one short sentence at the thing itself. The player makes every gesture once.
  guide: {
    aim: 'Zieh an der Einheit: Du zielst.',
    go: 'Starte die Welle.',
    flick: 'Berühre die Einheit und zieh: Schnippen.',
    pulse: 'Tippe auf den Kern: Kern-Puls.',
    shop: 'Kaufe eine zweite Bahn.',
    mods: 'Neu: Module. Sie ändern Regeln.',
    merge: 'Zwei gleiche verschmelzen.',
    tree: 'Neu: der Baum. Dauerhafte Stärke.',
  },
  // Title screen: a quiet show match behind the title.
  demo: { units: ['runner', 'orbiter', 'gunner', 'runner'], wave: 4 },
  save: { slug: 'ricochet-grid' },
};
