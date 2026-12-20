import { CONFIG } from '../config.js';
import { companyValueBreakdown } from './finance.js';
import { CITY, crossesAtlantic } from './geo.js';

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

/** Landing rights across the ocean in a long-haul chapter: { used, max }, or null elsewhere. */
export function oceanSlots(state) {
  const max = scenarioFor(state.mode)?.longHaul?.slots;
  if (!max) return null;
  return { used: state.routes.filter(r => crossesAtlantic(r.a, r.b)).length, max };
}

function longHaulAdvice(state) {
  const slots = oceanSlots(state);
  const ocean = state.routes.filter(r => crossesAtlantic(r.a, r.b));
  if (!ocean.length) return `Ziehe eine Route über den Atlantik, z. B. ${CITY[state.unlocked[0]].name}–${CITY[state.unlocked[1]].name}.`;
  if (!state.planes.some(p => ocean.some(r => r.id === p.route))) return 'Setze einen Widebody ein. Vergleiche Kauf und Leasing.';
  const rights = `Landerechte Atlantik: ${slots.used} von ${slots.max}.`;
  return state.routes.length > ocean.length ? rights : rights + ' Zubringer füllen die Langstrecke.';
}

export function scenarioProgress(state) {
  const scenario = scenarioFor(state.mode);
  if (!scenario) return null;
  const delivered = scenario.longHaul ? state.stats.atlantic : state.stats.delivered;
  const valueTarget = state.company?.starTarget ?? null;
  const value = valueTarget === null ? null : companyValueBreakdown(state).total;
  const stars = scenario.passengers.filter((target, index) =>
    delivered >= target && (index < scenario.passengers.length - 1 || valueTarget === null || value >= valueTarget)).length;
  return {
    name: scenario.name, delivered, stars, targets: scenario.passengers,
    remaining: Math.max(0, Math.ceil((state.scenarioEndDay ?? scenario.days) - state.day)),
    ...(scenario.passengerLabel ? { passengerLabel: scenario.passengerLabel } : {}),
    ...(scenario.longHaul ? { advice: longHaulAdvice(state) } : {}),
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

/** The goal of a chapter in one sentence, from its first star and its length in days of the player. */
export function chapterGoal(mode) {
  const scenario = scenarioFor(mode);
  const days = Math.round(scenario.days / CONFIG.time.daysPerWeek);
  const passengers = scenario.passengers[0].toLocaleString('de-DE');
  return scenario.longHaul ? `Bringe ${passengers} Passagiere in ${days} Tagen über den Atlantik.`
    : `Bringe ${passengers} Passagiere in ${days} Tagen ans Ziel.`;
}

/** Remember the best star count of every chapter (kept outside the game state, next to the campaign access). */
export function bestStars(stars, mode, earned) {
  if (!scenarioFor(mode)) return { ...stars };
  return { ...stars, [mode]: Math.max(stars?.[mode] ?? 0, earned) };
}

/** The career as stations on one line: [{ mode, index, name, title, goal, minutes, targets, stars, open }]. */
export function careerStations(unlocked = 0, stars = {}) {
  return Object.entries(CONFIG.scenarios).map(([mode, scenario], index) => ({
    mode, index, name: scenario.name, title: scenario.chapter.title, goal: chapterGoal(mode),
    minutes: Math.round(scenario.days * CONFIG.time.secondsPerDay / 60),
    targets: scenario.passengers, valueTarget: scenario.valueTarget ?? null,
    stars: Math.min(scenario.passengers.length, stars?.[mode] ?? 0), open: index <= unlocked,
  }));
}
