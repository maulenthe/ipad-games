// Saves. When the state shape changes: 1. raise SAVE_VERSION in state.js, 2. add a step here (N-1 -> N),
// 3. add a test with an old save in tests/.
import { SAVE_VERSION } from './state.js';

// v10 (v0.16): a new game – the core moves, waves end with the clock, items instead of boosts and tree. A run from
// before cannot go on in it, so it is dropped. Open cores and records live in their own store (sim/meta.js) and stay.
const FIRST = 10;
const STEPS = {
  // v11 (v0.17): `intro` marks the guided first run; the last wave remembers who hurt the core (`last.by`).
  10: (s) => ({ ...s, intro: false, last: s.last ? { ...s.last, by: {} } : null }),
  // v12 (v0.18): every unit remembers the damage it did in the last wave (`dealt`).
  11: (s) => ({ ...s, units: Array.isArray(s.units) ? s.units.map(u => ({ ...u, dealt: 0 })) : s.units }),
  // v13 (v0.19): the last wave remembers the light that was swept up at its end and what became of its boss.
  12: (s) => ({ ...s, last: s.last ? { ...s.last, swept: 0, boss: '', bosses: 0, down: 0 } : null }),
};

/** The save in today's shape, or null when it is a run of the old game. */
export function migrate(data) {
  if (data.saveVersion < FIRST) return null;
  if (data.saveVersion > SAVE_VERSION) throw new Error('save comes from a newer version');
  let s = data;
  while (s.saveVersion < SAVE_VERSION) s = { ...STEPS[s.saveVersion](s), saveVersion: s.saveVersion + 1 };
  return s;
}
