// Daily order selection is deterministic in UTC and does not read the clock or mutate the game.
import { CONFIG } from '../config.js';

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
