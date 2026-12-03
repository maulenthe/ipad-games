import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enterScore, normalizeBest } from '../src/records.js';

test('score records compare points independently per map and difficulty', () => {
  const first = enterScore({}, 'rostfluss', 'normal', 20, 1.4);
  assert.equal(first.points, 28);
  assert.equal(first.isNew, true);
  assert.equal(enterScore(first.scores, 'rostfluss', 'normal', 27, 1).isNew, false);
  const other = enterScore(first.scores, 'rostfluss', 'easy', 12, 1);
  assert.equal(other.scores.rostfluss.normal, 28);
  assert.equal(other.scores.rostfluss.easy, 12);
  assert.deepEqual(normalizeBest({ wave: 4, won: false, lives: 3 }).kohlental.normal, { wave: 4, won: false, lives: 3 });
});
