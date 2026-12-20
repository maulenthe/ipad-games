// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'hub-tycoon',
  title: 'Hub Tycoon',
  version: '0.82.0',
};

// Hard rules (Gesellschafter 20.12.): little money, dear leasing, demand that swings. One set for every chapter of the career.
const HARD = {
  fare: 0.8, // price war: tickets at 80 % of the normal level
  leaseRate: 0.1, // share of the price per day of the player (open economy: fleet.lease.weeklyRate)
  rewardShare: 0.25, // share of every milestone reward
  // Simulation days: 7 = one day of the player. One swing at a time, announced `leadDays` before it starts.
  // A new swing is announced every 7 days: the player has a decision at least once a minute.
  swings: { firstDay: 7, everyDays: 7, leadDays: 2, lastDays: 5, up: 1.6, down: 0.55 },
};

const BERLIN_PARIS = {
  name: 'Berlin–Paris',
  cities: ['BER', 'PAR'],
  aircraft: 'turboprop',
  days: 56, // eight weeks take about 7.5 minutes at 1×
  startCash: 80_000,
  extraCities: 1,
  passengers: [4_000, 5_200, 6_400], // lazy play fails, the active bot passes narrowly (tests/hard-chapters.test.js)
  intro: 'Verbinde Berlin mit Paris. Das Geld ist knapp, Leasing ist teuer, und die Nachfrage schwankt.',
  chapter: { title: 'Erster Linienflug', tools: 'Direktflüge und Turboprops', features: [] },
  rules: HARD,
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
    { passengers: 5_000, reward: 60_000, title: '5.000 Fluggäste', praise: 'Jemand hat geklatscht. Nach der Landung, versteht sich.' },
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
    development: 'Neu: Airline-Entwicklung oben rechts.',
    hubs: 'Neu: Mache eine Stadt mit 3 Routen zum Hub.',
    finance: 'Neu: Dein Unternehmenswert steht in den Finanzen. Tippe auf die Kasse.',
  },
  scenario: BERLIN_PARIS,
  scenarios: {
    scenario: BERLIN_PARIS,
    network: {
      name: 'Europanetz',
      cities: ['BER', 'LON', 'PAR'],
      aircraft: 'turboprop',
      days: 112, // 16 weeks, about 15 minutes at 1×
      startCash: 150_000,
      extraCities: 5,
      passengers: [34_000, 42_000, 50_000],
      intro: 'Baue ein Netz aus Berlin, London und Paris. Neue Städte kommen dazu. Stelle deine Flugzeuge um, wenn die Nachfrage schwankt.',
      chapter: { title: 'Ein Netz für Europa', tools: 'Umsteigen und größere Flugzeuge', features: ['transfers', 'jets'] },
      rules: HARD,
    },
    alpine: {
      name: 'Alpenkreuz',
      cities: ['BER', 'ZRH', 'VIE', 'ROM'],
      aircraft: 'turboprop',
      days: 154, // 22 weeks, about 20 minutes at 1×
      legacyDays: 665, // preserve the deadline of games started before v0.16
      startCash: 200_000,
      extraCities: 6,
      passengers: [27_000, 36_000, 45_000],
      intro: 'Verbinde vier Städte rund um die Alpen. Das Geld ist knapp, und Nordlicht Air fliegt mit.',
      chapter: {
        title: 'Drehkreuz in den Alpen', tools: 'Flughafenausbau, Hub, Finanzen und Konkurrenz',
        features: ['transfers', 'jets', 'airports', 'finance'],
      },
      rules: HARD,
    },
    // Transatlantik (Auftrag D2): three cities on each side, only a Widebody crosses the ocean,
    // and the chapter grants two landing rights – the scarce resource. Feeders to a hub fill the long haul.
    transatlantic: {
      name: 'Transatlantik',
      cities: ['LON', 'JFK', 'PAR', 'AMS', 'BOS', 'ORD'], // the first two are the gateways with waiting travellers
      days: 168, // 24 days of the player, about 22 minutes at 1×
      startCash: 1_500_000,
      extraCities: 0,
      passengers: [8_000, 18_000, 35_000],
      passengerLabel: 'Atlantik-Passagiere',
      intro: 'Zwei Landerechte über den Atlantik. Wähle die Städte, bringe Reisende mit Zubringern zum Hub und fülle deine Widebodies.',
      chapter: {
        title: 'Über den Atlantik', tools: 'Langstrecke mit zwei Landerechten, Zubringer und Hub',
        features: ['transfers', 'jets', 'airports', 'finance'],
      },
      longHaul: {
        slots: 2, // routes across the ocean
        demand: 1.5, // travellers between Europe and America compared with a European pair of the same size
        waitingAtStart: 190,
        patienceDays: 20,
      },
    },
  },
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  // THE CLOCK (Gesellschafter 07.12.: „Tempo passt nicht zu Zeit und Nachfrage“).
  // The player's calendar is: day (≈ 1 minute at 1×) → week (7 days) → month (28 days).
  // The code keeps its older names, one size smaller: a simulation "day" is 1/7 of the player's day
  // (about 3.4 hours on the clock), a simulation "week" is the player's day, `weeksPerMonth` is his week
  // and `weeksPerYear` his month. Texts for the player go through sim/format.js (`clock`, `span`).
  // Result: Berlin–Paris flies 2.7 hours, a Turboprop turns around in 40 minutes, London–New York takes 9.5 hours.
  time: {
    secondsPerDay: 8, // real seconds per simulation day at 1×
    daysPerWeek: 7, // simulation days per day of the player
    weeksPerYear: 28, // days of the player per month
    hoursPerDay: 24,
  },
  // Map projection: equirectangular around lat0, world units = km.
  map: {
    lon0: 10,
    lat0: 50,
    kmPerDegLat: 110.6,
    extent: { lonMin: -12, lonMax: 36, latMin: 33.5, latMax: 66 },
    atlanticExtent: { lonMin: -90, lonMax: 15, latMin: 27, latMax: 72 },
    atlanticLabel: { lon: -39, lat: 55, name: 'NORDATLANTIK' },
    oceanLon: -30, // cities west of this meridian are in America
  },
  camera: {
    minZoom: 0.18,
    atlanticMinZoom: 0.10,
    maxZoom: 1.6,
    fitPadding: 90, // screen px around the start cities
    startEdge: 0.25, // before the first route: share of the screen between the start cities and its edge
    fitRight: 180, // keep room for the side panel next to the start cities
    panelFitRight: 390, // keep both route endpoints clear of the open panel
    hudTop: 64,
    hudBottom: 84,
    cityNoticeTop: 225,
    cityMargin: 48, // a new city closer than this to the HUD or the screen edge makes the camera show the whole network
    tutorialCityBottom: 230,
    lensEdgePx: 44, // Transatlantik: a route dragged this close to the screen edge shows the whole ocean
  },
  save: {
    autosaveSeconds: 15,
  },
  tutorial: {
    cities: ['BER', 'PAR'],
    steps: [
      { event: 'route', text: 'Ziehe mit dem Finger von {a} nach {b}. Dein Flugzeug startet sofort.' },
      // Step 2 is one short line; the airport panel explains the queue signs itself (QA-Spaß 16.12.).
      { event: 'watch', text: 'Tippe auf {city}. Dort siehst du, wer wartet und wohin.' },
    ],
    // The finger on the map shows each step's gesture until the first touch (Art 16.12.).
    gesture: {
      glideSeconds: 1.2, // finger from start to target, ease-in-out
      pauseSeconds: 0.6, // rest at the target before the next loop
      fadeSeconds: 0.15, // fade in at the start, fade out at the end of a loop
      fingerRadius: 14, // screen px (Ø 28)
      arcAlpha: 0.5,
      tapFrom: [80, -110], // step 2: the finger comes from this screen offset to the city
      pressScale: 0.85, // step 2: the finger presses on the city during the rest
    },
  },
  development: {
    passengers: [3_000, 8_000, 20_000, 50_000, 100_000],
    profitTarget: 200_000, // profit of one month (28 days of the player)
    profitPoints: 1,
    branches: [
      { name: 'Betrieb', nodes: ['fuel', 'turnaround'] },
      { name: 'Marketing', nodes: ['campaign', 'premium'] },
      { name: 'Flotte', nodes: ['widebody', 'contract'] },
    ],
    nodes: {
      fuel: { name: 'Sparflug', cost: 1, factor: 0.9, desc: 'Jeder Flug kostet 10 % weniger.' },
      turnaround: { name: 'Schnelle Abfertigung', requires: 'fuel', cost: 2, factor: 0.8, desc: 'Die Abfertigung dauert 20 % kürzer.' },
      campaign: { name: 'Werbekampagne', cost: 1, factor: 1.12, desc: 'Die Nachfrage wächst auf allen Routen um 12 %.' },
      premium: { name: 'Premium-Service', requires: 'campaign', cost: 2, factor: 1.25, desc: 'Routen mit Ticketpreis über Normal haben 25 % mehr Nachfrage.' },
      widebody: { name: 'Widebody-Zulassung', cost: 1, desc: 'Kaufe Widebodies sofort.' },
      contract: { name: 'Flottenvertrag', requires: 'widebody', cost: 2, factor: 0.85, desc: 'Die Fixkosten deiner Flugzeuge sinken um 15 %.' },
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
    // The whole economy in a few round numbers (see VISION.md → „Wirtschaft in einem Satz je Zahl“).
    overheadPerWeek: 6_000, // administration, the same every week
    bankruptcyWarningWeeks: 12,
    // One loan at a time: 20 weeks × (10,000 € repayment + 1,000 € interest).
    loan: { amount: 200_000, termWeeks: 20, interestPerWeek: 0.005 },
    fareBase: 40, // € per passenger
    farePerKm: 0.16, // € per passenger-km (16 € per 100 km)
    fareStep: 5, // ticket prices are multiples of this
    routeOpenCost: 30_000,
    routeOpenStep: 15_000, // every open route makes the next opening this much more expensive
    starterRouteCost: 20_000,
    starterRouteStep: 8_000,
    slotFeePerWeek: 4_000, // per route
    networkFreeRoutes: 3, // the first routes do not carry network coordination costs
    networkSlotStep: 500, // additional euros per route and week for every route above three (Balance 09.12.: 1_000 made route 13+ a loss)
    bankruptWeeks: 3, // consecutive week-ends with negative cash -> bankrupt
  },
  // Ticket price per route in percent of the normal price. One rule: 10 % dearer → 10 % fewer passengers.
  pricing: { min: 70, max: 150, step: 10, normal: 100, demandPerPercent: 1 },
  // Purchase preview: the two ends of the forecast are shown as a span when they differ by this much.
  acquisition: { spanMin: 1_000, spanShare: 0.05 },
  // Route advice: a queue the planes of today fly away within this many days needs no extra plane.
  queueAdvice: {
    clearDays: 3,
    // A plane whose profit effect stays below this share of the route's profit (or below marginalMin euros) is neutral, not advised (QA 17.12.).
    marginalShare: 0.05,
    marginalMin: 1_000,
  },
  competition: {
    name: 'Nordlicht Air',
    modes: ['free', 'alpine'],
    firstWeek: 24,
    leadWeeks: 2,
    minWeeklyPassengers: 30,
    model: 'narrow',
    price: 80, // percent of the normal ticket price
    profile: 'classic',
    // One rule: for every percent your ticket is dearer than the rival's, 1 % of the travellers book the rival.
    priceWeight: 1,
    maxShare: 0.4,
    beatDays: 7, // days of the player: your ticket is not dearer this long in a row → the rival gives up the route
    returnDays: 28, // days of the player until the rival looks for a new route
  },
  // Transfers and hubs (HT-003).
  network: {
    maxTransfers: 3, // travellers book trips with up to this many changes; on the way they change until they arrive
    maxDetour: 1.7, // travellers do not book trips longer than this × the direct distance
    transferDemand: 0.3, // demand share that remains for every change at a normal airport
    hubTransferDemand: 0.6, // … for every change at a hub
    hubCapacityBonus: 0.5, // a hub's terminal holds this share more passengers
    hubCost: 400_000,
    hubFeePerWeek: 15_000,
    hubMinRoutes: 3,
  },
  report: {
    weeksPerMonth: 7, // the player's week: the report covers seven of his days
    lowLoadAdvice: 0.8, // below this load, unused seats may justify a smaller fleet
  },
  fleet: {
    refitDays: 0.25, // a moved aircraft is back in the air after two seconds
    headwayShare: 0.95, // equal aircraft of a route depart at least this share of an even distance apart
    depreciation: { newResale: 0.95, weeksToFloor: 104 },
    lease: { signingRate: 0.1, weeklyRate: 0.04, comparisonWeeks: 12 },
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
      price: 400_000,
      maintenancePerWeek: 12_000,
      fuelPerKm: 7, // € per flown km (fuel and crew)
      turnaroundDays: 0.3,
      range: 4000,
      resale: 0.6,
    },
    widebody: {
      name: 'Widebody',
      seats: 300,
      speed: 2000,
      price: 1_000_000,
      maintenancePerWeek: 25_000,
      fuelPerKm: 12,
      turnaroundDays: 0.45,
      range: 6500,
      resale: 0.6,
      unlockYear: 3, // month of the player (day 57)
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
    growthPerYear: 0.25, // per month of the player (28 days)
    repFactorMin: 0.6, // demand multiplier at reputation 0
    repFactorMax: 1.4, // demand multiplier at reputation 100
    dailyNoise: 0.3, // ± share of random variation per day
    arrivalsPerDay: 8, // passengers arrive once per second at 1×
    patienceDays: 8, // waiting passengers give up after this
  },
  airports: {
    upgrades: {
      // Three upgrades, one benefit each: more room, faster turnaround, more travellers.
      terminal: { name: 'Terminal', price: 100_000 },
      runway: { name: 'Startbahn', price: 100_000 },
      marketing: { name: 'Stadtwerbung', price: 50_000, maxLevel: 1, asset: false },
    },
    // Upgrades of older versions. A loaded save gets their building costs back (sim/migrate.js).
    retiredUpgrades: { gates: 70_000, lounge: 70_000, hangar: 110_000 },
    seatsPerLevel: 100,
    runwaySpeed: 0.25,
    marketingDemand: 0.25,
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
  // Passenger wishes (HT-105, free game only): a group at a served city wants to reach another city before a deadline.
  // Simulation days: 7 = one day of the player (about one minute at 1×).
  wishes: {
    firstDay: 21, // the first wish after about three minutes
    everyDays: 11, // about every 90 seconds
    max: 2, // wishes at the same time
    deadlineDays: 21, // three days of the player
    sizes: [20, 30, 40],
    minRoom: 10, // free terminal seats the group needs at its city
    rewardFactor: 2, // fulfilled: the group pays twice the normal direct ticket on top of its tickets
    fanDemand: 0.2, // fulfilled: the destination gets fans, +20 % travellers from there for good (once per city)
    groups: [
      { who: 'Fußballfans', praise: 'Sie haben den ganzen Flug gesungen. Fast richtig.' },
      { who: 'Hochzeitsgäste', praise: 'Die Torte ist heil angekommen. Die Braut auch.' },
      { who: 'Zahnärzte auf Kongress', praise: 'Sie lächeln. Sehr gründlich.' },
      { who: 'Schulkinder auf Klassenfahrt', praise: 'Nur drei Kaugummis unter den Sitzen.' },
      { who: 'Opernfans', praise: 'Applaus nach der Landung, mit Zugabe.' },
      { who: 'Skatspieler', praise: 'Das Turnier ist gerettet. Grand ohne Vieren.' },
      { who: 'Messebesucher', praise: 'Alle Visitenkarten sind verteilt.' },
      { who: 'Radsportler mit Rädern', praise: 'Kein Rad verbogen. Kein Ego verletzt.' },
      { who: 'Brieftaubenzüchter', praise: 'Die Tauben wären schneller gewesen. Aber nicht so bequem.' },
      { who: 'Chorsänger', praise: 'Vierstimmig an Bord. Der Kapitän summt mit.' },
      { who: 'Rentner auf Städtereise', praise: 'Sie loben die Pünktlichkeit. Ausführlich.' },
      { who: 'Start-up-Gründer', praise: 'Sie haben im Flug drei Firmen gegründet.' },
      { who: 'Fans einer Boyband', praise: 'Die Kabine ist heiser, aber glücklich.' },
      { who: 'Hobbyköche', praise: 'Sie haben das Bordessen nachgewürzt.' },
      { who: 'Schachspieler', praise: 'Remis über den Wolken. Zufrieden.' },
      { who: 'Briefmarkensammler', praise: 'Jeder hat einen Stempel bekommen.' },
      { who: 'Junggesellen mit Krawatten', praise: 'Alle Krawatten sind noch da. Die meisten.' },
      { who: 'Astronomen', praise: 'Sie haben die Sterne vom Fenster aus gezählt.' },
      { who: 'Gartenfreunde', praise: 'Die Tomatensetzlinge haben den Flug gut überstanden.' },
      { who: 'Marathonläufer', praise: 'Sie wollten eigentlich laufen. Gut, dass du da bist.' },
      { who: 'Jazzmusiker', praise: 'Improvisiert, aber pünktlich.' },
      { who: 'Kunststudenten', praise: 'Sie malen jetzt dein Flugzeug. In Öl.' },
    ],
  },
  cities: {
    unlockEveryDays: 21,
    rhythm: {
      firstDay: 10, interval: 21, announceDays: 3, connectionDays: 21,
      // A new city opens only when every city has its first flight (at least `interval` days apart).
      connectionBonus: 25_000, // the first flight on the opening day earns this; it shrinks to 0 over connectionDays
      bonusStep: 1_000,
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
      { id: 'BOS', name: 'Boston', lon: -71.01, lat: 42.36, size: 2, shape: 'triangle', chapterOnly: true },
      { id: 'ORD', name: 'Chicago', lon: -87.9, lat: 41.98, size: 3, shape: 'cross', chapterOnly: true },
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
    JFK: 'Die Stadt, die niemals landet.', BOS: 'Hummer im Handgepäck verboten.', ORD: 'Windig, aber pünktlich.',
  },
  routeColorCount: 8, // route colours themselves live in theme.js
  ui: {
    airportHitPx: 34,
    reputationWarn: 40, // below this the reputation appears in the top bar
    cityRings: [1, 500, 1500, 3000], // carried travellers per day of the player for ring 1–4 around a city on the map (QA 17.12.)
    airportBuildFadeMs: 300, // a new airport part fades into the panel picture
    placeFlashMs: 1400, // a tapped free place in the airport picture highlights its upgrade card this long
    routeHitPx: 22,
    planeHitPx: 30, // a finger this close to an aircraft picks it up (drag it onto another route)
    planeSpritePx: { turboprop: 34, narrow: 46, widebody: 50 },
    queueDestinations: 6, // blocks of dots next to a city; more routes share the last block
    queuePassengersPerSymbol: 10, // one dot on the map = ten waiting travellers
    queueDotsPerRow: 5, // rows of five, like the pips of a die
    queueMaxRows: 8, // a block shows at most 8 rows (400 travellers)
    queueDotRadius: 3.2, // screen px
    queueDotPitch: 8, // distance of two dots
    queueBlockGap: 7, // distance of two blocks
    waitingListRows: 6, // destinations in the airport panel; the rest is one line
    queueReserveBlocks: 4, // room for this many full blocks decides the side of the city label
    boardingCueMs: 650,
    boardingCueLimit: 3,
    reachRingMs: 1600, // Transatlantik: reachable cities glow this long after the edge jump
    queueRingOffset: 6,
    queueRingWidth: 3,
    queueImpatientShare: 0.7, // waiting figures start to hop when the terminal is this full
    contrailLength: 0.12, // share of the route behind an aircraft: short and calm
    contrailSteps: 3,
    incomeRisePx: 26, // the income of a landing rises this far above the aircraft
    praiseToastMs: 5200,
    coinFlightMs: 650, // a coin flies from the landing to the cash display
    coinsPerUpdate: 3, // at most this many new coins per HUD update
    cashBumpMs: 260,
    toastMs: 2400,
    actionToastMs: 4200,  // a toast with a button stays long enough to tap it
    routeTightShare: 0.9, // fewer seats than this share of the demand: "zu wenig Sitze"
    routeEmptyShare: 1.4, // more seats than this share of the demand: "viele leere Sitze"
  },
};
