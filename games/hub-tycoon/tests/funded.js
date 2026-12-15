// A new airline with a large budget and every tool (not a test file itself).
// Use it for tests of single rules. The opening balance has its own tests in first-minutes.test.js.
import { CONFIG } from '../src/config.js';
import { recordCompanyValue } from '../src/sim/finance.js';
import { createNewGame as newGame } from '../src/sim/state.js';

export function createNewGame(mode, seed, profile) {
  const state = newGame(mode, seed, profile);
  state.cash = Math.max(state.cash, CONFIG.economy.sandboxCash);
  if (state.progress) state.progress.gated = false;
  state.wishes = null; // passenger wishes have their own tests (wishes.test.js)
  state.company.best = null;
  recordCompanyValue(state);
  return state;
}

import { chargeFixedCosts, weekSettlement as closeWeek } from '../src/sim/state.js';

/** Charge the seven daily shares of the fixed costs, then close the week (for tests that settle a week by hand). */
export function weekSettlement(state) {
  const day = state.lastDay;
  for (let i = 1; i <= CONFIG.time.daysPerWeek; i++) {
    state.lastDay = i % CONFIG.time.daysPerWeek;
    chargeFixedCosts(state);
  }
  state.lastDay = day;
  closeWeek(state);
}
