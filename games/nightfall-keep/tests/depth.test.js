import test from 'node:test';
import assert from 'node:assert/strict';
import { depthOrder, depthY } from '../src/drawing.js';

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

test('QA 15.12.: a single palisade counts at its front end, so a tower beside it is drawn first', () => {
  const pal = { id: 0, kind: 'wall', x: 190, y: 0, ux: -1, uy: 0, building: { type: 'palisade' } };
  const tower = { id: 1, kind: 'build', x: 190, y: 20, building: { type: 'archer' } };
  const out = [];
  depthOrder([pal, tower], 1000, out);
  assert.deepEqual(out.map(s => s.id), [1, 0], 'the tower stands beside the front half of the wall: drawn first');
  assert.ok(depthY(pal) > pal.y);
  assert.equal(depthY({ ...pal, wallLine: {} }), 0, 'a wall line is drawn on its own');
  assert.equal(depthY({ ...pal, ux: 0, uy: 1 }), 0, 'a wall across the screen counts at its middle');
  assert.equal(depthY({ ...pal, building: { type: 'palisade', path: 'stone', level: 2 } }), 0, 'masonry keeps its middle');
});
