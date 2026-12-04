import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyOrder } from '../src/sim/daily.js';
import { CONFIG } from '../src/config.js';

test('UTC dates choose a stable order independent of time of day', () => {
  assert.deepEqual(dailyOrder('2026-12-04T00:00:00Z'), dailyOrder('2026-12-04T23:59:59Z'));
  assert.notDeepEqual(dailyOrder('2026-12-04T23:59:59Z'), dailyOrder('2026-12-05T00:00:00Z'));
  assert.throws(() => dailyOrder('invalid'), RangeError);
});

test('60 consecutive days have distinct map and modifier combinations', () => {
  const start = Date.UTC(2026, 11, 4);
  const orders = Array.from({ length: 60 }, (_, i) => dailyOrder(start + i * CONFIG.daily.dayMs));
  assert.equal(new Set(orders.map(({ mapId, modifiers }) => `${mapId}:${modifiers.join(',')}`)).size, 60);
  for (const order of orders) {
    assert.ok(CONFIG.maps[order.mapId]);
    assert.ok(CONFIG.difficulty.levels[order.difficulty]);
    assert.ok(order.modifiers.length >= 1 && order.modifiers.length <= 2);
    assert.ok(order.modifiers.every(id => CONFIG.modifiers[id]));
  }
});

test('locked order maps fall back to Kohlental without changing the shared seed', () => {
  const all = dailyOrder('2026-12-04T12:00:00Z');
  const locked = dailyOrder('2026-12-04T12:00:00Z', []);
  assert.equal(locked.mapId, CONFIG.defaultMap);
  assert.equal(locked.seed, all.seed);
  assert.deepEqual(locked.modifiers, all.modifiers);
});
