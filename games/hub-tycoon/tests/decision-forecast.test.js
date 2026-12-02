import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { capacity } from '../src/sim/demand.js';
import { weeklyLeaseFee } from '../src/sim/fleet.js';
import { developmentImpacts, fleetForecast, hubForecast, priceForecast, profileForecast, routeExpansionForecast, weeklyRouteMarket } from '../src/sim/route-forecast.js';
import { createNewGame } from '../src/sim/state.js';
import { act, runDays } from './helpers.js';

const atNormalPrice = (state, route) => priceForecast(state, route).find(row => row.tier === 'normal');

test('the profile quote uses the same initial route and shows the price and traffic trade-off', () => {
  for (const mode of ['free', ...Object.keys(CONFIG.scenarios)]) {
    const low = profileForecast(mode, 'lowCost');
    const high = profileForecast(mode, 'premium');
    assert.deepEqual([low.a, low.b], [high.a, high.b], mode);
    assert.equal(low.seats, high.seats, mode);
    assert.ok(low.price < high.price && low.demand > high.demand, mode);
    assert.equal(high.profit, high.revenue - high.costs, mode);
  }
});

test('Premium leads with one plane and Billig leads with two on the first two chapters', () => {
  for (const mode of ['scenario', 'network']) {
    const low = profileForecast(mode, 'lowCost');
    const high = profileForecast(mode, 'premium');
    assert.ok(high.profit > low.profit, mode);
    assert.ok(low.secondPlane.profit > high.secondPlane.profit, mode);
    assert.equal(low.secondPlane.cost, CONFIG.planes.turboprop.price, mode);
    assert.ok(high.outlook.reputation > low.outlook.reputation, mode);
    assert.equal(low.outlook.demandChange, 0, mode);
    assert.equal(high.outlook.demandChange, 0, mode);
    assert.ok(high.outlook.potentialChange > low.outlook.potentialChange, mode);
  }
});

test('the four-week outlook reproduces its route, fleet and reputation-dependent bookings', () => {
  for (const mode of ['scenario', 'transatlantic']) {
    const quote = profileForecast(mode, 'lowCost');
    const state = createNewGame(mode, 0, 'lowCost');
    const { routeId } = act(state, { type: 'openRoute', a: quote.a, b: quote.b });
    act(state, { type: 'addPlane', routeId, planeType: quote.type });
    const route = state.routes[0];
    const start = state.reputation;
    assert.equal(atNormalPrice(state, route).profit, quote.profit);
    if (mode === 'transatlantic') assert.equal(quote.secondPlane, null);
    runDays(state, CONFIG.profilePreviewWeeks * CONFIG.time.daysPerWeek);
    assert.equal(quote.outlook.reputation, state.reputation);
    assert.equal(quote.outlook.startReputation, start);
    const expected = weeklyRouteMarket(state, route).demand;
    const baseline = weeklyRouteMarket({ ...state, reputation: start }, route).demand;
    assert.equal(quote.outlook.demandChange, 100 * (expected / baseline - 1));
    if (mode === 'transatlantic') assert.ok(quote.outlook.demandChange < 0);
  }
});

test('the expansion comparison quotes the opening charge and the direct route result after assigning a plane', () => {
  const state = createNewGame('network', 5, 'premium');
  const existing = act(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  act(state, { type: 'addPlane', routeId: existing.routeId, planeType: 'turboprop' });
  const before = structuredClone(state);
  const quote = routeExpansionForecast(state, 'BER', 'PAR');
  assert.deepEqual(state, before);
  assert.equal(quote.alternative.route.id, existing.routeId);
  assert.ok(quote.alternative.plan.after.seats > quote.alternative.plan.before.seats);
  const next = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.equal(before.cash - state.cash, quote.openingCost);
  act(state, { type: 'addPlane', routeId: next.routeId, planeType: quote.first.type, leased: quote.first.leased });
  assert.deepEqual(atNormalPrice(state, state.routes.at(-1)), quote.first.after);
});

test('buying and leasing add the same seats and differ by the actual weekly rate', () => {
  const state = createNewGame('free', 5);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes[0];
  const purchase = fleetForecast(state, route, 'turboprop');
  const lease = fleetForecast(state, route, 'turboprop', { leased: true });
  assert.equal(purchase.after.seats, lease.after.seats);
  assert.equal(purchase.after.profit - lease.after.profit, weeklyLeaseFee('turboprop'));
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop', leased: true });
  assert.deepEqual(atNormalPrice(state, route), lease.after);
});

test('a hub preview calculates the new terminal seats and expected transfer demand without spending money', () => {
  const state = createNewGame('alpine', 5);
  for (const city of ['BER', 'VIE', 'ROM']) act(state, { type: 'openRoute', a: 'ZRH', b: city });
  act(state, { type: 'upgradeAirport', city: 'ZRH', kind: 'terminal' });
  const before = structuredClone(state);
  const quote = hubForecast(state, 'ZRH');
  assert.deepEqual(state, before);
  assert.equal(quote.capacity, capacity('ZRH', state));
  assert.ok(quote.transfers > 0 && quote.nextTransfers > quote.transfers);
  act(state, { type: 'makeHub', city: 'ZRH' });
  assert.equal(capacity('ZRH', state), quote.nextCapacity);
  assert.equal(hubForecast(state, 'ZRH').transfers, quote.nextTransfers);
});

test('development shows the weekly direct-flight effect of the same upgrade the action buys', () => {
  const state = createNewGame('free', 5);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes[0];
  const before = atNormalPrice(state, route).profit;
  const impacts = developmentImpacts(state);
  assert.ok(impacts.fuel > 0);
  assert.equal(impacts.widebody, undefined);
  assert.equal(state.development.upgrades.fuel, undefined);
  state.development.points = CONFIG.development.nodes.fuel.cost;
  act(state, { type: 'buyDevelopment', id: 'fuel' });
  assert.equal(atNormalPrice(state, route).profit - before, impacts.fuel);
});
