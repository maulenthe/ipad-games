import { CONFIG } from '../config.js';
import { morningIncome } from './day.js';
import { rebuildFactor, upgradeOptions } from './rules.js';
import { castleArrowDamage, councilGoldPerHouse, councilManaCap, councilManaRate, hasDecree, trapCooldownFactor } from './council.js';

const totalIncome = ['Ertrag am Morgen', morningIncome, 'Gold'];
const houseIncome = ['Je Haus', councilGoldPerHouse, 'Gold'];
const castleArrow = ['Schaden je Burgpfeil', castleArrowDamage];
const manaRate = ['Mana pro Sekunde', councilManaRate];
const manaCap = ['Mana-Limit', councilManaCap];
const longbow = { type: 'archer', level: 2, path: 'longbow' };
const effects = {
  tax: [totalIncome],
  trade: [houseIncome, totalIncome],
  builders: [['Preis einer Ruine', state => 100 * rebuildFactor(state), '% vom Bau']],
  charter: [houseIncome, totalIncome],
  armory: [castleArrow, ['Langbogen auf Stufe 3', state => upgradeOptions(state, longbow)[0].cost, 'Gold']],
  guard: [['Kronwache je intakter Kaserne', state => Number(hasDecree(state, 'guard'))]],
  volleys: [castleArrow],
  drill: [['Grundschaden der Truppen', state => 100 * (hasDecree(state, 'drill') ? CONFIG.council.nodes.drill.factor : 1), '%']],
  blessing: [manaRate, manaCap],
  spring: [manaRate],
  embers: [['Abklingzeit der Feuerfalle', state => CONFIG.buildings.fireTrap.cooldown * trapCooldownFactor(state), 's']],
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
