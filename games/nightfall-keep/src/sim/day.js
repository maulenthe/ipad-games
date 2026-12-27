// Day-side rules: morning income, repairs, night transitions.
import { CONFIG } from '../config.js';
import { campaignGoalMet, lastNight, victoryResult } from './campaign.js';
import { stageDef } from './keep.js';
import { synergyBonus } from './synergies.js';
import { openNightReport, recordNightReport } from './night-report.js';
import { planNight } from './waves.js';
import { castleMaxHp, maxHpOf, buildingDef, rebuildCostOf } from './rules.js';
import { troopsMorning } from './troops.js';
import { councilGoldPerHouse, hasDecree } from './council.js';
import { fadeTrails } from './trails.js';
import { fortress } from './fortress.js';

/** Gold one standing house brings every morning: its level, a farm beside it and the council's decrees per house.
 * The number on the house (sheet, morning card) and the morning's income both read this. */
export function houseIncome(state, slot, level = slot.building.level, path = slot.building.path) {
  return buildingDef('house', level, path).income + synergyBonus(state, slot, 'income') + councilGoldPerHouse(state);
}

/** Gold the realm earns at the next morning, separated by source for the night report. */
export function morningIncomeSources(state) {
  const sources = { keep: CONFIG.economy.castleIncome + stageDef(state).income, houses: 0, council: 0 };
  for (const slot of state.slots) {
    const building = slot.building;
    if (!building || building.ruined) continue;
    if (building.type !== 'house') continue;
    const council = councilGoldPerHouse(state);
    sources.houses += houseIncome(state, slot) - council;
    sources.council += council;
  }
  const nodes = CONFIG.council.nodes;
  if (hasDecree(state, 'tax')) sources.council += nodes.tax.gold;
  return sources;
}

export function morningIncome(state) {
  return Object.values(morningIncomeSources(state)).reduce((sum, amount) => sum + amount, 0);
}

/** The settlers put their own houses up again; they cost the player nothing. */
function settlersRebuild(state) {
  for (const { building } of state.slots) {
    if (!building?.ruined || !CONFIG.buildings[building.type].settler) continue;
    building.ruined = false;
    state.report.ruins--;
  }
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
  const { income } = state.report;
  if (!ended) {
    state.gold += income;
    state.stats.goldEarned += income;
    settlersRebuild(state);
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
  state.fx.length = 0;
  fadeTrails(state);

  if (ended) {
    state.phase = won ? 'won' : 'lost';
    return;
  }
  state.night = survived + 1;
  state.phase = 'day';
  state.wave = planNight(state, state.night);
}
