import { CONFIG } from '../config.js';

export function lastNight(state) {
  return state.campaign === 'short' ? CONFIG.nights.shortCampaign : CONFIG.nights.victoryNight;
}

export function victoryResult(state) {
  const castle = state.castle.hp >= state.castle.maxHp * CONFIG.nights.starCastleShare;
  const buildings = state.stats.lost === 0;
  return { stars: 1 + Number(castle) + Number(buildings), castle, buildings };
}
