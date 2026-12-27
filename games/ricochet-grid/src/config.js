// Ricochet Grid – every balance value and the version live here (CLAUDE.md: no magic numbers in code).
// No words for the player in here: every text lives in texts.js and takes its numbers from this file.
// Distances are field pixels (the field is 1200 × 840), speeds are pixels per second, times are seconds.
// `field.top` = the band of the numbers (Leben, Uhr, Licht) at the upper edge. The field ends at its lower edge for
// everything: enemies, signs of an arrival, bolts, light and the player's units (they bounce there). The lines the
// game says stand inside the band – nothing hides behind the display.

export const CONFIG = {
  version: '0.99.0',
  tickRate: 60,

  field: { w: 1200, h: 840, cell: 40, top: 84 },
  slots: 6,
  waves: 20,
  start: { light: 0, unit: 'runner', offers: ['orbiter', 'force', 'gunner', 'heart'] }, // offers = the first shop

  // Pools (fixed size, nothing is allocated during a wave).
  pool: { enemies: 320, shards: 300, shots: 160, walls: 300, bolts: 160, marks: 48 },

  // The core is the player. `grip` / `stop` = share of the speed change made per tick when the finger pulls / lets go
  // (0.5 = nine tenths of full speed after 4 ticks). `r` = drawn size, `hitR` = what enemies have to touch (smaller, fair).
  core: { r: 22, hitR: 15, edge: 36, top: 120, speed: 300, grip: 0.5, stop: 0.6, safe: 0.7, // `edge` = it stays this far inside the frame (its ring of life fits); `top` = and this far below the upper edge: its ring of life ends under the band (`field.top`)
    collect: 95, pull: 520, pullGrow: 1500, take: 26,       // light within `collect` flies to the core
    shove: 150, shovePush: 90, shoveTime: 0.2 },            // a hit throws enemies within `shove` back
  // Floating stick (screen px): it appears under the finger. Below `dead` nothing moves, at `full` the core runs at full
  // speed; a finger further out drags the stick along, so turning round answers at once.
  stick: { dead: 5, full: 44, max: 58, near: 90 },

  units: {
    // path: 'bounce' = flies straight, turns towards the core at the frame · 'orbit' = circles the core ·
    //       'follow' = stays beside the core · 'lunge' = out to the nearest enemy and back · 'eight' = figure of eight
    //       around the core · 'drift' = trails slowly behind the core.
    runner: { path: 'bounce', price: 10, r: 24, reach: 34, speed: 640, ram: 11, knock: 16 },
    orbiter: { path: 'orbit', price: 12, r: 22, reach: 30, speed: 330, orbit: 88, ram: 13, knock: 22 },
    gunner: { path: 'follow', price: 13, r: 20, reach: 0, speed: 0, ram: 0,
      range: 380, fireEvery: 0.45, shot: 12, shotSpeed: 760, side: [-46, -40], ease: 0.13 },
    shuttle: { path: 'lunge', price: 13, r: 22, reach: 30, speed: 720, ram: 8, knock: 20, out: 300, seek: 420, burn: 6, wallLife: 1.2 },
    tracer: { path: 'bounce', price: 13, r: 22, reach: 0, speed: 380, ram: 0, burn: 16, wallLife: 3.2 },
    pulsar: { path: 'orbit', price: 14, r: 22, reach: 0, speed: 200, orbit: 125, ram: 0, pulse: 15, pulseRadius: 145, pulseEvery: 1.1 },
    weaver: { path: 'eight', price: 14, r: 22, reach: 0, speed: 420, ram: 0, cut: 12, eightW: 210, eightH: 130 },
    anchor: { path: 'drift', price: 12, r: 22, reach: 0, speed: 160, ram: 0, field: 165, slow: [0.35, 0.45, 0.55, 0.65], fieldBurn: 6 },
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
    runner: { ai: 'hunt', hp: 7, speed: 112, r: 16, hit: 9, light: 1, lightChance: 1 },
    swarm: { ai: 'hunt', hp: 3, speed: 142, r: 9, hit: 5, light: 1, lightChance: 0.35, group: 6 },
    brute: { ai: 'hunt', hp: 52, speed: 68, r: 29, hit: 18, light: 4, lightChance: 1, late: 0.15 },
    divider: { ai: 'hunt', hp: 20, speed: 96, r: 20, hit: 10, light: 1, lightChance: 1, split: 'half', splitGap: 16 },
    half: { ai: 'hunt', hp: 7, speed: 136, r: 12, hit: 6, light: 1, lightChance: 0.5 },
    charger: { ai: 'charge', hp: 20, speed: 96, r: 18, hit: 13, light: 2, lightChance: 1,
      from: 310, aim: 0.7, dash: 660, dashTime: 0.55, rest: 1 },
    shooter: { ai: 'shoot', hp: 15, speed: 84, r: 17, hit: 8, light: 2, lightChance: 1,
      keep: [230, 350], every: 2.5, wind: 0.5, bolt: 9 },
    elite: { ai: 'hunt', rose: true, hp: 190, speed: 80, r: 36, hit: 24, light: 12, lightChance: 1, bonus: true, late: 0.12,
      every: 3.2, wind: 0.5, bolt: 10, ring: 8 },
    // Boss of wave 10: shows its lane, charges from frame to frame, calls a swarm; below half its life it also throws a ring.
    ram: { ai: 'ram', boss: true, rose: true, hp: 900, speed: 0, charge: 640, r: 52, hit: 26, light: 30, lightChance: 1,
      wait: 1.15, lock: 0.45, call: 'swarm', callCount: 5, bolt: 10, ring: 10 },
    // Boss of wave 20: walks at the player, throws a turning spiral, calls help; at each quarter lost the frame closes in.
    anticore: { ai: 'anticore', boss: true, rose: true, hp: 6500, speed: 62, r: 46, hit: 30, light: 40, lightChance: 1,
      every: 0.34, spin: 0.42, arms: 2, bolt: 11, stages: 3, callEvery: 6, call: ['runner', 'swarm', 'charger'], callCount: [5, 8, 2] },
  },
  bolt: { speed: 165, r: 7, life: 7 },
  mark: { time: 0.85, clear: 250, edge: 0.45, group: 3, ring: 1.9 }, // arrival: a sign stands on the field this long, never within `clear` of the core; its ring closes from `ring` times its size
  apart: 0.5,           // enemies that overlap push each other apart by this share per tick
  look: { dim: 0.78, far: 620, near: 260, lifeFrom: 40, worth: 3 }, // far enemies are quieter lines · light worth `worth` or more shows its number
  shrink: 55,           // Gegen-Kern: every stage moves the frame in by this much on all four sides
  hpGrowth: 0.21,       // enemy life grows by this share per wave after wave 1 … (0.17 until v0.19: the field now ends under the band, bouncers meet more)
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
    fade: 9, blink: 2.5,                 // light lies this long; in its last `blink` seconds it shrinks – what still lies at the end is yours
    interestPer: 10, interestCap: 5,     // +1 light per this much saved light, up to this many per wave
    sellShare: 0.5,
    inflation: 0.055,                    // prices rise by this share per wave
  },
  shop: { offers: 4, rerollBase: 2, rerollStep: 1, itemShare: 0.5 },

  // The six values of the player (order of the list in the shop). fx keys of items and cores add up here.
  // `min` = the floor of the sum (sim/mods.js `value`): the sim and the list in the shop read the same number.
  values: {
    hp: { base: 100, min: 10 }, dmg: { pct: true, min: -0.9 }, speed: { pct: true, min: -0.8 },
    move: { pct: true, min: -0.6 }, collect: { pct: true, min: -0.7 }, armor: { base: 0, min: -99 },
  },
  // Items: one or two plain values each. Those with a drawback give more. Armour takes its number off every hit.
  items: {
    force: { price: 14, fx: { dmg: 0.15 } },
    heart: { price: 10, fx: { hp: 10 } },
    spring: { price: 12, fx: { speed: 0.1 } },
    boots: { price: 10, fx: { move: 0.08 } },
    magnet: { price: 8, fx: { collect: 0.25 } },
    plate: { price: 13, fx: { armor: 1 } },
    glass: { price: 17, fx: { dmg: 0.3, hp: -15 } },
    lead: { price: 19, fx: { armor: 3, move: -0.08 } },
    giant: { price: 19, fx: { hp: 30, move: -0.05 } },
    rush: { price: 18, fx: { speed: 0.22, armor: -1 } },
    sprint: { price: 15, fx: { move: 0.18, dmg: -0.05 } },
    lens: { price: 15, fx: { collect: 0.4, dmg: 0.08 } },
  },

  // Six cores (like characters): an advantage and a drawback (Prisma, the first one: a small advantage, no drawback).
  // Two are free; `need` names the feat that opens one. With the good bot every core wins 8–14 of 32 (balance.test.js).
  // `start` = units of a new run (two of a kind = ★★) · `ban` = types the shop never offers · `bias` = types it offers more often.
  // fx = the six values, `dmg@path` / `speed@path` for units on that kind of path.
  cores: {
    prisma: { fx: { hp: 15 } },
    magnet: { fx: { collect: 0.5, dmg: -0.2 } },
    pendel: { need: 'boss', start: ['shuttle', 'shuttle'], bias: { shuttle: 3 }, fx: { 'dmg@bounce': -0.35, 'dmg@orbit': -0.35, 'dmg@eight': -0.35, 'dmg@follow': -0.35 } },
    bank: { need: 'rich', slots: 4, fx: { interestCap: 5, interestPer: 4, dmg: -0.25 } },
    spiegel: { need: 'win', ban: ['orbiter', 'pulsar'], swap: 'gunner', fx: { 'dmg@bounce': 0.1, 'dmg@follow': -0.3, 'dmg@eight': -0.3, 'dmg@lunge': -0.3 } },
    glut: { need: 'danger', fx: { hp: -30, coreGun: 1 } },
  },
  feats: {
    boss: { wave: 10 },   // get through this wave
    rich: { light: 300 }, // gather this much light in one run
    win: {},              // win a run
    danger: { level: 1 }, // win at this danger level
  },
  coreGun: { range: 280, every: 0.7, shot: 5, speed: 720, growth: 0.12 }, // Glutkern; the shot grows with the wave
  // Danger levels 1–5: every level adds one rule to the ones below it. A level opens with a win one level lower (per core).
  danger: {
    levels: 5, // 1 more elites · 2 dearer shop · 3 faster enemies · 4 tougher enemies · 5 a second boss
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
  menuRuns: 3,          // the title shows cores and danger as soon as a core was won, or after this many runs
  // End screen (sim/advice.js): what to say after a lost run. `units` = with fewer units than this from wave `from` on
  // the advice is "buy units"; `spare` = with this much light unspent before the last wave (it grows like the prices: enough for a card) it is "spend your light".
  advice: { units: 3, from: 4, spare: 15 },
  // Guided first run (guide.js). The steps are data: `at` = phase it belongs to, `hold` = the wave stands still until
  // it is done, `time` = seconds it stays (a step without `time` waits for the player), `mark` = what it points at.
  // `nudge` = seconds without the wanted move before the step shows itself again, bolder.
  // The run itself forgives: wave 1 cannot be lost, its light does not go out and it pays at least `light` (enough for
  // the first card, so the first shop always teaches buying); hits cost `hit` of their damage through wave `until`.
  guide: {
    nudge: 8, ease: { hit: 0.7, until: 5, light: 15, more: 10, wait: 2.5, cross: 4, near: 320 }, // `near` = in the first wave signs stand at most this far from the core, where the runner's lines cross (its first hit comes sooner) · `more` = seconds the first wave lasts longer · `wait` = its first sign of an arrival comes this much later (time to learn the finger) · `cross` = and stands this long (the sentence about it is read while it is there)
    steps: [
      { id: 'goal', at: 'wave', hold: true, mark: 'core' },       // stays until the player says "Weiter" or touches the field
      { id: 'mate', at: 'wave', hold: true, mark: 'unit' },       // the unit is yours and fights alone: said before it flies
      { id: 'move', at: 'wave', hold: true, mark: 'finger' },     // until the finger pulls
      { id: 'stop', at: 'wave', time: 4, mark: '' },              // letting go stops the core
      { id: 'cross', at: 'wave', time: 6, mark: 'cross' },        // only while a sign of an arrival stands on the field (at most `time`)
      { id: 'dodge', at: 'wave', mark: 'foe' },                   // enemies are on the field
      { id: 'unit', at: 'wave', time: 4, mark: 'unit' },          // at the first kill: the unit fights by itself
      { id: 'light', at: 'wave', mark: 'light', need: 3 },
      { id: 'clock', at: 'wave', mark: 'clock' },
      { id: 'pick', at: 'shop', mark: 'card' },
      { id: 'buy', at: 'shop', mark: 'buy' },
      { id: 'star', at: 'shop', time: 6, mark: 'star' },          // a unit was bought: what its star means
      { id: 'go', at: 'shop', mark: 'go' },
      { id: 'life', at: 'wave', time: 4, mark: 'life' },
    ],
  },
  // One line the first time something shows up (kept in the lasting progress): every enemy kind when its wave starts,
  // and the things in `keys` (`start` = a line about the start of a wave is said in its first seconds or next time). `time` = seconds a line stays in a wave · `hold` = seconds a line of the shop stays at
  // least (then the next tap takes it away) · `max` = lines that may wait at once.
  tips: { time: 5, hold: 2, max: 4, start: 10, keys: ['refill', 'safe', 'hit', 'fade', 'dealt', 'star', 'prices', 'reroll', 'shrink'] },
  finale: { won: 1.4, lost: 1.6, boss: 1.3 }, // seconds of the end scene before the end sheet (a tap skips it) · `boss` = a boss fell: its name stands this long before the shop
  demo: { units: ['runner', 'orbiter', 'gunner', 'tracer'], wave: 3 }, // title: a quiet show match behind the name
  save: { slug: 'ricochet-grid' },
  // Weight of a blow (fx.js, only the picture – the sim never waits). A blow is heavy when it takes `share` of the
  // life of an enemy whose kind has at least `hp` life: its number jumps out, at most one every `numGap` s. The picture
  // never stops while the player steers – only when a boss falls (`bossDown` s). Jolt: px and seconds.
  burnFlash: 20,        // an enemy in a burning lane blinks white at most once in this many ticks: its colour stays readable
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
