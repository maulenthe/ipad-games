import { CONFIG } from '../config.js';
import { weeklySlotFee } from './network-cost.js';
import { CITY, distanceKm } from './geo.js';
import { int } from './format.js';
import { canServe, legFuelCost, planeCosts, planeName, planeUnlocked, seatsPerWeek } from './fleet.js';
import { routeOpeningCost, routeOpeningReason } from './actions.js';
import { ticketPrice } from './flights.js';
import { capacity, transferFactor, uncontestedDemand, weeklyDemand } from './demand.js';
import { dearerPercent, rivalOnRoute } from './competition.js';
import { planesOnRoute, waitingFor, waitingTotal } from './state.js';
import { itineraries, nextHop, routeBetween } from './network.js';

/**
 * Expected passengers per week on every flight leg ("AAA>BBB"), transfer passengers included.
 * It follows the same rules as the simulation: demand per itinerary, then hop by hop to the destination.
 */
export function legFlows(state) {
  const flows = new Map();
  for (const from of state.unlocked) {
    for (const [dest, itinerary] of itineraries(state, from)) {
      const price = routeBetween(state, from, itinerary.next)?.price;
      const n = weeklyDemand(state, from, dest, price) * transferFactor(state, itinerary);
      let at = from;
      for (let hop = 0; at !== dest && hop <= CONFIG.network.maxTransfers; hop++) {
        const next = hop ? nextHop(state, at, dest) : itinerary.next;
        if (!next) break;
        const key = at + '>' + next;
        flows.set(key, (flows.get(key) ?? 0) + n);
        at = next;
      }
    }
  }
  return flows;
}

const withPrice = (state, route, price) => price === route.price ? state
  : { ...state, routes: state.routes.map(r => r.id === route.id ? { ...r, price } : r) };

/** `bestCase`: the travellers of a day with the best reputation (the upper end of a forecast). */
export function weeklyRouteMarket(state, route, price = route.price, bestCase = false) {
  const { a, b } = route;
  const market = withPrice(bestCase ? { ...state, reputation: CONFIG.reputation.max } : state, route, price);
  const flows = legFlows(market);
  const fromA = flows.get(a + '>' + b) ?? 0;
  const fromB = flows.get(b + '>' + a) ?? 0;
  const diverted = rivalOnRoute(state, a, b)
    ? Math.round(uncontestedDemand(market, a, b, price) + uncontestedDemand(market, b, a, price)
      - weeklyDemand(market, a, b, price) - weeklyDemand(market, b, a, price))
    : 0;
  return { fromA, fromB, demand: Math.round(fromA + fromB), diverted };
}

/** Terminals with no room now or still flagged full by the overload hysteresis. */
export function fullRouteTerminals(state, route) {
  return [route.a, route.b].filter(id => {
    const airport = state.airports[id];
    return airport && (airport.full || waitingTotal(airport) >= capacity(id, state));
  });
}

/**
 * The one calculation of a route's week. The route panel, the price window and the purchase preview show it;
 * the weekly ledger of the route (`route.lastWeek`) records the same lines as they happen.
 * passengers × ticket = revenue · flights × cost per flight = flight costs · aircraft + route = fixed costs.
 * `profit` is an ordinary day; `todayProfit` adds the passengers already waiting who fit into free seats.
 */
function routeWeek(state, route, planes, price = route.price, bestCase = false) {
  const distance = distanceKm(route.a, route.b);
  const seats = seatsPerWeek(route, planes, state);
  let fixed = weeklySlotFee(state);
  let tenths = 0; // flights in tenths, so flights × cost per flight is exactly the flight costs the player sees
  let flightCosts = 0;
  const legCosts = new Set();
  for (const plane of planes) {
    const { maintenance, leaseWeek } = planeCosts(state, plane.type, route);
    const legs = Math.round(10 * seatsPerWeek(route, [plane], state) / CONFIG.planes[plane.type].seats);
    const legCost = legFuelCost(state, plane.type, distance);
    fixed += maintenance + (plane.leased ? leaseWeek : 0);
    tenths += legs;
    flightCosts += legs * legCost / 10;
    legCosts.add(legCost);
  }
  flightCosts = Math.round(flightCosts);
  // One price per flight when all aircraft of the route cost the same; null for a mixed fleet.
  const flightCost = legCosts.size === 1 ? [...legCosts][0] : null;
  const { fromA, fromB, demand, diverted } = weeklyRouteMarket(state, route, price, bestCase);
  const boardedA = Math.min(seats / 2, fromA);
  const boardedB = Math.min(seats / 2, fromB);
  const passengers = Math.round(boardedA + boardedB);
  const ticket = ticketPrice(state, distance, price);
  const revenue = passengers * ticket;
  const costs = flightCosts + fixed;
  // Passengers already waiting pay once: they fill the seats the plan leaves free, today only.
  const waitA = waitingFor(state, route.a, route.b);
  const waitB = waitingFor(state, route.b, route.a);
  const queued = Math.floor(Math.min(waitA, Math.max(0, seats / 2 - boardedA)) + Math.min(waitB, Math.max(0, seats / 2 - boardedB)));
  return { price, ticket, demand, diverted, seats, load: seats ? Math.round(100 * passengers / seats) : 0, passengers,
    fullTerminals: fullRouteTerminals(state, route), waiting: waitA + waitB, queued, unseated: waitA + waitB - queued,
    clearDays: clearDays([[waitA, seats / 2 - boardedA], [waitB, seats / 2 - boardedB]]),
    flights: tenths / 10, flightCost, flightCosts, fixed, revenue, costs, profit: revenue - costs,
    todayProfit: revenue + queued * ticket - costs };
}

