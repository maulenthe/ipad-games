import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { capacity } from '../src/sim/demand.js';
import { applyAction } from '../src/sim/actions.js';
import { updatePlanes } from '../src/sim/flights.js';
import { migrate } from '../src/sim/migrate.js';
import { act } from './helpers.js';

const upgrade = (s, kind, city = 'LON') => applyAction(s, { type: 'upgradeAirport', city, kind });

test('terminal levels increase local capacity, price and stop at the city limit', () => {
  const s = createState(1);
  const cap = capacity('LON', s);
  for (let level = 1; level <= 3; level++) {
    const before = s.cash;
    assert.ok(upgrade(s, 'terminal').ok);
    assert.equal(s.cash, before - level * CONFIG.airports.upgrades.terminal.price);
    assert.equal(capacity('LON', s), cap + level * CONFIG.airports.seatsPerLevel);
  }
  s.cash = 0;
  const before = structuredClone(s);
  for (const [kind, city] of [['terminal','LON'], ['runway','LON'], ['runway','???'], ['unknown','PAR']]) {
    assert.equal(upgrade(s, kind, city).ok, false);
  }
  assert.deepEqual(s, before);
});

test('every aircraft is served at once, the runway shortens the turnaround at its own airport only', () => {
  const s = createState(2);
  s.cash = 10_000_000;
  const { routeId } = act(s, { type: 'openRoute', a:'LON', b:'PAR' });
  for (let i = 0; i < 5; i++) act(s, { type: 'addPlane', routeId });
  const wait = s.planes[0].wait;
  updatePlanes(s, wait / 2);
  assert.ok(s.planes.every(plane => plane.wait < wait), 'no aircraft waits for a gate');
  assert.ok(upgrade(s, 'runway').ok);
  assert.equal(upgrade(s, 'gates').ok, false, 'gates, lounge and hangar are no longer for sale');
  updatePlanes(s, wait / 2);
  assert.equal(s.stats.flights, 5);
});

test('new hubs require a terminal upgrade; old hubs retain their licence on load', () => {
  const s = createState(2);
  for (const b of ['PAR','MAD','BER']) act(s,{type:'openRoute',a:'LON',b});
  assert.match(applyAction(s,{type:'makeHub',city:'LON'}).reason,/Terminal/);
  s.hubs.push('LON'); s.saveVersion = 6;
  for (const ap of Object.values(s.airports)) delete ap.upgrades;
  const loaded = migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.airports.LON.upgrades.terminal, CONFIG.airports.hubTerminalLevel);
  assert.equal(loaded.airports.PAR.upgrades.terminal,0);
});
