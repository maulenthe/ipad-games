// SLC-003.2: best points per map and difficulty; records from before the points stay valid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { enterResult, pointsOf, normalizeBest, recordText } from '../src/records.js';

const S = CONFIG.score;

test('old records without points get points from wave and lives (factor 1)', () => {
  assert.equal(pointsOf({ wave: 15, won: true, lives: 12, total: 15 }), 15 * S.perWave + 12 * S.perLife);
  assert.equal(pointsOf({ wave: 9, won: false, lives: 0 }), 8 * S.perWave); // the lost wave does not count
  assert.equal(pointsOf({ wave: 47, won: true, lives: 3, total: 15 }), 47 * S.perWave + 3 * S.perLife); // endless
  assert.equal(pointsOf({ wave: 1, won: false, lives: 0 }), 0);
  assert.equal(pointsOf(undefined), null);
  // a v0.193 meta keeps its shape and text
  const old = normalizeBest({ kohlental: { normal: { wave: 15, won: true, lives: 12, total: 15 } } });
  assert.equal(recordText(old.kohlental.normal), 'Sieg mit 12 Leben');
});

test('the best points stay, also when wave and lives come from another match', () => {
  let r = enterResult({}, 'kupfer', { wave: 15, won: true, lives: 5, total: 15, points: 2400 }, 'normal');
  assert.equal(r.best.kupfer.normal.points, 2400);
  // more lives, fewer points (no modifiers): the record line takes the lives, the points stay
  r = enterResult(r.best, 'kupfer', { wave: 15, won: true, lives: 18, total: 15, points: 1860 }, 'normal');
  assert.deepEqual(r.best.kupfer.normal, { wave: 15, won: true, lives: 18, total: 15, points: 2400 });
  // fewer lives, more points: the points rise, the record line stays
  r = enterResult(r.best, 'kupfer', { wave: 15, won: true, lives: 2, total: 15, points: 2600 }, 'normal');
  assert.deepEqual(r.best.kupfer.normal, { wave: 15, won: true, lives: 18, total: 15, points: 2600 });
  // other difficulty: own record
  r = enterResult(r.best, 'kupfer', { wave: 6, won: false, lives: 0, points: 500 }, 'iron');
  assert.equal(r.best.kupfer.iron.points, 500);
  assert.equal(r.best.kupfer.normal.points, 2600);
});

test('an old record without points: a weaker new match keeps the legacy points', () => {
  const best = { rost: { normal: { wave: 15, won: true, lives: 10, total: 15 } } };
  const r = enterResult(best, 'rost', { wave: 7, won: false, lives: 0, points: 600 }, 'normal');
  assert.equal(r.best.rost.normal.points, 15 * S.perWave + 10 * S.perLife);
  assert.equal(r.best.rost.normal.wave, 15);
});
