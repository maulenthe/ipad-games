import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { planeCosts, resaleAtAge, seatsPerWeek } from '../src/sim/fleet.js';
import { bankruptcyForecast, weeklyLeasing } from '../src/sim/finance.js';
import { onboard, updatePlanes } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { createState, routeById, SAVE_VERSION } from '../src/sim/state.js';
import { weekSettlement } from './funded.js';
import { migrate } from '../src/sim/migrate.js';

const firstDayYearTwo = CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear * (CONFIG.planes.widebody.unlockYear - 1);
const act = (state, type, fields) => applyAction(state, { type, ...fields });

function open(state, a, b) {
  const result = act(state, 'openRoute', { a, b });
  assert.equal(result.ok, true, result.reason);
  return result.routeId;
}

function add(state, routeId, planeType) {
  const result = act(state, 'addPlane', { routeId, planeType });
  assert.equal(result.ok, true, result.reason);
  return state.planes.find((p) => p.id === result.planeId);
}

CONFIG.demand.openingCrowd = 0; // these tests count single passengers

test('lease costs match the route and company reports and stop after return', () => {
  const state = createState(3);
  const routeId = open(state, 'LON', 'PAR');
  const { signing, leaseWeek, maintenance, purchase } = planeCosts(state, 'turboprop');
  const comparisonWeeks = CONFIG.fleet.lease.comparisonWeeks;
  assert.ok(signing < purchase);
  assert.ok(signing + comparisonWeeks * leaseWeek > purchase - resaleAtAge('turboprop', comparisonWeeks));
  const cashBefore = state.cash;
  const { planeId } = act(state, 'addPlane', { routeId, planeType: 'turboprop', leased: true });
  const plane = state.planes.find((airframe) => airframe.id === planeId);
  assert.equal(plane.leased, true);
  assert.equal(state.cash, cashBefore - signing);
  assert.equal(weeklyLeasing(state), leaseWeek);
  assert.equal(act(state, 'sellPlane', { planeId }).ok, false);
  state.day = CONFIG.time.daysPerWeek * CONFIG.report.weeksPerMonth;
  weekSettlement(state);
  assert.equal(state.lastWeek.leasing, leaseWeek);
  assert.equal(state.lastMonth.totals.leasing, leaseWeek);
  assert.equal(routeById(state, routeId).lastWeek.fixed, maintenance + leaseWeek + CONFIG.economy.slotFeePerWeek);
  const cashAfterWeek = state.cash;
  const forecastBeforeReturn = bankruptcyForecast(state);
  assert.ok(act(state, 'unassignPlane', { routeId }).ok);
  assert.ok(act(state, 'sellPlane', { planeId }).ok);
  assert.equal(state.cash, cashAfterWeek, 'leased aircraft have no resale value');
  assert.equal(weeklyLeasing(state), 0);
  assert.ok(bankruptcyForecast(state) >= forecastBeforeReturn);
  state.day += CONFIG.time.daysPerWeek;
  weekSettlement(state);
  assert.equal(state.lastWeek.leasing, 0);
});

test('leasing is available in the first chapter and respects funds and model restrictions', () => {
  const training = createState(3, 'scenario');
  const routeId = open(training, 'BER', 'PAR');
  const intent = { routeId, planeType: 'turboprop', leased: true };
  const lease = act(training, 'addPlane', intent);
  assert.ok(lease.ok);
  assert.ok(training.planes.find(plane => plane.id === lease.planeId).leased);
  assert.equal(training.planes[0].route, null);
  const state = createState(3, 'free');
  const short = open(state, 'LON', 'PAR');
  const long = open(state, 'LON', 'MAD');
  assert.match(act(state, 'addPlane', { ...intent, routeId: long }).reason, /Reichweite/);
  assert.match(act(state, 'buyPlane', { planeType: 'widebody', leased: true }).reason, /Monat 3/);
  state.cash = planeCosts(state, 'turboprop').signing - 1;
  const before = structuredClone(state);
  assert.match(act(state, 'addPlane', { ...intent, routeId: short }).reason, /Zu wenig Geld/);
  assert.deepEqual(state, before);
});

