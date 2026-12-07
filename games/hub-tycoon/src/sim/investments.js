import { CONFIG } from '../config.js';
import { turnaroundFactor, upgradePrice } from './airport.js';
import { capacity, weeklyDemand } from './demand.js';
import { planeCosts, seatsPerWeek } from './fleet.js';
import { fare } from './flights.js';
import { distanceKm } from './geo.js';
import { planesOnRoute } from './state.js';

export function airportUpgradeEffect(state, city, kind) {
  const airport = state.airports[city];
  const level = airport.upgrades[kind] ?? 0;
  const next = upgradePrice(city, airport.upgrades, kind) === null ? level : level + 1;
  const A = CONFIG.airports;
  const measure = stage => {
    switch (kind) {
      case 'terminal': return capacity(city, state, stage);
      case 'gates': return A.baseGates + stage;
      case 'runway': return Math.round(100 / turnaroundFactor({ upgrades: { runway: stage } }, state));
      case 'lounge': return stage * A.loungeRevenuePerPassenger;
      case 'marketing': return Math.round(100 * (1 + stage * A.marketingDemand));
      case 'hangar': return Math.round(100 * (1 - stage * A.hangarMaintenance));
    }
  };
  return { level, next, before: measure(level), after: measure(next) };
}

export function investmentForecasts(state, city) {
  const rules = CONFIG.airports;
  const upgrades = state.airports[city].upgrades;
  const values = { lounge: 0, marketing: 0, hangar: 0 };
  const marketingGain = rules.marketingDemand / (1 + (upgrades.marketing ?? 0) * rules.marketingDemand);
  for (const route of state.routes) {
    if (route.a !== city && route.b !== city) continue;
    const other = route.a === city ? route.b : route.a;
    const planes = planesOnRoute(state, route.id).filter(plane => plane.pendingRoute === null);
    if (!planes.length) continue;
    const seats = seatsPerWeek(route, planes, state) / 2;
    const outbound = weeklyDemand(state, city, other, route.price);
    const inbound = weeklyDemand(state, other, city, route.price);
    values.lounge += Math.min(seats, inbound) * rules.loungeRevenuePerPassenger;
    const extraPassengers = Math.min(seats, outbound * (1 + marketingGain)) - Math.min(seats, outbound);
    values.marketing += extraPassengers * fare(distanceKm(city, other), route.price, state.profile);
    for (const plane of planes) {
      const current = planeCosts(state, plane.type, route).maintenance;
      const withHangar = Math.round(planeCosts(state, plane.type).maintenance * (1 - rules.hangarMaintenance));
      values.hangar += Math.max(0, current - withHangar);
    }
  }
  return Object.fromEntries(Object.entries(values).map(([kind, amount]) => {
    const cost = upgradePrice(city, upgrades, kind);
    const weeklyBenefit = Math.round(amount);
    const paybackWeeks = cost !== null && weeklyBenefit > 0 ? Math.ceil(cost / weeklyBenefit) : null;
    return [kind, { weeklyBenefit, paybackWeeks }];
  }));
}
