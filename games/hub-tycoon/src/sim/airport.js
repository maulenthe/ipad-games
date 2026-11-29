import { CONFIG } from '../config.js';
import { hasDevelopment } from './development.js';
import { CITY } from './geo.js';

export function newUpgrades() {
  return { terminal: 0, gates: 0, runway: 0, lounge: 0 };
}

export function upgradePrice(city, upgrades, kind) {
  const level = upgrades[kind];
  if (!Object.hasOwn(CONFIG.airports.upgrades, kind) || level >= CITY[city].size) return null;
  return CONFIG.airports.upgrades[kind].price * (level + 1);
}

export function turnaroundFactor(airport, state) {
  const factor = state && hasDevelopment(state, 'turnaround') ? CONFIG.development.nodes.turnaround.factor : 1;
  return factor / (1 + airport.upgrades.runway * CONFIG.airports.runwaySpeed);
}
