import { CONFIG } from './config.js';
import { chapterIncludes, scenarioFor } from './sim/scenarios.js';

const baseSteps = CONFIG.tutorial.steps;
const directFareSteps = baseSteps.filter((step) => step.event !== 'price');
const firstChapterSteps = directFareSteps.filter((step) => step.event !== 'report').map((step) =>
  step.event === 'passengers'
    ? { ...step, text: 'Tippe auf eine markierte Stadt. Die Monatsbilanz findest du später oben am Diagramm.' }
    : step);

export function tutorialSteps(state) {
  if (scenarioFor(state.mode)?.longHaul) return [];
  if (state.mode === 'scenario' && state.chapterRules) return firstChapterSteps;
  return chapterIncludes(state, 'finance') ? baseSteps : directFareSteps;
}

export function tutorialStep(meta, state) {
  if (state.over) return null;
  return tutorialSteps(state)[meta.step] ?? null;
}

export function tutorialCities(state) {
  return scenarioFor(state.mode)?.cities.slice(0, 2) ?? CONFIG.tutorial.cities;
}

export function tutorialRoute(state) {
  return state.routes[0];
}

export function tutorialTarget(meta, state) {
  const route = tutorialRoute(state);
  switch (tutorialStep(meta, state)?.event) {
    case 'route': return { cities: route ? [route.a, route.b] : tutorialCities(state) };
    case 'selectRoute': return route ? { route } : null;
    case 'plane': return { selector: '.side .fleet-model:enabled' };
    case 'price': return { selector: '.side [data-price-preview]' };
    case 'passengers': return { cities: route ? [route.a, route.b] : tutorialCities(state) };
    case 'report': return { selector: state.lastMonth ? '#report-btn' : '[data-speed-cycle]' };
    default: return null;
  }
}

export function advanceTutorial(meta, state, event, routeId) {
  const step = tutorialStep(meta, state);
  if (!step || step.event !== event) return false;
  const route = tutorialRoute(state);
  if (['selectRoute', 'plane', 'price'].includes(event) && (!route || route.id !== routeId)) return false;
  if (event === 'route' && !route) return false;
  if (event === 'report' && !state.lastMonth) return false;
  meta.step += 1;
  return true;
}
