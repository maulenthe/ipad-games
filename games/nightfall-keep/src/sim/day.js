// Day-side rules: morning income, repairs, night transitions.
import { CONFIG } from '../config.js';
import { planNight } from './waves.js';
import { castleMaxHp, maxHpOf, buildingDef } from './rules.js';
import { troopsMorning, assignPosts } from './troops.js';

import { nightReward } from './council.js';

/** Gold the realm earns at the next morning. */
export function morningIncome(state) {
  const rank = state.council.ranks.economy;
  const bonuses = CONFIG.council.effects;
  let income = CONFIG.economy.castleIncome;
  if (rank >= 1) income += bonuses.taxes;
  if (rank >= 2) income += bonuses.regionIncome * state.regions.filter(r => r.owned && r.ring > 0).length;
  for (const s of state.slots) {
    const b = s.building;
    if (rank >= 3 && b?.type === 'mine' && !b.ruined) income += bonuses.mineIncome;
    if (b && !b.ruined) income += buildingDef(b.type, b.level, b.path).income || 0;
  }
  return income;
}

export function startNight(state) {
  state.phase = 'night';
  state.nightTime = 0;
  state.report = null;
  assignPosts(state);
}

/** Night survived: repairs, income, next plan or victory. */
export function morning(state) {
  const survived = state.night;
  state.council.points += nightReward(survived);
  let ruins = 0;
  for (const s of state.slots) {
    const b = s.building;
    if (!b) continue;
    if (b.ruined) { ruins += 1; continue; }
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
  state.abilities.fireRain.cd = 0;

  if (survived >= CONFIG.nights.victoryNight) {
    state.phase = 'won';
    state.report = { night: survived, income: 0, ruins };
    return;
  }
  const income = morningIncome(state);
  state.gold += income;
  state.stats.goldEarned += income;
  state.night = survived + 1;
  state.phase = 'day';
  state.wave = planNight(state, state.night);
  state.report = { night: survived, income, ruins };
}
