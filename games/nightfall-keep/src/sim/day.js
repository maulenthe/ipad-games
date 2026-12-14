// Day-side rules: morning income, repairs, night transitions.
import { CONFIG } from '../config.js';
import { campaignGoalMet, castleProjectLevel, lastNight, victoryResult } from './campaign.js';
import { synergyBonus } from './synergies.js';
import { openNightReport, recordNightReport } from './night-report.js';
import { planNight } from './waves.js';
import { castleMaxHp, maxHpOf, buildingDef, rebuildCostOf } from './rules.js';
import { troopsMorning, assignPosts } from './troops.js';
import { councilGoldPerHouse, hasDecree } from './council.js';
import { fadeTrails } from './trails.js';
import { fortress } from './fortress.js';

/** Gold the realm earns at the next morning, separated by source for the night report. */
export function morningIncomeSources(state) {
  const sources = { keep: CONFIG.economy.castleIncome + CONFIG.castle.stageIncome[castleProjectLevel(state)], houses: 0, workplaces: 0, council: 0 };
  for (const slot of state.slots) {
    const building = slot.building;
    if (!building || building.ruined) continue;
    const income = (buildingDef(building.type, building.level, building.path).income || 0) + synergyBonus(state, slot, 'income');
    sources[building.type === 'house' ? 'houses' : 'workplaces'] += income;
    if (building.type === 'house') sources.council += councilGoldPerHouse(state);
  }
  const nodes = CONFIG.council.nodes;
  if (hasDecree(state, 'tax')) sources.council += nodes.tax.gold;
  return sources;
}

export function morningIncome(state) {
  return Object.values(morningIncomeSources(state)).reduce((sum, amount) => sum + amount, 0);
}

/** Bauhütte: ruins rise again at dawn while the gold lasts, in build order. */
function rebuildRuins(state) {
  if (!hasDecree(state, 'builders')) return;
  const done = state.report.rebuilt = { count: 0, gold: 0 };
  for (const { building } of state.slots) {
    if (!building?.ruined) continue;
    const cost = rebuildCostOf(state, building.type, building.level, building.path);
    if (state.gold < cost) continue;
    state.gold -= cost;
    building.ruined = false;
    done.count++;
    done.gold += cost;
  }
  state.report.ruins -= done.count;
}

export function startNight(state) {
  state.phase = 'night';
  state.nightTime = 0;
  state.report = null;
  state.nightReport = openNightReport(state);
  state.nightReport.fortress = fortress(state).closed;
  for (const { building } of state.slots) {
    if (building?.type !== 'fireTrap' || building.ruined) continue;
    building.charges = buildingDef(building.type, building.level, building.path).charges;
    building.cd = 0;
  }
  assignPosts(state);
}

/** Night survived: repairs, income, next plan or victory. */
export function morning(state) {
  const survived = state.night;
  state.council.points += CONFIG.council.pointsPerNight;
  if (hasDecree(state, 'blessing')) {
    state.council.mana = Math.max(state.council.mana, CONFIG.council.nodes.blessing.startMana);
  }
  const limit = lastNight(state);
  const ended = limit !== null && survived >= limit;
  const won = ended && campaignGoalMet(state);
  if (won) state.result = victoryResult(state);
  if (ended && !won) state.result = { objectiveMissed: true };
  recordNightReport(state, ended ? null : morningIncomeSources(state));
  const { income, plunder } = state.report;
  if (!ended) {
    // QA 10.12.: the vanguard's loot is missing from this morning's gold.
    state.gold = Math.max(0, state.gold + income - (plunder?.gold ?? 0));
    state.stats.goldEarned += income;
    rebuildRuins(state);
  }
  for (const s of state.slots) {
    const b = s.building;
    if (!b) continue;
    if (b.ruined) continue;
    b.maxHp = maxHpOf(state, b.type, b.level, b.path);
    b.hp = b.maxHp; b.cd = 0; b.hit = 0;
  }
  state.castle.maxHp = castleMaxHp(state);
  state.castle.hp = state.castle.maxHp;
  troopsMorning(state);
  state.castle.cd = 0;
  state.projectiles.length = 0;
  state.strikes.length = 0;
  state.fx.length = 0;
  fadeTrails(state);

  if (ended) {
    state.phase = won ? 'won' : 'lost';
    return;
  }
  state.night = survived + 1;
  state.phase = 'day';
  state.wave = planNight(state, state.night);
  const vanguard = state.report.vanguard;
  const next = vanguard && state.wave.attacks.find(a => a.pathId === vanguard.pathId);
  if (next) vanguard.tomorrow = Object.values(next.counts).reduce((a, b) => a + b, 0);
}
