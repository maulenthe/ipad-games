import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { planNight } from '../src/sim/waves.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('difficulty changes common waves but never duplicates the boss', () => {
  const queue = (difficulty) => planNight(createState(22, difficulty), 30).queue;
  const easy = queue('easy');
  const normal = queue('normal');
  const hard = queue('hard');
  assert.ok(easy.length < normal.length && normal.length < hard.length);
  for (const wave of [easy, normal, hard]) assert.equal(wave.filter(({ type }) => type === 'darkness').length, 1);
  assert.equal(deserialize(serialize(createState(22, 'hard'))).difficulty, 'hard');
});

test('legacy saves keep the active wave and use normal thereafter', () => {
  const old = createState(31);
  old.saveVersion = 6;
  delete old.difficulty;
  const restored = deserialize(serialize(old));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.difficulty, 'normal');
  assert.deepEqual(restored.wave, old.wave);
});
