// The morning card (v0.154, reworked after the Gegenproben): for tonight's weakest side the next step that secures it, with its price
// and what it does to the protection; beside it what makes the village grow (a house, a market, the next stage of the keep); and
// from a few mornings before the boss the same for his side. No sentence about the purse: every step shows its own price.
import { CONFIG } from '../config.js';
import { attackEntrance, compassOf, pointOnPath } from './map.js';
import { rebuildCostOf, upgradeOptions } from './rules.js';
import { applyAction } from './actions.js';
import { inspectSite, villageSite } from './placement.js';
import { besideRoad } from './exposure.js';
import { siteIncome } from './synergies.js';
import { nextStage } from './keep.js';
import { bossRoad, lastNight, planNight } from './waves.js';
import { sideDefence } from './weak-point.js';
import { closeLeak, secureWallLine } from './wall-line.js';
import { bossPlan } from './boss-plan.js';
import { houseIncome } from './day.js';
import { TEXT } from '../texts.js';

/** The compass index of the side a road comes from. */
export function sideOf(state, pathId) {
  const { x, y } = attackEntrance(state.paths[pathId]);
  return compassOf(x, y);
}

/** Its word ("Osten"). */
export const sideName = (state, pathId) => TEXT.compass[sideOf(state, pathId)];

/** A side holds from `safe` on – judged on the whole per cent the player reads: bar, start button and advice say the same. */
export const holds = (protection) => Math.round(protection * 100) >= Math.round(CONFIG.threat.safe * 100);

/** The protection of a side once `action` is done – on a copy, so the number on a step is the number the game shows after it.
 * Null when the action cannot be done (no room, closed). */
export function protectionAfter(state, attack, action) {
  const copy = structuredClone(state);
  copy.gold = 1e9;
  return applyAction(copy, action).ok ? sideDefence(copy, attack, true, false).protection : null;
}

/**
 * One attacked side: { pathId, name, counts, enemies, protection, safe, step, next, after, action, slot, site, armoured }.
 * `step` is what a tap on „sichern“ does next – 'rebuild' (the fallen wall across the road, `slot`), 'wall' (a new one across the
 * road), 'close' (the open end of its wall), 'upgrade' (a tower one level up, `slot`), 'tower' (a new one at `site`), 'barracks'
 * (at `site`) – or null when the side holds or nothing more can be done. `next` is its gold, `action` what it does and `after`
 * the protection once it is done.
 */
function sideEntry(state, attack) {
  const { pathId } = attack;
  const road = state.paths[pathId];
  let need = sideDefence(state, attack);
  const safe = holds(need.protection);
  const entry = { pathId, attack, name: sideName(state, pathId), counts: attack.counts, protection: need.protection, safe,
    enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0), armoured: Object.keys(attack.counts).some(type => CONFIG.enemies[type].armor),
    step: null, next: 0, after: need.protection, action: null, slot: null, site: null, cost: 0 };
  if (safe) return entry;
  const take = (step, next, action, more) => Object.assign(entry, { step, next, action, ...more });
  // A fallen wall across the road is rebuilt for a part of its price: that comes before any new wall.
  const ruin = need.wall && road.walls.map(w => state.slots[w.slot]).find(s => s.building?.type === 'palisade' && s.building.ruined);
  const line = ruin ? null : need.wall ? secureWallLine({ ...state, gold: Infinity }, pathId) : need.leak.length ? closeLeak(state, pathId) : null;
  if (ruin) take('rebuild', rebuildCostOf(state, 'palisade'), { type: 'rebuild', slot: ruin.id }, { slot: ruin.id });
  else if (line && !line.reason && line.cost) take(need.wall ? 'wall' : 'close', line.cost, { type: 'buildWallLine', start: line.start, end: line.end });
  else {
    // An open end that no wall can close today (the ground ends first): the towers have to stop who walks around.
    if (need.leak.length) need = sideDefence(state, attack, false);
    const site = need.first === 'barracks' ? villageSite(state, 'barracks', pointOnPath(road, road.length - CONFIG.placement.frontDistance / 2)) : need.site;
    if (need.first === 'upgrade') take('upgrade', need.next, { type: 'upgrade', slot: need.slot, path: need.path }, { slot: need.slot, path: need.path });
    // A new tower costs what a tower costs (against armour the plan counts its upgrades too: they are the steps after it).
    else if (need.first && site) take(need.first, need.first === 'tower' ? CONFIG.buildings.archer.cost : need.next, { type: 'place', building: need.first === 'tower' ? 'archer' : 'barracks', x: site.x, y: site.y }, { site });
  }
  if (entry.action) entry.after = protectionAfter(state, attack, entry.action) ?? need.protection;
  // The gold until the side holds, as the plan estimates it (bots and balance tests count with it; the card does not show it:
  // every step shows its own price and effect instead).
  entry.cost = (['rebuild', 'wall', 'close'].includes(entry.step) ? entry.next : 0) + need.cost;
  return entry;
}

/**
 * { sides: [side], weak: the least protected side, secure: the plan's estimate of the gold until every side holds (not shown),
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
  const ahead = bossView(state);
  if (!ahead) return null;
  const plan = bossPlan(state);
  const attack = ahead.wave.attacks.find(a => a.counts[plan.boss]);
  return attack ? { ...sideEntry(ahead, attack), nights: plan.nights } : null;
}

/** Today's village on the boss's night (his wave planned on a copy: the game's own random numbers stay untouched) – what
 * bossSide and every "against him" number count with. Null while he is further away than `bossSide` mornings, and on his morning. */
