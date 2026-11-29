// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { CITIES } from './geo.js';
import { dailyUpdate } from './demand.js';
import { updatePlanes } from './flights.js';

export const SAVE_VERSION = 3;
const DAY_EPS = 1e-6; // float drift of the accumulated day counter

function emptyWeek() {
  return { revenue: 0, fuel: 0, maintenance: 0, slots: 0, overhead: 0, delivered: 0, gaveUp: 0, rejected: 0 };
}

export function createAirport(since = 0) {
  return { waiting: [], acc: {}, full: false, overload: 0, since };
}

export function createState(seed = Date.now()) {
  const unlocked = CITIES.slice(0, CONFIG.cities.startCount).map((c) => c.id);
  const airports = {};
  for (const id of unlocked) airports[id] = createAirport();
  return {
    saveVersion: SAVE_VERSION,
    seed,
    rng: seedRng(seed),
    tick: 0,
    day: 0, // game days since start (float)
    lastDay: 0, // last processed whole day
    cash: CONFIG.economy.startCash,
    reputation: CONFIG.reputation.start,
    unlocked,
    nextUnlockDay: CONFIG.cities.unlockEveryDays,
    airports,
    routes: [],
    planes: [],
    nextId: 1,
    week: emptyWeek(),
    lastWeek: null,
    stats: { delivered: 0, gaveUp: 0, rejected: 0, flights: 0 },
    negativeWeeks: 0,
    over: null, // { reason, day } once the game has ended
    events: [], // { id, day, text } – UI shows new ones as toasts
    nextEventId: 1,
  };
}

export function isOver(state) {
  return state.over !== null;
}

export function pushEvent(state, text) {
  state.events.push({ id: state.nextEventId++, day: state.day, text });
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

export function weekSettlement(state) {
  const E = CONFIG.economy;
  const w = state.week;
  for (const p of state.planes) w.maintenance += CONFIG.planes[p.type].maintenancePerWeek;
  w.slots += state.routes.length * E.slotFeePerWeek;
  w.overhead += E.overheadPerWeek;
  state.cash -= w.maintenance + w.slots + w.overhead;

  const weekNo = Math.round(state.day / CONFIG.time.daysPerWeek);
  if (w.delivered === 0 && weekNo > CONFIG.reputation.graceWeeks) {
    changeReputation(state, CONFIG.reputation.idleWeek);
    pushEvent(state, `Diese Woche keine Passagiere. Die Reputation sinkt um ${-CONFIG.reputation.idleWeek}.`);
  }

  for (const r of state.routes) {
    r.lastWeek = r.week;
    r.week = { pax: 0, revenue: 0, fuel: 0, seats: 0, boarded: 0 };
  }
  w.profit = w.revenue - w.fuel - w.maintenance - w.slots - w.overhead;
  state.lastWeek = w;
  state.week = emptyWeek();

  if (state.cash < 0) {
    state.negativeWeeks += 1;
    if (state.negativeWeeks >= E.bankruptWeeks) endGame(state, 'bankrupt');
    else pushEvent(state, 'Die Kasse ist negativ. Ist sie nächste Woche noch negativ, bist du pleite.');
  } else {
    state.negativeWeeks = 0;
  }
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
  const dDays = dt / CONFIG.time.secondsPerDay;
  state.day += dDays;
  updatePlanes(state, dDays);
  while (!state.over && state.day >= state.lastDay + 1 - DAY_EPS) {
    state.lastDay += 1;
    dailyUpdate(state);
    if (state.lastDay % CONFIG.time.daysPerWeek === 0) weekSettlement(state);
  }
}
