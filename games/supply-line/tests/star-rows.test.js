// QA 2026-12-02: the campaign card lists three star goals, each with its talent point.
import test from 'node:test';
import assert from 'node:assert/strict';
import { starRows } from '../src/campaign.js';

test('three stars, three rows in star order', () => {
  const rows = starRows(15, 'Höchstens 4 Depots');
  assert.deepEqual(rows.map((r) => r.key), ['win', 'lives', 'challenge']);
  assert.equal(rows[0].text, 'Sieg');
  assert.equal(rows[1].text, 'Mindestens 15 Leben');
  assert.equal(rows[2].text, 'Herausforderung: Höchstens 4 Depots');
});

test('without a challenge two rows', () => {
  assert.deepEqual(starRows(12, null).map((r) => r.key), ['win', 'lives']);
});
