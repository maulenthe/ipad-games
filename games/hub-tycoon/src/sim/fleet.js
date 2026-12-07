// Shared fleet rules for actions, flight updates and the route panel.
import { CONFIG } from '../config.js';
import { hasDevelopment } from './development.js';
import { distanceKm } from './geo.js';
import { featureUnlocked } from './progress.js';

import { turnaroundFactor } from './airport.js';

const AGE_EPS = 1e-6; // float drift of the accumulated day counter

export function createPlane(id, type, day, leased = false) {
  return { groundSince: day, acquiredDay: null, id, type, leased, route: null, from: null, to: null,
    mode: 'ground', t: 0, wait: 0, load: [], pendingRoute: null };
}

/** Flavour name of an aircraft. It follows from the id, so a save does not need to store it. */
export function planeName(plane) {
  const names = CONFIG.planeNames;
  return names[(plane.id * 7) % names.length];
}

export function weeklyLeaseFee(type) {
  return Math.round(CONFIG.planes[type].price * CONFIG.fleet.lease.weeklyRate);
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

export function planeCosts(state, type, route = null) {
  const model = CONFIG.planes[type];
  const lease = CONFIG.fleet.lease;
  const factor = hasDevelopment(state, 'contract') ? CONFIG.development.nodes.contract.factor : 1;
  const hangar = route && (state.airports[route.a].upgrades.hangar || state.airports[route.b].upgrades.hangar);
  const maintenance = Math.round(model.maintenancePerWeek * factor * (hangar ? 1 - CONFIG.airports.hangarMaintenance : 1));
  return {
    purchase: model.price,
    signing: Math.round(model.price * lease.signingRate), leaseWeek: weeklyLeaseFee(type),
    maintenance,
  };
}

export function planeUnlocked(state, model) {
  if (model !== CONFIG.planes.turboprop && !featureUnlocked(state, 'jets')) return false;
  if (model === CONFIG.planes.widebody && hasDevelopment(state, 'widebody')) return true;
  const daysPerYear = CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear;
  return state.day >= ((model.unlockYear ?? 1) - 1) * daysPerYear;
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

function waitingFor(state, at, next) {
  let count = 0;
  for (const group of state.airports[at].waiting) if (group.next === next) count += group.n;
  return count;
}

export function placePlane(state, plane, route, refit = false) {
  const waitA = waitingFor(state, route.a, route.b);
  const waitB = waitingFor(state, route.b, route.a);
  const [from, to] = waitB > waitA ? [route.b, route.a] : [route.a, route.b];
  const wait = refit ? CONFIG.fleet.refitDays : CONFIG.planes[plane.type].turnaroundDays / 2;
  Object.assign(plane, { groundSince: state.day, route: route.id, from, to, mode: refit ? 'refit' : 'ground', t: 0, wait, load: [], pendingRoute: null });
}
