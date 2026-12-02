// QA 2026-12-02 (Kohlental, Bauphase vor Welle 4): the build hint said red „zu wenig“, the wave preview green
// „Prognose: Nachschub reicht“, and the waves ran at 100 %. Red only when the forecast shows empty towers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balanceLevel } from '../src/sim/supply.js';

const tower = { tower: true, made: 60, need: 82, withNew: 109 };

test('need over made without a forecast is red „zu wenig“', () => {
  assert.equal(balanceLevel(tower), 'short');
});

test('need over made with a forecast that shows empty towers stays red', () => {
  assert.equal(balanceLevel({ ...tower, next: 'short' }), 'short');
});

test('need over made but the forecast of the next wave is fine: amber „knapp“', () => {
  assert.equal(balanceLevel({ ...tower, next: 'ok' }), 'tight');
});

test('enough or no need yet', () => {
  assert.equal(balanceLevel({ tower: true, made: 120, need: 82, withNew: 109, next: 'short' }), 'ok');
  assert.equal(balanceLevel({ tower: false, made: 0, need: 0, newMade: 30 }), 'idle');
});
