import test from 'node:test';
import assert from 'node:assert/strict';
import { decisionGaps } from './decision-gaps.js';

test('decision gaps include waiting before the first and after the last decision', () => {
  assert.deepEqual(decisionGaps([{ time: 91 }, { time: 0 }, { time: 31 }, { time: 61 }], 600), [0, 31, 30, 30, 509]);
  assert.deepEqual(decisionGaps([], 600), [600]);
  assert.deepEqual(decisionGaps([{ time: -1 }, { time: NaN }, { time: 601 }], 600), [600]);
});
