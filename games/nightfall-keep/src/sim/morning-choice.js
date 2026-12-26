// The morning's question (v0.154): secure the side the enemy comes from tonight, or grow the keep? The gold rarely pays for both.
import { CONFIG } from '../config.js';
import { attackEntrance, compassOf } from './map.js';
import { buildCostOf } from './rules.js';
import { nextStage } from './keep.js';
import { sideDefence } from './weak-point.js';
import { suggestWallLine } from './wall-line.js';
import { TEXT } from '../texts.js';

/** The compass index of the side a road comes from. */
export function sideOf(state, pathId) {
  const { x, y } = attackEntrance(state.paths[pathId]);
  return compassOf(x, y);
}

/** Its word ("Osten"). */
export const sideName = (state, pathId) => TEXT.compass[sideOf(state, pathId)];

/**
 * { sides: [{ pathId, name, counts, enemies, protection, safe, wall, towers, cost }], weak: the least protected side,
 *   secure: gold that secures every side tonight (0 = done), grow: nextStage or null, both: tonight's gold pays for all of it }
 */
export function morningChoice(state) {
  const sides = state.wave.attacks.map((attack) => {
    const { protection, wall, towers } = sideDefence(state, attack);
    const safe = protection >= CONFIG.threat.safe;
    const line = wall && !safe ? suggestWallLine({ ...state, gold: Infinity }, attack.pathId) : null;
    const wallCost = line && !line.reason ? line.cost : 0;
    return { pathId: attack.pathId, name: sideName(state, attack.pathId), counts: attack.counts, protection, safe,
      enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0),
      wall: wallCost > 0, towers: safe ? 0 : towers, cost: safe ? 0 : wallCost + towers * buildCostOf(state, 'archer') };
  });
  const secure = sides.reduce((sum, s) => sum + s.cost, 0);
  const grow = nextStage(state);
  return { sides, weak: sides.reduce((a, b) => (b.protection < a.protection ? b : a)), secure, grow,
    both: Boolean(grow) && state.gold >= secure + grow.cost };
}

/** "11 Plünderer", "1 Oger" */
export function countLabel(type, n) {
  return TEXT.count(type, n);
}

/** The kinds of an attack as [type, count], the ones that set the tone first: bosses, then every other kind, raiders last. */
export function byThreat(counts) {
  const rank = (type) => (CONFIG.enemies[type].boss ? 2 : type === 'raider' ? 0 : 1);
  return Object.entries(counts).sort(([a], [b]) => rank(b) - rank(a));
}
