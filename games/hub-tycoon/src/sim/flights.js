// Aircraft movement, boarding and delivery.
import { CONFIG } from '../config.js';
import { distanceKm } from './geo.js';
import { noteHappy, noteUnhappy, routeAdd, routeById } from './state.js';
import { isHub, nextHop } from './network.js';
import { addWaiting } from './demand.js';
import { placePlane } from './fleet.js';

/** Ticket price for one passenger over distKm at a price tier. */
export function fare(distKm, tier = 'normal') {
  return Math.round((CONFIG.economy.fareBase + CONFIG.economy.farePerKm * distKm) * CONFIG.pricing[tier].fare);
}

export function onboard(plane) {
  let n = 0;
  for (const l of plane.load) n += l.n;
  return n;
}

function board(state, plane, tier) {
  const ap = state.airports[plane.from];
  const seats = CONFIG.planes[plane.type].seats;
  let free = seats - onboard(plane);
  // Oldest passengers first (FIFO).
  for (const b of ap.waiting) {
    if (free <= 0) break;
    if (b.next !== plane.to) continue;
    const n = Math.min(free, b.n);
    b.n -= n;
    free -= n;
    plane.load.push({ dest: b.dest, n, tier });
  }
  ap.waiting = ap.waiting.filter((b) => b.n > 0);
}

function depart(state, plane) {
  const route0 = routeById(state, plane.route);
  board(state, plane, route0?.tier ?? 'normal');
  const T = CONFIG.planes[plane.type];
  const dist = distanceKm(plane.from, plane.to);
  const fuel = Math.round(dist * T.fuelPerKm);
  state.cash -= fuel;
  state.week.fuel += fuel;
  const route = routeById(state, plane.route);
  if (route) {
    routeAdd(route, 'fuel', fuel);
    routeAdd(route, 'seats', T.seats);
    routeAdd(route, 'boarded', onboard(plane));
    let transfers = 0;
    for (const l of plane.load) if (l.dest !== plane.to) transfers += l.n;
    routeAdd(route, 'transfers', transfers);
  }
  state.stats.flights += 1;
  plane.mode = 'air';
  plane.t = 0;
}

function arrive(state, plane) {
  const route = routeById(state, plane.route);
  const at = plane.to;
  const legKm = distanceKm(plane.from, at);
  const hub = isHub(state, at);
  const day = state.lastDay;
  let deplaned = 0;
  let delivered = 0;
  let transferred = 0;
  let stranded = 0;
  let revenue = 0;
  let rep = 0;
  for (const l of plane.load) {
    const tier = l.tier ?? 'normal';
    const legFare = fare(legKm, tier);
    deplaned += l.n;
    revenue += l.n * legFare;
    if (l.dest === at) {
      delivered += l.n;
      rep += l.n * CONFIG.pricing[tier].rep;
      continue;
    }
    // Change planes here.
    if (hub) revenue += Math.round(l.n * legFare * CONFIG.network.hubBonus);
    const next = nextHop(state, at, l.dest);
    if (!next) { stranded += l.n; continue; }
    addWaiting(state.airports[at], l.dest, next, l.n, day);
    transferred += l.n;
  }
  plane.load = [];
  state.cash += revenue;
  state.week.revenue += revenue;
  state.week.delivered += delivered;
  state.week.transfers += transferred;
  state.stats.delivered += delivered;
  if (route) {
    routeAdd(route, 'pax', deplaned);
    routeAdd(route, 'revenue', revenue);
    route.totalPax += deplaned;
  }
  if (rep > 0) noteHappy(state, rep);
  if (stranded > 0) {
    state.stats.gaveUp += stranded;
    state.week.gaveUp += stranded;
    noteUnhappy(state, stranded);
  }
  plane.from = at;
  plane.to = route ? (route.a === at ? route.b : route.a) : plane.from;
  plane.mode = 'ground';
  plane.t = 0;
  plane.wait = CONFIG.planes[plane.type].turnaroundDays;
  plane.lastRevenue = revenue;
  if (plane.pendingRoute !== null) {
    const target = routeById(state, plane.pendingRoute);
    plane.pendingRoute = null;
    if (target) placePlane(state, plane, target, true);
  }
}

export function updatePlanes(state, dDays) {
  for (const plane of state.planes) {
    if (plane.route === null) continue;
    if (plane.mode !== 'air') {
      plane.wait -= dDays;
      if (plane.wait <= 0) depart(state, plane);
    } else {
      const T = CONFIG.planes[plane.type];
      plane.t += (dDays * T.speed) / distanceKm(plane.from, plane.to);
      if (plane.t >= 1) arrive(state, plane);
    }
    if (state.over) return;
  }
}
