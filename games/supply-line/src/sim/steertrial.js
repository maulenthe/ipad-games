// CEO 06.12. (Frostsee W8, Probe Werk-Vorrang): „Die Prognose ‚3 von 17 ♥‘ sagt nicht, wie viel ★ ändert.“
// The iron needs time: ★ on the flak works in the build phase right before the air wave comes too late, the flak
// is still empty when the flyers come. So the preview asks one wave ahead (steerAhead) and plays both choices on
// two copies up to that wave: as it stands, and with the ★ of the hint. The line shows only when ★ saves lives.
// Pure and deterministic (the copies carry the seeded RNG); main.js steps the job in slices like the forecast.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { startWave, waveCount } from './waves.js';
import { applyAction } from './actions.js';
import { steerHint } from './steer.js';

const DT = 1 / CONFIG.sim.tickRate;

/**
 * The ★ question of the build phase: the next wave first, else the wave after it (the works needs a wave to fill
 * the towers). { …steerHint, wave } or null.
 */
export function steerAhead(state) {
  if (state.phase !== 'build') return null;
  for (let i = 1; i <= CONFIG.steerTrial.ahead; i++) {
    const h = steerHint(state, state.wave + i);
    if (h) return { ...h, wave: state.wave + i };
  }
  return null;
}

/** A copy of the state that calls the next wave now; with `hint` the hint's works gets ★ and its rivals lose it. */
function copyOf(state, hint) {
  const s = JSON.parse(JSON.stringify(state));
  s.hold = false;
  if (hint) {
    for (const id of hint.rivals) applyAction(s, { type: 'setPriority', id, high: false });
    if (!applyAction(s, { type: 'setPriority', id: hint.id, high: true }).ok) return null;
  }
  startWave(s, false);
  return s.phase === 'wave' ? s : null;
}

/**
 * The last wave the trial plays: always `ahead` waves (a ★ for the ground wave can starve the air wave after it),
 * at least the hint's wave, never past the last wave of the match.
 */
export function steerHorizon(state, hint) {
  const last = state.endless ? Infinity : waveCount(state);
  return Math.max(hint.wave, Math.min(state.wave + CONFIG.steerTrial.ahead, last));
}

/** Starts the trial of a steerAhead hint, or null. */
export function steerTrialStart(state, hint) {
  if (!hint || state.phase !== 'build') return null;
  const without = copyOf(state, null);
  const withIt = copyOf(state, hint);
  if (!without || !withIt) return null;
  const wave = steerHorizon(state, hint);
  const cap = (CONFIG.forecast.maxTicks + Math.ceil(CONFIG.waves.buildSeconds / DT)) * (wave - state.wave);
  return { hint, wave, copies: [without, withIt], ticks: [0, 0], cap, done: false, failed: false };
}

/** True when copy s has played wave `wave` to its end (or the match is over). */
const over = (s, wave) => s.phase === 'lost' || s.phase === 'won' || (s.wave >= wave && s.phase !== 'wave');

/** Advances the job by at most n ticks (one copy after the other); true when both are done. */
export function steerTrialStep(job, n) {
  if (job.done) return true;
  for (let i = 0; i < n; i++) {
    const k = over(job.copies[0], job.wave) ? 1 : 0;
    const s = job.copies[k];
    if (over(s, job.wave)) { job.done = true; return true; }
    step(s, DT);
    if (++job.ticks[k] >= job.cap) { job.done = true; job.failed = true; return true; }
  }
  if (over(job.copies[0], job.wave) && over(job.copies[1], job.wave)) job.done = true;
  return job.done;
}

const livesOf = (s) => (s.phase === 'lost' ? 0 : s.lives);

/**
 * { id, wave (the hint's), until (last wave played), without, with, gain } – ♥ after `until` as it stands and with
 * the ★ of the hint – or null while it runs or when it failed.
 */
export function steerTrialResult(job) {
  if (!job?.done || job.failed) return null;
  const [a, b] = job.copies.map(livesOf);
  return { id: job.hint.id, wave: job.hint.wave, until: job.wave, without: a, with: b, gain: b - a };
}

/** Runs the trial in one go (tests, tools). */
export function steerTrialRun(state, hint = steerAhead(state)) {
  const job = steerTrialStart(state, hint);
  if (!job) return null;
  while (!steerTrialStep(job, 1000));
  return steerTrialResult(job);
}