export function bossView(state) {
  const plan = bossPlan(state);
  if (!plan || bossRoad(state) == null || plan.nights < 1 || plan.nights > CONFIG.nights.bossSide) return null;
  const ahead = { ...state, night: plan.night };
  ahead.wave = planNight(ahead, plan.night);
  return ahead;
}

/**
 * Where the card puts a new house: inside the village and away from every road (whoever walks a road attacks what stands beside
 * it), and of those places the one that earns most (beside a farm), then the one nearest to the keep. Null when there is no room.
 */
export function houseSite(state) {
  const sites = [];
  const add = (site) => { if (site && !sites.some(s => Math.hypot(s.x - site.x, s.y - site.y) < 6)) sites.push(site); };
  const inside = CONFIG.placement.frontDistance - CONFIG.placement.spacing;
  // Between the roads, on three rings round the keep.
  for (const share of [0.55, 0.75, 0.95]) {
    for (let a = 0; a < 16; a++) add(inspectSite(state, 'house', Math.cos(a / 8 * Math.PI) * inside * share, Math.sin(a / 8 * Math.PI) * inside * share).site);
  }
  const reach = CONFIG.synergies.distance - CONFIG.map.slotRadius;
  for (const farm of state.slots) {
    if (farm.building?.type !== CONFIG.synergies.bonuses.house.neighbor || farm.building.ruined) continue;
    for (let a = 0; a < 8; a++) {
      const { site } = inspectSite(state, 'house', farm.x + Math.cos(a / 4 * Math.PI) * reach, farm.y + Math.sin(a / 4 * Math.PI) * reach);
      if (site && Math.hypot(site.x, site.y) < inside) add(site);
    }
  }
  // A full village: the nearest free place at all (a long search, only when the rings found nothing).
  if (!sites.length) add(villageSite(state, 'house', pointOnPath(state.paths[0], state.paths[0].length - CONFIG.placement.houseRow)));
  let best = null;
  for (const site of sites) {
    const rank = (besideRoad(state, site) ? -1000 : 0) + siteIncome(state, site) * 10 - Math.hypot(site.x, site.y) / 1000;
    if (!best || rank > best.rank) best = { ...site, rank };
  }
  return best;
}

/**
 * The growth step with a house: a new one, or the next market level of a standing one when that brings more gold for its price.
 * { kind: 'house' | 'market', cost, income: gold more every morning, site (house: houseSite) or slot (market), early: the village still has fewer houses than a
 * night this late should see (they come before the keep) } – or null once neither earns its price before the last night.
 */
export function houseStep(state) {
  const { base, perNight, most } = CONFIG.economy.houseGoal;
  const last = lastNight(state);
  const left = last ? last - state.night : Infinity;
  const houses = state.slots.filter(s => s.building?.type === 'house' && !s.building.ruined);
  const site = houseSite(state);
  let best = site ? { kind: 'house', cost: CONFIG.buildings.house.cost, income: siteIncome(state, site), site } : null;
  for (const slot of houses) {
    const option = upgradeOptions(state, slot.building).find(o => o.path === Object.keys(CONFIG.upgrades.house)[0]);
    if (!option || (option.level === 3 && state.castle.stage < CONFIG.castle.stages.findIndex(s => s.unlock === 'master'))) continue;
    const income = houseIncome(state, slot, option.level, option.path) - houseIncome(state, slot);
    if (!best || income / option.cost > best.income / best.cost) best = { kind: 'market', cost: option.cost, income, slot: slot.id };
  }
  if (!best || left * best.income <= best.cost) return null;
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

/** The card's advice for the next tap with this gold (bots follow it; `skip` = kinds that just failed). One threshold: while a side
 * of tonight does not hold (`holds`, the same judgement as the bar and the start button) and its next step can be paid, that step
 * comes first: 'secure'. Then 'grow' while the village is short of houses or the next stage can be paid (the Festung opens
 * level 3: it comes before the towers for the boss), then 'boss' (his side, nights ahead), then 'grow' again. Null when nothing
 * is left – the card then gives no advice rather than a wrong one. */
export function advise(state, c, skip = []) {
  const step = growStep(state.gold, c.grow, c.house);
  const pays = step && state.gold >= step.cost && !skip.includes('grow');
  const open = c.sides.filter(s => !s.safe).sort((a, b) => a.protection - b.protection)[0];
  if (open && open.next > 0 && state.gold >= open.next && !skip.includes('secure')) return 'secure';
  if (pays && (c.house?.early || step.kind === 'keep')) return 'grow';
  if (c.boss && !c.boss.safe && c.boss.next > 0 && state.gold >= c.boss.next && !skip.includes('boss')) return 'boss';
  return pays ? 'grow' : null;
}

/** The kinds of an attack as [type, count], the ones that set the tone first: bosses, then every other kind, raiders last. */
export function byThreat(counts) {
  const rank = (type) => (CONFIG.enemies[type].boss ? 2 : type === 'raider' ? 0 : 1);
  return Object.entries(counts).sort(([a], [b]) => rank(b) - rank(a));
}
