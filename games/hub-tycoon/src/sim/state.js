// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { weeklySlotFee } from './network-cost.js';
import { seedRng } from '../engine/rng.js';
import { CITIES, CITY } from './geo.js';
import { rivalPrice, updateCompetition } from './competition.js';
import { addWaiting, dailyUpdate, spreadArrivals } from './demand.js';
import { updatePlanes } from './flights.js';

import { createDevelopment, recordProfit } from './development.js';
import { createPlane, planeCosts } from './fleet.js';
import { scenarioFor, scenarioProgress } from './scenarios.js';
import { newUpgrades } from './airport.js';
import { initCompany, loanPayment, recordCompanyValue, routeProfit, weakestRoute, weeklyOverhead } from './finance.js';

import { initYearReport, settleYearWeek } from './year-report.js';
import { createProgress } from './progress.js';
import { createWishes } from './wishes.js';
import { createSwings } from './swings.js';

export const SAVE_VERSION = 33;
const DAY_EPS = 1e-6; // float drift of the accumulated day counter

function emptyWeek() {
  // invest, sales and loan are cash movements outside the profit: purchases, sold aircraft, a loan paid out.
  return { revenue: 0, bonus: 0, fuel: 0, maintenance: 0, leasing: 0, slots: 0, hubs: 0, overhead: 0, loanInterest: 0, loanPrincipal: 0,
    invest: 0, sales: 0, loan: 0, delivered: 0, gaveUp: 0, rejected: 0, transfers: 0 };
}

export function emptyRouteStats() {
  return { pax: 0, revenue: 0, fuel: 0, fixed: 0, seats: 0, boarded: 0, transfers: 0, flights: 0 };
}

/** Add to a route's weekly and monthly statistics. */
export function routeAdd(route, key, n) {
  route.week[key] += n;
  route.month[key] += n;
}

export function createAirport(since = 0, rhythm = false) {
  return { upgrades: newUpgrades(), waiting: [], acc: {}, full: false, overload: 0, since,
    ...(rhythm ? { connection: null } : {}) };
}

export function createNewGame(mode = 'free', seed = Date.now(), profile = 'classic') {
  return createState(seed, mode, mode === 'free', profile);
}

export function createState(seed = Date.now(), mode = 'free', quietStart = false, profile = 'classic') {
  const scenario = scenarioFor(mode);
  const startingCities = scenario?.cities ?? (quietStart ? CONFIG.earlyGame.cities : null);
  const unlocked = startingCities ? [...startingCities] : CITIES.slice(0, CONFIG.cities.startCount).map(c => c.id);
  const aircraft = scenario?.aircraft ?? (quietStart ? CONFIG.earlyGame.aircraft : null);
  const rhythm = quietStart || Boolean(scenario);
  const airports = {};
  for (const id of unlocked) airports[id] = createAirport(0, rhythm);
  const state = {
    saveVersion: SAVE_VERSION,
    mode: scenario ? mode : 'free',
    profile: Object.hasOwn(CONFIG.profiles, profile) ? profile : 'classic',
    quietStart,
    seed,
    rng: seedRng(seed),
    tick: 0,
    day: 0, // game days since start (float)
    secondsPerDay: CONFIG.time.secondsPerDay,
    chapterRules: Boolean(scenario),
    rhythm,
    arrivalTick: 0,
    scenarioEndDay: scenario?.days ?? null,
    lastDay: 0, // last processed whole day
    cash: scenario?.startCash ?? (quietStart ? CONFIG.economy.startCash : CONFIG.economy.sandboxCash),
    loanBalance: 0,
    development: createDevelopment(),
    // Sandbox states (no starter aircraft) have no milestone ladder.
    progress: quietStart || scenario ? createProgress(0, !scenario) : null,
    reputation: CONFIG.reputation.start,
    service: { happy: 0, unhappy: 0 }, // smoothed counters for the service quote
    unlocked,
    nextUnlockDay: rhythm ? CONFIG.cities.rhythm.firstDay : CONFIG.cities.unlockEveryDays,
    airports,
    routes: [],
    closedRoutes: [], // routes closed in the running report period: their numbers stay in the report
    competition: null,
    competitionPlan: null,
    rivalBackOn: 0, // day of the player when a beaten rival looks for a new route
    wishes: quietStart && !scenario ? createWishes() : null, // passenger wishes, free game only
    swings: null, // demand swings, set below for games with `rules.swings`
    planes: aircraft ? [createPlane(1, aircraft, 0)] : [],
    hubs: [], // city ids with hub status
    nextId: aircraft ? 2 : 1,
    week: emptyWeek(),
    lastWeek: null,
    month: emptyWeek(),
    lastMonth: null, // { totals, routes: [{ id, a, b, pax, revenue, fuel, fixed, costs, profit, load }] }
    monthNo: 0,
    stats: { delivered: 0, gaveUp: 0, rejected: 0, flights: 0, atlantic: 0 }, // atlantic: travellers carried across the ocean
    negativeWeeks: 0,
    over: null, // { reason, day } once the game has ended
    events: [], // { id, day, text, cityId? } – UI shows new ones as toasts
    nextEventId: 1,
  };
  if (scenario?.longHaul) {
    state.development.upgrades.widebody = true;
    const [a, b] = scenario.cities;
    addWaiting(airports[a], b, b, scenario.longHaul.waitingAtStart, 0);
    addWaiting(airports[b], a, a, scenario.longHaul.waitingAtStart, 0);
  }
  state.swings = createSwings(state);
  return initYearReport(initCompany(state, scenario?.valueTarget));
}

