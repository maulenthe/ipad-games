import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { divertedDemand, rivalDaysLeft, rivalNotice, rivalOnRoute, rivalPrice } from '../src/sim/competition.js';
import { uncontestedDemand, weeklyDemand } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { modelSeatsPerWeek } from '../src/sim/fleet.js';
import { distanceKm } from '../src/sim/geo.js';
import { priceForecast, rivalChoice } from '../src/sim/route-forecast.js';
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
  assert.ok(state.events.some(({ text }) => text.includes('Nordlicht Air plant Wien–Rom in 2 Tagen')));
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
  assert.deepEqual(resumed.competition, { a, b, since: resumed.lastDay, cheapDays: 0 });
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
  assert.equal(rivalPrice(a, b), fare(km, C.price, C.profile));
  assert.equal(divertedDemand(state, a, b, C.price, 100), 0, 'the same ticket keeps every traveller');
  const dearer = fare(km, 100, state.profile) / rivalPrice(a, b) - 1;
  assert.equal(divertedDemand(state, a, b, 100, 100), Math.round(dearer * 100), '1 % dearer: 1 % switch');
  assert.equal(divertedDemand(state, b, a, 150, 100), C.maxShare * 100);
  assert.ok(divertedDemand(state, a, b, 140, 100_000) <= modelSeatsPerWeek(km, CONFIG.planes[C.model]) / 2);
  for (const forecast of priceForecast(state, route)) {
    const claim = weeklyDemand(state, a, b, forecast.price) + weeklyDemand(state, b, a, forecast.price);
    const total = uncontestedDemand(state, a, b, forecast.price) + uncontestedDemand(state, b, a, forecast.price);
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
  assert.deepEqual(migrated.competition, { ...state.competition, cheapDays: 0 });
  assert.deepEqual(migrated.routes, state.routes);
});

test('staying not dearer for a week beats the rival, it returns a month later on the busiest route', () => {
  const state = withRoutes();
  const [route] = state.routes;
  const { a, b } = route;
  state.competition = { a, b, since: 0, cheapDays: 0 };
  const settle = (w) => { state.reputation = 60; settleWeek(state, w); }; // faked days carry no passengers: keep the airline alive
  let week = C.firstWeek;
  route.price = 100;
  for (let i = 0; i < C.beatDays; i += 1) settle(week++);
  assert.ok(state.competition, 'a dearer ticket never beats the rival');
  assert.equal(rivalDaysLeft(state), C.beatDays);
  act(state, { type: 'setPrice', routeId: route.id, price: C.price });
  for (let i = 1; i < C.beatDays; i += 1) settle(week++);
  assert.equal(rivalDaysLeft(state), 1);
  route.price = 100;
  settle(week++);
  assert.equal(rivalDaysLeft(state), C.beatDays, 'a dearer day starts the count again');
  route.price = C.price;
  for (let i = 0; i < C.beatDays; i += 1) settle(week++);
  assert.equal(state.competition, null);
  assert.ok(state.events.some(({ text }) => text === `${C.name} gibt Berlin–Zürich auf. Dein Preis darf wieder steigen.`));
  assert.equal(state.rivalBackOn, week - 1 + C.returnDays);
  route.price = 100;
  for (const r of state.routes) r.week.pax = C.minWeeklyPassengers;
  settle(state.rivalBackOn - 1);
  assert.equal(rivalNotice(state), null, 'the rival waits');
  for (const r of state.routes) r.week.pax = C.minWeeklyPassengers;
  settle(state.rivalBackOn);
  assert.ok(rivalNotice(state), 'then it plans a new route');
});

test('an empty route does not count as a price war', () => {
  const state = withRoutes();
  const [route] = state.routes;
  state.competition = { a: route.a, b: route.b, since: 0, cheapDays: 0 };
  route.price = C.price;
  act(state, { type: 'unassignPlane', routeId: route.id });
  for (let i = 0; i < C.beatDays; i += 1) settleWeek(state, C.firstWeek + i);
  assert.equal(rivalDaysLeft(state), C.beatDays);
});

test('version 27 keeps an active rival and starts its count at zero', () => {
  const state = withRoutes();
  state.saveVersion = 27;
  state.competition = { a: 'BER', b: 'ZRH', since: 168 };
  delete state.rivalBackOn;
  const migrated = deserialize(serialize(state));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.deepEqual(migrated.competition, { a: 'BER', b: 'ZRH', since: 168, cheapDays: 0 });
  assert.equal(migrated.rivalBackOn, 0);
});

test('the price window compares matching the rival with staying dearer', () => {
  const state = withRoutes();
  const route = state.routes[1];
  assert.equal(rivalChoice(state, route), null, 'no rival, no choice');
  state.competition = { a: route.a, b: route.b, since: 0, cheapDays: 0 };
  act(state, { type: 'setPrice', routeId: route.id, price: C.price });
  assert.equal(rivalChoice(state, route), null, 'already not dearer');
  act(state, { type: 'setPrice', routeId: route.id, price: CONFIG.pricing.normal });
  const { match, stay } = rivalChoice(state, route);
  assert.equal(match.price, C.price, 'match = the dearest price that is not dearer');
  assert.equal(stay.price, CONFIG.pricing.normal);
  const rows = priceForecast(state, route);
  assert.deepEqual([match.profit, stay.profit], [C.price, CONFIG.pricing.normal].map(p => rows.find(r => r.price === p).profit));
  assert.ok(stay.diverted > match.diverted, 'staying dearer sends travellers to the rival');
});
