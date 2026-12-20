// Player bots for the first minutes of a new airline (not a test file itself).
// Time is measured in real seconds at 1×, the way a player experiences it.
import { CONFIG } from '../src/config.js';
import { createNewGame, isOver, step, waitingTotal } from '../src/sim/state.js';
import { applyAction, routeOpeningCost } from '../src/sim/actions.js';
import { upgradePrice } from '../src/sim/airport.js';
import { capacity, weeklyDemand } from '../src/sim/demand.js';
import { canServe, planeCosts, seatsPerWeek } from '../src/sim/fleet.js';
import { distanceKm, pairKey } from '../src/sim/geo.js';

const DT = 1 / CONFIG.sim.tickRate;
const THINK_SECONDS = 2; // the bot looks at the map every two seconds
const STARTER = CONFIG.earlyGame.aircraft;

function waitingOn(state, route) {
  let n = 0;
  for (const [from, to] of [[route.a, route.b], [route.b, route.a]]) {
    for (const group of state.airports[from].waiting) if (group.next === to) n += group.n;
  }
  return n;
}

function planesOn(state, route) {
  return state.planes.filter(plane => plane.route === route.id);
}

/** Share of the weekly demand that the current aircraft of a route can carry. */
function coverage(state, route) {
  const demand = weeklyDemand(state, route.a, route.b, route.price) + weeklyDemand(state, route.b, route.a, route.price);
  return seatsPerWeek(route, planesOn(state, route), state) / Math.max(1, demand);
}

function bestNewRoute(state) {
  const exists = new Set(state.routes.map(route => pairKey(route.a, route.b)));
  const connected = new Set(state.routes.flatMap(route => [route.a, route.b]));
  let best = null;
  for (const a of state.unlocked) {
    for (const b of state.unlocked) {
      if (a >= b || exists.has(pairKey(a, b))) continue;
      if (connected.size && !connected.has(a) && !connected.has(b)) continue;
      if (!canServe({ a, b }, CONFIG.planes[STARTER])) continue;
      // A city without any route comes first, then the strongest market.
      const fresh = !connected.has(a) || !connected.has(b) ? 1 : 0;
      const score = fresh * 1e6 + weeklyDemand(state, a, b) - distanceKm(a, b) / 100;
      if (!best || score > best.score) best = { a, b, score };
    }
  }
  return best;
}

function neediestRoute(state, type) {
  let best = null;
  for (const route of state.routes) {
    if (!canServe(route, CONFIG.planes[type])) continue;
    const need = waitingOn(state, route) / CONFIG.planes[type].seats - 2 * planesOn(state, route).length;
    const empty = planesOn(state, route).length === 0 ? 1000 : 0;
    const score = empty + need - coverage(state, route) * 2;
    if (!best || score > best.score) best = { route, score };
  }
  return best;
}

/** A sensible player: connect, fill routes, add aircraft where people wait, relieve full terminals. */
function activeTurn(state, log, financing = 'buy') {
  const act = (action, note) => {
    const result = applyAction(state, action);
    if (result.ok) log.push({ ...note, type: action.type });
    return result;
  };
  const leased = financing === 'lease';
  const price = leased ? planeCosts(state, STARTER).signing : CONFIG.planes[STARTER].price;
  const routeCost = routeOpeningCost(state);
  const reserve = leased ? 70_000 : 10_000;
  if (!state.routes.length) {
    const first = bestNewRoute(state);
    if (first) act({ type: 'openRoute', a: first.a, b: first.b }, {});
  }
  const idle = state.planes.find(plane => plane.route === null);
  if (idle) {
    const target = neediestRoute(state, idle.type);
    if (target) { act({ type: 'assignPlane', routeId: target.route.id, planeId: idle.id }, {}); return; }
  }
  for (const city of state.unlocked) {
    const airport = state.airports[city];
    if (!airport.full) continue;
    const cost = upgradePrice(city, airport.upgrades, 'terminal');
    if (cost !== null && state.cash >= cost + routeCost && act({ type: 'upgradeAirport', city, kind: 'terminal' }, {}).ok) return;
  }
  // Re-plan: a route with far too many seats gives an aircraft to a route that lacks seats, or returns a leased one.
  for (const route of state.routes) {
    const planes = planesOn(state, route).filter(plane => plane.pendingRoute === null);
    if (planes.length < 2 || coverage(state, route) * (planes.length - 1) / planes.length < 1.15) continue;
    const plane = planes.find(item => item.leased) ?? planes[0];
    const short = state.routes.find(other => other !== route && coverage(state, other) < 0.8 && canServe(other, CONFIG.planes[plane.type]));
    if (short) { act({ type: 'movePlane', planeId: plane.id, routeId: short.id }, {}); return; }
    if (plane.leased && plane.mode !== 'air') {
      plane.route = route.id;
      if (applyAction(state, { type: 'unassignPlane', routeId: route.id }).ok) {
        const parked = state.planes.find(item => item.route === null && item.leased);
        if (parked) act({ type: 'sellPlane', planeId: parked.id }, {});
      }
      return;
    }
  }
  // A lease-first player preserves liquidity and stops taking new contracts once ten planes are flying.
  if (leased && state.planes.length >= 10) return;
  // Grow: every existing route is covered -> open the best new route, otherwise add an aircraft where people wait.
  const weakest = state.routes.reduce((low, route) => Math.min(low, coverage(state, route)), Infinity);
  const candidate = bestNewRoute(state);
  if (candidate && weakest >= 0.6 && state.cash >= price + routeCost + reserve) {
    const opened = act({ type: 'openRoute', a: candidate.a, b: candidate.b }, {});
    if (opened.ok) act({ type: 'addPlane', routeId: opened.routeId, planeType: STARTER, leased }, {});
    return;
  }
  if (state.cash >= price + reserve) {
    const target = neediestRoute(state, STARTER);
    if (target && coverage(state, target.route) < 1.1) act({ type: 'addPlane', routeId: target.route.id, planeType: STARTER, leased }, {});
  }
}

