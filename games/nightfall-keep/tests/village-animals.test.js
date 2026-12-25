// NK-134: sheep graze beside the farms and go to the fold at night; hens peck at the house doors (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf, groundAt, distToPolyline } from '../src/sim/terrain.js';
import { THEME } from '../src/theme.js';
import { applyAction } from '../src/sim/actions.js';
import { sheep, sheepPose, foldShare, henHouse, henPose } from '../src/village-animals.js';
import { place } from './helpers.js';

const A = THEME.life.animals;
const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };
const farmOn = (s) => place(s, 'farm', { x: 200, y: -40 });

test('a farm keeps a flock on open ground beside its fields; each level adds a sheep', () => {
  const s = village();
  const farm = farmOn(s);
  assert.ok(farm);
  const T = terrainOf(s);
  let flock = sheep(s, T);
  assert.equal(flock.length, A.perFarm[0]);
  for (const sh of flock) {
    assert.ok(['meadow', 'hill'].includes(groundAt(T, sh.px, sh.py)), 'the pasture is open ground');
    for (const road of T.roads) assert.ok(distToPolyline(road.pts, sh.px, sh.py) > THEME.village.clearRoad, 'no sheep on a road');
  }
  Object.assign(farm.building, { level: 2, path: 'estate' }); // it grows with the keep
  flock = sheep(s, T);
  assert.equal(flock.length, A.perFarm[1], 'the bigger farm has one sheep more');
});

test('by day the sheep graze on the pasture, at night they lie in the lee of the farmhouse', () => {
  const s = village();
  const farm = farmOn(s);
  const flock = sheep(s, terrainOf(s));
  assert.ok(flock.length);
  for (let now = 0; now < 60; now += 7) {
    for (const sh of flock) {
      const day = sheepPose(sh, now, 0, false);
      assert.ok(Math.hypot(day.x - sh.px, day.y - sh.py) <= A.amp + 0.01, 'grazes near its spot');
      assert.ok(!day.lying && !day.moving);
      const night = sheepPose(sh, now, 1, true);
      assert.ok(night.lying);
      assert.ok(Math.hypot(night.x - farm.x, night.y - farm.y) <= A.fold + A.huddle + 0.01, 'sleeps beside the farmhouse');
    }
  }
});

test('a dusk that turns back turns the flock back (the pose follows the day–night blend only)', () => {
  const s = village();
  farmOn(s);
  const [sh] = sheep(s, terrainOf(s));
  const half = sheepPose(sh, 10, 0.6, true);
  assert.ok(half.moving, 'trots between pasture and fold');
  const again = sheepPose(sh, 10, 0.6, false);
  assert.equal(again.x, half.x);
  assert.equal(again.y, half.y);
  assert.equal(again.face, -half.face, 'faces the pasture on the way back');
  assert.equal(foldShare(sh, 0), 0);
  assert.equal(foldShare(sh, 1), 1);
  for (let k = 0; k < 1; k += 0.05) assert.ok(foldShare(sh, k + 0.05) >= foldShare(sh, k), 'moves one way while the night comes');
});

test('a burnt farm has no flock', () => {
  const s = village();
  const farm = farmOn(s);
  farm.building.ruined = true;
  assert.equal(sheep(s, terrainOf(s)).length, 0);
});

test('hens peck beside each house door by day and are in at night', () => {
  const s = village();
  const house = place(s, 'house', { x: -130, y: 70 });
  assert.ok(house);
  const hens = henHouse(s, terrainOf(s));
  const own = hens.filter(h => h.house === house.id);
  assert.ok(own.length >= 1 && own.length <= A.hens);
  for (const h of own) {
    assert.ok(Math.hypot(h.x - house.x, h.y - house.y) < A.henFront + A.henSide + 1, 'at the door');
    assert.equal(henPose(h, 5, 0).alpha, 1);
    assert.equal(henPose(h, 5, 1).alpha, 0);
  }
});
