import { CONFIG } from '../config.js';
import { morningIncome } from './day.js';
import { rebuildFactor, upgradeOptions } from './rules.js';
import { TEXT } from '../texts.js';
import { castleArrowDamage, councilGoldPerHouse, councilManaCap, councilManaRate, hasDecree, mageCooldownFactor } from './council.js';

const L = TEXT.council.effects;
const totalIncome = [L.income, morningIncome, L.gold];
const houseIncome = [L.perHouse, councilGoldPerHouse, L.gold];
const castleArrow = [L.arrow, castleArrowDamage];
const manaRate = [L.manaRate, councilManaRate];
const manaCap = [L.manaCap, councilManaCap];
const longbow = { type: 'archer', level: 2, path: 'longbow' };
const effects = {
  tax: [totalIncome],
  trade: [houseIncome, totalIncome],
  builders: [[L.ruin, state => 100 * rebuildFactor(state), L.ruinUnit]],
  charter: [houseIncome, totalIncome],
  armory: [castleArrow, [L.masterCost, state => upgradeOptions(state, longbow)[0].cost, L.gold]],
  guard: [[L.guard, state => Number(hasDecree(state, 'guard'))]],
  volleys: [castleArrow],
  drill: [[L.drill, state => 100 * (hasDecree(state, 'drill') ? CONFIG.council.nodes.drill.factor : 1), L.percent]],
  blessing: [manaRate, manaCap],
  spring: [manaRate],
  embers: [[L.embers, state => CONFIG.buildings.mage.interval * mageCooldownFactor(state), L.seconds]],
  reservoir: [manaCap],
};

/** Show each purchase after its prerequisites and leave the realm untouched. */
export function councilForecast(state, id) {
  const decrees = { ...state.council.decrees, [id]: false };
  for (let parent = CONFIG.council.nodes[id].requires; parent; parent = CONFIG.council.nodes[parent].requires) {
    decrees[parent] = true;
  }
  const before = { ...state, council: { ...state.council, decrees } };
  const after = { ...state, council: { ...state.council, decrees: { ...decrees, [id]: true } } };
  return effects[id].map(([label, measure, unit = '']) => ({ label, before: measure(before), after: measure(after), unit }));
}
