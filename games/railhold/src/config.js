// All numbers of Railhold. World units = CSS px at 1180 x 660 (iPad Safari with tab bar).
export const CONFIG = {
  version: '0.1.0',
  slug: 'railhold',
  tickRate: 30,
  world: { w: 1180, h: 660 },
  dragSpeed: 0.3, // time runs at 30 % while a finger draws a line

  // Wares: shape and colour always go together (ART.md rule 2).
  wares: {
    bolt: { shape: 'circle', color: '#E9A820', dark: '#A86F0C' },
    shell: { shape: 'square', color: '#D9482B', dark: '#8F2A17' },
  },

  gate: { x: 590, y: 340, r: 46, hp: 20 },
  depots: [
    { ware: 'bolt', x: 90, y: 340, at: 0 },
    { ware: 'shell', x: 1090, y: 330, at: 8 * 60 },
  ],

  // Roads of the enemy, from the edge of the map to the gate.
  roads: {
    nw: [[250, -40], [262, 60], [300, 150], [400, 200], [490, 250], [560, 310]],
    ne: [[1225, 120], [1090, 135], [960, 150], [830, 185], [730, 250], [625, 315]],
    se: [[1225, 560], [1090, 548], [960, 530], [850, 480], [740, 410], [628, 362]],
    sw: [[230, 700], [262, 610], [330, 545], [430, 500], [500, 430], [560, 370]],
  },
  // Building sites, all beside a road. The game opens them one by one.
  sites: [
    { x: 340, y: 270, roads: ['nw'] }, { x: 470, y: 140, roads: ['nw'] }, { x: 180, y: 150, roads: ['nw'] },
    { x: 360, y: 430, roads: ['sw'] }, { x: 500, y: 560, roads: ['sw'] }, { x: 200, y: 500, roads: ['sw'] },
    { x: 760, y: 130, roads: ['ne'] }, { x: 850, y: 270, roads: ['ne'] }, { x: 1000, y: 230, roads: ['ne'] },
    { x: 740, y: 520, roads: ['se'] }, { x: 850, y: 390, roads: ['se'] }, { x: 1010, y: 440, roads: ['se'] },
    { x: 610, y: 190, roads: ['nw', 'ne'] }, { x: 610, y: 500, roads: ['sw', 'se'] },
    { x: 920, y: 90, roads: ['ne'] }, { x: 890, y: 560, roads: ['se'] }, { x: 330, y: 100, roads: ['nw'] },
    { x: 730, y: 330, roads: ['ne', 'se'] }, { x: 460, y: 320, roads: ['nw', 'sw'] }, { x: 300, y: 500, roads: ['sw'] },
  ],
  towers: {
    first: [0, 3], // sites of the guided start
    second: 14, // s after the first line
    every: 48, // s between new sites
    from: 44,
    bolt: { range: 150, damage: 9, rate: 2.6, stock: 30 },
    shell: { range: 175, damage: 22, rate: 1, stock: 12, splash: 48, flight: 0.7 },
    warn: 0.42, // share of stock where the tower calls for goods
    up: { damage: 1.6, range: 1.12, stock: 1.5 }, // per level
    maxLevel: 3,
  },

  line: { start: 3, max: 6, minStops: 2 },
  train: { speed: 105, cargo: 11, wagon: 14, maxWagons: 3, maxTrains: 4, dwell: 0.35, load: 0.7, start: 2.5 },

  enemies: {
    runner: { hp: 12, speed: 34, hurt: 1, r: 9 },
    swarm: { hp: 9, speed: 44, hurt: 1, r: 7 },
    brute: { hp: 60, speed: 22, hurt: 3, r: 17, armor: 2 },
  },
  maxEnemies: 160,

  waves: { first: 38, every: 50, count: 17, scouts: 3, hpGrow: 0.12, startCount: 3, countGrow: 1, main: 0.6, side: 0.38 },
  reward: { every: 120, kinds: ['line', 'train', 'wagon', 'up'] },
};
