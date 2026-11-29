import { factor } from './development.js';
import { CONFIG } from '../config.js';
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
  return (state ? factor(state, 'handling') : 1) / (1 + airport.upgrades.runway * CONFIG.airports.runwaySpeed);
}
