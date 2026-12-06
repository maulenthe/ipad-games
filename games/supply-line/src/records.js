// Records per map and difficulty for the meta save (SL-012, SL-013). Pure: main.js stores the
// result in meta.best = { [mapId]: { [difficulty]: { wave, won, lives, total?, points? } } }.
// SLC-003: `points` = best points ever on this map and difficulty (may come from another match than wave/lives).
// v0.9 stored a single record (Kohlental), v0.10 one record per map (both count as "Normal").
import { CONFIG } from './config.js';
import { waveCount } from './sim/waves.js';
import { t } from './i18n.js';
import { scoreFrom } from './sim/score.js';

const isRecord = (r) => !!r && typeof r === 'object' && typeof r.wave === 'number';

/** Converts older record shapes into the per-map, per-difficulty form. Unknown shapes become {}. */
export function normalizeBest(best) {
  if (!best || typeof best !== 'object') return {};
  const N = CONFIG.difficulty.default;
  if (isRecord(best)) return { kohlental: { [N]: { wave: best.wave, won: !!best.won, lives: best.lives ?? 0 } } };
  const out = {};
  for (const [mapId, v] of Object.entries(best)) {
    if (isRecord(v)) out[mapId] = { [N]: v };
    else if (v && typeof v === 'object') out[mapId] = { ...v };
  }
  return out;
}

/**
 * Is result a better than result b? A win beats a defeat (SL-021: a short campaign map is won at
 * an earlier wave than an old 40-wave defeat). Then more waves, then more lives at the same wave.
 */
export function isBetter(a, b) {
  if (!b) return true;
  if (!!a.won !== !!b.won) return !!a.won;
  return a.wave > b.wave || (a.wave === b.wave && a.lives > b.lives);
}

/** Waves of the victory behind a record: stored since v0.15, older records had 40 waves. */
export function recordTotal(r) {
  return r.total ?? waveCount();
}

/** Short text for a record: "Sieg mit 7 Leben", "Endlos bis Welle 47" or "Welle 23". */
export function recordText(r) {
  if (!r) return t('Noch keine Partie');
  if (r.won && r.wave > recordTotal(r)) return t('Endlos bis Welle {n}', { n: r.wave });
  return r.won ? t('Sieg mit {n} Leben', { n: r.lives }) : t('Welle {n}', { n: r.wave });
}

/**
 * SLC-003: best points of a record. Records from before the points (no `points`) stay valid: their points
 * come from wave and lives with factor 1 (a defeat counts the waves before the lost one, without lives).
 */
export function pointsOf(r) {
  if (!r) return null;
  if (typeof r.points === 'number') return r.points;
  return r.won ? scoreFrom(r.wave, r.lives ?? 0) : scoreFrom(r.wave - 1, 0);
}

/** Record of one map and difficulty (or undefined). best must be normalized. */
export function recordOf(best, mapId, difficulty) {
  return best?.[mapId]?.[difficulty];
}

/**
 * Enters a finished match (or a survived endless wave). Returns { best, badge }: best is the new
 * table, badge is null (first match on this map and difficulty), { isNew: true } or
 * { isNew: false, text } for the end screen.
 */
export function enterResult(best, mapId, result, difficulty = CONFIG.difficulty.default) {
  const table = normalizeBest(best);
  const prev = recordOf(table, mapId, difficulty) ?? null;
  const better = isBetter(result, prev);
  let rec = prev;
  if (better) {
    rec = { wave: result.wave, won: !!result.won, lives: result.lives };
    if (result.total) rec.total = result.total;
    if (prev && typeof prev.points === 'number') rec.points = prev.points;
  }
  // SLC-003: the points keep their own best (an old record without points counts with its legacy points)
  if (typeof result.points === 'number') {
    const top = Math.max(result.points, pointsOf(prev) ?? 0);
    if (rec.points !== top) rec = { ...rec, points: top };
  }
  if (rec !== prev) table[mapId] = { ...table[mapId], [difficulty]: rec };
  let badge;
  if (better) badge = prev ? { isNew: true } : null;
  else badge = { isNew: false, text: recordText(prev) };
  return { best: table, badge };
}
