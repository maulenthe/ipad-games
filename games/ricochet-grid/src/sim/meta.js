// Lasting progress between runs: core splinters, the archive, open cores, danger levels and records.
// Pure data and pure functions (the browser stores the object through engine/save.js).
import { CONFIG } from '../config.js';

export const META_VERSION = 1;

export function newMeta() {
  return { v: META_VERSION, shards: 0, archive: {}, cores: {}, feats: {}, runs: 0, last: { core: 'prisma', danger: 0 } };
}

/** Repairs whatever came out of the storage: unknown or broken data gives a fresh archive, missing parts are filled. */
export function readMeta(data) {
  const meta = newMeta();
  if (!data || typeof data !== 'object' || data.v !== META_VERSION) return meta;
  if (Number.isFinite(data.shards) && data.shards >= 0) meta.shards = Math.floor(data.shards);
  if (Number.isFinite(data.runs)) meta.runs = data.runs;
  for (const id of Object.keys(data.archive || {})) {
    const item = CONFIG.archive.items[id], level = data.archive[id];
    if (item && Number.isInteger(level) && level > 0) meta.archive[id] = Math.min(level, item.costs.length);
  }
  for (const id of Object.keys(data.cores || {})) {
    const c = data.cores[id];
    if (CONFIG.cores[id] && c) meta.cores[id] = { best: Number.isInteger(c.best) ? Math.min(c.best, CONFIG.danger.rules.length) : -1, endless: Number.isInteger(c.endless) ? c.endless : 0 };
  }
  for (const id of Object.keys(data.feats || {})) if (CONFIG.feats[id] && data.feats[id]) meta.feats[id] = true;
  if (data.last && CONFIG.cores[data.last.core] && coreOpen(meta, data.last.core)) {
    meta.last.core = data.last.core;
    meta.last.danger = Math.max(0, Math.min(dangerOpen(meta, data.last.core), data.last.danger | 0));
  }
  return meta;
}

/** The title shows cores, danger levels and the archive after the first win or a few runs; until then: one button. */
export function menuOpen(meta) {
  return !!meta.feats.win || meta.runs >= CONFIG.menuRuns;
}

export function coreOpen(meta, id) {
  const need = CONFIG.cores[id].need;
  return !need || !!meta.feats[need];
}

/** Highest danger level the player may choose with a core: one above the highest level won. */
export function dangerOpen(meta, id) {
  const best = meta.cores[id] ? meta.cores[id].best : -1;
  return Math.min(CONFIG.danger.rules.length, best + 1);
}

/** Waves a run has cleared so far. */
export function cleared(state) {
  return state.phase === 'won' ? state.wave : state.wave - 1;
}

/** Core splinters a run is worth so far. */
export function earned(state) {
  const A = CONFIG.archive, n = cleared(state);
  return Math.round(n * A.perWave * (1 + state.danger * A.dangerShare) + (n >= CONFIG.waves ? A.win : 0));
}

/**
 * Books a finished run (phase won or lost). Safe to call twice: a run that goes on in endless mode pays only
 * what it has not paid yet. Returns { gain, cores: [newly open core ids], danger: newly open level or -1, record }.
 */
export function finishRun(meta, state) {
  const out = { gain: 0, cores: [], danger: -1, record: false };
  if (state.demo || (state.phase !== 'won' && state.phase !== 'lost')) return out;
  const total = earned(state);
  if (state.banked === 0) meta.runs++; // the first booking of this run
  out.gain = Math.max(0, total - state.banked);
  state.banked = Math.max(state.banked, total);
  meta.shards += out.gain;
  const won = cleared(state) >= CONFIG.waves, before = Object.keys(CONFIG.cores).filter(id => coreOpen(meta, id));
  if (cleared(state) >= CONFIG.feats.boss.wave) meta.feats.boss = true;
  if (state.stats.collected >= CONFIG.feats.rich.light) meta.feats.rich = true;
  if (won) meta.feats.win = true;
  if (won && state.danger >= 1) meta.feats.danger = true;
  out.cores = Object.keys(CONFIG.cores).filter(id => coreOpen(meta, id) && !before.includes(id));
  const rec = meta.cores[state.kind] || (meta.cores[state.kind] = { best: -1, endless: 0 });
  if (won && state.danger > rec.best) {
    rec.best = state.danger;
    if (state.danger < CONFIG.danger.rules.length) out.danger = state.danger + 1;
  }
  if (state.endless && cleared(state) > rec.endless) { rec.endless = cleared(state); out.record = true; }
  return out;
}

/** Price of the next level of an archive item, or -1 when it is complete. */
export function archiveCost(meta, id) {
  const item = CONFIG.archive.items[id], level = meta.archive[id] || 0;
  return level >= item.costs.length ? -1 : item.costs[level];
}

export function buyArchive(meta, id) {
  if (!CONFIG.archive.items[id]) return false;
  const cost = archiveCost(meta, id);
  if (cost < 0 || meta.shards < cost) return false;
  meta.shards -= cost;
  meta.archive[id] = (meta.archive[id] || 0) + 1;
  return true;
}
