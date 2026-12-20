// Daily passenger demand, patience, terminal capacity and city unlocks.
import { CONFIG } from '../config.js';
import { scenarioFor } from './scenarios.js';
import { hasDevelopment } from './development.js';
import { random } from '../engine/rng.js';
import { CITY, crossesAtlantic, distanceKm } from './geo.js';
import { changeReputation, createAirport, noteUnhappy, pushEvent, waitingTotal } from './state.js';
import { isHub, itineraries, nextHop, routeBetween } from './network.js';
import { cityArrivalText, newConnection, nextCity, openConnection, updateConnection } from './city-rhythm.js';
import { divertedDemand } from './competition.js';
import { fanFactor, updateWishes, wishById } from './wishes.js';
import { swingFactor, updateSwings } from './swings.js';

const D = CONFIG.demand;
const R = CONFIG.reputation;

export function capacity(cityId, state = null, terminal = state?.airports[cityId]?.upgrades.terminal ?? 0) {
  const base = CONFIG.airports.capacity[CITY[cityId].size] + terminal * CONFIG.airports.seatsPerLevel;
  return state && isHub(state, cityId) ? Math.round(base * (1 + CONFIG.network.hubCapacityBonus)) : base;
}

export function reputationDemandFactor(reputation) {
  return D.repFactorMin + (D.repFactorMax - D.repFactorMin) * (reputation / R.max);
}

/** Demand between two cities before growth, reputation and price. Trips across the ocean are in high demand. */
function pairVolume(state, a, b) {
  const dist = Math.max(D.minDistKm, distanceKm(a, b));
  const longHaul = scenarioFor(state.mode)?.longHaul;
  const ocean = longHaul && crossesAtlantic(a, b) ? longHaul.demand : 1;
  return D.base * D.sizeWeight[CITY[a].size] * D.sizeWeight[CITY[b].size] * Math.pow(dist / 1000, -D.distExp) * ocean;
}

/** Share of the nominal demand that a city can supply: all its connections share one pool of travellers. */
export function cityShare(state, from) {
  let nominal = 0;
  for (const [dest, itinerary] of itineraries(state, from)) nominal += pairVolume(state, from, dest) * transferFactor(state, itinerary);
  const pool = D.cityPool[CITY[from].size];
  return nominal > pool ? pool / nominal : 1;
}

/** One rule for the ticket price: every percent above the normal price costs this share of the passengers. */
export function priceDemand(price) {
  const P = CONFIG.pricing;
  return Math.max(0, 1 - (price - P.normal) / 100 * P.demandPerPercent);
}

export function uncontestedDemand(state, a, b, price = CONFIG.pricing.normal) {
  const years = state.day / (CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear);
  const growth = 1 + D.growthPerYear * years;
  const rep = reputationDemandFactor(state.reputation);
  const nodes = CONFIG.development.nodes;
  const marketing = hasDevelopment(state, 'campaign') ? nodes.campaign.factor : 1;
  const local = (1 + (state.airports[a]?.upgrades.marketing ?? 0) * CONFIG.airports.marketingDemand) * fanFactor(state, a);
  const premium = price > CONFIG.pricing.normal && hasDevelopment(state, 'premium') ? nodes.premium.factor : 1;
  const factor = priceDemand(price) * CONFIG.profiles[state.profile].demand * marketing * premium;
  return pairVolume(state, a, b) * cityShare(state, a) * growth * rep * factor * local * swingFactor(state, a, b);
}

/** Expected bookings for the player, per week and direction. */
export function weeklyDemand(state, a, b, price = CONFIG.pricing.normal) {
  const demand = uncontestedDemand(state, a, b, price);
  return demand - divertedDemand(state, a, b, price, demand);
}

function spawn(state, from, day, fraction = 1) {
  const ap = state.airports[from];
  const cap = capacity(from, state);
  let total = waitingTotal(ap);
  const booking = ap.connection;
  const destinations = booking ? [[booking.dest, { next: booking.dest, stops: [] }]] : itineraries(state, from);
  for (const [dest, it] of destinations) {
    const noise = state.rhythm ? 1 : 1 + D.dailyNoise * (2 * random(state) - 1);
    const price = routeBetween(state, from, it.next)?.price;
    const perDay = booking ? CONFIG.cities.rhythm.passengersPerDay
      : weeklyDemand(state, from, dest, price) * transferFactor(state, it) / CONFIG.time.daysPerWeek;
    const expected = perDay * noise * fraction;
    const acc = (ap.acc[dest] ?? 0) + expected;
    let n = Math.floor(acc);
    ap.acc[dest] = acc - n;
    if (n <= 0) continue;
    const room = Math.max(0, cap - total);
    const rejected = n - Math.min(n, room);
    n -= rejected;
    if (rejected > 0) {
      state.stats.rejected += rejected;
      state.week.rejected += rejected;
      noteUnhappy(state, rejected); // people who find a full terminal fly with someone else
    }
    if (n <= 0) continue;
    total += n;
    addWaiting(ap, dest, it.next, n, day);
  }
  ap.full = updateOverload(ap, total, cap, fraction, state.rhythm);
  if (!state.rhythm && ap.full && overloaded(ap)) changeReputation(state, R.perOvercrowdedDay);
}

