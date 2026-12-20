// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { CONFIG } from '../config.js';
import { scenarioFor } from './scenarios.js';
import { SAVE_VERSION, createState } from './state.js';

import { createDevelopment } from './development.js';
import { createProgress } from './progress.js';
import { newUpgrades } from './airport.js';
import { initCompany } from './finance.js';
import { initYearReport } from './year-report.js';
import { cityArrivalText } from './city-rhythm.js';
import { CITIES } from './geo.js';
import { createWishes } from './wishes.js';
import { createSwings } from './swings.js';

const LEGACY_ARRIVALS_PER_DAY = 4; // rhythm saves before v0.40 counted four arrival ticks per day

const STEPS = {
  // v32 -> v33: demand swings in the first chapters. A running chapter gets its first swing a few days from now.
  32: (s) => {
    if (s.swings === undefined) {
      s.swings = createSwings(s.mode);
      if (s.swings) s.swings.nextDay += s.lastDay;
    }
    return s;
  },
  // v31 -> v32: the ledger notes purchases, sales and the loan; the year notes rewards; closed routes stay in the report.
  31: (s) => {
    for (const ledger of [s.week, s.month, s.lastWeek, s.lastMonth?.totals]) {
      if (ledger) Object.assign(ledger, { invest: ledger.invest ?? 0, sales: ledger.sales ?? 0, loan: ledger.loan ?? 0 });
    }
    for (const year of [s.year, s.lastYear]) if (year) year.bonus ??= 0;
    s.closedRoutes = [];
    return s;
  },
  // v30 -> v31: a fulfilled wish gives its destination fans (more travellers). Old games start without fans.
  30: (s) => {
    if (s.wishes) s.wishes.fans = [];
    return s;
  },
  // v29 -> v30: passenger wishes in the free game. A running game gets its first wish in about three minutes.
  29: (s) => {
    s.wishes = s.quietStart && s.mode === 'free' ? createWishes(s.lastDay) : null;
    return s;
  },
  // v28 -> v29: Transatlantik counts the travellers carried across the ocean. Older chapters only had London–New York.
  28: (s) => {
    s.stats.atlantic = s.mode === 'transatlantic' ? s.stats.delivered : 0;
    return s;
  },
  // v27 -> v28: a rival can be beaten with the ticket price and comes back later on another route.
  27: (s) => {
    s.rivalBackOn = 0;
    if (s.competition) s.competition.cheapDays = 0;
    return s;
  },
  24: (s) => {
    // v0.40 "Richtung 2.0": one clock and one demand rule for every game. Old games continue with the new economy.
    if (s.rhythm) s.arrivalTick = Math.round(s.arrivalTick * CONFIG.demand.arrivalsPerDay / LEGACY_ARRIVALS_PER_DAY);
    s.secondsPerDay = CONFIG.time.secondsPerDay;
    delete s.scenarioOpening;
    delete s.gentleDemand;
    // Old games keep every tool they already had. Milestones that they passed pay no bonus.
    s.progress = createProgress(s.stats.delivered, false);
    return s;
  },
  23: (s) => {
    // Restore the city marker for historical arrival notifications.
    const ids = new Map(CITIES.map(city => [cityArrivalText(city), city.id]));
    for (const event of s.events) {
      const id = ids.get(event.text);
      if (id) event.cityId = id;
    }
    return s;
  },
  22: (s) => ({ ...s, competitionPlan: null }),
  21: (s) => ({ ...s, competition: null }),
  20: (s) => {
    // Existing aircraft keep the historical resale floor.
    for (const plane of s.planes) plane.acquiredDay = null;
    return s;
  },
  19: initYearReport,
  18: (s) => {
    for (const airport of Object.values(s.airports)) {
      airport.upgrades.marketing = 0;
      airport.upgrades.hangar = 0;
    }
    for (const ledger of [s.week, s.lastWeek, s.month, s.lastMonth?.totals]) {
      if (ledger) ledger.loungeRevenue = 0;
    }
    return s;
  },
  17: initCompany,
  16: (s) => ({ ...s, rhythm: false, arrivalTick: s.lastDay }),
  15: (s) => {
    for (const plane of s.planes) plane.leased = false;
    for (const report of [s.week, s.month, s.lastWeek, s.lastMonth?.totals]) {
      if (report) report.leasing = 0;
    }
    return s;
  },
  14: (s) => ({ ...s, chapterRules: false }),
  13: (s) => {
    const scenario = scenarioFor(s.mode);
    return {
      ...s, secondsPerDay: CONFIG.time.secondsPerDay, scenarioOpening: false, gentleDemand: false,
      scenarioEndDay: scenario?.legacyDays ?? scenario?.days ?? null,
    };
  },
  12: (s) => {
    s.profile = 'classic';
    s.loanBalance = 0;
    for (const report of [s.week, s.month, s.lastWeek, s.lastMonth?.totals]) {
      if (report) {
        report.loanInterest = 0;
        report.loanPrincipal = 0;
      }
    }
    return s;
  },
  // Older monthly reports retained the combined route cost only.
  11: (s) => {
    for (const route of s.lastMonth?.routes ?? []) {
      route.fuel = null;
      route.fixed = null;
    }
    return s;
  },
  10: (s) => ({ ...s, mode: s.mode === 'scenario' ? 'scenario' : 'free' }),
  9: (s) => ({ ...s, quietStart: false }),
  8: (s) => ({ ...s, mode: 'free' }),
  7: (s) => {
    s.development = createDevelopment(s.stats.delivered);
    return s;
  },
  6: (s) => {
    for (const [id, airport] of Object.entries(s.airports)) {
      airport.upgrades = newUpgrades();
      if (s.hubs.includes(id)) airport.upgrades.terminal = CONFIG.airports.hubTerminalLevel;
    }
    for (const plane of s.planes) plane.groundSince = s.day;
    return s;
  },
  // v26 -> v27: three airport upgrades instead of six. The player gets the building costs of the others back.
  26: (s) => {
    for (const airport of Object.values(s.airports)) {
      for (const [kind, price] of Object.entries(CONFIG.airports.retiredUpgrades)) {
        const level = airport.upgrades[kind] ?? 0;
        s.cash += price * level * (level + 1) / 2;
        delete airport.upgrades[kind];
      }
    }
    for (const ledger of [s.week, s.lastWeek, s.month, s.lastMonth?.totals]) if (ledger) delete ledger.loungeRevenue;
    return s;
  },
  // v25 -> v26: the ticket price is a percentage instead of three tiers, routes count their flights.
  25: (s) => {
    const percent = (tier) => ({ low: 80, premium: 140 })[tier] ?? CONFIG.pricing.normal;
    for (const r of s.routes) {
      r.price = percent(r.tier);
      delete r.tier;
      for (const ledger of [r.week, r.month, r.lastWeek]) if (ledger) ledger.flights ??= 0;
    }
    for (const p of s.planes) for (const l of p.load) { l.price = percent(l.tier); delete l.tier; }
    return s;
  },
  // v1 was the foundation placeholder (marker grid) without gameplay: start a real game with the same seed.
  1: (s) => ({ ...createState(s.seed ?? 1), saveVersion: 1 }),
  // v2 -> v3: route colours became theme indices, terminals got an overload timer.
  2: (s) => {
    s.routes.forEach((r, i) => { r.colorIndex = i % CONFIG.routeColorCount; delete r.color; });
    for (const ap of Object.values(s.airports)) ap.overload = 0;
    return s;
  },
  // v3 -> v4: price tiers per route, monthly report.
  3: (s) => {
    const empty = () => ({ pax: 0, revenue: 0, fuel: 0, fixed: 0, seats: 0, boarded: 0 });
    for (const r of s.routes) {
      r.tier = 'normal';
      r.week.fixed = 0;
      r.month = empty();
    }
    s.month = { revenue: 0, fuel: 0, maintenance: 0, slots: 0, overhead: 0, delivered: 0, gaveUp: 0, rejected: 0 };
    s.lastMonth = null;
    s.monthNo = 0;
    return s;
  },
  // v4 -> v5: transfers (waiting groups know their next hop) and hubs.
  4: (s) => {
    s.hubs = [];
    s.service = { happy: 0, unhappy: 0 };
    for (const ap of Object.values(s.airports)) {
      for (const b of ap.waiting) { b.next = b.dest; delete b.from; }
    }
    for (const p of s.planes) for (const l of p.load) delete l.from;
    for (const k of ['week', 'month', 'lastWeek', 'lastMonth']) {
      const w = k === 'lastMonth' ? s.lastMonth?.totals : s[k];
      if (w) { w.hubs = w.hubs ?? 0; w.transfers = w.transfers ?? 0; }
    }
    for (const r of s.routes) {
      r.week.transfers = 0;
      r.month.transfers = 0;
      if (r.lastWeek) r.lastWeek.transfers = r.lastWeek.transfers ?? 0;
    }
    return s;
  },
  // v5 -> v6: planes can change routes after landing.
  5: (s) => {
    for (const plane of s.planes) plane.pendingRoute = null;
    return s;
  },
};

export function migrate(data) {
  let s = data;
  if (s.saveVersion > SAVE_VERSION) {
    throw new Error('Spielstand stammt aus einer neueren Version');
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Keine Migration von Version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
