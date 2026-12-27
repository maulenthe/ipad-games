// The way to the boss night, readable from the first morning: what his armour asks for and how far the village is.
import { CONFIG } from '../config.js';
import { bossNight, nightPlan } from './waves.js';
import { unlockStage } from './keep.js';
import { buildingDef } from './rules.js';

/**
 * { boss, night, nights: mornings left before it (0 = tonight), armor, stage: the keep's stage, stageNeed: the stage that opens level 3,
 *   stageCost: gold for the stages still missing, strong: towers on level 3, towers: all towers, warn: time to say it every morning,
 *   weak / hit: what one arrow of an archer tower on level 1 / level 3 still does to him }
 * or null when the map has no boss ahead.
 */
export function bossPlan(state) {
  const night = bossNight(state.campaign, state.night);
  const { boss } = nightPlan(state.campaign, night);
  if (!boss) return null;
  const stageNeed = unlockStage('master');
  let stageCost = 0;
  for (let i = state.castle.stage + 1; i <= stageNeed; i++) stageCost += CONFIG.castle.stages[i].cost;
  let strong = 0, towers = 0;
  for (const { building: b } of state.slots) {
    if (!b || b.ruined || !buildingDef(b.type, b.level, b.path).range) continue;
    towers++;
    if (b.level >= 3) strong++;
  }
  const nights = night - state.night;
  const { armor } = CONFIG.enemies[boss];
  const through = (damage) => Math.max(1, damage - armor);
  const top = Math.min(...Object.keys(CONFIG.upgrades.archer).map(path => buildingDef('archer', 3, path).damage));
  return { boss, night, nights, armor, weak: through(CONFIG.buildings.archer.damage), hit: through(top), stage: state.castle.stage, stageNeed, stageCost, strong, towers,
    warn: nights <= CONFIG.nights.bossWarn };
}
