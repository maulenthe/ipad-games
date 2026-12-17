import { CONFIG } from '../config.js';
import { hasDevelopment } from './development.js';
import { CITY } from './geo.js';
import { int } from './format.js';

export function newUpgrades() {
  return { terminal: 0, runway: 0, marketing: 0 };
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

/** Travellers my airline carried to and from a city on the last full day of the player (all its routes, changers included). */
export function cityPassengers(state, id) {
  let pax = 0;
  for (const r of state.routes) if (r.a === id || r.b === id) pax += r.lastWeek?.pax ?? 0;
  return pax;
}

/** Growth rings of a city on the map: one for each step in CONFIG.ui.cityRings that its carried travellers reach. */
export function cityRings(pax) {
  let n = 0;
  for (const min of CONFIG.ui.cityRings) if (pax >= min) n++;
  return n;
}

/** One line that explains the growth rings around a city on the map. */
export function ringText(served) {
  const steps = CONFIG.ui.cityRings;
  const n = cityRings(served);
  if (n === 0) return 'Sobald hier Fluggäste fliegen, bekommt die Stadt einen Ring auf der Karte.';
  const now = `Du fliegst hier ${int(served)} Fluggäste pro Tag: ${n === 1 ? 'ein Ring' : n + ' Ringe'} um die Stadt.`;
  return n === steps.length ? `${now} Das ist das Maximum.` : `${now} Ring ${n + 1} ab ${int(steps[n])} pro Tag.`;
}
