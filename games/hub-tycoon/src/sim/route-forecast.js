import { CONFIG } from '../config.js';
import { distanceKm } from './geo.js';
import { legFuelCost, planeCosts, seatsPerWeek } from './fleet.js';
import { fare } from './flights.js';
import { weeklyDemand } from './demand.js';
import { planesOnRoute } from './state.js';

/** Estimate a week of direct bookings at each ticket price for the current fleet. */
export function priceForecast(state, route) {
  const distance = distanceKm(route.a, route.b);
  const planes = planesOnRoute(state, route.id).filter(plane => plane.pendingRoute === null);
  const seats = seatsPerWeek(route, planes, state);
  let costs = CONFIG.economy.slotFeePerWeek;
  for (const plane of planes) {
    const { maintenance, leaseWeek } = planeCosts(state, plane.type);
    const expectedLegs = seatsPerWeek(route, [plane], state) / CONFIG.planes[plane.type].seats;
    costs += maintenance + (plane.leased ? leaseWeek : 0) + expectedLegs * legFuelCost(state, plane.type, distance);
  }
  costs = Math.round(costs);
  return CONFIG.pricing.tiers.map(tier => {
    const demand = Math.round(weeklyDemand(state, route.a, route.b, tier) + weeklyDemand(state, route.b, route.a, tier));
    const passengers = Math.min(seats, demand);
    const price = fare(distance, tier, state.profile);
    const revenue = passengers * price;
    return { tier, price, demand, seats, load: seats ? Math.round(100 * passengers / seats) : 0, revenue, costs,
      profit: revenue - costs };
  });
}
