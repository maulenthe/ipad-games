// Guided first match (STANDARDS §7): pure step logic, no DOM. The steps are data in
// CONFIG.tutorial.steps; main.js shows them, ui.js draws the card and the spotlight.
import { CONFIG } from './config.js';

const STEPS = () => CONFIG.tutorial.steps;

export function stepCount() {
  return STEPS().length;
}

/** The step at index, or null when the tutorial is over. */
export function stepAt(index) {
  return typeof index === 'number' ? STEPS()[index] ?? null : null;
}

/** Has the player done what the step asks? Steps with a button end only by the button. */
export function stepDone(step, state) {
  if (!step || step.next) return false;
  if (step.build) return state.buildings.filter((b) => b.type === step.build).length >= (step.count ?? 1);
  if (step.until?.wave) return state.wave >= step.until.wave;
  return false;
}

/** Skips steps the player has already done (e.g. built ahead). Returns the new index. */
export function settle(index, state) {
  let i = index;
  while (i < stepCount() && stepDone(STEPS()[i], state)) i++;
  return i;
}

/**
 * Tutorial progress for the meta save when the game boots: null (never decided) starts the
 * tutorial only in a fresh match; an existing match marks it done (the menu can restart it).
 */
export function initialProgress(progress, state) {
  if (progress !== null && progress !== undefined) return progress;
  const fresh = state.wave === 0 && state.buildings.length === 1;
  return fresh ? 0 : 'done';
}

/** What the spotlight shows: { tile: [c, r, w, h] } | { ui: key } | null. */
export function focusOf(step, tool, state = null) {
  if (!step) return null;
  if (step.focusIn && state && state.phase !== step.focusIn) return null;
  if (step.build) return tool === step.build ? { tile: step.tile } : { ui: `build:${step.build}` };
  return step.focus ?? null;
}

/** The card text: the waiting text while the asked action is not possible yet (step.focusIn). */
export function stepText(step, state) {
  if (step.focusIn && step.waitText && state.phase !== step.focusIn) return step.waitText;
  return step.text;
}

/** Should the build countdown stop? Never when the player cannot pay the asked building
 *  (no income comes before the wave – a stopped countdown would lock the match). */
export function wantsHold(step, state) {
  if (!step?.hold || state.phase !== 'build') return false;
  if (step.build) return state.gold >= CONFIG.buildings[step.build].cost;
  return true;
}

/** Is the wave button dimmed? Only during the tutorial, in the steps before CONFIG.tutorial.waveFrom. */
export function waveDimmed(progress) {
  if (typeof progress !== 'number') return false;
  const from = STEPS().findIndex((st) => st.id === CONFIG.tutorial.waveFrom);
  return from > 0 && progress < from;
}
