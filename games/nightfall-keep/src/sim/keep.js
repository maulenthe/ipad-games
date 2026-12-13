// NK-126 "Vom Dorf zur Festung": what the next keep stage brings, and which mason builds it.
import { CONFIG } from '../config.js';
import { castleProjectLevel } from './campaign.js';
import { castleArrowDamage, castleRange } from './council.js';
import { buildingDef, buildCostOf, castleMaxHp, upgradeOptions } from './rules.js';
import { buildRadius } from './terrain.js';

const hpFactorAt = (stage) => (stage ? buildingDef('mason', stage, stage > 1 ? 'keep' : null).castleHpFactor : 1);

/** Before → after of the next keep stage, or null at the Festung. */
export function keepForecast(state) {
  const stage = castleProjectLevel(state);
  const { stageIncome, stageDamage, stageRange, buildGrowth } = CONFIG.castle;
  if (stage >= buildGrowth.length - 1) return null;
  const step = (list) => list[stage + 1] - list[stage];
  const hp = castleMaxHp(state);
  return [
    { label: 'Gold am Morgen', from: CONFIG.economy.castleIncome + stageIncome[stage], to: CONFIG.economy.castleIncome + stageIncome[stage + 1] },
    { label: 'Schaden je Burgpfeil', from: castleArrowDamage(state), to: castleArrowDamage(state) + step(stageDamage) },
    { label: 'Reichweite der Burg', from: castleRange(state), to: castleRange(state) + step(stageRange) },
    { label: 'Burg-LP', from: hp, to: Math.round(hp * hpFactorAt(stage + 1) / hpFactorAt(stage)) },
    { label: 'Baugebiet', from: buildRadius(state), to: buildRadius(state) + step(buildGrowth) },
  ];
}

/** The way to the next stage: build a mason, rebuild a ruined one, or Burgbau on a mason (slot id + cost). */
export function keepStep(state) {
  const masons = state.slots.filter(s => s.building?.type === 'mason');
  const stage = castleProjectLevel(state);
  if (stage >= CONFIG.castle.buildGrowth.length - 1) return { kind: 'done' };
  if (!masons.some(s => !s.building.ruined)) {
    const ruin = masons[0];
    return ruin ? { kind: 'rebuild', slot: ruin.id } : { kind: 'build', cost: buildCostOf(state, 'mason') };
  }
  for (const slot of masons) {
    const option = upgradeOptions(state, slot.building).find(o => o.path === 'keep');
    if (option && option.level === stage + 1) return { kind: 'upgrade', slot: slot.id, cost: option.cost };
  }
  return { kind: 'blocked' }; // every mason builds walls (Mauerwerk)
}
