import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradePrice } from '../src/sim/airport.js';
import { applyAction } from '../src/sim/actions.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { planeCosts } from '../src/sim/fleet.js';
import { updatePlanes } from '../src/sim/flights.js';
import { airportUpgradeEffect, investmentForecasts } from '../src/sim/investments.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, monthSettlement, SAVE_VERSION } from '../src/sim/state.js';
import { weekSettlement } from './funded.js';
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
  const outbound = weeklyDemand(state, 'LON', 'PAR', route.price);
  const inbound = weeklyDemand(state, 'PAR', 'LON', route.price);
  const price = upgradePrice('LON', state.airports.LON.upgrades, 'marketing');
  const forecast = investmentForecasts(state, 'LON').marketing;
  assert.ok(forecast.weeklyBenefit > 0);
  assert.equal(forecast.paybackWeeks, Math.ceil(price / forecast.weeklyBenefit));
  const value = companyValueBreakdown(state).total;
  upgrade(state, 'LON', 'marketing');
  assert.equal(weeklyDemand(state, 'LON', 'PAR', route.price), outbound * (1 + CONFIG.airports.marketingDemand));
  assert.equal(weeklyDemand(state, 'PAR', 'LON', route.price), inbound);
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
    variant.planes[0].load = [{ dest: plane.to, price: 100, n: 10 }];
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


test('airport cards compare the effect and price of the next action', () => {
  const state = createState(7);
  state.cash = 10_000_000;
  state.hubs.push('LON');
  const airport = state.airports.LON;
  const expected = {
    terminal: [480, 630], gates: [3, 4], runway: [100, 125],
    lounge: [0, 6], marketing: [100, 125], hangar: [100, 80],
  };
  for (const [kind, [before, after]] of Object.entries(expected)) {
    const quote = airportUpgradeEffect(state, 'LON', kind);
    assert.deepEqual(quote, { level: 0, next: 1, before, after }, kind);
    assert.equal(airport.upgrades[kind], 0, 'the preview does not build the upgrade');
    const cash = state.cash;
    const cost = upgradePrice('LON', airport.upgrades, kind);
    upgrade(state, 'LON', kind);
    assert.equal(cash - state.cash, cost, kind);
    assert.equal(airportUpgradeEffect(state, 'LON', kind).before, after, kind);
  }
  assert.deepEqual(airportUpgradeEffect(state, 'LON', 'hangar'), { level: 1, next: 1, before: 80, after: 80 });
  assert.equal(upgradePrice('LON', airport.upgrades, 'hangar'), null);
});
