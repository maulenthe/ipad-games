// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'hub-tycoon',
  title: 'Hub Tycoon',
  version: '0.3.0',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  time: {
    secondsPerDay: 2, // real seconds per game day at 1× (5 years ≈ 60 min)
    daysPerWeek: 7,
    weeksPerYear: 52,
    startYear: 2027,
  },
  // Map projection: equirectangular around lat0, world units = km.
  map: {
    lon0: 10,
    lat0: 50,
    kmPerDegLat: 110.6,
    extent: { lonMin: -12, lonMax: 36, latMin: 33.5, latMax: 66 },
  },
  camera: {
    minZoom: 0.18,
    maxZoom: 1.6,
    fitPadding: 90, // screen px around the start cities
    fitRight: 180, // keep room for the side panel next to the start cities
    hudTop: 64,
    hudBottom: 84,
  },
  save: {
    autosaveSeconds: 15,
  },
  economy: {
    startCash: 2_000_000,
    overheadPerWeek: 20_000, // HQ, staff – runs even without flights
    fareBase: 40, // € per passenger
    farePerKm: 0.16, // € per passenger-km
    routeOpenCost: 100_000,
    slotFeePerWeek: 5_000, // per route
    bankruptWeeks: 2, // consecutive week-ends with negative cash -> bankrupt
  },
  // Ticket price tiers per route: fare multiplier, demand multiplier, reputation per delivered passenger.
  pricing: {
    tiers: ['low', 'normal', 'premium'],
    low: { name: 'Günstig', fare: 0.75, demand: 1.35, rep: 1.6 },
    normal: { name: 'Normal', fare: 1, demand: 1, rep: 1 },
    premium: { name: 'Premium', fare: 1.4, demand: 0.65, rep: 0.5 },
  },
  report: {
    weeksPerMonth: 4, // the monthly report covers this many weeks
  },
  planes: {
    narrow: {
      name: 'Narrowbody',
      seats: 150,
      speed: 340, // km per game day
      price: 500_000,
      maintenancePerWeek: 10_000,
      fuelPerKm: 3, // € per flown km
      turnaroundDays: 0.75,
      range: 4000,
      resale: 0.6,
    },
  },
  demand: {
    // Passengers per week per direction between two connected cities:
    // base × weight(a) × weight(b) × (dist/1000)^-distExp × growth × reputation factor
    base: 18,
    sizeWeight: { 1: 1, 2: 2, 3: 3 },
    distExp: 0.4,
    minDistKm: 250,
    growthPerYear: 0.2,
    repFactorMin: 0.6, // demand multiplier at reputation 0
    repFactorMax: 1.4, // demand multiplier at reputation 100
    dailyNoise: 0.3, // ± share of random variation per day
    patienceDays: 10, // waiting passengers give up after this
  },
  airports: {
    capacity: { 1: 120, 2: 200, 3: 320 }, // terminal seats by city size
    overloadGraceDays: 3, // a full terminal may stay full this long before reputation suffers
    overloadRecoverPerDay: 0.25, // timer drains this fast once there is room again
  },
  reputation: {
    start: 50,
    max: 100,
    perDelivered: 0.002,
    perGaveUp: -0.03,
    perRejected: -0.01, // passenger turned away at a full terminal
    perOvercrowdedDay: -0.4, // per airport and day above capacity
    idleWeek: -5, // a week with no delivered passengers
    graceWeeks: 2, // no idle penalty in the first weeks
  },
  cities: {
    unlockEveryDays: 21,
    // size: 1 = S, 2 = M, 3 = L. Shape (+ hollow) is the city's symbol – passengers show their destination's symbol.
    list: [
      { id: 'LON', name: 'London', lon: -0.13, lat: 51.5, size: 3, shape: 'circle' },
      { id: 'PAR', name: 'Paris', lon: 2.35, lat: 48.86, size: 3, shape: 'square' },
      { id: 'BER', name: 'Berlin', lon: 13.4, lat: 52.52, size: 2, shape: 'triangle' },
      { id: 'MAD', name: 'Madrid', lon: -3.7, lat: 40.42, size: 2, shape: 'diamond' },
      { id: 'ROM', name: 'Rom', lon: 12.5, lat: 41.9, size: 2, shape: 'star' },
      { id: 'STO', name: 'Stockholm', lon: 18.07, lat: 59.33, size: 1, shape: 'pentagon' },
      // Unlocked over time, in this order:
      { id: 'AMS', name: 'Amsterdam', lon: 4.9, lat: 52.37, size: 2, shape: 'hexagon' },
      { id: 'VIE', name: 'Wien', lon: 16.37, lat: 48.21, size: 2, shape: 'cross' },
      { id: 'BCN', name: 'Barcelona', lon: 2.17, lat: 41.39, size: 2, shape: 'triangleDown' },
      { id: 'MUC', name: 'München', lon: 11.58, lat: 48.14, size: 2, shape: 'semicircle' },
      { id: 'IST', name: 'Istanbul', lon: 28.98, lat: 41.01, size: 3, shape: 'circle', hollow: true },
      { id: 'WAW', name: 'Warschau', lon: 21.01, lat: 52.23, size: 2, shape: 'square', hollow: true },
      { id: 'LIS', name: 'Lissabon', lon: -9.14, lat: 38.72, size: 1, shape: 'triangle', hollow: true },
      { id: 'ATH', name: 'Athen', lon: 23.73, lat: 37.98, size: 2, shape: 'diamond', hollow: true },
      { id: 'DUB', name: 'Dublin', lon: -6.26, lat: 53.35, size: 1, shape: 'star', hollow: true },
      { id: 'PRG', name: 'Prag', lon: 14.42, lat: 50.08, size: 1, shape: 'pentagon', hollow: true },
      { id: 'CPH', name: 'Kopenhagen', lon: 12.57, lat: 55.68, size: 1, shape: 'hexagon', hollow: true },
      { id: 'ZRH', name: 'Zürich', lon: 8.54, lat: 47.37, size: 1, shape: 'triangleDown', hollow: true },
    ],
    startCount: 6,
  },
  routeColorCount: 8, // route colours themselves live in theme.js
  ui: {
    airportHitPx: 34,
    routeHitPx: 22,
    paxPerIcon: 10,
    maxIconsPerAirport: 16,
  },
};
