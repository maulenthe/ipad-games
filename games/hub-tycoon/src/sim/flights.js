// Aircraft movement, boarding and delivery.
import { CONFIG } from '../config.js';
import { rulesFor } from './rules.js';
import { recordPassengers } from './development.js';
import { crossesAtlantic, distanceKm } from './geo.js';
import { noteHappy, noteUnhappy, pushEvent, routeAdd, routeById } from './state.js';
import { nextHop } from './network.js';
import { addWaiting } from './demand.js';
import { legFuelCost, parkPlane, placePlane, TO_HANGAR } from './fleet.js';
import { milestoneText, recordMilestones } from './progress.js';
import { wishArrived, wishById } from './wishes.js';

/** Ticket price for one passenger over distKm. `price` is the route's price in percent of the normal price. */
export function fare(distKm, price = CONFIG.pricing.normal, profile = 'classic') {
  const E = CONFIG.economy;
  const base = E.fareBase + E.farePerKm * distKm;
  return Math.round(base * price / 100 * CONFIG.profiles[profile].fare / E.fareStep) * E.fareStep;
}

/** The ticket in this game: a hard chapter sells at a lower price level (`rules.fare`, price war). */
export function ticketPrice(state, distKm, price = CONFIG.pricing.normal) {
  const E = CONFIG.economy;
  const level = rulesFor(state)?.fare ?? 1;
  return level === 1 ? fare(distKm, price, state.profile)
    : Math.round((E.fareBase + E.farePerKm * distKm) * price / 100 * CONFIG.profiles[state.profile].fare * level / E.fareStep) * E.fareStep;
}

export function onboard(plane) {
  let n = 0;
  for (const l of plane.load) n += l.n;
  return n;
}

import { turnaroundFactor } from './airport.js';

function board(state, plane, price) {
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
    plane.load.push(b.wish ? { dest: b.dest, n, price, wish: b.wish } : { dest: b.dest, n, price });
  }
  ap.waiting = ap.waiting.filter((b) => b.n > 0);
}

function depart(state, plane) {
  const route0 = routeById(state, plane.route);
  board(state, plane, route0?.price ?? CONFIG.pricing.normal);
  const T = CONFIG.planes[plane.type];
  const dist = distanceKm(plane.from, plane.to);
  const fuel = legFuelCost(state, plane.type, dist);
  state.cash -= fuel;
  state.week.fuel += fuel;
  const route = routeById(state, plane.route);
  if (route) {
    routeAdd(route, 'fuel', fuel);
    routeAdd(route, 'flights', 1);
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
  const day = state.lastDay;
  let deplaned = 0;
  let delivered = 0;
  let transferred = 0;
  let stranded = 0;
  let revenue = 0;
  let rep = 0;
  for (const l of plane.load) {
    const legFare = ticketPrice(state, legKm, l.price);
    deplaned += l.n;
    revenue += l.n * legFare;
    if (l.dest === at) {
      delivered += l.n;
      rep += l.n * CONFIG.profiles[state.profile].reputation;
      if (l.wish) wishArrived(state, l.wish, l.n);
      continue;
    }
    // Change planes here.
    const next = nextHop(state, at, l.dest);
    if (!next) { stranded += l.n; continue; }
    // After a missed deadline the group travels on as ordinary passengers.
    addWaiting(state.airports[at], l.dest, next, l.n, day, true, wishById(state, l.wish) ? l.wish : 0);
    transferred += l.n;
  }
  plane.load = [];
  state.cash += revenue;
  state.week.revenue += revenue;
  state.week.delivered += delivered;
  state.week.transfers += transferred;
  state.stats.delivered += delivered;
  if (crossesAtlantic(plane.from, at)) state.stats.atlantic += deplaned;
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
  if (rep > 0) noteHappy(state, rep);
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
    const toHangar = plane.pendingRoute === TO_HANGAR;
    const target = routeById(state, plane.pendingRoute);
    plane.pendingRoute = null;
    if (toHangar) parkPlane(plane);
    else if (target) placePlane(state, plane, target, true);
  }
}

/**
 * Regular departures: an aircraft waits at the gate until the one before it (same route, same type)
 * is a fair distance ahead. Equal aircraft then fly with an even distance and lose no flights.
 */
function tooClose(state, plane) {
  const model = CONFIG.planes[plane.type];
  const leg = distanceKm(plane.from, plane.to) / model.speed;
  let same = 0;
  let ahead = Infinity;
  for (const other of state.planes) {
    if (other.route !== plane.route || other.type !== plane.type) continue;
    same += 1;
    if (other !== plane && other.mode === 'air' && other.from === plane.from) ahead = Math.min(ahead, other.t * leg);
  }
  if (same < 2) return false;
  const turn = model.turnaroundDays * (turnaroundFactor(state.airports[plane.from], state) + turnaroundFactor(state.airports[plane.to], state));
  return ahead < CONFIG.fleet.headwayShare * (2 * leg + turn) / same;
}

export function updatePlanes(state, dDays) {
  for (const plane of state.planes) {
    if (plane.route === null) continue;
    if (plane.mode !== 'air') {
      if (plane.mode === 'refit') {
        plane.wait -= dDays;
        if (plane.wait <= 0) {
          plane.mode = 'ground';
          plane.groundSince = state.day;
          plane.wait = 0;
          depart(state, plane);
        }
      } else {
        plane.wait = Math.max(0, plane.wait - dDays / turnaroundFactor(state.airports[plane.from], state));
        if (plane.wait <= 0 && !tooClose(state, plane)) depart(state, plane);
      }
    } else {
      const T = CONFIG.planes[plane.type];
      plane.t += (dDays * T.speed) / distanceKm(plane.from, plane.to);
      if (plane.t >= 1) arrive(state, plane);
    }
    if (state.over) return;
  }
}
