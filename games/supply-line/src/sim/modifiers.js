// Optional rules for the whole run, fixed when the match starts.
import { CONFIG } from '../config.js';

/** Copy and normalize the selection in config order, dropping unknown IDs and duplicates. */
export function applyModifiers(state) {
  const selected = Array.isArray(state.modifiers) ? state.modifiers : [];
  return { ...state, modifiers: Object.keys(CONFIG.modifiers).filter((id) => selected.includes(id)) };
}

/** Combined multiplier of a rule (1 for an ordinary match). */
export function modMul(state, key) {
  let factor = 1;
  for (const id of state.modifiers ?? []) {
    factor *= CONFIG.modifiers[id]?.effects?.[key] ?? 1;
  }
  // SLC-019: endless milestones work like modifiers taken during the match (not in the score factor)
  for (const id of state.milestones ?? []) factor *= CONFIG.milestones.pool[id]?.effects?.[key] ?? 1;
  return factor;
}

/** Score factors multiply when modifiers are combined. */
export function scoreFactor(modifiers) {
  const selection = applyModifiers({ modifiers }).modifiers;
  return selection.reduce((factor, id) => factor * CONFIG.modifiers[id].score, 1);
}
