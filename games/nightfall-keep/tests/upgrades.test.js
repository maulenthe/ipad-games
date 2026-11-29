import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createState, step } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { morningIncome } from '../src/sim/day.js';
import { buildCostOf, buildingDef, rebuildCostOf, upgradeOptions } from '../src/sim/rules.js';
import { pointOnPath } from '../src/sim/map.js';
import { stepTroops, troopsMorning } from '../src/sim/troops.js';
import { DT, playGame, solidBot } from './helpers.js';

function realm() {
  const state = createState(42);
  state.gold = 1000;
  state.council.ranks.military = 2; // Test both building paths through the armoury.
  return state;
}

function act(state, action) {
  assert.deepEqual(applyAction(state, action), { ok: true });
}

function build(state, type) {
  const def = CONFIG.buildings[type];
  const slot = state.slots.find((s) => s.kind === def.slot && s.feature === def.feature && !s.building);
  state.regions[slot.regionId].owned = true;
  act(state, { type: 'build', slot: slot.id, building: type });
  return slot;
}

function upgrade(state, slot, path) {
  act(state, { type: 'upgrade', slot: slot.id, path });
  return buildingDef(slot.building.type, slot.building.level, path);
}

test('every available building has two paths that continue to level 3', () => {
  for (const type of Object.keys(CONFIG.buildings)) {
    for (const path of Object.keys(CONFIG.upgrades[type])) {
      const state = realm();
      const slot = build(state, type);
      const building = slot.building;
      const options = upgradeOptions(state, building);
      assert.equal(building.level, 1);
      assert.equal(options.length, 2);
      const gold = state.gold;
      const next = options.find((o) => o.path === path);
      upgrade(state, slot, path);
      assert.equal(state.gold, gold - next.cost);
      assert.equal(building.level, 2);
      assert.deepEqual(upgradeOptions(state, building).map((o) => o.path), [path]);
      upgrade(state, slot, path);
      assert.equal(building.level, 3);
      assert.equal(building.path, path);
      assert.deepEqual(upgradeOptions(state, building), []);
    }
  }
});

test('invalid upgrades leave the state untouched', () => {
  const state = realm();
  const slot = build(state, 'house');
  const action = { type: 'upgrade', slot: slot.id, path: 'market' };
  function rejected(overrides = {}) {
    const before = serialize(state);
    assert.equal(applyAction(state, { ...action, ...overrides }).ok, false);
    assert.equal(serialize(state), before);
  }
  rejected({ slot: 999 });
  rejected({ path: 'constructor' });
  state.regions[slot.regionId].owned = false;
  rejected();
  state.regions[slot.regionId].owned = true;
  state.phase = 'night';
  rejected();
  state.phase = 'day';
  slot.building.ruined = true;
  rejected();
  slot.building.ruined = false;
  state.gold = 0;
  rejected();
  state.gold = 1000;
  upgrade(state, slot, 'market');
  rejected({ path: 'guild' });
  upgrade(state, slot, 'market');
  rejected();
});

test('upgrade preserves damage proportion, and rebuilding and reloading preserve the path', () => {
  const state = realm();
  const slot = build(state, 'palisade');
  slot.building.hp = slot.building.maxHp / 2;
  const def = upgrade(state, slot, 'stone');
  assert.equal(slot.building.hp, def.hp / 2);
  assert.equal(slot.building.maxHp, def.hp);
  Object.assign(slot.building, { ruined: true, hp: 0 });
  const restored = deserialize(serialize(state));
  assert.deepEqual(restored, state);
  const cost = rebuildCostOf(restored, 'palisade', 2, 'stone');
  act(restored, { type: 'rebuild', slot: slot.id });
  assert.equal(restored.gold, state.gold - cost);
  assert.deepEqual(restored.slots[slot.id].building, { ...slot.building, ruined: false, hp: def.hp });
});

test('v3 loads intact buildings and ruins at level 1 even during a night', () => {
  const state = createState(42);
  state.gold = 1000;
  const wall = build(state, 'palisade');
  const house = build(state, 'house');
  Object.assign(wall.building, { ruined: true, hp: 0 });
  act(state, { type: 'startNight' });
  step(state, DT);
  const v3 = structuredClone(state);
  v3.saveVersion = 3;
  delete v3.council;
  for (const slot of [wall, house]) {
    delete v3.slots[slot.id].building.level;
    delete v3.slots[slot.id].building.path;
  }
  assert.deepEqual(deserialize(serialize(v3)), state);
});