/** A passive player opens the first route, sets the starter aircraft and never acts again. */
function passiveTurn(state, log) {
  if (state.routes.length) return;
  activeTurn(state, log);
}

/** Build a small four-aircraft network, then leave it alone for the rest of the chapter. */
function settledTurn(state, log) {
  if (state.routes.length >= 3) return;
  if (state.planes.length < 4) return activeTurn(state, log);
  const candidate = bestNewRoute(state);
  const spare = state.planes.find(plane => plane.route !== null
    && state.planes.filter(other => other.route === plane.route).length > 1);
  if (!candidate || !spare || state.cash < routeOpeningCost(state)) return;
  const opened = applyAction(state, { type: 'openRoute', a: candidate.a, b: candidate.b });
  if (!opened.ok) return;
  log.push({ type: 'openRoute' });
  if (applyAction(state, { type: 'movePlane', routeId: opened.routeId, planeId: spare.id }).ok) log.push({ type: 'movePlane' });
}

/** A greedy player opens every possible route at once and spreads too few aircraft. */
function overstretchedTurn(state, log) {
  for (;;) {
    const candidate = bestNewRoute(state);
    if (!candidate || state.cash < routeOpeningCost(state)) break;
    if (!applyAction(state, { type: 'openRoute', a: candidate.a, b: candidate.b }).ok) break;
    log.push({ type: 'openRoute' });
  }
  const idle = state.planes.find(plane => plane.route === null);
  if (idle && state.routes.length) applyAction(state, { type: 'assignPlane', routeId: state.routes[0].id, planeId: idle.id });
}

/** „Lease 2 Flugzeuge und warte“ (Gesellschafter 20.12.): first route, starter aircraft, two leased aircraft, then nothing. */
function lazyTurn(state, log) {
  if (state.planes.length >= 3) return;
  if (!state.routes.length) { activeTurn(state, log, 'lease'); return; }
  // A second start city gets its own route when the money allows it, otherwise the aircraft joins the first route.
  const candidate = bestNewRoute(state);
  const fresh = candidate && state.routes.every(route => ![route.a, route.b].includes(candidate.a) || ![route.a, route.b].includes(candidate.b));
  const signing = planeCosts(state, STARTER).signing;
  let routeId = state.routes[0].id;
  if (fresh && state.unlocked.length > 2 && state.routes.length < 2 && state.cash >= routeOpeningCost(state) + signing) {
    const opened = applyAction(state, { type: 'openRoute', a: candidate.a, b: candidate.b });
    if (opened.ok) { routeId = opened.routeId; log.push({ type: 'openRoute' }); }
  }
  if (applyAction(state, { type: 'addPlane', routeId, planeType: STARTER, leased: true }).ok) log.push({ type: 'addPlane' });
}

const TURNS = { lazy: lazyTurn, active: activeTurn, passive: passiveTurn, settled: settledTurn, overstretched: overstretchedTurn, idle: () => {} };

/**
 * Play `seconds` of real time at 1×. Returns the state, the cash at the end of every minute,
 * the list of bot actions with their time and the first time each event happened.
 */
export function playMinutes({ strategy = 'active', seconds = 600, seed = 1, mode = 'free', financing = 'buy', observe = null } = {}) {
  const state = createNewGame(mode, seed);
  const turn = TURNS[strategy];
  const log = [];
  const cashByMinute = [];
  const profitByDay = [];
  const first = { landing: null, profitWeek: null, secondPlane: null, upgrade: null };
  const startCash = state.cash;
  observe?.(state, 'start', 0);
  let seen = 0;
  const steps = Math.round(seconds / DT);
  const think = Math.round(THINK_SECONDS / DT);
  const minute = Math.round(60 / DT);
  for (let i = 0; i < steps && !isOver(state); i++) {
    const t = i * DT;
    if (i % think === 0) {
      const cashBefore = state.cash;
      if (strategy === 'active') activeTurn(state, log, financing);
      else turn(state, log);
      observe?.(state, 'turn', state.cash - cashBefore);
      for (; seen < log.length; seen++) {
        log[seen].t = t;
        if (log[seen].type === 'upgradeAirport' && first.upgrade === null) first.upgrade = t;
      }
      if (first.secondPlane === null && state.planes.filter(plane => plane.route !== null).length >= 2) first.secondPlane = t;
    }
    step(state, DT);
    observe?.(state, 'step', 0);
    if (first.landing === null && state.week.revenue + (state.lastWeek?.revenue ?? 0) > 0) first.landing = t;
    if (first.profitWeek === null && state.lastWeek && state.lastWeek.profit > 0) first.profitWeek = t;
    if (state.lastWeek && state.lastWeek !== profitByDay.at(-1)) profitByDay.push(state.lastWeek);
    if ((i + 1) % minute === 0) cashByMinute.push(Math.round(state.cash));
  }
  return { state, log, cashByMinute, first, startCash, profitByDay: profitByDay.map(w => w.profit) };
}

export function terminalLoad(state) {
  return Math.max(...state.unlocked.map(id => waitingTotal(state.airports[id]) / capacity(id, state)));
}
