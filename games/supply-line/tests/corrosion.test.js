import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrosion, stepCorrosion } from '../src/sim/corrosion.js';

test('corrosion refreshes independently and does not stack damage', () => {
  const original = applyCorrosion(null, 6, 2);
  const refreshed = applyCorrosion(original, 4, 3);
  assert.deepEqual(original, { remaining: 2, damagePerSecond: 6, elapsed: 0 });
  assert.deepEqual(refreshed, { remaining: 3, damagePerSecond: 6, elapsed: 0 });
});
test('pulses stop at expiry, even when a step is longer than the effect', () => {
  const effect = applyCorrosion(null, 6, 2);
  const result = stepCorrosion(effect, 3, 0.5);
  assert.equal(result.pulses, 4);
  assert.equal(result.effect, null);
});
test('partial ticks carry across updates without losing damage', () => {
  const start = applyCorrosion(null, 6, 2);
  const a = stepCorrosion(start, 0.3, 0.5);
  assert.equal(a.pulses, 0);
  const b = stepCorrosion(a.effect, 0.2, 0.5);
  assert.equal(b.pulses, 1);
  assert.ok(Math.abs(b.effect.remaining - 1.5) < 1e-9);
});
