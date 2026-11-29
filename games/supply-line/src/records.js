// Records per map for the meta save (SL-012). Pure: main.js stores the result in meta.best.
// meta.best = { [mapId]: { wave, won, lives } }. v0.9 stored a single record (Kohlental only).

/** Converts an old single record into the per-map form. Unknown shapes become {}. */
export function normalizeBest(best) {
  if (!best || typeof best !== 'object') return {};
  if (typeof best.wave === 'number') return { kohlental: { wave: best.wave, won: !!best.won, lives: best.lives ?? 0 } };
  return best;
}

/** Is result a better than result b? More waves, or a win at the same wave with more lives. */
export function isBetter(a, b) {
  if (!b) return true;
  return a.wave > b.wave || (a.won && !b.won && a.wave === b.wave) || (a.won && a.wave === b.wave && a.lives > b.lives);
}

/** Short text for a record: "Sieg mit 7 Leben" or "Welle 23". */
export function recordText(r) {
  if (!r) return 'Noch keine Partie';
  return r.won ? `Sieg mit ${r.lives} Leben` : `Welle ${r.wave}`;
}

/**
 * Enters a finished match. Returns { best, badge }: best is the new per-map table, badge is
 * null (first match on this map), { isNew: true } or { isNew: false, text } for the end screen.
 */
export function enterResult(best, mapId, result) {
  const table = { ...normalizeBest(best) };
  const prev = table[mapId] ?? null;
  const better = isBetter(result, prev);
  if (better) table[mapId] = { wave: result.wave, won: !!result.won, lives: result.lives };
  let badge;
  if (better) badge = prev ? { isNew: true } : null;
  else badge = { isNew: false, text: recordText(prev) };
  return { best: table, badge };
}
