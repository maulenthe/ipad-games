import { CONFIG } from '../config.js';
import { buildCostOf } from './rules.js';
import { spendablePoints } from './council.js';
import { hasUnlock } from './keep.js';
import { lastNight } from './waves.js';

export { lastNight };

export function campaignGoalMet(state) {
  return state.castle.stage >= (CONFIG.campaigns[state.campaign].targetLevel ?? 0);
}

export function registerResult(meta, state) {
  const key = state.campaign + ':' + state.difficulty;
  if (state.campaign === 'endless' && state.phase === 'lost') {
    const survived = state.night - 1;
    if ((meta.records[key] ?? 0) < survived) { meta.records[key] = survived; return true; }
  } else if (state.phase === 'won' && state.result?.stars) {
    if ((meta.records[key] ?? 0) < state.result.stars) { meta.records[key] = state.result.stars; return true; }
  }
  return false;
}

export function victoryResult(state) {
  const castle = state.castle.hp >= state.castle.maxHp * CONFIG.nights.starCastleShare;
  const buildings = state.stats.lost === 0;
  return { stars: 1 + Number(castle) + Number(buildings), castle, buildings };
}

/**
 * After a defeat: why the keep fell and what was left unused (the end screen turns it into one reason and one piece of advice).
 * cause: 'flyers' (they flew over standing walls), 'breach' (a wall on that road fell), 'open' (no wall stood on that road),
 * 'boss' (the Endgegner broke through and the Festung did not stand), 'bossTowers' (it stood: the towers were too weak),
 * 'weak' (walls held, the towers were too few).
 */
export function defeatCause(state) {
  const r = state.result ?? {};
  const boss = Boolean(CONFIG.enemies[r.enemy]?.boss);
  // Against the boss the advice depends on the keep: the Festung first, then towers on level 3.
  const master = hasUnlock(state, 'master');
  const cause = r.defence === 'overflown' ? 'flyers' : boss ? (master ? 'bossTowers' : 'boss') : r.breach ? 'breach' : r.defence === 'open' ? 'open' : 'weak';
  // What the unused gold would have been: archer towers – against the boss towers raised from level 1 to 3 (none without the Festung).
  const [second, third] = Object.values(CONFIG.upgrades.archer)[0];
  const tower = boss ? (master ? second.cost + third.cost : Infinity) : buildCostOf(state, 'archer');
  return { cause, side: r.side ?? null, enemy: r.enemy ?? null, gold: Math.floor(state.gold), towers: Math.floor(state.gold / tower), points: spendablePoints(state) };
}