/** Days until everyone waiting has flown with these seats: 0 = nobody waits, null = the queue never shrinks. */
function clearDays(directions) {
  let most = 0;
  for (const [waiting, spare] of directions) {
    if (waiting <= 0) continue;
    if (spare <= 0) return null;
    most = Math.max(most, Math.ceil(waiting / spare));
  }
  return most;
}

/** Forecast for the route as it flies now. */
export function routeForecast(state, route) {
  return routeWeek(state, route, routeFleet(state, route));
}

const routeFleet = (state, route) => planesOnRoute(state, route.id).filter(plane => plane.pendingRoute === null);

export function priceForecast(state, route) {
  const planes = routeFleet(state, route);
  const { min, max, step } = CONFIG.pricing;
  const rows = [];
  for (let price = min; price <= max; price += step) rows.push(routeWeek(state, route, planes, price));
  return rows;
}

/**
 * With the rival on the route and a dearer ticket: profit per week when the player matches the rival
 * (the dearest price that is not dearer) or stays at the current price. Null when there is nothing to decide.
 */
export function rivalChoice(state, route) {
  if (!rivalOnRoute(state, route.a, route.b) || dearerPercent(state, route.a, route.b, route.price) === 0) return null;
  const rows = priceForecast(state, route);
  const match = rows.filter(row => dearerPercent(state, route.a, route.b, row.price) === 0).at(-1);
  return match ? { match, stay: rows.find(row => row.price === route.price) } : null;
}

/** Project the same flight schedule the new aircraft would join. */
export function fleetForecast(state, route, type, { idle = null, leased = false } = {}) {
  const aircraft = { type, leased: idle?.leased ?? leased, route: route.id, pendingRoute: null };
  const planes = routeFleet(state, route);
  const projected = { ...state, planes: [...state.planes.filter(plane => plane !== idle), aircraft] };
  const before = routeWeek(state, route, planes);
  // `after`: the day with the reputation of today. `best`: the same fleet once the reputation is at its best.
  // More seats lift the reputation, so reality lies between both. A full terminal is not in the numbers:
  // `after.fullTerminals` names it and the panel warns.
  return { before, after: routeWeek(projected, route, [...planes, aircraft]),
    best: routeWeek(projected, route, [...planes, aircraft], route.price, true) };
}

/** Passengers per day a network carries to and from `city` (the same boarding rule as `routeWeek`). */
function cityFlow(network, city) {
  const flows = legFlows(network);
  let pax = 0;
  for (const route of network.routes) {
    if (route.a !== city && route.b !== city) continue;
    const seats = seatsPerWeek(route, routeFleet(network, route), network);
    pax += Math.min(seats / 2, flows.get(route.a + '>' + route.b) ?? 0) + Math.min(seats / 2, flows.get(route.b + '>' + route.a) ?? 0);
  }
  return pax;
}

/**
 * The way to the next growth ring (QA 17.12.): the new route from `city` with one aircraft of the smallest
 * model that reaches, which adds the most carried travellers there per day (transfers and shifts in the network included).
 * Returns { to, gain, type, cost } or null when no new route from here adds travellers.
 */
