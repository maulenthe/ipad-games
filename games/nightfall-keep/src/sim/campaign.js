import { CONFIG } from '../config.js';

export function lastNight(state) {
  if (state.campaign === 'endless') return null;
  if (CONFIG.campaigns[state.campaign]?.nights) return CONFIG.campaigns[state.campaign].nights;
  return isShortCampaign(state) ? CONFIG.nights.shortCampaign : CONFIG.nights.victoryNight;
}

export function isShortCampaign(state) {
  return state.campaign === 'short' || state.campaign === 'citadel' || state.campaign === 'graupass';
}

export function castleProjectLevel(state) {
  let level = 0;
  for (const { building } of state.slots) {
    if (building?.type !== 'mason' || building.ruined) continue;
    level = Math.max(level, building.path === 'keep' ? building.level : 1);
  }
  return level;
}

export function campaignGoalMet(state) {
  return state.campaign !== 'citadel' || castleProjectLevel(state) >= CONFIG.campaigns.citadel.targetLevel;
}

export function nightLabel(state) {
  const total = lastNight(state);
  return total === null ? 'Nacht ' + state.night : 'Nacht ' + state.night + '/' + total;
}

export function registerResult(meta, state) {
  const key = state.campaign + ':' + state.difficulty;
  if (state.campaign === 'endless' && state.phase === 'lost') {
    const survived = state.night - 1;
    if ((meta.records[key] ?? 0) < survived) { meta.records[key] = survived; return true; }
  } else if (Object.hasOwn(CONFIG.campaigns, state.campaign) && state.phase === 'won' && state.result?.stars) {
    if ((meta.records[key] ?? 0) < state.result.stars) { meta.records[key] = state.result.stars; return true; }
  }
  return false;
}

export function victoryResult(state) {
  const castle = state.castle.hp >= state.castle.maxHp * CONFIG.nights.starCastleShare;
  const buildings = state.stats.lost === 0;
  return { stars: 1 + Number(castle) + Number(buildings), castle, buildings };
}
