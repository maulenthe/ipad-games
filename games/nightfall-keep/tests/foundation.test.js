// Foundation tests – keep them green. Add gameplay tests in separate files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { random } from '../src/engine/rng.js';
import { GAME } from '../src/config.js';
import { readFileSync } from 'node:fs';

test('same seed -> same random sequence (determinism)', () => {
  const a = createState(42);
  const b = createState(42);
  const seqA = Array.from({ length: 5 }, () => random(a));
  const seqB = Array.from({ length: 5 }, () => random(b));
  assert.deepEqual(seqA, seqB);
});

test('simulation step advances time at night only', () => {
  const s = createState(1);
  for (let i = 0; i < 20; i++) step(s, 0.05);
  assert.equal(s.tick, 20);
  assert.equal(s.time, 0, 'time stands still by day');
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 20; i++) step(s, 0.05);
  assert.ok(Math.abs(s.time - 1) < 1e-9);
});

test('save roundtrip preserves state', () => {
  const s = createState(7);
  step(s, 0.05);
  random(s);
  const restored = deserialize(serialize(s));
  assert.deepEqual(restored, s);
  assert.equal(restored.saveVersion, SAVE_VERSION);
});

test('invalid save is rejected', () => {
  assert.throws(() => deserialize('{"foo":1}'));
  assert.throws(() => deserialize(JSON.stringify({ saveVersion: SAVE_VERSION + 1 })));
});

test('unknown action is rejected with a reason', () => {
  const r = applyAction(createState(1), { type: 'doesNotExist' });
  assert.equal(r.ok, false);
  assert.ok(r.reason);
});

test('meta.json version matches config version', () => {
  const meta = JSON.parse(readFileSync(new URL('../meta.json', import.meta.url), 'utf8'));
  assert.equal(meta.version, GAME.version);
  assert.equal(meta.slug, GAME.slug);
});
