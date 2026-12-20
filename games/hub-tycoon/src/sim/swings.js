// Demand swings in a chapter (Gesellschafter 20.12.: „Nachfrage schwankt, Ereignisse zwingen zum Umbauen“).
// One swing at a time: a served city gets more or fewer travellers for a few days. It is announced before it starts.
// The player answers with seats (move, park, lease an aircraft) or with the ticket price. Pure, no DOM.
import { CONFIG } from '../config.js';
import { pick, random } from '../engine/rng.js';
import { CITY } from './geo.js';
import { pushEvent } from './state.js';
import { span } from './format.js';

const rulesOf = state => CONFIG.scenarios[state.mode]?.rules?.swings ?? null;

/** The first swing of a chapter with swings; null in every other game. */
export function createSwings(mode) {
  const rules = CONFIG.scenarios[mode]?.rules?.swings;
  return rules ? { current: null, nextDay: rules.firstDay, lastUp: null } : null;
}

/** The swing that is announced or running, or null. */
export function currentSwing(state) {
  return state.swings?.current ?? null;
}

/** Demand factor for a trip between two cities: the running swing counts for every trip from or to its city. */
export function swingFactor(state, a, b) {
  const swing = state.swings?.current;
  if (!swing || state.lastDay < swing.from) return 1;
  return swing.city === a || swing.city === b ? swing.factor : 1;
}

const percent = factor => `${factor > 1 ? '+' : '−'}${Math.abs(Math.round((factor - 1) * 100))} %`;

/** "Messe in Paris: +60 % Reisende" – the cause follows from the direction. */
export function swingText(swing) {
  const cause = swing.factor > 1 ? 'Messe' : 'Flaute';
  return `${cause} in ${CITY[swing.city].name}: ${percent(swing.factor)} Reisende`;
}

function served(state, city) {
  return state.routes.some(route => (route.a === city || route.b === city)
    && state.planes.some(plane => plane.route === route.id));
}

/** Daily: end a finished swing, start an announced one, announce the next one. */
export function updateSwings(state) {
  const swings = state.swings;
  const rules = rulesOf(state);
  if (!swings || !rules) return;
  const swing = swings.current;
  if (swing && state.lastDay >= swing.until) {
    swings.current = null;
    pushEvent(state, `${CITY[swing.city].name}: Die Nachfrage ist wieder normal.`, swing.city);
  } else if (swing && state.lastDay === swing.from) {
    pushEvent(state, `${swingText(swing)}, ${span(swing.until - swing.from)} lang.`, swing.city);
  }
  if (swings.current || state.lastDay < swings.nextDay) return;
  const cities = state.unlocked.filter(id => served(state, id));
  swings.nextDay = state.lastDay + rules.everyDays;
  if (!cities.length) return;
  const city = pick(state, cities);
  // Never the same direction twice in a row: a boom follows a slump.
  const up = swings.lastUp === null ? random(state) < 0.5 : !swings.lastUp;
  swings.lastUp = up;
  const from = state.lastDay + rules.leadDays;
  swings.current = { city, factor: up ? rules.up : rules.down, from, until: from + rules.lastDays };
  pushEvent(state, `${swingText(swings.current)}, Beginn in ${span(rules.leadDays, true)}`.replace(/\.?$/, '.'), city);
}
