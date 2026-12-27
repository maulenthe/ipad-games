// All tunable values. Levels unlock ideas one by one: network (1–2), money (3–4), airport building (5–6).
export const GAME = { slug: 'hub-tycoon', version: '0.99.0' };

export const SAVE_VERSION = 36;

export const CONFIG = {
  sim: { tickRate: 30 },
  save: { autosaveSeconds: 5 },
  map: { lon0: 10, lat0: 50, kmPerDegLat: 110.6, w: 1676, h: 1088 }, // w, h: size of the painting (assets/atlas.webp at half size)

  // One symbol = one traveller. A hall holds `hall` travellers; every one above lets the red ring run.
  airport: {
    hall: 10,
    group: 5, // travellers stand in groups of five, so a glance counts them
    ringSeconds: 22, // a full hall that nobody helps overflows after this time
    drainSeconds: 11, // a relieved airport cools down twice as fast
    rushAt: 0.7, // share of the hall that counts as "fills up" (occasion for the player, colour in the picture)
  },
  // Level stars: how close the network came to overflowing (highest ring of the whole level).
  stars: { three: 0.3, two: 0.6 },

  planes: {
    // step: every aircraft bought (of any type) makes this type dearer by this amount – a whole number, so the game can say it.
    prop: { seats: 6, kmPerSec: 140, ground: 1.4, price: 40, step: 18, costPerKm: 0.0022 },
    jet: { seats: 8, kmPerSec: 280, ground: 1.8, price: 70, step: 32, costPerKm: 0.0045 }, // twice the propeller: the card says so
    jumbo: { seats: 16, kmPerSec: 165, ground: 3, price: 95, step: 43, costPerKm: 0.0062 },
  },
  takeoffGap: 0.22, // share of the flight before the next aircraft on the same route may take off
  hangarStart: 0.8, // seconds until an aircraft from the hangar stands ready

  // Money in thousand euros (level 3+). The game sets the ticket: a base plus the distance.
  // Every landing books a whole number, so the till, the price tags and the profit of a route always add up.
  money: { ticketBase: 0.5, ticketPerKm: 0.0011 },

  // Airport building (level 5+): counts only for this one airport. Every step built makes the next one dearer.
  build: {
    terminal: { price: 45, step: 11, hall: 6, max: 2 },
    runway: { price: 45, step: 11, ground: 0.5, max: 1 },
  },

  weekSeconds: 45,
  lastStretch: 0.1, // with this share of the goal (or less) still missing, a weekend brings no reward: the choice would change nothing
  perks: {
    prop: { planes: ['prop'] },
    prop2: { planes: ['prop', 'prop'] },
    jet: { planes: ['jet'] },
    jumbo: { planes: ['jumbo'] },
    hall: { hall: 4 },
    crew: { ground: 0.5 },
    cash: { cash: 60 },
  },

  // at: where the city lies on the painting; lon/lat give the distances.
  cities: {
    LON: { at: [538, 405], lon: -0.13, lat: 51.5, shape: 'circle' },
    PAR: { at: [580, 490], lon: 2.35, lat: 48.86, shape: 'square' },
    BER: { at: [875, 395], lon: 13.4, lat: 52.52, shape: 'triangle' },
    AMS: { at: [668, 390], lon: 4.9, lat: 52.37, shape: 'diamond' },
    MUC: { at: [840, 520], lon: 11.58, lat: 48.14, shape: 'semicircle' },
    CPH: { at: [868, 315], lon: 12.57, lat: 55.68, shape: 'cross' },
    WAW: { at: [1055, 420], lon: 21.01, lat: 52.23, shape: 'pentagon' },
    DUB: { at: [390, 315], lon: -6.26, lat: 53.35, shape: 'star' },
    ZRH: { at: [740, 550], lon: 8.54, lat: 47.37, shape: 'cross' },
    VIE: { at: [955, 545], lon: 16.37, lat: 48.21, shape: 'diamond' },
    ROM: { at: [840, 735], lon: 12.5, lat: 41.9, shape: 'star' },
    BCN: { at: [518, 728], lon: 2.17, lat: 41.39, shape: 'circle' },
    MAD: { at: [335, 775], lon: -3.7, lat: 40.42, shape: 'diamond' },
    LIS: { at: [186, 825], lon: -9.14, lat: 38.72, shape: 'triangle' },
    ATH: { at: [1150, 888], lon: 23.73, lat: 37.98, shape: 'cross' },
    IST: { at: [1305, 755], lon: 28.98, lat: 41.01, shape: 'square' },
  },

  /**
   * Levels in career order. The ids are the ones of the old career, so earned stars stay.
   * cities: [id, second it opens, travellers per minute at that moment]
   * growth: demand grows by this share per minute. rush: a crowd every n seconds (from second `rushFrom`).
   * weekends: one pair per weekend; the last pair repeats.
   */
  // The guided first flight: short, and nobody can lose it. A fourth value is a crowd that waits when the city opens.
  intro: {
    id: 'intro', goal: 60, safe: 0.85, week: 32, seed: 11,
    cities: [['BER', 0, 10, 3], ['PAR', 0, 10, 3], ['MUC', 15, 10], ['LON', 44, 9, 11]],
    planes: ['prop', 'prop'], maxRoutes: 6, growth: 0.3, rush: 0,
    weekends: [['jet', 'prop2'], ['prop', 'hall']],
  },
  levels: [
    {
      id: 'scenario', goal: 260,
      cities: [['BER', 0, 11], ['PAR', 0, 11], ['MUC', 15, 10], ['LON', 34, 9], ['AMS', 112, 9]],
      planes: ['prop', 'prop'], maxRoutes: 6, growth: 0.7, rush: 0,
      weekends: [['prop', 'hall'], ['jet', 'prop2'], ['jumbo', 'jet'], ['crew', 'prop']],
    },
    {
      id: 'network', goal: 360,
      cities: [['LON', 0, 9], ['PAR', 0, 9], ['BER', 0, 9], ['AMS', 18, 8], ['CPH', 70, 8], ['WAW', 120, 8], ['DUB', 175, 7]],
      planes: ['prop', 'prop', 'prop'], maxRoutes: 8, growth: 0.7, rush: 24, rushFrom: 30, rushSize: 7,
      weekends: [['prop2', 'jet'], ['hall', 'jet'], ['jumbo', 'prop2'], ['crew', 'jet'], ['hall', 'jumbo']],
    },
    {
      id: 'alpine', goal: 390, money: 45,
      cities: [['ZRH', 0, 9], ['PAR', 0, 9], ['VIE', 0, 9], ['ROM', 25, 8], ['BER', 65, 8], ['BCN', 115, 8], ['WAW', 170, 7]],
      planes: ['prop', 'prop', 'prop'], shop: ['prop', 'jet'], maxRoutes: 8, growth: 0.6, rush: 26, rushFrom: 35, rushSize: 7,
      weekends: [['cash', 'hall'], ['crew', 'cash'], ['hall', 'prop'], ['cash', 'hall']],
    },
    {
      id: 'transatlantic', goal: 420, money: 60,
      cities: [['ROM', 0, 9], ['BCN', 0, 9], ['MUC', 0, 9], ['MAD', 25, 8], ['ATH', 65, 8], ['IST', 115, 8], ['LIS', 170, 7]],
      planes: ['prop', 'prop', 'jet'], shop: ['prop', 'jet', 'jumbo'], maxRoutes: 8, growth: 0.65, rush: 25, rushFrom: 30, rushSize: 8,
      weekends: [['cash', 'hall'], ['jet', 'crew'], ['hall', 'cash'], ['cash', 'jet']],
    },
    {
      id: 'hub', goal: 430, money: 70, build: true,
      cities: [['MUC', 0, 9], ['LON', 0, 8], ['ROM', 0, 8], ['WAW', 25, 8], ['CPH', 65, 8], ['MAD', 115, 8], ['IST', 170, 7]],
      planes: ['prop', 'prop', 'jet'], shop: ['prop', 'jet'], maxRoutes: 8, growth: 0.75, rush: 24, rushFrom: 30, rushSize: 9,
      weekends: [['cash', 'jet'], ['prop2', 'cash'], ['cash', 'jet'], ['jumbo', 'cash']],
    },
    {
      id: 'europe', goal: 480, money: 80, build: true,
      cities: [['ZRH', 0, 9], ['PAR', 0, 9], ['ROM', 0, 9], ['BCN', 25, 8], ['VIE', 60, 8], ['LIS', 105, 8], ['WAW', 150, 8]],
      planes: ['prop', 'prop', 'jet'], shop: ['prop', 'jet', 'jumbo'], maxRoutes: 8, growth: 0.9, rush: 22, rushFrom: 30, rushSize: 9,
      weekends: [['cash', 'jet'], ['jumbo', 'cash'], ['cash', 'prop2'], ['jet', 'cash']],
    },
  ],
  rush: { warnSeconds: 5, perSecond: 2 },

  // The guided first flight says one sentence at a time. hold: the clock waits for the player. time: seconds the sentence stands.
  // mark: what the finger or the ring points at. After `nudge` seconds without the move the step shows itself again, bolder.
  guide: {
    nudge: 8,
    parkFrom: 3, // a free aircraft is only urged onto a route where at least this many wait: with fewer it would fly empty
    steps: {
      route: { mark: 'drag', hold: true }, // the first sentence says what the travellers want and what to do
      fly: { mark: 'plane' },
      goal: { mark: 'goal', time: 5 },
      shape: { mark: 'crowd', time: 6 },
      city: { mark: 'drag' },
      park: { mark: 'hangar' },
      empty: { mark: 'move' },
      close: { mark: 'route', time: 8 },
      full: { mark: 'ring', hold: true, time: 5 }, // what the red number means, before the ring is spoken of
      ring: { mark: 'move' },
      lose: { mark: 'ring', hold: true, time: 5 }, // the clock holds: the rule is read before a star is lost
      stars: { mark: 'stars', hold: true, time: 5 },
      win: { mark: 'goal', time: 6 },
    },
    order: ['route', 'fly', 'goal', 'shape', 'city', 'park', 'empty', 'close', 'full', 'lose', 'stars', 'ring', 'win'],
  },
  // Said once, the first time it matters. time: seconds the sentence stands; without it the tip waits for the move (at most `tipWait`).
  tips: {
    danger: { mark: 'ring', time: 7 },
    empty: { mark: 'move' },
    ring: { mark: 'move' },
    cash: { mark: 'cash', time: 8 },
    jumbo: { mark: 'shop', time: 8 },
    close: { mark: 'route', time: 8 }, // said once: a route without an aircraft can be closed – never urged
    buyFor: { mark: 'shop' }, // a route without an aircraft, and the till pays for one
    build: { mark: 'tap' },
    buy: { mark: 'shop' },
    broke: { mark: 'cash', time: 8 },
    profit: { mark: 'profit', time: 8 },
  },
  tipWait: 24,

  // hudBar: height of the bars at the top and the bottom with their gap; no airport and no ring stands under them.
  ui: { cityHitPx: 46, citySnapPx: 58, planeHitPx: 34, routeHitPx: 34, toastMs: 3200, hudBar: 96, hudSide: 110, maxScale: 1.75 },
};