test('v15 flight and accounting data migrate as owned aircraft without historical lease fees', () => {
  const state = createState(3, 'alpine');
  const routeId = open(state, 'BER', 'ZRH');
  const aircraft = add(state, routeId, 'turboprop');
  state.day = CONFIG.report.weeksPerMonth * CONFIG.time.daysPerWeek;
  weekSettlement(state);
  const old = structuredClone(state);
  old.saveVersion = 15;
  delete old.planes[0].leased;
  for (const report of [old.week, old.month, old.lastWeek, old.lastMonth.totals]) delete report.leasing;
  const updated = migrate(old);
  assert.equal(updated.saveVersion, SAVE_VERSION);
  assert.deepEqual(updated.planes[0], aircraft);
  assert.deepEqual(updated.lastMonth, state.lastMonth);
  assert.equal(updated.cash, state.cash);
  assert.equal(updated.scenarioEndDay, state.scenarioEndDay);
});

test('Widebody purchases unlock with the third month in the hangar and on a route', () => {
  const state = createState();
  const routeId = open(state, 'LON', 'PAR');
  state.day = firstDayYearTwo - 0.01;
  const before = structuredClone(state);
  assert.match(act(state, 'buyPlane', { planeType: 'widebody' }).reason, /Monat 3/);
  assert.match(act(state, 'addPlane', { routeId, planeType: 'widebody' }).reason, /Monat 3/);
  assert.deepEqual(state, before);
  state.day = firstDayYearTwo;
  const bought = act(state, 'buyPlane', { planeType: 'widebody' });
  assert.equal(bought.ok, true, bought.reason);
  assert.equal(state.cash, before.cash - CONFIG.planes.widebody.price);
  const cash = state.cash;
  assert.equal(add(state, routeId, 'widebody').id, bought.planeId);
  assert.equal(state.cash, cash);
  state.cash = CONFIG.planes.widebody.price;
  assert.equal(add(state, routeId, 'widebody').route, routeId);
  assert.equal(state.cash, 0);
});

test('Range limits purchases, hangar assignment and moves without mutating state', () => {
  const state = createState();
  const short = open(state, 'LON', 'PAR');
  const long = open(state, 'LON', 'MAD');
  const plane = add(state, short, 'turboprop');
  const before = structuredClone(state);
  for (const result of [
    act(state, 'addPlane', { routeId: long, planeType: 'turboprop' }),
    act(state, 'movePlane', { routeId: long, planeId: plane.id }),
  ]) assert.match(result.reason, /Reichweite/);
  assert.deepEqual(state, before);
  const bought = act(state, 'buyPlane', { planeType: 'turboprop' });
  assert.equal(bought.ok, true);
  assert.match(act(state, 'assignPlane', { routeId: long, planeId: bought.planeId }).reason, /Reichweite/);
  const narrow = act(state, 'buyPlane', { planeType: 'narrow' });
  assert.equal(act(state, 'assignPlane', { routeId: long }).planeId, narrow.planeId);
});

test('Moving a grounded plane reuses its airframe and delays departure for the full refit', () => {
  const state = createState();
  const source = open(state, 'LON', 'PAR');
  const target = open(state, 'LON', 'BER');
  const plane = add(state, source, 'narrow');
  const cash = state.cash;
  assert.equal(act(state, 'movePlane', { planeId: plane.id, routeId: target }).ok, true);
  assert.equal(state.planes.length, 1);
  assert.equal(state.cash, cash);
  assert.equal(plane.route, target);
  assert.equal(plane.mode, 'refit');
  const half = CONFIG.fleet.refitDays / 2;
  updatePlanes(state, half);
  assert.equal(state.stats.flights, 0);
  updatePlanes(state, half);
  assert.equal(plane.mode, 'air');
  assert.equal(routeById(state, target).week.seats, 150);
});

