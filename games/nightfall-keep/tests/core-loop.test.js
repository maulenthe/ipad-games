// NK-001 core loop: building, income, nights, victory/defeat, balancing bots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction, buildCost, rebuildCost } from '../src/sim/actions.js';
import { wallAhead } from '../src/sim/combat.js';
import { morningIncome } from '../src/sim/day.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { runNight, playGame, passiveBot, greedyBot, solidBot, turtleBot, DT } from './helpers.js';

const buildSlot = (s) => s.slots.find((x) => x.kind === 'build' && !x.building && s.regions[x.regionId].owned);
const wallSlot = (s) => s.slots.find((x) => x.kind === 'wall' && !x.building && s.regions[x.regionId].owned);

test('map: heart with 8 build slots, 6 dark neighbours, one road and road slot each', () => {
  const s = createState(1);
  assert.equal(s.regions.filter((r) => r.owned).length, 1);
  assert.equal(s.regions.filter((r) => r.ring === 1).length, 6);
  assert.equal(s.slots.filter((x) => x.kind === 'build' && x.regionId === 0).length, 8);
  assert.equal(s.paths.length, 6);
  assert.equal(s.slots.filter((x) => x.kind === 'wall' && x.regionId === 0).length, 6);
  for (const p of s.paths) assert.equal(p.walls.length, 1);
});

test('building costs gold and is placed on the slot', () => {
  const s = createState(1);
  const slot = buildSlot(s);
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'build', slot: slot.id, building: 'house' }).ok);
  assert.equal(s.gold, gold - buildCost('house'));
  assert.equal(slot.building.type, 'house');
  const again = applyAction(s, { type: 'build', slot: slot.id, building: 'archer' });
  assert.equal(again.ok, false);
});

test('not enough gold is rejected with a reason', () => {
  const s = createState(1);
  s.gold = buildCost('archer') - 1;
  const r = applyAction(s, { type: 'build', slot: buildSlot(s).id, building: 'archer' });
  assert.equal(r.ok, false);
  assert.match(r.reason, /Gold/);
  assert.equal(s.gold, buildCost('archer') - 1);
});

test('palisades only on road slots, other buildings not on roads', () => {
  const s = createState(1);
  assert.equal(applyAction(s, { type: 'build', slot: buildSlot(s).id, building: 'palisade' }).ok, false);
  assert.equal(applyAction(s, { type: 'build', slot: wallSlot(s).id, building: 'house' }).ok, false);
  assert.ok(applyAction(s, { type: 'build', slot: wallSlot(s).id, building: 'palisade' }).ok);
});

test('no building at night', () => {
  const s = createState(1);
  applyAction(s, { type: 'startNight' });
  assert.equal(applyAction(s, { type: 'build', slot: buildSlot(s).id, building: 'house' }).ok, false);
});

test('morning income: castle base plus every standing house', () => {
  const s = createState(1);
  assert.equal(morningIncome(s), CONFIG.economy.castleIncome);
  applyAction(s, { type: 'build', slot: buildSlot(s).id, building: 'house' });
  applyAction(s, { type: 'build', slot: buildSlot(s).id, building: 'house' });
  assert.equal(morningIncome(s), CONFIG.economy.castleIncome + 2 * CONFIG.buildings.house.income);
  // Protect the castle so night 1 is survived, then check the gold.
  for (const id of [0, 1, 2, 3, 4, 5].map((i) => buildSlot(s)?.id)) {
    if (id !== undefined) { s.gold += 100; applyAction(s, { type: 'build', slot: id, building: 'archer' }); }
  }
  const expected = morningIncome(s);
  const before = s.gold;
  runNight(s);
  assert.equal(s.phase, 'day');
  assert.equal(s.night, 2);
  assert.equal(s.gold, before + expected);
});

