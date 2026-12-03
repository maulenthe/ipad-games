import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { modifierRows, challengesAvailable } from '../src/modifiers-ui.js';
import { scoreFactor } from '../src/sim/modifiers.js';

test('choice cards describe the actual effects and score factors', () => {
  const rows = modifierRows(CONFIG.modifiers);
  assert.equal(rows.length, 6);
  for (const row of rows) {
    assert.ok(row.icon && row.name && row.detail);
    assert.equal(row.score, scoreFactor([row.id]));
    assert.doesNotMatch(row.detail, /\{n\}/);
  }
  assert.match(rows.find((row) => row.id === 'toughBosses').detail, /150/);
  assert.match(rows.find((row) => row.id === 'shortBuild').detail, /40/);
});

test('challenges unlock independently for each map and difficulty', () => {
  const map = { unlocked: true, stars: { normal: 1, easy: 0 } };
  assert.equal(challengesAvailable(map, 'normal'), true);
  assert.equal(challengesAvailable(map, 'easy'), false);
  assert.equal(challengesAvailable({ ...map, unlocked: false }, 'normal'), false);
});