export function isOver(state) {
  return state.over !== null;
}

export function pushEvent(state, text, cityId, kind) {
  const event = { id: state.nextEventId++, day: state.day, text };
  if (cityId) event.cityId = cityId;
  if (kind) event.kind = kind;
  state.events.push(event);
  if (state.events.length > 20) state.events.shift();
}

export function routeById(state, id) {
  return state.routes.find((r) => r.id === id) ?? null;
}

export function planesOnRoute(state, routeId) {
  return state.planes.filter((p) => p.route === routeId);
}

export function waitingTotal(airport) {
  let n = 0;
  for (const b of airport.waiting) n += b.n;
  return n;
}

/** Passengers at `at` whose next flight goes to `next` (final destination or transfer). */
export function waitingFor(state, at, next) {
  let n = 0;
  for (const b of state.airports[at]?.waiting ?? []) if (b.next === next) n += b.n;
  return n;
}

/** One day's share of a weekly amount. Seven shares add up to the exact weekly amount. */
export function dailyShare(weekly, day) {
  const { daysPerWeek } = CONFIG.time;
  const share = Math.floor(weekly / daysPerWeek);
  return day % daysPerWeek === 0 ? weekly - share * (daysPerWeek - 1) : share;
}

/**
 * Fixed costs run every day (maintenance, leasing, slots, hubs, administration).
 * A purchase can therefore never spend money that the week-end bill still needs.
 */
export function chargeFixedCosts(state) {
  const E = CONFIG.economy;
  const w = state.week;
  const day = state.lastDay;
  let total = 0;
  for (const p of state.planes) {
    const route = p.route !== null ? routeById(state, p.route) : null;
    const { maintenance, leaseWeek } = planeCosts(state, p.type, route);
    // In the hangar an aircraft needs no maintenance; its lease rate runs on (Gesellschafter 20.12.).
    const upkeep = route ? dailyShare(maintenance, day) : 0;
    const rent = p.leased ? dailyShare(leaseWeek, day) : 0;
    w.maintenance += upkeep;
    w.leasing += rent;
    total += upkeep + rent;
    if (route) routeAdd(route, 'fixed', upkeep + rent);
  }
  const slot = dailyShare(weeklySlotFee(state), day);
  for (const r of state.routes) routeAdd(r, 'fixed', slot);
  const slots = state.routes.length * slot;
  const overhead = dailyShare(weeklyOverhead(state), day);
  const hubs = state.hubs.length * dailyShare(CONFIG.network.hubFeePerWeek, day);
  w.slots += slots;
  w.overhead += overhead;
  w.hubs += hubs;
  state.cash -= total + slots + overhead + hubs;
}

export function weekSettlement(state) {
  const E = CONFIG.economy;
  const w = state.week;
  let hangarLoss = null;
  for (const p of state.planes) {
    if (p.route !== null) continue;
    const fixed = p.leased ? planeCosts(state, p.type, null).leaseWeek : 0;
    if (fixed > (hangarLoss?.loss ?? 0)) hangarLoss = { kind: 'hangar', id: p.id, type: p.type, loss: fixed };
  }
  const payment = loanPayment(state.loanBalance);
  w.loanInterest = payment.interest;
  w.loanPrincipal = payment.principal;
  state.loanBalance -= w.loanPrincipal;
  state.cash -= w.loanInterest + w.loanPrincipal;

  const weekNo = Math.round(state.day / CONFIG.time.daysPerWeek);
  if (w.delivered === 0 && weekNo > CONFIG.reputation.graceWeeks) {
    changeReputation(state, CONFIG.reputation.idleWeek);
    pushEvent(state, `Heute keine Passagiere. Die Reputation sinkt um ${-CONFIG.reputation.idleWeek}.`);
  }

  for (const r of state.routes) {
    r.lastWeek = r.week;
    r.week = emptyRouteStats();
  }
  const routeLoss = weakestRoute(state.routes);
  w.lossSource = (hangarLoss?.loss ?? 0) > (routeLoss?.loss ?? 0) ? hangarLoss : routeLoss;

  const rival = updateCompetition(state, weekNo);
  if (rival) {
    const route = `${CITY[rival.a].name}–${CITY[rival.b].name}`;
    const ticket = `${rivalPrice(rival.a, rival.b)} €`;
    const message = rival.kind === 'announced' ? `plant ${route} in ${CONFIG.competition.leadWeeks} Tagen, Ticket ${ticket}.`
      : rival.kind === 'started' ? `fliegt jetzt ${route} für ${ticket}. Bist du ${CONFIG.competition.beatDays} Tage nicht teurer, gibt sie auf.`
        : `gibt ${route} auf. Dein Preis darf wieder steigen.`;
    pushEvent(state, `${CONFIG.competition.name} ${message}`);
  }
  w.profit = w.revenue + (w.bonus ?? 0) - w.fuel - w.maintenance - w.leasing - w.slots - w.hubs - w.overhead - w.loanInterest;
  const earned = recordProfit(state, w.profit, weekNo);
  if (earned) pushEvent(state, 'Monatsgewinn: +' + earned + (earned === 1 ? ' Entwicklungspunkt.' : ' Entwicklungspunkte.'));
  state.lastWeek = w;
  recordCompanyValue(state);
  settleYearWeek(state, weekNo, w);
  state.week = emptyWeek();
  for (const k of Object.keys(state.month)) state.month[k] += w[k] ?? 0;
  if (weekNo % CONFIG.report.weeksPerMonth === 0) monthSettlement(state);

  if (state.cash < 0) {
    state.negativeWeeks += 1;
    if (state.negativeWeeks >= E.bankruptWeeks) endGame(state, 'bankrupt');
  } else {
    state.negativeWeeks = 0;
  }
}