test('income increases and only the strongest standing guild discounts upgrades', () => {
  const state = realm();
  const a = build(state, 'house');
  const b = build(state, 'house');
  const c = build(state, 'house');
  const baseIncome = morningIncome(state);
  const market = upgrade(state, a, 'market');
  assert.equal(morningIncome(state), baseIncome + market.income - CONFIG.buildings.house.income);
  upgrade(state, b, 'guild');
  const guild = upgrade(state, b, 'guild');
  const weaker = upgrade(state, c, 'guild');
  const listPrice = buildingDef('house', 3, 'market').cost;
  assert.equal(upgradeOptions(state, a.building)[0].cost, Math.ceil(listPrice * guild.upgradeFactor));
  b.building.ruined = true;
  assert.equal(upgradeOptions(state, a.building)[0].cost, Math.ceil(listPrice * weaker.upgradeFactor));
});

test('resource upgrades change income, wall costs and wall or castle LP', () => {
  const state = realm();
  const wall = build(state, 'palisade');
  const mine = build(state, 'mine');
  const mill = build(state, 'lumber');
  const beams = build(state, 'lumber');
  const mason = build(state, 'mason');
  const keep = build(state, 'mason');
  const income = morningIncome(state);
  const deep = upgrade(state, mine, 'deep');
  assert.equal(morningIncome(state), income + deep.income - CONFIG.buildings.mine.income);
  const saw = upgrade(state, mill, 'sawmill');
  assert.equal(buildCostOf(state, 'palisade'), Math.ceil(CONFIG.buildings.palisade.cost * saw.wallCostFactor));
  const support = upgrade(state, beams, 'beams');
  const walls = upgrade(state, mason, 'walls');
  const castle = upgrade(state, keep, 'keep');
  assert.equal(wall.building.maxHp, Math.round(CONFIG.buildings.palisade.hp * support.wallHpFactor * walls.wallHpFactor));
  assert.equal(state.castle.maxHp, Math.round(CONFIG.castle.hp * castle.castleHpFactor));
});

test('food supports extra recruits and the strongest standing pantry heals up to max LP', () => {
  const state = realm();
  build(state, 'barracks');
  build(state, 'barracks');
  const farm = build(state, 'farm');
  const estate = upgrade(state, farm, 'estate');
  const baseline = 2 * CONFIG.troops.capPerBarracks;
  for (let i = 0; i < 4; i++) troopsMorning(state);
  assert.equal(state.troops.length, baseline + estate.food);
  const pantry = build(state, 'farm');
  const other = build(state, 'farm');
  const healing = upgrade(state, pantry, 'pantry');
  upgrade(state, other, 'pantry');
  const t = state.troops[0];
  t.hp -= 10;
  stepTroops(state, 1, () => {});
  assert.equal(t.hp, t.maxHp - 10 + healing.heal);
  stepTroops(state, 10, () => {});
  assert.equal(t.hp, t.maxHp);
});

test('knights increase LP for existing and newly trained troops, and spears extend their reach', () => {
  const state = realm();
  const knights = build(state, 'barracks');
  const spears = build(state, 'barracks');
  const knight = upgrade(state, knights, 'knights');
  const spear = upgrade(state, spears, 'spears');
  assert.ok(state.troops.filter((t) => t.home === knights.id).every((t) => t.hp === knight.troopHp));
  state.troops.shift();
  troopsMorning(state);
  assert.equal(state.troops.at(-1).hp, knight.troopHp);
  const t = state.troops.find((t) => t.home === spears.id);
  state.troops = [t];
  state.enemies = [{ id: 100, type: 'raider', x: t.x + spear.troopReach, y: t.y }];
  let damage = 0;
  stepTroops(state, DT, (_, __, amount) => { damage += amount; });
  assert.equal(damage, spear.troopDamage);
  state.enemies[0].type = 'mountedTest';
  CONFIG.enemies.mountedTest = { mounted: true };
  try {
    t.cd = 0;
    stepTroops(state, DT, (_, __, amount) => { damage += amount; });
    assert.equal(damage, spear.troopDamage * (1 + spear.antiHeavy));
    state.council.specialty = 'military';
    t.cd = 0;
    stepTroops(state, DT, (_, __, amount) => {
      assert.equal(amount, (spear.troopDamage + CONFIG.council.effects.troopBonus) * spear.antiHeavy);
    });
  } finally {
    delete CONFIG.enemies.mountedTest;
  }
});

function enemy(state, path, d, hp = 100) {
  const point = pointOnPath(path, d, {});
  const e = { id: state.nextId++, type: 'raider', pathId: path.id, d, off: 0, ...point, hp, maxHp: hp, cd: 0, target: null, hit: 0 };
  state.enemies.push(e);
  return e;
}

function combat(state, slot) {
  act(state, { type: 'startNight' });
  state.wave.queue.length = 0;
  state.castle.cd = 100;
  return state.paths.find((p) => p.walls.some((wall) => wall.slot === slot.id)) ?? state.paths[0];
}

