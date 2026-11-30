// Day-side rules: morning income, repairs, night transitions.
import { CONFIG } from '../config.js';
import { campaignGoalMet, lastNight, victoryResult } from './campaign.js';
import { synergyBonus } from './synergies.js';
import { finishNightReport, openNightReport } from './night-report.js';
import { planNight } from './waves.js';
import { castleMaxHp, maxHpOf, buildingDef, conqueredCount } from './rules.js';
import { troopsMorning, assignPosts } from './troops.js';
import { hasDecree } from './council.js';

/** Gold the realm earns at the next morning. */
export function morningIncome(state) {
  let income = CONFIG.economy.castleIncome;
  for (const s of state.slots) {
    const b = s.building;
    if (b && !b.ruined) income += (buildingDef(b.type, b.level, b.path).income || 0) + synergyBonus(state, s, 'income');
  }
  const nodes = CONFIG.council.nodes;
  if (hasDecree(state, 'tax')) income += nodes.tax.gold;
  if (hasDecree(state, 'treasury')) income += nodes.treasury.gold;
  if (hasDecree(state, 'trade')) income += nodes.trade.gold * conqueredCount(state);
  if (hasDecree(state, 'charter')) income += nodes.charter.gold * conqueredCount(state);
  return income;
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
  const income = ended ? 0 : morningIncome(state);
  state.report = finishNightReport(state, income);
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
