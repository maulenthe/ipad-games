import { CONFIG } from '../config.js';
import { turnaroundFactor, upgradePrice } from './airport.js';
import { capacity, transferFactor, weeklyDemand } from './demand.js';
import { seatsPerWeek } from './fleet.js';
import { itineraries, routeBetween } from './network.js';
import { planesOnRoute } from './state.js';

/** Travellers who start in `city` per week, over all destinations. */
export function weeklyTravellers(state, city) {
  let total = 0;
  for (const [dest, itinerary] of itineraries(state, city)) {
    const price = routeBetween(state, city, itinerary.next)?.price;
    total += weeklyDemand(state, city, dest, price) * transferFactor(state, itinerary);
  }
  return Math.round(total);
}

/** Flights per week on all routes of `city` with the current aircraft. */
function weeklyFlights(state, city) {
  let flights = 0;
  for (const route of state.routes) {
    if (route.a !== city && route.b !== city) continue;
    for (const plane of planesOnRoute(state, route.id)) flights += seatsPerWeek(route, [plane], state) / CONFIG.planes[plane.type].seats;
  }
  return Math.round(flights);
}

/** One number before and after for every upgrade: waiting seats, flights per week, travellers per week. */
export function airportUpgradeEffect(state, city, kind) {
  const airport = state.airports[city];
  const level = airport.upgrades[kind] ?? 0;
  const next = upgradePrice(city, airport.upgrades, kind) === null ? level : level + 1;
  const withLevel = stage => stage === level ? state
    : { ...state, airports: { ...state.airports, [city]: { ...airport, upgrades: { ...airport.upgrades, [kind]: stage } } } };
  const measure = stage => {
    switch (kind) {
      case 'terminal': return capacity(city, state, stage);
      case 'runway': return weeklyFlights(withLevel(stage), city);
      case 'marketing': return weeklyTravellers(withLevel(stage), city);
    }
  };
  return { level, next, before: measure(level), after: measure(next) };
}
