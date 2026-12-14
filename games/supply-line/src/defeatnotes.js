// SL-024 part 2 + SL-042 + POLISH 1.1 (moved out of main.js, Code-Atlas Scheibe 37): what the wave preview advised in
// the build phase (fire step, slow step, gold plan) is kept per wave; after a defeat the map shows where the front broke
// and why, and names the same step again (src/sim/breach.js, netplan.js).
// createDefeatNotes(host) → { note, breachView }
//   host: { state: () => state, duelAdvice, duelType: () => type | null, nextForecast, slowStep, goldPreview,
//           goldPlanCost: () => gold, lastForecast: () => fc.last }
import { CONFIG } from './config.js';
import { breachReport } from './sim/breach.js';
import { breachStep, breachFire, breachGold, breachSlow } from './netplan.js';

export function createDefeatNotes(host) {
  let fireNote = null; // { of: state, wave, text, type }
  let slowNote = null; // QA 07.12.: { of: state, wave, step } – the slow step the preview named, for the defeat window
  let goldNote = null; // POLISH 1.1: { of: state, wave, note, cost }
  let breach = null; // { of: state, ...breachReport }
  const mine = (n, state) => (n?.of === state && n.wave === state.wave ? n : null);

  /** Build phase: remembers the steps the preview of the next wave names. */
  function note() {
    const state = host.state();
    const text = host.duelAdvice();
    fireNote = text ? { of: state, wave: state.wave + 1, text, type: host.duelType() } : null;
    const nf = host.nextForecast();
    const slow = !text && nf && !nf.ok && nf.lives > 0 ? host.slowStep(state, nf) : null;
    slowNote = slow ? { of: state, wave: state.wave + 1, step: slow } : null;
    // POLISH 1.1: the gold plan the preview showed; the defeat window of that wave repeats it while the gold is idle.
    const g = nf && nf.lives > 0 ? host.goldPreview(nf, true) : null; // the defeat window names the plan on every difficulty
    goldNote = g ? { of: state, wave: state.wave + 1, note: g.note, cost: host.goldPlanCost() } : null;
  }

  /** QA 2026-12-02 (Kohlental W13): measured demand of the lost wave (last forecast of this wave), or null. */
  function lostWaveNeeds(state) {
    const last = host.lastForecast();
    return last?.of === state && last.wave === state.wave ? last.needs : null;
  }

  /** QA-SOFORT 14.12. (Eisgang W26): the good of the empty towers the last preview of the lost wave named, or null. */
  function lostWaveGood(state) {
    const last = host.lastForecast();
    return last?.of === state && last.wave === state.wave ? last.good ?? null : null;
  }

  /** The breach report of a lost match (cached per match), or null. */
  function breachView() {
    const state = host.state();
    if (state.phase !== 'lost') return null;
    if (breach?.of !== state) {
      const fire = mine(fireNote, state);
      // POLISH 1.1: the gold plan of the preview, when that gold was still idle at the defeat.
      const g = mine(goldNote, state);
      const gold = g && state.gold >= g.cost * CONFIG.goldPlan.idleShare ? g : null;
      // QA 07.12. (Kohlental W14): the slow step of the preview (more factories saved no life) comes back here.
      const slow = !fire ? mine(slowNote, state)?.step ?? null : null;
      const report = breachStep(state, breachReport(state, lostWaveNeeds(state), lostWaveGood(state)));
      breach = { of: state, ...breachGold(breachFire(slow ? breachSlow(state, report, slow) : report, fire), gold) };
    }
    return breach;
  }

  return { note, breachView };
}
