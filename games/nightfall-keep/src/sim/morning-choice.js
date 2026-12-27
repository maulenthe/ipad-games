// The morning card (v0.154, reworked after the Gegenproben): for tonight's weakest side the next step that secures it, with its price
// and what it does to the protection; beside it what makes the village grow (a house, a market, the next stage of the keep); and
// from a few mornings before the boss the same for his side. No sentence about the purse: every step shows its own price.
import { CONFIG } from '../config.js';
import { attackEntrance, compassOf } from './map.js';
import { buildingDef, upgradeOptions } from './rules.js';
import { nextStage } from './keep.js';
import { bossRoad, lastNight, planNight } from './waves.js';
import { sideDefence } from './weak-point.js';
import { closeLeak, secureWallLine } from './wall-line.js';
import { bossPlan } from './boss-plan.js';
import { houseIncome } from './day.js';
import { councilGoldPerHouse } from './council.js';
import { TEXT } from '../texts.js';

/** The compass index of the side a road comes from. */
export function sideOf(state, pathId) {
  const { x, y } = attackEntrance(state.paths[pathId]);
  return compassOf(x, y);
}

/** Its word ("Osten"). */
export const sideName = (state, pathId) => TEXT.compass[sideOf(state, pathId)];

/**
 * One attacked side: { pathId, name, counts, enemies, protection, safe, step, next, after, cost, slot, armoured }.
 * `step` is what a tap on „sichern“ does next – 'wall' (across the road), 'close' (the open end of its wall), 'upgrade' (a tower one
 * level up, `slot`), 'tower' (a new one), 'barracks' – or null when the side holds. `next` is its gold, `after` the protection it
 * leads to, `cost` the gold until the side holds.
 */
function sideEntry(state, attack) {
  const rich = { ...state, gold: Infinity };
  let need = sideDefence(state, attack);
  const safe = need.protection >= CONFIG.threat.safe;
  const line = safe ? null : need.wall ? secureWallLine(rich, attack.pathId) : need.leak.length ? closeLeak(state, attack.pathId) : null;
  const wallCost = line && !line.reason ? line.cost : 0;
  // An open end that no wall can close today (the ground ends first): the towers have to stop who walks around.
  if (!safe && need.leak.length && !wallCost) need = sideDefence(state, attack, false);
  const step = safe ? null : wallCost ? (need.wall ? 'wall' : 'close') : need.first ?? 'tower';
  return { pathId: attack.pathId, name: sideName(state, attack.pathId), counts: attack.counts, protection: need.protection, safe,
    enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0), step, slot: need.slot,
    armoured: Object.keys(attack.counts).some(type => CONFIG.enemies[type].armor),
    next: safe ? 0 : wallCost || need.next, after: safe ? need.protection : wallCost ? need.withWall : need.after,
    cost: safe ? 0 : wallCost + need.cost };
}

/**
 * { sides: [side], weak: the least protected side, secure: gold until every side holds tonight (0 = done),
 *   grow: nextStage or null, house: houseStep or null, boss: the boss's side nights ahead (bossSide) or null }
 */
export function morningChoice(state) {
  const sides = state.wave.attacks.map(attack => sideEntry(state, attack));
  return { sides, weak: sides.reduce((a, b) => (b.protection < a.protection ? b : a)), secure: sides.reduce((sum, s) => sum + s.cost, 0),
    grow: nextStage(state), house: houseStep(state), boss: bossSide(state) };
}

/**
 * The boss's side while he is still nights away (from CONFIG.nights.bossSide mornings before): the road he will take (the road of the
 * first night), who comes with him, how well it would hold tonight and the next step – a side like tonight's, plus `nights`.
 * Null earlier, on the boss morning itself (then it is one of tonight's sides) and on maps without a boss ahead.
 */
