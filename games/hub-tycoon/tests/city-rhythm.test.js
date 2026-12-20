import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { arrivalCoveredByNotice, cityNotice, connectionBonus, nextCityAnnouncement, nextConnectionNotice } from '../src/sim/city-rhythm.js';
import { capacity, queueStatus } from '../src/sim/demand.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { pushEvent, SAVE_VERSION, waitingTotal } from '../src/sim/state.js';
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';
import { playMinutes } from './bots.js';

const rhythm = CONFIG.cities.rhythm;
const arrivalInterval = 1 / CONFIG.demand.arrivalsPerDay;

test('Amsterdam is announced three days before it opens and the next city follows one interval later', () => {
  const state = createNewGame('network', 17);
  const first = rhythm.firstDay;
  runDays(state, first - rhythm.announceDays - 1);
  assert.equal(nextCityAnnouncement(state), null);
  runDays(state, 1);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'AMS', days: 3 });
  runDays(state, rhythm.announceDays);
  assert.equal(state.lastDay, first);
  assert.ok(state.unlocked.includes('AMS'));
  assert.equal(state.airports.AMS.connection.due, first + rhythm.connectionDays);
  runDays(state, rhythm.interval - rhythm.announceDays);
  assert.equal(nextCityAnnouncement(state), null, 'Munich waits while Amsterdam has no flight');
  runDays(state, rhythm.interval * 2);
  assert.equal(state.unlocked.includes('MUC'), false, 'no new city piles up without a flight');
  const { routeId } = act(state, { type: 'openRoute', a: 'AMS', b: state.airports.AMS.connection.dest });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(state, arrivalInterval);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'MUC', days: rhythm.announceDays }, 'the full announcement follows the first flight');
  runDays(state, rhythm.announceDays);
  assert.ok(state.unlocked.includes('MUC'));
});

test('a city served quickly keeps the minimum interval to the next city', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay + 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'AMS', b: state.airports.AMS.connection.dest });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(state, rhythm.interval - rhythm.announceDays - 1);
  assert.deepEqual(nextCityAnnouncement(state), { id: 'MUC', days: rhythm.announceDays });
  assert.equal(state.nextUnlockDay, rhythm.firstDay + rhythm.interval);
});

test('the notice shows the open connection until it has a flight, then the next city', () => {
  const state = createNewGame('network', 17);
  runDays(state, rhythm.firstDay - rhythm.announceDays);
  assert.deepEqual(cityNotice(state), { id: 'AMS', days: 3 });
  runDays(state, rhythm.interval);
  assert.equal(nextCityAnnouncement(state), null);
  const { connection } = state.airports.AMS;
  assert.deepEqual(cityNotice(state), { id: 'AMS', bonus: connectionBonus(state, connection), left: connection.due - state.lastDay, open: true });
  assert.ok(cityNotice(state).left > 0 && cityNotice(state).left <= rhythm.connectionDays, 'the notice says how long the bonus still runs');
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
  const savedTick = state.arrivalTick;
  state.arrivalTick = savedTick * 4 / CONFIG.demand.arrivalsPerDay; // a real v23 save counted four arrivals per day
  delete state.progress;
  delete arrival.cityId;
  const restored = deserialize(serialize(state));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored, JSON.parse(previous));
  const { connection } = restored.airports.AMS;
  assert.deepEqual(cityNotice(restored), { id: 'AMS', bonus: connectionBonus(restored, connection), left: connection.due - restored.lastDay, open: true });
});

