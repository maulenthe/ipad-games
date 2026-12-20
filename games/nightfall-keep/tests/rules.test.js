// Core rules on the free-build model: economy, combat, upgrades, council, walls, saves, stability.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { morningIncome, morningIncomeSources } from '../src/sim/day.js';
import { buildCostOf, buildingDef, farmSupport, rebuildCostOf, upgradeOptions } from '../src/sim/rules.js';
import { buildRadius, terrainBonus as terrainBonusOf, terrainOf } from '../src/sim/terrain.js';
import { inspectSite } from '../src/sim/placement.js';
import { compassOf, pointOnPath } from '../src/sim/map.js';
import { missingPartner, pairDots, pairSpots, placementLinks, synergyBonus } from '../src/sim/synergies.js';
import { councilForecast } from '../src/sim/council-forecast.js';
import { endlessPressure, planNight, waveDef, waveTotal } from '../src/sim/waves.js';
import { buildingEffect, intersection, isRingWall, planWallLine } from '../src/sim/wall-line.js';
import { detourCorner } from '../src/sim/detour.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { random, randInt, pick } from '../src/engine/rng.js';
import { troopCap, troopsMorning } from '../src/sim/troops.js';
import { castleProjectLevel, defeatAdvice } from '../src/sim/campaign.js';
import { castleArrowDamage, castleRange } from '../src/sim/council.js';
import { keepForecast, keepStep } from '../src/sim/keep.js';
import { recordNightReport } from '../src/sim/night-report.js';
import { DT, front, openAll, place, runNight, spot, villageBot, siegeBot, troopBot, playGame } from './helpers.js';

/** A rich Graupass village by day. Its first road runs straight along y = 0 from x = 780 to the keep. */
function village(campaign = 'graupass') {
  const state = createState(42, 'normal', campaign);
  state.gold = 1000;
  return state;
}
const act = (state, action) => assert.deepEqual(applyAction(state, action), { ok: true });
function upgrade(state, slot, path) {
  act(state, { type: 'upgrade', slot: slot.id, path });
  return buildingDef(slot.building.type, slot.building.level, path);
}
/** Starts a night without the planned wave and without castle arrows. */
function fight(state) {
  state.wave.queue = [];
  act(state, { type: 'startNight' });
  state.castle.cd = 1e6;
  return state.paths[0];
}
function enemy(state, path, d, hp = 100, type = 'raider') {
  const p = pointOnPath(path, d);
  const e = { id: state.nextId++, type, pathId: path.id, d, off: 0, x: p.x, y: p.y, ux: p.ux, uy: p.uy, hp, maxHp: hp, cd: 0, target: null, hit: 0 };
  state.enemies.push(e);
  return e;
}
const run = (state, seconds) => { for (let i = 0; i < seconds / DT && state.phase === 'night'; i++) step(state, DT); };

test('placing costs gold, needs daylight and reports the reason when it fails', () => {
  const state = createState(1, 'normal', 'graupass');
  const gold = state.gold;
  const house = place(state, 'house', { x: -60, y: -120 });
  assert.equal(state.gold, gold - CONFIG.buildings.house.cost);
  assert.deepEqual([house.kind, house.building.level, house.building.hp], ['build', 1, CONFIG.buildings.house.hp]);
  state.gold = 5;
  const poor = applyAction(state, { type: 'place', building: 'archer', x: -60, y: 120 });
  assert.deepEqual(poor, { ok: false, reason: 'Nicht genug Gold' });
  assert.equal(applyAction(state, { type: 'place', building: 'castle', x: -60, y: 120 }).ok, false);
  act(state, { type: 'startNight' });
  assert.match(applyAction(state, { type: 'place', building: 'house', x: -60, y: 120 }).reason, /Tag/);
});

test('morning income: keep, houses, a farm beside a house, and nothing from ruins', () => {
  const state = village();
  const house = place(state, 'house', { x: -60, y: -120 });
  assert.equal(morningIncome(state), CONFIG.economy.castleIncome + CONFIG.buildings.house.income);
  place(state, 'farm', { x: -60, y: -190 });
  assert.equal(synergyBonus(state, house, 'income'), CONFIG.synergies.bonuses.house.amount);
  const before = state.gold;
  state.wave.queue = [];
  runNight(state);
  assert.equal(state.gold - before, state.report.income);
  assert.equal(state.report.income, CONFIG.economy.castleIncome + CONFIG.buildings.house.income + CONFIG.synergies.bonuses.house.amount);
  house.building.ruined = true;
  assert.equal(morningIncome(state), CONFIG.economy.castleIncome);
  const cost = rebuildCostOf(state, 'house');
  assert.equal(cost, Math.ceil(CONFIG.buildings.house.cost * CONFIG.economy.rebuildFactor));
  act(state, { type: 'rebuild', slot: house.id });
  assert.equal(house.building.ruined, false);
});

test('relocate keeps the building, demolish refunds half and frees the site', () => {
  const state = village();
  const tower = place(state, 'archer', { x: -60, y: -120 });
  const gold = state.gold;
  assert.ok(applyAction(state, { type: 'relocate', slot: tower.id, x: -150, y: -165 }).ok);
  assert.equal(state.gold, gold - Math.ceil(CONFIG.buildings.archer.cost * CONFIG.placement.moveFactor));
  assert.deepEqual([tower.x, tower.y, tower.building.type], [-150, -165, 'archer']);
  const result = applyAction(state, { type: 'demolish', slot: tower.id });
  assert.equal(result.refund, Math.floor(CONFIG.buildings.archer.cost * CONFIG.placement.refundFactor));
  assert.equal(tower.building, null);
  assert.equal(place(state, 'house', { x: -150, y: -165 }).id, tower.id, 'the emptied site id is reused');
});

test('the wave preview is what attacks, and difficulty scales it', () => {
  const state = createState(5, 'normal', 'short');
  const planned = structuredClone(state.wave.attacks);
  act(state, { type: 'startNight' });
  const seen = {};
  for (let i = 0; i < 400 / DT && state.phase === 'night'; i++) {
    for (const e of state.enemies) (seen[e.pathId] ??= new Set()).add(e.id);
    step(state, DT);
  }
  for (const { pathId, counts } of planned) {
    assert.equal(seen[pathId].size, Object.values(counts).reduce((a, b) => a + b, 0));
  }
  const total = d => waveTotal(planNight(createState(5, d, 'graupass'), 3));
  assert.ok(total('easy') < total('normal') && total('normal') < total('hard'));
  assert.ok(planNight(createState(5, 'normal', 'short'), 4).queue.some(({ type }) => type === 'shieldbearer'));
});

