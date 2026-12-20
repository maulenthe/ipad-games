// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true, ... } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { developmentReason } from './development.js';
import { CONFIG } from '../config.js';
import { crossesAtlantic, pairKey } from './geo.js';
import { emptyRouteStats, planesOnRoute, routeById } from './state.js';
import { money } from './format.js';
import { onboard } from './flights.js';
import { featureRestriction, featureUnlocked } from './progress.js';
import { canServe, createPlane, idlePlaneFor, parkPlane, placePlane, planeCosts, planeResale, planeUnlocked, TO_HANGAR } from './fleet.js';

import { upgradePrice } from './airport.js';
import { addWaiting, capacity } from './demand.js';
import { waitingTotal } from './state.js';
import { recordYearRoute } from './year-report.js';
import { chapterRestriction, oceanSlots } from './scenarios.js';

const fail = (reason) => ({ ok: false, reason });

/** A purchase: the money leaves the account and the day's ledger notes it as an investment. */
function invest(state, amount) {
  state.cash -= amount;
  state.week.invest += amount;
}


/** Every open route makes the next one more expensive: a wide network needs a plan. */
export function routeOpeningCost(state) {
  const E = CONFIG.economy;
  return state.progress?.gated
    ? E.starterRouteCost + state.routes.length * E.starterRouteStep
    : E.routeOpenCost + state.routes.length * E.routeOpenStep;
}

export function routeOpeningReason(state, a, b) {
  if (!state.unlocked.includes(a) || !state.unlocked.includes(b)) return 'Stadt noch nicht erschlossen';
  if (a === b) return 'Start und Ziel sind gleich';
  const key = pairKey(a, b);
  if (state.routes.some((r) => pairKey(r.a, r.b) === key)) return 'Diese Route gibt es schon';
  const models = featureUnlocked(state, 'jets') ? Object.values(CONFIG.planes) : [CONFIG.planes.turboprop];
  if (!models.some((model) => canServe({ a, b }, model))) return 'Zu weit für unsere Flugzeuge';
  const slots = oceanSlots(state);
  if (slots && crossesAtlantic(a, b) && slots.used >= slots.max) return 'Alle Landerechte über den Atlantik sind vergeben';
  const cost = routeOpeningCost(state);
  if (state.cash < cost) return `Zu wenig Geld (Route kostet ${money(cost)})`;
  return null;
}

/** Cities across the Atlantic that a route from `from` could open to right now (range, landing rights, cash). */
export function reachableAcross(state, from) {
  return state.unlocked.filter((id) => crossesAtlantic(from, id) && !routeOpeningReason(state, from, id));
}

function openRoute(state, { a, b }) {
  const reason = routeOpeningReason(state, a, b);
  if (reason) return fail(reason);
  const cost = routeOpeningCost(state);
  invest(state, cost);
  const used = new Set(state.routes.map((r) => r.colorIndex));
  let colorIndex = 0;
  while (used.has(colorIndex) && colorIndex < CONFIG.routeColorCount) colorIndex++;
  colorIndex %= CONFIG.routeColorCount;
  const route = {
    id: state.nextId++, a, b, colorIndex, opened: state.day,
    price: CONFIG.pricing.normal, week: emptyRouteStats(), month: emptyRouteStats(), lastWeek: null, totalPax: 0,
  };
  state.routes.push(route);
  welcomeCrowd(state, a, b);
  welcomeCrowd(state, b, a);
  return { ok: true, routeId: route.id };
}

/** The first passengers already wait when a route opens, so the first flight is not empty. */
function welcomeCrowd(state, from, to) {
  const airport = state.airports[from];
  if (airport.connection) return;
  const room = capacity(from, state) - waitingTotal(airport);
  const n = Math.min(CONFIG.demand.openingCrowd, Math.max(0, room));
  if (n > 0) addWaiting(airport, to, to, n, state.lastDay);
}

function closeRoute(state, { routeId }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  for (const plane of state.planes) {
    if (plane.route === routeId) parkPlane(plane);
    if (plane.pendingRoute === routeId) plane.pendingRoute = null;
  }
  recordYearRoute(state.year, route, route.week);
  state.closedRoutes.push({ id: route.id, a: route.a, b: route.b, colorIndex: route.colorIndex, month: route.month });
  state.routes = state.routes.filter((r) => r.id !== routeId);
  // Passengers waiting for a destination that is no longer served stay until they give up.
  return { ok: true };
}