export function ringRoute(state, city) {
  const before = cityFlow(state, city);
  const unlimited = { ...state, cash: Infinity };
  const models = Object.entries(CONFIG.planes).filter(([, model]) => planeUnlocked(state, model)).sort(([, a], [, b]) => a.seats - b.seats);
  let best = null;
  for (const to of state.unlocked) {
    if (routeOpeningReason(unlimited, city, to)) continue;
    const route = { id: -1, a: city, b: to, price: CONFIG.pricing.normal };
    const type = models.find(([, model]) => canServe(route, model))?.[0];
    if (!type) continue;
    const projected = { ...state, routes: [...state.routes, route], planes: [...state.planes, { type, route: -1, pendingRoute: null }] };
    const gain = Math.round(cityFlow(projected, city) - before);
    if (gain > (best?.gain ?? 0)) best = { to, gain, type };
  }
  return best && { ...best, cost: routeOpeningCost(state) };
}

/** One word for the seats of a route: 'tight' (too few), 'fits' or 'empty' (many free seats). */
export function seatVerdict(seats, demand) {
  const U = CONFIG.ui;
  return seats < demand * U.routeTightShare ? 'tight' : seats > demand * U.routeEmptyShare ? 'empty' : 'fits';
}

/**
 * Dragging an aircraft onto a route: may it go there, and what changes?
 * Returns { reason } when it may not, else { seats, seatsBefore, seatsAfter, demand, before, after, typeName }
 * (seats and demand per day, the verdict before and after).
 */
export function dropForecast(state, route, plane) {
  if (plane.route === route.id) return { reason: 'Das Flugzeug fliegt schon hier.' };
  if (!canServe(route, CONFIG.planes[plane.type])) return { reason: `Reichweite zu gering (${CONFIG.planes[plane.type].name})` };
  const planes = routeFleet(state, route);
  const { demand } = weeklyRouteMarket(state, route);
  const before = seatsPerWeek(route, planes, state);
  const after = seatsPerWeek(route, [...planes, { type: plane.type, pendingRoute: null }], state);
  return { seats: after - before, seatsBefore: before, seatsAfter: after, demand: Math.round(demand),
    before: seatVerdict(before, demand), after: seatVerdict(after, demand), typeName: CONFIG.planes[plane.type].name };
}

/**
 * The line while dragging over a route: seats before → after next to the demand, then the gap as a number
 * (QA 16.12.: "fehlen noch 286 Sitze ≈ 1 Turboprop" names the next goal). Two lines, broken on purpose.
 */
export function dropLine(route, forecast) {
  const { seats, seatsBefore, seatsAfter, demand, after, typeName } = forecast;
  const head = `${CITY[route.a].name} – ${CITY[route.b].name} · Sitze je Tag ${int(seatsBefore)} → ${int(seatsAfter)} · Nachfrage ${int(demand)}`;
  if (after === 'fits') return `${head}\nDas passt.`;
  if (after === 'empty') return `${head}\n${int(seatsAfter - demand)} Sitze mehr als Nachfrage: viele bleiben leer.`;
  const gap = Math.max(0, demand - seatsAfter);
  return `${head}\nEs fehlen noch ${int(gap)} Sitze ≈ ${Math.ceil(gap / seats)} × ${typeName}`;
}

export function hubForecast(state, city) {
  const projected = { ...state, hubs: [...state.hubs, city] };
  function market(network) {
    let demand = 0;
    for (const from of network.unlocked) {
      for (const [dest, itinerary] of itineraries(network, from)) {
        if (!itinerary.stops.includes(city)) continue;
        const route = routeBetween(network, from, itinerary.next);
        demand += weeklyDemand(network, from, dest, route.price) * transferFactor(network, itinerary);
      }
    }
    return Math.round(demand);
  }
  return { capacity: capacity(city, state), nextCapacity: capacity(city, projected),
    transfers: market(state), nextTransfers: market(projected) };
}

export function developmentImpacts(state) {
  const match = network => network.routes.reduce((sum, route) => sum + routeWeek(network, route, routeFleet(network, route)).profit, 0);
  const baseline = match(state);
  return Object.fromEntries(Object.keys(CONFIG.development.nodes).filter(id => id !== 'widebody').map(id => {
    const upgrades = { ...state.development.upgrades, [id]: true };
    return [id, match({ ...state, development: { ...state.development, upgrades } }) - baseline];
  }));
}

/** One line after a drop on a route: the map stays free, the route panel is one tap away. */
export function dropNotice(plane, route, afterLanding) {
  const leg = `${CITY[route.a].name} – ${CITY[route.b].name}`;
  return `„${planeName(plane)}“ fliegt ${afterLanding ? 'nach der Landung ' : ''}${leg}`;
}
