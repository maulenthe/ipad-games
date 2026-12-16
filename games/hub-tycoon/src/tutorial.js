// The guided first minute: draw the first route, then watch the first flight. Steps are data in config.js.
import { CONFIG } from './config.js';
import { CITY } from './sim/geo.js';
import { scenarioFor } from './sim/scenarios.js';

export function tutorialSteps(state) {
  return scenarioFor(state.mode)?.longHaul ? [] : CONFIG.tutorial.steps;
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
  if (tutorialStep(meta, state)?.event !== 'route') return null;
  return { cities: route ? [route.a, route.b] : tutorialCities(state) };
}

/** The gesture the map shows: step 1 drags between the two cities, step 2 taps the city the player flew to. */
export function tutorialGesture(meta, state) {
  const event = tutorialStep(meta, state)?.event;
  const route = tutorialRoute(state);
  if (event === 'route' && !route) {
    const [from, to] = tutorialCities(state);
    return { from, to, tap: false };
  }
  if (event === 'watch' && route) return { from: null, to: route.b, tap: true };
  return null;
}

/** The card text of the current step: step 1 names both cities, step 2 the city the finger taps. */
export function tutorialText(meta, state) {
  const step = tutorialStep(meta, state);
  if (!step) return null;
  const [a, b] = tutorialCities(state);
  const city = tutorialGesture(meta, state)?.to;
  return step.text.replace('{a}', CITY[a].name).replace('{b}', CITY[b].name).replace('{city}', city ? CITY[city].name : '');
}

/** One loop of the finger at `seconds` since it appeared: glide with ease-in-out, rest, repeat. */
export function gestureFrame(seconds, out = { progress: 0, alpha: 0 }) {
  const { glideSeconds, pauseSeconds, fadeSeconds } = CONFIG.tutorial.gesture;
  const period = glideSeconds + pauseSeconds;
  const t = seconds % period;
  const k = Math.min(1, t / glideSeconds);
  out.progress = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  out.alpha = Math.max(0, Math.min(1, t / fadeSeconds, (period - t) / fadeSeconds));
  return out;
}

export function advanceTutorial(meta, state, event) {
  const step = tutorialStep(meta, state);
  if (!step || step.event !== event) return false;
  if (!tutorialRoute(state)) return false;
  meta.step += 1;
  return true;
}
