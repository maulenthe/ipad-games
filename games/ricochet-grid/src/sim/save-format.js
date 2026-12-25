// Pure (de)serialisation – testable in Node. A save holds the shop before a wave; the pools of a
// running wave (state.rt) are rebuilt on load.
import { migrate } from './migrate.js';
import { createRuntime } from './state.js';
import { recalc } from './mods.js';

export function serialize(state) {
  return JSON.stringify(state, (key, value) => (key === 'rt' ? undefined : value));
}

/** Returns the state, or null for a run of the game before v0.16 (it cannot go on). */
export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') throw new Error('Ungültiger Spielstand');
  const state = migrate(data);
  if (!state) return null;
  state.rt = createRuntime();
  recalc(state);
  return state;
}
