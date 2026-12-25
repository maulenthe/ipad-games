// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.

export const CONFIG = {
  version: '0.16.0',
  tickRate: 60,

  field: { w: 1200, h: 840, cell: 40 },
  slots: 6,
  waves: 20,
  start: { light: 0, unit: 'runner', offers: ['orbiter', 'force', 'gunner', 'heart'] }, // offers = the first shop

  // Pools (fixed size, nothing is allocated during a wave).
  pool: { enemies: 320, shards: 300, shots: 160, walls: 300, bolts: 160, marks: 48 },

  // The core is the player. `grip` / `stop` = share of the speed change made per tick when the finger pulls / lets go
  // (0.5 = nine tenths of full speed after 4 ticks). `r` = drawn size, `hitR` = what enemies have to touch (smaller, fair).
  core: { r: 22, hitR: 15, hp: 100, speed: 300, grip: 0.5, stop: 0.6, safe: 0.7,
    collect: 95, pull: 520, pullGrow: 1500, take: 26,       // light within `collect` flies to the core
    shove: 150, shovePush: 90, shoveTime: 0.2 },            // a hit throws enemies within `shove` back
  // Floating stick (screen px): it appears under the finger. Below `dead` nothing moves, at `full` the core runs at full
  // speed; a finger further out drags the stick along, so turning round answers at once.
  stick: { dead: 5, full: 44, max: 58, near: 90 },

  units: {
    // path: 'bounce' = flies straight, turns towards the core at the frame · 'orbit' = circles the core ·
    //       'follow' = stays beside the core · 'lunge' = out to the nearest enemy and back · 'eight' = figure of eight
    //       around the core · 'drift' = trails slowly behind the core. Text: at most four words.
    runner: { name: 'Läufer', path: 'bounce', price: 10, r: 24, reach: 34, speed: 640, ram: 11, knock: 16,
      text: 'Prallt ab und rammt.', special: 'Nach Abprall doppelt hart.' },
    orbiter: { name: 'Orbiter', path: 'orbit', price: 12, r: 22, reach: 30, speed: 330, orbit: 88, ram: 13, knock: 22,
      text: 'Kreist um dich.', special: 'Ein Zwilling kreist gegenüber.' },
    gunner: { name: 'Schütze', path: 'follow', price: 13, r: 20, reach: 0, speed: 0, ram: 0,
      range: 380, fireEvery: 0.45, shot: 12, shotSpeed: 760, side: [-46, -40], ease: 0.13,
      text: 'Schießt auf Gegner.', special: 'Schüsse durchdringen zwei Gegner.' },
    shuttle: { name: 'Pendler', path: 'lunge', price: 13, r: 22, reach: 30, speed: 720, ram: 8, knock: 20, out: 300, seek: 420,
      text: 'Stößt zu, kehrt zurück.', special: 'Seine Bahn brennt.', burn: 6, wallLife: 1.2 },
    tracer: { name: 'Spurleger', path: 'bounce', price: 13, r: 22, reach: 0, speed: 380, ram: 0,
      burn: 16, wallLife: 3.2,
      text: 'Zieht eine brennende Spur.', special: 'Die Spur bleibt länger.' },
    pulsar: { name: 'Pulsar', path: 'orbit', price: 14, r: 22, reach: 0, speed: 200, orbit: 125, ram: 0,
      pulse: 15, pulseRadius: 145, pulseEvery: 1.1,
      text: 'Sendet Schockwellen.', special: 'Schockwellen bremsen Gegner.' },
    weaver: { name: 'Weber', path: 'eight', price: 14, r: 22, reach: 0, speed: 420, ram: 0,
      cut: 12, eightW: 210, eightH: 130,
      text: 'Sein Faden schneidet.', special: 'Ein zweiter Faden.' },
    anchor: { name: 'Anker', path: 'drift', price: 12, r: 22, reach: 0, speed: 160, ram: 0,
      field: 165, slow: [0.35, 0.45, 0.55, 0.65], fieldBurn: 6,
      text: 'Bremst Gegner im Kreis.', special: 'Der Kreis brennt.' },
  },
  // At the frame a bouncer turns from its mirrored course towards the core: `turn` = share of the way, `miss` = it aims
  // this far beside the core (left and right in turn), so its lines cross around the player and never lie on each other.
  bounce: { turn: 0.8, miss: 60 },
  // Stars: buying a unit the player owns makes it one star stronger (★ → ★★★★). Factors per star 1–4;
  // `cost` = price factor of the next star.
  tier: { power: [1, 2, 3.8, 7], speed: [1, 1.08, 1.16, 1.25], cost: [1, 1.8, 3.2], max: 4 },
  wall: { every: 5, check: 6 },   // ticks between two wall segments · ticks between two burn checks
  ramPause: 0.3,        // the same enemy is hit again by the same unit only after this pause (one pass = one hit)
  chargedFactor: 2,     // runner ★★★★: the first hit after a bounce
  pierce: 2,            // gunner ★★★★: enemies a shot passes through
  cutWidth: 4,          // half width of the weaver thread
  shotLife: 0.6,
  slowShare: 0.5,       // pulsar ★★★★: enemies walk at this share of their speed …
  slowTime: 1.2,        // … for this many seconds

  // Enemies hunt the core. `ai` says how: 'hunt' walks at you · 'charge' stops, shows its lane, dashes ·
  // 'shoot' keeps its distance and throws slow bolts · bosses have their own.
  enemies: {
    runner: { name: 'Jäger', ai: 'hunt', hp: 7, speed: 112, r: 16, hit: 9, light: 1, lightChance: 1 },
    swarm: { name: 'Schwarm', ai: 'hunt', hp: 3, speed: 142, r: 9, hit: 5, light: 1, lightChance: 0.35, group: 6 },
    brute: { name: 'Brocken', ai: 'hunt', hp: 52, speed: 68, r: 29, hit: 18, light: 4, lightChance: 1, late: 0.15 },
    divider: { name: 'Teiler', ai: 'hunt', hp: 20, speed: 96, r: 20, hit: 10, light: 1, lightChance: 1, split: 'half', splitGap: 16 },
    half: { name: 'Hälfte', ai: 'hunt', hp: 7, speed: 136, r: 12, hit: 6, light: 1, lightChance: 0.5 },
    charger: { name: 'Stürmer', ai: 'charge', hp: 20, speed: 96, r: 18, hit: 13, light: 2, lightChance: 1,
      from: 310, aim: 0.7, dash: 660, dashTime: 0.55, rest: 1 },
    shooter: { name: 'Werfer', ai: 'shoot', hp: 15, speed: 84, r: 17, hit: 8, light: 2, lightChance: 1,
      keep: [230, 350], every: 2.5, wind: 0.5, bolt: 9 },
    elite: { name: 'Elite', ai: 'hunt', rose: true, hp: 190, speed: 80, r: 36, hit: 24, light: 12, lightChance: 1, bonus: true, late: 0.12,
      every: 3.2, wind: 0.5, bolt: 10, ring: 8 },
    // Boss of wave 10: shows its lane, charges from frame to frame, calls a swarm; below half its life it also throws a ring.
    ram: { name: 'Rammbock', ai: 'ram', boss: true, rose: true, hp: 900, speed: 0, charge: 640, r: 52, hit: 26, light: 30, lightChance: 1,
      wait: 1.15, lock: 0.45, call: 'swarm', callCount: 5, bolt: 10, ring: 10 },
    // Boss of wave 20: walks at the player, throws a turning spiral, calls help; at each quarter lost the frame closes in.
    anticore: { name: 'Gegen-Kern', ai: 'anticore', boss: true, rose: true, hp: 6500, speed: 62, r: 46, hit: 30, light: 40, lightChance: 1,
      every: 0.34, spin: 0.42, arms: 2, bolt: 11, stages: 3, callEvery: 6, call: ['runner', 'swarm', 'charger'], callCount: [5, 8, 2] },
  },
  bolt: { speed: 165, r: 7, life: 7 },
  mark: { time: 0.85, clear: 250, edge: 0.45, group: 3 }, // arrival: a sign stands on the field this long, never within `clear` of the core
  apart: 0.5,           // enemies that overlap push each other apart by this share per tick
  look: { dim: 0.78, far: 620, near: 260, lifeFrom: 40, bossBar: 520, bossBarY: 26 }, // far enemies are quieter lines
  shrink: 55,           // Gegen-Kern: every stage moves the frame in by this much on all four sides
  hpGrowth: 0.17,       // enemy life grows by this share per wave after wave 1 …
  hpGrowth2: 0.04,     // … plus this share times the square of the waves passed
  speedGrowth: 0.008,   // enemies walk faster by this share per wave after wave 1
  hitGrowth: 0.04,      // … and hit harder
  mixed: 0.3,           // every enemy walks up to this share faster or slower than its kind: a pack stretches
  bossGrowth: 0,        // the life of a boss is set by hand

  // One row per wave: `len` = seconds, `mix` = enemies by type. The wave ends with its time (or with its boss).
  // `hp` / `hit` = share of the life and of the damage at the core (the first waves forgive a beginner).
  waveTable: [
    { len: 20, mix: { runner: 21 }, hp: 0.8, hit: 0.45 },
    { len: 20, mix: { runner: 30, swarm: 18 }, hp: 0.9, hit: 0.7 },
    { len: 22, mix: { runner: 42, swarm: 18, charger: 3 }, hit: 0.7 },
    { len: 24, mix: { runner: 51, brute: 4, charger: 3 }, hit: 0.85 },
    { len: 26, mix: { runner: 48, swarm: 42, shooter: 5 } },
    { len: 28, mix: { runner: 72, shooter: 6, brute: 6, charger: 3 } },
    { len: 30, mix: { runner: 51, swarm: 72, charger: 7 } },
    { len: 32, mix: { runner: 84, shooter: 9, brute: 8 }, hp: 1.15 },
    { len: 34, mix: { runner: 72, divider: 14, charger: 7, swarm: 30 }, hp: 1.25 },
    { len: 45, mix: { ram: 1, runner: 54 } },
    { len: 32, mix: { runner: 84, shooter: 9, swarm: 42 } },
    { len: 34, mix: { elite: 1, runner: 72, charger: 8, divider: 10 } },
    { len: 36, mix: { runner: 66, brute: 14, shooter: 10 } },
    { len: 38, mix: { swarm: 96, charger: 10, divider: 15 } },
    { len: 40, mix: { elite: 1, runner: 93, shooter: 11, brute: 10 } },
    { len: 42, mix: { divider: 24, swarm: 84, charger: 11 } },
    { len: 44, mix: { elite: 1, runner: 84, brute: 16, shooter: 9 } },
    { len: 46, mix: { runner: 105, swarm: 54, charger: 12, shooter: 11 } },
    { len: 48, mix: { elite: 2, runner: 60, divider: 14, brute: 12, charger: 6 } },
    { len: 60, mix: { anticore: 1, runner: 39, swarm: 30 } },
  ],
  arrive: 0.86,         // the last enemy arrives at this share of the wave

  economy: {
    budget: { base: 17, perWave: 2.8 },  // a wave drops about base + perWave × wave light (an elite and bosses add theirs)
    fade: 9, blink: 2.5,                 // light lies this long and blinks before it goes out – what still lies at the end is yours
    interestPer: 10, interestCap: 5,     // +1 light per this much saved light, up to this many per wave
    sellShare: 0.5,
    inflation: 0.055,                    // prices rise by this share per wave
  },
  shop: { offers: 4, rerollBase: 2, rerollStep: 1, itemShare: 0.5 },

  // The six values of the player (order of the list in the shop). fx keys of items and cores add up here.
  values: {
    hp: { name: 'Leben', base: 100 }, dmg: { name: 'Schaden', pct: true }, speed: { name: 'Einheiten-Tempo', pct: true },
    move: { name: 'Lauftempo', pct: true }, collect: { name: 'Sammelradius', pct: true }, armor: { name: 'Rüstung', base: 0 },
  },
  // Items: one or two plain values each. Those with a drawback give more. Armour takes its number off every hit.
  items: {
    force: { name: 'Wucht', price: 14, fx: { dmg: 0.15 } },
    heart: { name: 'Herz', price: 10, fx: { hp: 10 } },
    spring: { name: 'Federn', price: 12, fx: { speed: 0.1 } },
    boots: { name: 'Sohlen', price: 10, fx: { move: 0.08 } },
    magnet: { name: 'Magnet', price: 8, fx: { collect: 0.25 } },
    plate: { name: 'Panzer', price: 13, fx: { armor: 1 } },
    glass: { name: 'Glas', price: 17, fx: { dmg: 0.3, hp: -15 } },
    lead: { name: 'Blei', price: 19, fx: { armor: 3, move: -0.08 } },
    giant: { name: 'Riese', price: 19, fx: { hp: 30, move: -0.05 } },
    rush: { name: 'Rausch', price: 18, fx: { speed: 0.22, armor: -1 } },
    sprint: { name: 'Sprint', price: 15, fx: { move: 0.18, dmg: -0.05 } },
    lens: { name: 'Linse', price: 15, fx: { collect: 0.4, dmg: 0.08 } },
  },

  // Six cores (like characters): a strong advantage, a clear drawback. Two are free; `need` names the feat that opens one.
  // `start` = units of a new run (two of a kind = ★★) · `ban` = types the shop never offers · `bias` = types it offers more often.
  // fx = the six values, `dmg@path` / `speed@path` for units on that kind of path.
  cores: {
    prisma: { name: 'Prisma', plus: 'Ausgewogen.', minus: 'Kein Nachteil.', fx: {} },
    magnet: { name: 'Magnet', plus: 'Doppelter Sammelradius.', minus: '−15 % Schaden.', fx: { collect: 1, dmg: -0.15 } },
    pendel: { name: 'Pendel', need: 'boss', plus: 'Beginnt mit Pendler ★★.', minus: 'Alle anderen: −15 % Schaden.',
      start: ['shuttle', 'shuttle'], bias: { shuttle: 3 }, fx: { 'dmg@bounce': -0.15, 'dmg@orbit': -0.15, 'dmg@eight': -0.15, 'dmg@follow': -0.15 } },
    bank: { name: 'Bankhaus', need: 'rich', plus: 'Mehr Zinsen: 1 je 6 Licht, bis 10.', minus: 'Nur 4 Plätze.', slots: 4, fx: { interestCap: 5, interestPer: 4 } },
    spiegel: { name: 'Spiegel', need: 'win', plus: 'Läufer und Spurleger: +10 % Schaden.', minus: 'Kein Orbiter, kein Pulsar.', ban: ['orbiter', 'pulsar'], swap: 'gunner', fx: { 'dmg@bounce': 0.1 } },
    glut: { name: 'Glutkern', need: 'danger', plus: 'Du schießt selbst.', minus: 'Nur 60 Leben.', fx: { hp: -40, coreGun: 1 } },
  },
  feats: {
    boss: { text: 'Überstehe Welle 10', wave: 10 },
    rich: { text: 'Sammle 300 Licht in einer Partie', light: 300 },
    win: { text: 'Gewinne eine Partie' },
    danger: { text: 'Gewinne auf Gefahr 1' },
  },
  coreGun: { range: 280, every: 0.7, shot: 5, speed: 720, growth: 0.12 }, // Glutkern; the shot grows with the wave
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
  endless: { rows: 5, more: 0.15, bossEvery: 5 },
  // Picture: device pixel ratios the canvas may use, best first. When a wave runs slower than `slow` ms per frame
  // for `frames` frames in a row, the canvas steps down once (60 FPS goes before sharpness).
  render: { sharp: [2, 1.5, 1], slow: 21, frames: 90,
    // Soft glow of the field: trails, walls and units drawn once more into a buffer of 1/`glowRes` size, laid over
    // with 'lighter' (alpha `glow`), and a second time `mirror` px lower as their reflection in the glass (`mirrorAlpha`).
    glowRes: 4, glow: 0.7, mirror: 12, mirrorAlpha: 0.14 },
  menuRuns: 3,          // the title shows cores and danger after the first win or this many runs
  // End screen: one sentence against the enemy that did the most damage.
  advice: {
    runner: 'Lauf Bögen, nie in die Ecke.',
    swarm: 'Ein Orbiter hält den Schwarm ab.',
    brute: 'Er ist langsam: Halte Abstand.',
    divider: 'Er zerfällt: Bleib nach dem Treffer weg.',
    half: 'Er zerfällt: Bleib nach dem Treffer weg.',
    charger: 'Er zeigt seine Bahn: Geh zur Seite.',
    shooter: 'Seine Kugeln sind langsam: Lauf quer.',
    elite: 'Sie wirft Kugeln im Kreis: Geh durch die Lücke.',
    ram: 'Er zeigt seine Bahn: Geh zur Seite.',
    anticore: 'Lauf mit der Spirale mit.',
  },
  // Guided first run: one short sentence at the thing itself.
  guide: { move: 'Leg den Finger auf und zieh.', light: 'Sammle das Licht.', shop: 'Tippe auf eine Karte.' },
  finale: { won: 1.4, lost: 1.6 }, // seconds of the end scene before the end sheet (a tap skips it)
  demo: { units: ['runner', 'orbiter', 'gunner', 'tracer'], wave: 3 }, // title: a quiet show match behind the name
  save: { slug: 'ricochet-grid' },
  // Weight of a blow (fx.js, only the picture – the sim never waits). A blow is heavy when it takes `share` of the
  // life of an enemy whose kind has at least `hp` life: its number jumps out, at most one every `numGap` s. The picture
  // never stops while the player steers – only when a boss falls (`bossDown` s). Jolt: px and seconds.
  feel: { share: 0.3, hp: 40, bossDown: 0.09, numGap: 0.22, jolt: { coreHit: [6, 0.14], bossDown: [6, 0.16] }, warn: 1, tick: 5 },
  // Sound (sound.js): everything is made with Web Audio, nothing is loaded. `voices` = sounds at once (all kinds);
  // each tone: `gain` (0–1 before the master), `max` = its voices at once, `gap` = seconds between two of it,
  // `prio` = steals the oldest voice when all are busy. `notes`: [delay s, wave, from Hz, to Hz, attack s, decay s, share].
  // 'noise' as wave = filtered noise (from/to = filter Hz). Many of a kind in a short time: gain / sqrt(rate).
  sound: {
    master: 0.7, voices: 14, rate: 0.25,
    scale: [587.3, 659.3, 740, 880, 987.8, 1174.7], // D major pentatonic: one note per unit slot
    drone: { notes: [73.4, 110.2], cut: 320, base: 0.012, swell: 0.035 },
    tones: {
      // rel: from/to are factors of the unit's note in `scale`.
      bounce: { gain: 0.07, max: 4, gap: 0.03, rel: true, notes: [[0, 'sine', 1, 1, 0.002, 0.09, 1], [0, 'sine', 2.76, 2.76, 0.001, 0.035, 0.35]] },
      hit: { gain: 0.03, max: 3, gap: 0.02, notes: [[0, 'triangle', 2400, 1700, 0.001, 0.028, 1]] },
      kill: { gain: 0.055, max: 4, gap: 0.035, notes: [[0, 'sine', 1318.5, 1318.5, 0.002, 0.16, 1], [0, 'sine', 1975.5, 1975.5, 0.002, 0.09, 0.4]] },
      big: { gain: 0.16, max: 2, gap: 0.12, notes: [[0, 'sine', 160, 70, 0.003, 0.18, 1], [0, 'noise', 2200, 400, 0.002, 0.06, 0.25]] },
      block: { gain: 0.035, max: 2, gap: 0.05, notes: [[0, 'triangle', 520, 440, 0.002, 0.045, 1]] },
      coreHit: { gain: 0.32, max: 2, gap: 0.09, prio: true, notes: [[0, 'sine', 92, 46, 0.004, 0.34, 1], [0, 'noise', 600, 120, 0.003, 0.12, 0.3]] },
      // Light picked up in a row climbs the scale (sound.js counts the row); the last seconds of a wave tick.
      collect: { gain: 0.05, max: 3, gap: 0.045, rel: true, notes: [[0, 'sine', 2, 2, 0.002, 0.08, 1]] },
      tick: { gain: 0.06, max: 1, gap: 0.5, prio: true, notes: [[0, 'triangle', 880, 880, 0.002, 0.07, 1]] },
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
  haptics: { gap: 0.06, kinds: { big: 10, coreHit: 22, bossWarn: [20, 60, 20], bossDown: [30, 40, 50], star: [10, 30, 10], lost: 60 } },
};
