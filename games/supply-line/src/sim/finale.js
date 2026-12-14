// SL-Lead 12.12. (QA-Spaß Nordlager 5/10: „Die Vorschau sagt vor W23 ✓ hält, die Karte sagt: ohne Stufe 3 fällt die
// Linie. Wo bleibt mein Gold?“): Ausblick aufs Finale. The next-wave forecast plays one wave with today's stocks; the
// finale breaks later, when the stocks drain over several waves. The march plays every wave up to the end of the match
// on a copy – no more builds, each build phase waited out – and answers three questions:
//   base: what happens if the player builds nothing more?
//   full: the same with towers that never stand empty – is ammo the cause or firepower?
//   plan: today's gold as upgrades on one path (sim/trial.js goldPlanState) – does it save the finale?
//   supply: QA-SOFORT 13.12. (Salzküste W19: „zu wenig Holz“, built +5 sawmills +7 workshops, same defeat): when full
//     ammo turns the march, the supply fix of the defeat window (ammoBalance fix) built on the copy – does more
//     production really turn it? Only then the outlook names the wood.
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
import { goldPlanState, trialState } from './trial.js';
import { ammoBalance } from './supply.js';
import { checkPlacement } from './buildings.js';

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
 * good (or of a good up its chain) ran dry during the march (or none), move: true when such a field was dry before
 * and a full one is left, field: the good of that field, or null. null when the tick cap was reached.
 */
export function marchResult(state, job) {
  const c = job.s;
  if (c.phase !== 'won' && c.phase !== 'lost') return null;
  const ids = c.buildings.filter((b) => { const g = def(b.type).tower?.ammo; return g && !((b.input?.[g] ?? 0) >= 1); }).map((b) => b.id);
  const empty = emptyCause(state, c, ids);
  if (empty?.good) {
    const fields = mapFields(getMap(c.mapId));
    // QA-SOFORT 14.12. (Ausgeschöpft: „Gießerei bekommt zu wenig Eisen“, the Ore field is empty): the field behind the
    // missing good counts, too – field: the raw good of that field (ore for iron).
    const raw = rawGoods(empty.good);
    let field = null;
    const dry = job.dry.reduce((m, w, k) => {
      if (w == null || !raw.has(fields[k]?.good) || (m != null && w >= m)) return m;
      field = fields[k].good;
      return w;
    }, null);
    if (dry != null) { empty.dry = dry; empty.field = field; }
    // Der letzte Wald (14.12., Nordlager): a field of the good was worked out before the march and a full one waits –
    // when no supply fix turns the march, the way is the move (wavebar.js), not „volle Munition“.
    if (dry == null) {
      for (const g of raw) {
        const left = (job.r0 ?? []).filter((r, k) => r != null && fields[k]?.good === g);
        if (left.includes(0) && left.some((r) => r > 0)) { empty.move = true; empty.field = g; break; }
      }
    }
  }
  return { won: c.phase === 'won', wave: c.wave, lives: Math.max(0, job.lives0 - Math.max(0, c.lives)), empty };
}

/** The good and every good its makers need, up the chain to the fields (iron → iron, ore, coal). */
export function rawGoods(good) {
  const out = new Set([good]);
  for (const g of out) {
    for (const d of Object.values(CONFIG.buildings)) {
      if (d.recipe?.out?.[g] == null) continue;
      for (const k of Object.keys(d.recipe.in ?? {})) out.add(k);
    }
  }
  return out;
}

/** b better than a (both marchResult)? Won beats lost, a later defeat beats an earlier one, then fewer ♥ lost. */
export function marchBetter(a, b) {
  if (!b) return false;
  if (!a) return true;
  if (a.won !== b.won) return b.won;
  if (!a.won && a.wave !== b.wave) return b.wave > a.wave;
  return b.lives < a.lives;
}

/** Full ammo turns the march (won, fewer ♥ lost or a later defeat): ammo is the cause, not firepower. */
export function finaleAmmo(base, full) {
  if (!base || !full) return false;
  return full.won ? !base.won || full.lives < base.lives : full.wave > base.wave;
}

/**
 * QA-SOFORT 13.12.: the copy with the supply fix of the empty towers built ({ s, fix, good }: fixFor shape), or
 * { s: null, fix, good, field } when no field of `field` is free in the network, or null when a field ran dry (more works there do not help), nothing is short by the balance or the fix cannot be built.
 * No empty tower at the end of the march (lost mid-wave): the most common tower with ammo. good: what is short.
 */
export function finaleSupply(state, empty) {
  if (empty?.dry != null) return null;
  let type = empty?.type;
  if (!type) {
    const n = {};
    for (const b of state.buildings) if (def(b.type).tower?.ammo) n[b.type] = (n[b.type] ?? 0) + 1;
    type = Object.keys(n).sort((a, c) => n[c] - n[a])[0];
  }
  const fix = type ? ammoBalance(state, type)?.fix : null;
  const s = fix?.types.length ? trialState(state, 'supply', fix) : null;
  const good = empty?.good ?? def(type)?.tower?.ammo;
  if (s) return { s, fix, good };
  // QA-Spaß 13.12. (Polarnacht W22: „Gold gespart, an Bolzen verloren“): the fix needs a field work (a sawmill) and
  // the fields of its good in the network have no room for it – the way is depots to a free field. s: null, field: that good.
  const field = fix?.types.find((ty, i) => def(ty).terrain && room(state, ty) < fix.counts[i]);
  return field ? { s: null, fix, good, field: Object.keys(def(field).recipe.out)[0] } : null;
}

/** Tiles where `type` can be built now (in the network, on its field). */
function room(state, type) {
  const map = getMap(state.mapId);
  let n = 0;
  for (let row = 0; row < map.rows; row++) for (let col = 0; col < map.cols; col++) if (checkPlacement(state, type, col, row).ok) n++;
  return n;
}

/** Today's gold as upgrades on one path (CONFIG.finale.paths), or null when the gold buys none. */
export function finalePlan(state, path) {
  return goldPlanState(state, 'focus', path);
}

/**
 * The whole outlook in one go (tests, tools): { wave, base, early, full, supply: { fix, good, res } | null,
 * plan: { plan, path, res } | null }, or null.
 */
export function finaleRun(state) {
  const wave = finaleWave(state);
  if (!wave) return null;
  const run = (s, full = false, early = false) => { const j = marchStart(s, state, full, early); while (!marchStep(j, 1000)); return marchResult(state, j); };
  const base = run(state);
  if (!base || (base.won && base.lives === 0)) return { wave, base, early: null, full: null, supply: null, plan: null };
  const early = run(state, false, true);
  const full = run(state, true);
  const sup = finaleAmmo(base, full) ? finaleSupply(state, base.empty) : null;
  const supply = sup ? { fix: sup.fix, good: sup.good, field: sup.field ?? null, res: sup.s ? run(sup.s) : null } : null;
  let plan = null;
  for (const path of CONFIG.finale.paths) {
    const p = finalePlan(state, path);
    const res = p ? run(p.s) : null;
    if (res && marchBetter(plan?.res ?? base, res)) plan = { plan: p, path, res };
  }
  return { wave, base, early, full, supply, plan };
}