/** Close the month: snapshot per-route results for the report panel. */
export function monthSettlement(state) {
  const m = state.month;
  m.profit = m.revenue + (m.bonus ?? 0) - m.fuel - m.maintenance - m.leasing - m.slots - m.hubs - m.overhead - m.loanInterest;
  const routes = [...state.routes, ...state.closedRoutes].map((r) => {
    const s = r.month;
    const costs = s.fuel + s.fixed;
    return {
      id: r.id, a: r.a, b: r.b, colorIndex: r.colorIndex,
      pax: s.pax, revenue: s.revenue, fuel: s.fuel, fixed: s.fixed, costs, profit: routeProfit(s),
      load: s.seats > 0 ? s.boarded / s.seats : 0,
    };
  });
  for (const r of state.routes) r.month = emptyRouteStats();
  state.closedRoutes = [];
  state.monthNo += 1;
  // cashEnd: the account at the moment of the report, so the report can show start → end.
  state.lastMonth = { no: state.monthNo, totals: m, routes, cashEnd: state.cash };
  state.month = emptyWeek();
  const sign = m.profit >= 0 ? '+' : '−';
  pushEvent(state, `Wochenbilanz ${state.monthNo}: ${sign}${Math.round(Math.abs(m.profit) / 1000).toLocaleString('de-DE')} Tsd. €`);
}

/** Delivered passengers count as happy. */
export function noteHappy(state, n) {
  state.service.happy += n;
}

/** Passengers who gave up, were stranded or turned away at an overloaded airport. */
export function noteUnhappy(state, n) {
  state.service.unhappy += n;
}

export function serviceQuote(state) {
  const { happy, unhappy } = state.service;
  return happy + unhappy > 0 ? happy / (happy + unhappy) : null;
}

/** Daily: move reputation toward the target given by the service quote. */
export function updateReputation(state) {
  const R = CONFIG.reputation;
  const q = serviceQuote(state);
  if (q !== null) {
    const target = R.max * Math.max(0, Math.min(1, (q - R.quoteFloor) / (R.quoteFull - R.quoteFloor)));
    changeReputation(state, (target - state.reputation) * R.driftPerDay);
  }
  state.service.happy *= R.memory;
  state.service.unhappy *= R.memory;
}

export function changeReputation(state, delta) {
  state.reputation = Math.max(0, Math.min(CONFIG.reputation.max, state.reputation + delta));
  if (state.reputation <= 0) endGame(state, 'reputation');
}

export function endGame(state, reason) {
  if (state.over) return;
  state.over = { reason, day: state.day };
}

/** Advance the simulation by dt real seconds. Must stay deterministic. */
export function step(state, dt) {
  if (state.over) return;
  state.tick += 1;
  const scenario = scenarioFor(state.mode);
  const endDay = scenario ? state.scenarioEndDay ?? scenario.days : null;
  const elapsed = dt / state.secondsPerDay;
  const dDays = endDay === null ? elapsed : Math.min(elapsed, Math.max(0, endDay - state.day));
  state.day += dDays;
  updatePlanes(state, dDays);
  const arrivalsPerDay = state.rhythm ? CONFIG.demand.arrivalsPerDay : 1;
  while (!state.over && state.day >= (state.arrivalTick + 1) / arrivalsPerDay - DAY_EPS) {
    state.arrivalTick += 1;
    if (state.rhythm) spreadArrivals(state);
    if (state.arrivalTick % arrivalsPerDay !== 0 || state.over) continue;
    state.lastDay = Math.floor(state.arrivalTick / arrivalsPerDay);
    dailyUpdate(state);
    if (!state.over) updateReputation(state);
    if (!state.over) chargeFixedCosts(state);
    if (state.lastDay % CONFIG.time.daysPerWeek === 0) weekSettlement(state);
    if (!state.over && endDay !== null && state.lastDay >= endDay) {
      const { stars } = scenarioProgress(state);
      state.day = endDay;
      state.over = { reason: 'scenario', day: state.day, stars };
    }
  }
}
