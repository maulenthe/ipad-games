// Endlessly reusable tower mastery rules. Pure and independent of canvas and storage.
import { CONFIG } from '../config.js';

export function masteryTier(type, path) {
  const tiers = CONFIG.buildings[type]?.paths?.[path]?.tiers;
  if (!tiers || tiers.length !== CONFIG.upgrades.maxTier) return null;
  return {
    tier: CONFIG.upgrades.maxTier + 1,
    mastery: true,
    cost: Math.round(tiers.at(-1).cost * CONFIG.mastery.costMultiplier),
    name: path === 0 ? 'Meisterschlag' : 'Meistertempo',
    desc: path === 0 ? 'Mehr Schaden, doppelte Munition je Schuss.' : 'Schneller und stärker, doppelte Munition je Schuss.',
  };
}

export function canMaster(state, b, path) {
  return !!state.endless && (path === 0 || path === 1) && b?.mastery == null
    && b?.ups?.[path] === CONFIG.upgrades.maxTier && !!masteryTier(b.type, path);
}

/** New value object; caller can cache it alongside the ordinary tower stats. */
export function masterStats(stats, path) {
  const c = CONFIG.mastery;
  const result = { ...stats, ammoPerShot: stats.ammoPerShot * c.ammoMultiplier };
  const factor = path === 0 ? c.damageMultiplier : c.fastDamageMultiplier;
  for (const field of ['damage', 'burnDps', 'acidDps']) if (result[field]) result[field] *= factor;
  if (path === 1) result.interval = Math.round(result.interval * c.intervalMultiplier * 1000) / 1000;
  return Object.freeze(result);
}
