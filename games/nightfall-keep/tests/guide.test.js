import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideLift } from '../src/tutorial.js';

// QA 16.12.: the card "Erste Nacht · 1 / 5" lay over the button "Bauen" (1180 × 820).
const card = { left: 14, right: 309, top: 600, bottom: 804 };

test('the guide card moves up above the button its step names', () => {
  const build = { left: 14, right: 110, top: 758, bottom: 806 };
  const lift = guideLift(card, build, 10);
  assert.equal(card.bottom - lift, build.top - 10);
});

test('the guide card stays home when nothing is under it', () => {
  assert.equal(guideLift(card, { left: 900, right: 1160, top: 758, bottom: 806 }, 10), 0);
  assert.equal(guideLift(card, { left: 14, right: 110, top: 400, bottom: 440 }, 10), 0);
  assert.equal(guideLift(card, null, 10), 0);
});

test('the guide card never leaves the screen at the top', () => {
  assert.equal(guideLift(card, { left: 0, right: 200, top: 20, bottom: 810 }, 10), card.top - 10);
});
