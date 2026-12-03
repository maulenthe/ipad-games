import { CONFIG } from '../config.js';
import { companyValueBreakdown } from './finance.js';

export function scenarioFor(mode) {
  return Object.hasOwn(CONFIG.scenarios, mode) ? CONFIG.scenarios[mode] : null;
}

export function chapterIncludes(state, feature) {
  return !state.chapterRules || scenarioFor(state.mode).chapter.features.includes(feature);
}

export function chapterRestriction(state, feature) {
  if (!chapterIncludes(state, feature)) {
    const availableIn = Object.values(CONFIG.scenarios).find((scenario) => scenario.chapter.features.includes(feature));
    return 'Verfügbar ab ' + availableIn.name + '.';
  }
  return null;
}

export function scenarioProgress(state) {
  const scenario = scenarioFor(state.mode);
  if (!scenario) return null;
  const delivered = state.stats.delivered;
  const valueTarget = state.company?.starTarget ?? null;
  const value = valueTarget === null ? null : companyValueBreakdown(state).total;
  const stars = scenario.passengers.filter((target, index) =>
    delivered >= target && (index < scenario.passengers.length - 1 || valueTarget === null || value >= valueTarget)).length;
  return {
    name: scenario.name, delivered, stars, targets: scenario.passengers,
    remaining: Math.max(0, Math.ceil((state.scenarioEndDay ?? scenario.days) - state.day)),
    ...(scenario.passengerLabel ? { passengerLabel: scenario.passengerLabel } : {}),
    ...(scenario.longHaul && !state.planes.some(plane => plane.route !== null) ? {
      advice: state.routes.length ? 'Setze einen Widebody ein. Vergleiche Kauf und Leasing.' : 'Ziehe eine Route von London nach New York.',
    } : {}),
    ...(valueTarget === null ? {} : { value, valueTarget }),
  };
}

export function scenarioIndex(mode) {
  return Object.keys(CONFIG.scenarios).indexOf(mode);
}

export function unlockedAfterScenario(highest, mode, stars) {
  if (stars <= 0 || !scenarioFor(mode)) return highest;
  return Math.max(highest, Math.min(Object.keys(CONFIG.scenarios).length - 1, scenarioIndex(mode) + 1));
}