export function bossSide(state) {
  const plan = bossPlan(state);
  const pathId = bossRoad(state);
  if (!plan || pathId == null || plan.nights < 1 || plan.nights > CONFIG.nights.bossSide) return null;
  const ahead = { ...state, night: plan.night }; // a copy: planning his night must not draw from the game's random numbers
  ahead.wave = planNight(ahead, plan.night);
  const attack = ahead.wave.attacks.find(a => a.counts[plan.boss]);
  return attack ? { ...sideEntry(ahead, attack), nights: plan.nights } : null;
}

/**
 * The growth step with a house: a new one, or the next market level of a standing one when that brings more gold for its price.
 * { kind: 'house' | 'market', cost, income: gold more every morning, slot (market), early: the village still has fewer houses than a
 * night this late should see (they come before the keep) } – or null once neither earns its price before the last night.
 */
export function houseStep(state) {
  const { base, perNight, most } = CONFIG.economy.houseGoal;
  const last = lastNight(state);
  const left = last ? last - state.night : Infinity;
  const houses = state.slots.filter(s => s.building?.type === 'house' && !s.building.ruined);
  const fresh = { kind: 'house', cost: CONFIG.buildings.house.cost, income: CONFIG.buildings.house.income + councilGoldPerHouse(state) };
  let best = fresh;
  for (const slot of houses) {
    const option = upgradeOptions(state, slot.building).find(o => o.path === Object.keys(CONFIG.upgrades.house)[0]);
    if (!option || (option.level === 3 && state.castle.stage < CONFIG.castle.stages.findIndex(s => s.unlock === 'master'))) continue;
    const income = houseIncome(state, slot, option.level, option.path) - houseIncome(state, slot);
    if (income / option.cost > best.income / best.cost) best = { kind: 'market', cost: option.cost, income, slot: slot.id };
  }
  if (left * best.income <= best.cost) return null;
  return { ...best, early: houses.length < Math.min(most, base + perNight * state.night) };
}

/** What „ausbauen“ stands for first with this gold (the card shows both rows; bots and the advice follow this order): houses while
 * the village is short of them (they pay for everything else), then the next stage when it can be paid, else another house, else
 * the stage. { kind: 'house' | 'market' | 'keep', cost } or null. */
export function growStep(gold, grow, house) {
  if (house?.early) return { kind: house.kind, cost: house.cost };
  if (grow && gold >= grow.cost) return { kind: 'keep', cost: grow.cost };
  if (house) return { kind: house.kind, cost: house.cost };
  return grow ? { kind: 'keep', cost: grow.cost } : null;
}

/** The order the card stands for with this gold (bots follow it; `skip` = kinds that just failed): 'secure' (tonight's weakest open
 * side) while it is below `fair`, 'grow' while the village is short of houses or the next stage can be paid (the Festung opens level 3: it comes before
 * the towers for the boss), 'boss' (his side, nights ahead), then 'grow' again (another house). Null when nothing is left. */
export function advise(state, c, skip = []) {
  const step = growStep(state.gold, c.grow, c.house);
  const pays = step && state.gold >= step.cost && !skip.includes('grow');
  const open = c.sides.filter(s => !s.safe).sort((a, b) => a.protection - b.protection)[0];
  const canSecure = open && open.next > 0 && state.gold >= open.next && !skip.includes('secure');
  // A side below `fair` comes before everything; from there on the village grows first (houses, the next stage), then the side
  // is brought up to `safe`.
  if (canSecure && open.protection < CONFIG.threat.fair) return 'secure';
  if (pays && (c.house?.early || step.kind === 'keep')) return 'grow';
  if (canSecure) return 'secure';
  if (c.boss && !c.boss.safe && c.boss.next > 0 && state.gold >= c.boss.next && !skip.includes('boss')) return 'boss';
  return pays ? 'grow' : null;
}

/** The kinds of an attack as [type, count], the ones that set the tone first: bosses, then every other kind, raiders last. */
export function byThreat(counts) {
  const rank = (type) => (CONFIG.enemies[type].boss ? 2 : type === 'raider' ? 0 : 1);
  return Object.entries(counts).sort(([a], [b]) => rank(b) - rank(a));
}
