import { CONFIG } from '../config.js';
import { weeklySlotFee } from './network-cost.js';
import { distanceKm } from './geo.js';
import { legFuelCost, planeCosts, seatsPerWeek } from './fleet.js';
import { fare } from './flights.js';
import { capacity, transferFactor, uncontestedDemand, weeklyDemand } from './demand.js';
import { rivalOnRoute } from './competition.js';
import { planesOnRoute } from './state.js';
import { itineraries, routeBetween } from './network.js';

export function weeklyRouteMarket(state, route, tier = route.tier) {
  const { a, b } = route;
  const fromA = weeklyDemand(state, a, b, tier);
  const fromB = weeklyDemand(state, b, a, tier);
  const diverted = rivalOnRoute(state, a, b)
    ? Math.round(uncontestedDemand(state, a, b, tier) + uncontestedDemand(state, b, a, tier) - fromA - fromB)
    : 0;
  return { fromA, fromB, demand: Math.round(fromA + fromB), diverted };
}

/** Estimate a week of direct bookings given a route, fleet and ticket tier. */
function routeWeek(state, route, planes, tier = route.tier) {
  const distance = distanceKm(route.a, route.b);
  const seats = seatsPerWeek(route, planes, state);
  let costs = weeklySlotFee(state);
  for (const plane of planes) {
    const { maintenance, leaseWeek } = planeCosts(state, plane.type, route);
    const expectedLegs = seatsPerWeek(route, [plane], state) / CONFIG.planes[plane.type].seats;
    costs += maintenance + (plane.leased ? leaseWeek : 0) + expectedLegs * legFuelCost(state, plane.type, distance);
  }
  costs = Math.round(costs);
  const { fromA, fromB, demand, diverted } = weeklyRouteMarket(state, route, tier);
  const boardedA = Math.min(seats / 2, fromA);
  const boardedB = Math.min(seats / 2, fromB);
  const passengers = Math.round(boardedA + boardedB);
  const price = fare(distance, tier, state.profile);
  const ancillary = boardedA * state.airports[route.b].upgrades.lounge + boardedB * state.airports[route.a].upgrades.lounge;
  const revenue = passengers * price + Math.round(ancillary * CONFIG.airports.loungeRevenuePerPassenger);
  return { tier, price, demand, diverted, seats, load: seats ? Math.round(100 * passengers / seats) : 0, passengers,
    revenue, costs, profit: revenue - costs };
}

const routeFleet = (state, route) => planesOnRoute(state, route.id).filter(plane => plane.pendingRoute === null);

export function priceForecast(state, route) {
  const planes = routeFleet(state, route);
  return CONFIG.pricing.tiers.map(tier => routeWeek(state, route, planes, tier));
}

/** Project the same flight schedule the new aircraft would join. */
export function fleetForecast(state, route, type, { idle = null, leased = false } = {}) {
  const aircraft = { type, leased: idle?.leased ?? leased, route: route.id, pendingRoute: null };
  const planes = routeFleet(state, route);
  const projected = { ...state, planes: [...state.planes.filter(plane => plane !== idle), aircraft] };
  const before = routeWeek(state, route, planes);
  return { before, after: routeWeek(projected, route, [...planes, aircraft]) };
}

export function hubForecast(state, city) {
  const projected = { ...state, hubs: [...state.hubs, city] };
  function market(network) {
    let demand = 0;
    for (const from of network.unlocked) {
      for (const [dest, itinerary] of itineraries(network, from)) {
        if (itinerary.via !== city) continue;
        const route = routeBetween(network, from, itinerary.next);
        demand += weeklyDemand(network, from, dest, route.tier) * transferFactor(network, itinerary);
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
