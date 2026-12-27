// After a lost run: why it ended and what would help. Pure data – ui.js turns it into one sentence (texts.js).
import { CONFIG } from '../config.js';
import { inflate } from './shop.js';

/**
 * Returns { worst, dmg, tip, units, spare }: `worst` = the enemy kind that took the most life in the last wave (the
 * one that ended the run; every wave starts whole) and how much; `tip` = 'units' (too few units for this wave),
 * 'light' (`spare` light lay unspent before the wave, enough for a card) or 'enemy' (the advice against `worst`).
 */
export function advise(state) {
  const A = CONFIG.advice, last = state.last || { collected: 0, by: {} }, by = last.by || {};
  const worst = Object.keys(by).sort((a, b) => by[b] - by[a] || (a < b ? -1 : 1))[0] || null;
  const spare = Math.max(0, state.light - last.collected), units = state.units.length;
  const tip = state.wave >= A.from && units < A.units ? 'units' : spare >= inflate(state, A.spare) ? 'light' : 'enemy';
  return { worst, dmg: worst ? by[worst] : 0, tip, units, spare };
}
