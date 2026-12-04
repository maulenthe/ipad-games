import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrosion, stepCorrosion } from '../src/sim/corrosion.js';

test('corrosion refreshes independently and does not stack damage', () => {
  const original = applyCorrosion(null, 6, 2);
  const refreshed = applyCorrosion(original, 4, 3);
  assert.deepEqual(original, { remaining: 2, damagePerSecond: 6, elapsed: 0 });
  assert.deepEqual(refreshed, { remaining: 3, damagePerSecond: 6, elapsed: 0 });
});
test('pulses punish unarmoured swarms more than armour and stop at expiry', () => {
  const effect = applyCorrosion(null, 6, 2);
  assert.equal(stepCorrosion(effect, 3, 0, 0.5).damage, 12);
  assert.equal(stepCorrosion(effect, 3, 2, 0.5).damage, 4);
  assert.equal(stepCorrosion(effect, 3, 4, 0.5).damage, 0);
  assert.equal(stepCorrosion(effect, 3, 0, 0.5).effect, null);
});
test('partial ticks carry across updates without losing damage', () => {
  const start = applyCorrosion(null, 6, 2);
  const a = stepCorrosion(start, 0.3, 0, 0.5);
  assert.equal(a.damage, 0);
  const b = stepCorrosion(a.effect, 0.2, 0, 0.5);
  assert.equal(b.damage, 3);
  assert.ok(Math.abs(b.effect.remaining - 1.5) < 1e-9);
});