test('ruined buildings give no income and can be rebuilt for a fraction of the cost', () => {
  const s = createState(1);
  const slot = buildSlot(s);
  applyAction(s, { type: 'build', slot: slot.id, building: 'house' });
  slot.building.ruined = true;
  slot.building.hp = 0;
  assert.equal(morningIncome(s), CONFIG.economy.castleIncome);
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'rebuild', slot: slot.id }).ok);
  assert.equal(s.gold, gold - rebuildCost('house'));
  assert.equal(slot.building.ruined, false);
  assert.equal(slot.building.hp, slot.building.maxHp);
});

test('wave preview is planned for the coming night and matches what attacks', () => {
  const s = createState(3);
  const planned = s.wave.attacks.map((a) => a.pathId);
  assert.equal(planned.length, CONFIG.nights.waves[0].dirs);
  applyAction(s, { type: 'startNight' });
  const seen = new Set();
  for (let i = 0; i < 30 / DT && s.phase === 'night'; i++) {
    step(s, DT);
    for (const e of s.enemies) seen.add(e.pathId);
  }
  assert.deepEqual([...seen].sort(), [...planned].sort());
});

test('a palisade stops raiders until it is destroyed', () => {
  const s = createState(5);
  const road = s.paths[s.wave.attacks[0].pathId];
  const wall = s.slots[road.walls[0].slot];
  const wallD = road.walls[0].d;
  applyAction(s, { type: 'build', slot: wall.id, building: 'palisade' });
  applyAction(s, { type: 'startNight' });
  let blockedSeen = false;
  for (let i = 0; i < 60 / DT && s.phase === 'night'; i++) {
    step(s, DT);
    for (const e of s.enemies) {
      if (!wall.building.ruined) assert.ok(e.d <= wallD, 'no raider passes a standing palisade');
      if (e.target?.kind === 'slot' && e.target.id === wall.id) blockedSeen = true;
    }
  }
  assert.ok(blockedSeen);
});

test('archer tower shoots raiders in range', () => {
  const s = createState(2);
  const road = s.paths[s.wave.attacks[0].pathId];
  const a = Math.atan2(road.pts[0].y, road.pts[0].x);
  const slot = s.slots.filter((x) => x.kind === 'build')
    .sort((p, q) => Math.abs(Math.atan2(p.y, p.x) - a) - Math.abs(Math.atan2(q.y, q.x) - a))[0];
  applyAction(s, { type: 'build', slot: slot.id, building: 'archer' });
  applyAction(s, { type: 'startNight' });
  let shots = 0;
  for (let i = 0; i < 40 / DT && s.phase === 'night'; i++) {
    const before = s.projectiles.length;
    step(s, DT);
    if (s.projectiles.length > before) shots++;
  }
  assert.ok(shots > 3);
  assert.ok(s.stats.kills > 0);
});

test('daytime fire traps hit automatically, recharge, and respect the nightly charge limit', () => {
  const state = createState(1);
  const def = CONFIG.buildings.fireTrap;
  const [entry] = state.wave.queue;
  const path = state.paths[entry.pathId];
  const slot = state.slots[path.walls[0].slot];
  assert.ok(applyAction(state, { type: 'build', slot: slot.id, building: 'fireTrap' }).ok);
  assert.equal(wallAhead(state, path, 0), null, 'a trap does not block the road');
  state.wave.queue = [0, 2, 35, 70].map((time) => ({ ...entry, t: time }));
  runNight(state, () => {
    assert.ok(slot.building.charges >= 0 && slot.building.charges <= def.charges);
  });
  assert.equal(state.report.trapsPrepared, 1);
  assert.equal(state.report.trapTriggers, def.charges);
  assert.ok(state.report.trapHits >= state.report.trapTriggers);
  assert.ok(state.report.trapKills > 0);
  assert.equal(state.report.wallsHeld, 0);
  assert.equal(applyAction(state, { type: 'startNight' }).ok, true);
  assert.equal(slot.building.charges, def.charges);
  assert.equal(applyAction(state, { type: 'fireRain', x: 0, y: 0 }).ok, false);
});

