// SL-053 Türme mit Charakter – Veteranen-Ränge (probe, map 8 „Ausgeschöpft“, VISION §0 point 3, ART.md D4).
// A tower earns a rank by defeating enemies: CONFIG.veterans.ranks kills for rank I, II, III. Every rank adds
// CONFIG.veterans.damage to its damage. The rank comes from b.kills (already saved per building): no new state,
// no migration. A demolished tower loses its rank – the decision is „keep the veteran supplied“ against
// „move the defence with the network“. On in the campaign (CEO 05.12.); other rules: `veterans: true` in the map object.
import { CONFIG } from '../config.js';
import { stageOpen } from './learn.js';

const V = CONFIG.veterans;

/**
 * True when the match has veteran ranks. CEO 05.12.: every campaign map has them (a map may say `veterans: false`);
 * classic and endless only on maps with `veterans: true`. A learn stage 'veterans' holds them back until it opens.
 */
export function vetOn(state) {
  const on = CONFIG.maps[state.mapId]?.veterans ?? state.rules === 'campaign';
  return !!on && stageOpen(state, 'veterans');
}

/** Rank 0–3 for a kill count. */
export function rankFor(kills) {
  let r = 0;
  for (const n of V.ranks) if (kills >= n) r++;
  return r;
}

/** Rank 0–3 of tower b in this match (0 on maps without ranks). */
export function rankOf(state, b) {
  return vetOn(state) ? rankFor(b.kills ?? 0) : 0;
}

/** Damage factor of a tower from its rank (1 without rank). */
export function vetMul(state, b) {
  if (!vetOn(state)) return 1;
  return 1 + V.damage * rankFor(b.kills ?? 0);
}

/** Roman numeral of a rank (1 → „I“). */
export function rankName(rank) {
  return V.names[rank - 1] ?? '';
}

/**
 * Panel data: { rank, kills, from, next, progress (0..1 to the next rank, 1 at the top), bonus (share, e.g. 0.2) }
 * or null on maps without ranks.
 */
export function rankInfo(state, b) {
  if (!vetOn(state)) return null;
  const kills = b.kills ?? 0;
  const rank = rankFor(kills);
  const from = rank > 0 ? V.ranks[rank - 1] : 0;
  const next = V.ranks[rank] ?? null;
  const progress = next === null ? 1 : (kills - from) / (next - from);
  return { rank, kills, from, next, progress, bonus: V.damage * rank };
}

/** Called after a kill was credited to tower src: true (and an fx) when the kill reached a new rank. */
export function checkRankUp(state, src, pushFx, x, y) {
  if (!vetOn(state)) return false;
  const k = src.kills ?? 0;
  const i = V.ranks.indexOf(k);
  if (i < 0) return false;
  state.stats.rankUps = (state.stats.rankUps ?? 0) + 1; // optional key: old saves start at 0, no migration
  pushFx(state, { kind: 'rank', id: src.id, rank: i + 1, x, y, ttl: V.fxTime, max: V.fxTime });
  return true;
}