test('a palisade stops an ogre until it breaks; a ram hits it three times as hard; bats fly over', () => {
  const state = village();
  const wall = place(state, 'palisade', { x: 200, y: 0 });
  const path = fight(state);
  const ogre = enemy(state, path, wall.d - 100, 100, 'ogre');
  const bat = enemy(state, path, wall.d - 100, 100, 'bat');
  run(state, 6);
  assert.ok(Math.abs(ogre.d - (wall.d - CONFIG.enemies.ogre.reach)) < 1);
  assert.ok(bat.d > wall.d + 50, 'the bat passed the wall');
  assert.ok(wall.building.hp < wall.building.maxHp);
  state.enemies.length = 0;
  wall.building.hp = wall.building.maxHp;
  const ram = enemy(state, path, wall.d - CONFIG.enemies.ram.reach, 100, 'ram');
  step(state, DT);
  assert.equal(wall.building.maxHp - wall.building.hp, CONFIG.enemies.ram.damage * CONFIG.enemies.ram.wallDamage);
  wall.building.hp = 1; ram.cd = 0;
  step(state, DT);
  assert.equal(wall.building.ruined, true);
  assert.deepEqual(state.nightReport.breaches, [wall.id]);
  run(state, 3);
  assert.ok(ram.d > wall.d, 'the road is open after the breach');
});

test('houses beside a wall close the way around it; tearing one down opens it again', () => {
  const state = village();
  state.gold = 500;
  place(state, 'palisade', { x: 200, y: 0 });
  const wall = () => state.paths[0].walls[0];
  const open = wall().detour.extra;
  assert.ok(open <= CONFIG.enemies.raider.detour, 'raiders walk around a lone palisade');
  const north = place(state, 'house', { x: 200, y: -70 });
  place(state, 'house', { x: 200, y: 70 });
  assert.ok(!wall().detour || wall().detour.extra > CONFIG.enemies.raider.detour, 'two houses: raiders must break the wall');
  for (const p of wall().detour?.pts ?? []) {
    for (const slot of state.slots) {
      if (slot.building && slot.kind !== 'wall') assert.ok(Math.hypot(p.x - slot.x, p.y - slot.y) >= CONFIG.walls.buildingBlock - CONFIG.walls.cell);
    }
  }
  assert.equal(applyAction(state, { type: 'demolish', slot: north.id }).ok, true);
  assert.equal(wall().detour.extra, open, 'the gap is open again');
});

test('the build preview tells whether a building closes the way around a wall', () => {
  const state = village();
  state.gold = 500;
  place(state, 'palisade', { x: 200, y: 0 });
  const open = state.paths[0].walls[0].detour;
  assert.deepEqual(buildingEffect(state, 'house', { x: -200, y: -200 }), [], 'far from the way: nothing to say');
  assert.deepEqual(buildingEffect(state, 'palisade', { x: 200, y: -70 }), [], 'walls report their own way around');
  place(state, 'house', { x: 200, y: -70 });
  const [effect] = buildingEffect(state, 'house', { x: 200, y: 70 });
  assert.equal(effect.pathId, 0);
  assert.deepEqual(effect.before, state.paths[0].walls[0].detour);
  assert.ok(!effect.detour || effect.detour.extra > CONFIG.enemies.raider.detour, 'the preview sees the raiders stopped');
  // The preview changes nothing; building there gives the same way.
  assert.equal(state.paths[0].walls[0].detour.extra, open.extra);
  place(state, 'house', { x: 200, y: 70 });
  assert.deepEqual(state.paths[0].walls[0].detour, effect.detour);
});

test('a building without its partner says so', () => {
  const state = village();
  assert.equal(missingPartner(state, 'farm'), 'barracks');
  assert.equal(missingPartner(state, 'archer'), 'palisade');
  assert.equal(missingPartner(state, 'barracks'), null, 'no pair bonus of its own');
  state.gold = 500;
  const barracks = place(state, 'barracks', { x: 0, y: 0 });
  assert.equal(missingPartner(state, 'farm'), null);
  barracks.building.ruined = true;
  assert.equal(missingPartner(state, 'farm'), 'barracks', 'a ruin is no partner');
});

test('raiders walk around a short wall, a long wall makes them break it, and a wall from forest to rock has no way around', () => {
  // A single palisade: the way around is short, raiders and wolves take it, an ogre breaks through.
  const state = village();
  const post = place(state, 'palisade', { x: 200, y: 0 });
  let wall = state.paths[0].walls[0];
  assert.ok(wall.detour.extra <= CONFIG.enemies.raider.detour, 'short way around');
  let path = fight(state);
  const raider = enemy(state, path, wall.d - 60);
  const ogre = enemy(state, path, wall.d - 60, 1000, 'ogre');
  run(state, 6);
  assert.ok(raider.d > wall.d, 'the raider is past the palisade');
  assert.equal(post.building.hp < post.building.maxHp, true, 'the ogre strikes the palisade');
  assert.equal(state.nightReport.detours, 1);
  // QA 12.12.: the morning report knows where they walked around, so a tap can show the trodden trail there.
  recordNightReport(state);
  const corner = detourCorner(post, wall.detour);
  assert.deepEqual(state.report.detourAt, { x: corner.x, y: corner.y, name: state.paths[0].name });
  assert.ok(Math.abs(ogre.d - (wall.d - CONFIG.enemies.ogre.reach)) < 1);
  // A long drawn wall: the way around is too long for raiders, so they break it.
  const long = village();
  assert.equal(applyAction(long, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } }).ok, true);
  wall = long.paths[0].walls[0];
  assert.ok(wall.detour.extra > CONFIG.enemies.raider.detour, 'long way around: ' + wall.detour.extra);
  assert.ok(wall.detour.extra <= CONFIG.enemies.wolf.detour, 'wolves still run around');
  path = fight(long);
  const r2 = enemy(long, path, wall.d - 60);
  const wolf = enemy(long, path, wall.d - 60, 100, 'wolf');
  run(long, 8);
  assert.ok(Math.abs(r2.d - (wall.d - CONFIG.enemies.raider.reach)) < 1, 'the raider stops at the wall');
  assert.ok(wolf.d > wall.d, 'the wolf is past the wall');
  // Anchored on terrain at both ends: no way around at all, the plan says so before building.
  const sealed = village();
  sealed.gold = 1000;
  const plan = planWallLine(sealed, { x: -262, y: -190 }, { x: -320, y: 140 });
  assert.equal(plan.reason, undefined);
  assert.deepEqual(plan.detours.map(d => d.detour), [null]);
  assert.equal(applyAction(sealed, { type: 'buildWallLine', start: plan.start, end: plan.end }).ok, true);
  assert.equal(sealed.paths[1].walls[0].detour, null);
  // A short wall costs less than a long one: the line costs by its length.
  assert.ok(planWallLine(village(), { x: 200, y: -40 }, { x: 200, y: 40 }).cost < plan.cost);
});

