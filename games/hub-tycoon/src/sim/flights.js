// Aircraft movement, boarding and delivery.
import { CONFIG } from '../config.js';
import { recordPassengers } from './development.js';
import { distanceKm } from './geo.js';
import { noteHappy, noteUnhappy, pushEvent, routeAdd, routeById } from './state.js';
import { isHub, nextHop } from './network.js';
import { addWaiting } from './demand.js';
import { legFuelCost, placePlane } from './fleet.js';
import { milestoneText, recordMilestones } from './progress.js';

/** Ticket price for one passenger over distKm at a price tier. */
export function fare(distKm, tier = 'normal', profile = 'classic') {
  const base = CONFIG.economy.fareBase + CONFIG.economy.farePerKm * distKm;
  return Math.round(base * CONFIG.pricing[tier].fare * CONFIG.profiles[profile].fare);
}

export function onboard(plane) {
  let n = 0;
  for (const l of plane.load) n += l.n;
  return n;
}

import { turnaroundFactor } from './airport.js';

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
  const fuel = legFuelCost(state, plane.type, dist);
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
    const legFare = fare(legKm, tier, state.profile);
    deplaned += l.n;
    revenue += l.n * legFare;
    if (l.dest === at) {
      delivered += l.n;
      rep += l.n * CONFIG.pricing[tier].rep * CONFIG.profiles[state.profile].reputation;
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
  const lounge = deplaned * state.airports[at].upgrades.lounge * CONFIG.airports.loungeRevenuePerPassenger;
  revenue += lounge;
  state.cash += revenue;
  state.week.revenue += revenue;
  state.week.loungeRevenue += lounge;
  state.week.delivered += delivered;
  state.week.transfers += transferred;
  state.stats.delivered += delivered;
  const earned = delivered > 0 ? recordPassengers(state) : 0;
  if (earned > 0) pushEvent(state, 'Neue Idee im Büro: +' + earned + ' Entwicklungspunkt' + (earned > 1 ? 'e.' : '.'));
  if (delivered > 0) {
    for (const step of recordMilestones(state)) pushEvent(state, milestoneText(step, state.progress.gated), undefined, 'milestone');
  }
  if (route) {
    routeAdd(route, 'pax', deplaned);
    routeAdd(route, 'revenue', revenue);
    route.totalPax += deplaned;
  }
  if (rep > 0) noteHappy(state, rep * (1 + state.airports[at].upgrades.lounge * CONFIG.airports.loungeService));
  if (stranded > 0) {
    state.stats.gaveUp += stranded;
    state.week.gaveUp += stranded;
    noteUnhappy(state, stranded);
  }
  plane.groundSince = state.day;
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
  // Reserve gates in arrival order. Aircraft in refit use a separate hangar.
  const ground = state.planes.filter(p => p.route !== null && p.mode === 'ground')
    .sort((a, b) => a.groundSince - b.groundSince || a.id - b.id);
  const used = new Map();
  const served = new Set();
  for (const plane of ground) {
    const count = used.get(plane.from) ?? 0;
    if (count >= CONFIG.airports.baseGates + state.airports[plane.from].upgrades.gates) continue;
    used.set(plane.from, count + 1);
    served.add(plane.id);
  }
  for (const plane of state.planes) {
    if (plane.route === null) continue;
    if (plane.mode !== 'air') {
      if (plane.mode === 'refit') {
        plane.wait -= dDays;
        if (plane.wait <= 0) {
          plane.mode = 'ground';
          plane.groundSince = state.day;
          plane.wait = 0;
          const count = used.get(plane.from) ?? 0;
          if (count < CONFIG.airports.baseGates + state.airports[plane.from].upgrades.gates) {
            used.set(plane.from, count + 1);
            depart(state, plane);
          }
        }
      } else if (served.has(plane.id)) {
        plane.wait -= dDays / turnaroundFactor(state.airports[plane.from], state);
        if (plane.wait <= 0) depart(state, plane);
      }
    } else {
      const T = CONFIG.planes[plane.type];
      plane.t += (dDays * T.speed) / distanceKm(plane.from, plane.to);
      if (plane.t >= 1) arrive(state, plane);
    }
    if (state.over) return;
  }
}
