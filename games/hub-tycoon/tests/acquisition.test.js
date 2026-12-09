import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { acquisitionQuote } from '../src/sim/acquisition.js';
import { applyAction } from '../src/sim/actions.js';
import { createNewGame } from '../src/sim/state.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { playMinutes } from './bots.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { runDays } from './helpers.js';

test('both choices quote actual costs and can lease before finance unlocks', () => {
  const state = createNewGame('free', 4);
  const before = structuredClone(state);
  const quote = acquisitionQuote(state, 'turboprop');
  assert.deepEqual(state, before);
  assert.equal(quote.choices[0].today, CONFIG.planes.turboprop.price);
  assert.equal(quote.choices[1].today, CONFIG.planes.turboprop.price * CONFIG.fleet.lease.signingRate);
  assert.ok(quote.choices[1].weekly > quote.choices[0].weekly);
  assert.equal(quote.recommend, 'lease');
  const result = applyAction(state, { type: 'buyPlane', planeType: 'turboprop', leased: true });
  assert.ok(result.ok, result.reason);
  assert.equal(state.cash, before.cash - quote.choices[1].today);
  assert.equal(state.planes.at(-1).leased, true);
  assert.deepEqual(deserialize(serialize(state)), state);
  state.cash = CONFIG.planes.turboprop.price * 3;
  assert.equal(acquisitionQuote(state, 'turboprop').recommend, 'buy');
});

test('purchase and cautious leasing both operate through thirty weeks; inactivity falls behind', () => {
  const buy = playMinutes({ financing: 'buy', seconds: 1800 });
  const lease = playMinutes({ financing: 'lease', seconds: 1800 });
  const passive = playMinutes({ strategy: 'passive', seconds: 1800 });
  for (const result of [buy, lease]) {
    assert.equal(result.state.over, null);
    assert.equal(result.cashByMinute.length, 30);
    assert.ok(result.state.routes.length >= 3);
    assert.ok(result.state.planes.length >= 6);
  }
  assert.ok(lease.state.planes.some(plane => plane.leased));
  assert.ok(buy.state.planes.every(plane => !plane.leased));
  const value = ({ state }) => companyValueBreakdown(state).total;
  assert.ok(value(buy) > 1.5 * value(passive), `${value(buy)} against ${value(passive)}`);
});

test('a plane for the hangar shows its gain on the route where it helps most', () => {
  const state = createNewGame('free', 4);
  state.routes = [];
  state.planes = [];
  assert.equal(acquisitionQuote(state, 'turboprop').choices[0].gain, null, 'no route: nothing to estimate');
  const [a, b, c] = state.unlocked;
  state.cash = 10_000_000;
  for (const [x, y] of [[a, b], [a, c]]) assert.ok(applyAction(state, { type: 'openRoute', a: x, b: y }).ok);
  const quote = acquisitionQuote(state, 'turboprop');
  const gains = state.routes.map(route => acquisitionQuote(state, 'turboprop', route).choices[0].gain);
  assert.equal(quote.route, state.routes[gains.indexOf(Math.max(...gains))]);
  assert.equal(quote.choices[0].gain, Math.max(...gains));
  assert.ok(quote.choices[1].gain < quote.choices[0].gain, 'leasing costs more per day');
});

test('a way that loses money is never recommended; the cash after the deal is shown (QA 09.12.)', () => {
  const state = createNewGame('free', 4);
  const [a, , c] = state.unlocked;
  const { routeId } = applyAction(state, { type: 'openRoute', a, b: c });
  assert.ok(applyAction(state, { type: 'assignPlane', routeId, planeId: state.planes[0].id }).ok);
  runDays(state, 2 * CONFIG.time.daysPerWeek);
  const route = state.routes[0];
  const quote = acquisitionQuote(state, 'turboprop', route);
  const [buy, lease] = quote.choices;
  for (const choice of quote.choices) assert.equal(choice.cashAfter, state.cash - choice.today);
  assert.ok(buy.affordable && buy.gain > 0, 'a second plane pays on this route when bought');
  assert.ok(lease.affordable && lease.gain < 0, 'leased it costs more than it brings');
  assert.equal(quote.recommend, 'buy');
  assert.ok(quote.fixedPerDay > 0);
  assert.equal(buy.tight, buy.cashAfter < quote.fixedPerDay + buy.weekly);
  // The same plane with a smaller cash: the purchase is out of reach and leasing still loses.
  state.cash = buy.today - 1;
  assert.equal(acquisitionQuote(state, 'turboprop', route).recommend, null);
  // With enough cash for both, a profitable way keeps the fixed costs of one day in reserve.
  state.cash = 10_000_000;
  const rich = acquisitionQuote(state, 'turboprop', route);
  assert.ok(rich.choices.every(choice => !choice.tight));
  assert.equal(rich.recommend, 'buy');
});

test('a purchase that leaves less than one day of fixed costs gives way to a profitable lease', () => {
  const state = createNewGame('free', 4);
  const [a, , c] = state.unlocked;
  state.cash = 10_000_000;
  const { routeId } = applyAction(state, { type: 'openRoute', a, b: c });
  assert.ok(applyAction(state, { type: 'assignPlane', routeId, planeId: state.planes[0].id }).ok);
  runDays(state, CONFIG.time.daysPerWeek);
  const fresh = applyAction(state, { type: 'openRoute', a: state.unlocked[1], b: c });
  assert.ok(fresh.ok, fresh.reason);
  const route = state.routes.find(r => r.id === fresh.routeId);
  state.cash = CONFIG.planes.turboprop.price + 1_000;
  const quote = acquisitionQuote(state, 'turboprop', route);
  const [buy, lease] = quote.choices;
  assert.ok(buy.tight && buy.gain > 0 && lease.gain > 0 && !lease.tight);
  assert.equal(quote.recommend, 'lease');
});
