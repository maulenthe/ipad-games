import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { bankruptcyForecast } from '../src/sim/finance.js';
import { createNewGame } from '../src/sim/state.js';
import { act, runDays } from './helpers.js';

function runFirstRoute(seed, profile, cities, planes) {
  const state = createNewGame('free', seed, profile);
  const [a, b] = cities;
  const { routeId } = act(state, { type: 'openRoute', a, b });
  for (let i = 0; i < planes; i++) act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  runDays(state, 12 * CONFIG.time.daysPerWeek);
  return state;
}

test('a good first route with one premium or two low-cost planes covers its weekly costs', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const [profile, cities, count] of [
      ['classic', ['BER', 'PAR'], 2],
      ['premium', ['LON', 'PAR'], 1],
      ['lowCost', ['BER', 'PAR'], 2],
    ]) {
      const active = runFirstRoute(seed, profile, cities, count);
      assert.ok(active.lastWeek.profit > 0, `${profile}, ${seed}: ${active.lastWeek.profit}`);
      assert.equal(bankruptcyForecast(active), null);
      const weaker = runFirstRoute(seed, profile, ['BER', 'LON'], count);
      assert.ok(weaker.lastWeek.profit < 0, `${profile}, ${seed}: ${weaker.lastWeek.profit}`);
    }
  }
});
