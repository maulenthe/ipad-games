import { CONFIG } from '../config.js';
import { hasDevelopment } from './development.js';
import { CITY } from './geo.js';

export function newUpgrades() {
  return { terminal: 0, gates: 0, runway: 0, lounge: 0, marketing: 0, hangar: 0 };
}

export function upgradePrice(city, upgrades, kind) {
  if (!Object.hasOwn(CONFIG.airports.upgrades, kind)) return null;
  const option = CONFIG.airports.upgrades[kind];
  const level = upgrades[kind] ?? 0;
  if (level >= (option.maxLevel ?? CITY[city].size)) return null;
  return option.price * (level + 1);
}

export function turnaroundFactor(airport, state) {
  const factor = state && hasDevelopment(state, 'turnaround') ? CONFIG.development.nodes.turnaround.factor : 1;
  return factor / (1 + airport.upgrades.runway * CONFIG.airports.runwaySpeed);
}