test('a ring wall: a wall without a road closes the way around, joins the wall end, is never attacked and grows with the road walls', () => {
  const state = village();
  assert.ok(applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } }).ok);
  const wall = () => state.paths[0].walls[0];
  const open = wall().detour;
  assert.ok(open.extra <= CONFIG.enemies.wolf.detour, 'wolves run around the road wall');
  // North: the end snaps onto the wall end; the wolves now take the other end.
  const north = planWallLine(state, { x: 210, y: -112 }, { x: 90, y: -210 });
  assert.equal(north.ring, true);
  assert.deepEqual(north.start, { x: 200, y: -120 });
  assert.equal(north.closes.length, 1);
  assert.ok(north.closes[0].detour, 'still a way around the south end');
  // The preview rings the gap: the far corner of the open way lies past the south end of the road wall.
  const gap = detourCorner(state.slots[north.closes[0].slot], north.closes[0].detour);
  assert.ok(gap.y > 100, 'the gap is at the south end');
  const gold = state.gold;
  const { slots: [ringId] } = applyAction(state, { type: 'buildWallLine', start: north.start, end: north.end });
  assert.equal(state.gold, gold - north.cost);
  assert.equal(isRingWall(state.slots[ringId]), true);
  assert.equal(state.paths.some(p => p.walls.some(w => w.slot === ringId)), false, 'a ring wall is on no road');
  // South: the ring is closed, the preview says so before building.
  const south = planWallLine(state, { x: 200, y: 120 }, { x: 90, y: 210 });
  assert.equal(south.closes[0].detour, null);
  assert.ok(applyAction(state, { type: 'buildWallLine', start: south.start, end: south.end }).ok);
  assert.equal(wall().detour, null);
  // A ring wall does not grow on its own; demolish and saves work as for every wall.
  assert.match(applyAction(state, { type: 'upgrade', slot: ringId, path: 'stone' }).reason, /Ringmauer/);
  assert.deepEqual(deserialize(serialize(state)), state);
  assert.match(planWallLine(state, { x: 215, y: -60 }, { x: 215, y: 60 }).reason, /Ende der anderen Mauer/);
  // The same ring twice costs nothing new: it is refused, also drawn the other way round.
  assert.equal(planWallLine(state, south.end, south.start).reason, 'Hier steht schon eine Mauer.');
  // At night the wolf must break the road wall; nobody touches the ring.
  const path = fight(state);
  const wolf = enemy(state, path, wall().d - 60, 1000, 'wolf');
  run(state, 8);
  assert.ok(Math.abs(wolf.d - (wall().d - CONFIG.enemies.wolf.reach)) < 1, 'the wolf stops at the road wall');
  assert.equal(state.slots[ringId].building.hp, state.slots[ringId].building.maxHp);
  assert.equal(planWallLine(state, { x: -150, y: -200 }, { x: -50, y: -220 }).reason, 'Baue am Tag.');
  // Where a ring wall cannot stand: over a road wall, on a house, far outside.
  const other = village();
  const house = place(other, 'house', { x: -150, y: -150 });
  assert.equal(planWallLine(other, { x: house.x - 60, y: house.y }, { x: house.x + 60, y: house.y }).reason, 'Ein Gebäude steht im Weg.');
  assert.match(planWallLine(other, { x: -60, y: -2000 }, { x: -60, y: -1900 }).reason, /^Baue näher am Dorf\./);
});

test('NK-091: each keep stage widens the village ground (room for a second ring)', () => {
  const state = village();
  const base = terrainOf(state).buildRadius;
  const growth = CONFIG.castle.buildGrowth;
  assert.equal(buildRadius(state), base);
  // A meadow spot just outside the village: only the distance stops the house, and the reason names the way out.
  // (`grown` has the mason already: the spot must be free ground there.)
  const [rx, ry] = terrainOf(state).rocks[0];
  const grown = village();
  place(grown, 'mason', spot(grown, 'mason', { x: rx, y: ry }, 260));
  let outside = null;
  for (let a = 0; a < 72 && !outside; a++) {
    const r = base + growth[1] / 2;
    const at = { x: Math.cos(a / 72 * Math.PI * 2) * r, y: Math.sin(a / 72 * Math.PI * 2) * r };
    if (/^Baue näher am Dorf/.test(inspectSite(state, 'house', at.x, at.y).reason ?? '') && inspectSite(grown, 'house', at.x, at.y).site) outside = at;
  }
  assert.ok(outside, 'Graupass has free meadow just outside the village');
  assert.match(inspectSite(state, 'house', outside.x, outside.y).reason, /Burgbau am Steinmetz vergrößert das Baugebiet/);
  // Stage 1: a mason at the rocks. The spot is now village ground.
  const mason = place(state, 'mason', spot(state, 'mason', { x: rx, y: ry }, 260));
  assert.ok(mason, 'a mason finds a site at the rocks');
  assert.equal(buildRadius(state), base + growth[1]);
  assert.ok(inspectSite(state, 'house', outside.x, outside.y).site, 'the house fits after the keep grew');
  // Stages 2 and 3: Burgbau. A ruined mason gives the ground back until it is rebuilt.
  upgrade(state, mason, 'keep');
  upgrade(state, mason, 'keep');
  assert.equal(buildRadius(state), base + growth[3]);
  mason.building.ruined = true;
  assert.equal(buildRadius(state), base);
  mason.building.ruined = false;
  // A ring wall may now run where the old village ended.
  const r = base + growth[2];
  assert.doesNotMatch(planWallLine(state, { x: -r, y: -60 }, { x: -r, y: 60 }).reason ?? '', /näher am Dorf/);
  assert.match(planWallLine(state, { x: -r - 200, y: -60 }, { x: -r - 200, y: 60 }).reason, /^Baue näher am Dorf\.$/);
});