test('Moving an airborne plane preserves its passengers, source revenue and pending move across a save', () => {
  const state = createState();
  const source = open(state, 'LON', 'PAR');
  const target = open(state, 'LON', 'BER');
  const plane = add(state, source, 'narrow');
  state.airports[plane.from].waiting.push({ dest: plane.to, next: plane.to, n: 20, day: 0 });
  updatePlanes(state, plane.wait);
  assert.equal(onboard(plane), 20);
  assert.equal(act(state, 'movePlane', { planeId: plane.id, routeId: target }).afterLanding, true);
  assert.equal(plane.route, source);
  assert.equal(plane.pendingRoute, target);
  assert.equal(act(state, 'movePlane', { planeId: plane.id, routeId: target }).ok, false);
  const saved = migrate(JSON.parse(JSON.stringify(state)));
  const [restored] = saved.planes;
  updatePlanes(saved, distanceKm(restored.from, restored.to) / CONFIG.planes.narrow.speed + 1);
  assert.equal(saved.stats.delivered, 20);
  assert.equal(routeById(saved, source).week.pax, 20);
  assert.ok(routeById(saved, source).week.revenue > 0);
  assert.equal(routeById(saved, target).week.revenue, 0);
  assert.equal(restored.route, target);
  assert.equal(restored.pendingRoute, null);
  assert.equal(restored.wait, CONFIG.fleet.refitDays);
});

test('Closing the destination route cancels a pending move without interrupting the flight', () => {
  const state = createState();
  const source = open(state, 'LON', 'PAR');
  const target = open(state, 'LON', 'BER');
  const plane = add(state, source, 'narrow');
  updatePlanes(state, plane.wait);
  act(state, 'movePlane', { planeId: plane.id, routeId: target });
  act(state, 'closeRoute', { routeId: target });
  assert.equal(plane.pendingRoute, null);
  assert.equal(plane.mode, 'air');
  updatePlanes(state, distanceKm(plane.from, plane.to) / CONFIG.planes.narrow.speed + 1);
  assert.equal(plane.route, source);
  assert.equal(plane.mode, 'ground');
});

test('Mixed fleet uses actual seats and speed for capacity and the model fuel cost at departure', () => {
  const state = createState();
  state.day = firstDayYearTwo;
  state.cash = 10_000_000;
  const routeId = open(state, 'LON', 'PAR');
  const route = routeById(state, routeId);
  const planes = Object.keys(CONFIG.planes).map((type) => add(state, routeId, type));
  const dist = distanceKm(route.a, route.b);
  const { turboprop, narrow, widebody } = CONFIG.planes;
  assert.equal(seatsPerWeek(route, planes), Math.round(CONFIG.time.daysPerWeek * (
    50 / (dist / turboprop.speed + turboprop.turnaroundDays)
    + 150 / (dist / narrow.speed + narrow.turnaroundDays)
    + 300 / (dist / widebody.speed + widebody.turnaroundDays)
  )));
  // Line all three up in London (a new aircraft normally keeps its distance to the others).
  for (const plane of planes) Object.assign(plane, { from: 'LON', to: 'PAR', mode: 'ground', wait: 0 });
  state.airports.LON.waiting.push({ dest: 'PAR', next: 'PAR', n: 501, day: 0 });
  updatePlanes(state, 1);
  assert.deepEqual(planes.map(onboard), [50, 150, 300]);
  assert.equal(state.airports.LON.waiting[0].n, 1);
  assert.equal(route.week.seats, 500);
  assert.equal(route.week.fuel, [turboprop, narrow, widebody].reduce(
    (total, model) => total + Math.round(dist * model.fuelPerKm / 10) * 10, 0));
  const dayFraction = 0.1;
  updatePlanes(state, dayFraction);
  assert.deepEqual(planes.map((p) => p.t), [turboprop, narrow, widebody].map((model) =>
    dayFraction * model.speed / dist));
  const maintenance = turboprop.maintenancePerWeek + narrow.maintenancePerWeek + widebody.maintenancePerWeek;
  weekSettlement(state);
  assert.equal(state.lastWeek.maintenance, maintenance);
  assert.equal(route.lastWeek.fixed, maintenance + CONFIG.economy.slotFeePerWeek);
});

test('Migration preserves a v5 Narrowbody in flight and adds an empty pending destination', () => {
  const state = createState();
  const routeId = open(state, 'LON', 'PAR');
  const plane = add(state, routeId, 'narrow');
  updatePlanes(state, plane.wait);
  state.saveVersion = 5;
  delete plane.pendingRoute;
  delete plane.acquiredDay;
  const expected = { ...plane, acquiredDay: null, pendingRoute: null };
  const restored = migrate(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored.planes[0], expected);
});
