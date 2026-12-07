import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { routeById } from '../src/sim/state.js';
import { createNewGame } from './funded.js';
import { priceForecast } from '../src/sim/route-forecast.js';
import { weeklyLeaseFee } from '../src/sim/fleet.js';
import { act } from './helpers.js';

function routeWithTwoPlanes(profile, leased) {
  const state = createNewGame('free', 17, profile);
  const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop', leased });
  return { state, route: routeById(state, routeId) };
}

test('ticket choices show direct demand, occupancy, revenue and profit without changing the route', () => {
  for (const profile of ['lowCost', 'premium']) {
    const { state, route } = routeWithTwoPlanes(profile, false);
    const rows = priceForecast(state, route);
    const [low, normal, high] = [rows[0], rows.find(row => row.price === 100), rows.at(-1)];
    assert.ok(low.ticket < normal.ticket && normal.ticket < high.ticket);
    assert.ok(low.demand > normal.demand && normal.demand > high.demand);
    assert.ok(low.load >= normal.load && normal.load > high.load);
    assert.equal(low.seats, high.seats);
    assert.equal(low.costs, high.costs);
    assert.equal(high.revenue, high.ticket * high.passengers);
    assert.ok(Math.abs(high.passengers - Math.min(high.demand, high.seats)) <= 1);
    assert.equal(high.costs, high.flightCosts + high.fixed);
    assert.equal(high.profit, high.revenue - high.costs);
    assert.equal(route.price, 100);
  }
});

test('projected costs reflect leasing and the slot fee when no aircraft is assigned', () => {
  const owned = routeWithTwoPlanes('premium', false);
  const leased = routeWithTwoPlanes('premium', true);
  const [normalOwned] = priceForecast(owned.state, owned.route);
  const [newLease] = priceForecast(leased.state, leased.route);
  assert.equal(newLease.seats, normalOwned.seats);
  assert.equal(newLease.costs, normalOwned.costs + weeklyLeaseFee('turboprop'));

  for (const plane of leased.state.planes) plane.route = null;
  for (const estimate of priceForecast(leased.state, leased.route)) {
    assert.equal(estimate.seats, 0);
    assert.equal(estimate.load, 0);
    assert.equal(estimate.revenue, 0);
    assert.equal(estimate.profit, -CONFIG.economy.slotFeePerWeek);
  }
});
