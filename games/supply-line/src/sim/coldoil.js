// Probe „Feuer am Osttor“, Stufe 2 (QA-Spaß 13.12., 6/10: „keine Wahl, sondern ein billiger Notknopf“): on a map with
// `coldOil: n` the oil is frozen. A new pump runs only after n whole waves – the fire answer to the finale must be
// planned, the Meisterstufe stays the late (and dearer) answer. b.thawAt is an optional field (absent = the pump
// runs), so old saves need no migration.
import { CONFIG } from '../config.js';
import { def } from './network.js';

/** Waves a new pump on this map stands frozen, or 0. */
export function coldOil(state) {
  return CONFIG.maps[state.mapId]?.coldOil ?? 0;
}

/** Whole waves played so far (a running wave does not count yet). */
export function wavesDone(state) {
  return state.phase === 'wave' ? state.wave - 1 : state.wave;
}

/** Marks a new extractor on frozen oil: it runs after coldOil(state) whole waves. */
export function freezeNew(state, b) {
  const n = coldOil(state);
  if (n > 0 && def(b.type).terrain === 'oil') b.thawAt = wavesDone(state) + n;
}

/** Whole waves until this pump runs (0 = it runs). */
export function frozenFor(state, b) {
  return b.thawAt == null ? 0 : Math.max(0, b.thawAt - wavesDone(state));
}

/** Would a pump built now run in wave `w`? (A pump runs in wave w when w − 1 whole waves are done by then.) */
export function pumpInTime(state, w) {
  return wavesDone(state) + coldOil(state) <= w - 1;
}
