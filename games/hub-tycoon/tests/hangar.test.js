// Flugzeug von der Route in den Hangar (Gesellschafter 20.12.): parken, dort nur Leasing zahlen, später neu einsetzen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { act, runDays } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { planeCosts, TO_HANGAR } from '../src/sim/fleet.js';
import { onboard } from '../src/sim/flights.js';
import { routeForecast } from '../src/sim/route-forecast.js';
import { createNewGame, routeById } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { hangarCost } from '../src/sim/statement.js';

const DAY = CONFIG.time.daysPerWeek;

function network() {
  const state = createNewGame('free', 6);
  state.cash = 1_000_000;
  const first = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  const second = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  act(state, { type: 'assignPlane', routeId: first });
  const leased = act(state, { type: 'addPlane', routeId: first, planeType: 'turboprop', leased: true }).planeId;
  return { state, first, second, own: state.planes[0], leased: state.planes.find(plane => plane.id === leased) };
}

test('ein Tipp stellt genau dieses Flugzeug in den Hangar; am Boden sofort', () => {
  const { state, first, own, leased } = network();
  assert.equal(leased.mode, 'ground');
  const result = act(state, { type: 'unassignPlane', planeId: leased.id });
  assert.deepEqual(result, { ok: true, planeId: leased.id, afterLanding: false });
  assert.equal(leased.route, null);
  assert.equal(own.route, first, 'the other aircraft keeps flying');
  assert.equal(applyAction(state, { type: 'unassignPlane', planeId: leased.id }).ok, false, 'it is already in the hangar');
  assert.equal(applyAction(state, { type: 'unassignPlane', planeId: 999 }).ok, false);
});

test('in der Luft landet es zuerst: Kein Fluggast geht verloren, dann steht es im Hangar', () => {
  const { state, first, own } = network();
  while (own.mode !== 'air' || onboard(own) === 0) runDays(state, 0.05);
  const aboard = onboard(own);
  const deliveredBefore = state.stats.delivered;
  const result = act(state, { type: 'unassignPlane', planeId: own.id });
  assert.equal(result.afterLanding, true);
  assert.equal(own.pendingRoute, TO_HANGAR);
  assert.equal(own.route, first, 'it finishes its flight');
  assert.equal(applyAction(state, { type: 'unassignPlane', planeId: own.id }).ok, false, 'one order is enough');
  assert.equal(applyAction(state, { type: 'movePlane', planeId: own.id, routeId: state.routes[1].id }).ok, false);
  assert.ok(routeForecast(state, routeById(state, first)).seats < 2 * 349, 'the plan of the route already counts without it');
  assert.deepEqual(deserialize(serialize(state)), state, 'the order survives a save');
  while (own.route !== null) runDays(state, 0.05);
  assert.equal(own.pendingRoute, null);
  assert.equal(onboard(own), 0);
  assert.ok(state.stats.delivered >= deliveredBefore + aboard, 'its passengers arrived');
});

test('im Hangar: keine Flugkosten, keine Wartung, die Leasingrate läuft weiter', () => {
  const { state, first, own, leased } = network();
  act(state, { type: 'unassignPlane', planeId: leased.id });
  runDays(state, DAY); // close the running day
  const { maintenance, leaseWeek } = planeCosts(state, 'turboprop');
  assert.equal(hangarCost(state, leased), leaseWeek);
  assert.equal(hangarCost(state, own), 0, 'an own aircraft costs nothing in the hangar');
  runDays(state, DAY);
  assert.equal(state.lastWeek.leasing, leaseWeek, 'the lease rate runs on');
  assert.equal(state.lastWeek.maintenance, maintenance, 'only the flying aircraft is maintained');
  const route = routeById(state, first);
  assert.equal(route.lastWeek.fixed, maintenance + CONFIG.economy.slotFeePerWeek, 'the route no longer carries the parked aircraft');
  assert.equal(route.lastWeek.flights > 0, true);
  // Both parked: no flight, no fuel.
  while (own.route !== null) { applyAction(state, { type: 'unassignPlane', planeId: own.id }); runDays(state, 0.05); }
  runDays(state, DAY - (state.lastDay % DAY));
  runDays(state, DAY);
  assert.equal(state.lastWeek.fuel, 0);
  assert.equal(state.lastWeek.maintenance, 0);
  assert.equal(state.lastWeek.leasing, leaseWeek);
});

test('aus dem Hangar fliegt es später auf einer anderen Route', () => {
  const { state, second, leased } = network();
  act(state, { type: 'unassignPlane', planeId: leased.id });
  runDays(state, 2 * DAY);
  const cash = state.cash;
  const result = act(state, { type: 'assignPlane', routeId: second, planeId: leased.id });
  assert.equal(result.planeId, leased.id);
  assert.equal(state.cash, cash, 'setting it on a route costs nothing');
  assert.equal(leased.route, second);
  runDays(state, DAY);
  assert.ok(routeById(state, second).week.flights + routeById(state, second).lastWeek.flights > 0, 'it flies the new route');
});
