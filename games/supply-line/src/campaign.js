// Campaign progress for the meta save (VISION §0.2, SL-020). Pure: main.js keeps the result in
// meta.stars = { [mapId]: { [difficulty]: 1 | 2 | 3 } } next to the records in meta.best.
import { CONFIG } from './config.js';
import { recordTotal } from './records.js';
import { level } from './sim/difficulty.js';

const C = CONFIG.campaign;

/** Maps in campaign order (only maps that exist). */
export function campaignOrder() {
  return C.order.filter((id) => CONFIG.maps[id]);
}

/** Stars for a match end: 0 without a victory, else 1–3 by the share of start lives left. */
export function starsFor(won, lives, startLives) {
  if (!won) return 0;
  const share = startLives > 0 ? lives / startLives : 0;
  if (share >= C.stars.three) return 3;
  if (share >= C.stars.two) return 2;
  return 1;
}

/** Stars of one map and difficulty (0 when not won). */
export function starsOf(stars, mapId, difficulty) {
  return stars?.[mapId]?.[difficulty] ?? 0;
}

/** Is the map won on any difficulty? */
function wonAny(stars, mapId) {
  return Object.values(stars?.[mapId] ?? {}).some((n) => n > 0);
}

/** Did the player ever play this map (any record)? */
function played(best, mapId) {
  return Object.keys(best?.[mapId] ?? {}).length > 0;
}

/**
 * Cleans the star table and adds stars for victories that older versions only kept as records
 * (meta.best). A record at the last wave gives stars by its lives; an endless record gives 1 star
 * (its lives are from the endless run, not from the victory). Never lowers stars.
 */
export function normalizeStars(stars, best) {
  const out = {};
  if (stars && typeof stars === 'object') {
    for (const [mapId, v] of Object.entries(stars)) {
      if (!v || typeof v !== 'object') continue;
      for (const [d, n] of Object.entries(v)) {
        if (Number.isInteger(n) && n >= 1 && n <= 3) (out[mapId] ??= {})[d] = n;
      }
    }
  }
  for (const [mapId, v] of Object.entries(best ?? {})) {
    for (const [d, r] of Object.entries(v ?? {})) {
      if (!r?.won) continue;
      const n = r.wave > recordTotal(r) ? 1 : starsFor(true, r.lives, level(d).lives);
      if (n > starsOf(out, mapId, d)) (out[mapId] ??= {})[d] = n;
    }
  }
  return out;
}

/** A map is free if it is the first one, the map before it is won (any difficulty), or it was played. */
export function isMapUnlocked(stars, best, mapId) {
  const order = campaignOrder();
  const i = order.indexOf(mapId);
  if (i <= 0) return true; // first map, or a map outside the campaign
  return wonAny(stars, order[i - 1]) || played(best, mapId);
}

/**
 * Map for "Neues Spiel": the first free map without a victory on this difficulty.
 * When every map is won: the last played map (if free), else the last map.
 */
export function nextMap(stars, best, difficulty, lastMap = null) {
  const order = campaignOrder();
  for (const id of order) {
    if (!isMapUnlocked(stars, best, id)) break;
    if (starsOf(stars, id, difficulty) === 0) return id;
  }
  return lastMap && order.includes(lastMap) && isMapUnlocked(stars, best, lastMap) ? lastMap : order[order.length - 1];
}

/**
 * Enters a victory. Returns { stars, gained, prev, unlocked }: the new table, the stars of this
 * match, the stars before, and the ids of maps that this victory set free.
 * best may already hold the record of this match: older records turn into stars only on load
 * (normalizeStars), so this match never counts as "before".
 */
export function enterVictory(stars, best, mapId, difficulty, lives, startLives) {
  const table = normalizeStars(stars, null);
  const before = new Set(campaignOrder().filter((id) => isMapUnlocked(table, best, id)));
  const prev = starsOf(table, mapId, difficulty);
  const gained = starsFor(true, lives, startLives);
  if (gained > prev) (table[mapId] ??= {})[difficulty] = gained;
  const unlocked = campaignOrder().filter((id) => !before.has(id) && isMapUnlocked(table, best, id));
  return { stars: table, gained, prev, unlocked };
}

/** Sum of stars on one difficulty and the maximum (main menu). */
export function starTotal(stars, difficulty) {
  const order = campaignOrder();
  return { got: order.reduce((n, id) => n + starsOf(stars, id, difficulty), 0), max: order.length * 3 };
}

/** Lowest lives that still give n stars at a victory (n = 2 or 3). */
export function livesForStars(n, startLives) {
  const share = n >= 3 ? C.stars.three : C.stars.two;
  return Math.ceil(share * startLives - 1e-9);
}

/**
 * Goal and progress of a match for the HUD (Design-Grundsatz 8): one segment per wave (done, now, todo; boss marked),
 * the stars a victory gives with the lives left now, and the lives that the next lower star needs.
 * done = waves survived, running = a wave is in progress, bossWaves = wave numbers with a boss.
 */
export function goalModel({ done, running, total, lives, startLives, bossWaves = [], endless = false }) {
  const stars = lives > 0 ? starsFor(true, lives, startLives) : 0;
  const keep = stars >= 2 ? livesForStars(stars, startLives) : 1;
  const segments = [];
  for (let w = 1; w <= total; w++) {
    segments.push({ wave: w, state: w <= done ? 'done' : running && w === done + 1 ? 'now' : 'todo', boss: bossWaves.includes(w) });
  }
  return { done, total, endless, stars, keep, segments, bossWaves };
}
