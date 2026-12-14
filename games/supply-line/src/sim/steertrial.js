// CEO 06.12. (Frostsee W8, Probe Werk-Vorrang): „Die Prognose ‚3 von 17 ♥‘ sagt nicht, wie viel ★ ändert.“
// The iron needs time: ★ on the flak works in the build phase right before the air wave comes too late, the flak
// is still empty when the flyers come. So the preview asks one wave ahead (steerAhead) and plays both choices on
// two copies up to that wave: as it stands, and with the ★ of the hint. The line shows only when ★ saves lives.
// Pure and deterministic (the copies carry the seeded RNG); main.js steps the job in slices like the forecast.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { startWave, waveCount } from './waves.js';
import { applyAction } from './actions.js';
import { steerHint, steerPair } from './steer.js';
import { def } from './network.js';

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
function copyOf(state, hint, wait = false) {
  const s = JSON.parse(JSON.stringify(state));
  s.hold = false;
  if (hint) {
    for (const id of hint.rivals) if (s.buildings.find((b) => b.id === id)?.prio) applyAction(s, { type: 'setPriority', id, high: false });
    const b = s.buildings.find((x) => x.id === hint.id);
    if (!b?.prio && !applyAction(s, { type: 'setPriority', id: hint.id, high: true }).ok) return null;
  }
  // QA 14.12. (Frostsee W17): `wait` – the copy plays the rest of the build phase like the match, so the result does
  // not depend on the second the trial starts (the sim is deterministic: a copy at 0 s equals the match at 3 s).
  if (wait) return s;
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

/**
 * Probe „★ als Tausch“ (QA-Spaß 14.12., Frostsee W18: „★ Gießerei: ✓ 19 ♥ · ★ Flakwerk: ✗ Niederlage“): the ★ question
 * as a trade – both ways on copies, ★ at the ground works and ★ at the air works, `ahead` waves forward. Same job as
 * steerTrialStart (steerTrialStep runs it), with `ways`: [{ id, type, rivals }] in the order of the copies; or null.
 */
export function swapTrialStart(state) {
  if (state.phase !== 'build') return null;
  const pair = steerPair(state);
  if (!pair?.ground) return null;
  const all = [pair.ground, pair.air, ...pair.others];
  const shares = (b, o) => Object.keys(def(b.type).recipe.in).some((g) => def(o.type).recipe.in[g]);
  const ways = [pair.ground, pair.air].map((b) => ({ id: b.id, type: b.type, rivals: all.filter((o) => o !== b && shares(b, o)).map((o) => o.id) }));
  const copies = ways.map((w) => copyOf(state, w, true));
  if (copies.some((c) => !c)) return null;
  const last = state.endless ? Infinity : waveCount(state);
  const wave = Math.min(state.wave + CONFIG.steerTrial.ahead, last);
  const cap = (CONFIG.forecast.maxTicks + Math.ceil(CONFIG.waves.buildSeconds / DT)) * (wave - state.wave);
  return { ways, wave, from: state.wave, copies, ticks: [0, 0], cap, done: false, failed: false };
}

/**
 * { until, ways: [{ id, type, rivals, lives, lost }] } of a finished swap trial (lives 0 when lost), or null while it
 * runs or failed.
 */
export function swapTrialResult(job) {
  if (!job?.done || job.failed) return null;
  return { until: job.wave, ways: job.ways.map((w, i) => ({ ...w, lives: livesOf(job.copies[i]), lost: job.copies[i].phase === 'lost' })) };
}

/** Runs the swap trial in one go (tests, tools). */
export function swapTrialRun(state) {
  const job = swapTrialStart(state);
  if (!job) return null;
  while (!steerTrialStep(job, 1000));
  return swapTrialResult(job);
}
