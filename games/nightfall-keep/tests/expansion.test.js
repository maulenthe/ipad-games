// NK-002 expansion: conquest, road network, resource fields, barracks and troops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction, conquestBenefits, conquestInfo, conquestNight } from '../src/sim/actions.js';
import { buildCostOf, castleMaxHp, isFrontier } from '../src/sim/rules.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { runNight, solidBot, DT } from './helpers.js';
import { planNight } from '../src/sim/waves.js';
import { wallAhead } from '../src/sim/combat.js';
import { stepTroops } from '../src/sim/troops.js';

const heartSlot = (s) => s.slots.find((x) => x.kind === 'build' && x.regionId === 0 && !x.building);
const region = (s, key) => s.regions.find((g) => g.key === key);

/** Realm with a barracks (3 troops) and plenty of gold. */
function withTroops(seed = 1, campaign) {
  const s = createState(seed, undefined, campaign);
  s.gold = 1000;
  assert.ok(applyAction(s, { type: 'build', slot: heartSlot(s).id, building: 'barracks' }).ok);
  assert.equal(s.troops.length, CONFIG.troops.onBuild);
  return s;
}

test('map: two rings around the heart, every outer region has a parent one ring further in', () => {
  const s = createState(1);
  assert.equal(s.regions.length, 1 + 6 + 12);
  for (const g of s.regions) {
    if (g.ring === 0) continue;
    assert.equal(s.regions[g.parent].ring, g.ring - 1);
  }
});

test('conquest needs troops and gold, and only frontier regions', () => {
  const s = createState(1);
  const east = region(s, 'e1');
  const r = applyAction(s, { type: 'conquer', region: east.id });
  assert.equal(r.ok, false);
  assert.match(r.reason, /Truppen/);
  const far = region(s, 'e2');
  s.gold = 1000;
  applyAction(s, { type: 'build', slot: heartSlot(s).id, building: 'barracks' });
  assert.match(applyAction(s, { type: 'conquer', region: far.id }).reason, /angrenzende/);
  s.gold = 10;
  assert.match(applyAction(s, { type: 'conquer', region: east.id }).reason, /Gold/);
});

test('Kronland pays the extra inner-ring loot shown before conquest', () => {
  for (const [campaign, loot] of [['short', 60], ['citadel', 30], ['endless', 30]]) {
    const state = withTroops(1, campaign);
    const east = region(state, 'e1');
    const { cost, loot: preview } = conquestInfo(state, east);
    const gold = state.gold;
    const earned = state.stats.goldEarned;
    assert.equal(preview, loot, campaign);
    assert.ok(applyAction(state, { type: 'conquer', region: east.id }).ok);
    assert.equal(state.gold, gold - cost.gold + preview, campaign);
    assert.equal(state.stats.goldEarned, earned + preview, campaign);
  }
});

test('changing from masonry to castle construction covers the price difference', () => {
  for (const [level, minimum] of [[2, 23], [3, 63]]) {
    const state = withTroops(1, 'citadel');
    const quarry = region(state, 'e1');
    assert.ok(applyAction(state, { type: 'conquer', region: quarry.id }).ok);
    const slot = state.slots.find(({ regionId, feature }) => regionId === quarry.id && feature === 'quarry');
    assert.ok(applyAction(state, { type: 'build', slot: slot.id, building: 'mason' }).ok);
    for (let rank = 2; rank <= level; rank++) {
      assert.ok(applyAction(state, { type: 'upgrade', slot: slot.id, path: 'walls' }).ok);
    }
    const refit = { type: 'refit', slot: slot.id, path: 'keep' };
    state.gold = minimum - 1;
    assert.equal(applyAction(state, refit).ok, false);
    assert.equal(slot.building.path, 'walls');
    assert.equal(state.gold, minimum - 1);
    state.gold = minimum;
    assert.ok(applyAction(state, refit).ok);
    assert.equal(slot.building.path, 'keep');
    assert.equal(slot.building.level, level);
    assert.equal(state.gold, 0);
  }
});

