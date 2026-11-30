// Day-side rules: morning income, repairs, night transitions.
import { CONFIG } from '../config.js';
import { campaignGoalMet, lastNight, victoryResult } from './campaign.js';
import { synergyBonus } from './synergies.js';
import { finishNightReport, openNightReport } from './night-report.js';
import { planNight } from './waves.js';
import { castleMaxHp, maxHpOf, buildingDef, conqueredCount } from './rules.js';
import { troopsMorning, assignPosts } from './troops.js';
import { hasDecree } from './council.js';

/** Gold the realm earns at the next morning, separated by source for the night report. */
export function morningIncomeSources(state) {
  const sources = { keep: CONFIG.economy.castleIncome, houses: 0, workplaces: 0, council: 0 };
  for (const slot of state.slots) {
    const building = slot.building;
    if (!building || building.ruined) continue;
    const income = (buildingDef(building.type, building.level, building.path).income || 0) + synergyBonus(state, slot, 'income');
    sources[building.type === 'house' ? 'houses' : 'workplaces'] += income;
  }
  const nodes = CONFIG.council.nodes;
  if (hasDecree(state, 'tax')) sources.council += nodes.tax.gold;
  if (hasDecree(state, 'treasury')) sources.council += nodes.treasury.gold;
  const regions = conqueredCount(state);
  if (hasDecree(state, 'trade')) sources.council += nodes.trade.gold * regions;
  if (hasDecree(state, 'charter')) sources.council += nodes.charter.gold * regions;
  return sources;
}

export function morningIncome(state) {
  return Object.values(morningIncomeSources(state)).reduce((sum, amount) => sum + amount, 0);
}

export function startNight(state) {
  state.phase = 'night';
  state.nightTime = 0;
  state.report = null;
  state.nightReport = openNightReport(state);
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
  state.report = finishNightReport(state, ended ? null : morningIncomeSources(state));
  const { income } = state.report;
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

  if (ended) {
    state.phase = won ? 'won' : 'lost';
    return;
  }
  state.gold += income;
  state.stats.goldEarned += income;
  state.night = survived + 1;
  state.phase = 'day';
  state.wave = planNight(state, state.night);
}
