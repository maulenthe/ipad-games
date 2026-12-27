// The morning's question (v0.154): secure the side the enemy comes from tonight, or grow the keep? The gold rarely pays for both.
import { CONFIG } from '../config.js';
import { attackEntrance, compassOf } from './map.js';
import { buildCostOf } from './rules.js';
import { nextStage } from './keep.js';
import { sideDefence } from './weak-point.js';
import { closeLeak, secureWallLine } from './wall-line.js';
import { TEXT } from '../texts.js';

/** The compass index of the side a road comes from. */
export function sideOf(state, pathId) {
  const { x, y } = attackEntrance(state.paths[pathId]);
  return compassOf(x, y);
}

/** Its word ("Osten"). */
export const sideName = (state, pathId) => TEXT.compass[sideOf(state, pathId)];

/** Does tonight's gold pay for securing every side and the next stage ('both'), for one of the two ('one') or for neither ('none')? */
export function affordOf(gold, secure, grow) {
  if (gold >= secure + grow) return 'both';
  return gold >= Math.min(secure, grow) ? 'one' : 'none';
}

/**
 * { sides: [{ pathId, name, counts, enemies, protection, safe, cost, step, wall, close, stage, upgrades, towers, armoured }],
 *   weak: the least protected side, secure: gold that secures every side tonight (0 = done), grow: nextStage or null,
 *   afford: 'both' | 'one' | 'none' (see affordOf; null without a next stage or with nothing to secure) }
 * A side's `step` is what a tap on „sichern“ does next: 'wall' (across the road), 'close' (the open end of its wall), 'keep' (the stage
 * that opens level 3), 'upgrade' (a tower to level 3, `slot`), 'tower' (a new one), or null when it holds.
 */
export function morningChoice(state) {
  const rich = { ...state, gold: Infinity };
  const sides = state.wave.attacks.map((attack) => {
    let need = sideDefence(state, attack);
    const safe = need.protection >= CONFIG.threat.safe;
    const line = safe ? null : need.wall ? secureWallLine(rich, attack.pathId) : need.leak.length ? closeLeak(state, attack.pathId) : null;
    const wallCost = line && !line.reason ? line.cost : 0;
    // An open end that no wall can close today (the ground ends first): the towers have to stop who walks around.
    if (!safe && need.leak.length && !wallCost) need = sideDefence(state, attack, false);
    const wall = need.wall && wallCost > 0, close = !need.wall && wallCost > 0;
    const step = safe ? null : wall ? 'wall' : close ? 'close' : need.stage !== null ? 'keep' : need.upgrades ? 'upgrade' : 'tower';
    return { pathId: attack.pathId, name: sideName(state, attack.pathId), counts: attack.counts, protection: need.protection, safe,
      enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0), step, wall, close,
      stage: safe ? null : need.stage, upgrades: safe ? 0 : need.upgrades, slot: need.slot, towers: safe ? 0 : need.towers,
      armoured: Object.keys(attack.counts).some(type => CONFIG.enemies[type].armor),
      cost: safe ? 0 : wallCost + need.cost };
  });
  const secure = sides.reduce((sum, s) => sum + s.cost, 0);
  const grow = nextStage(state);
  return { sides, weak: sides.reduce((a, b) => (b.protection < a.protection ? b : a)), secure, grow,
    afford: grow && secure ? affordOf(state.gold, secure, grow.cost) : null };
}

/** The kinds of an attack as [type, count], the ones that set the tone first: bosses, then every other kind, raiders last. */
export function byThreat(counts) {
  const rank = (type) => (CONFIG.enemies[type].boss ? 2 : type === 'raider' ? 0 : 1);
  return Object.entries(counts).sort(([a], [b]) => rank(b) - rank(a));
}