test('conquest: pays gold and troops, brings loot, slots and new roads', () => {
  const s = withTroops();
  const east = region(s, 'e1');
  const cost = CONFIG.conquest.cost[1];
  const gold = s.gold;
  const troops = s.troops.length;
  const pathsBefore = s.paths.length;
  assert.ok(applyAction(s, { type: 'conquer', region: east.id }).ok);
  assert.equal(east.owned, true);
  assert.equal(s.gold, gold - cost.gold + CONFIG.conquest.loot[1]);
  assert.equal(s.troops.length, troops - cost.troops);
  // East no longer sends enemies; its outer neighbours do.
  assert.ok(!s.paths.some((p) => p.sourceId === east.id));
  const children = s.regions.filter((g) => g.parent === east.id);
  assert.ok(children.length > 0);
  for (const c of children) assert.ok(isFrontier(s, c) && s.paths.some((p) => p.sourceId === c.id));
  assert.equal(s.paths.length, pathsBefore - 1 + children.length);
  // Build slots of the region can now be used.
  const slot = s.slots.find((x) => x.regionId === east.id && x.kind === 'build');
  assert.ok(applyAction(s, { type: 'build', slot: slot.id, building: 'house' }).ok);
});

test('slots in unconquered regions cannot be built on', () => {
  const s = createState(1);
  s.gold = 1000;
  const slot = s.slots.find((x) => x.regionId !== 0 && x.kind === 'build');
  const r = applyAction(s, { type: 'build', slot: slot.id, building: 'house' });
  assert.equal(r.ok, false);
  assert.match(r.reason, /Erobere/);
});

test('roads through conquered land pass the old road slot: inner palisades still block', () => {
  const s = withTroops();
  const east = region(s, 'e1');
  applyAction(s, { type: 'conquer', region: east.id });
  const road = s.paths.find((p) => s.regions[p.sourceId].parent === east.id);
  assert.equal(road.walls.length, 2, 'outer and inner road slot');
  assert.ok(road.walls[0].d < road.walls[1].d);
  assert.equal(s.slots[road.walls[1].slot].regionId, 0);
});

test('conquest re-plans the coming night (wave preview stays truthful)', () => {
  const s = withTroops(4);
  applyAction(s, { type: 'conquer', region: region(s, 'e1').id });
  for (const a of s.wave.attacks) assert.ok(s.paths[a.pathId], 'planned road exists');
  const info = conquestInfo(s, region(s, 'e1'));
  assert.ok(info.reason);
});

test('larger realm: more enemies per group', () => {
  const a = createState(9);
  const b = withTroops(9);
  applyAction(b, { type: 'conquer', region: region(b, 'ne1').id });
  const n = CONFIG.nights.victoryNight;
  const count = (s) => { const w = planNight(s, n); return w.queue.length / w.attacks.length; };
  assert.ok(count(b) > count(a));
});

test('goldmine: mine only on the goldmine field and adds income', () => {
  const s = withTroops();
  const nw = region(s, 'nw1');
  applyAction(s, { type: 'conquer', region: nw.id });
  const field = s.slots.find((x) => x.regionId === nw.id && x.kind === 'feature');
  assert.equal(field.feature, 'goldmine');
  assert.equal(applyAction(s, { type: 'build', slot: field.id, building: 'lumber' }).ok, false);
  assert.ok(applyAction(s, { type: 'build', slot: field.id, building: 'mine' }).ok);
  const build = s.slots.find((x) => x.regionId === nw.id && x.kind === 'build');
  assert.equal(applyAction(s, { type: 'build', slot: build.id, building: 'mine' }).ok, false);
});

test('lumberjack halves palisade cost, mason adds palisade and castle LP', () => {
  const s = withTroops();
  s.troops.push(...s.troops.map((t) => ({ ...t, id: t.id + 100 })));
  const full = buildCostOf(s, 'palisade');
  applyAction(s, { type: 'conquer', region: region(s, 'e1').id });
  const forest = s.slots.find((x) => x.feature === 'forest' && s.regions[x.regionId].owned);
  applyAction(s, { type: 'build', slot: forest.id, building: 'lumber' });
  assert.equal(buildCostOf(s, 'palisade'), Math.ceil(full * CONFIG.buildings.lumber.wallCostFactor));
  applyAction(s, { type: 'conquer', region: region(s, 'w1').id });
  const quarry = s.slots.find((x) => x.feature === 'quarry' && s.regions[x.regionId].owned);
  const hp = s.castle.maxHp;
  applyAction(s, { type: 'build', slot: quarry.id, building: 'mason' });
  assert.equal(s.castle.maxHp, castleMaxHp(s));
  assert.ok(s.castle.maxHp > hp);
  const wall = s.slots.find((x) => x.kind === 'wall' && x.regionId === 0);
  applyAction(s, { type: 'build', slot: wall.id, building: 'palisade' });
  assert.equal(wall.building.maxHp, Math.round(CONFIG.buildings.palisade.hp * CONFIG.buildings.mason.wallHpFactor));
});

