// All numbers of Railhold. World units = CSS px at 1180 x 660 (iPad Safari with tab bar).
export const CONFIG = {
  version: '0.99.0',
  slug: 'railhold',
  tickRate: 30,
  world: { w: 1180, h: 660 },
  dragSpeed: 0.3, // time runs at 30 % while a finger draws a line or places a tower

  // Wares: shape and colour always go together (ART.md rule 2).
  wares: {
    bolt: { shape: 'circle', color: '#E9A820', dark: '#A86F0C' },
    shell: { shape: 'square', color: '#D9482B', dark: '#8F2A17' },
  },

  gate: { x: 590, y: 340, r: 46, hp: 20 },
  // The town has a goods station on both sides: goods leave here, gold comes home here.
  depots: {
    d0: { ware: 'bolt', x: 462, y: 337 },
    d1: { ware: 'shell', x: 718, y: 343 },
    d2: { ware: 'bolt', x: 1050, y: 350 }, // only through the special choice
  },
  shellAt: 7 * 60,

  // Roads of the enemy, from the edge of the map to the gate.
  roads: {
    nw: [[250, -40], [262, 60], [300, 150], [400, 200], [490, 250], [560, 310]],
    ne: [[1225, 120], [1090, 135], [960, 150], [830, 185], [730, 250], [625, 315]],
    se: [[1225, 560], [1090, 548], [960, 530], [850, 480], [740, 410], [628, 362]],
    sw: [[230, 700], [262, 610], [330, 545], [430, 500], [500, 430], [560, 370]],
  },

  // The ground decides where a tower may stand. Ellipses: x, y, rx, ry.
  hills: [
    { x: 392, y: 112, rx: 54, ry: 36 }, { x: 330, y: 440, rx: 54, ry: 36 },
    { x: 752, y: 128, rx: 54, ry: 36 }, { x: 930, y: 434, rx: 54, ry: 36 },
    { x: 604, y: 176, rx: 50, ry: 33, wood: true }, { x: 604, y: 474, rx: 50, ry: 33, wood: true }, // free after "clear"
  ],
  water: [{ x: 880, y: 316, rx: 74, ry: 40 }, { x: 104, y: 478, rx: 60, ry: 32 }],
  woods: [ // the first four belong to the painted valley, the others are drawn on it
    { x: 88, y: 112, rx: 60, ry: 52 }, { x: 40, y: 545, rx: 100, ry: 56 }, { x: 1048, y: 40, rx: 100, ry: 50 }, { x: 1130, y: 600, rx: 80, ry: 40 },
    { x: 604, y: 172, rx: 74, ry: 50, mid: true, art: true }, { x: 604, y: 470, rx: 74, ry: 48, mid: true, art: true },
    { x: 1096, y: 250, rx: 56, ry: 40, art: true }, { x: 160, y: 232, rx: 52, ry: 38, art: true },
  ],
  // `join` = a tower set this close to a track of its ware hangs on that line at once.
  site: { road: 34, tower: 62, depot: 76, yard: 74, gate: 98, x0: 44, x1: 1136, y0: 78, y1: 582, magnet: 34, join: 34 },

  // Yards: `every` s per sack, `value` gold per sack. The richest lie next to a road.
  yards: {
    mill: { x: 232, y: 330, every: 1.5, value: 1, hp: 30, open: true },
    saw: { x: 690, y: 548, every: 1.7, value: 1.6, hp: 30, open: true },
    mine: { x: 905, y: 212, every: 1.8, value: 2.6, hp: 30, open: true },
    gold: { x: 270, y: 522, every: 1.4, value: 4.5, hp: 30 }, // only through the special choice
  },
  yard: { stock: 14 },

  towers: {
    bolt: { range: 116, damage: 9, rate: 2.6, stock: 30, price: 50, hp: 30 },
    shell: { range: 140, damage: 22, rate: 1, stock: 12, splash: 48, flight: 0.7, price: 80, hp: 45 },
    hill: 1.35, // range on a hill
    near: 1.3, // shots per second next to the road (within `reach`)
    grow: 11, // every tower makes the next one dearer
    refund: 0.6,
    warn: 0.42, // share of stock where the tower calls for goods
    up: { damage: 1.6, range: 1.1, stock: 1.5, price: [80, 150] }, // per level
    maxLevel: 3,
  },

  line: { start: 2, max: 7, minStops: 2, price: 110, grow: 70 },
  train: { speed: 105, cargo: 12, wagon: 12, maxWagons: 3, maxTrains: 4, dwell: 0.35, load: 0.7, start: 2.5, price: 60, grow: 22 },
  wagon: { price: 40, grow: 14 },
  start: { gold: 74 },

  // `bite` = damage per second to towers and yards within `reach` of the road. `gold` = for each kill.
  reach: 66,
  enemies: {
    runner: { hp: 12, speed: 34, hurt: 1, r: 9, bite: 2.2, gold: 2 },
    swarm: { hp: 9, speed: 44, hurt: 1, r: 7, bite: 1.5, gold: 1 },
    brute: { hp: 60, speed: 22, hurt: 3, r: 17, armor: 2, bite: 7, gold: 5 },
  },
  maxEnemies: 200,
  // The mark of the next attack: `arrowAt` px along the road (clear of head and bar on every screen), `markOff` px beside it, so enemies do not walk over its number.
  arrowAt: 150, markOff: 38,

  waves: { first: 42, every: 54, count: 20, scouts: 3, hpGrow: 0.12, hpLate: 0.04, startCount: 3, countGrow: 1, main: 0.6, side: 0.38, pay: 60 },
  // The first game: an intro by doing. `mark` = what the finger or the ring points at, `time` = seconds for a step
  // that only shows something (the others wait for the player). The sentences are TEXT.guide in text.js.
  guide: {
    nudge: 8, // seconds without the asked move: the step shows itself again, bolder
    gate: 12, // the gate cannot fall below this while the intro runs
    gold: 30, // more gold at the start of the first game: the second tower is in reach with the first sacks from the mill
    ease: { hp: 0.8, until: 8 }, // enemies of the first attacks are weaker in the first game
    steps: [
      { id: 'goal', mark: 'gate', time: 5 }, { id: 'tower', mark: 'slot' }, { id: 'line', mark: 'depot' }, { id: 'fire', mark: 'tower' },
      { id: 'loot', mark: 'purse', time: 4 }, { id: 'foe', mark: 'mark', time: 6 },
      { id: 'mill', mark: 'yard' }, { id: 'gold', mark: 'purse' }, { id: 'buy', mark: 'slot' }, { id: 'link', mark: 'end' },
      { id: 'raid', mark: 'mine', time: 6 }, { id: 'end', mark: 'gate', time: 7 },
    ],
  },
  // One line when something new shows up, once per player. `time` = seconds on the screen.
  // `rich` = gold in the purse from which the upgrade of a tower is offered.
  // `news` = seconds for the line after a breach and for the gold of the last attack.
  tips: { time: 8, news: 6, rich: 300, order: ['raid', 'hungry', 'tough', 'up', 'rich', 'brute', 'roads', 'shell', 'swarm', 'three', 'last'] },
  // The special choice takes a tap once it was on the screen for `choiceWait` seconds with no finger down; after `choiceMax` seconds in any case (a lost finger must never lock it).
  choiceWait: 0.7, choiceMax: 3,

  // Every fifth attack: one of two things that change the valley.
  special: { every: 5, kinds: ['gold', 'marsh', 'clear', 'depot'] },
  depot2: { lines: 1, trains: 2, wagons: 0 },
  marsh: { road: 'se', x: 1010, y: 540, rx: 105, ry: 40, slow: 0.5 },
};
