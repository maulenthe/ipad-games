import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inspectSite } from '../src/sim/placement.js';
import { serialize, deserialize } from '../src/sim/save-format.js';

test('free placement spends once and rejects overlap, night, fog and insufficient gold', () => {
  const s = createState(15);
  const house = { type: 'place', building: 'house', x: 92, y: 86 };
  assert.ok(inspectSite(s, house.building, house.x, house.y).site);
  const added = applyAction(s, house);
  assert.ok(added.ok);
  assert.equal(s.slots[added.slot].x, 92);
  s.gold--;
  const before = serialize(s);
  for (const action of [house, {...house,x:0,y:0}, {...house,x:999,y:999},{...house,building:'barracks',x:-92}]) {
    assert.equal(applyAction(s, action).ok,false);
    assert.equal(serialize(s),before);
  }
  s.phase = 'night';
  assert.equal(applyAction(s, {...house,x:-90}).ok,false);
});

test('a freely placed wall joins every applicable road and is removed on demolition', () => {
  const s=createState(16);
  const anchor=s.slots.find(slot => slot.kind==='wall');
  const result=applyAction(s,{type:'place',building:'palisade',x:anchor.x,y:anchor.y});
  assert.ok(result.ok);
  assert.ok(s.paths.some(path => path.walls.some(w => w.slot===result.slot)));
  assert.ok(applyAction(s,{type:'demolish',slot:result.slot}).ok);
  assert.ok(s.paths.every(path => path.walls.every(w => w.slot!==result.slot)));
});

test('moving a barracks retains its troops, and demolition frees the slot', () => {
  const s=createState(17);
  s.gold=500;
  const result=applyAction(s,{type:'place',building:'barracks',x:95,y:88});
  assert.ok(result.ok);
  assert.ok(s.troops.length);
  const [first]=s.troops;
  const moved=applyAction(s,{type:'relocate',slot:result.slot,x:-94,y:89});
  assert.ok(moved.ok);
  assert.equal(first.home,result.slot);
  assert.equal(first.x,-94);
  assert.ok(applyAction(s,{type:'demolish',slot:result.slot}).ok);
  assert.equal(s.troops.length,0);
  assert.equal(applyAction(s,{type:'place',building:'house',x:-94,y:89}).slot,result.slot);
});

test('refit preserves the building and level while selecting the other path', () => {
  const s=createState(18);
  s.gold=500;
  const {slot}=applyAction(s,{type:'place',building:'archer',x:94,y:88});
  assert.ok(applyAction(s,{type:'upgrade',slot,path:'longbow'}).ok);
  const building=s.slots[slot].building;
  const other = building.path === 'ballista' ? 'longbow' : 'ballista';
  const result=applyAction(s,{type:'refit',slot,path:other});
  assert.ok(result.ok);
  assert.equal(s.slots[slot].building,building);
  assert.equal(building.level,2);
  assert.equal(building.path,other);
});

test('v7 migration preserves buildings, slot IDs and the running battle', () => {
  const s=createState(19);
  const slot=s.slots.find(slot => slot.kind==='build');
  assert.ok(applyAction(s,{type:'build',slot:slot.id,building:'house'}).ok);
  assert.ok(applyAction(s,{type:'startNight'}).ok);
  const old=structuredClone(s);
  old.saveVersion=7;
  for(const slot of old.slots) delete slot.free;
  assert.deepEqual(deserialize(serialize(old)),s);
});