function updateOverload(ap, total, cap, fraction, rhythm) {
  const A = CONFIG.airports;
  if (rhythm) {
    const threshold = ap.full ? cap * A.overloadClearShare : cap;
    ap.overload = total < threshold ? 0 : Math.min(A.overloadGraceDays, ap.overload + fraction);
    return ap.overload >= A.overloadConfirmDays;
  }
  const full = total >= cap;
  ap.overload = full ? Math.min(A.overloadGraceDays, ap.overload + 1) : Math.max(0, ap.overload - A.overloadRecoverPerDay);
  return full;
}

/** Demand share of an itinerary: direct = 1, less for every change (a hub makes changing attractive). */
export function transferFactor(state, it) {
  let factor = 1;
  for (const stop of it.stops) factor *= isHub(state, stop) ? CONFIG.network.hubTransferDemand : CONFIG.network.transferDemand;
  return factor;
}

/** `transfer` marks passengers who arrived by plane and wait for their next flight. */
export function addWaiting(ap, dest, next, n, day, transfer = false, wish = 0) {
  const batch = ap.waiting.find((b) => b.dest === dest && b.next === next && b.day === day
    && Boolean(b.transfer) === transfer && (b.wish ?? 0) === wish);
  if (batch) batch.n += n;
  else ap.waiting.push({ dest, next, n, day, ...(transfer ? { transfer } : {}), ...(wish ? { wish } : {}) });
}

/** True once a terminal has been full for the whole grace period. */
export function overloaded(ap) {
  return ap.overload >= CONFIG.airports.overloadGraceDays;
}

/** Read-only queue totals shared by the map and the airport panel. */
export function queueStatus(airport, terminalCapacity, rhythm = false) {
  const totals = new Map();
  let waiting = 0;
  let transfers = 0;
  for (const group of airport.waiting) {
    waiting += group.n;
    if (group.transfer) transfers += group.n;
    totals.set(group.dest, (totals.get(group.dest) ?? 0) + group.n);
  }
  const full = rhythm ? airport.full : waiting >= terminalCapacity;
  const overloadDaysLeft = full ? Math.ceil(Math.max(0, CONFIG.airports.overloadGraceDays - airport.overload)) : null;
  const destinations = [...totals].sort(([a, an], [b, bn]) => bn - an || a.localeCompare(b));
  return { waiting, transfers, full, overloadDaysLeft, destinations };
}

function patience(state, ap, at) {
  const patienceDays = scenarioFor(state.mode)?.longHaul?.patienceDays ?? D.patienceDays;
  let gaveUp = 0;
  ap.waiting = ap.waiting.filter((b) => {
    // Re-route if the network changed (a closed route, a better connection).
    const next = b.dest === at ? null : nextHop(state, at, b.dest);
    if (next) b.next = next;
    if (b.wish) return Boolean(wishById(state, b.wish)); // a wish group waits until its deadline
    if (state.lastDay - b.day < patienceDays) return true;
    gaveUp += b.n;
    return false;
  });
  if (gaveUp > 0 && !ap.connection) {
    state.stats.gaveUp += gaveUp;
    state.week.gaveUp += gaveUp;
    noteUnhappy(state, gaveUp);
  }
}

function unlockNext(state) {
  const next = nextCity(state);
  state.nextUnlockDay += state.rhythm ? CONFIG.cities.rhythm.interval : CONFIG.cities.unlockEveryDays;
  if (!next) return;
  state.unlocked.push(next.id);
  const airport = createAirport(state.lastDay, state.rhythm);
  state.airports[next.id] = airport;
  if (state.rhythm) airport.connection = newConnection(state, next.id);
  pushEvent(state, cityArrivalText(next), next.id);
}

export function dailyUpdate(state) {
  updateWishes(state);
  updateSwings(state);
  for (const id of state.unlocked) {
    const ap = state.airports[id];
    patience(state, ap, id);
    if (state.rhythm) {
      updateConnection(state, id);
      if (overloaded(ap)) changeReputation(state, R.perOvercrowdedDay);
    } else {
      spawn(state, id, state.lastDay);
    }
    if (state.over) return;
  }
  // The next city waits until every city has its first flight, then keeps its full announcement.
  if (state.rhythm && openConnection(state)) {
    state.nextUnlockDay = Math.max(state.nextUnlockDay, state.lastDay + CONFIG.cities.rhythm.announceDays);
  }
  if (state.lastDay >= state.nextUnlockDay) unlockNext(state);
}

export function spreadArrivals(state) {
  const perDay = D.arrivalsPerDay;
  const day = Math.ceil(state.arrivalTick / perDay);
  for (const id of state.unlocked) {
    // Remove the connection prompt as soon as an assigned aircraft serves the city.
    if (state.airports[id].connection) updateConnection(state, id);
    spawn(state, id, day, 1 / perDay);
  }
}