test('the welcome bonus shrinks every day and a late city costs no reputation', () => {
  const opening = createNewGame('network', 17);
  runDays(opening, rhythm.firstDay);
  const { connection } = opening.airports.AMS;
  assert.equal(connectionBonus(opening, connection), rhythm.connectionBonus, 'the full bonus on the opening day');
  const halfway = { ...opening, lastDay: opening.lastDay + rhythm.connectionDays / 2 };
  assert.ok(connectionBonus(halfway, connection) < rhythm.connectionBonus);
  assert.ok(connectionBonus(halfway, connection) > 0);
  assert.equal(connectionBonus({ ...opening, lastDay: connection.due }, connection), 0);

  const active = createNewGame('network', 17);
  const idle = createNewGame('network', 17);
  for (const state of [active, idle]) state.swings = null; // this test is about the city alone, not about demand swings
  for (const state of [active, idle]) runDays(state, rhythm.firstDay + 2);
  const { dest, due } = active.airports.AMS.connection;
  assert.equal(waitingTotal(active.airports.AMS), 2 * rhythm.passengersPerDay);
  const { routeId } = act(active, { type: 'openRoute', a: 'AMS', b: dest });
  runDays(active, arrivalInterval);
  assert.ok(active.airports.AMS.connection, 'an empty route has no service');
  act(active, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const expected = connectionBonus(active, active.airports.AMS.connection);
  const bonusBefore = active.week.bonus ?? 0;
  runDays(active, arrivalInterval);
  assert.equal(active.airports.AMS.connection, null);
  assert.equal((active.week.bonus ?? 0) - bonusBefore, expected, 'the city pays the bonus of the day of its first flight');
  assert.ok(active.events.some(({ kind, cityId }) => kind === 'bonus' && cityId === 'AMS'));
  runDays(active, due - active.day);
  assert.ok(active.stats.delivered > 0);

  // The idle airline flies its first route but never connects Amsterdam.
  const home = act(idle, { type: 'openRoute', a: dest, b: idle.unlocked.find(id => id !== dest && id !== 'AMS') });
  act(idle, { type: 'addPlane', routeId: home.routeId, planeType: 'turboprop' });
  const reputation = [];
  for (let day = 0; day < rhythm.connectionDays * 2; day += 1) {
    runDays(idle, 1);
    reputation.push(idle.reputation);
  }
  assert.ok(idle.airports.AMS.connection, 'the city still waits');
  assert.ok(reputation.every(value => value >= reputation[0] - 1), 'no penalty after the bonus is gone: ' + reputation.join(' '));
  assert.equal(idle.events.some(({ text }) => text.startsWith('Amsterdam wartet')), false);
});

test('money curve day 1–30: an active airline grows city by city, a passive one is not flooded with cities', () => {
  const DAY = CONFIG.time.secondsPerDay * CONFIG.time.daysPerWeek; // one player day at 1×
  const active = playMinutes({ strategy: 'active', seconds: 30 * DAY, seed: 3 });
  const passive = playMinutes({ strategy: 'passive', seconds: 30 * DAY, seed: 3 });
  const curve = active.cashByMinute;
  assert.ok(curve.every(cash => cash > -50_000), 'the active airline never falls deep into debt: ' + curve.join(' '));
  assert.ok(curve.filter(cash => cash < 0).length <= 2, 'at most a short dip below zero: ' + curve.join(' '));
  const startCities = CONFIG.earlyGame.cities.length;
  assert.ok(active.state.unlocked.length >= startCities + 8, 'the active airline gets a new city every few days: ' + active.state.unlocked.length);
  assert.ok(active.state.unlocked.filter(id => active.state.airports[id].connection).length <= 1);
  assert.equal(passive.state.unlocked.length, startCities + 1, 'only one city waits for the passive airline');
  assert.ok(active.state.stats.delivered > 3 * passive.state.stats.delivered);
  assert.ok(passive.state.reputation >= CONFIG.reputation.start - 15, 'a waiting city costs no reputation: ' + Math.round(passive.state.reputation));
});

test('ordinary bookings accumulate at several evenly spaced points within the same day', () => {
  const state = createNewGame('scenario', 17);
  act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  const berlin = state.airports.BER;
  let previous = waitingTotal(berlin); // the opening crowd already waits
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
  assert.equal(queueStatus(airport, cap, state.rhythm).overloadDaysLeft, CONFIG.airports.overloadGraceDays - CONFIG.airports.overloadConfirmDays);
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
