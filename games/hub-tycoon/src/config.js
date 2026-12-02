// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'hub-tycoon',
  title: 'Hub Tycoon',
  version: '0.34.0',
};

const BERLIN_PARIS = {
  name: 'Berlin–Paris',
  cities: ['BER', 'PAR'],
  aircraft: 'turboprop',
  days: 42,
  secondsPerDay: 30, // six weeks take 21 minutes at 1×
  extraCities: 1,
  passengers: [250, 450, 750],
  valueTarget: 1_750_000,
  intro: 'Verbinde Berlin mit Paris. Setze den Turboprop aus deinem Hangar ein.',
  chapter: { title: 'Erster Linienflug', tools: 'Direktflüge und Turboprops', features: [] },
};

export const CONFIG = {
  earlyGame: {
    cities: ['BER', 'LON', 'PAR'],
    aircraft: 'turboprop',
    openingDays: 35,
    speedFactor: 0.65,
    demandFactor: 0.68,
    goalRingOffset: 11,
    goalDash: [4, 5],
  },
  scenario: BERLIN_PARIS,
  scenarioOpening: {
    minutes: 5,
    secondsPerMinute: 60,
    startDemand: 0.85,
    tutorialMinutes: { price: 1, passengers: 2, report: 4 },
  },
  scenarios: {
    scenario: BERLIN_PARIS,
    network: {
      name: 'Europanetz',
      cities: ['BER', 'LON', 'PAR'],
      aircraft: 'turboprop',
      days: 630,
      extraCities: 5,
      passengers: [40_000, 65_000, 85_000],
      valueTarget: 2_150_000,
      intro: 'Baue ein tragfähiges Netz aus Berlin, London und Paris. Weitere Städte kommen nach und nach dazu.',
      chapter: { title: 'Ein Netz für Europa', tools: 'Umsteigen und größere Flugzeuge', features: ['transfers', 'jets'] },
    },
    alpine: {
      name: 'Alpenkreuz',
      cities: ['BER', 'ZRH', 'VIE', 'ROM'],
      aircraft: 'turboprop',
      days: 721,
      legacyDays: 665, // preserve the deadline of games started before v0.16
      extraCities: 6,
      passengers: [48_000, 75_000, 100_000],
      valueTarget: 2_250_000,
      intro: 'Verbinde vier Städte rund um die Alpen. Erreiche höhere Sternziele als im Europanetz.',
      chapter: {
        title: 'Drehkreuz in den Alpen', tools: 'Flughafenausbau, Hub, Finanzen und Konkurrenz',
        features: ['transfers', 'jets', 'airports', 'finance'], financeMinute: 1,
      },
    },
    transatlantic: {
      name: 'Transatlantik',
      cities: ['LON', 'JFK'],
      days: 728,
      extraCities: 0,
      opening: false,
      passengers: [10_000, 16_000, 20_000],
      valueTarget: 2_150_000,
      passengerLabel: 'Atlantik-Passagiere',
      intro: 'Verbinde London mit New York. Kaufe oder lease einen Widebody für den ersten Flug über den Atlantik.',
      chapter: {
        title: 'Über den Atlantik', tools: 'Langstrecke mit Widebody, Kauf oder Leasing',
        features: ['transfers', 'jets', 'airports', 'finance'], financeMinute: 0,
      },
      longHaul: { weeklyDemand: 120, waitingAtStart: 190, patienceDays: 32 },
    },
  },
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
    atlanticExtent: { lonMin: -90, lonMax: 15, latMin: 27, latMax: 72 },
    atlanticLabel: { lon: -39, lat: 55, name: 'NORDATLANTIK' },
  },
  camera: {
    minZoom: 0.18,
    atlanticMinZoom: 0.10,
    maxZoom: 1.6,
    fitPadding: 90, // screen px around the start cities
    fitRight: 180, // keep room for the side panel next to the start cities
    hudTop: 64,
    hudBottom: 84,
    cityNoticeTop: 225,
    tutorialCityBottom: 230,
  },
  save: {
    autosaveSeconds: 15,
  },
  tutorial: {
    cities: ['BER', 'LON'],
    steps: [
      { event: 'start', text: 'Verbinde Städte. Passagiere wollen zur Stadt mit ihrem Symbol.' },
      { event: 'route', text: 'Ziehe von Berlin nach London, um eine Route zu eröffnen.',
        existingText: 'Sieh dir deine markierte Route auf der Karte an.' },
      { event: 'selectRoute', text: 'Tippe auf die markierte Route.' },
      { event: 'plane', text: 'Wähle ein verfügbares Flugzeug aus der Liste.' },
      { event: 'price', text: 'Vergleiche die Ticketpreise. Bestätige eine Preisstufe für deine Route.' },
      { event: 'passengers', text: 'Figuren und Farben zeigen die Zielstadt. Tippe auf einen Flughafen, um die genaue Zahl zu sehen.' },
      { event: 'report', text: 'Warte auf die erste Monatsbilanz. Mit 3× läuft die Zeit schneller.',
        readyText: 'Die Monatsbilanz ist da. Tippe oben auf das Diagramm.' },
    ],
  },
  development: {
    passengers: [1_000, 5_000, 20_000, 50_000, 100_000],
    profitTarget: 100_000,
    profitPoints: 2,
    branches: [
      { name: 'Betrieb', nodes: ['fuel', 'turnaround'] },
      { name: 'Marketing', nodes: ['campaign', 'premium'] },
      { name: 'Flotte', nodes: ['widebody', 'contract'] },
    ],
    nodes: {
      fuel: { name: 'Sparflug', cost: 1, factor: 0.9, desc: 'Treibstoff kostet pro Flug 10 % weniger.' },
      turnaround: { name: 'Schnelle Abfertigung', requires: 'fuel', cost: 2, factor: 0.8, desc: 'Die Abfertigung dauert 20 % kürzer.' },
      campaign: { name: 'Werbekampagne', cost: 1, factor: 1.12, desc: 'Die Nachfrage wächst auf allen Routen um 12 %.' },
      premium: { name: 'Premium-Service', requires: 'campaign', cost: 2, factor: 1.25, desc: 'Die Nachfrage nach Premium-Tickets wächst um weitere 25 %.' },
      widebody: { name: 'Widebody-Zulassung', cost: 1, desc: 'Kaufe Widebodies bereits im ersten Jahr.' },
      contract: { name: 'Flottenvertrag', requires: 'widebody', cost: 2, factor: 0.85, desc: 'Die wöchentlichen Flottenkosten sinken um 15 %.' },
    },
  },
  profilePreviewWeeks: 4,
  profiles: {
    classic: { name: 'Klassisch', fare: 1, demand: 1, reputation: 1 },
    lowCost: { name: 'Billig-Airline', fare: 0.87, demand: 1.18, reputation: 1.08 },
    premium: { name: 'Premium-Airline', fare: 1.16, demand: 0.86, reputation: 0.95 },
  },
  economy: {
    valueHistoryWeeks: 24,
    startCash: 2_000_000,
    overheadPerWeek: 20_000, // legacy flat charge
    overheadBase: 8_000,
    freeIncludedPlanes: 2,
    overheadPerPlane: 3_000,
    bankruptcyWarningWeeks: 12,
    loan: { amount: 400_000, termWeeks: 20, interestPerWeek: 0.004 },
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
  competition: {
    name: 'Nordlicht Air',
    modes: ['free', 'alpine'],
    firstWeek: 24,
    leadWeeks: 2,
    minWeeklyPassengers: 30,
    model: 'narrow',
    tier: 'low',
    profile: 'classic',
    baseShare: 0.06,
    maxShare: 0.17,
    priceWeight: 0.23,
  },
  // Transfers and hubs (HT-003).
  network: {
    maxTransfers: 1,
    maxDetour: 1.7, // passengers reject itineraries longer than this × the direct distance
    hubPathWeight: 0.85, // passengers prefer to change at a hub (path length counts × this)
    transferDemand: 0.3, // demand share of a trip with a change at a normal airport
    hubTransferDemand: 0.6, // … with a change at a hub
    hubCapacityBonus: 0.5, // a hub's terminal holds this share more passengers
    hubBonus: 0.25, // extra revenue share of the arriving leg when a passenger changes at a hub
    hubCost: 400_000,
    hubFeePerWeek: 15_000,
    hubMinRoutes: 3,
  },
  report: {
    weeksPerMonth: 4, // the monthly report covers this many weeks
  },
  fleet: {
    refitDays: 1,
    depreciation: { newResale: 0.95, weeksToFloor: 104 },
    lease: { signingRate: 0.1, weeklyRate: 0.035, comparisonWeeks: 12 },
  },
  planes: {
    turboprop: {
      name: 'Turboprop',
      seats: 50,
      speed: 260,
      price: 220_000,
      maintenancePerWeek: 4_000,
      fuelPerKm: 1.4,
      turnaroundDays: 0.5,
      range: 1250,
      resale: 0.6,
    },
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
    widebody: {
      name: 'Widebody',
      seats: 300,
      speed: 420,
      price: 1_200_000,
      maintenancePerWeek: 24_000,
      fuelPerKm: 7,
      turnaroundDays: 1,
      range: 6500,
      resale: 0.6,
      unlockYear: 2,
    },
  },
  demand: {
    initialTurboprops: 1.6,
    fullDemandRoutes: 3,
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
    arrivalsPerDay: 4,
    rhythmicVolume: 0.95,
    patienceDays: 10, // waiting passengers give up after this
  },
  airports: {
    upgrades: {
      terminal: { name: 'Terminal', price: 120_000 },
      gates: { name: 'Gates', price: 95_000 },
      runway: { name: 'Startbahn', price: 160_000 },
      lounge: { name: 'Lounge', price: 85_000 },
      marketing: { name: 'Stadtwerbung', price: 60_000, maxLevel: 1, asset: false },
      hangar: { name: 'Wartungshangar', price: 140_000, maxLevel: 1 },
    },
    seatsPerLevel: 100,
    baseGates: 3,
    runwaySpeed: 0.25,
    loungeService: 0.20,
    loungeRevenuePerPassenger: 6,
    marketingDemand: 0.25,
    hangarMaintenance: 0.20,
    hubTerminalLevel: 1,
    capacity: { 1: 120, 2: 200, 3: 320 }, // terminal seats by city size
    overloadGraceDays: 3, // a full terminal may stay full this long before reputation suffers
    overloadRecoverPerDay: 0.25, // timer drains this fast once there is room again
    overloadConfirmDays: 1,
    overloadClearShare: 0.8,
  },
  reputation: {
    start: 50,
    max: 100,
    // Service quote = happy / (happy + unhappy), smoothed over days. Reputation drifts toward a target from it:
    // quote ≤ quoteFloor → 0, quote ≥ quoteFull → 100. Scales with the size of the airline.
    quoteFloor: 0.6,
    quoteFull: 0.97,
    memory: 0.85, // daily decay of the smoothed counters (≈ last week counts most)
    driftPerDay: 0.06, // share of the gap to the target closed per day
    perOvercrowdedDay: -0.4, // per airport and day with a closed red ring
    idleWeek: -5, // a week with no delivered passengers
    graceWeeks: 2, // no idle penalty in the first weeks
  },
  cities: {
    unlockEveryDays: 21,
    rhythm: {
      firstDay: 7, interval: 14, announceDays: 3, connectionDays: 14,
      reputationLoss: 2, passengersPerDay: 3,
      nearby: ['AMS', 'MUC', 'VIE', 'ZRH', 'PRG', 'CPH'],
    },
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
      { id: 'JFK', name: 'New York', lon: -73.78, lat: 40.64, size: 3, shape: 'diamond', chapterOnly: true },
    ],
    startCount: 6,
  },
  routeColorCount: 8, // route colours themselves live in theme.js
  ui: {
    airportHitPx: 34,
    routeHitPx: 22,
    planeSpritePx: { turboprop: 34, narrow: 46, widebody: 50 },
    queueDestinations: 3,
    queueFigures: 8,
  },
};
