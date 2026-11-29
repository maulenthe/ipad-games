import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { seatsPerWeek } from '../src/sim/fleet.js';
import { createNewGame, createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { clockFactor, demandFactor, openingGoal } from '../src/sim/early-game.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { runDays } from './helpers.js';

test('free play introduces Berlin, London and Paris at a gentler pace', () => {
  const s = createNewGame('free', 5);
  assert.deepEqual(s.unlocked, CONFIG.earlyGame.cities);
  assert.equal(s.planes.length,1);
  assert.equal(s.planes[0].route,null);
  assert.equal(clockFactor(s), CONFIG.earlyGame.speedFactor);
  assert.equal(demandFactor(s), CONFIG.earlyGame.demandFactor);
  assert.equal(openingGoal(s),'route');
  const r=applyAction(s,{type:'openRoute',a:'BER',b:'LON'});
  assert.ok(r.ok);
  assert.equal(openingGoal(s),'assign');
  assert.ok(applyAction(s,{type:'addPlane',routeId:r.routeId,planeType:'turboprop'}).ok);
  assert.equal(openingGoal(s),'week');
  runDays(s,CONFIG.time.daysPerWeek);
  assert.equal(openingGoal(s),'checkRoute');
  runDays(s,CONFIG.time.daysPerWeek);
  assert.equal(openingGoal(s),'secondPlane');
  assert.deepEqual(s.unlocked, [...CONFIG.earlyGame.cities, 'AMS']);
  runDays(s, CONFIG.earlyGame.openingDays - 2 * CONFIG.time.daysPerWeek);
  assert.equal(s.unlocked.length, CONFIG.earlyGame.cities.length + 3);
  assert.equal(clockFactor(s),1);
  assert.equal(demandFactor(s),1);
  assert.equal(openingGoal(s),null);
  assert.ok(s.cash>0);
});

test('a first Paris–London route runs for six weeks with one or two turboprops', () => {
  for (const profile of ['lowCost', 'premium']) {
    for (const planes of [1, 2]) {
      const state = createNewGame('free', 17, profile);
      const route = applyAction(state, { type: 'openRoute', a: 'PAR', b: 'LON' });
      assert.ok(route.ok);
      for (let i = 0; i < planes; i++) {
        assert.ok(applyAction(state, { type: 'addPlane', routeId: route.routeId, planeType: 'turboprop' }).ok);
      }
      runDays(state, 6 * CONFIG.time.daysPerWeek);
      assert.equal(state.over, null);
      assert.ok(state.cash > 0);
      assert.ok(state.stats.delivered > 0);
      if (planes === 2) assert.ok(state.reputation >= CONFIG.reputation.start);
    }
  }
});

test('old save and scenario retain their own pace and airport schedule', () => {
  const old = createState(11);
  old.saveVersion = 9;
  delete old.quietStart;
  const restored = deserialize(serialize(old));
  assert.deepEqual(restored.unlocked,old.unlocked);
  assert.equal(clockFactor(restored),1);
  const scenario = createNewGame('scenario',13);
  assert.deepEqual(scenario.unlocked,CONFIG.scenario.cities);
  assert.equal(clockFactor(scenario),1);
  assert.equal(openingGoal(scenario),null);
});

test('two turboprops can cover a large first route and another served route lifts demand', () => {
  const state = createNewGame('free', 9, 'lowCost');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  for (let i = 0; i < 2; i++) assert.ok(applyAction(state, { type: 'addPlane', routeId, planeType: 'turboprop' }).ok);
  const measure = () => weeklyDemand(state, 'LON', 'PAR') + weeklyDemand(state, 'PAR', 'LON');
  const first = measure();
  const seats = seatsPerWeek(state.routes[0], state.planes.filter((plane) => plane.route === routeId), state);
  assert.ok(first > 0 && first <= seats);
  const second = applyAction(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  assert.ok(second.ok);
  assert.equal(measure(), first, 'an unserved route does not create traffic');
  assert.ok(applyAction(state, { type: 'addPlane', routeId: second.routeId, planeType: 'turboprop' }).ok);
  assert.ok(measure() > first);
});
