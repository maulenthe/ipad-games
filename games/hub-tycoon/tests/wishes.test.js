import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createNewGame, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { fare } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { act, runDays } from './helpers.js';
import { playMinutes } from './bots.js';

const W = CONFIG.wishes;

/** A new free game with London–Paris served by the starter aircraft. */
function servedGame(seed = 1) {
  const state = createNewGame('free', seed);
  const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(state, { type: 'assignPlane', routeId, planeId: state.planes[0].id });
  return state;
}

function waitingOf(state, wish) {
  return state.airports[wish.from].waiting.filter(group => group.wish === wish.id).reduce((n, g) => n + g.n, 0);
}

test('wishes are data: at least 20 groups with a line of praise', () => {
  assert.ok(W.groups.length >= 20);
  for (const group of W.groups) assert.ok(group.who && group.praise);
});

test('a wish starts at a served city after about three minutes and prefers a city without a direct route', () => {
  const state = servedGame();
  runDays(state, W.firstDay - 1);
  assert.equal(state.wishes.list.length, 0, 'no wish during the first minutes');
  runDays(state, 1.5);
  const [wish] = state.wishes.list;
  assert.ok(['LON', 'PAR'].includes(wish.from), 'only a served city sends a group');
  assert.equal(wish.to, 'BER', 'Berlin has no direct route yet');
  assert.ok(W.sizes.includes(wish.n) || wish.n % 10 === 0);
  assert.equal(waitingOf(state, wish), wish.n, 'the group waits at its city');
  assert.equal(wish.reward, wish.n * fare(distanceKm(wish.from, wish.to)) * W.rewardFactor);
  assert.match(state.events.at(-1).text, /wollen von .* nach Berlin\. Frist 3 Tage, Lohn/);
});

test('at most two wishes at the same time', () => {
  const state = servedGame(4);
  let most = 0;
  for (let day = 0; day < 120; day++) {
    runDays(state, 1);
    most = Math.max(most, state.wishes.list.length);
  }
  assert.ok(most >= 1 && most <= W.max, `most: ${most}`);
});

test('a fulfilled wish pays its reward once; the group needs a new route first', () => {
  const state = servedGame();
  runDays(state, W.firstDay + 0.5);
  const [wish] = state.wishes.list;
  state.cash = 1_000_000;
  const { routeId } = act(state, { type: 'openRoute', a: wish.from, b: wish.to });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  let bonus = 0;
  for (let day = 0; day < W.deadlineDays && state.wishes.done === 0; day++) {
    runDays(state, 1);
    bonus = state.week.bonus;
  }
  assert.equal(state.wishes.done, 1);
  assert.ok(!state.wishes.list.some(other => other.id === wish.id));
  assert.ok(bonus >= wish.reward, 'the reward is booked as a bonus');
  const praise = state.events.find(event => event.kind === 'bonus' && event.text.startsWith('Wunsch erfüllt'));
  assert.ok(praise.text.includes(W.groups[wish.group].praise));
  assert.deepEqual(state.wishes.fans, [wish.to], 'the destination has fans now');
  assert.match(praise.text, /hat jetzt Fans: \+20 % Reisende ab /);
});

test('fans: +20 % travellers from that city for good, once per city; new wishes prefer cities without fans', () => {
  const state = servedGame();
  state.cash = 1_000_000;
  act(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  const before = weeklyDemand(state, 'BER', 'LON');
  state.wishes.fans.push('BER');
  const after = weeklyDemand(state, 'BER', 'LON');
  assert.ok(Math.abs(after / before - (1 + W.fanDemand)) < 1e-9, `${before} → ${after}`);
  assert.equal(weeklyDemand(state, 'LON', 'BER') > 0, true);
  runDays(state, W.firstDay + 0.5);
  const [wish] = state.wishes.list;
  assert.notEqual(wish.to, 'BER', 'Berlin already has fans');
  assert.match(state.events.find(event => event.kind === 'wish').text, /Lohn .* und für immer \+20 % Reisende ab /);
});

test('a second fulfilled wish to a city with fans pays money only', () => {
  const state = servedGame();
  runDays(state, W.firstDay + 0.5);
  const [wish] = state.wishes.list;
  state.wishes.fans.push(wish.to);
  state.cash = 1_000_000;
  const { routeId } = act(state, { type: 'openRoute', a: wish.from, b: wish.to });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  for (let day = 0; day < W.deadlineDays && state.wishes.done === 0; day++) runDays(state, 1);
  assert.equal(state.wishes.done, 1);
  assert.deepEqual(state.wishes.fans, [wish.to], 'no second entry');
  const praise = state.events.find(event => event.text.startsWith('Wunsch erfüllt'));
  assert.ok(!praise.text.includes('Fans'));
});

test('a missed wish does no harm: the group leaves without unhappy travellers', () => {
  const state = servedGame();
  runDays(state, W.firstDay + 0.5);
  const [wish] = state.wishes.list;
  const gaveUp = state.stats.gaveUp;
  runDays(state, W.deadlineDays);
  assert.equal(state.wishes.missed, 1);
  assert.equal(waitingOf(state, wish), 0, 'the group is gone');
  assert.equal(state.stats.gaveUp - gaveUp, 0, 'Berlin is not served: nobody of the group counts as unhappy');
  assert.ok(state.events.some(event => event.text.startsWith('Wunsch verpasst')));
});

test('chapters have no wishes', () => {
  for (const mode of ['scenario', 'network', 'alpine', 'transatlantic']) assert.equal(createNewGame(mode, 1).wishes, null, mode);
});

test('save v29 → v30: a running free game gets wishes, a chapter does not', () => {
  const free = servedGame();
  runDays(free, 30);
  free.saveVersion = 29;
  delete free.wishes;
  const migrated = migrate(free);
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.wishes.nextDay, free.lastDay + W.firstDay);
  const chapter = createNewGame('network', 1);
  chapter.saveVersion = 29;
  delete chapter.wishes;
  assert.equal(migrate(chapter).wishes, null);
});

test('save v30 → v31: a free game starts without fans, a chapter keeps no wishes', () => {
  const free = servedGame();
  free.saveVersion = 30;
  delete free.wishes.fans;
  assert.deepEqual(migrate(free).wishes.fans, []);
  const chapter = createNewGame('network', 1);
  chapter.saveVersion = 30;
  assert.equal(migrate(chapter).wishes, null);
});

test('balance: the active bot fulfills at least 60 % of the wishes, the passive one fewer fulfills at least 60 % of the wishes, the passive one fewer', () => {
  for (const seed of [1, 7]) {
    const active = playMinutes({ strategy: 'active', seed, seconds: 1800 }).state.wishes;
    const passive = playMinutes({ strategy: 'passive', seed, seconds: 1800 }).state.wishes;
    const share = active.done / Math.max(1, active.done + active.missed);
    assert.ok(share >= 0.6, `seed ${seed}: ${active.done} of ${active.done + active.missed}`);
    assert.ok(passive.done < active.done, `seed ${seed}: passive ${passive.done}`);
    assert.ok(active.fans.length >= 3, `seed ${seed}: fans in ${active.fans.length} cities`);
  }
});