test('forest and quarry previews quote the exact benefits and future roads', () => {
  const s = withTroops();
  const east = region(s, 'e1');
  const west = region(s, 'w1');
  const forest = conquestBenefits(s, east);
  const quarry = conquestBenefits(s, west);
  assert.equal(forest.unlocksGate, true);
  assert.equal(quarry.unlocksGate, false);
  assert.ok(forest.palisadeCost[0] > forest.palisadeCost[1]);
  assert.ok(quarry.palisadeHp[0] < quarry.palisadeHp[1]);
  assert.ok(quarry.castleHp[0] < quarry.castleHp[1]);
  const next = conquestInfo(s, east).nextApproaches;
  assert.deepEqual(next, s.regions.filter((area) => area.parent === east.id).map((area) => area.name));
  assert.ok(applyAction(s, { type: 'conquer', region: east.id }).ok);
  const field = s.slots.find((slot) => slot.regionId === east.id && slot.kind === 'feature');
  assert.ok(applyAction(s, { type: 'build', slot: field.id, building: forest.building }).ok);
  assert.equal(buildCostOf(s, 'palisade'), forest.palisadeCost[1]);
  assert.equal(conquestBenefits(s, region(s, 'ese2')).unlocksGate, false);
});

test('taking a forest unlocks the lower-LP gate that blocks a road and supports nearby troops', () => {
  const s = withTroops();
  const wall = s.slots.find((slot) => slot.kind === 'wall' && slot.regionId === 0);
  const action = { type: 'build', slot: wall.id, building: 'gate' };
  assert.match(applyAction(s, action).reason, /Wald/);
  assert.ok(applyAction(s, { type: 'conquer', region: region(s, 'e1').id }).ok);
  assert.ok(applyAction(s, action).ok);
  assert.ok(wall.building.maxHp < CONFIG.buildings.palisade.hp);
  const road = s.paths.find((p) => p.walls.some((barrier) => barrier.slot === wall.id));
  assert.equal(wallAhead(s, road, 0).slot, wall.id);
  assert.deepEqual(deserialize(serialize(s)), s);
  const [troop] = s.troops;
  const enemy = { type: 'raider', id: 99, x: wall.x + 10, y: wall.y };
  s.enemies.push(enemy);
  const damage = () => {
    Object.assign(troop, { x: enemy.x, y: enemy.y, postX: enemy.x, postY: enemy.y, cd: 0 });
    let dealt;
    stepTroops(s, DT, (_state, _enemy, amount) => { dealt = amount; });
    return dealt;
  };
  assert.equal(damage(), CONFIG.troops.damage + CONFIG.buildings.gate.guardDamage);
  assert.ok(applyAction(s, { type: 'upgrade', slot: wall.id, path: 'watch' }).ok);
  assert.equal(damage(), CONFIG.troops.damage + CONFIG.upgrades.gate.watch[0].guardDamage);
  wall.building.ruined = true;
  assert.equal(damage(), CONFIG.troops.damage);
});

test('v12 losses retain the old palisade as their breach cause', () => {
  const state = createState(1);
  state.saveVersion = 12;
  state.phase = 'lost';
  state.result = { direction: 'Westfels', breach: 'Kronland' };
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.result.breachBuilding, 'palisade');
  assert.equal(loaded.result.breach, state.result.breach);
});

test('wood and stone strategies finish the short campaign without night actions', () => {
  for (const [key, resource] of [['e1', 'lumber'], ['w1', 'mason']]) {
    for (const seed of [3, 7, 13]) {
      const state = createState(seed, 'normal', 'short');
      const target = region(state, key);
      let acquiredResource = false;
      let builtGate = false;
      while (state.phase === 'day') {
        const { cost, reason } = conquestInfo(state, target);
        if (state.night >= 3 && !reason && state.gold >= cost.gold + CONFIG.buildings.lumber.cost) {
          applyAction(state, { type: 'conquer', region: target.id });
        }
        if (target.owned) {
          const field = state.slots.find((slot) => slot.regionId === target.id && slot.kind === 'feature');
          if (!field.building) {
            acquiredResource = applyAction(state, { type: 'build', slot: field.id, building: resource }).ok;
          }
          if (resource === 'lumber' && !builtGate) {
            const road = state.paths.find((path) => state.regions[path.sourceId].parent === target.id);
            builtGate = applyAction(state, { type: 'build', slot: road.walls[0].slot, building: 'gate' }).ok;
          }
        }
        solidBot.day(state);
        runNight(state);
      }
      const label = resource + ' · Seed ' + seed;
      assert.equal(state.phase, 'won', label);
      assert.ok(acquiredResource, label);
      assert.equal(builtGate, resource === 'lumber', label);
      assert.ok(state.time >= 20 * 60 && state.time <= 30 * 60, label);
    }
  }
});

