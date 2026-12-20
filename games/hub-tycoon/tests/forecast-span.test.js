// Kaufvorschau ehrlich (CEO 20.12.): Die Vorschau nennt eine Spanne – von der Nachfrage heute bis zum besten Ruf –
// und warnt bei vollen Terminals. Die Simulation muss in der Spanne landen (Toleranz 15 % des Umsatzes der Route).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { playMinutes } from './bots.js';
import { act, runDays } from './helpers.js';
import { acquisitionQuote } from '../src/sim/acquisition.js';
import { routeProfit } from '../src/sim/finance.js';
import { fleetForecast, routeForecast } from '../src/sim/route-forecast.js';
import { createNewGame, waitingTotal } from '../src/sim/state.js';
import { capacity } from '../src/sim/demand.js';

const DAY = CONFIG.time.daysPerWeek;

/** Lease a turboprop on `route`, let two days pass, then the mean of five days: { profit, revenue } per day. */
function reality(state, route) {
  act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop', leased: true });
  runDays(state, 2 * DAY);
  let profit = 0;
  let revenue = 0;
  for (let day = 0; day < 5; day++) {
    runDays(state, DAY);
    profit += routeProfit(route.lastWeek) / 5;
    revenue += route.lastWeek.revenue / 5;
  }
  return { profit, revenue };
}

/** Distance of the real profit to the forecast span, as a share of the route's revenue (0 = inside). */
function miss(forecast, real) {
  const low = Math.min(forecast.after.profit, forecast.best.profit);
  const high = Math.max(forecast.after.profit, forecast.best.profit);
  return Math.max(0, low - real.profit, real.profit - high) / real.revenue;
}

test('steigender Ruf: Die Spanne reicht von heute bis zum besten Ruf, und die Simulation liegt darin', () => {
  const state = createNewGame('free', 4);
  const routeId = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  act(state, { type: 'assignPlane', routeId });
  runDays(state, 2 * DAY);
  state.cash = 1_000_000;
  const route = state.routes[0];
  const forecast = fleetForecast(state, route, 'turboprop', { leased: true });
  const [, lease] = acquisitionQuote(state, 'turboprop', route).choices;
  assert.equal(lease.after, forecast.after.profit);
  assert.equal(lease.afterBest, forecast.best.profit);
  assert.ok(lease.afterBest > 1.1 * lease.after, 'a better reputation brings clearly more travellers');
  assert.ok(lease.paybackBest <= lease.payback);
  const real = reality(state, route);
  assert.ok(real.profit > lease.after, 'the old single number was too low');
  assert.ok(miss(forecast, real) <= 0.15, `span ${lease.after}–${lease.afterBest}, real ${Math.round(real.profit)}`);
});

test('bester Ruf und freie Terminals: Die Spanne fällt auf eine Zahl zusammen', () => {
  const state = createNewGame('free', 4);
  const routeId = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  act(state, { type: 'assignPlane', routeId });
  state.cash = 1_000_000;
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(state, 12 * DAY);
  assert.ok(state.reputation > 97);
  const [buy] = acquisitionQuote(state, 'turboprop', state.routes[0]).choices;
  assert.ok(buy.afterBest - buy.after <= CONFIG.acquisition.spanShare * Math.abs(buy.after), `${buy.after} … ${buy.afterBest}`);
});

test('volles Terminal: Die Vorschau rechnet es nicht ein, nennt es aber', () => {
  const state = createNewGame('free', 4);
  state.cash = 1_000_000;
  const routeId = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  act(state, { type: 'assignPlane', routeId });
  const route = state.routes[0];
  assert.deepEqual(acquisitionQuote(state, 'turboprop', route).choices[0].fullTerminals, []);
  state.airports.BER.waiting = [{ dest: 'PAR', next: 'PAR', n: capacity('BER', state), day: 0 }];
  assert.equal(waitingTotal(state.airports.BER), capacity('BER', state));
  for (const choice of acquisitionQuote(state, 'turboprop', route).choices) assert.deepEqual(choice.fullTerminals, ['BER']);
  assert.deepEqual(routeForecast(state, route).fullTerminals, ['BER']);
});

test('viele Käufe in einer laufenden Partie: Die Simulation landet in der Spanne (± 15 % des Umsatzes)', () => {
  const snapshots = [];
  let seen = null;
  playMinutes({ mode: 'free', strategy: 'active', financing: 'buy', seed: 3, seconds: 720, observe(state, phase) {
    if (phase !== 'step' || !state.lastWeek || state.lastWeek === seen) return;
    seen = state.lastWeek;
    if ([4, 12].includes(Math.round(state.day / DAY))) snapshots.push(structuredClone(state));
  } });
  const misses = [];
  for (const snapshot of snapshots) {
    for (const { id } of snapshot.routes) {
      const state = structuredClone(snapshot);
      state.cash = 5_000_000;
      const route = state.routes.find(r => r.id === id);
      const forecast = fleetForecast(state, route, 'turboprop', { leased: true });
      misses.push(miss(forecast, reality(state, route)));
    }
  }
  assert.ok(misses.length >= 8, `${misses.length} quotes`);
  const inside = misses.filter(share => share <= 0.15).length;
  const mean = misses.reduce((sum, share) => sum + share, 0) / misses.length;
  assert.ok(inside >= 0.85 * misses.length, `${inside} of ${misses.length} inside`);
  assert.ok(mean <= 0.08, `mean distance ${mean.toFixed(3)} of the revenue`);
  assert.ok(Math.max(...misses) <= 0.3, `worst ${Math.max(...misses).toFixed(3)}`);
});
