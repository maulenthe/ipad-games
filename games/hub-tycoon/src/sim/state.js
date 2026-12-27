// Game state and simulation step. Deterministic, no DOM.
import { CONFIG, SAVE_VERSION } from '../config.js';
import { seedRng, random, pick } from '../engine/rng.js';
import { distanceKm } from './geo.js';
import { levelById, starsFor } from './levels.js';
import { onTheWay } from './network.js';

const A = CONFIG.airport;

export function createGame(levelId = CONFIG.levels[0].id, seed = 7919) {
  const level = levelById(levelId);
  const state = {
    saveVersion: SAVE_VERSION, level: levelId, rng: seedRng(seed), time: 0, week: 0,
    cities: {}, routes: [], planes: [], nextId: 1, net: 0,
    hall: A.hall, ground: 1, cash: level.money ?? null, bought: 0, built: 0,
    delivered: 0, peak: 0, rush: null, rushes: 0, choice: null, over: null,
    events: [], eventId: 0,
  };
  for (const type of level.planes) addPlane(state, type);
  openCities(state, level);
  state.events.length = 0;
  return state;
}

export const levelOf = (state) => levelById(state.level);
export const routeById = (state, id) => state.routes.find((r) => r.id === id) ?? null;
export const planeById = (state, id) => state.planes.find((p) => p.id === id) ?? null;

export function emit(state, type, data = {}) {
  state.events.push({ id: ++state.eventId, type, ...data });
  if (state.events.length > 30) state.events.shift();
}

export function addPlane(state, type) {
  const plane = { id: state.nextId++, type, route: null, at: null, to: null, t: 0, wait: 0, load: [], paid: null };
  state.planes.push(plane);
  return plane;
}

/** Seats in the hall of one airport. */
export const hallOf = (state, id) => state.hall + state.cities[id].terminal * CONFIG.build.terminal.hall;

/** Seconds an aircraft of this type stays on the ground where it stands. */
export const groundTime = (state, plane) => CONFIG.planes[plane.type].ground * state.ground
  * (state.cities[plane.at]?.runway ? CONFIG.build.runway.ground : 1);

export const otherEnd = (route, city) => (route.a === city ? route.b : route.a);

/** An aircraft from the hangar starts where more travellers wait. */
export function placePlane(state, plane, route) {
  const at = state.cities[route.b].waiting.length > state.cities[route.a].waiting.length ? route.b : route.a;
  plane.at = at;
  plane.to = null;
  plane.t = 0;
  plane.wait = CONFIG.hangarStart;
}

function openCities(state, level) {
  const fresh = [];
  for (const [id, from, perMinute, crowd = 0] of level.cities) {
    if (state.cities[id] || state.time < from) continue;
    state.cities[id] = { waiting: [], ring: 0, spawn: 0.5, perMinute, terminal: 0, runway: 0 };
    state.net += 1;
    fresh.push(id, crowd);
    emit(state, 'city', { city: id });
  }
  // A crowd that waits from the first moment (guided flight). All cities of this moment are open before anyone picks a goal.
  for (let i = 0; i < fresh.length; i += 2) for (let n = 0; n < fresh[i + 1]; n++) arrive(state, fresh[i]);
}

/** Seconds of one week in this level. */
export const weekSeconds = (level) => level.week ?? CONFIG.weekSeconds;

/** Demand factor: grows steadily, the whole level long. */
export const demand = (state) => 1 + levelOf(state).growth * (state.time / 60);

function arrive(state, id) {
  const others = Object.keys(state.cities).filter((other) => other !== id);
  if (others.length) state.cities[id].waiting.push(pick(state, others));
}

function stepCities(state, dt, level) {
  const rate = demand(state) / 60;
  const top = level.safe ?? 1; // the guided flight cannot be lost: its rings stop short
  for (const id in state.cities) {
    const city = state.cities[id];
    city.spawn += city.perMinute * rate * (0.6 + 0.8 * random(state)) * dt;
    while (city.spawn >= 1) { city.spawn -= 1; arrive(state, id); }

    if (city.waiting.length > hallOf(state, id)) {
      if (city.ring === 0) emit(state, 'ring', { city: id });
      city.ring = Math.min(top, city.ring + dt / A.ringSeconds);
      state.peak = Math.max(state.peak, city.ring);
      if (city.ring >= 1) { finish(state, false, id); return; }
    } else if (city.ring > 0) city.ring = Math.max(0, city.ring - dt / A.drainSeconds);
  }
}

