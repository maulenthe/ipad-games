import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { acquisitionQuote } from '../src/sim/acquisition.js';
import { applyAction } from '../src/sim/actions.js';
import { createNewGame } from '../src/sim/state.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { playMinutes } from './bots.js';
import { companyValueBreakdown, routeProfit } from '../src/sim/finance.js';
import { routeForecast } from '../src/sim/route-forecast.js';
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

test('without a route the quote names the best and the weakest route; with a route it shows exactly that route (Gesellschafter 20.12.)', () => {
  const state = createNewGame('free', 4);
  state.routes = [];
  state.planes = [];
  const empty = acquisitionQuote(state, 'turboprop');
  assert.equal(empty.choices[0].gain, null, 'no route: nothing to estimate');
  assert.deepEqual([empty.best, empty.worst], [null, null]);
  const [a, b, c] = state.unlocked;
  state.cash = 10_000_000;
  for (const [x, y] of [[a, b], [a, c], [b, c]]) assert.ok(applyAction(state, { type: 'openRoute', a: x, b: y }).ok);
  const open = acquisitionQuote(state, 'turboprop');
  assert.equal(open.route, null, 'no route is chosen for the player');
  assert.equal(open.choices[0].gain, null);
  const gains = state.routes.map(route => acquisitionQuote(state, 'turboprop', route).choices[0].gain);
  assert.equal(open.ranking.length, 3);
  assert.equal(open.best.route, state.routes[gains.indexOf(Math.max(...gains))]);
  assert.equal(open.best.gain, Math.max(...gains));
  assert.equal(open.worst.route, state.routes[gains.indexOf(Math.min(...gains))]);
  assert.equal(open.worst.gain, Math.min(...gains));
  for (const route of state.routes) {
    const quote = acquisitionQuote(state, 'turboprop', route);
    assert.equal(quote.route, route);
    const [buy, lease] = quote.choices;
    assert.equal(buy.gain, buy.after - buy.before);
    assert.ok(lease.gain < buy.gain, 'leasing costs more per day');
    assert.equal(buy.before, routeForecast(state, route).profit, 'before = the plan of the route panel');
  }
});

test('the quote of a route is what the route then earns: plan after the purchase and the days that follow', () => {
  const state = createNewGame('free', 4);
  const routeId = applyAction(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  assert.ok(applyAction(state, { type: 'assignPlane', routeId }).ok);
  state.cash = 1_000_000;
  assert.ok(applyAction(state, { type: 'addPlane', routeId, planeType: 'turboprop' }).ok);
  // Two aircraft carry the demand: the reputation settles, so the demand of today is the demand of next week.
  runDays(state, 12 * CONFIG.time.daysPerWeek);
  const route = state.routes[0];
  const [buy, lease] = acquisitionQuote(state, 'turboprop', route).choices;
  assert.equal(buy.payback, buy.gain > 0 ? Math.ceil(CONFIG.planes.turboprop.price / buy.gain) : null, 'days until the price is earned');
  assert.equal(lease.payback, lease.gain > 0 ? Math.ceil(lease.today / lease.gain) : null);
  assert.ok(buy.loadAfter < buy.loadBefore, 'more seats for the same travellers: the aircraft fly emptier');
  assert.ok(applyAction(state, { type: 'addPlane', routeId, planeType: 'turboprop' }).ok);
  assert.equal(routeForecast(state, route).profit, buy.after, 'the route panel shows the quoted profit after the purchase');
  // The day ledger of the next days (the source of the reports) lands near the quote; the first days fly the old queue away.
  runDays(state, 2 * CONFIG.time.daysPerWeek);
  let earned = 0;
  const days = 5;
  for (let day = 0; day < days; day++) {
    runDays(state, CONFIG.time.daysPerWeek);
    earned += routeProfit(route.lastWeek);
  }
  assert.ok(Math.abs(earned / days - buy.after) <= 0.1 * buy.after, `quoted ${buy.after}, earned ${Math.round(earned / days)} per day`);
});

test('payback: a gain earns the price in whole days; no gain never does', () => {
  const state = createNewGame('free', 4);
  const routeId = applyAction(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  assert.ok(applyAction(state, { type: 'assignPlane', routeId }).ok);
  runDays(state, 2 * CONFIG.time.daysPerWeek);
  state.cash = 1_000_000;
  const [buy] = acquisitionQuote(state, 'turboprop', state.routes[0]).choices;
  assert.ok(buy.gain > 0);
  assert.equal(buy.payback, Math.ceil(CONFIG.planes.turboprop.price / buy.gain));
  assert.ok(buy.payback * buy.gain >= buy.today && (buy.payback - 1) * buy.gain < buy.today);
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
  assert.equal(buy.nextDay, state.lastWeek.profit - state.lastWeek.loanPrincipal + buy.gain);
  assert.equal(buy.short, buy.cashAfter + buy.nextDay < 0);
  // The same plane with a smaller cash: the purchase is out of reach and leasing still loses.
  state.cash = buy.today - 1;
  assert.equal(acquisitionQuote(state, 'turboprop', route).recommend, null);
  // With enough cash for both, a profitable way keeps the fixed costs of one day in reserve.
  state.cash = 10_000_000;
  const rich = acquisitionQuote(state, 'turboprop', route);
  assert.ok(rich.choices.every(choice => !choice.short));
  assert.equal(rich.recommend, 'buy');
});

test('a small cash is no danger while the network covers tomorrow; a deal that leaves it below zero is never recommended (QA-Spaß 09.12.)', () => {
  // The QA case: Berlin side route, day 2, a purchase leaves little cash but the network earns well.
  const state = createNewGame('free', 4);
  const [a, , c] = state.unlocked;
  const { routeId } = applyAction(state, { type: 'openRoute', a, b: c });
  assert.ok(applyAction(state, { type: 'assignPlane', routeId, planeId: state.planes[0].id }).ok);
  runDays(state, 2 * CONFIG.time.daysPerWeek);
  const route = state.routes[0];
  state.cash = CONFIG.planes.turboprop.price + 1_000;
  const covered = acquisitionQuote(state, 'turboprop', route);
  const [buy] = covered.choices;
  assert.ok(buy.affordable && buy.gain > 0 && buy.nextDay > 0 && !buy.short);
  assert.equal(covered.recommend, 'buy');
  // A losing day: the same purchase leaves the cash below zero tomorrow, so no blue button.
  state.lastWeek = { ...state.lastWeek, profit: -60_000 };
  const losing = acquisitionQuote(state, 'turboprop', route);
  assert.ok(losing.choices[0].short && losing.choices[0].gain > 0);
  assert.ok(!losing.choices[1].short, 'leasing keeps the cash above zero');
  assert.equal(losing.recommend, null, 'the lease loses money and the purchase leaves no cash');
  // Before the first day there is no result to repeat.
  const fresh = acquisitionQuote(createNewGame('free', 4), 'turboprop');
  assert.ok(fresh.choices.every(choice => choice.nextDay === null && !choice.short));
});
