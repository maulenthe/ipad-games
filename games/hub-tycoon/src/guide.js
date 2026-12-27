// What the game should explain right now. Pure: reads the state, returns a step as data, holds no words and draws nothing.
// main.js keeps the clock of a step (CONFIG.guide: hold, time, nudge), texts.js holds its sentence, render.js and ui.js its mark.
//
// A step: { id, cities?: [from, to], plane?, route?, city? }
import { CONFIG } from './config.js';
import { distanceKm } from './sim/geo.js';
import { nextRoute, planeNeed, reachable, waitingFor } from './sim/network.js';
import { hallOf, levelOf } from './sim/state.js';
import { buildPrice, planePrice } from './sim/actions.js';

const isParked = (p) => p.route === null && p.at === null;
const planesOn = (state, route) => state.planes.filter((p) => p.route === route.id);

/** Travellers at the ends of a route who have no way at all. */
function strandedAt(state, route) {
  let n = 0;
  for (const id of [route.a, route.b]) for (const dest of state.cities[id].waiting) if (!reachable(state, id, dest)) n += 1;
  return n;
}

/**
 * The aircraft that is missed least: from the route with the most aircraft, then the fewest travellers.
 * The last aircraft of a route moves only if more than `need` travellers wait for it elsewhere – so the guide never sends one aircraft to and fro.
 */
function spare(state, target, need = 0) {
  let best = null; let bestScore = -Infinity;
  for (const route of state.routes) {
    if (route.id === target.id) continue;
    const planes = planesOn(state, route);
    if (!planes.length) continue;
    const crowd = waitingFor(state, route);
    if (planes.length < 2 && crowd + 4 > need) continue;
    const score = planes.length * 100 - crowd;
    if (score > bestScore) { bestScore = score; best = planes.find((p) => !p.to) ?? planes[0]; }
  }
  return best;
}

/** A new city without a route, and its nearest neighbour. */
function alone(state) {
  const ids = Object.keys(state.cities);
  const id = ids.find((c) => !state.routes.some((r) => r.a === c || r.b === c));
  if (!id || ids.length < 2) return null;
  const near = ids.filter((c) => c !== id).sort((x, y) => distanceKm(id, x) - distanceKm(id, y))[0];
  return [near, id];
}

/** The fullest airport whose ring runs, and the route its travellers wait for. */
function trouble(state) {
  const hot = Object.keys(state.cities).filter((id) => state.cities[id].ring > 0)
    .sort((x, y) => state.cities[y].ring - state.cities[x].ring)[0];
  if (!hot) return null;
  const count = new Map();
  for (const dest of state.cities[hot].waiting) { const r = nextRoute(state, hot, dest); if (r) count.set(r, (count.get(r) ?? 0) + 1); }
  const route = [...count].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
  return { city: hot, route };
}

/** What every level asks for when it is missing: a first route, a route to a new city, a use for a free aircraft, an aircraft for a route. */
function basics(state) {
  const ids = Object.keys(state.cities);
  if (!state.routes.length) return ids.length > 1 ? { id: 'route', cities: [ids[0], ids[1]] } : null;
  const parked = state.planes.find(isParked);
  const lonely = alone(state);
  // plane: an aircraft waits below for the new route; without one the sentence says where to take one from.
  if (lonely) return { id: 'city', cities: lonely, plane: Boolean(parked) };
  // Only a route without an aircraft that would be used: nobody is sent to fly an aircraft where no one waits (network.js planeNeed).
  const wanted = planeNeed(state);
  const empty = wanted?.kind === 'empty' ? wanted.route : null;
  if (parked) {
    const route = empty ?? state.routes.reduce((x, y) => (waitingFor(state, y) > waitingFor(state, x) ? y : x));
    return { id: 'park', plane: parked.id, route: route.id, n: waitingFor(state, route), k: state.planes.filter(isParked).length }; // n: the reason for this route; k: free aircraft below
  }
  if (empty) {
    const plane = spare(state, empty, strandedAt(state, empty));
    // No aircraft to spare: the route can wait for one, or be closed – the player must know that a tap does that.
    if (!plane) return { id: 'close', route: empty.id, wanted: true };
    const hot = [empty.a, empty.b].filter((id) => state.cities[id].ring > 0).sort((x, y) => state.cities[y].ring - state.cities[x].ring)[0];
    return hot ? { id: 'ring', city: hot, plane: plane.id, route: empty.id } : { id: 'empty', plane: plane.id, route: empty.id };
  }
  // A route nobody would take stands without an aircraft: it can be closed (said once), nothing else is advised.
  const idle = state.routes.find((r) => !planesOn(state, r).length);
  return idle ? { id: 'close', route: idle.id, wanted: false } : null;
}

/** An airport overflows although its route is flown: one more aircraft for that route. */
function rescue(state, from = 0) {
  const t = trouble(state);
  if (!t?.route || state.cities[t.city].ring < from) return null;
  const plane = spare(state, t.route);
  return plane ? { id: 'ring', city: t.city, plane: plane.id, route: t.route.id } : null;
}