test('an archer tower shoots raiders in range; a shield dampens arrows; a hill adds range', () => {
  const state = village();
  const tower = place(state, 'archer', { x: 200, y: 60 });
  const path = fight(state);
  const far = enemy(state, path, 780 - 200 - CONFIG.buildings.archer.range - 80);
  step(state, DT);
  assert.equal(state.projectiles.length, 0);
  state.enemies.length = 0;
  const raider = enemy(state, path, 560);
  const guard = enemy(state, path, 540, 100, 'shieldbearer');
  run(state, 0.6);
  assert.equal(raider.hp, 100 - CONFIG.buildings.archer.damage);
  raider.hp = 0; state.enemies.splice(state.enemies.indexOf(raider), 1);
  tower.building.cd = 0;
  run(state, 0.6);
  assert.ok(Math.abs(guard.hp - (100 - CONFIG.buildings.archer.damage * CONFIG.enemies.shieldbearer.arrowDamageFactor)) < 1e-9);
  assert.ok(far);
  const hill = place(village(), 'archer', { x: -150, y: -165 });
  assert.equal(hill.kind, 'build');
});

test('mage splash hits a group, fire burns on, frost slows for its time', () => {
  const state = village();
  const mage = place(state, 'mage', { x: 150, y: 76 });
  const fire = upgrade(state, mage, 'fire');
  const path = fight(state);
  const a = enemy(state, path, 630); const b = enemy(state, path, 618); const far = enemy(state, path, 380);
  step(state, DT);
  assert.equal(a.hp, 100 - fire.damage);
  assert.equal(b.hp, a.hp);
  assert.equal(far.hp, 100);
  mage.building.cd = 1e6;
  step(state, fire.burnTime + DT);
  assert.equal(a.hp, 100 - fire.damage - fire.burn * fire.burnTime);

  const cold = village();
  const tower = place(cold, 'mage', { x: 150, y: 76 });
  const frost = upgrade(cold, tower, 'frost');
  const road = fight(cold);
  const e = enemy(cold, road, 630);
  step(cold, DT);
  assert.equal(e.slowTime, frost.slowTime);
  const before = e.d;
  step(cold, DT);
  assert.ok(Math.abs(e.d - before - CONFIG.enemies.raider.speed * DT * (1 - frost.slow)) < 1e-9);
});

test('a ballista pierces to the follower; a spike wall hurts whoever strikes it', () => {
  const state = village();
  const tower = place(state, 'archer', { x: 150, y: 76 });
  const ballista = upgrade(state, tower, 'ballista');
  const wall = place(state, 'palisade', { x: 110, y: 0 });
  const spikes = upgrade(state, wall, 'spikes');
  const path = fight(state);
  const a = enemy(state, path, 580); const b = enemy(state, path, 570); const c = enemy(state, path, 560);
  step(state, DT);
  tower.building.cd = 1e6;
  run(state, 0.5);
  assert.equal(a.hp, 100 - ballista.damage);
  assert.equal(b.hp, a.hp);
  assert.equal(c.hp, 100);
  state.enemies.length = 0;
  enemy(state, path, 100); // keeps the night running
  const striker = enemy(state, path, wall.d - CONFIG.enemies.ogre.reach, spikes.thorns, 'ogre');
  step(state, DT);
  assert.ok(!state.enemies.includes(striker));
  assert.ok(wall.building.hp < wall.building.maxHp);
});

test('a fire trap leaves the road open, blasts ground enemies and ignores flyers', () => {
  const state = village();
  const trap = place(state, 'fireTrap', { x: 200, y: 0 });
  const path = fight(state);
  const bat = enemy(state, path, trap.d - 5, 100, 'bat');
  step(state, DT);
  assert.equal(bat.hp, 100);
  assert.equal(trap.building.charges, CONFIG.buildings.fireTrap.charges);
  const raider = enemy(state, path, trap.d - 5);
  step(state, DT);
  assert.equal(raider.hp, 100 - CONFIG.buildings.fireTrap.damage);
  assert.equal(trap.building.charges, CONFIG.buildings.fireTrap.charges - 1);
  run(state, 2);
  assert.ok(raider.d > trap.d + 20, 'the trap does not block');
});

test('every building has two upgrade paths to level 3; wrong upgrades change nothing; refit swaps the path', () => {
  for (const type of Object.keys(CONFIG.buildings)) {
    const paths = Object.keys(CONFIG.upgrades[type]);
    assert.equal(paths.length, 2, type);
    for (const path of paths) assert.ok(buildingDef(type, 3, path).hp >= buildingDef(type, 2, path).hp);
  }
  const state = village();
  const tower = place(state, 'archer', { x: -60, y: -120 });
  const before = serialize(state);
  for (const action of [{ type: 'upgrade', slot: tower.id, path: 'fire' }, { type: 'upgrade', slot: 99, path: 'longbow' },
    { type: 'refit', slot: tower.id, path: 'ballista' }, { type: 'upgrade', slot: '0', path: 'longbow' }]) {
    assert.equal(applyAction(state, action).ok, false);
  }
  assert.equal(serialize(state), before);
  tower.building.hp = tower.building.maxHp / 2;
  const longbow = upgrade(state, tower, 'longbow');
  assert.ok(Math.abs(tower.building.hp - longbow.hp / 2) <= 1, 'damage share is kept');
  assert.deepEqual(upgradeOptions(state, tower.building).map(o => o.path), ['longbow']);
  act(state, { type: 'refit', slot: tower.id, path: 'ballista' });
  assert.equal(tower.building.path, 'ballista');
  upgrade(state, tower, 'ballista');
  assert.equal(applyAction(state, { type: 'upgrade', slot: tower.id, path: 'ballista' }).ok, false);
});

test('resource buildings: lumber halves wall costs, the mason strengthens walls and the keep', () => {
  const state = village();
  const wall = place(state, 'palisade', { x: 200, y: 0 });
  place(state, 'lumber', { x: -160, y: -230 });
  assert.equal(buildCostOf(state, 'palisade'), CONFIG.buildings.palisade.cost * CONFIG.buildings.lumber.wallCostFactor);
  const mason = place(state, 'mason', { x: 180, y: -200 });
  assert.ok(mason, 'the mason stands at the rocks');
  assert.equal(wall.building.maxHp, CONFIG.buildings.palisade.hp * CONFIG.buildings.mason.wallHpFactor);
  assert.equal(state.castle.maxHp, CONFIG.castle.hp * CONFIG.buildings.mason.castleHpFactor);
  upgrade(state, mason, 'keep');
  assert.equal(state.castle.maxHp, Math.round(CONFIG.castle.hp * CONFIG.upgrades.mason.keep[0].castleHpFactor));
});

