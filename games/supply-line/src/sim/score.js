// SLC-003 points: one pure score for campaign, endless and the daily order. Never reads the clock.
// points = (cleared waves × perWave + lives at the end × perLife) × factor of the modifiers.
// Endless milestones do not count (they are part of the match, not a self-chosen handicap).
import { CONFIG } from '../config.js';
import { scoreFactor } from './modifiers.js';

/** Waves the player held: a running or lost wave does not count yet. */
export function clearedWaves(state) {
  const w = Math.max(0, state.wave ?? 0);
  return state.phase === 'lost' || state.phase === 'wave' ? Math.max(0, w - 1) : w;
}

/** Points from plain numbers (also for records saved before SLC-003: factor 1). */
export function scoreFrom(waves, lives, factor = 1) {
  const S = CONFIG.score;
  return Math.round((Math.max(0, waves) * S.perWave + Math.max(0, lives) * S.perLife) * factor);
}

/** Points of a match in its current state. Same state = same points. */
export function scoreOf(state) {
  const lives = state.phase === 'lost' ? 0 : state.lives;
  return scoreFrom(clearedWaves(state), lives, scoreFactor(state.modifiers));
}

/**
 * What a victory on a map brings before the start: { win, max, factor } with `win` = all waves,
 * one life left; `max` = all waves and all lives (the lives of the chosen difficulty).
 */
export function scorePreview(waves, lives, modifiers) {
  const factor = scoreFactor(modifiers);
  return { win: scoreFrom(waves, 1, factor), max: scoreFrom(waves, lives, factor), factor };
}