test('flying enemies cross an armed fire trap without triggering it', () => {
  const state = createState(1);
  const [entry] = state.wave.queue;
  const slot = state.paths[entry.pathId].walls[0].slot;
  state.wave.queue = [{ ...entry, type: 'bat' }];
  assert.ok(applyAction(state, { type: 'build', slot, building: 'fireTrap' }).ok);
  runNight(state);
  assert.equal(state.report.trapTriggers, 0);
  assert.equal(state.report.trapHits, 0);
});

test('a v13 night drops the old cooldown and retains queued fire and enemy waves', () => {
  const state = createState(1);
  assert.ok(applyAction(state, { type: 'startNight' }).ok);
  state.saveVersion = 13;
  state.abilities = { fireRain: { cd: 17 } };
  state.strikes = [{ x: 40, y: 80, t: 0.25, max: 0.6 }];
  const restored = deserialize(serialize(state));
  assert.equal(restored.abilities, undefined);
  assert.deepEqual(restored.wave, state.wave);
  assert.deepEqual(restored.strikes, [{ ...state.strikes[0], radius: 75, damage: 40 }]);
  for (let i = 0; restored.strikes.length && i < CONFIG.sim.tickRate; i++) step(restored, DT);
  assert.equal(restored.strikes.length, 0);
  assert.equal(restored.nightReport.trapTriggers, 0);
  assert.ok(restored.fx.some((effect) => effect.kind === 'blast'));
});

test('castle falls -> defeat', () => {
  const s = createState(1);
  s.castle.hp = 1;
  runNight(s);
  assert.equal(s.phase, 'lost');
});

test('surviving the last night -> victory', () => {
  const s = createState(1);
  s.night = CONFIG.nights.victoryNight;
  s.castle.hp = s.castle.maxHp = 1e9; // invulnerable for this rule test
  runNight(s);
  assert.equal(s.phase, 'won');
});

test('save roundtrip mid-night keeps the battle', () => {
  const s = createState(4);
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 8 / DT; i++) step(s, DT);
  const r = deserialize(serialize(s));
  assert.deepEqual(r, s);
});

test('v1 foundation save migrates to a fresh realm', () => {
  const old = { saveVersion: 1, seed: 99, rng: 99, tick: 5, time: 1, world: { cols: 32, rows: 22 }, markers: [{ col: 1, row: 2 }] };
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.phase, 'day');
  assert.equal(s.night, 1);
  assert.equal(s.seed, 99);
  assert.equal(s.markers, undefined);
});

// --- Balancing (simulation) ----------------------------------------------

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

test('balancing: doing nothing loses before night 5', () => {
  for (const seed of SEEDS) {
    const r = playGame(createState(seed), passiveBot);
    assert.equal(r.phase, 'lost', `seed ${seed}`);
    assert.ok(r.night < CONFIG.nights.victoryNight, `seed ${seed} lost only in night ${r.night}`);
  }
});

test('balancing: economy only (no defence) loses', () => {
  for (const seed of SEEDS) assert.equal(playGame(createState(seed), greedyBot).phase, 'lost', `seed ${seed}`);
});

test('balancing: a sensible strategy with expansion wins (at least 85 % of seeds)', () => {
  const wins = SEEDS.filter((seed) => playGame(createState(seed), solidBot).phase === 'won').length;
  assert.ok(wins >= SEEDS.length * 0.85, `only ${wins}/${SEEDS.length} wins`);
});

test('balancing: expansion pays off – turtling without conquest wins clearly less often', () => {
  const turtle = SEEDS.filter((seed) => playGame(createState(seed), turtleBot).phase === 'won').length;
  const solid = SEEDS.filter((seed) => playGame(createState(seed), solidBot).phase === 'won').length;
  assert.ok(turtle <= solid - 4, `turtle ${turtle} vs solid ${solid}`);
});