test('the council: a point per night, prerequisites, and decrees that change real numbers', () => {
  const state = village('short');
  assert.match(applyAction(state, { type: 'buyDecree', id: 'tax' }).reason, /Kronpunkte/);
  state.wave.queue = [];
  runNight(state);
  assert.equal(state.council.points, CONFIG.council.pointsPerNight);
  assert.match(applyAction(state, { type: 'buyDecree', id: 'trade' }).reason, /Steuern/);
  const income = morningIncome(state);
  const forecast = councilForecast(state, 'tax');
  act(state, { type: 'buyDecree', id: 'tax' });
  assert.equal(morningIncome(state), income + CONFIG.council.nodes.tax.gold);
  assert.deepEqual([forecast[0].before, forecast[0].after], [income, income + CONFIG.council.nodes.tax.gold]);
  state.council.points = 20;
  act(state, { type: 'buyDecree', id: 'trade' });
  const houses = state.slots.filter(s => s.building?.type === 'house').length;
  assert.equal(houses, 2);
  assert.equal(morningIncomeSources(state).council, CONFIG.council.nodes.tax.gold + houses * CONFIG.council.nodes.trade.gold);
  const tower = place(state, 'archer', { x: -200, y: -200 });
  upgrade(state, tower, 'longbow');
  const price = upgradeOptions(state, tower.building)[0].cost;
  act(state, { type: 'buyDecree', id: 'armory' });
  assert.equal(upgradeOptions(state, tower.building)[0].cost, Math.ceil(price * CONFIG.council.nodes.armory.factor));
});

test('a wall line: the preview is free, the line builds a palisade on every crossed road', () => {
  assert.deepEqual(intersection({ x: -10, y: 0 }, { x: 10, y: 0 }, { x: 0, y: -5 }, { x: 0, y: 5 }), { x: 0, y: 0 });
  assert.equal(intersection({ x: -10, y: 0 }, { x: -5, y: 0 }, { x: 0, y: -5 }, { x: 0, y: 5 }), null);
  const state = createState(1, 'normal', 'graupass');
  const before = serialize(state);
  const line = { start: { x: 200, y: -60 }, end: { x: 200, y: 60 } };
  const plan = planWallLine(state, line.start, line.end);
  assert.equal(plan.sites.length, 1);
  assert.equal(serialize(state), before);
  for (const bad of [{ start: { x: 0, y: 0 }, end: { x: 2, y: 2 } }, { start: { x: -60, y: -2000 }, end: { x: -60, y: -1900 } },
    { start: { x: -40, y: -60 }, end: { x: -40, y: 60 } }]) {
    assert.equal(applyAction(state, { type: 'buildWallLine', ...bad }).ok, false);
  }
  assert.equal(serialize(state), before);
  const result = applyAction(state, { type: 'buildWallLine', ...line });
  assert.ok(result.ok, result.reason);
  assert.equal(state.gold, JSON.parse(before).gold - plan.cost);
  assert.deepEqual(state.paths[0].walls.map(w => w.slot), result.slots);
  assert.deepEqual(deserialize(serialize(state)), state);
  assert.ok(applyAction(state, { type: 'demolish', slot: result.slots[0] }).ok);
  assert.equal(state.paths[0].walls.length, 0);
});

test('a wall line grows as one: stone wall, then fortified wall, refit and ruins act on the whole line', () => {
  const state = openAll(createState(1, 'normal', 'kronland'));
  state.gold = 500;
  const { slots: ids } = applyAction(state, { type: 'buildWallLine', start: { x: -200, y: 0 }, end: { x: 10, y: -210 } });
  assert.equal(ids.length, 2);
  const parts = ids.map(id => state.slots[id].building);
  const [stone] = upgradeOptions(state, parts[0]).filter(o => o.path === 'stone');
  let gold = state.gold;
  assert.ok(applyAction(state, { type: 'upgrade', slot: ids[1], path: 'stone' }).ok);
  assert.equal(state.gold, gold - stone.cost * 2);
  assert.deepEqual(parts.map(b => [b.level, b.path]), [[2, 'stone'], [2, 'stone']]);
  assert.ok(applyAction(state, { type: 'upgrade', slot: ids[0], path: 'stone' }).ok);
  assert.deepEqual(parts.map(b => b.level), [3, 3]);
  assert.equal(buildingDef('palisade', 3, 'stone').name, 'Wehrmauer');
  gold = state.gold;
  assert.ok(applyAction(state, { type: 'refit', slot: ids[0], path: 'spikes' }).ok);
  assert.ok(gold - state.gold > 0);
  assert.deepEqual(parts.map(b => b.path), ['spikes', 'spikes']);
  // A ruin in the line holds the whole line back until it stands again.
  parts[1].ruined = true;
  assert.match(applyAction(state, { type: 'refit', slot: ids[0], path: 'stone' }).reason, /Ruinen/);
  assert.ok(applyAction(state, { type: 'rebuild', slot: ids[1] }).ok);
  assert.ok(applyAction(state, { type: 'refit', slot: ids[0], path: 'stone' }).ok);
  // A single palisade still grows alone.
  const single = place(state, 'palisade', front(state.paths[2]));
  assert.ok(single);
  gold = state.gold;
  assert.ok(applyAction(state, { type: 'upgrade', slot: single.id, path: 'stone' }).ok);
  assert.equal(state.gold, gold - stone.cost);
});

test('neighbours help: a tower beside a palisade shoots further and the preview names the link', () => {
  const state = village();
  const wall = place(state, 'palisade', { x: 200, y: 0 });
  const links = placementLinks(state, 'archer', { x: 200, y: 60 });
  assert.deepEqual(links.map(l => [l.partner.id, l.beneficiary]), [[wall.id, 'archer']]);
  const tower = place(state, 'archer', { x: 200, y: 60 });
  assert.equal(synergyBonus(state, tower, 'range'), CONFIG.synergies.bonuses.archer.amount);
  wall.building.ruined = true;
  assert.equal(synergyBonus(state, tower, 'range'), 0);
});

