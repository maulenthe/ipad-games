// Shared fleet rules for actions, flight updates and the route panel.
import { CONFIG } from '../config.js';
import { rulesFor } from './rules.js';
import { hasDevelopment } from './development.js';
import { distanceKm } from './geo.js';
import { waitingFor } from './state.js';
import { featureUnlocked } from './progress.js';

import { turnaroundFactor } from './airport.js';

const AGE_EPS = 1e-6; // float drift of the accumulated day counter

/** `pendingRoute` of an aircraft that goes to the hangar after its landing (route ids start at 1). */
export const TO_HANGAR = 0;

/** Take an aircraft off its route. It stands in the hangar: no flights, no maintenance, the lease rate runs on. */
export function parkPlane(plane) {
  plane.route = null;
  plane.pendingRoute = null;
  plane.mode = 'ground';
  plane.t = 0;
  plane.wait = 0;
  plane.load = [];
}

export function createPlane(id, type, day, leased = false) {
  return { groundSince: day, acquiredDay: null, id, type, leased, route: null, from: null, to: null,
    mode: 'ground', t: 0, wait: 0, load: [], pendingRoute: null };
}

/** Flavour name of an aircraft. It follows from the id, so a save does not need to store it. */
export function planeName(plane) {
  const names = CONFIG.planeNames;
  return names[(plane.id * 7) % names.length];
}

/** Lease rate per day of the player. A chapter can set its own, dearer rate (`rules.leaseRate`). */
export function weeklyLeaseFee(type, state = null) {
  const rate = rulesFor(state)?.leaseRate ?? CONFIG.fleet.lease.weeklyRate;
  return Math.round(CONFIG.planes[type].price * rate);
}

export function legFuelCost(state, type, distance) {
  const factor = hasDevelopment(state, 'fuel') ? CONFIG.development.nodes.fuel.factor : 1;
  return Math.round(distance * CONFIG.planes[type].fuelPerKm * factor / 10) * 10; // a round number for the player
}

export function resaleAtAge(type, weeksOwned) {
  const model = CONFIG.planes[type];
  const { newResale, weeksToFloor } = CONFIG.fleet.depreciation;
  const elapsed = Math.min(weeksToFloor, Math.max(0, weeksOwned)) / weeksToFloor;
  return Math.round(model.price * (newResale + (model.resale - newResale) * elapsed));
}

export function planeResale(state, plane) {
  if (plane.leased) return 0;
  const age = plane.acquiredDay == null ? Infinity
    : Math.floor((state.day - plane.acquiredDay) / CONFIG.time.daysPerWeek + AGE_EPS);
  return resaleAtAge(plane.type, age);
}

export function planeCosts(state, type) {
  const model = CONFIG.planes[type];
  const lease = CONFIG.fleet.lease;
  const factor = hasDevelopment(state, 'contract') ? CONFIG.development.nodes.contract.factor : 1;
  const maintenance = Math.round(model.maintenancePerWeek * factor);
  return {
    purchase: model.price,
    signing: Math.round(model.price * lease.signingRate), leaseWeek: weeklyLeaseFee(type, state),
    maintenance,
  };
}

export function planeUnlocked(state, model) {
  if (model !== CONFIG.planes.turboprop && !featureUnlocked(state, 'jets')) return false;
  if (model === CONFIG.planes.widebody && hasDevelopment(state, 'widebody')) return true;
  const daysPerYear = CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear;
  return state.day >= ((model.unlockYear ?? 1) - 1) * daysPerYear;
}

/** The first aircraft in the hangar that can fly `route`, or undefined. */
export function idlePlaneFor(state, route) {
  return state.planes.find((p) => p.route === null && canServe(route, CONFIG.planes[p.type]));
}

export function canServe(route, model) {
  return distanceKm(route.a, route.b) <= model.range;
}

export function modelSeatsPerWeek(distance, model, turnaround = 1) {
  const legDays = distance / model.speed + model.turnaroundDays * turnaround;
  return model.seats * CONFIG.time.daysPerWeek / legDays;
}

export function seatsPerWeek(route, planes, state) {
  const distance = distanceKm(route.a, route.b);
  return Math.round(planes.reduce((sum, plane) => {
    if (plane.pendingRoute !== null) return sum;
    const model = CONFIG.planes[plane.type];
    const factor = state ? (turnaroundFactor(state.airports[route.a], state) + turnaroundFactor(state.airports[route.b], state)) / 2 : 1;
    return sum + modelSeatsPerWeek(distance, model, factor);
  }, 0));
}

/** Simulation days until `plane` next departs from `end` of its route. */
function nextDeparture(state, route, plane, end) {
  const model = CONFIG.planes[plane.type];
  const leg = distanceKm(route.a, route.b) / model.speed;
  const other = end === route.a ? route.b : route.a;
  const turn = city => model.turnaroundDays * turnaroundFactor(state.airports[city], state);
  const ground = plane.mode === 'refit' ? plane.wait : plane.wait * turnaroundFactor(state.airports[plane.from], state);
  if (plane.mode === 'air') return (1 - plane.t) * leg + (plane.to === end ? turn(end) : turn(other) + leg + turn(end));
  return plane.from === end ? ground : ground + leg + turn(end);
}

/**
 * Even spacing: a new aircraft departs in the middle of the largest gap between the departures
 * of the aircraft that already fly the route. Returns { from, wait } for the earlier of both ends, or null.
 */
function spacedStart(state, route, plane, minWait) {
  const others = state.planes.filter(p => p !== plane && p.route === route.id);
  if (!others.length) return null;
  const model = CONFIG.planes[plane.type];
  const turn = city => model.turnaroundDays * turnaroundFactor(state.airports[city], state);
  const cycle = 2 * distanceKm(route.a, route.b) / model.speed + turn(route.a) + turn(route.b);
  let best = null;
  for (const from of [route.a, route.b]) {
    const times = others.map(p => nextDeparture(state, route, p, from) % cycle).sort((x, y) => x - y);
    let wait = 0;
    let widest = -1;
    times.forEach((time, i) => {
      const gap = i + 1 < times.length ? times[i + 1] - time : times[0] + cycle - time;
      if (gap > widest) { widest = gap; wait = (time + gap / 2) % cycle; }
    });
    if (wait < minWait) wait += cycle;
    if (!best || wait < best.wait) best = { from, wait };
  }
  return best;
}

export function placePlane(state, plane, route, refit = false) {
  const waitA = waitingFor(state, route.a, route.b);
  const waitB = waitingFor(state, route.b, route.a);
  const minWait = refit ? CONFIG.fleet.refitDays : CONFIG.planes[plane.type].turnaroundDays / 2;
  const spaced = spacedStart(state, route, plane, minWait);
  // The first aircraft starts where more people wait. Every further one keeps an even distance to the others.
  const from = spaced?.from ?? (waitB > waitA ? route.b : route.a);
  const to = from === route.a ? route.b : route.a;
  const wait = !spaced ? minWait : refit ? spaced.wait : spaced.wait / turnaroundFactor(state.airports[from], state);
  Object.assign(plane, { groundSince: state.day, route: route.id, from, to, mode: refit ? 'refit' : 'ground', t: 0, wait, load: [], pendingRoute: null });
}
