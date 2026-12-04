// Daily order selection is deterministic in UTC and does not read the clock or mutate the game.
import { CONFIG } from '../config.js';
import { scoreFactor } from './modifiers.js';

/** Selects the same order for everyone; a locked map falls back to the tutorial map. */
export function dailyOrder(dateUTC, unlocked = CONFIG.campaign.order) {
  const time = dateUTC instanceof Date ? dateUTC.getTime() : new Date(dateUTC).getTime();
  if (!Number.isFinite(time)) throw new RangeError('Invalid UTC date');
  const day = Math.floor(time / CONFIG.daily.dayMs);
  const mod = (n, m) => ((n % m) + m) % m;
  const maps = CONFIG.campaign.order;
  const modifiers = Object.keys(CONFIG.modifiers);
  const mapId = maps[mod(day, maps.length)];
  const modifier = modifiers[mod(Math.floor(day / maps.length), modifiers.length)];
  return {
    date: new Date(day * CONFIG.daily.dayMs).toISOString().slice(0, 10),
    mapId: unlocked.includes(mapId) ? mapId : CONFIG.defaultMap,
    difficulty: CONFIG.daily.difficulties[mod(Math.floor(day / (maps.length * modifiers.length)), CONFIG.daily.difficulties.length)],
    modifiers: [modifier],
    seed: (Math.imul(day, CONFIG.daily.seedFactor) >>> 0),
  };
}

/** Append a completed date once; replays on the same day do not increase a streak. */
export function recordDaily(history = [], result) {
  const dates = new Map(history.map(item => [item.date, item]));
  const old = dates.get(result.date);
  if (!old || result.points > old.points || (result.points === old.points && (result.stars > old.stars
    || (result.stars === old.stars && result.lives > old.lives)))) dates.set(result.date, { ...result });
  return [...dates.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Number of consecutive completed UTC days ending at the supplied date. */
export function dailyStreak(history, dateUTC) {
  const day = Math.floor(new Date(dateUTC).getTime() / CONFIG.daily.dayMs);
  if (!Number.isFinite(day)) throw new RangeError('Invalid UTC date');
  const dates = new Set(history.map(item => item.date));
  let count = 0;
  while (dates.has(new Date((day - count) * CONFIG.daily.dayMs).toISOString().slice(0, 10))) count++;
  return count;
}

// A checksum detects accidental mistakes, not deliberate forgery: the game has no server or secret.
function checksum(text) {
  let hash = CONFIG.daily.checksumStart;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), CONFIG.daily.seedFactor);
  return (hash >>> 0).toString(36);
}

/** A compact, offline-checkable representation of an already completed result. */
export function encodeResult(result) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.date) || !CONFIG.maps[result.mapId]
    || !Number.isSafeInteger(result.wave) || result.wave < 0 || !Number.isSafeInteger(result.lives) || result.lives < 0
    || !Number.isSafeInteger(result.points) || result.points < 0 || !Number.isSafeInteger(result.stars) || result.stars < 0 || result.stars > 3) {
    throw new RangeError('Invalid daily result');
  }
  const payload = [result.date, result.mapId, result.wave, result.lives, result.points, result.stars].join('.');
  return `${payload}.${checksum(payload)}`;
}

/** Returns the verified data, or null for an invalid or corrupted code. */
export function verifyResult(code) {
  if (typeof code !== 'string') return null;
  const parts = code.split('.');
  if (parts.length !== CONFIG.daily.codeParts || checksum(parts.slice(0, -1).join('.')) !== parts.at(-1)) return null;
  if (!parts.slice(2, 6).every(x => /^(0|[1-9]\d*)$/.test(x))) return null;
  const [date, mapId, wave, lives, points, stars] = parts;
  const result = { date, mapId, wave: Number(wave), lives: Number(lives), points: Number(points), stars: Number(stars) };
  try {
    if (encodeResult(result) !== code || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return null;
    return result;
  } catch { return null; }
}

/** Seconds until midnight UTC; the caller supplies the time so tests and replays stay deterministic. */
export function secondsToNextOrder(dateUTC) {
  const time = new Date(dateUTC).getTime();
  if (!Number.isFinite(time)) throw new RangeError('Invalid UTC date');
  const remainder = ((time % CONFIG.daily.dayMs) + CONFIG.daily.dayMs) % CONFIG.daily.dayMs;
  return Math.ceil((CONFIG.daily.dayMs - remainder) / 1000);
}

/** Daily score is provisional until the shared SLC-003 score system exists. */
export function dailyResult(state, stars) {
  if (!state.daily || !['won', 'lost'].includes(state.phase) || state.endless) return null;
  let previousLeaks = 0;
  const series = (state.stats.history ?? []).map(w => {
    const leaks = w.leaked ?? previousLeaks;
    const symbol = leaks > previousLeaks ? '◐' : '●';
    previousLeaks = leaks;
    return symbol;
  }).join('');
  return {
    date: state.daily.date, mapId: state.mapId, wave: state.wave, lives: Math.max(0, state.lives),
    points: Math.round(state.wave * CONFIG.daily.pointsPerWave * scoreFactor(state.modifiers)), stars, series,
  };
}
