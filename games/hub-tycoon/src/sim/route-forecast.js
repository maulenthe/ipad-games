import { CONFIG } from '../config.js';
import { applyAction } from './actions.js';
import { distanceKm } from './geo.js';
import { canServe, legFuelCost, planeCosts, planeUnlocked, seatsPerWeek } from './fleet.js';
import { fare } from './flights.js';
import { capacity, reputationDemandFactor, transferFactor, uncontestedDemand, weeklyDemand } from './demand.js';
import { rivalOnRoute } from './competition.js';
import { createNewGame, planesOnRoute, step } from './state.js';
import { itineraries, routeBetween } from './network.js';
import { chapterRestriction } from './scenarios.js';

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
  let costs = CONFIG.economy.slotFeePerWeek;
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

function fleetPlan(state, route) {
  const models = Object.keys(CONFIG.planes);
  const available = models.filter(type => canServe(route, CONFIG.planes[type]));
  const idle = available.map(type => state.planes.find(plane => plane.route === null && plane.type === type)).find(Boolean);
  const type = idle?.type ?? available.find(type => planeUnlocked(state, CONFIG.planes[type]));
  if (!type) return null;
  const { purchase, signing } = planeCosts(state, type, route);
  const leased = !idle && state.cash < purchase && !chapterRestriction(state, 'finance');
  const today = idle ? 0 : leased ? signing : purchase;
  return { type, today, leased, ...fleetForecast(state, route, type, { idle, leased }) };
}

export function routeExpansionForecast(state, a, b) {
  const route = { id: state.nextId, a, b, tier: 'normal' };
  const openingCost = CONFIG.economy.routeOpenCost;
  const first = fleetPlan({ ...state, cash: state.cash - openingCost }, route);
  const alternatives = state.routes.filter(existing => (existing.a === a || existing.b === a)
    && routeFleet(state, existing).length > 0).map(existing => ({ route: existing, plan: fleetPlan(state, existing) }))
    .filter(({ plan }) => plan && plan.today <= state.cash);
  alternatives.sort((a, b) => (b.plan.after.profit - b.plan.before.profit) - (a.plan.after.profit - a.plan.before.profit));
  return { openingCost, first, alternative: alternatives[0] ?? null };
}

export function profileForecast(mode, profile) {
  const state = createNewGame(mode, 0, profile);
  const [a, b] = state.unlocked;
  const { routeId } = applyAction(state, { type: 'openRoute', a, b });
  const route = state.routes[0];
  const { type, leased, after } = fleetPlan(state, route);
  applyAction(state, { type: 'addPlane', routeId, planeType: type, leased });

  const cost = planeCosts(state, type, route).purchase;
  const secondPlane = cost <= state.cash
    ? { cost, profit: fleetForecast(state, route, type).after.profit }
    : null;

  const startReputation = state.reputation;
  const endDay = CONFIG.profilePreviewWeeks * CONFIG.time.daysPerWeek;
  const dt = 1 / CONFIG.sim.tickRate;
  while (!state.over && state.lastDay < endDay) step(state, dt);
  const demandAtStartReputation = weeklyRouteMarket({ ...state, reputation: startReputation }, route).demand;
  const currentDemand = weeklyRouteMarket(state, route).demand;
  const demandChange = demandAtStartReputation > 0 ? (currentDemand / demandAtStartReputation - 1) * 100 : 0;
  const reputation = state.reputation;
  const potentialChange = (reputationDemandFactor(reputation) / reputationDemandFactor(startReputation) - 1) * 100;
  return { a, b, type, ...after, secondPlane, outlook: { startReputation, reputation, demandChange, potentialChange } };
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
