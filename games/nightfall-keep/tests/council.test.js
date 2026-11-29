import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { morningIncome } from '../src/sim/day.js';
import { buildCostOf } from '../src/sim/rules.js';
import { nightReward, rainRadius, rainCooldown } from '../src/sim/council.js';
import { serialize, deserialize } from '../src/sim/save-format.js';

const vote = (s, branch, id) => applyAction(s, {type:'decree', branch, id}).ok;

test('mixed decrees spend points once and only the final rank binds the realm', () => {
  const s = createState(1);
  assert.equal(vote(s, 'military', 'timber'), false);
  s.council.points = 10;
  assert.equal(vote(s, 'military', 'arsenal'), false);
  const cost = buildCostOf(s, 'palisade');
  assert.ok(vote(s, 'military', 'timber'));
  assert.ok(buildCostOf(s, 'palisade') < cost);
  assert.equal(vote(s, 'military', 'timber'), false);
  const base = morningIncome(s);
  assert.ok(vote(s, 'economy', 'taxes'));
  s.regions.find(r => r.ring === 1).owned = true;
  assert.ok(vote(s, 'economy', 'trade'));
  assert.equal(morningIncome(s), base + CONFIG.council.effects.taxes + CONFIG.council.effects.regionIncome);
  assert.ok(vote(s, 'military', 'arsenal'));
  assert.ok(vote(s, 'economy', 'mint'));
  const mine = s.slots.find(slot => slot.feature === 'mine') ?? s.slots[0];
  mine.building = {type:'mine', level:1, ruined:false};
  assert.equal(morningIncome(s), base + CONFIG.council.effects.taxes + CONFIG.council.effects.regionIncome
    + CONFIG.buildings.mine.income + CONFIG.council.effects.mineIncome);
  mine.building.ruined = true;
  assert.equal(morningIncome(s), base + CONFIG.council.effects.taxes + CONFIG.council.effects.regionIncome);
  assert.equal(vote(s, 'military', 'guard'), false);
  assert.ok(vote(s, 'magic', 'embers'));
  assert.equal(s.council.points, 2);
  assert.deepEqual(deserialize(serialize(s)).council, s.council);
});

test('royal ward competes with fire rain for the same cooldown', () => {
  const s = createState(2);
  s.council.points = 5;
  for (const id of ['embers','circle','ward']) assert.ok(vote(s, 'magic', id));
  assert.equal(rainRadius(s), CONFIG.abilities.fireRain.radius + CONFIG.council.effects.extraRadius);
  assert.equal(rainCooldown(s), CONFIG.abilities.fireRain.cooldown - CONFIG.council.effects.cooldownReduction);
  s.phase = 'night';
  assert.equal(applyAction(s, {type:'ward'}).ok, false);
  s.castle.hp -= 10;
  assert.ok(applyAction(s, {type:'ward'}).ok);
  assert.equal(s.castle.hp, s.castle.maxHp);
  assert.equal(applyAction(s, {type:'fireRain',x:0,y:0}).ok,false);
  assert.equal(vote(s, 'military','timber'),false);
});

test('old campaigns keep their nights and accumulated points on migration', () => {
  const s = createState(3);
  s.saveVersion = 4; s.night = 5; delete s.council;
  assert.equal(deserialize(serialize(s)).council.points, 4);
  s.phase = 'won';
  assert.equal(deserialize(serialize(s)).council.points, 5);
  assert.equal(nightReward(10), 3);
});