const fullest = (state) => Object.keys(state.cities).reduce((x, y) => (state.cities[y].waiting.length > state.cities[x].waiting.length ? y : x));

/**
 * The guided first flight. `seen` holds the ids of sentences that only stand for a while and are over.
 * Order: what the travellers want and the first move (one sentence, at once) → what it does → the goal → reward →
 * danger → how to lose → how the stars are counted → how to win.
 */
export function introStep(state, seen) {
  if (state.over || state.choice) return null;
  const need = basics(state);
  if (need?.id === 'route') return need;
  // The first ring: the clock holds, and the rules are said before they strike – how to lose, then what the marks on the ring cost.
  const hot = trouble(state);
  if ((hot || state.peak > 0) && !seen.has('full')) return { id: 'full', city: hot?.city ?? fullest(state) };
  if (seen.has('full') && !seen.has('lose')) return { id: 'lose', city: hot?.city ?? fullest(state) };
  if (seen.has('lose') && !seen.has('stars')) return { id: 'stars', city: hot?.city ?? null };
  // What the first route does comes before the spare aircraft: one thing at a time.
  if (need && need.id !== 'park') return need;
  if (!state.delivered) return { id: 'fly', plane: state.planes.find((p) => p.route !== null)?.id ?? null };
  if (!seen.has('goal')) return { id: 'goal' };
  if (!seen.has('shape') && state.cities[fullest(state)].waiting.length) return { id: 'shape', city: fullest(state) };
  if (need) return need;
  const help = rescue(state, 0.3);
  if (help) return help;
  if (!seen.has('win') && (seen.has('stars') || state.delivered * 2 >= levelOf(state).goal)) return { id: 'win' };
  return null;
}

/**
 * A level after the guided flight. `tips` holds what was said before, `idle` the seconds since the player last did something.
 * New things are said once, at their first moment. What is missing shows itself again after CONFIG.guide.nudge seconds.
 */
export function levelStep(state, tips, idle) {
  if (state.over || state.choice) return null;
  const level = levelOf(state);
  const fresh = (id) => !tips[id];
  // Who skipped the guided flight learns at the first ring what a full one means.
  if (fresh('danger')) { const t = trouble(state); if (t) return { id: 'danger', city: t.city }; }
  let need = basics(state);
  // Advice must fit the situation (blind test 3) – a wrong one is worse than none.
  // A free aircraft is urged onto a route only where enough travellers wait; with fewer it would fly empty and cost money.
  if (need?.id === 'park' && need.n < CONFIG.guide.parkFrom && !trouble(state)) need = null;
  // A route without an aircraft and none to spare: buy one if the till pays for it. Otherwise nothing is urged;
  // that such a route can be closed is said once.
  if (need?.id === 'close') {
    const type = level.shop?.find((t) => state.cash >= planePrice(state, t));
    need = type && need.wanted ? { id: 'buyFor', route: need.route, type } : fresh('close') ? { id: 'close', route: need.route } : null;
  }
  if (need?.id === 'buyFor') return need;
  // An aircraft can be spared elsewhere – and the till could pay for a new one: the sentence names both ways.
  const canBuy = Boolean(level.shop?.some((t) => state.cash >= planePrice(state, t)));
  if (need?.id === 'empty' || need?.id === 'city' || need?.id === 'ring') need.buy = canBuy;
  // The basics of the guided flight come back only when the player waits.
  if (need && (idle >= CONFIG.guide.nudge || (fresh(need.id) && Object.hasOwn(CONFIG.tips, need.id)))) return need;
  if (fresh('ring')) { const help = rescue(state); if (help) { help.buy = canBuy; return help; } }
  if (level.money !== undefined && fresh('cash')) return { id: 'cash' };
  if (level.money !== undefined && fresh('broke') && state.cash === 0 && state.bought) return { id: 'broke' };
  if (level.shop?.includes('jumbo') && fresh('jumbo')) return { id: 'jumbo' };
  if (level.build && fresh('build') && !state.built && state.cash >= buildPrice(state, 'terminal')) {
    const ids = Object.keys(state.cities);
    const city = ids.reduce((x, y) => (state.cities[y].waiting.length / hallOf(state, y) > state.cities[x].waiting.length / hallOf(state, x) ? y : x));
    if (state.cities[city].waiting.length >= hallOf(state, city) * CONFIG.airport.rushAt) return { id: 'build', city };
  }
  // Buying is shown when it would help: an airport fills up. Before that a new aircraft would fly empty and cost money.
  const filling = Object.keys(state.cities).some((id) => state.cities[id].waiting.length >= hallOf(state, id) * CONFIG.airport.rushAt);
  if (level.shop && fresh('buy') && !state.bought && state.routes.length && filling) {
    const type = level.shop.find((t) => state.cash >= planePrice(state, t));
    if (type) return { id: 'buy', type };
  }
  if (fresh('profit')) { const route = state.routes.find((r) => r.profit !== 0); if (route) return { id: 'profit', route: route.id }; }
  return null;
}
