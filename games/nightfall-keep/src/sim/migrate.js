// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { SAVE_VERSION, createState } from './state.js';

const STEPS = {
  // v1 was the foundation build without gameplay (only tile markers):
  // start a fresh realm, keeping the seed.
  1: (s) => {
    const fresh = createState(s.seed ?? 1);
    fresh.saveVersion = 1; // migrate() increments
    return fresh;
  },
};

export function migrate(data) {
  let s = data;
  if (s.saveVersion > SAVE_VERSION) {
    throw new Error('Spielstand stammt aus einer neueren Version');
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Keine Migration von Version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
