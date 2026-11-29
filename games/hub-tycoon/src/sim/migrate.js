// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { CONFIG } from '../config.js';
import { SAVE_VERSION, createState } from './state.js';

const STEPS = {
  // v1 was the foundation placeholder (marker grid) without gameplay: start a real game with the same seed.
  1: (s) => ({ ...createState(s.seed ?? 1), saveVersion: 1 }),
  // v2 -> v3: route colours became theme indices, terminals got an overload timer.
  2: (s) => {
    s.routes.forEach((r, i) => { r.colorIndex = i % CONFIG.routeColorCount; delete r.color; });
    for (const ap of Object.values(s.airports)) ap.overload = 0;
    return s;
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
