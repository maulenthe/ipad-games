import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { createSaver } from '../src/engine/save.js';

test('manual checkpoint survives autosaves, reload, new game and a failed replacement', () => {
  const entries = new Map();
  let full = false;
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem(key, value) { if (full) throw Error('quota'); entries.set(key, value); },
    removeItem: key => entries.delete(key),
  };
  globalThis.window = { localStorage: storage };
  try {
    const saver = createSaver('test');
    const state = createState(12);
    const before = structuredClone(state);
    assert.equal(saver.hasCheckpoint(), false);
    assert.ok(saver.markCheckpoint(state, 2));
    state.tick++;
    assert.ok(saver.save(state));
    saver.clear();
    const reopened = createSaver('test');
    full = true;
    assert.equal(reopened.markCheckpoint(state, 3), false);
    assert.deepEqual(reopened.readCheckpoint(), { state: before, step: 2 });
    entries.set('test:checkpoint', '{}');
    assert.equal(reopened.readCheckpoint(), null);
  } finally { delete globalThis.window; }
});
