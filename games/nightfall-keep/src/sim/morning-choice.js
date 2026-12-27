// The morning's question (v0.154): secure the side the enemy comes from tonight, or grow the keep? The gold rarely pays for both.
import { CONFIG } from '../config.js';
import { attackEntrance, compassOf } from './map.js';
import { buildCostOf } from './rules.js';
import { nextStage } from './keep.js';
import { lastNight } from './waves.js';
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
 * { sides: [{ pathId, name, counts, enemies, protection, safe, cost, step, wall, close, upgrades, slot, towers, armoured }],
 *   weak: the least protected side, secure: gold that secures every side tonight (0 = done), grow: nextStage or null,
 *   house: houseStep or null, afford: 'both' | 'one' | 'none' (see affordNow) }
 * A side's `step` is what a tap on „sichern“ does next: 'wall' (across the road), 'close' (the open end of its wall), 'upgrade' (a tower
 * one level up, `slot`), 'tower' (a new one), or null when it holds.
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
    const step = safe ? null : wall ? 'wall' : close ? 'close' : need.first ?? 'tower';
    return { pathId: attack.pathId, name: sideName(state, attack.pathId), counts: attack.counts, protection: need.protection, safe,
      enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0), step, wall, close,
      upgrades: safe ? 0 : need.upgrades, barracks: safe ? 0 : need.barracks, slot: need.slot, towers: safe ? 0 : need.towers,
      armoured: Object.keys(attack.counts).some(type => CONFIG.enemies[type].armor),
      next: safe ? 0 : wallCost || need.next, // the gold of the next tap on „sichern“
      cost: safe ? 0 : wallCost + need.cost };
  });
  const secure = sides.reduce((sum, s) => sum + s.cost, 0);
  const grow = nextStage(state);
  const house = houseStep(state);
  return { sides, weak: sides.reduce((a, b) => (b.protection < a.protection ? b : a)), secure, grow, house,
    afford: affordNow(state.gold, secure, grow, house) };
}

/** A house as the growth step: { cost, income: gold every morning, early: the village still has fewer houses than a night this
 * late should see (they come before the keep) } – or null once a house no longer earns its price before the last night. */
export function houseStep(state) {
  const { cost, income } = CONFIG.buildings.house;
  const { base, perNight, most } = CONFIG.economy.houseGoal;
  const last = lastNight(state);
  if (last && (last - state.night) * income <= cost) return null;
  const houses = state.slots.filter(s => s.building?.type === 'house' && !s.building.ruined).length;
  return { cost, income, early: houses < Math.min(most, base + perNight * state.night) };
}

/** What „ausbauen“ offers with this gold: houses first while the village is short of them (they pay for everything else), then the
 * next stage when it can be paid, else another house, else the stage (its price in red). { kind: 'house' | 'keep', cost } or null. */
export function growStep(gold, grow, house) {
  if (house?.early) return { kind: 'house', cost: house.cost };
  if (grow && gold >= grow.cost) return { kind: 'keep', cost: grow.cost };
  if (house) return { kind: 'house', cost: house.cost };
  return grow ? { kind: 'keep', cost: grow.cost } : null;
}

/** The next tap the card stands for with this gold: 'secure' (the weakest open side first), then 'grow' (the growth step), or null
 * when nothing is left to do or to pay. */
export function advise(state, c) {
  const step = growStep(state.gold, c.grow, c.house);
  const open = c.sides.filter(s => !s.safe).sort((a, b) => a.protection - b.protection)[0];
  if (open && open.next > 0 && state.gold >= open.next) return 'secure';
  return step && state.gold >= step.cost ? 'grow' : null;
}

/** The question's case for this gold (see affordOf), or null when there is nothing to secure or nothing to grow. */
export function affordNow(gold, secure, grow, house) {
  const step = growStep(gold, grow, house);
  return step && secure ? affordOf(gold, secure, step.cost) : null;
}

/** The kinds of an attack as [type, count], the ones that set the tone first: bosses, then every other kind, raiders last. */
export function byThreat(counts) {
  const rank = (type) => (CONFIG.enemies[type].boss ? 2 : type === 'raider' ? 0 : 1);
  return Object.entries(counts).sort(([a], [b]) => rank(b) - rank(a));
}
