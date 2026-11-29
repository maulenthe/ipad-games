import { CONFIG } from '../config.js';

export function scenarioFor(mode) {
  return Object.hasOwn(CONFIG.scenarios, mode) ? CONFIG.scenarios[mode] : null;
}
