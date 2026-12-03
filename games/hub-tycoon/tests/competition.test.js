import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { divertedDemand, rivalNotice, rivalOnRoute, rivalPrice } from '../src/sim/competition.js';
import { uncontestedDemand, weeklyDemand } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { modelSeatsPerWeek } from '../src/sim/fleet.js';
import { distanceKm } from '../src/sim/geo.js';
import { priceForecast } from '../src/sim/route-forecast.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { SAVE_VERSION } from '../src/sim/state.js';
import { weekSettlement } from './funded.js';
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';

const C = CONFIG.competition;

function withRoutes(mode = 'alpine') {
  const state = createNewGame(mode, 7);
  for (const [a, b] of [['BER', 'ZRH'], ['VIE', 'ROM']]) {
    const { routeId } = act(state, { type: 'openRoute', a, b });
    act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  }
  return state;
}

function settleWeek(state, week) {
  state.day = state.lastDay = week * CONFIG.time.daysPerWeek;
  weekSettlement(state);
}

test('an established route gets two weeks of notice before the rival moves in', () => {
  const state = withRoutes();
  const [first, busiest] = state.routes;
  const announceWeek = C.firstWeek - C.leadWeeks;
  first.week.pax = C.minWeeklyPassengers;
  busiest.week.pax = first.week.pax + 10;
  settleWeek(state, announceWeek - 1);
  assert.equal(rivalNotice(state), null);
  first.week.pax = C.minWeeklyPassengers;
  busiest.week.pax = first.week.pax + 10;
  settleWeek(state, announceWeek);
  const { a, b } = busiest;
  assert.deepEqual(rivalNotice(state), { a, b, weeks: 2 });
  assert.ok(state.events.some(({ text }) => text.includes('Nordlicht Air plant Wien–Rom in 2 Wochen')));
  assert.equal(state.competition, null);
  assert.equal(weeklyDemand(state, a, b), uncontestedDemand(state, a, b));

  const resumed = deserialize(serialize(state));
  assert.deepEqual(resumed.competitionPlan, state.competitionPlan);
  act(resumed, { type: 'closeRoute', routeId: busiest.id });
  settleWeek(resumed, C.firstWeek - 1);
  assert.deepEqual(rivalNotice(resumed), { a, b, weeks: 1 });
  assert.equal(divertedDemand(resumed, a, b, 'standard', 100), 0);
  settleWeek(resumed, C.firstWeek);
  assert.equal(resumed.competitionPlan, null);
  assert.equal(rivalNotice(resumed), null);
  assert.deepEqual(resumed.competition, { a, b, since: resumed.lastDay });
  assert.equal(rivalOnRoute(resumed, b, a), true);
  assert.equal(rivalOnRoute(resumed, first.a, first.b), false);
  settleWeek(resumed, C.firstWeek + 1);
  assert.equal(resumed.events.filter(({ text }) => text.includes(C.name)).length, 2);
});

test('a route that reaches the demand threshold late still gets the full notice', () => {
  const state = withRoutes();
  const [route] = state.routes;
  settleWeek(state, C.firstWeek);
  assert.equal(rivalNotice(state), null);
  assert.equal(state.competition, null);
  route.week.pax = C.minWeeklyPassengers;
  settleWeek(state, C.firstWeek + 1);
  assert.deepEqual(rivalNotice(state), { a: route.a, b: route.b, weeks: C.leadWeeks });
  assert.equal(state.competition, null);
});

test('the ticket comparison uses the same directional demand as bookings and the rival has limited seats', () => {
  const state = withRoutes();
  const [route] = state.routes;
  const { a, b } = route;
  const km = distanceKm(a, b);
  state.competition = { a, b, since: 0 };
  assert.equal(rivalPrice(a, b), fare(km, C.tier, C.profile));
  const low = divertedDemand(state, a, b, 'low', 100);
  const premium = divertedDemand(state, b, a, 'premium', 100);
  assert.ok(low > 0 && premium > low && premium <= C.maxShare * 100);
  assert.ok(divertedDemand(state, a, b, 'premium', 100_000) <= modelSeatsPerWeek(km, CONFIG.planes[C.model]) / 2);
  for (const forecast of priceForecast(state, route)) {
    const claim = weeklyDemand(state, a, b, forecast.tier) + weeklyDemand(state, b, a, forecast.tier);
    const total = uncontestedDemand(state, a, b, forecast.tier) + uncontestedDemand(state, b, a, forecast.tier);
    assert.equal(forecast.demand, Math.round(claim));
    assert.equal(forecast.diverted, Math.round(total - claim));
  }
  const control = structuredClone(state);
  control.competition = null;
  runDays(state, 3);
  runDays(control, 3);
  const waiting = s => s.airports[a].waiting.filter(bucket => bucket.dest === b).reduce((n, bucket) => n + bucket.n, 0);
  assert.ok(waiting(state) < waiting(control), `${waiting(state)} vs. ${waiting(control)}`);
});

test('version 21 keeps the existing network and finances and introduces no rival at load time', () => {
  const state = withRoutes();
  state.year.revenue = 12_345;
  const { routes, planes, cash, year } = structuredClone(state);
  state.saveVersion = 21;
  delete state.competition;
  delete state.competitionPlan;
  const migrated = deserialize(serialize(state));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.competition, null);
  assert.deepEqual({ routes: migrated.routes, planes: migrated.planes, cash: migrated.cash, year: migrated.year },
    { routes, planes, cash, year });
});

test('version 22 preserves an active rival and adds no announcement', () => {
  const state = withRoutes();
  state.saveVersion = 22;
  delete state.competitionPlan;
  state.competition = { a: 'BER', b: 'ZRH', since: 168 };
  const migrated = deserialize(serialize(state));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.competitionPlan, null);
  assert.deepEqual(migrated.competition, state.competition);
  assert.deepEqual(migrated.routes, state.routes);
});
