import test from 'node:test';
import assert from 'node:assert/strict';
import { depthOrder } from '../src/drawing.js';

test('NK-123: buildings are drawn back to front, split at the keep; the list is reused', () => {
  const slots = [{ id: 0, y: 120 }, { id: 1, y: -150 }, { id: 2, y: 10 }, { id: 3, y: 30 }, { id: 4, y: -150 }];
  const out = ['old'];
  const front = depthOrder(slots, 18, out);
  assert.deepEqual(out.map(s => s.id), [1, 4, 2, 3, 0], 'higher on screen first; the same height keeps build order');
  assert.equal(front, 3, 'slots 3 and 0 stand in front of the keep');
  assert.equal(depthOrder([], 18, out), 0);
  assert.equal(out.length, 0, 'the old frame is cleared');
  assert.deepEqual(slots.map(s => s.id), [0, 1, 2, 3, 4], 'the game state is not reordered');
});
