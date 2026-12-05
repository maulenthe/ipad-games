// SLC-019 Meilenstein-Wahl (Endlos II): after every 10th endless wave the player takes 1 of 3 bonuses, each with its
// price (CONFIG.milestones). Pure and deterministic: the offer comes from the seeded RNG in the state, the effects go
// through modMul (sim/modifiers.js) like the run modifiers, plus the few kinds below.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { waveCount } from './waves.js';
import { t } from '../i18n.js';

const M = CONFIG.milestones;

/** Endless waves held so far (0 outside endless). */
function held(state) {
  return state.endless ? Math.max(0, state.wave - waveCount(state)) : 0;
}

/** Bonuses not taken yet, in config order. */
export function openMilestones(state) {
  const taken = new Set(state.milestones ?? []);
  return Object.keys(M.pool).filter((id) => !taken.has(id));
}

/**
 * At the end of an endless wave: +1 life per Feldlazarett after every n-th endless wave, and after every
 * `M.every`-th endless wave a new offer of up to `M.offer` bonuses (none left: no offer).
 */
export function milestoneWaveEnd(state) {
  const k = held(state);
  if (k <= 0) return;
  for (const id of state.milestones ?? []) {
    const n = M.pool[id]?.lifeEvery;
    if (n && k % n === 0) state.lives += 1;
  }
  if (k % M.every !== 0 || state.milestoneOffer) return;
  const left = openMilestones(state);
  if (!left.length) return;
  const ids = [];
  while (ids.length < M.offer && left.length) ids.push(left.splice(Math.floor(random(state) * left.length), 1)[0]);
  state.milestoneOffer = { wave: k, ids };
}

/** Takes bonus `id` of the open offer. { ok } or { ok: false, reason }. */
export function takeMilestone(state, id) {
  const o = state.milestoneOffer;
  if (!o) return { ok: false, reason: t('Kein Meilenstein offen') };
  if (!o.ids.includes(id)) return { ok: false, reason: t('Dieser Vorteil steht nicht zur Wahl') };
  (state.milestones ??= []).push(id);
  state.milestoneOffer = null;
  const gold = M.pool[id].gold ?? 0;
  state.gold += gold;
  return { ok: true, gold };
}

/** Product of a milestone effect over the taken bonuses (1 without). */
export function milestoneMul(state, key) {
  let f = 1;
  for (const id of state.milestones ?? []) f *= M.pool[id]?.effects?.[key] ?? 1;
  return f;
}

/** Research points a defeated boss brings (Kopfgeld). */
export function bossFp(state) {
  let n = 0;
  for (const id of state.milestones ?? []) n += M.pool[id]?.bossFp ?? 0;
  return n;
}
