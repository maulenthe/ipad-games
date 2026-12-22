// Pure (de)serialisation – testable in Node. A save holds the workshop before a wave; the pools of a
// running wave (state.rt) are rebuilt on load.
import { migrate } from './migrate.js';
import { createRuntime } from './state.js';
import { recalc } from './mods.js';
import { rollShop } from './shop.js';

export function serialize(state) {
  return JSON.stringify(state, (key, value) => (key === 'rt' ? undefined : value));
}

export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') throw new Error('Ungültiger Spielstand');
  const state = migrate(data);
  state.rt = createRuntime();
  recalc(state);
  if (state.phase === 'shop' && !state.shop.offers.length) rollShop(state); // a migrated save deals its offers anew
  return state;
}
