import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyOrder, dailyStreak, recordDaily, encodeResult, verifyResult, secondsToNextOrder, dailyResult } from '../src/sim/daily.js';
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


test('daily result uses the actual wave history and ignores regular or unfinished games', () => {
  const state = { daily: { date: '2026-12-04' }, phase: 'won', mapId: 'kohlental', wave: 2, lives: 7, stats: { history: [{ leaked: 0 }, { leaked: 1 }, { leaked: 1 }] } };
  assert.deepEqual(dailyResult(state, 2), { date: '2026-12-04', mapId: 'kohlental', wave: 2, lives: 7, points: 2 * CONFIG.score.perWave + 7 * CONFIG.score.perLife, stars: 2, series: '●◐●' });
  assert.equal(dailyResult({ ...state, daily: null }, 0), null);
  assert.equal(dailyResult({ ...state, phase: 'wave' }, 0), null);
});

import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
test('v28 save migration preserves the game and marks it as non-daily', () => {
  const s = createState(42, 'kohlental', 'normal', 'campaign');
  s.saveVersion = 28; delete s.daily; s.gold = 137;
  const migrated = migrate(s);
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.daily, null);
  assert.equal(migrated.gold, 137);
});

import { dailyPanel } from '../src/daily-ui.js';
test('daily panel offers a start and only offers sharing when a result exists', () => {
  const el = (tag, attrs, ...children) => ({ tag, attrs, children });
  const order = dailyOrder('2026-12-04T12:00:00Z');
  let started = 0;
  const model = { order, remaining: 3600, streak: 2, result: null, running: false };
  const buttons = dailyPanel(el, model, () => started++, () => {}, () => {}).filter(node => node.tag === 'button');
  assert.equal(buttons.length, 2);
  buttons[0].attrs.onclick();
  assert.equal(started, 1);
  const result = { date: '2026-12-04', mapId: 'kohlental', wave: 2, lives: 7, points: 200, stars: 1 };
  let copied = '';
  const withResult = dailyPanel(el, { ...model, result }, () => {}, () => {}, (_, code) => { copied = code; });
  const share = withResult.find(node => node.children.includes('Ergebnis kopieren'));
  share.attrs.onclick();
  assert.deepEqual(verifyResult(copied), result);
});


test('a victory replaces a defeat on the same wave, then lives break a tie', () => {
  const base = { date: '2026-12-04', points: 1200, stars: 0, lives: 0 };
  let h = recordDaily([], base);
  h = recordDaily(h, { ...base, stars: 2, lives: 4 });
  h = recordDaily(h, { ...base, stars: 2, lives: 9 });
  h = recordDaily(h, { ...base, stars: 1, lives: 20 });
  assert.equal(h[0].stars, 2);
  assert.equal(h[0].lives, 9);
});

test('a seeded daily game keeps its order and modifiers when an active save is loaded', () => {
  const order = dailyOrder('2026-12-04T12:00:00Z');
  const s = createState(order.seed, order.mapId, order.difficulty, 'campaign', null, order.modifiers);
  s.daily = order;
  s.gold = 137;
  const restored = migrate(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored.daily, order);
  assert.equal(restored.seed, order.seed);
  assert.deepEqual(restored.modifiers, order.modifiers);
  assert.equal(restored.gold, 137);
});


test('daily points apply the existing modifier score factors', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign', null, ['fastEnemies', 'costlyDepots']);
  s.daily = { date: '2026-12-04' }; s.phase = 'won'; s.wave = 10;
  const result = dailyResult(s, 1);
  const expected = Math.round((10 * CONFIG.score.perWave + s.lives * CONFIG.score.perLife) * CONFIG.modifiers.fastEnemies.score * CONFIG.modifiers.costlyDepots.score);
  assert.equal(result.points, expected);
});
