import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { runNight } from './helpers.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

function prepare(state) {
  const path = state.paths[state.wave.attacks[0].pathId];
  const front = state.slots[path.walls[0].slot];
  const { x, y, ux, uy } = front;
  const wall = applyAction(state, { type: 'buildWallLine', start: {x:x-uy*55,y:y+ux*55}, end: {x:x+uy*55,y:y-ux*55} });
  assert.ok(wall.ok, wall.reason);
  const sites = state.slots.filter(slot => slot.kind === 'build' && slot.regionId === 0)
    .sort((a,b) => Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  for (const site of sites.slice(0,3)) assert.ok(applyAction(state, {type:'build',slot:site.id,building:'archer'}).ok);
  return wall;
}

test('Graupass: passive loses, wall and three towers hold, morning report survives', () => {
  for (const difficulty of ['easy','normal']) for (const seed of [1,3,7]) {
    const passive = createState(seed,difficulty,'graupass');
    runNight(passive); assert.equal(passive.phase,'lost');
    const good = createState(seed,difficulty,'graupass');
    const wall = prepare(good);
    assert.deepEqual(deserialize(serialize(good)),good);
    runNight(good); assert.equal(good.phase,'won');
    assert.ok(good.report); assert.ok(good.stats.kills > 0);
    assert.ok(wall.slots.every(id => good.slots[id].building?.type === 'palisade'));
    assert.ok(good.time > 20 && good.time < 60, `short prototype: ${good.time}s`);
  }
});


test('the prototype grants a gate immediately without unlocking it on older maps', () => {
  const probe = createState(1, 'normal', 'graupass');
  const classic = createState(1, 'normal', 'short');
  for (const [state, expected] of [[probe, true], [classic, false]]) {
    const slot = state.slots.find(s => s.kind === 'wall');
    assert.equal(applyAction(state, {type:'build', slot:slot.id, building:'gate'}).ok, expected);
  }
});
