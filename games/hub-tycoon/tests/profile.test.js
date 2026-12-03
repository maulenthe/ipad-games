import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { createNewGame } from './funded.js';
import { fare } from '../src/sim/flights.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { act, DT, runDays } from './helpers.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('a low-cost airline trades ticket revenue for higher demand', () => {
  const cheap = createNewGame('free', 42, 'lowCost');
  const premium = createNewGame('free', 42, 'premium');
  assert.ok(fare(900, 'normal', cheap.profile) < fare(900, 'normal', premium.profile));
  assert.ok(weeklyDemand(cheap, 'BER', 'LON') > weeklyDemand(premium, 'BER', 'LON'));
  assert.equal(deserialize(serialize(premium)).profile, 'premium');
});

test('v12 saves preserve the neutral airline profile', () => {
  const save = createNewGame('network', 42, 'premium');
  save.saveVersion = 12;
  delete save.profile;
  const loaded = deserialize(serialize(save));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.profile, 'classic');
  assert.equal(loaded.mode, 'network');
});

test('the selected profile affects actual flight revenue and service credit', () => {
  const fly = (profile) => {
    const state = createState(4, 'free', false, profile);
    const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
    runDays(state, 2);
    act(state, { type: 'addPlane', routeId });
    const plane = state.planes[0];
    for (let i = 0; plane.mode !== 'air' && i < 500; i++) step(state, DT);
    assert.equal(plane.mode, 'air');
    const boarded = plane.load.reduce((sum, load) => sum + load.n, 0);
    assert.ok(boarded > 0);
    const happy = state.service.happy;
    const cash = state.cash;
    for (let i = 0; plane.mode === 'air' && i < 500; i++) step(state, DT);
    assert.notEqual(plane.mode, 'air');
    return { perPax: (state.cash - cash) / boarded, happyPerPax: (state.service.happy - happy) / boarded };
  };
  const cheap = fly('lowCost');
  const premium = fly('premium');
  assert.ok(premium.perPax > cheap.perPax);
  assert.ok(cheap.happyPerPax > premium.happyPerPax);
});