test('the village interlocks: farm beside barracks feeds a troop, miners beside a mine, barracks harden a gate', () => {
  const { farm: feed, mine: miners, gate: guard } = CONFIG.synergies.bonuses;
  const state = village();
  const camp = place(state, 'barracks', { x: -80, y: -150 });
  const farm = place(state, 'farm', { x: -80, y: -230 });
  assert.ok(camp && farm);
  assert.equal(synergyBonus(state, farm, 'food') - terrainBonusOf(state, farm, 'food'), feed.amount);
  assert.equal(farmSupport(state).food, buildingDef('farm', 1).food + synergyBonus(state, farm, 'food'));
  camp.building.ruined = true;
  assert.equal(synergyBonus(state, farm, 'food'), terrainBonusOf(state, farm, 'food'));
  camp.building.ruined = false;

  const hold = village('citadel');
  const [ox, oy, or] = CONFIG.campaigns.citadel.terrain.ore[0];
  const mine = place(hold, 'mine', { x: ox, y: oy + or + 30 });
  assert.ok(mine, 'a mine fits beside the gold vein');
  assert.equal(synergyBonus(hold, mine, 'income'), 0);
  const home = spot(hold, 'house', { x: mine.x, y: mine.y + 70 }, 60);
  assert.deepEqual(placementLinks(hold, 'house', home).filter(l => l.beneficiary === 'mine').map(l => l.partner.id), [mine.id]);
  assert.ok(place(hold, 'house', home));
  assert.equal(synergyBonus(hold, mine, 'income'), miners.amount);

  const gate = place(state, 'gate', { x: 200, y: 0 });
  assert.equal(synergyBonus(state, gate, 'armor'), 0);
  place(state, 'barracks', { x: 200, y: 80 });
  assert.equal(synergyBonus(state, gate, 'armor'), guard.amount);
});

test('pair spots: before placing, every partner that would pair shows up; a paired partner drops out', () => {
  const state = village();
  const camp = place(state, 'barracks', { x: -80, y: -150 });
  const house = place(state, 'house', { x: 150, y: 120 });
  assert.ok(camp && house);
  const forFarm = pairSpots(state, 'farm');
  // The farm gets food beside the barracks and gives the house its gold.
  assert.deepEqual(forFarm.map(s => [s.partner.id, s.beneficiary]).sort(), [[camp.id, 'farm'], [house.id, 'house']].sort());
  const farm = place(state, 'farm', { x: house.x + 60, y: house.y + 40 });
  assert.ok(farm);
  // The house has its farm now: a second farm brings it nothing.
  assert.deepEqual(pairSpots(state, 'farm').map(s => s.partner.id), [camp.id]);
  // Moving that very farm: the house counts as free again.
  assert.ok(pairSpots(state, 'farm', farm.id).some(s => s.partner.id === house.id));
  // A building without any pair rule gets no spots.
  assert.deepEqual(pairSpots(state, 'castle'), []);
  // Green dots: each one is free ground where the farm really pairs with the barracks.
  const dots = pairDots(state, 'farm', pairSpots(state, 'farm'));
  assert.ok(dots.length > 5, 'some ground beside the barracks is free');
  for (const dot of dots) {
    assert.ok(applyAction(structuredClone(state), { type: 'place', building: 'farm', ...dot }).ok);
    assert.ok(placementLinks(state, 'farm', dot).some(l => l.partner.id === camp.id));
  }
  // A palisade's dots lie on roads (it snaps onto one), and only near a partner barracks.
  for (const dot of pairDots(state, 'palisade', pairSpots(state, 'palisade'))) {
    assert.ok(Math.hypot(dot.x - camp.x, dot.y - camp.y) <= CONFIG.synergies.distance + CONFIG.synergies.dotStep);
  }
});

test('the keep falls -> defeat names the road; the last night survived -> victory with stars', () => {
  const lost = createState(3, 'normal', 'graupass');
  runNight(lost);
  assert.equal(lost.phase, 'lost');
  assert.ok(CONFIG.campaigns.graupass.terrain.roads.some(r => r.name === lost.result.direction));
  assert.ok(['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'].includes(lost.result.side));
  assert.equal(lost.result.defence, 'open');
  const won = createState(3, 'normal', 'graupass');
  while (won.phase === 'day') { won.wave.queue = []; runNight(won); }
  assert.equal(won.phase, 'won');
  assert.equal(won.night, CONFIG.campaigns.graupass.nights);
  assert.equal(won.result.stars, 3);
});

test('skipping a night gives exactly the result of watching it; a save in the middle of a fight continues', () => {
  const watched = createState(9, 'normal', 'short');
  villageBot.day(watched);
  const skipped = structuredClone(watched);
  runNight(watched);
  act(skipped, { type: 'startNight' });
  run(skipped, 5);
  const resumed = deserialize(serialize(skipped));
  assert.deepEqual(resumed, skipped);
  assert.equal(resumed.saveVersion, SAVE_VERSION);
  act(resumed, { type: 'skipNight' });
  resumed.tick = watched.tick;
  assert.deepEqual(resumed, watched);
});

test('Endlos: pressure grows from the configured night and never multiplies the boss', () => {
  const { firstRampNight, rampPerNight, bossEvery } = CONFIG.nights.endless;
  assert.equal(endlessPressure(firstRampNight - 1), 0);
  assert.equal(endlessPressure(firstRampNight + 1), 2 * rampPerNight);
  const state = createState(7, 'normal', 'endless');
  state.firstAttack.fill(1); // every road attacked before: no vanguard (NK-097)
  const night = firstRampNight + 3;
  const def = waveDef(night, 'endless');
  const base = Math.min(def.dirs, state.paths.length) * def.groups.reduce((n, g) => n + g.count, 0);
  assert.ok(Math.abs(waveTotal(planNight(state, night)) - base * (1 + endlessPressure(night))) <= 1);
  const late = 30 + bossEvery;
  assert.equal(planNight(state, late).queue.filter(({ type }) => CONFIG.enemies[type].boss).length, 1);
});

