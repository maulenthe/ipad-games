import { CONFIG } from '../config.js';

export function scenarioFor(mode) {
  return Object.hasOwn(CONFIG.scenarios, mode) ? CONFIG.scenarios[mode] : null;
}

export function scenarioProgress(state) {
  const scenario = scenarioFor(state.mode);
  if (!scenario) return null;
  const delivered = state.stats.delivered;
  const stars = scenario.passengers.filter((target) => delivered >= target).length;
  return {
    name: scenario.name, delivered, stars, targets: scenario.passengers,
    remaining: Math.max(0, Math.ceil(scenario.days - state.day)),
  };
}

export function scenarioIndex(mode) {
  return Object.keys(CONFIG.scenarios).indexOf(mode);
}

export function unlockedAfterScenario(highest, mode, stars) {
  if (stars <= 0 || !scenarioFor(mode)) return highest;
  return Math.max(highest, Math.min(Object.keys(CONFIG.scenarios).length - 1, scenarioIndex(mode) + 1));
}
