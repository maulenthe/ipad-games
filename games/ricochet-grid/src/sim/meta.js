// Lasting progress between runs: open cores, danger levels and records.
// Pure data and pure functions (the browser stores the object through engine/save.js).
import { CONFIG } from '../config.js';

export const META_VERSION = 1;

export function newMeta() {
  // `guided` = the guided first run is done (or skipped) · `seen` = things explained once (enemy kinds, tips)
  // `inWave` = the wave that was running when the app was last closed (0 = none): coming back, the shop says that it begins anew
  return { v: META_VERSION, cores: {}, feats: {}, runs: 0, last: { core: 'prisma', danger: 0 }, guided: false, seen: {}, inWave: 0 };
}

/** Repairs whatever came out of the storage: unknown or broken data gives fresh progress, missing parts are filled. */
export function readMeta(data) {
  const meta = newMeta();
  if (!data || typeof data !== 'object' || data.v !== META_VERSION) return meta;
  if (Number.isFinite(data.runs) && data.runs >= 0) meta.runs = Math.floor(data.runs);
  meta.guided = data.guided === undefined ? meta.runs > 0 : data.guided === true; // progress from before v0.17 has played
  if (Number.isInteger(data.inWave) && data.inWave > 0) meta.inWave = data.inWave;
  for (const id of Object.keys(data.seen || {})) if (data.seen[id] === true && (CONFIG.enemies[id] || CONFIG.tips.keys.includes(id))) meta.seen[id] = true;
  for (const id of Object.keys(data.cores || {})) {
    const c = data.cores[id];
    if (CONFIG.cores[id] && c) meta.cores[id] = { best: Number.isInteger(c.best) ? Math.min(c.best, CONFIG.danger.levels) : -1, endless: Number.isInteger(c.endless) ? c.endless : 0 };
  }
  for (const id of Object.keys(data.feats || {})) if (CONFIG.feats[id] && data.feats[id]) meta.feats[id] = true;
  if (data.last && CONFIG.cores[data.last.core] && coreOpen(meta, data.last.core)) {
    meta.last.core = data.last.core;
    meta.last.danger = Math.max(0, Math.min(dangerOpen(meta, data.last.core), data.last.danger | 0));
  }
  return meta;
}

/** The title shows cores and danger levels as soon as there is a second choice or after a few runs; until then: one button. */
export function menuOpen(meta) {
  return Object.keys(meta.feats).length > 0 || meta.runs >= CONFIG.menuRuns;
}

export function coreOpen(meta, id) {
  const need = CONFIG.cores[id].need;
  return !need || !!meta.feats[need];
}

/** Highest danger level the player may choose with a core: one above the highest level won. */
export function dangerOpen(meta, id) {
  const best = meta.cores[id] ? meta.cores[id].best : -1;
  return Math.min(CONFIG.danger.levels, best + 1);
}

/** Waves a run has cleared so far. */
export function cleared(state) {
  return state.phase === 'won' ? state.wave : state.wave - 1;
}

/**
 * Books a finished run (phase won or lost). Safe to call twice: a run that goes on in endless mode counts once.
 * Returns { cores: [newly open core ids], danger: newly open level or -1, record }.
 */
export function finishRun(meta, state) {
  const out = { cores: [], danger: -1, record: false };
  if (state.demo || (state.phase !== 'won' && state.phase !== 'lost')) return out;
  if (!state.booked) meta.runs++; // the first booking of this run
  state.booked = true;
  const won = cleared(state) >= CONFIG.waves, before = Object.keys(CONFIG.cores).filter(id => coreOpen(meta, id));
  if (cleared(state) >= CONFIG.feats.boss.wave) meta.feats.boss = true;
  if (state.stats.collected >= CONFIG.feats.rich.light) meta.feats.rich = true;
  if (won) meta.feats.win = true;
  if (won && state.danger >= CONFIG.feats.danger.level) meta.feats.danger = true;
  out.cores = Object.keys(CONFIG.cores).filter(id => coreOpen(meta, id) && !before.includes(id));
  const rec = meta.cores[state.kind] || (meta.cores[state.kind] = { best: -1, endless: 0 });
  if (won && state.danger > rec.best) {
    rec.best = state.danger;
    if (state.danger < CONFIG.danger.levels) out.danger = state.danger + 1;
  }
  if (state.endless && cleared(state) > rec.endless) { rec.endless = cleared(state); out.record = true; }
  return out;
}
