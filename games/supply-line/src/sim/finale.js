// SL-Lead 12.12. (QA-Spaß Nordlager 5/10: „Die Vorschau sagt vor W23 ✓ hält, die Karte sagt: ohne Stufe 3 fällt die
// Linie. Wo bleibt mein Gold?“): Ausblick aufs Finale. The next-wave forecast plays one wave with today's stocks; the
// finale breaks later, when the stocks drain over several waves. The march plays every wave up to the end of the match
// on a copy – no more builds, each build phase waited out – and answers three questions:
//   base: what happens if the player builds nothing more?
//   full: the same with towers that never stand empty – is ammo the cause or firepower?
//   plan: today's gold as upgrades on one path (sim/trial.js goldPlanState) – does it save the finale?
//   early: QA-SOFORT 12.12. („Niederlage zu schwarz“): every wave called at once instead of waited out – on Nordlager
//     the tempo alone turns the finale (seed 2, W20: waited L25, called early 5 ♥ left), so the outlook says „knapp“.
// Pure and deterministic (the copy carries the seeded RNG); forecastrun.js steps the jobs in slices across frames.
import { CONFIG } from '../config.js';
import { step } from './state.js';
import { waveCount, startWave } from './waves.js';
import { def } from './network.js';
import { getMap } from './map.js';
import { mapFields } from './fields.js';
import { topUp, emptyCause } from './forecast.js';
import { goldPlanState } from './trial.js';

const DT = 1 / CONFIG.sim.tickRate;

/** The final wave when the outlook makes sense now (build phase, finale ahead but not next), else null. */
export function finaleWave(state) {
  const F = CONFIG.finale;
  if (state.phase !== 'build' || state.endless || !F.maps.includes(state.mapId)) return null;
  const last = waveCount(state);
  return state.wave >= last - F.ahead && state.wave + 1 < last ? last : null;
}

/**
 * Starts a march on a copy of `s` (lives counted against `from`, the live state). full: towers never empty.
 * early: every wave is called as soon as its build phase starts. dry[k]: the wave in which field k (mapFields order)
 * ran dry during the march (QA-SOFORT 12.12.: „Ein Feld ist leer: Holz“ – more works on it do not help).
 */
export function marchStart(s, from = s, full = false, early = false) {
  const c = JSON.parse(JSON.stringify(s));
  c.hold = false;
  return { s: c, full, early, lives0: from.lives, ticks: 0, done: false, r0: c.reserves?.slice() ?? null, dry: [] };
}

/** Advances a march by at most n ticks; true when the match on the copy is over (or the tick cap is reached). */
export function marchStep(job, n) {
  const c = job.s;
  for (let i = 0; i < n && !job.done; i++) {
    if (c.phase === 'won' || c.phase === 'lost' || job.ticks >= CONFIG.finale.maxTicks) { job.done = true; break; }
    if (job.full && c.phase === 'wave') topUp(c);
    if (job.early && c.phase === 'build') startWave(c, true);
    step(c, DT);
    job.ticks++;
    const r = c.reserves;
    if (r) for (let k = 0; k < r.length; k++) if (r[k] === 0 && job.dry[k] == null && job.r0[k] > 0) job.dry[k] = c.phase === 'build' ? c.wave + 1 : c.wave;
  }
  if (c.phase === 'won' || c.phase === 'lost') job.done = true;
  return job.done;
}

/**
 * Result of a finished march: { won, wave (where it ended), lives (♥ lost), empty } – empty: emptyCause of the towers
 * without ammo at the end (forecast.js: { type, n, maker, good }) plus dry: the first wave in which a field of that
 * good ran dry during the march (or none), or null. null when the tick cap was reached.
 */
export function marchResult(state, job) {
  const c = job.s;
  if (c.phase !== 'won' && c.phase !== 'lost') return null;
  const ids = c.buildings.filter((b) => { const g = def(b.type).tower?.ammo; return g && !((b.input?.[g] ?? 0) >= 1); }).map((b) => b.id);
  const empty = emptyCause(state, c, ids);
  if (empty?.good) {
    const fields = mapFields(getMap(c.mapId));
    const dry = job.dry.reduce((m, w, k) => (w != null && fields[k]?.good === empty.good && (m == null || w < m) ? w : m), null);
    if (dry != null) empty.dry = dry;
  }
  return { won: c.phase === 'won', wave: c.wave, lives: Math.max(0, job.lives0 - Math.max(0, c.lives)), empty };
}

/** b better than a (both marchResult)? Won beats lost, a later defeat beats an earlier one, then fewer ♥ lost. */
export function marchBetter(a, b) {
  if (!b) return false;
  if (!a) return true;
  if (a.won !== b.won) return b.won;
  if (!a.won && a.wave !== b.wave) return b.wave > a.wave;
  return b.lives < a.lives;
}

/** Today's gold as upgrades on one path (CONFIG.finale.paths), or null when the gold buys none. */
export function finalePlan(state, path) {
  return goldPlanState(state, 'focus', path);
}

/** The whole outlook in one go (tests, tools): { wave, base, early, full, plan: { plan, path, res } | null }, or null. */
export function finaleRun(state) {
  const wave = finaleWave(state);
  if (!wave) return null;
  const run = (s, full = false, early = false) => { const j = marchStart(s, state, full, early); while (!marchStep(j, 1000)); return marchResult(state, j); };
  const base = run(state);
  if (!base || (base.won && base.lives === 0)) return { wave, base, early: null, full: null, plan: null };
  const early = run(state, false, true);
  const full = run(state, true);
  let plan = null;
  for (const path of CONFIG.finale.paths) {
    const p = finalePlan(state, path);
    const res = p ? run(p.s) : null;
    if (res && marchBetter(plan?.res ?? base, res)) plan = { plan: p, path, res };
  }
  return { wave, base, early, full, plan };
}
