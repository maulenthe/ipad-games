import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyOrder, dailyStreak, recordDaily, encodeResult, verifyResult, secondsToNextOrder } from '../src/sim/daily.js';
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


test('a streak counts distinct consecutive UTC dates and retains the best replay', () => {
  let h = [];
  for (const [date, points] of [['2026-12-02', 4], ['2026-12-03', 8], ['2026-12-03', 2], ['2026-12-04', 5]]) h = recordDaily(h, { date, points });
  assert.equal(dailyStreak(h, '2026-12-04T23:00:00Z'), 3);
  assert.equal(dailyStreak(h, '2026-12-06T00:00:00Z'), 0);
  assert.equal(h.length, 3);
  assert.equal(h[1].points, 8);
});

test('result code detects changed values and round trips without a server', () => {
  const result = { date: '2026-12-04', mapId: 'kohlental', wave: 12, lives: 5, points: 1200, stars: 2 };
  const code = encodeResult(result);
  assert.deepEqual(verifyResult(code), result);
  assert.equal(verifyResult(code.replace('.1200.', '.1300.')), null);
  assert.equal(verifyResult('nonsense'), null);
  assert.throws(() => encodeResult({ ...result, stars: 9 }), RangeError);
});


test('countdown rolls over precisely at midnight UTC', () => {
  assert.equal(secondsToNextOrder('2026-12-04T23:59:59Z'), 1);
  assert.equal(secondsToNextOrder('2026-12-05T00:00:00Z'), 86400);
  assert.throws(() => secondsToNextOrder('invalid'), RangeError);
});
