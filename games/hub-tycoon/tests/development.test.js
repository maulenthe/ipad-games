import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { planeCosts } from '../src/sim/fleet.js';
import { applyAction } from '../src/sim/actions.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { weekSettlement } from './funded.js';
import { recordPassengers } from '../src/sim/development.js';
import { updatePlanes } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { turnaroundFactor } from '../src/sim/airport.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

const buy = (s, id) => applyAction(s, { type: 'buyDevelopment', id });

test('passenger milestones are rewarded once and prerequisites are enforced', () => {
  const s = createState(1);
  const { passengers, nodes } = CONFIG.development;
  assert.equal(buy(s, 'fuel').ok, false);
  s.stats.delivered = passengers[1];
  assert.equal(recordPassengers(s), 2);
  assert.equal(recordPassengers(s), 0);
  assert.equal(buy(s, 'turnaround').ok, false);
  assert.equal(buy(s, 'fuel').ok, true);
  assert.equal(buy(s, 'fuel').ok, false);
  assert.equal(s.development.points, 1);
  s.stats.delivered = passengers[2];
  recordPassengers(s);
  assert.equal(buy(s, 'turnaround').ok, true);
  assert.equal(turnaroundFactor(s.airports.BER, s), nodes.turnaround.factor);
});

test('fuel savings appear both in cash and in route accounts', () => {
  const s = createState(1);
  s.development.points = 1;
  buy(s, 'fuel');
  const { routeId } = applyAction(s, { type: 'openRoute', a: 'BER', b: 'LON' });
  assert.ok(applyAction(s, { type: 'addPlane', routeId, planeType: 'narrow' }).ok);
  s.planes[0].wait = 0;
  const cash = s.cash;
  updatePlanes(s, 0.1);
  const fuel = Math.round(distanceKm('BER', 'LON') * CONFIG.planes.narrow.fuelPerKm * CONFIG.development.nodes.fuel.factor / 10) * 10;
  assert.equal(s.cash, cash - fuel);
  assert.equal(s.week.fuel, fuel);
  assert.equal(s.routes[0].week.fuel, fuel);
});

test('weekly accounts grant points only at a profitable year end', () => {
  const s = createState(1);
  const { profitTarget, profitPoints } = CONFIG.development;
  const { daysPerWeek, weeksPerYear } = CONFIG.time;
  s.day = daysPerWeek * (weeksPerYear - 1);
  s.week.revenue = profitTarget + CONFIG.economy.overheadPerWeek * 2;
  weekSettlement(s);
  assert.equal(s.development.points, 0);
  s.day += daysPerWeek;
  weekSettlement(s);
  assert.equal(s.development.points, profitPoints);
  assert.equal(s.development.yearProfit, 0);
});

test('marketing multiplies premium demand and the fleet branch unlocks a widebody early', () => {
  const s = createState(1);
  const { nodes } = CONFIG.development;
  const normal = weeklyDemand(s, 'BER', 'LON');
  const premium = weeklyDemand(s, 'BER', 'LON', 140);
  s.development.points = 6;
  assert.equal(buy(s, 'campaign').ok, true);
  assert.equal(buy(s, 'premium').ok, true);
  assert.ok(Math.abs(weeklyDemand(s, 'BER', 'LON') / normal - nodes.campaign.factor) < 1e-10);
  assert.ok(Math.abs(weeklyDemand(s, 'BER', 'LON', 140) / premium
    - nodes.campaign.factor * nodes.premium.factor) < 1e-10);
  const plane = { type: 'buyPlane', planeType: 'widebody' };
  s.cash = CONFIG.planes.widebody.price;
  assert.equal(applyAction(s, plane).ok, false);
  assert.equal(buy(s, 'widebody').ok, true);
  assert.equal(applyAction(s, plane).ok, true);
  assert.equal(buy(s, 'contract').ok, true);
  s.day = CONFIG.time.daysPerWeek;
  weekSettlement(s);
  assert.equal(s.lastWeek.maintenance, 0, 'an aircraft in the hangar needs no maintenance');
  assert.equal(planeCosts(s, 'widebody').maintenance, Math.round(CONFIG.planes.widebody.maintenancePerWeek * nodes.contract.factor));
});

test('old saves inherit milestones from delivered passengers without losing their fleet', () => {
  const s = createState(2);
  applyAction(s, { type: 'buyPlane', planeType: 'narrow' });
  s.saveVersion = 7;
  delete s.development;
  for (const plane of s.planes) delete plane.acquiredDay;
  s.stats.delivered = CONFIG.development.passengers[2];
  const restored = deserialize(serialize(s));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.development.points, 3);
  assert.equal(recordPassengers(restored), 0);
  assert.deepEqual(restored.planes, s.planes.map(plane => ({ ...plane, acquiredDay: null })));
  assert.deepEqual(deserialize(serialize(restored)), restored);
});
