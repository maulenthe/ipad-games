// Difficulty levels (SL-013). Pure lookups: every value lives in CONFIG.difficulty.
import { CONFIG } from '../config.js';

const D = CONFIG.difficulty;

/** Known level id or the default. */
export function difficultyId(id) {
  return D.levels[id] ? id : D.default;
}

/** Level values with the economy defaults filled in: { id, name, hp, campaignHp, gold, lives, blurb }. */
export function level(id) {
  const key = difficultyId(id);
  const l = D.levels[key];
  const hp = l.hp ?? 1;
  return { id: key, name: l.name, blurb: l.blurb, campaignBlurb: l.campaignBlurb ?? l.blurb, hp, campaignHp: l.campaignHp ?? hp, gold: l.gold ?? CONFIG.economy.startGold, lives: l.lives ?? CONFIG.economy.startLives };
}

/** SL-029: enemy HP factor of the difficulty for this match (the campaign can differ from endless). */
export function levelHp(state) {
  const l = level(state.difficulty);
  return (state.rules === 'campaign' ? l.campaignHp : l.hp) * (state.pressure ?? 1); // pressure: Schwerer (20.12.), set at the start
}

/** Schwerer (Gesellschafter 20.12.): the pressure of a new match on this map and level (CONFIG.pressure), 1 = none. */
export function pressureOf(state) {
  const P = CONFIG.pressure;
  return state.rules === 'campaign' && P.levels.includes(state.difficulty) ? P.maps[state.mapId] ?? 1 : 1;
}

/** Start lives of the match (end screen chart, "flawless" tip). */
export function startLives(state) {
  return level(state.difficulty).lives;
}
