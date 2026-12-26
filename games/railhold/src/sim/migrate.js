// Saves as text. When the state shape changes: raise SAVE_VERSION in state.js, add a step (N-1 -> N) here and a test.
import { SAVE_VERSION, derive } from './state.js';

// v1 (v0.1) had fixed tower sites and no gold. Those games end here (agreed for v0.2): the player starts a new one.
const STEPS = {};

export const serialize = (s) => JSON.stringify(s, (k, v) => (k[0] === '_' ? undefined : v));

export function deserialize(json) {
  let s = JSON.parse(json);
  if (!s || typeof s !== 'object' || !(s.saveVersion >= 1) || s.saveVersion > SAVE_VERSION) throw new Error('Ungültiger Spielstand');
  while (s.saveVersion < SAVE_VERSION) {
    if (!STEPS[s.saveVersion]) throw new Error('Spielstand aus einer alten Fassung');
    s = STEPS[s.saveVersion](s); s.saveVersion++;
  }
  return derive(s);
}
