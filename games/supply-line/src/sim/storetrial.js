// QA-Spaß 09.12. (Kupferschlucht, Weiche 6/10): „Das Arsenal lohnt nur, wenn ich die ganze Bauphase warte, und die
// Spulen füllen sich kaum. Die Arsenal-Karte soll vor dem Kauf zeigen, was sich hier in einer Bauphase füllt.“
// Plays one normal build phase on a copy with the Arsenal stage and an empty store (a wave has just drawn it).
// Pure and deterministic (the copy carries the seeded RNG); infomodel.js steps the job in slices across frames.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { applyAction } from './actions.js';
import { depotCap, depotGoods } from './logistics.js';

const DT = 1 / CONFIG.sim.tickRate;

/** A job for the next stage of way `branch` on depot `id`, or null (not in a build phase, stage not possible). */
export function storeTrialStart(state, id, branch) {
  if (state.phase !== 'build') return null;
  const s = JSON.parse(JSON.stringify(state));
  s.gold = Infinity; // the price does not matter here
  if (!applyAction(s, { type: 'upgradeDepot', id, branch }).ok) return null;
  const b = s.buildings.find((x) => x.id === id);
  b.storeOn = true;
  for (const g in b.store) b.store[g] = 0;
  s.hold = false;
  s.countdown = Infinity; // the copy stays in the build phase
  return { s, b, left: Math.round(CONFIG.waves.buildSeconds / DT) };
}

/** Advances the job by at most n ticks; true when the build phase is over. */
export function storeTrialStep(job, n) {
  for (; n > 0 && job.left > 0; n--, job.left--) step(job.s, DT);
  return job.left <= 0;
}

/** The store after the build phase: [{ good, have, cap }] in the order its towers ask; [] without a tower there. */
export function storeTrialResult(job) {
  const cap = depotCap(job.b);
  return depotGoods(job.s, job.b).map((good) => ({ good, have: Math.min(cap, Math.floor(job.b.store[good] ?? 0)), cap }));
}

/** The whole trial in one go (tests, tools): storeTrialResult or null. */
export function storeTrial(state, id, branch) {
  const job = storeTrialStart(state, id, branch);
  if (!job) return null;
  storeTrialStep(job, Infinity);
  return storeTrialResult(job);
}
