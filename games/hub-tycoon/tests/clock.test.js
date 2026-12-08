// Clock, flight time and demand fit together (Gesellschafter 07.12.: „komisches Tempo im Vergleich zu Zeit und Nachfrage“).
// The player's day is one simulation week: CONFIG.time explains the names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { clock, span } from '../src/sim/format.js';
import { distanceKm } from '../src/sim/geo.js';
import { routeForecast } from '../src/sim/route-forecast.js';
import { createNewGame as fundedGame } from './funded.js';
import { createNewGame, step } from '../src/sim/state.js';
import { DT, act } from './helpers.js';

const T = CONFIG.time;
const hours = simDays => simDays * T.hoursPerDay / T.daysPerWeek;

test('the calendar: one day lasts about a minute, and the clock counts days and hours', () => {
  const seconds = T.secondsPerDay * T.daysPerWeek;
  assert.ok(seconds >= 45 && seconds <= 75, `${seconds} s`);
  assert.deepEqual(clock(0), { day: 1, hour: 0 });
  assert.deepEqual(clock(T.daysPerWeek / 2), { day: 1, hour: 12 });
  assert.deepEqual(clock(T.daysPerWeek), { day: 2, hour: 0 });
  assert.deepEqual(clock(3 * T.daysPerWeek + T.daysPerWeek / 4), { day: 4, hour: 6 });
  assert.equal(span(T.daysPerWeek), '1 Tag');
  assert.equal(span(3 * T.daysPerWeek), '3 Tage');
  assert.equal(span(3 * T.daysPerWeek, true), '3 Tagen');
  assert.equal(span(T.daysPerWeek / 2), '12 Std.');
});

test('a flight takes plausible time on the clock: hours by distance, a short turnaround', () => {
  const { turboprop, narrow, widebody } = CONFIG.planes;
  const flight = (a, b, model) => hours(distanceKm(a, b) / model.speed);
  const short = flight('BER', 'PAR', turboprop);
  assert.ok(short >= 2 && short <= 3.5, `Berlin–Paris ${short.toFixed(1)} h`);
  const medium = flight('LON', 'ROM', narrow);
  assert.ok(medium >= 2.5 && medium <= 5, `London–Rom ${medium.toFixed(1)} h`);
  const long = flight('LON', 'JFK', widebody);
  assert.ok(long >= 7 && long <= 11, `London–New York ${long.toFixed(1)} h`);
  for (const model of Object.values(CONFIG.planes)) {
    const turnaround = hours(model.turnaroundDays) * 60;
    assert.ok(turnaround >= 30 && turnaround <= 100, `${model.name} ${turnaround.toFixed(0)} min`);
  }
  assert.ok(turboprop.speed < narrow.speed && narrow.speed < widebody.speed);
});

test('demand per day fits what an aircraft carries: the first Turboprop serves most of Berlin–Paris', () => {
  const state = createNewGame('free', 5);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'assignPlane', routeId });
  const plan = routeForecast(state, state.routes[0]);
  assert.ok(plan.flights >= 5 && plan.flights <= 10, `${plan.flights} flights per day`);
  const share = plan.seats / plan.demand;
  assert.ok(share >= 0.6 && share <= 1.2, `seats cover ${Math.round(share * 100)} % of the daily demand`);
});

/** Departure times (simulation days) from `city` over `cycles` round trips. */
function departures(state, route, city, simDays) {
  const times = [];
  const flying = new Map(state.planes.map(plane => [plane.id, plane.mode === 'air']));
  for (let i = 0; i < simDays * state.secondsPerDay / DT; i++) {
    step(state, DT);
    for (const plane of state.planes) {
      const air = plane.mode === 'air';
      if (air && !flying.get(plane.id) && plane.from === city) times.push(state.day);
      flying.set(plane.id, air);
    }
  }
  return times;
}

test('departures are regular: aircraft of one route keep an even distance', () => {
  for (const count of [2, 3, 4]) {
    const state = fundedGame('free', 8);
    const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
    const route = state.routes[0];
    for (let i = 0; i < count; i++) {
      act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
      // The player adds aircraft at arbitrary moments.
      for (let k = 0; k < (i + 1) * 37; k++) step(state, DT);
    }
    const { speed, turnaroundDays } = CONFIG.planes.turboprop;
    const cycle = 2 * (distanceKm('BER', 'PAR') / speed + turnaroundDays);
    departures(state, route, 'BER', 3 * cycle); // the aircraft find their distance
    const times = departures(state, route, 'BER', 3 * cycle);
    assert.ok(times.length >= 2 * count, `${times.length} departures`);
    for (let i = 1; i < times.length; i++) {
      const gap = times[i] - times[i - 1];
      assert.ok(Math.abs(gap - cycle / count) < 0.25 * cycle / count,
        `${count} aircraft: gap ${hours(gap).toFixed(1)} h, even would be ${hours(cycle / count).toFixed(1)} h`);
    }
  }
});

test('the first aircraft of a route still starts at once', () => {
  const state = createNewGame('free', 3);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'assignPlane', routeId });
  assert.ok(state.planes[0].wait <= CONFIG.planes.turboprop.turnaroundDays);
});
