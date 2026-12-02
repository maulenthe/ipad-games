import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { arrivalCoveredByNotice, cityNotice, nextCityAnnouncement, nextConnectionNotice } from '../src/sim/city-rhythm.js';
import { capacity, queueStatus } from '../src/sim/demand.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createNewGame, pushEvent, SAVE_VERSION, waitingTotal } from '../src/sim/state.js';
import { act, runDays } from './helpers.js';

const rhythm = CONFIG.cities.rhythm;
const arrivalInterval = 1 / CONFIG.demand.arrivalsPerDay;

test('Amsterdam is announced three days before week two and the next city follows two weeks later', () => {
  const state = createNewGame('network', 17);
  const first = rhythm.firstDay;
  runDays(state, first - rhythm.announceDays - 1);
  assert.equal(nextCityAnnouncement(state), null);
  runDays(state, 1);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'AMS', days: 3 });
  runDays(state, rhythm.announceDays);
  assert.equal(state.lastDay, CONFIG.time.daysPerWeek);
  assert.ok(state.unlocked.includes('AMS'));
  assert.equal(state.airports.AMS.connection.due, first + rhythm.connectionDays);
  runDays(state, rhythm.interval - rhythm.announceDays);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'MUC', days: 3 });
});

test('the notice prioritizes an open connection deadline over the next city opening', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay - rhythm.announceDays);
  assert.deepEqual(cityNotice(state), { id: 'AMS', days: 3 });
  runDays(state, rhythm.interval);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'MUC', days: 3 });
  assert.deepEqual(cityNotice(state), { id: 'AMS', days: 3, open: true });
  const { routeId } = act(state, { type: 'openRoute', a: 'AMS', b: state.airports.AMS.connection.dest });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(state, arrivalInterval);
  assert.equal(nextConnectionNotice(state), null);
  assert.deepEqual(cityNotice(state), { id: 'MUC', days: 3 });
});

test('only the visible deadline for the same city covers its arrival message', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay - rhythm.announceDays);
  assert.equal(arrivalCoveredByNotice(cityNotice(state), 'AMS'), false, 'an announcement has no deadline yet');
  runDays(state, rhythm.announceDays);
  const notice = cityNotice(state);
  assert.equal(arrivalCoveredByNotice(notice, 'AMS'), true);
  assert.equal(arrivalCoveredByNotice(notice, 'MUC'), false, 'another city still gets an arrival message');
  assert.equal(arrivalCoveredByNotice(notice, undefined), false, 'other messages stay visible');
  assert.equal(arrivalCoveredByNotice(null, 'AMS'), false);
});

test('city arrivals include the marker id and a version 23 save keeps every pending day and notification', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay + 1);
  const arrival = state.events.find(({ cityId }) => cityId === 'AMS');
  assert.equal(arrival?.text, 'Neue Stadt: Amsterdam');
  pushEvent(state, 'Kredit ausgezahlt');
  const previous = serialize(state);
  state.saveVersion = 23;
  delete arrival.cityId;
  const restored = deserialize(serialize(state));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored, JSON.parse(previous));
  assert.deepEqual(cityNotice(restored), { id: 'AMS', days: rhythm.connectionDays - 1, open: true });
});

test('a bot that provides service avoids the connection penalty and flies the waiting passengers', () => {
  const active = createNewGame('network', 17);
  const idle = createNewGame('network', 17);
  for (const state of [active, idle]) runDays(state, rhythm.firstDay + 2);
  const { dest, due } = active.airports.AMS.connection;
  assert.equal(waitingTotal(active.airports.AMS), 2 * rhythm.passengersPerDay);
  const { routeId } = act(active, { type: 'openRoute', a: 'AMS', b: dest });
  runDays(active, arrivalInterval);
  assert.ok(active.airports.AMS.connection, 'an empty route has no service');
  act(active, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(active, arrivalInterval);
  assert.equal(active.airports.AMS.connection, null);
  runDays(active, due - active.day);
  runDays(idle, due - idle.day);
  assert.ok(active.stats.delivered > 0);
  assert.ok(idle.airports.AMS.connection.charged);
  assert.equal(idle.reputation, CONFIG.reputation.start - rhythm.reputationLoss);
  assert.equal(idle.events.filter(({ text }) => text.startsWith('Amsterdam hat')).length, 1);
  runDays(idle, 1);
  assert.equal(idle.events.filter(({ text }) => text.startsWith('Amsterdam hat')).length, 1);
});

test('ordinary bookings accumulate at several evenly spaced points within the same day', () => {
  const state = createNewGame('scenario', 17);
  act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  const berlin = state.airports.BER;
  let previous = 0;
  for (let slice = 0; slice < CONFIG.demand.arrivalsPerDay; slice += 1) {
    runDays(state, arrivalInterval);
    const waiting = waitingTotal(berlin);
    assert.ok(waiting > previous);
    assert.ok(waiting - previous < 8);
    previous = waiting;
  }
  assert.equal(state.lastDay, 1);
});

test('a terminal must stay full for one day and clears its warning below 80 percent', () => {
  const state = createNewGame('scenario', 17);
  const airport = state.airports.BER;
  const cap = capacity('BER', state);
  const waiting = { dest: 'PAR', next: 'PAR', n: cap, day: 0 };
  airport.waiting.push(waiting);
  runDays(state, CONFIG.airports.overloadConfirmDays - arrivalInterval);
  assert.equal(queueStatus(airport, cap, state.rhythm).full, false);
  runDays(state, arrivalInterval);
  assert.equal(queueStatus(airport, cap, state.rhythm).full, true);
  assert.equal(queueStatus(airport, cap, state.rhythm).overloadDaysLeft, 2);
  waiting.n = Math.ceil(cap * 0.85);
  runDays(state, arrivalInterval);
  assert.equal(queueStatus(airport, cap, state.rhythm).full, true);
  waiting.n = Math.floor(cap * 0.79);
  runDays(state, arrivalInterval);
  assert.equal(queueStatus(airport, cap, state.rhythm).full, false);
  assert.equal(airport.overload, 0);
});

test('a v16 game keeps its original airport schedule while a new connection survives saving', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay + 2 + arrivalInterval);
  assert.deepEqual(deserialize(serialize(state)), state);
  const old = createNewGame('network', 17);
  old.saveVersion = 16;
  old.day = 65;
  old.lastDay = 65;
  old.nextUnlockDay = 150;
  delete old.rhythm;
  delete old.arrivalTick;
  for (const airport of Object.values(old.airports)) delete airport.connection;
  const migrated = deserialize(serialize(old));
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.rhythm, false);
  assert.equal(migrated.lastDay, 65);
  assert.equal(migrated.arrivalTick, 65);
  assert.equal(migrated.nextUnlockDay, 150);
  assert.deepEqual(migrated.airports, old.airports);
});
