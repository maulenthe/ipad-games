import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradePrice } from '../src/sim/airport.js';
import { applyAction } from '../src/sim/actions.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { planeCosts } from '../src/sim/fleet.js';
import { updatePlanes } from '../src/sim/flights.js';
import { investmentForecasts } from '../src/sim/investments.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, monthSettlement, SAVE_VERSION, weekSettlement } from '../src/sim/state.js';
import { act } from './helpers.js';

function prepareRoute(state) {
  state.cash = 10_000_000;
  const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  return state.routes.find(route => route.id === routeId);
}

function upgrade(state, city, kind) {
  return act(state, { type: 'upgradeAirport', city, kind });
}

test('city marketing grows local demand only and is an operating expense', () => {
  const state = createState(1);
  const route = prepareRoute(state);
  assert.deepEqual(investmentForecasts(state, 'LON').marketing, { weeklyBenefit: 0, paybackWeeks: null });
  for (let n = 0; n < 4; n++) act(state, { type: 'addPlane', routeId: route.id });
  const outbound = weeklyDemand(state, 'LON', 'PAR', route.tier);
  const inbound = weeklyDemand(state, 'PAR', 'LON', route.tier);
  const price = upgradePrice('LON', state.airports.LON.upgrades, 'marketing');
  const forecast = investmentForecasts(state, 'LON').marketing;
  assert.ok(forecast.weeklyBenefit > 0);
  assert.equal(forecast.paybackWeeks, Math.ceil(price / forecast.weeklyBenefit));
  const value = companyValueBreakdown(state).total;
  upgrade(state, 'LON', 'marketing');
  assert.equal(weeklyDemand(state, 'LON', 'PAR', route.tier), outbound * (1 + CONFIG.airports.marketingDemand));
  assert.equal(weeklyDemand(state, 'PAR', 'LON', route.tier), inbound);
  assert.equal(companyValueBreakdown(state).total, value - price);
  assert.equal(applyAction(state, { type: 'upgradeAirport', city: 'LON', kind: 'marketing' }).ok, false);
});

test('hangar savings appear in weekly maintenance and do not stack across endpoints', () => {
  const state = createState(2);
  const route = prepareRoute(state);
  act(state, { type: 'addPlane', routeId: route.id });
  const { type } = state.planes[0];
  const base = planeCosts(state, type).maintenance;
  const reduced = Math.round(base * (1 - CONFIG.airports.hangarMaintenance));
  assert.equal(investmentForecasts(state, 'LON').hangar.weeklyBenefit, base - reduced);
  upgrade(state, 'LON', 'hangar');
  assert.deepEqual(investmentForecasts(state, 'PAR').hangar, { weeklyBenefit: 0, paybackWeeks: null });
  upgrade(state, 'PAR', 'hangar');
  weekSettlement(state);
  assert.equal(state.lastWeek.maintenance, reduced);
});

test('the destination lounge earns extra cash and is broken out in the monthly report', () => {
  const state = createState(3);
  const route = prepareRoute(state);
  const { planeId } = act(state, { type: 'addPlane', routeId: route.id });
  const plane = state.planes.find(p => p.id === planeId);
  const cashBefore = state.cash;
  const compare = structuredClone(state);
  const loungePrice = upgradePrice(plane.to, state.airports[plane.to].upgrades, 'lounge');
  assert.ok(investmentForecasts(state, plane.to).lounge.weeklyBenefit > 0);
  upgrade(state, plane.to, 'lounge');
  for (const variant of [state, compare]) {
    variant.planes[0].mode = 'air';
    variant.planes[0].t = 0.99;
    variant.planes[0].load = [{ dest: plane.to, tier: 'normal', n: 10 }];
    updatePlanes(variant, 0.2);
  }
  const bonus = 10 * CONFIG.airports.loungeRevenuePerPassenger;
  assert.equal(state.cash - compare.cash, bonus - loungePrice);
  assert.ok(compare.cash > cashBefore);
  assert.equal(state.week.revenue - compare.week.revenue, bonus);
  assert.equal(state.week.loungeRevenue, bonus);
  state.day = CONFIG.time.daysPerWeek;
  weekSettlement(state);
  monthSettlement(state);
  assert.equal(state.lastMonth.totals.loungeRevenue, bonus);
  assert.ok(state.lastMonth.totals.revenue > bonus);
});

test('v18 keeps previously built upgrades and ledgers through the investment migration', () => {
  const old = createState(42);
  old.saveVersion = 18;
  old.airports.LON.upgrades.lounge = 2;
  for (const airport of Object.values(old.airports)) {
    delete airport.upgrades.hangar;
    delete airport.upgrades.marketing;
  }
  old.week.revenue = 700;
  old.month.revenue = 3000;
  delete old.week.loungeRevenue;
  delete old.month.loungeRevenue;
  old.lastMonth = { no: 1, totals: { ...old.month, revenue: 5800 }, routes: [] };
  const loaded = deserialize(serialize(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.airports.LON.upgrades, { terminal: 0, gates: 0, runway: 0, lounge: 2, marketing: 0, hangar: 0 });
  for (const [ledger, revenue] of [[loaded.week, 700], [loaded.month, 3000], [loaded.lastMonth.totals, 5800]]) {
    assert.equal(ledger.revenue, revenue);
    assert.equal(ledger.loungeRevenue, 0);
  }
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});