test('mage splash damages nearby enemies and fire burns after impact', () => {
  const state = realm();
  const slot = build(state, 'mage');
  const def = upgrade(state, slot, 'fire');
  const path = combat(state, slot);
  const { d } = path.walls[0];
  const a = enemy(state, path, d + 22);
  const b = enemy(state, path, d + 10);
  const far = enemy(state, path, d - 100);
  step(state, DT);
  assert.equal(a.hp, 100 - def.damage);
  assert.equal(b.hp, a.hp);
  assert.equal(far.hp, 100);
  slot.building.cd = 100;
  step(state, def.burnTime + DT);
  assert.equal(a.hp, 100 - def.damage - def.burn * def.burnTime);
  assert.equal(a.burnTime, 0);
});

test('frost slows movement only for the configured duration', () => {
  const state = realm();
  const slot = build(state, 'mage');
  const def = upgrade(state, slot, 'frost');
  const path = combat(state, slot);
  const a = enemy(state, path, path.walls[0].d + 22);
  step(state, DT);
  assert.equal(a.slowTime, def.slowTime);
  const before = a.d;
  step(state, DT);
  assert.ok(Math.abs(a.d - before - CONFIG.enemies.raider.speed * DT * (1 - def.slow)) < 1e-9);
  slot.building.cd = 100;
  step(state, def.slowTime);
  assert.equal(a.slowTime, 0);
});

test('ballista hits the closest follower on the same road', () => {
  const state = realm();
  const slot = build(state, 'archer');
  const def = upgrade(state, slot, 'ballista');
  const path = combat(state, slot);
  const d = path.walls[0].d + 50;
  const a = enemy(state, path, d);
  const b = enemy(state, path, d - 10);
  const c = enemy(state, path, d - 20);
  step(state, DT);
  slot.building.cd = 100;
  for (let i = 0; i < 10; i++) step(state, DT);
  assert.equal(a.hp, 100 - def.damage);
  assert.equal(b.hp, a.hp);
  assert.equal(c.hp, 100);
});

test('longbow fires at a target outside the base range', () => {
  const state = realm();
  const slot = build(state, 'archer');
  const def = upgrade(state, slot, 'longbow');
  const path = combat(state, slot);
  const a = enemy(state, path, path.walls[0].d - 70);
  const distance = Math.hypot(slot.x - a.x, slot.y - a.y);
  assert.ok(distance > CONFIG.buildings.archer.range && distance < def.range);
  step(state, DT);
  assert.equal(state.projectiles[0]?.targetId, a.id);
});

test('a spike wall damages enemies on contact when they strike, including the fatal blow', () => {
  const state = realm();
  const slot = build(state, 'palisade');
  const def = upgrade(state, slot, 'spikes');
  const path = combat(state, slot);
  slot.building.hp = 1;
  const d = path.walls.find((w) => w.slot === slot.id).d - CONFIG.enemies.raider.reach;
  const a = enemy(state, path, d, def.thorns);
  const b = enemy(state, path, d + 2);
  step(state, DT);
  assert.equal(slot.building.ruined, true);
  assert.ok(!state.enemies.includes(a));
  assert.ok(b.d > d + 2, "the next enemy moves after the wall falls");
});

test('upgrading towers competes with building new towers over the same seeds', () => {
  function playStrategy(withUpgrades) {
    let wins = 0;
    let upgrades = 0;
    let towers = 0;
    const bot = {
      day(state) {
        if (withUpgrades && state.council.ranks.military < 2 && state.council.points) {
          const node = CONFIG.council.branches.military.nodes[state.council.ranks.military];
          act(state, { type: 'decree', branch: 'military', id: node.id });
        }
        if (withUpgrades && state.night >= 3) {
          const slot = state.slots.find((s) => s.building?.type === 'archer' && !s.building.ruined && s.building.level < 3);
          if (slot && applyAction(state, { type: 'upgrade', slot: slot.id, path: 'longbow' }).ok) upgrades++;
        }
        solidBot.day(state);
      },
      night: solidBot.night,
    };
    for (let seed = 1; seed <= 20; seed++) {
      const state = createState(seed);
      if (playGame(state, bot).phase === 'won') wins++;
      towers += state.slots.filter((s) => s.building?.type === 'archer').length;
    }
    return { wins, upgrades, towers };
  }
  const upgraded = playStrategy(true);
  const newTowers = playStrategy(false);
  assert.ok(upgraded.upgrades >= 20, `${upgraded.upgrades} upgrades`);
  assert.ok(upgraded.wins >= 17, `${upgraded.wins} wins`);
  assert.ok(upgraded.wins >= newTowers.wins - 2, `${upgraded.wins} vs ${newTowers.wins} wins`);
  assert.ok(upgraded.towers < newTowers.towers, `${upgraded.towers} vs ${newTowers.towers} towers`);
});