test('barracks: trains one troop per morning up to its cap', () => {
  const s = createState(1);
  s.gold = 1000;
  const slot = heartSlot(s);
  applyAction(s, { type: 'build', slot: slot.id, building: 'barracks' });
  s.troops.length = 0;
  s.castle.hp = s.castle.maxHp = 1e9;
  for (let n = 1; n <= CONFIG.troops.capPerBarracks + 2; n++) {
    s.wave.queue = []; // quiet nights: only training counts here
    runNight(s);
    assert.equal(s.troops.length, Math.min(n * CONFIG.troops.perMorning, CONFIG.troops.capPerBarracks));
  }
});

test('troops take post at an attacked road and fight raiders there', () => {
  const s = withTroops(2);
  s.castle.hp = s.castle.maxHp = 1e9;
  applyAction(s, { type: 'startNight' });
  const roads = s.wave.attacks.map((a) => s.paths[a.pathId]);
  for (const t of s.troops) {
    const near = roads.some((p) => p.pts.some(() => true) && Math.hypot(t.postX - s.slots[p.walls[0].slot].x, t.postY - s.slots[p.walls[0].slot].y) < 120);
    assert.ok(near, 'post near the outer road slot of an attacked road');
  }
  let fought = false;
  let hurt = false;
  for (let i = 0; i < 40 / DT && s.phase === 'night'; i++) {
    step(s, DT);
    if (s.troops.some((t) => t.target != null)) fought = true;
    if (s.troops.some((t) => t.hp < t.maxHp) || s.troops.length < CONFIG.troops.onBuild) hurt = true;
  }
  assert.ok(fought);
  assert.ok(hurt, 'troops took damage in the fight');
});

test('wounded troops retreat and are not attacked any more', () => {
  const s = withTroops(2);
  applyAction(s, { type: 'startNight' });
  const t = s.troops[0];
  t.hp = t.maxHp * CONFIG.troops.retreatBelow - 1;
  step(s, DT);
  assert.equal(t.retreat, true);
  assert.equal(t.target, null);
});

test('save v2 (before expansion) migrates: buildings, gold and night stay', () => {
  const s = createState(5);
  applyAction(s, { type: 'build', slot: 0, building: 'house' });
  applyAction(s, { type: 'build', slot: 8, building: 'palisade' });
  // Build a v2-shaped save: heart-only regions, straight roads, no troops.
  const v2 = JSON.parse(serialize(s));
  v2.saveVersion = 2;
  v2.regions = v2.regions.filter((g) => g.ring <= 1);
  v2.slots = v2.slots.slice(0, 14).map((x) => ({ id: x.id, kind: x.kind, regionId: 'heart', x: x.x, y: x.y, building: x.building }));
  delete v2.troops;
  delete v2.stats.conquered;
  const m = deserialize(JSON.stringify(v2));
  assert.equal(m.slots[0].building.type, 'house');
  assert.equal(m.slots[8].building.type, 'palisade');
  assert.equal(m.gold, s.gold);
  assert.equal(m.regions.length, 19);
  assert.deepEqual(m.troops, []);
  runNight(m);
});


test('the conquest forecast leaves the realm untouched and matches the exact night after capture', () => {
  for (const seed of [1, 7, 19]) {
    const state = withTroops(seed, 'short');
    state.night = 4;
    state.wave = planNight(state, state.night);
    const east = region(state, 'e1');
    const before = serialize(state);
    const forecast = conquestNight(state, east.id);
    assert.equal(serialize(state), before);
    assert.ok(forecast.wave.attacks.some(({ pathId }) =>
      forecast.paths[pathId].sourceId !== east.id && state.regions[forecast.paths[pathId].sourceId].parent === east.id));

    assert.ok(applyAction(state, { type: 'conquer', region: east.id }).ok);
    assert.deepEqual(state.wave, forecast.wave);
    assert.deepEqual(state.paths, forecast.paths);
    assert.equal(state.rng, forecast.rng);
  }
});
