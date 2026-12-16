import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { routeById, planesOnRoute } from '../src/sim/state.js';
import { createNewGame } from './funded.js';
import { dropForecast, dropLine, dropNotice, seatVerdict } from '../src/sim/route-forecast.js';
import { idlePlaneFor, planeName, seatsPerWeek } from '../src/sim/fleet.js';
import { act, runDays } from './helpers.js';
import { CITY, distanceKm } from '../src/sim/geo.js';
import { int } from '../src/sim/format.js';

function twoRoutes() {
  const state = createNewGame('free', 11);
  const a = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  const b = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  return { state, a: routeById(state, a), b: routeById(state, b) };
}

test('seat verdict uses the route panel thresholds', () => {
  const U = CONFIG.ui;
  assert.equal(seatVerdict(0, 100), 'tight');
  assert.equal(seatVerdict(100 * U.routeTightShare, 100), 'fits');
  assert.equal(seatVerdict(100, 100), 'fits');
  assert.equal(seatVerdict(100 * U.routeEmptyShare + 1, 100), 'empty');
});

test('dragging a hangar aircraft onto a route shows the added seats and the verdict before and after', () => {
  const { state, a } = twoRoutes();
  for (const plane of state.planes.filter((p) => p.route !== null)) act(state, { type: 'unassignPlane', routeId: plane.route });
  act(state, { type: 'buyPlane', planeType: 'turboprop' });
  const plane = idlePlaneFor(state, a);
  assert.ok(plane);
  const forecast = dropForecast(state, a, plane);
  assert.equal(forecast.reason, undefined);
  assert.equal(forecast.before, 'tight'); // no aircraft yet
  assert.equal(forecast.seats, seatsPerWeek(a, [plane], state));
  assert.ok(forecast.seats > 0);
  // The drag line shows before → after next to the demand (QA 16.12.: "+686" next to "zu wenig" read as a contradiction).
  assert.equal(forecast.seatsBefore, 0);
  assert.equal(forecast.seatsAfter, forecast.seats);
  assert.ok(forecast.demand > 0);
  const line = dropLine(a, forecast);
  assert.ok(line.includes(`Sitze je Tag 0 → ${int(forecast.seatsAfter)}`), line);
  assert.ok(line.includes(`Nachfrage ${int(forecast.demand)}\n`), line);
  assert.doesNotMatch(line, /danach|zu wenig/);
  // The second line names the gap as a number and in aircraft of the dragged type (QA 16.12.).
  const gap = forecast.demand - forecast.seatsAfter;
  assert.ok(line.endsWith(`Es fehlen noch ${int(gap)} Sitze ≈ ${Math.ceil(gap / forecast.seats)} × Turboprop`), line);
  // Dropping it is the existing assign action: the route really gains these seats.
  act(state, { type: 'assignPlane', routeId: a.id, planeId: plane.id });
  assert.equal(seatsPerWeek(a, planesOnRoute(state, a.id), state), forecast.seats);
});

test('the drag line breaks into two lines and names enough or too many seats without a gap', () => {
  const route = { a: 'LON', b: 'PAR' };
  const base = { seats: 600, seatsBefore: 400, typeName: 'Narrowbody', demand: 1000 };
  assert.equal(dropLine(route, { ...base, seatsAfter: 1000, after: 'fits' }).split('\n')[1], 'Das passt.');
  assert.equal(dropLine(route, { ...base, seatsAfter: 1500, after: 'empty' }).split('\n')[1], '500 Sitze mehr als Nachfrage: viele bleiben leer.');
  assert.equal(dropLine(route, { ...base, seats: 300, seatsAfter: 700, after: 'tight' }).split('\n')[1], 'Es fehlen noch 300 Sitze ≈ 1 × Narrowbody');
  assert.equal(dropLine(route, { ...base, seats: 100, seatsAfter: 700, after: 'tight' }).split('\n')[1], 'Es fehlen noch 300 Sitze ≈ 3 × Narrowbody');
});

test('a flying aircraft dropped on another route changes after landing; its own route and too long routes are refused', () => {
  const { state, a, b } = twoRoutes();
  const { planeId } = act(state, { type: 'addPlane', routeId: a.id, planeType: 'turboprop' });
  const plane = state.planes.find((p) => p.id === planeId);
  for (let i = 0; i < 200 && plane.mode !== 'air'; i++) runDays(state, 0.02);
  assert.equal(plane.mode, 'air');
  assert.match(dropForecast(state, a, plane).reason, /schon hier/);
  const forecast = dropForecast(state, b, plane);
  assert.ok(forecast.seats > 0);
  const moved = act(state, { type: 'movePlane', planeId, routeId: b.id });
  assert.equal(moved.afterLanding, true);
  assert.equal(plane.pendingRoute, b.id);

  const model = CONFIG.planes.turboprop;
  const far = Object.keys(CITY).find((id) => distanceKm('LON', id) > model.range);
  assert.ok(far);
  assert.match(dropForecast(state, { id: -1, a: 'LON', b: far }, { type: 'turboprop', route: null }).reason, /Reichweite/);
});

test('after a drop one short line names the aircraft and its route, also for a change after landing', () => {
  const { state, a } = twoRoutes();
  const plane = state.planes[0];
  const name = planeName(plane);
  assert.equal(dropNotice(plane, a, false), `„${name}“ fliegt London – Paris`);
  assert.equal(dropNotice(plane, a, true), `„${name}“ fliegt nach der Landung London – Paris`);
});
