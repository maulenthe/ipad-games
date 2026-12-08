// Day scout: a new enemy kind tonight is named with the building that answers it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { planNight, scoutNight } from '../src/sim/waves.js';
import { front, place } from './helpers.js';

function graupassNight(n) {
  const state = createState(1, 'normal', 'graupass');
  state.night = n;
  state.gold = 500;
  state.wave = planNight(state, n);
  return state;
}

test('night 3 on Graupass: wolves are new, raiders are not, and the fire trap answers the wolves', () => {
  const state = graupassNight(3);
  const scout = scoutNight(state);
  const wolf = scout.find(({ type }) => type === 'wolf');
  const raider = scout.find(({ type }) => type === 'raider');
  assert.ok(wolf.fresh && wolf.count > 0);
  assert.equal(raider.fresh, false);
  assert.equal(wolf.answer.building, 'fireTrap');
  assert.equal(wolf.ready, false);
  assert.ok(place(state, 'fireTrap', front(state.paths[state.wave.attacks[0].pathId])), 'a fire trap fits on the attacked road');
  assert.equal(scoutNight(state).find(({ type }) => type === 'wolf').ready, true);
});

test('night 1 names nothing as new, and kinds seen before stay known', () => {
  assert.ok(scoutNight(graupassNight(1)).every(({ fresh }) => !fresh));
  const fifth = scoutNight(graupassNight(5));
  assert.equal(fifth.find(({ type }) => type === 'wolf').fresh, false);
  assert.equal(fifth.find(({ type }) => type === 'ogre').fresh, true);
});

test('every ordinary enemy kind except the raider has an answer building and a plural name', () => {
  for (const [type, enemy] of Object.entries(CONFIG.enemies)) {
    assert.ok(enemy.plural, type);
    if (enemy.boss || type === 'raider') continue;
    assert.ok(CONFIG.buildings[enemy.answer?.building], type);
    assert.ok(enemy.answer.why.length > 10, type);
  }
});
