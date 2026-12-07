import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { capacity } from '../src/sim/demand.js';
import { weeklyLeaseFee } from '../src/sim/fleet.js';
import { developmentImpacts, fleetForecast, hubForecast, priceForecast, weeklyRouteMarket } from '../src/sim/route-forecast.js';
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';

const atNormalPrice = (state, route) => priceForecast(state, route).find(row => row.tier === 'normal');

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
