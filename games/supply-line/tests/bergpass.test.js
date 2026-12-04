import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap } from '../src/sim/map.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf } from '../src/sim/challenge.js';
import { playBot, PASSIVE, LAB_K, SOLID } from './helpers.js';

const ID = 'bergpass';
test('Bergpass follows Eisenkessel and opens after a victory', () => {
  assert.equal(CONFIG.campaign.order[5], ID);
  assert.equal(isMapUnlocked({}, {}, ID), false);
  assert.equal(isMapUnlocked({ eisenkessel: { normal: { win: true } } }, {}, ID), true);
  assert.ok(getMap(ID).pathLen > 70);
  assert.equal(getMap(ID).biome, 'mountain');
  assert.ok(challengeOf(createState(1, ID, 'normal', 'campaign')));
  assert.ok(CONFIG.maps[ID].campaign.learn[0].title);
  const state = createState(1, ID, 'normal', 'campaign');
  assert.ok(applyAction(state, { type: 'build', building: 'crossbow', col: 9, row: 5 }).ok);
  step(state, 1 / CONFIG.sim.tickRate);
  assert.equal(state.learned.pass, true);
});
test('Bergpass: passive loses; the active bot wins on normal and easy in 20–30 minutes', (t) => {
  const passive = playBot(PASSIVE, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  t.diagnostic(`Passiv: Welle ${passive.wave}, ${passive.lives} Leben`);
  for (const difficulty of ['normal', 'easy']) {
    const result = playBot(LAB_K, { mapId: ID, rules: 'campaign', spend: true, difficulty });
    assert.equal(result.phase, 'won', `${difficulty}: wave ${result.wave}, lives ${result.lives}`);
    if (difficulty === 'normal') assert.ok(result.lives <= 18, `difficulty: ${result.lives} lives`);
    assert.ok(result.time / 60 >= 20 && result.time / 60 <= 30, `${difficulty}: ${result.time / 60} min`);
    t.diagnostic(`${difficulty}: ${Math.round(result.time)} s, ${result.lives} Leben`);
  }
});

test('Bergpass: four-depot strategy wins; a weaker defence loses', () => {
  const omit = new Set(['depot,7,17', 'crossbow,5,17', 'crossbow,8,19', 'crossbow,7,19', 'crossbow,9,19']);
  const plan = LAB_K.filter((order) => !omit.has(order.slice(0, 3).join(',')));
  const result = playBot(plan, { mapId: ID, rules: 'campaign', spend: true });
  assert.equal(result.phase, 'won');
  assert.equal(result.challenge.broken, false);
  assert.ok(result.lives >= 15, `Sternziel: ${result.lives} Leben`);
  const weak = playBot(SOLID, { mapId: ID, rules: 'campaign', spend: true });
  assert.equal(weak.phase, 'lost');
});
