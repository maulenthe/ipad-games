// Aircraft movement, boarding and delivery.
import { CONFIG } from '../config.js';
import { distanceKm } from './geo.js';
import { changeReputation, routeAdd, routeById } from './state.js';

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
    if (b.dest !== plane.to) continue;
    const n = Math.min(free, b.n);
    b.n -= n;
    free -= n;
    plane.load.push({ dest: b.dest, from: b.from, n, tier });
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
  }
  state.stats.flights += 1;
  plane.mode = 'air';
  plane.t = 0;
}

function arrive(state, plane) {
  const route = routeById(state, plane.route);
  let delivered = 0;
  let revenue = 0;
  let rep = 0;
  const keep = [];
  for (const l of plane.load) {
    if (l.dest !== plane.to) { keep.push(l); continue; }
    const tier = l.tier ?? 'normal';
    delivered += l.n;
    revenue += l.n * fare(distanceKm(l.from, l.dest), tier);
    rep += l.n * CONFIG.reputation.perDelivered * CONFIG.pricing[tier].rep;
  }
  plane.load = keep;
  state.cash += revenue;
  state.week.revenue += revenue;
  state.week.delivered += delivered;
  state.stats.delivered += delivered;
  if (route) {
    routeAdd(route, 'pax', delivered);
    routeAdd(route, 'revenue', revenue);
    route.totalPax += delivered;
  }
  if (rep > 0) changeReputation(state, rep);
  const from = plane.from;
  plane.from = plane.to;
  plane.to = from;
  plane.mode = 'ground';
  plane.t = 0;
  plane.wait = CONFIG.planes[plane.type].turnaroundDays;
  plane.lastRevenue = revenue;
}

export function updatePlanes(state, dDays) {
  for (const plane of state.planes) {
    if (plane.route === null) continue;
    if (plane.mode === 'ground') {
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
