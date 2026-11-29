// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true, ... } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { CONFIG } from '../config.js';
import { distanceKm, pairKey } from './geo.js';
import { emptyRouteStats, planesOnRoute, routeById } from './state.js';
import { money } from './format.js';
import { onboard } from './flights.js';

const fail = (reason) => ({ ok: false, reason });


function openRoute(state, { a, b }) {
  if (!state.unlocked.includes(a) || !state.unlocked.includes(b)) return fail('Stadt noch nicht erschlossen');
  if (a === b) return fail('Start und Ziel sind gleich');
  const key = pairKey(a, b);
  if (state.routes.some((r) => pairKey(r.a, r.b) === key)) return fail('Diese Route gibt es schon');
  if (distanceKm(a, b) > CONFIG.planes.narrow.range) return fail('Zu weit für unsere Flugzeuge');
  const cost = CONFIG.economy.routeOpenCost;
  if (state.cash < cost) return fail(`Zu wenig Geld (Route kostet ${money(cost)})`);
  state.cash -= cost;
  const used = new Set(state.routes.map((r) => r.colorIndex));
  let colorIndex = 0;
  while (used.has(colorIndex) && colorIndex < CONFIG.routeColorCount) colorIndex++;
  colorIndex %= CONFIG.routeColorCount;
  const route = {
    id: state.nextId++, a, b, colorIndex, opened: state.day,
    tier: 'normal', week: emptyRouteStats(), month: emptyRouteStats(), lastWeek: null, totalPax: 0,
  };
  state.routes.push(route);
  return { ok: true, routeId: route.id };
}

function closeRoute(state, { routeId }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  for (const p of planesOnRoute(state, routeId)) parkPlane(p);
  state.routes = state.routes.filter((r) => r.id !== routeId);
  // Passengers waiting for a destination that is no longer served stay until they give up.
  return { ok: true };
}

function parkPlane(plane) {
  plane.route = null;
  plane.mode = 'ground';
  plane.t = 0;
  plane.wait = 0;
  plane.load = []; // passengers on board are re-booked (lost to us)
}

function buyPlane(state, { planeType = 'narrow' }) {
  const T = CONFIG.planes[planeType];
  if (!T) return fail('Unbekannter Flugzeugtyp');
  if (state.cash < T.price) return fail(`Zu wenig Geld (${T.name} kostet ${money(T.price)})`);
  state.cash -= T.price;
  const plane = { id: state.nextId++, type: planeType, route: null, from: null, to: null, mode: 'ground', t: 0, wait: 0, load: [] };
  state.planes.push(plane);
  return { ok: true, planeId: plane.id };
}

function assignPlane(state, { routeId, planeId }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  const plane = planeId != null
    ? state.planes.find((p) => p.id === planeId)
    : state.planes.find((p) => p.route === null);
  if (!plane) return fail('Kein freies Flugzeug im Hangar');
  if (plane.route !== null) return fail('Flugzeug fliegt schon eine Route');
  if (distanceKm(route.a, route.b) > CONFIG.planes[plane.type].range) return fail('Reichweite zu gering');
  // Start at the end where more passengers wait for the other end.
  const waitA = waitingFor(state, route.a, route.b);
  const waitB = waitingFor(state, route.b, route.a);
  const [from, to] = waitB > waitA ? [route.b, route.a] : [route.a, route.b];
  Object.assign(plane, { route: routeId, from, to, mode: 'ground', t: 0, wait: CONFIG.planes[plane.type].turnaroundDays / 2, load: [] });
  return { ok: true, planeId: plane.id };
}

function waitingFor(state, at, dest) {
  const ap = state.airports[at];
  let n = 0;
  for (const b of ap.waiting) if (b.dest === dest) n += b.n;
  return n;
}

/** Convenience: use a free plane from the hangar, otherwise buy one – then assign it. */
function addPlane(state, { routeId, planeType = 'narrow' }) {
  if (!routeById(state, routeId)) return fail('Route nicht gefunden');
  const idle = state.planes.find((p) => p.route === null && p.type === planeType);
  if (idle) return assignPlane(state, { routeId, planeId: idle.id });
  const bought = buyPlane(state, { planeType });
  if (!bought.ok) return bought;
  return assignPlane(state, { routeId, planeId: bought.planeId });
}

function unassignPlane(state, { routeId }) {
  const planes = planesOnRoute(state, routeId);
  if (planes.length === 0) return fail('Kein Flugzeug auf dieser Route');
  // Prefer a plane on the ground, then the emptiest one.
  planes.sort((p, q) => (p.mode === 'ground' ? 0 : 1) - (q.mode === 'ground' ? 0 : 1) || onboard(p) - onboard(q));
  parkPlane(planes[0]);
  return { ok: true, planeId: planes[0].id };
}

function sellPlane(state, { planeId }) {
  const plane = planeId != null
    ? state.planes.find((p) => p.id === planeId)
    : state.planes.find((p) => p.route === null);
  if (!plane) return fail('Kein freies Flugzeug im Hangar');
  if (plane.route !== null) return fail('Erst von der Route abziehen');
  const T = CONFIG.planes[plane.type];
  state.cash += Math.round(T.price * T.resale);
  state.planes = state.planes.filter((p) => p !== plane);
  return { ok: true };
}

function setPriceTier(state, { routeId, tier }) {
  const route = routeById(state, routeId);
  if (!route) return fail('Route nicht gefunden');
  if (!CONFIG.pricing.tiers.includes(tier)) return fail('Unbekannte Preisstufe');
  route.tier = tier;
  return { ok: true };
}

function makeHub(state, { city }) {
  const N = CONFIG.network;
  if (!state.unlocked.includes(city)) return fail('Stadt noch nicht erschlossen');
  if (state.hubs.includes(city)) return fail('Diese Stadt ist schon ein Hub');
  const routes = state.routes.filter((r) => r.a === city || r.b === city).length;
  if (routes < N.hubMinRoutes) return fail(`Ein Hub braucht mindestens ${N.hubMinRoutes} Routen`);
  if (state.cash < N.hubCost) return fail(`Zu wenig Geld (Hub kostet ${money(N.hubCost)})`);
  state.cash -= N.hubCost;
  state.hubs.push(city);
  return { ok: true };
}

const HANDLERS = { openRoute, closeRoute, buyPlane, assignPlane, addPlane, unassignPlane, sellPlane, setPriceTier, makeHub };

export function applyAction(state, action) {
  if (state.over) return fail('Die Partie ist vorbei');
  const h = HANDLERS[action.type];
  if (!h) return fail(`Unbekannte Aktion: ${action.type}`);
  return h(state, action);
}
