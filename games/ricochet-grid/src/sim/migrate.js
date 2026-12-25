// Saves. When the state shape changes: 1. raise SAVE_VERSION in state.js, 2. add a step here (N-1 -> N),
// 3. add a test with an old save in tests/.
import { SAVE_VERSION } from './state.js';

// v10 (v0.16): a new game – the core moves, waves end with the clock, items instead of boosts and tree. A run from
// before cannot go on in it, so it is dropped. Open cores and records live in their own store (sim/meta.js) and stay.
const FIRST = 10;
const STEPS = {};

/** The save in today's shape, or null when it is a run of the old game. */
export function migrate(data) {
  if (data.saveVersion < FIRST) return null;
  if (data.saveVersion > SAVE_VERSION) throw new Error('Spielstand stammt aus einer neueren Version');
  let s = data;
  while (s.saveVersion < SAVE_VERSION) s = { ...STEPS[s.saveVersion](s), saveVersion: s.saveVersion + 1 };
  return s;
}
