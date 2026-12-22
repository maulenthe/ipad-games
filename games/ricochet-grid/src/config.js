// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.

export const CONFIG = {
  version: '0.15.0',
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
    // text = the one sentence on the card · special = what ★★★★ adds · how = how a drag steers it (card detail).
    runner: { name: 'Läufer', path: 'bounce', price: 8, r: 22, reach: 36, speed: 600, ram: 10,
      text: 'Rammt alles auf seiner Bahn.', special: 'Nach jedem Abprall trifft er doppelt.', how: 'Ziehen gibt die Richtung.' },
    orbiter: { name: 'Orbiter', path: 'orbit', price: 10, r: 22, reach: 36, speed: 200, orbit: 104, ram: 10,
      text: 'Kreist um den Kern und rammt.', special: 'Ein Zwilling kreist gegenüber.', how: 'Ziehen ändert den Kreis.' },
    gunner: { name: 'Schütze', path: 'bounce', price: 12, r: 22, reach: 0, speed: 120, ram: 0,
      range: 250, fireEvery: 0.8, shot: 8, shotSpeed: 760,
      text: 'Schießt auf den nächsten Gegner.', special: 'Schüsse durchdringen zwei Gegner.', how: 'Ziehen gibt die Richtung.' },
    shuttle: { name: 'Pendler', path: 'line', price: 12, r: 22, reach: 28, speed: 760, ram: 8,
      text: 'Pendelt quer durch den Kern.', special: 'Seine Bahn brennt als Lichtwand.', burn: 5, wallLife: 1.4, how: 'Ziehen dreht die Bahn.' },
    tracer: { name: 'Spurleger', path: 'bounce', price: 12, r: 22, reach: 0, speed: 340, ram: 0,
      burn: 14, wallLife: 5,
      text: 'Zieht eine Lichtwand, die brennt.', special: 'Wände stehen doppelt so lang.', how: 'Ziehen gibt die Richtung.' },
    pulsar: { name: 'Pulsar', path: 'orbit', price: 13, r: 22, reach: 0, speed: 200, orbit: 190, ram: 0,
      pulse: 5, pulseRadius: 120, pulseEvery: 1.6,
      text: 'Kreist weit und sendet Schockwellen.', special: 'Schockwellen bremsen 2 Sekunden.', how: 'Ziehen ändert den Kreis.' },
    weaver: { name: 'Weber', path: 'eight', price: 14, r: 22, reach: 0, speed: 330, ram: 0,
      cut: 7, eightW: 250, eightH: 150,
      text: 'Sein Faden zum Kern schneidet.', special: 'Ein zweiter Faden spiegelt den ersten.', how: 'Ziehen dreht die Acht.' },
    // steer 'move': a drag sets the anchor down where the finger is (it barely moves by itself).
    anchor: { name: 'Anker', path: 'bounce', steer: 'move', price: 11, r: 22, reach: 0, speed: 24, ram: 0,
      field: 150, slow: [0.4, 0.5, 0.6, 0.7], fieldBurn: 5,
      text: 'Sein Feld bremst Gegner.', special: 'Das Feld brennt.', how: 'Ziehen versetzt ihn.' },
  },
  // Stars: buying a unit the player owns makes it one star stronger (★ → ★★★★). Factors per star 1–4;
  // `cost` = price factor of the next star (★★ costs one unit, ★★★ two, ★★★★ four).
  tier: { power: [1, 2.2, 4.8, 10.5], speed: [1, 1.08, 1.16, 1.25], cost: [1, 2, 4], max: 4 },
  wall: { every: 5, check: 6 },   // ticks between two wall segments · ticks between two burn checks
  // The same enemy is hit again by the same unit only after this pause (one pass = one hit).
  ramPause: 0.3,
  collectRadius: 46,
  chargedFactor: 2,     // runner ★★★★: the first hit after a bounce
  pierce: 2,            // gunner ★★★★: enemies a shot passes through
  cutWidth: 4,          // half width of the weaver thread
  // New bouncers never start on a flat path: |sin| and |cos| of the start angle stay above this value.
  minSlope: 0.3,
  shotLife: 0.6,
  // Orbits: a drag sets the radius of the circle between these values (field px).
  orbitRange: [80, 330],

  enemies: {
    runner: { name: 'Läufer', hp: 8, speed: 30, r: 14, hit: 5, light: 1, lightChance: 1 },
    brute: { name: 'Brocken', hp: 48, speed: 19, r: 27, hit: 14, light: 4, lightChance: 1, late: 0.3 },
    swarm: { name: 'Schwarm', hp: 2, speed: 24, r: 8, hit: 2, light: 1, lightChance: 0.3 },
    // Teiler: breaks into two halves that walk on.
    divider: { name: 'Teiler', hp: 16, speed: 22, r: 19, hit: 6, light: 1, lightChance: 1, split: 'half', splitGap: 14 },
    half: { name: 'Hälfte', hp: 6, speed: 34, r: 11, hit: 2, light: 1, lightChance: 0.5 },
    // Schildträger: blows from the front lose most of their force (blow against its walking direction).
    shield: { name: 'Schildträger', hp: 18, speed: 22, r: 18, hit: 8, light: 2, lightChance: 1, shield: 0.8, front: -0.25, late: 0.3 },
    // Springer: leaps over walls of light and mirror walls (nothing on the ground stops it).
    jumper: { name: 'Springer', hp: 7, speed: 38, r: 13, hit: 5, light: 1, lightChance: 1, leap: true },
    // Löscher: puts out every wall of light in its reach.
    eraser: { name: 'Löscher', hp: 22, speed: 20, r: 21, hit: 5, light: 3, lightChance: 1, erase: 95, late: 0.25 },
    // Störer: units in its reach lose most of their speed.
    jammer: { name: 'Störer', hp: 20, speed: 20, r: 19, hit: 5, light: 3, lightChance: 1, jam: 130, late: 0.25 },
    // Dieb: walks to lying light, takes up to `bag` pieces and flees to the frame. Its loot falls when it dies.
    thief: { name: 'Dieb', hp: 14, speed: 62, r: 14, hit: 2, light: 1, lightChance: 1, bag: 4, late: 0.45 },
    // Elite: large and slow; its light always falls (it is not part of the wave budget).
    elite: { name: 'Elite', rose: true, hp: 110, speed: 16, r: 35, hit: 22, light: 9, lightChance: 1, bonus: true, late: 0.4 },
    // Boss of wave 10: charges from frame to frame, calls a swarm at every stop.
    ram: { name: 'Rammbock', boss: true, rose: true, hp: 260, speed: 0, charge: 250, r: 50, hit: 4, light: 20, lightChance: 1,
      wait: 1.6, miss: 230, missStep: 70, call: 'swarm', callCount: 6 },
    // Boss of wave 20: a core of its own. It circles the core and spirals in; its satellites take most of every blow;
    // at each quarter of its life the frame closes in by one step and the satellites return.
    anticore: { name: 'Gegen-Kern', boss: true, rose: true, hp: 1300, speed: 0, r: 48, hit: 60, light: 30, lightChance: 1,
      hold: 330, sink: 2.7, turn: 0.16, sats: 3, satRing: 62, satTurn: 1.5, guarded: 0.3, stages: 3,
      callEvery: 5, call: ['runner', 'swarm', 'half'], callCount: 6 },
    sat: { name: 'Trabant', rose: true, hp: 30, speed: 34, r: 13, hit: 5, light: 0, lightChance: 0 },
  },
  // Picture of the enemies (v0.15): far ones are quiet lines (`dim`), they burn fully inside `near` px of the core.
  // Tough kinds (life ≥ `lifeFrom`) show what is left as an arc once hit. Flock members are small points joined into
  // one shape (no line across a gap of `flockGap` px). A boss shows its life along the bottom (`bossBar` px long).
  // Under the core number (top `hudY` px, `hudW` px either side of the middle) enemies are faint.
  look: { dim: 0.42, far: 560, near: 240, lifeFrom: 40, flockDot: 0.7, flockGap: 120, bossBar: 520, bossBarY: 26, hudY: 96, hudW: 150, hudDim: 0.35 },
  shrink: 55,           // Gegen-Kern: every stage moves the frame in by this much on all four sides
  jamShare: 0.45,       // units in reach of a Störer keep this share of their speed
  // A swarm arrives as one flock: `size` members on a ring of radius `spread`, walking side by side (one shape).
  flock: { size: 6, spread: 26 },
  // Enemies enter between these shares of an edge; on the top edge they keep out of the gap under the core number.
  entry: [0.14, 0.86], hudGap: [0.32, 0.68],
  // v0.15: few enemies with meaning instead of a field full of outlines: each one is `tough` times tougher per wave.
  tough: 0.008,
  hpGrowth: 0.1,       // enemy life grows by this share per wave after wave 1 …
  hpGrowth2: 0.034,     // … plus this share times the square of the waves passed
  speedGrowth: 0.009,   // enemies walk faster by this share per wave after wave 1
  bossGrowth: 0.5,      // bosses use this share of the growth (their life is set by hand)
  slowShare: 0.5,       // pulsar IV: enemies walk at this share of their speed …
  slowTime: 2,          // … for this many seconds

  // One row per wave: spawn window in seconds, edges (N E S W), enemies by type.
  waveTable: [
    // hp / rush / hit: the first waves bring more enemies that are weaker and faster and hurt the core less
    // (there is something to hit from second 3, and a beginner survives his first mistakes).
    { win: 9, edges: 'WE', mix: { runner: 12 }, hp: 0.6, rush: 1.5, hit: 0.5 },
    { win: 11, edges: 'NS', mix: { runner: 12, swarm: 12 }, hp: 0.65, rush: 1.35, hit: 0.5 },
    { win: 13, edges: 'NEW', mix: { runner: 12, swarm: 18 }, hp: 0.7, rush: 1.2, hit: 0.75 },
    { win: 15, edges: 'WE', mix: { runner: 14, brute: 3 }, hp: 0.75 },
    { win: 16, edges: 'NSW', mix: { runner: 12, swarm: 24, brute: 2 }, hp: 0.75 },
    { win: 18, edges: 'NEW', mix: { runner: 16, divider: 5 }, hp: 0.8 },
    { win: 19, edges: 'ESW', mix: { runner: 10, swarm: 24, brute: 3, jumper: 4 } },
    { win: 20, edges: 'NESW', mix: { runner: 14, shield: 5, brute: 3, thief: 1 } },
    { win: 22, edges: 'NESW', mix: { runner: 12, swarm: 24, divider: 5, brute: 3, jammer: 2 } },
    { win: 24, edges: 'NESW', mix: { ram: 1, runner: 6 } },
    { win: 24, edges: 'NS', mix: { runner: 12, shield: 6, brute: 4, eraser: 2, thief: 2 } },
    { win: 25, edges: 'NESW', mix: { runner: 12, swarm: 30, divider: 6, jumper: 5, elite: 1 } },
    { win: 26, edges: 'WE', mix: { runner: 14, brute: 7, shield: 7, jammer: 3 } },
    { win: 27, edges: 'NESW', mix: { runner: 14, swarm: 36, divider: 8, brute: 4, eraser: 3, thief: 2 } },
    { win: 28, edges: 'NESW', mix: { runner: 16, shield: 10, brute: 8, jumper: 8, elite: 1 } },
    { win: 30, edges: 'NESW', mix: { runner: 16, swarm: 42, divider: 10, shield: 8, jammer: 3 } },
    { win: 31, edges: 'NESW', mix: { runner: 18, brute: 10, shield: 9, eraser: 4, thief: 2, elite: 1 } },
    { win: 32, edges: 'NESW', mix: { runner: 18, swarm: 48, divider: 10, brute: 8, jumper: 10, jammer: 3 } },
    { win: 34, edges: 'NESW', mix: { runner: 20, swarm: 36, shield: 12, divider: 10, brute: 10, eraser: 3, elite: 2 } },
    { win: 36, edges: 'NESW', mix: { anticore: 1, runner: 8, swarm: 12, shield: 4 } },
  ],

  economy: {
    // Light is scarce: a wave never drops more than base + perWave × wave (drops get rarer in big waves).
    budget: { base: 9, perWave: 2.4 },
    sweepShare: 0.5,     // the core pulls in the light that is left after a wave, at this share
    interestPer: 10,     // +1 light per this much saved light …
    interestCap: 5,      // … up to this many per wave
    sellShare: 0.5,
    inflation: 0.06,     // prices rise by this share per wave
  },
  shop: { offers: 4, rerollBase: 2, rerollStep: 1, moduleShare: 0.35 },

  // Boosts ("Verstärkungen"): twelve, one plain effect each. fx = effect deltas (sim/mods.js); `@path` keys count
  // for units on that kind of path. once = the player can own it only once · from = first wave it can be offered.
  modules: {
    force: { name: 'Wucht', price: 16, fx: { 'dmg@bounce': 0.25 }, text: 'Abpraller treffen 25 % härter.' },
    spring: { name: 'Federn', price: 14, fx: { 'speed@bounce': 0.2 }, text: 'Abpraller fliegen 20 % schneller.' },
    shock: { name: 'Prallwelle', price: 22, fx: { bounceShock: 6 }, text: 'Jeder Abprall sendet eine Schockwelle.' },
    glow: { name: 'Glut', price: 14, fx: { burn: 0.4 }, text: 'Lichtwände brennen 40 % stärker.' },
    swing: { name: 'Schwung', price: 14, fx: { 'speed@orbit': 0.3 }, text: 'Kreisende Einheiten 30 % schneller.' },
    hollow: { name: 'Hohlspitze', price: 16, fx: { shot: 0.3 }, text: 'Schüsse treffen 30 % härter.' },
    rapid: { name: 'Schnellfeuer', price: 16, fx: { rate: 0.25 }, text: 'Alle feuern 25 % öfter.' },
    plate: { name: 'Panzer', price: 14, once: true, fx: { coreHp: 15 }, text: 'Der Kern hält 15 mehr aus.' },
    guard: { name: 'Schild', price: 24, fx: { shield: 2 }, text: 'Kern blockt 2 Treffer je Welle.' },
    thorns: { name: 'Dornen', price: 20, fx: { thorns: 12 }, text: 'Treffer am Kern schlagen zurück.' },
    magnet: { name: 'Magnet', price: 12, fx: { collect: 0.6 }, text: 'Sammelt Licht 60 % weiter.' },
    lastlight: { name: 'Letztes Licht', price: 40, once: true, from: 8, fx: { revive: 1 }, text: 'Einmal fällt der Kern nicht.' },
  },
  bounce: { shockRadius: 70 },
  core: { r: 38, hp: 100, thornsRadius: 150, reviveShare: 0.25, reviveBlast: 80, reviveRadius: 320 },

  // Collected light is experience. Level n costs base + step × n; every level gives one free point for the tree.
  level: { base: 20, step: 14 },
  // The tree of a run: three branches of four nodes. A node opens when the one above it is taken; one point each.
  // Every node is one sentence with one number (fx = effect delta, sim/mods.js).
  tree: {
    kraft: { name: 'Kraft', nodes: [
      { id: 'schaden', fx: { 'dmg.all': 0.1 }, text: '+10 % Schaden' },
      { id: 'takt', fx: { rate: 0.15 }, text: '+15 % Feuerrate' },
      { id: 'glut', fx: { burn: 0.3 }, text: 'Lichtwände +30 % Brand' },
      { id: 'wucht', fx: { 'dmg.all': 0.15 }, text: '+15 % Schaden' },
    ] },
    tempo: { name: 'Tempo', nodes: [
      { id: 'tempo', fx: { 'speed.all': 0.1 }, text: '+10 % Tempo' },
      { id: 'sog', fx: { collect: 0.5 }, text: 'Sammelt Licht 50 % weiter' },
      { id: 'lenken', fx: { focusRate: 0.5 }, text: 'Lenken lädt 50 % schneller' },
      { id: 'puls', fx: { pulseRate: 0.3 }, text: 'Kern-Puls lädt 30 % schneller' },
    ] },
    kern: { name: 'Kern', nodes: [
      { id: 'huelle', fx: { coreHp: 15 }, text: 'Kern hält 15 mehr aus' },
      { id: 'sold', fx: { waveLight: 2 }, text: '+2 Licht nach jeder Welle' },
      { id: 'zins', fx: { interestCap: 5 }, text: 'Zinsen bis 10 statt 5' },
      { id: 'schild', fx: { shield: 1 }, text: 'Kern blockt 1 Treffer je Welle' },
    ] },
  },
  // Units may start in the upper part of the field only: the workshop dock covers the rest.
  homeArea: { top: 0.06, bottom: 0.6, side: 0.04 },

  // Six cores (like characters): a strong advantage, a clear drawback. Two are free; `need` names the feat that opens one.
  // `start` = units of a new run (default: one start unit) · `ban` = types the shop never offers · `bias` = types it offers more often.
  // fx = effect deltas (sim/mods.js). `@path` keys count for units on that kind of path (bounce, orbit, line, eight).
  cores: {
    prisma: { name: 'Prisma', plus: 'Ausgewogen.', minus: 'Kein Nachteil.', fx: {} },
    magnet: { name: 'Magnet', plus: 'Doppelte Sammel-Weite.', minus: '−15 % Schaden.', fx: { collect: 1, 'dmg.all': -0.15 } },
    pendel: { name: 'Pendel', need: 'boss', plus: 'Zwei Pendler zum Start, +60 % Tempo.', minus: 'Alle anderen: −15 % Schaden.',
      start: ['shuttle', 'shuttle'], bias: { shuttle: 4 },
      fx: { 'speed@line': 0.6, 'dmg@bounce': -0.15, 'dmg@orbit': -0.15, 'dmg@eight': -0.15 } },
    bank: { name: 'Bankhaus', need: 'rich', plus: 'Mehr Zinsen: 1 je 7 Licht, bis 10.', minus: 'Nur 4 Plätze.', slots: 4, fx: { interestCap: 5, interestPer: 3 } },
    spiegel: { name: 'Spiegel', need: 'win', plus: 'Abpraller +30 % Schaden.', minus: 'Kein Orbiter, kein Pulsar.', ban: ['orbiter', 'pulsar'], swap: 'gunner', fx: { 'dmg@bounce': 0.3 } },
    glut: { name: 'Glutkern', need: 'danger', plus: 'Der Kern schießt selbst.', minus: 'Der Kern hält nur halb so viel aus.', fx: { coreHp: -50, coreGun: 1 } },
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
      { name: 'Teurer', text: 'Der Shop ist 15 % teurer.' },
      { name: 'Eile', text: 'Gegner sind 12 % schneller.' },
      { name: 'Zähigkeit', text: 'Gegner halten 35 % mehr aus.' },
      { name: 'Doppelspitze', text: 'Welle 10 und 20 bringen einen zweiten Boss.' },
    ],
    eliteFrom: 6, price: 0.15, speed: 0.12, hp: 0.35,
  },
  // Endless (after a win): the last five waves repeat with more enemies; every fifth wave brings a boss.
  endless: { rows: 5, more: 0.15, bossEvery: 5, winAdd: 2, winMax: 70 },
  // Picture: device pixel ratios the canvas may use, best first. When a wave runs slower than `slow` ms per frame
  // for `frames` frames in a row, the canvas steps down once (60 FPS goes before sharpness).
  render: { sharp: [2, 1.5, 1], slow: 21, frames: 90,
    // Soft glow of the field: trails, walls and units drawn once more into a buffer of 1/`glowRes` size, laid over
    // with 'lighter' (alpha `glow`), and a second time `mirror` px lower as their reflection in the glass (`mirrorAlpha`).
    glowRes: 4, glow: 0.7, mirror: 12, mirrorAlpha: 0.14 },
  // Steering: three charges at the core. One steer costs one; kills and time fill them again.
  focus: { max: 3, perSecond: 0.16, perKill: 0.02 },
  // Steer (in a wave): touch near a unit and drag. While the finger holds, time runs at `slow` (it eases in by `ease` per
  // tick, and lets go by itself after `hold` seconds). Letting go sets the new course and gives a push: `time` seconds of
  // `speed` × pace and `dmg` × damage. `catch` = how far from a unit a finger still takes it (screen px, the nearest unit
  // wins), `min` = shortest drag that counts (screen px).
  flick: { slow: 0.15, ease: 0.3, hold: 4, time: 1.2, speed: 1.6, dmg: 2.5, catch: 140, min: 22 },
  // Core pulse: a tap on the core throws back and hurts every enemy within `radius`. Damage grows with the wave.
  pulse: { radius: 240, dmg: 12, growth: 0.15, push: 170, pushTime: 0.25, cooldown: 20 },
  // Aiming in the workshop: bounces the path preview shows, reach of a finger (screen px).
  aim: { bounces: 3, catch: 140 },
  // First run ever: one thing at a time. A part opens with the wave named here.
  intro: { shop: 2, mods: 3, tree: 4 },
  menuRuns: 3,          // the title shows cores and danger after the first win or this many runs
  // End screen: every edge has this many sections that remember the damage that came through them.
  leakParts: 3,
  advice: {
    runner: 'Läufer kommen in Reihen: Leg eine Bahn quer davor.',
    swarm: 'Schwärme brauchen Fläche: Spurleger oder Pulsar.',
    brute: 'Brocken halten viel aus: Lenk eine starke Einheit hinein.',
    divider: 'Teiler zerfallen: Halte den Kern-Puls bereit.',
    half: 'Teiler zerfallen: Halte den Kern-Puls bereit.',
    shield: 'Schildträger halten vorn: Triff sie von hinten.',
    jumper: 'Springer überspringen Lichtwände: Ein Orbiter fängt sie.',
    eraser: 'Löscher löschen Lichtwände: Lenk eine Einheit auf sie.',
    jammer: 'Störer bremsen Einheiten: Triff sie aus der Ferne.',
    thief: 'Diebe sind schnell: Sammle Licht früh ein.',
    elite: 'Die Elite ist zäh: Spar den Kern-Puls für sie.',
    ram: 'Der Rammbock zeigt seine Bahn: Weich ihm aus.',
    anticore: 'Der Gegen-Kern hat Trabanten: Triff zuerst sie.',
    sat: 'Der Gegen-Kern hat Trabanten: Triff zuerst sie.',
  },
  // Guided first run: one short sentence at the thing itself. The player makes every gesture once.
  guide: {
    aim: 'Zieh an der Einheit: Du zielst.',
    go: 'Starte die Welle.',
    flick: 'Zieh an der Einheit: Du lenkst.',
    pulse: 'Tippe auf den Kern.',
    shop: 'Kauf eine zweite Einheit.',
    tree: 'Ein Punkt für den Baum.',
  },
  // Title screen: a quiet show match behind the title.
  finale: { won: 1.4, lost: 1.6 }, // seconds of the end scene before the end sheet (a tap skips it)
  demo: { units: ['runner', 'orbiter', 'gunner', 'runner'], wave: 4 },
  save: { slug: 'ricochet-grid' },
  // Weight of a blow (fx.js, only the picture – the sim never waits). A blow is heavy when it takes `share` of the
  // life of an enemy whose kind has at least `hp` life (CONFIG.enemies). Heavy: the picture stands still `stop` s (boss: `bossStop`, boss falls:
  // `bossDown`), at most once per `stopGap` s; a number splinter at most every `numGap` s. Jolt: px and seconds.
  feel: { share: 0.3, hp: 40, stop: 0.04, bossStop: 0.055, bossDown: 0.09, stopGap: 0.5, numGap: 0.22,
    jolt: { coreHit: [6, 0.12], bossDown: [6, 0.16], corePulse: [3, 0.1] }, warn: 1 },
  // Sound (sound.js): everything is made with Web Audio, nothing is loaded. `voices` = sounds at once (all kinds);
  // each tone: `gain` (0–1 before the master), `max` = its voices at once, `gap` = seconds between two of it,
  // `prio` = steals the oldest voice when all are busy. `notes`: [delay s, wave, from Hz, to Hz, attack s, decay s, share].
  // 'noise' as wave = filtered noise (from/to = filter Hz). Many of a kind in a short time: gain / sqrt(rate).
  sound: {
    master: 0.7, voices: 14, rate: 0.25, slowCut: 900,
    scale: [587.3, 659.3, 740, 880, 987.8, 1174.7], // D major pentatonic: one note per unit slot
    drone: { notes: [73.4, 110.2], cut: 320, base: 0.012, swell: 0.035 },
    hold: { f: 293.7, cut: 700, gain: 0.035 },
    tones: {
      // rel: from/to are factors of the unit's note in `scale`.
      bounce: { gain: 0.07, max: 4, gap: 0.03, rel: true, notes: [[0, 'sine', 1, 1, 0.002, 0.09, 1], [0, 'sine', 2.76, 2.76, 0.001, 0.035, 0.35]] },
      hit: { gain: 0.03, max: 3, gap: 0.02, notes: [[0, 'triangle', 2400, 1700, 0.001, 0.028, 1]] },
      kill: { gain: 0.055, max: 4, gap: 0.035, notes: [[0, 'sine', 1318.5, 1318.5, 0.002, 0.16, 1], [0, 'sine', 1975.5, 1975.5, 0.002, 0.09, 0.4]] },
      big: { gain: 0.16, max: 2, gap: 0.12, notes: [[0, 'sine', 160, 70, 0.003, 0.18, 1], [0, 'noise', 2200, 400, 0.002, 0.06, 0.25]] },
      block: { gain: 0.035, max: 2, gap: 0.05, notes: [[0, 'triangle', 520, 440, 0.002, 0.045, 1]] },
      coreHit: { gain: 0.32, max: 2, gap: 0.09, prio: true, notes: [[0, 'sine', 92, 46, 0.004, 0.34, 1], [0, 'noise', 600, 120, 0.003, 0.12, 0.3]] },
      corePulse: { gain: 0.24, max: 1, gap: 0.2, prio: true, notes: [[0, 'sine', 120, 55, 0.006, 0.42, 1], [0, 'noise', 2600, 260, 0.01, 0.32, 0.35]] },
      flick: { gain: 0.08, max: 2, gap: 0.06, prio: true, notes: [[0, 'triangle', 420, 1260, 0.004, 0.12, 1], [0.012, 'sine', 1680, 1680, 0.002, 0.08, 0.3]] },
      buy: { gain: 0.08, max: 2, gap: 0.05, prio: true, notes: [[0, 'sine', 880, 880, 0.003, 0.16, 1], [0.065, 'sine', 1318.5, 1318.5, 0.003, 0.22, 0.9]] },
      star: { gain: 0.075, max: 1, gap: 0.2, prio: true, notes: [[0, 'triangle', 587.3, 587.3, 0.004, 0.28, 1], [0.07, 'triangle', 740, 740, 0.004, 0.28, 1], [0.14, 'triangle', 880, 880, 0.004, 0.3, 1], [0.21, 'sine', 1174.7, 1174.7, 0.004, 0.5, 1.1]] },
      waveStart: { gain: 0.07, max: 1, gap: 0.5, prio: true, notes: [[0, 'sine', 220, 220, 0.25, 0.6, 1], [0.08, 'sine', 330, 330, 0.25, 0.6, 0.7], [0.35, 'sine', 1760, 1760, 0.002, 0.25, 0.25]] },
      bossWarn: { gain: 0.2, max: 1, gap: 0.8, prio: true, notes: [[0, 'triangle', 73.4, 73.4, 0.05, 0.3, 1], [0.45, 'triangle', 73.4, 69.3, 0.05, 0.45, 1]] },
      bossDown: { gain: 0.3, max: 1, gap: 0.3, prio: true, notes: [[0, 'sine', 70, 32, 0.004, 0.65, 1], [0.09, 'sine', 1174.7, 1174.7, 0.004, 0.9, 0.22], [0.09, 'sine', 1760, 1760, 0.004, 0.7, 0.16]] },
      won: { gain: 0.09, max: 1, gap: 1, prio: true, notes: [[0, 'triangle', 293.7, 293.7, 0.006, 1.1, 1], [0.12, 'triangle', 370, 370, 0.006, 1.1, 1], [0.24, 'triangle', 440, 440, 0.006, 1.1, 1], [0.36, 'sine', 587.3, 587.3, 0.006, 1.4, 1], [0.48, 'sine', 880, 880, 0.006, 1.4, 0.7]] },
      lost: { gain: 0.09, max: 1, gap: 1, prio: true, notes: [[0, 'triangle', 440, 440, 0.006, 0.8, 1], [0.16, 'triangle', 349.2, 349.2, 0.006, 0.8, 1], [0.32, 'triangle', 293.7, 293.7, 0.006, 0.9, 1], [0.5, 'sine', 220, 207.7, 0.01, 1.4, 1]] },
    },
  },
  // Haptics (haptics.js): vibration pattern in ms per kind, at most one every `gap` s.
  haptics: { gap: 0.06, kinds: { flick: 8, big: 10, coreHit: 22, corePulse: 14, bossWarn: [20, 60, 20], bossDown: [30, 40, 50], star: [10, 30, 10], lost: 60 } },
};