function buyPlane(state, { planeType = 'narrow', leased = false }) {
  if (!Object.hasOwn(CONFIG.planes, planeType)) return fail('Unbekannter Flugzeugtyp');
  if (typeof leased !== 'boolean') return fail('Wähle Kauf oder Leasing.');
  const T = CONFIG.planes[planeType];
  const restriction = T === CONFIG.planes.turboprop ? null : featureRestriction(state, 'jets');
  if (restriction) return fail(restriction);
  if (!planeUnlocked(state, T)) return fail(`${T.name} ist über Airline-Entwicklung oder ab Monat ${T.unlockYear} verfügbar`);
  const { purchase, signing } = planeCosts(state, planeType);
  const cost = leased ? signing : purchase;
  if (state.cash < cost) return fail(`Zu wenig Geld (${T.name} kostet jetzt ${money(cost)})`);
  invest(state, cost);
  const plane = createPlane(state.nextId++, planeType, state.day, leased);
  if (!leased) plane.acquiredDay = state.day;
  state.planes.push(plane);
  return { ok: true, planeId: plane.id };
}

function assignPlane(state, { routeId, planeId }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  const plane = planeId != null
    ? state.planes.find((p) => p.id === planeId)
    : idlePlaneFor(state, route);
  if (!plane) return fail('Kein passendes Flugzeug im Hangar');
  if (plane.route !== null) return fail('Flugzeug fliegt schon eine Route');
  if (!canServe(route, CONFIG.planes[plane.type])) return fail('Reichweite zu gering');
  placePlane(state, plane, route);
  return { ok: true, planeId: plane.id };
}

function movePlane(state, { planeId, routeId }) {
  const plane = state.planes.find((p) => p.id === planeId);
  if (!plane || plane.route === null) return fail('Flugzeug auf der Route nicht gefunden');
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  if (plane.route === routeId) return fail('Flugzeug ist schon auf dieser Route');
  if (plane.pendingRoute !== null) return fail('Flugzeug wechselt bereits die Route');
  if (!canServe(route, CONFIG.planes[plane.type])) return fail('Reichweite zu gering');
  const afterLanding = plane.mode === 'air';
  if (afterLanding) plane.pendingRoute = routeId;
  else placePlane(state, plane, route, true);
  return { ok: true, planeId, afterLanding };
}

/** Convenience: use a free plane from the hangar, otherwise buy one – then assign it. */
function addPlane(state, { routeId, planeType = 'narrow', leased = false }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  if (!Object.hasOwn(CONFIG.planes, planeType)) return fail('Unbekannter Flugzeugtyp');
  if (!canServe(route, CONFIG.planes[planeType])) return fail('Reichweite zu gering');
  const idle = state.planes.find((p) => p.route === null && p.type === planeType);
  if (!leased && idle) return assignPlane(state, { routeId, planeId: idle.id });
  const bought = buyPlane(state, { planeType, leased });
  if (!bought.ok) return bought;
  return assignPlane(state, { routeId, planeId: bought.planeId });
}

/**
 * Park an aircraft in the hangar (Gesellschafter 20.12.). With `planeId` exactly that aircraft, else one of `routeId`:
 * a plane on the ground first, then the emptiest one. An aircraft in the air lands first, so no passenger is lost.
 */
function unassignPlane(state, { routeId, planeId }) {
  let plane;
  if (planeId != null) {
    plane = state.planes.find((p) => p.id === planeId);
    if (!plane || plane.route === null) return fail('Flugzeug auf der Route nicht gefunden');
  } else {
    const planes = planesOnRoute(state, routeId).filter((p) => p.pendingRoute !== TO_HANGAR);
    if (planes.length === 0) return fail('Kein Flugzeug auf dieser Route');
    planes.sort((p, q) => (p.mode === 'air' ? 1 : 0) - (q.mode === 'air' ? 1 : 0) || onboard(p) - onboard(q));
    plane = planes[0];
  }
  if (plane.pendingRoute === TO_HANGAR) return fail('Flugzeug geht schon in den Hangar');
  const afterLanding = plane.mode === 'air';
  if (afterLanding) plane.pendingRoute = TO_HANGAR;
  else parkPlane(plane);
  return { ok: true, planeId: plane.id, afterLanding };
}