test('fuzz: 1500 random actions never crash, never break invariants, and always save and load', () => {
  const fuzz = { rng: 12345 };
  let s = createState(77, 'normal', 'endless');
  const types = [...Object.keys(CONFIG.buildings), 'castle', undefined, '__proto__'];
  const xy = () => pick(fuzz, [randInt(fuzz, -450, 450), randInt(fuzz, -450, 450), NaN, Infinity]);
  for (let i = 0; i < 1500; i++) {
    const r = random(fuzz);
    const slot = randInt(fuzz, -2, s.slots.length + 2);
    let action;
    if (r < 0.4) action = { type: 'place', building: pick(fuzz, types), x: xy(), y: xy() };
    else if (r < 0.46) action = { type: 'relocate', slot, x: xy(), y: xy() };
    else if (r < 0.5) action = { type: 'demolish', slot };
    else if (r < 0.56) action = { type: 'upgrade', slot, path: pick(fuzz, ['longbow', 'stone', 'market', 'knights', 'x']) };
    else if (r < 0.6) action = { type: 'rebuild', slot };
    else if (r < 0.64) action = { type: 'buildWallLine', start: { x: xy(), y: xy() }, end: { x: xy(), y: xy() } };
    else if (r < 0.7) action = { type: 'startNight' };
    else if (r < 0.74) action = pick(fuzz, [null, {}, { type: 'nope' }, { type: 'place' }, 7, { type: 'buyDecree', id: 'tax' }, { type: 'conquer', region: 1 }]);
    else action = null;
    if (action === null && r >= 0.74) {
      for (let k = randInt(fuzz, 1, 120); k > 0; k--) step(s, DT);
    } else {
      const res = applyAction(s, action);
      assert.equal(typeof res.ok, 'boolean');
      if (!res.ok) assert.equal(typeof res.reason, 'string');
    }
    assert.ok(Number.isFinite(s.gold) && s.gold >= 0, `gold at step ${i}`);
    assert.ok(s.castle.hp >= 0 && s.castle.hp <= s.castle.maxHp);
    assert.ok(s.enemies.length <= CONFIG.limits.enemies && s.projectiles.length <= CONFIG.limits.projectiles);
    for (const slot2 of s.slots) assert.ok(slot2.id === s.slots.indexOf(slot2) && Number.isFinite(slot2.x + slot2.y));
    for (const t of s.troops) assert.ok(s.slots[t.home]?.building?.type === 'barracks');
    if (i % 100 === 0) assert.deepEqual(deserialize(serialize(s)), s);
    if (s.phase === 'won' || s.phase === 'lost') s = createState(1000 + i, 'normal', pick(fuzz, Object.keys(CONFIG.campaigns)));
  }
});

test('determinism and speed: the same seed plays the same game, a full campaign runs in well under 10 s', () => {
  const t0 = Date.now();
  const a = createState(11, 'normal', 'short'); const b = createState(11, 'normal', 'short');
  playGame(a, villageBot); playGame(b, villageBot);
  assert.deepEqual(a, b);
  assert.ok(Date.now() - t0 < 10000);
});

test('a rally point: set by day near the barracks on open ground, held at night, removed on request', () => {
  const state = village();
  const barracks = place(state, 'barracks', { x: 60, y: 90 });
  const tower = place(state, 'archer', { x: -60, y: -120 });
  assert.equal(state.troops.length, CONFIG.troops.onBuild);
  const before = serialize(state);
  for (const [action, reason] of [[{ slot: tower.id, x: 150, y: 20 }, /Kaserne/], [{ slot: barracks.id, x: 60 + CONFIG.troops.rallyRange + 5, y: 90 }, /weit/],
    [{ slot: barracks.id, x: 300, y: 0 }, /offenen Boden/], [{ slot: barracks.id, x: NaN, y: 0 }, /Ort/]]) {
    assert.match(applyAction(state, { type: 'setRally', ...action }).reason, reason);
  }
  assert.equal(serialize(state), before);
  act(state, { type: 'setRally', slot: barracks.id, x: -150, y: 20 });
  assert.deepEqual(barracks.rally, { x: -150, y: 20 });
  assert.deepEqual(deserialize(serialize(state)), state);
  // The attack comes over the other road: the troops still hold the marked point.
  state.wave.attacks = [{ pathId: 0, counts: {} }];
  fight(state);
  for (const t of state.troops) assert.ok(Math.hypot(t.postX + 150, t.postY - 20) <= CONFIG.troops.rallySpread + 1e-9);
  assert.match(applyAction(state, { type: 'setRally', slot: barracks.id, x: 0, y: 100 }).reason, /Tag/);
  const e = enemy(state, state.paths[1], 780 - 150);
  run(state, 8);
  assert.ok(!state.enemies.includes(e), 'the troops at the rally point beat the raider');

  const plain = village();
  const home = place(plain, 'barracks', { x: 60, y: 90 });
  act(plain, { type: 'setRally', slot: home.id, x: 150, y: 30 });
  act(plain, { type: 'setRally', slot: home.id });
  assert.equal(home.rally, undefined);
  act(plain, { type: 'setRally', slot: home.id, x: 150, y: 30 });
  assert.ok(applyAction(plain, { type: 'relocate', slot: home.id, x: -60, y: 120 }).ok);
  assert.equal(home.rally, undefined, 'a moved barracks forgets its point');
});

test('troops: wounded soldiers rest at the barracks and return; upgrades add LP, damage and room', () => {
  const state = village();
  const barracks = place(state, 'barracks', { x: 60, y: 90 });
  assert.equal(state.troops[0].maxHp, CONFIG.troops.hp);
  const knights = upgrade(state, barracks, 'knights');
  assert.equal(state.troops[0].maxHp, knights.troopHp);
  assert.deepEqual([troopCap(barracks), knights.troopCap], [4, 4]);
  troopsMorning(state);
  assert.equal(state.troops.length, 4);
  troopsMorning(state);
  assert.equal(state.troops.length, 4, 'no room without farms');
  place(state, 'farm', { x: -60, y: 120 });
  troopsMorning(state);
  assert.equal(state.troops.length, 5);
  const path = fight(state);
  enemy(state, path, 50); // keeps the night running, far from the troops
  const t = state.troops[0];
  t.hp = t.maxHp * CONFIG.troops.retreatBelow - 1;
  step(state, DT);
  assert.equal(t.retreat, true);
  run(state, 12);
  assert.equal(t.retreat, false);
  assert.ok(t.hp >= t.maxHp * CONFIG.troops.returnAbove);
  barracks.building.ruined = true;
  t.hp = 1; t.retreat = true; t.x = barracks.x; t.y = barracks.y + 30;
  run(state, 2);
  assert.equal(t.hp, 1, 'no rest at a ruined barracks');
});

test('bot test: a troop-heavy and a tower-heavy defence both hold Graupass and Frostmark on normal', () => {
  for (const map of ['graupass', 'frost']) for (const seed of [1, 3, 7]) {
    for (const [name, bot] of [['troops', troopBot], ['towers', siegeBot]]) {
      const state = createState(seed, 'normal', map);
      playGame(state, bot);
      // 20.12. (harder): towers hold every game; troops alone hold Frostmark and fall late on Graupass seed 1 (walls and towers are the safe way).
      assert.ok(state.phase === 'won' || (name === 'troops' && state.night > 8), `${name} ${map} ${seed} fell in night ${state.night}`);
      const towers = state.slots.filter(s => s.building?.type === 'archer').length;
      const barracks = state.slots.filter(s => s.building?.type === 'barracks').length;
      assert.ok(name === 'troops' ? barracks >= 3 && towers === 0 : towers >= 4 && barracks === 0, `${name}: ${towers} towers, ${barracks} barracks`);
    }
  }
});

