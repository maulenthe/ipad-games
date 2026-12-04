import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { intersection, planWallLine } from '../src/sim/wall-line.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('intersection detects crossing without extending either segment', () => {
  assert.deepEqual(intersection({x:-10,y:0},{x:10,y:0},{x:0,y:-5},{x:0,y:5}), {x:0,y:0});
  assert.equal(intersection({x:-10,y:0},{x:-5,y:0},{x:0,y:-5},{x:0,y:5}), null);
});

test('wall preview costs nothing; confirmation creates a saved road defence', () => {
  const s = createState(1, 'normal', 'short');
  const a = s.slots.find(slot => slot.kind === 'wall');
  const start = {x:a.x-a.uy*55,y:a.y+a.ux*55}, end = {x:a.x+a.uy*55,y:a.y-a.ux*55};
  const before = serialize(s), p = planWallLine(s,start,end);
  assert.ok(p.sites?.length, p.reason);
  assert.equal(serialize(s),before);
  const result = applyAction(s,{type:'buildWallLine',start,end});
  assert.ok(result.ok,result.reason);
  assert.equal(s.gold, JSON.parse(before).gold-p.cost);
  assert.ok(s.paths.some(path => path.walls.some(w => result.slots.includes(w.slot))));
  assert.deepEqual(deserialize(serialize(s)),s);
  const old = JSON.parse(before); old.saveVersion = 18;
  assert.equal(deserialize(JSON.stringify(old)).saveVersion, SAVE_VERSION);
});

test('invalid lines and a line without enough gold never change the match', () => {
  const s = createState(1, 'normal', 'short');
  const before = serialize(s);
  assert.equal(applyAction(s,{type:'buildWallLine',start:{x:0,y:0},end:{x:2,y:2}}).ok,false);
  assert.equal(serialize(s),before);
  assert.equal(applyAction(s,{type:'buildWallLine',start:{x:-140,y:0},end:{x:140,y:0}}).ok,false);
  assert.equal(serialize(s),before);
  const a = s.slots.find(slot => slot.kind === 'wall');
  const start = {x:a.x-a.uy*55,y:a.y+a.ux*55}, end = {x:a.x+a.uy*55,y:a.y-a.ux*55};
  s.gold = 0; const poor = serialize(s);
  assert.equal(applyAction(s,{type:'buildWallLine',start,end}).ok,false);
  assert.equal(serialize(s),poor);
});

test('a single line defends two crossed roads; demolishing a section removes the shared drawing', () => {
  const state = createState(1, 'normal', 'graupass');
  const result = applyAction(state, { type:'buildWallLine', start:{x:-180,y:-60}, end:{x:-30,y:90} });
  assert.ok(result.ok, result.reason);
  assert.equal(result.slots.length, 2);
  assert.equal(state.gold, 80);
  for (const id of result.slots) assert.ok(state.paths.some(path => path.walls.some(wall => wall.slot === id)));
  assert.ok(applyAction(state,{type:'demolish',slot:result.slots[0]}).ok);
  assert.equal(state.slots[result.slots[1]].wallLine, undefined);
});
