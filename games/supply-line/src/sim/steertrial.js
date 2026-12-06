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
  return { hint, wave, from: state.wave, copies: [without, withIt], ticks: [0, 0], cap, done: false, failed: false };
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
 * QA-Spaß 06.12. (Frostsee, „die Zeile nennt auch den Preis von ★“): towers of copy s that stood empty for at least
 * `steerTrial.drySeconds` in one of the waves after `from` up to `until` (wave reports + the running wave), by type:
 * [{ type, n, of }] (of = all towers of that type), largest n first.
 */
export function dryByType(s, from, until) {
  const secs = new Map();
  const take = (id, t) => secs.set(Number(id), Math.max(secs.get(Number(id)) ?? 0, t));
  for (const e of s.stats?.history ?? []) {
    if (e.wave > from && e.wave <= until) for (const d of e.dry?.list ?? []) take(d.id, d.secs);
  }
  for (const [id, t] of Object.entries(s.stats?.waveDry ?? {})) take(id, t);
  const by = new Map();
  for (const b of s.buildings) {
    if (!CONFIG.buildings[b.type]?.tower) continue;
    const g = by.get(b.type) ?? { type: b.type, n: 0, of: 0 };
    g.of++;
    if ((secs.get(b.id) ?? 0) >= CONFIG.steerTrial.drySeconds) g.n++;
    by.set(b.type, g);
  }
  return [...by.values()].sort((a, b) => b.n - a.n || a.type.localeCompare(b.type));
}

/**
 * What the ★ changes at the towers: { relief: [{ type, from, to, of }] (fewer empty with ★), price: [same] (more empty
 * with ★) } from the dry groups of both copies.
 */
export function steerCost(without, withIt) {
  const relief = [];
  const price = [];
  const types = new Set([...without, ...withIt].map((g) => g.type));
  for (const type of types) {
    const a = without.find((g) => g.type === type) ?? { n: 0, of: 0 };
    const b = withIt.find((g) => g.type === type) ?? { n: 0, of: 0 };
    const row = { type, from: a.n, to: b.n, of: Math.max(a.of, b.of) };
    if (b.n < a.n) relief.push(row);
    else if (b.n > a.n) price.push(row);
  }
  const big = (x, y) => Math.abs(y.to - y.from) - Math.abs(x.to - x.from) || x.type.localeCompare(y.type);
  return { relief: relief.sort(big), price: price.sort(big) };
}

/**
 * { id, wave (the hint's), until (last wave played), without, with, gain, relief, price } – ♥ after `until` as it
 * stands and with the ★ of the hint, and the empty towers it changes (steerCost) – or null while it runs or failed.
 */
export function steerTrialResult(job) {
  if (!job?.done || job.failed) return null;
  const [a, b] = job.copies.map(livesOf);
  const [da, db] = job.copies.map((s) => dryByType(s, job.from, job.wave));
  return { id: job.hint.id, wave: job.hint.wave, until: job.wave, without: a, with: b, gain: b - a, ...steerCost(da, db) };
}

/** Runs the trial in one go (tests, tools). */
export function steerTrialRun(state, hint = steerAhead(state)) {
  const job = steerTrialStart(state, hint);
  if (!job) return null;
  while (!steerTrialStep(job, 1000));
  return steerTrialResult(job);
}
