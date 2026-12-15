import test from 'node:test';
import assert from 'node:assert/strict';
import { freeSpan, pickQueueRow } from '../src/queue-hit.js';

test('tapping a visible queue selects its airport, including a row on the left', () => {
  const rows = [
    { city: 'BER', left: 10, right: 80, y: 40, halfHeight: 12 },
    { city: 'PAR', left: -80, right: -10, y: 60, halfHeight: 12 },
  ];
  assert.equal(pickQueueRow(rows, 70, 41), 'BER');
  assert.equal(pickQueueRow(rows, -70, 59), 'PAR');
  assert.equal(pickQueueRow(rows, 81, 40), null);
  assert.equal(pickQueueRow(rows, 20, 53), null);
});

test('overlapping queue targets prefer the closest row', () => {
  const rows = [
    { city: 'BER', left: 0, right: 40, y: 20, halfHeight: 12 },
    { city: 'PAR', left: 0, right: 40, y: 30, halfHeight: 12 },
  ];
  assert.equal(pickQueueRow(rows, 20, 28), 'PAR');
  assert.equal(pickQueueRow([], 20, 28), null);
});

test('an open side panel narrows the strip for labels and queue rows', () => {
  assert.deepEqual(freeSpan(-500, 500, null, 390), { left: -500, right: 500 });
  assert.deepEqual(freeSpan(-500, 500, 'right', 390), { left: -500, right: 110 });
  assert.deepEqual(freeSpan(-500, 500, 'left', 390), { left: -110, right: 500 });
});