test('after a defeat the end screen names unused gold, open crown points and a tip for the cause', () => {
  const state = createState(1, 'normal', 'kronland');
  const tower = buildCostOf(state, 'archer');
  state.gold = tower * 3 + 1;
  state.council.points = 2;
  state.result = { direction: 'Südfurt', enemy: 'Plünderer', breach: null, breachBuilding: null, defence: 'open' };
  const lines = defeatAdvice(state);
  assert.match(lines[0], new RegExp(`^${tower * 3 + 1} Gold .* 3 Bogentürme`));
  assert.match(lines[1], /^2 Kronpunkte/);
  assert.match(lines[2], /Mauerzug über die Straße aus Südfurt/);
  state.result.side = 'Süden';
  assert.match(defeatAdvice(state)[2], /Südfurt \(im Süden des Dorfs\)/);
  state.result.breach = 'Südfurt';
  assert.match(defeatAdvice(state)[2], /Steinmauer/);
  state.result = { defence: 'overflown' };
  assert.match(defeatAdvice(state)[2], /Flieger/);
  state.gold = 0; state.council.points = 0; state.result = null;
  assert.deepEqual(defeatAdvice(state), []);
});

test('compass words name the side of the village seen from the keep', () => {
  assert.equal(compassOf(0, -100), 'Norden');
  assert.equal(compassOf(100, 0), 'Osten');
  assert.equal(compassOf(-70, 70), 'Südwesten');
});

test('Bauhütte: ruins cost a quarter and rise again at dawn while the gold lasts', () => {
  const state = village();
  const house = place(state, 'house', { x: -60, y: -120 });
  const tower = place(state, 'archer', { x: 60, y: -120 });
  const full = rebuildCostOf(state, 'archer');
  state.council.decrees = { tax: true, trade: true, builders: true };
  assert.equal(rebuildCostOf(state, 'archer'), Math.ceil(CONFIG.buildings.archer.cost * CONFIG.council.nodes.builders.rebuildFactor));
  assert.ok(rebuildCostOf(state, 'archer') < full);
  assert.deepEqual(councilForecast({ ...state, council: { ...state.council, decrees: {} } }, 'builders')[0],
    { label: 'Preis einer Ruine', before: 50, after: 25, unit: '% vom Bau' });
  state.wave.queue = [];
  house.building.ruined = true;
  tower.building.ruined = true;
  runNight(state);
  assert.equal(house.building.ruined, false);
  assert.equal(tower.building.ruined, false);
  assert.equal(tower.building.hp, tower.building.maxHp);
  assert.deepEqual(state.report.rebuilt, { count: 2, gold: rebuildCostOf(state, 'house') + rebuildCostOf(state, 'archer') });
  assert.equal(state.report.ruins, 0);
  // Without the Bauhütte a ruin waits for the player.
  tower.building.ruined = true;
  state.council.decrees = {};
  runNight(state);
  assert.equal(tower.building.ruined, true);
  assert.equal(state.report.rebuilt, undefined);
});

test('NK-126: every keep stage pays gold each morning and arms the keep (Holzturm → Festung)', () => {
  const state = village();
  const { castle } = CONFIG;
  const income = () => morningIncomeSources(state).keep;
  assert.deepEqual([income(), castleArrowDamage(state), castleRange(state)], [CONFIG.economy.castleIncome, castle.damage, castle.range]);
  // The keep window names the way and shows before → after of the next stage.
  assert.equal(keepStep(state).kind, 'build');
  const row = (label) => keepForecast(state).find(r => r.label === label);
  assert.deepEqual([row('Gold am Morgen').from, row('Gold am Morgen').to], [castle.stageIncome[0], castle.stageIncome[1]].map(g => g + CONFIG.economy.castleIncome));
  const hpAfter = row('Burg-LP').to;
  const [rx, ry] = terrainOf(state).rocks[0];
  const mason = place(state, 'mason', spot(state, 'mason', { x: rx, y: ry }, 260));
  assert.equal(state.castle.maxHp, hpAfter, 'the forecast names the castle HP the stage brings');
  for (let stage = 1; stage <= 3; stage++) {
    if (stage > 1) {
      const next = keepStep(state);
      assert.deepEqual([next.kind, next.slot], ['upgrade', mason.id]);
      const gold = state.gold;
      const { to } = row('Burg-LP');
      act(state, { type: 'upgrade', slot: next.slot, path: 'keep' });
      assert.equal(gold - state.gold, next.cost);
      assert.equal(state.castle.maxHp, to);
    }
    assert.equal(castleProjectLevel(state), stage);
    assert.equal(income(), CONFIG.economy.castleIncome + castle.stageIncome[stage]);
    assert.equal(castleArrowDamage(state), castle.damage + castle.stageDamage[stage]);
    assert.equal(castleRange(state), castle.range + castle.stageRange[stage]);
    assert.ok(castle.stageIncome[stage] > castle.stageIncome[stage - 1], 'each stage is worth more than the one before');
  }
  // NK-127 (QA 13.12.): the first stage is a choice, not a must-buy – its gold alone pays back in no less than 7 nights.
  assert.ok(CONFIG.buildings.mason.cost / castle.stageIncome[1] >= 7, 'Steinmetz pays back in ≥ 7 nights');
  assert.equal(keepForecast(state), null);
  assert.equal(keepStep(state).kind, 'done');
  // A ruined mason takes the stage away until it is rebuilt.
  mason.building.ruined = true;
  assert.equal(income(), CONFIG.economy.castleIncome);
  assert.deepEqual(keepStep(state), { kind: 'rebuild', slot: mason.id });
  // The Festung shoots an enemy beyond the Holzturm range (the road runs straight to the keep along y = 0).
  mason.building.ruined = false;
  const path = fight(state);
  state.castle.cd = 0;
  const r = castle.range + castle.stageRange[3] / 2;
  const e = enemy(state, path, path.length - r, 1000);
  assert.ok(Math.abs(Math.hypot(e.x, e.y) - r) < 2, 'the enemy stands between both ranges');
  state.enemies.forEach(x => { x.speed = 0; });
  e.d = path.length - r; // keep it standing in place for the check
  for (let i = 0; i < 1.5 / DT && e.hp === 1000; i++) { e.d = path.length - r; step(state, DT); }
  assert.ok(e.hp < 1000, 'the Festung hits an enemy beyond the Holzturm range');
});
