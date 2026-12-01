// QA 2026-12-01 (Kupferschlucht „Höchstens 4 Armbrüste“): before the choice the player sees how many more he may
// build (card „4 / 4 ★“) and the ✓ button warns in red when the build costs the third star.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { buildLimit, stepChallenge } from '../src/sim/challenge.js';
import { confirmPlace } from '../src/placement.js';

const camp = (mapId) => createState(1, mapId, 'normal', 'campaign');

test('a crossbow limit shows on the crossbow card only and turns full at the limit', () => {
  const s = camp('kupferschlucht');
  assert.deepEqual(buildLimit(s, 'crossbow'), { value: 0, n: 4, full: false });
  assert.equal(buildLimit(s, 'mortar'), null);
  assert.equal(buildLimit(s, 'depot'), null);
  for (let i = 0; i < 4; i++) s.buildings.push(makeBuilding(s, 'crossbow', 2 + i * 2, 24));
  assert.deepEqual(buildLimit(s, 'crossbow'), { value: 4, n: 4, full: true });
});

test('a tower limit counts on every tower card, a depot limit on the depot card', () => {
  const e = camp('eisenkessel');
  assert.equal(buildLimit(e, 'crossbow').n, 8);
  assert.equal(buildLimit(e, 'mortar').n, 8);
  assert.equal(buildLimit(e, 'depot'), null);
  const k = camp('kohlental');
  assert.equal(buildLimit(k, 'depot').n, 4);
  assert.equal(buildLimit(k, 'crossbow'), null);
});

test('no limit on the cards in a classic match or once the challenge is broken', () => {
  assert.equal(buildLimit(createState(1, 'kupferschlucht'), 'crossbow'), null);
  const s = camp('kupferschlucht');
  for (let i = 0; i < 5; i++) s.buildings.push(makeBuilding(s, 'crossbow', 2 + i * 2, 24));
  assert.equal(stepChallenge(s), true);
  assert.equal(buildLimit(s, 'crossbow'), null);
});

test('the ✓ button carries the warning of the preview', () => {
  const a = { x: 400, y: 300 };
  const b = { x: 440, y: 340 };
  assert.equal(confirmPlace(a, b, 1180, 820, true, 50).breaks, false);
  assert.equal(confirmPlace(a, b, 1180, 820, true, 50, true).breaks, true);
});

test('the warning button is wider, so „★ verlieren“ and the cost fit in one row', () => {
  const a = { x: 400, y: 300 };
  const b = { x: 440, y: 340 };
  assert.ok(confirmPlace(a, b, 1180, 820, true, 50, true).w > confirmPlace(a, b, 1180, 820, true, 50).w);
});
