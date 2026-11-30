import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { chooseRivalRoute, divertedDemand, rivalOnRoute, rivalPrice } from '../src/sim/competition.js';
import { uncontestedDemand, weeklyDemand } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { modelSeatsPerWeek } from '../src/sim/fleet.js';
import { distanceKm } from '../src/sim/geo.js';
import { priceForecast } from '../src/sim/route-forecast.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createNewGame, SAVE_VERSION, weekSettlement } from '../src/sim/state.js';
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

test('rival enters the busiest established market after the opening and announces it once', () => {
  const state = withRoutes();
  const [first, second] = state.routes;
  assert.equal(chooseRivalRoute(state, C.firstWeek), null, 'no sales yet');
  first.week.pax = C.minWeeklyPassengers;
  second.week.pax = first.week.pax + 10;
  assert.equal(chooseRivalRoute(state, C.firstWeek - 1), null, 'protected start');
  state.day = state.lastDay = C.firstWeek * CONFIG.time.daysPerWeek;
  weekSettlement(state);
  assert.deepEqual(state.competition, { a: second.a, b: second.b, since: state.day });
  assert.ok(state.events.some(({ text }) => text.includes(C.name) && text.includes('Wien–Rom')));
  assert.equal(rivalOnRoute(state, first.a, first.b), false);
  assert.equal(weeklyDemand(state, first.a, first.b), uncontestedDemand(state, first.a, first.b));
  act(state, { type: 'closeRoute', routeId: second.id });
  assert.equal(rivalOnRoute(state, second.b, second.a), true);
  assert.equal(chooseRivalRoute(state, C.firstWeek + 1), null);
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
  const migrated = deserialize(serialize(state));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.competition, null);
  assert.deepEqual({ routes: migrated.routes, planes: migrated.planes, cash: migrated.cash, year: migrated.year },
    { routes, planes, cash, year });
});