function sellPlane(state, { planeId }) {
  const plane = planeId != null
    ? state.planes.find((p) => p.id === planeId)
    : state.planes.find((p) => p.route === null);
  if (!plane) return fail('Kein freies Flugzeug im Hangar');
  if (plane.route !== null) return fail('Erst von der Route abziehen');
  const resale = planeResale(state, plane);
  state.cash += resale;
  state.week.sales += resale;
  state.planes = state.planes.filter((p) => p !== plane);
  return { ok: true };
}

/** The ticket price can change at any time. Passengers on board keep the price they paid. */
function setPrice(state, { routeId, price }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  const P = CONFIG.pricing;
  if (!Number.isInteger(price) || price < P.min || price > P.max || price % P.step) return fail('Diesen Preis gibt es nicht');
  route.price = price;
  return { ok: true };
}

function upgradeAirport(state, { city, kind }) {
  if (!state.unlocked.includes(city)) return fail('Stadt noch nicht erschlossen');
  if (!Object.hasOwn(CONFIG.airports.upgrades, kind)) return fail('Unbekannter Ausbau');
  const airport = state.airports[city];
  const price = upgradePrice(city, airport.upgrades, kind);
  if (price === null) return fail('Höchste Stufe erreicht');
  if (price > state.cash) return fail('Zu wenig Geld für diesen Ausbau');
  airport.upgrades[kind]++;
  invest(state, price);
  if (kind === 'terminal') {
    const waiting = waitingTotal(airport);
    const max = capacity(city, state);
    if (!state.rhythm) airport.full = waiting >= max;
    else if (waiting < max * CONFIG.airports.overloadClearShare) {
      airport.full = false;
      airport.overload = 0;
    }
  }
  return { ok: true };
}

function makeHub(state, { city }) {
  const N = CONFIG.network;
  if (!state.unlocked.includes(city)) return fail('Stadt noch nicht erschlossen');
  if (state.hubs.includes(city)) return fail('Diese Stadt ist schon ein Hub');
  const routes = state.routes.filter((r) => r.a === city || r.b === city).length;
  if (routes < N.hubMinRoutes) return fail(`Ein Hub braucht mindestens ${N.hubMinRoutes} Routen`);
  if (state.airports[city].upgrades.terminal < CONFIG.airports.hubTerminalLevel) return fail('Baue zuerst das Terminal aus');
  if (state.cash < N.hubCost) return fail(`Zu wenig Geld (Hub kostet ${money(N.hubCost)})`);
  invest(state, N.hubCost);
  state.hubs.push(city);
  return { ok: true };
}

function buyDevelopment(state, { id }) {
  const reason = developmentReason(state, id);
  if (reason) return fail(reason);
  state.development.points -= CONFIG.development.nodes[id].cost;
  state.development.upgrades[id] = true;
  return { ok: true };
}

function takeLoan(state) {
  const restriction = chapterRestriction(state, 'finance');
  if (restriction) return fail(restriction);
  if (state.loanBalance > 0) return fail('Zahle zuerst deinen laufenden Kredit zurück.');
  state.loanBalance = CONFIG.economy.loan.amount;
  state.cash += state.loanBalance;
  state.week.loan += state.loanBalance;
  return { ok: true };
}

const HANDLERS = { takeLoan, buyDevelopment, upgradeAirport, openRoute, closeRoute, buyPlane, assignPlane, addPlane, movePlane, unassignPlane, sellPlane, setPrice, makeHub };
const REQUIRED_FEATURE = {
  upgradeAirport: 'airports', makeHub: 'hubs', buyDevelopment: 'development',
};

export function applyAction(state, action) {
  if (state.over) return fail('Die Partie ist vorbei');
  const h = action && Object.hasOwn(HANDLERS, action.type) ? HANDLERS[action.type] : null;
  if (!h) return fail(`Unbekannte Aktion: ${action?.type}`);
  if (Object.hasOwn(REQUIRED_FEATURE, action.type)) {
    const reason = featureRestriction(state, REQUIRED_FEATURE[action.type]);
    if (reason) return fail(reason);
  }
  return h(state, action);
}