/** A crowd (trade fair, holidays): announced first, then many travellers for one airport. */
function stepRush(state, level, dt) {
  const rush = state.rush;
  if (!rush) {
    if (!level.rush || state.time < level.rushFrom + state.rushes * level.rush) return;
    state.rush = { city: pick(state, Object.keys(state.cities)), warn: CONFIG.rush.warnSeconds,
      left: level.rushSize + Math.floor(state.rushes / 3), due: 0 };
    state.rushes += 1;
    emit(state, 'rush', { city: state.rush.city });
    return;
  }
  if (rush.warn > 0) { rush.warn -= dt; return; }
  rush.due += CONFIG.rush.perSecond * dt;
  while (rush.due >= 1 && rush.left > 0) { rush.due -= 1; rush.left -= 1; arrive(state, rush.city); }
  if (rush.left <= 0) state.rush = null;
}

const ticket = (km) => CONFIG.money.ticketBase + CONFIG.money.ticketPerKm * km;

/** What one flight brings in: tickets of the travellers on board minus the cost of the flight. A whole number of thousand euros. */
export const flightProfit = (type, km, travellers) => Math.round(travellers * ticket(km) - CONFIG.planes[type].costPerKm * km);

/** Travellers leave the aircraft: at their goal, or to change here. */
export function unload(state, plane) {
  const city = plane.at;
  let arrived = 0;
  for (const dest of plane.load) {
    if (dest === city) arrived += 1; else state.cities[city].waiting.push(dest);
  }
  plane.load.length = 0;
  return arrived;
}

function board(state, plane, route) {
  const seats = CONFIG.planes[plane.type].seats;
  const { waiting } = state.cities[plane.at];
  const to = otherEnd(route, plane.at);
  let kept = 0;
  for (let i = 0; i < waiting.length; i++) {
    if (plane.load.length < seats && onTheWay(state, plane.at, to, waiting[i])) plane.load.push(waiting[i]);
    else waiting[kept++] = waiting[i];
  }
  waiting.length = kept;
}

function land(state, plane, level) {
  const km = distanceKm(plane.at, plane.to);
  // The flight belongs to the route it was flown for; a flight without travellers to a new route belongs to that one.
  const flown = routeById(state, plane.paid) ?? routeById(state, plane.route);
  const travellers = plane.load.length;
  plane.at = plane.to;
  plane.to = null;
  plane.t = 0;
  const arrived = unload(state, plane);
  state.delivered += arrived;
  let earned = 0;
  if (level.money !== undefined) {
    // Nobody goes bankrupt: the till never falls below 0, and the route books what the till really got.
    earned = Math.max(-state.cash, flightProfit(plane.type, km, travellers));
    state.cash += earned;
    if (flown) flown.profit += earned;
  }
  if (arrived || earned) emit(state, 'land', { city: plane.at, arrived, earned, route: flown?.id ?? null });
  plane.wait = groundTime(state, plane);
  if (state.delivered >= level.goal) finish(state, true);
}

function stepPlanes(state, dt, level) {
  for (const plane of state.planes) {
    if (plane.to) {
      plane.t += (CONFIG.planes[plane.type].kmPerSec * dt) / distanceKm(plane.at, plane.to);
      if (plane.t < 1) continue;
      land(state, plane, level);
      if (state.over) return;
      if (plane.route === null) plane.at = null; // called back to the hangar
      continue;
    }
    if (plane.route === null) continue;
    plane.wait -= dt;
    if (plane.wait > 0) continue;
    const route = routeById(state, plane.route);
    if (plane.at === route.a || plane.at === route.b) {
      const to = otherEnd(route, plane.at);
      // Aircraft on one route keep their distance instead of flying on top of each other.
      if (state.planes.some((p) => p.to === to && p.at === plane.at && p.paid === route.id && p.t < CONFIG.takeoffGap)) continue;
      board(state, plane, route);
      plane.to = to;
      plane.paid = route.id;
    } else { // moved to another route: fly to its nearer end, without travellers
      plane.to = distanceKm(plane.at, route.a) <= distanceKm(plane.at, route.b) ? route.a : route.b;
      plane.paid = null;
    }
    plane.t = 0;
  }
}

function stepWeek(state, level) {
  if (state.time < (state.week + 1) * weekSeconds(level)) return;
  state.week += 1;
  for (const route of state.routes) route.profit = 0;
  // So close to the goal a reward changes nothing any more: the week just turns.
  if (level.goal - state.delivered <= level.goal * CONFIG.lastStretch) { emit(state, 'noReward'); return; }
  state.choice = level.weekends[Math.min(state.week, level.weekends.length) - 1].slice();
  emit(state, 'weekend');
}

function finish(state, won, city = null) {
  state.over = { won, city, stars: won ? starsFor(state.peak) : 0 };
  emit(state, 'over');
}

/** Advance the world. A weekend choice or the end of the level stops the clock. */
export function step(state, dt) {
  if (state.over || state.choice) return;
  const level = levelOf(state);
  state.time += dt;
  openCities(state, level);
  stepRush(state, level, dt);
  stepCities(state, dt, level);
  if (state.over) return;
  stepPlanes(state, dt, level);
  if (!state.over) stepWeek(state, level);
}
