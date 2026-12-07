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
  for (const [kind, city] of [['terminal','LON'], ['runway','LON'], ['gates','???'], ['unknown','PAR']]) {
    assert.equal(upgrade(s, kind, city).ok, false);
  }
  assert.deepEqual(s, before);
});

test('gates admit aircraft in order, runway accelerates only local service', () => {
  const s = createState(2);
  s.cash = 10_000_000;
  const { routeId } = act(s, { type: 'openRoute', a:'LON', b:'PAR' });
  for (let i = 0; i < CONFIG.airports.baseGates + 1; i++) act(s, { type: 'addPlane', routeId });
  const wait = s.planes[0].wait;
  updatePlanes(s, wait / 2);
  assert.equal(s.planes.at(-1).wait, wait);
  assert.ok(upgrade(s, 'gates').ok);
  assert.ok(upgrade(s, 'runway').ok);
  updatePlanes(s, wait / 2);
  assert.equal(s.stats.flights, CONFIG.airports.baseGates);
  assert.ok(s.planes.at(-1).wait < wait / 2);
});

test('lounge increases the service weight only for passengers arriving there', () => {
  const simulate = city => {
    const s = createState(2);
    const {routeId} = act(s,{type:'openRoute',a:'LON',b:'PAR'});
    act(s,{type:'addPlane',routeId});
    if (city) assert.ok(upgrade(s, 'lounge', city).ok);
    s.airports.LON.waiting.push({dest:'PAR',next:'PAR',n:10,day:0});
    updatePlanes(s,1); updatePlanes(s,2);
    return s.service.happy;
  };
  const base = simulate(null);
  assert.equal(simulate('LON'),base);
  assert.equal(simulate('PAR'),base*(1+CONFIG.airports.loungeService));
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
