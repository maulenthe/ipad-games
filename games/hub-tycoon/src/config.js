// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'hub-tycoon',
  title: 'Hub Tycoon',
  version: '0.44.0',
};

const BERLIN_PARIS = {
  name: 'Berlin–Paris',
  cities: ['BER', 'PAR'],
  aircraft: 'turboprop',
  days: 56, // eight weeks take about 7.5 minutes at 1×
  startCash: 120_000,
  extraCities: 1,
  passengers: [1_500, 3_200, 5_000],
  intro: 'Verbinde Berlin mit Paris. Setze den Turboprop aus deinem Hangar ein.',
  chapter: { title: 'Erster Linienflug', tools: 'Direktflüge und Turboprops', features: [] },
};

export const CONFIG = {
  earlyGame: {
    cities: ['BER', 'LON', 'PAR'],
    aircraft: 'turboprop',
    guideUntilPlanes: 2, // the goal line guides the player until the second aircraft flies
    goalRingOffset: 11,
    goalDash: [4, 5],
  },
  // Passenger milestones: praise, a cash bonus and – in a new free game – the next tool (see sim/progress.js).
  milestones: [
    { passengers: 100, reward: 10_000, title: 'Die ersten 100 Fluggäste', praise: 'Kein Koffer ging verloren. Fast keiner.' },
    { passengers: 500, reward: 20_000, title: '500 Fluggäste', praise: 'Die Brezeln an Bord kommen gut an.' },
    { passengers: 1_000, reward: 30_000, unlock: 'airports', title: '1.000 Fluggäste', praise: 'Dein Hangar riecht schon nach Erfolg.' },
    { passengers: 2_500, reward: 40_000, unlock: 'jets', title: '2.500 Fluggäste', praise: 'Die Stammgäste kennen jetzt die Sicherheitshinweise auswendig.' },
    { passengers: 5_000, reward: 60_000, unlock: 'prices', title: '5.000 Fluggäste', praise: 'Jemand hat geklatscht. Nach der Landung, versteht sich.' },
    { passengers: 7_500, reward: 70_000, unlock: 'development', title: '7.500 Fluggäste', praise: 'Die Konkurrenz liest heimlich deinen Flugplan.' },
    { passengers: 12_000, reward: 80_000, unlock: 'hubs', title: '12.000 Fluggäste', praise: 'Dein Netz ist jetzt auf Servietten gedruckt.' },
    { passengers: 20_000, reward: 100_000, unlock: 'finance', title: '20.000 Fluggäste', praise: 'Die Bank ruft plötzlich von selbst zurück.' },
    { passengers: 40_000, reward: 150_000, title: '40.000 Fluggäste', praise: 'Kinder malen deine Flugzeuge in der Schule.' },
    { passengers: 80_000, reward: 200_000, title: '80.000 Fluggäste', praise: 'Halb Europa hat schon bei dir Tomatensaft bestellt.' },
    { passengers: 150_000, reward: 300_000, title: '150.000 Fluggäste', praise: 'Du bist jetzt offiziell ein Tycoon. Hut ab.' },
  ],
  // One sentence for every tool that a milestone unlocks.
  unlockNews: {
    airports: 'Neu: Flughafenausbau. Tippe auf eine Stadt.',
    jets: 'Neu: Der Narrowbody mit 150 Sitzen.',
    prices: 'Neu: Ticketpreise. Tippe auf eine Route.',
    development: 'Neu: Airline-Entwicklung oben rechts.',
    hubs: 'Neu: Mache eine Stadt mit 3 Routen zum Hub.',
    finance: 'Neu: Kredit, Leasing und Unternehmenswert.',
  },
  scenario: BERLIN_PARIS,
  scenarios: {
    scenario: BERLIN_PARIS,
    network: {
      name: 'Europanetz',
      cities: ['BER', 'LON', 'PAR'],
      aircraft: 'turboprop',
      days: 112, // 16 weeks, about 15 minutes at 1×
      startCash: 300_000,
      extraCities: 5,
      passengers: [12_000, 25_000, 40_000],
      intro: 'Baue ein tragfähiges Netz aus Berlin, London und Paris. Weitere Städte kommen nach und nach dazu.',
      chapter: { title: 'Ein Netz für Europa', tools: 'Umsteigen und größere Flugzeuge', features: ['transfers', 'jets'] },
    },
    alpine: {
      name: 'Alpenkreuz',
      cities: ['BER', 'ZRH', 'VIE', 'ROM'],
      aircraft: 'turboprop',
      days: 154, // 22 weeks, about 20 minutes at 1×
      legacyDays: 665, // preserve the deadline of games started before v0.16
      startCash: 450_000,
      extraCities: 6,
      passengers: [15_000, 30_000, 48_000],
      intro: 'Verbinde vier Städte rund um die Alpen. Erreiche höhere Sternziele als im Europanetz.',
      chapter: {
        title: 'Drehkreuz in den Alpen', tools: 'Flughafenausbau, Hub, Finanzen und Konkurrenz',
        features: ['transfers', 'jets', 'airports', 'finance'],
      },
    },
    transatlantic: {
      name: 'Transatlantik',
      cities: ['LON', 'JFK'],
      days: 112,
      startCash: 1_500_000,
      extraCities: 0,
      passengers: [5_000, 9_000, 12_500],
      passengerLabel: 'Atlantik-Passagiere',
      intro: 'Verbinde London mit New York. Kaufe oder lease einen Widebody für den ersten Flug über den Atlantik.',
      chapter: {
        title: 'Über den Atlantik', tools: 'Langstrecke mit Widebody, Kauf oder Leasing',
        features: ['transfers', 'jets', 'airports', 'finance'],
      },
      longHaul: { weeklyDemand: 380, waitingAtStart: 190, patienceDays: 20 },
    },
  },
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  time: {
    secondsPerDay: 8, // real seconds per game day at 1× (one week ≈ 1 minute, one year ≈ 50 minutes)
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
    panelFitRight: 390, // keep both route endpoints clear of the open panel
    hudTop: 64,
    hudBottom: 84,
    cityNoticeTop: 225,
    cityMargin: 48, // a new city closer than this to the HUD or the screen edge makes the camera show the whole network
    tutorialCityBottom: 230,
  },
  save: {
    autosaveSeconds: 15,
  },
  tutorial: {
    cities: ['BER', 'PAR'],
    steps: [
      { event: 'route', text: 'Ziehe mit dem Finger von {a} nach {b}. Dein Flugzeug startet sofort.' },
      { event: 'watch', text: 'Jede Landung bringt Geld. Tippe auf eine Route oder eine Stadt, um mehr zu tun.' },
    ],
  },
  development: {
    passengers: [3_000, 8_000, 20_000, 50_000, 100_000],
    profitTarget: 400_000,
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
  profiles: {
    classic: { name: 'Klassisch', fare: 1, demand: 1, reputation: 1 },
    lowCost: { name: 'Billig-Airline', fare: 0.87, demand: 1.18, reputation: 1.08 },
    premium: { name: 'Premium-Airline', fare: 1.16, demand: 0.86, reputation: 0.95 },
  },
  economy: {
    valueHistoryWeeks: 24,
    startCash: 100_000, // a new airline: one turboprop in the hangar and money for the first routes
    sandboxCash: 2_000_000, // open sandbox without a starter aircraft (tests and old saves)
    overheadBase: 6_000,
    freeIncludedPlanes: 2,
    overheadPerPlane: 2_000,
    bankruptcyWarningWeeks: 12,
    loan: { amount: 400_000, termWeeks: 20, interestPerWeek: 0.004 },
    fareBase: 40, // € per passenger
    farePerKm: 0.16, // € per passenger-km
    routeOpenCost: 30_000,
    routeOpenStep: 15_000, // every open route makes the next opening this much more expensive
    starterRouteCost: 20_000,
    starterRouteStep: 8_000,
    slotFeePerWeek: 4_000, // per route
    networkFreeRoutes: 3, // the first routes do not carry network coordination costs
    networkSlotStep: 750, // additional euros per route and week for every route above three
    bankruptWeeks: 3, // consecutive week-ends with negative cash -> bankrupt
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
    refitDays: 0.25, // a moved aircraft is back in the air after two seconds
    depreciation: { newResale: 0.95, weeksToFloor: 104 },
    lease: { signingRate: 0.1, weeklyRate: 0.035, comparisonWeeks: 12 },
  },
  planes: {
    turboprop: {
      name: 'Turboprop',
      seats: 50,
      speed: 1100, // km per game day: Berlin–Paris takes about 6.5 seconds at 1×
      price: 150_000,
      maintenancePerWeek: 5_000,
      fuelPerKm: 3,
      turnaroundDays: 0.2,
      range: 1250,
      resale: 0.6,
    },
    narrow: {
      name: 'Narrowbody',
      seats: 150,
      speed: 1500, // km per game day
      price: 420_000,
      maintenancePerWeek: 13_000,
      fuelPerKm: 7.5, // € per flown km
      turnaroundDays: 0.3,
      range: 4000,
      resale: 0.6,
    },
    widebody: {
      name: 'Widebody',
      seats: 300,
      speed: 2000,
      price: 1_000_000,
      maintenancePerWeek: 28_000,
      fuelPerKm: 13,
      turnaroundDays: 0.45,
      range: 6500,
      resale: 0.6,
      unlockYear: 2,
    },
  },
  demand: {
    openingCrowd: 40, // passengers who wait at each end when a route opens
    // Passengers per week per direction between two connected cities:
    // base × weight(a) × weight(b) × (dist/1000)^-distExp × growth × reputation factor
    base: 32,
    sizeWeight: { 1: 1, 2: 2, 3: 3 },
    // Travellers per week that a city can send out at reputation 50, by city size.
    // All routes and transfers of the city share this pool: ten routes from one city do not create ten times the demand.
    cityPool: { 1: 200, 2: 360, 3: 600 },
    distExp: 0.4,
    minDistKm: 250,
    growthPerYear: 0.5,
    repFactorMin: 0.6, // demand multiplier at reputation 0
    repFactorMax: 1.4, // demand multiplier at reputation 100
    dailyNoise: 0.3, // ± share of random variation per day
    arrivalsPerDay: 8, // passengers arrive once per second at 1×
    patienceDays: 8, // waiting passengers give up after this
  },
  airports: {
    upgrades: {
      terminal: { name: 'Terminal', price: 90_000 },
      gates: { name: 'Gates', price: 70_000 },
      runway: { name: 'Startbahn', price: 120_000 },
      lounge: { name: 'Lounge', price: 70_000 },
      marketing: { name: 'Stadtwerbung', price: 50_000, maxLevel: 1, asset: false },
      hangar: { name: 'Wartungshangar', price: 110_000, maxLevel: 1 },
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
    overloadGraceDays: 4, // a full terminal may stay full this long before reputation suffers
    overloadRecoverPerDay: 0.25, // timer drains this fast once there is room again
    overloadConfirmDays: 1,
    overloadClearShare: 0.8,
  },
  reputation: {
    start: 50,
    max: 100,
    // Service quote = happy / (happy + unhappy), smoothed over days. Reputation drifts toward a target from it:
    // quote ≤ quoteFloor → 0, quote ≥ quoteFull → 100. Scales with the size of the airline.
    quoteFloor: 0.5,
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
      firstDay: 10, interval: 21, announceDays: 3, connectionDays: 21,
      reputationLoss: 3, // per week for every city that still has no flight after its deadline
      connectionBonus: 25_000, // the city pays this when its first flight starts before the deadline
      passengersPerDay: 3,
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
  // Flavour: every aircraft gets a name from this list (by its id), every city a short line in its panel.
  planeNames: ['Brummbär', 'Dicke Berta', 'Wolke 7', 'Kranich', 'Flotte Lotte', 'Rosinenbomber', 'Luftikus', 'Sturmvogel',
    'Pünktchen', 'Fernweh', 'Himmelsstürmer', 'Kolibri', 'Zugvogel', 'Sonntagsflieger', 'Windbeutel', 'Möwe Jonathan'],
  cityQuips: {
    LON: 'Tee gibt es auch im Steigflug.', PAR: 'Croissants an Gate 3.', BER: 'Arm, aber abflugbereit.',
    MAD: 'Abflug erst nach der Siesta.', ROM: 'Alle Wege führen zum Gate.', STO: 'Im Sommer hell bis Mitternacht.',
    AMS: 'Mit dem Rad bis zum Rollfeld.', VIE: 'Erst die Melange, dann das Boarding.', BCN: 'Tapas bis zum letzten Aufruf.',
    MUC: 'Weißwurst nur vor dem Mittagsflug.', IST: 'Zwei Kontinente, ein Terminal.', WAW: 'Piroggen im Handgepäck.',
    LIS: 'Nächster Halt: Atlantik.', ATH: 'Hier landeten schon die Götter.', DUB: 'Regen ist kein Grund für Verspätung.',
    PRG: 'Hundert Türme, eine Startbahn.', CPH: 'Hygge in der Abflughalle.', ZRH: 'Pünktlich. Natürlich.',
    JFK: 'Die Stadt, die niemals landet.',
  },
  routeColorCount: 8, // route colours themselves live in theme.js
  ui: {
    airportHitPx: 34,
    routeHitPx: 22,
    planeSpritePx: { turboprop: 34, narrow: 46, widebody: 50 },
    queueDestinations: 6,
    queueSymbolSpacing: 48,
    queueSymbolRadius: 10,
    queueRingOffset: 6,
    queueRingWidth: 3,
    queueImpatientShare: 0.7, // waiting figures start to hop when the terminal is this full
    contrailLength: 0.2, // share of the route behind an aircraft
    contrailSteps: 5,
    cruiseScale: 0.3, // an aircraft looks this much larger at the middle of its flight
    incomeRisePx: 26, // the income of a landing rises this far above the aircraft
    praiseToastMs: 5200,
    coinFlightMs: 650, // a coin flies from the landing to the cash display
    coinsPerUpdate: 3, // at most this many new coins per HUD update
    cashBumpMs: 260,
    toastMs: 2400,
    routeTightShare: 0.9, // fewer seats than this share of the demand: "zu wenig Sitze"
    routeEmptyShare: 1.4, // more seats than this share of the demand: "viele leere Sitze"
  },
};
