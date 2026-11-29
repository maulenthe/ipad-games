// SL-001: core loop rules (network, recipes, ammo, throughput, waves) + balancing simulation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getNetwork } from '../src/sim/network.js';
import { send } from '../src/sim/logistics.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { deserialize } from '../src/sim/save-format.js';
import { waveGroups } from '../src/sim/waves.js';
import { run, playBot, PASSIVE, SOLID, SOLID_D, DT } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

test('map Kohlental: 40×26, path enters left and leaves right, HQ is placed', () => {
  const m = getMap('kohlental');
  assert.equal(m.cols, 40);
  assert.equal(m.rows, 26);
  assert.equal(m.terrainAt(0, 4), TERRAIN.path);
  assert.equal(m.terrainAt(39, 20), TERRAIN.path);
  assert.equal(m.terrainAt(11, 7), TERRAIN.forest);
  for (const r of ['ore', 'coal', 'oil', 'copper']) assert.ok(m.terrain.includes(TERRAIN[r]), r);
  const s = createState(1);
  assert.equal(s.buildings[0].type, 'hq');
});

test('network rule: building only inside depot radius, depots grow the network', () => {
  const s = createState(1);
  s.gold = 10000;
  // (3,11) is outside the HQ radius.
  const outside = build(s, 'crossbow', 4, 11);
  assert.equal(outside.ok, false);
  assert.match(outside.reason, /Netz/);
  const farDepot = build(s, 'depot', 3, 14);
  assert.equal(farDepot.ok, false);
  // A depot inside the HQ radius extends the network ...
  assert.equal(build(s, 'depot', 7, 11).ok, true);
  // ... so the formerly unreachable tile is now buildable.
  assert.equal(build(s, 'crossbow', 4, 11).ok, true);
  // Demolishing the depot takes that tower offline.
  const depot = s.buildings.find((b) => b.type === 'depot');
  applyAction(s, { type: 'demolish', id: depot.id });
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  assert.equal(getNetwork(s).online(tower), false);
});

test('placement: sawmill only on forest, nothing on the path, no double occupancy', () => {
  const s = createState(1);
  s.gold = 10000;
  assert.match(build(s, 'sawmill', 10, 10).reason, /Wald/);
  assert.equal(build(s, 'sawmill', 11, 7).ok, true);
  assert.match(build(s, 'crossbow', 9, 4).reason, /Pfad/);
  assert.match(build(s, 'crossbow', 11, 7).reason, /belegt/);
  assert.match(build(s, 'crossbow', 12, 7).reason, /Rohstofffeld/);
});

test('not enough gold is rejected, demolish refunds 70 %', () => {
  const s = createState(1);
  s.gold = 10;
  assert.match(build(s, 'crossbow', 9, 5).reason, /Gold/);
  s.gold = 50;
  const r = build(s, 'crossbow', 9, 5);
  assert.equal(r.ok, true);
  assert.equal(s.gold, 0);
  const d = applyAction(s, { type: 'demolish', col: 9, row: 5 });
  assert.equal(d.ok, true);
  assert.equal(s.gold, Math.floor(CONFIG.buildings.crossbow.cost * CONFIG.economy.refundRate));
  assert.equal(applyAction(s, { type: 'demolish', col: 8, row: 7 }).ok, false); // HQ stays
});

test('recipe: bolt workshop turns 1 wood into 3 bolts', () => {
  const s = createState(1);
  s.gold = 10000;
  build(s, 'boltshop', 10, 10);
  const shop = s.buildings.find((b) => b.type === 'boltshop');
  shop.input.wood = 1;
  shop.req.wood = false;
  s.countdown = 1e9;
  run(s, CONFIG.buildings.boltshop.recipe.time + DT);
  assert.equal(shop.input.wood, 0);
  assert.equal(shop.output.bolts, 3);
});

test('sawmill -> bolt workshop -> crossbow: ammo arrives over the network', () => {
  const s = createState(1);
  s.gold = 10000;
  s.buildings[0].store.bolts = 0;
  s.countdown = 1e9;
  build(s, 'sawmill', 11, 7);
  build(s, 'boltshop', 10, 9);
  build(s, 'crossbow', 9, 5);
  run(s, 30);
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  assert.ok(tower.input.bolts > 0, 'tower received bolts');
});

test('no shot without ammo', () => {
  const s = createState(1);
  s.gold = 10000;
  s.buildings[0].store.bolts = 0;
  build(s, 'crossbow', 9, 5);
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  assert.equal(tower.input.bolts, 0);
  spawnEnemy(s, 'runner', 1);
  const e = s.enemies[0];
  e.pos = 9; // right in front of the tower
  s.countdown = 1e9;
  run(s, 1);
  assert.equal(e.hp, e.maxHp);
  assert.equal(tower.status, 'noAmmo');
  // With ammo it fires.
  tower.input.bolts = 5;
  run(s, 1);
  assert.ok(e.hp < e.maxHp);
  assert.ok(tower.input.bolts < 5);
});

test('throughput limit: a depot moves at most its throughput per second', () => {
  const s = createState(1);
  const hq = s.buildings[0];
  const sink = makeBuilding(s, 'crossbow', 9, 5);
  sink.input.bolts = 0;
  s.buildings.push(sink);
  s.netRev++;
  hq.store.bolts = 200;
  const rate = CONFIG.buildings.hq.depot.throughput;
  let sent = 0;
  // 3 seconds: burst of `rate` + refill of `rate` per second.
  for (let t = 0; t < 3 * CONFIG.sim.tickRate; t++) {
    hq.tokens = Math.min(rate, hq.tokens + rate * DT);
    while (send(s, hq, sink, 'bolts')) sent++;
  }
  assert.ok(sent <= rate * 4 + 1, `sent ${sent}`);
  assert.ok(sent >= rate * 3 - 1, `sent ${sent}`);
});

test('carriers are visible entities that deliver after travelling', () => {
  const s = createState(1);
  s.gold = 10000;
  s.countdown = 1e9;
  build(s, 'crossbow', 9, 5);
  run(s, DT * CONFIG.logistics.dispatchEveryTicks);
  assert.ok(s.carriers.length > 0);
  assert.ok(s.carriers.every((k) => k.good === 'bolts'));
  run(s, 3);
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  assert.ok(tower.input.bolts > 0);
});

test('waves: kills give gold, wave end pays bonus, leaks cost lives', () => {
  const s = createState(1);
  s.countdown = DT / 2;
  step(s, DT);
  assert.equal(s.phase, 'wave');
  assert.equal(s.wave, 1);
  const goldBefore = s.gold;
  for (let i = 0; i < 400 / DT && s.phase === 'wave'; i++) step(s, DT);
  assert.equal(s.phase, 'build');
  // No towers: every runner leaked, then the wave bonus was paid.
  const count = waveGroups(1).reduce((n, g) => n + g.count, 0);
  assert.equal(s.lives, CONFIG.economy.startLives - count);
  assert.ok(s.gold >= goldBefore + CONFIG.waves.bonusBase + CONFIG.waves.bonusPerWave);
});

test('start wave early via action', () => {
  const s = createState(1);
  assert.equal(applyAction(s, { type: 'startWave' }).ok, true);
  assert.equal(s.phase, 'wave');
  assert.equal(applyAction(s, { type: 'startWave' }).ok, false);
});

test('simulation: unsupplied towers lose by wave 3, a supplied defence holds', () => {
  const passive = playBot(PASSIVE, { untilWave: 3 });
  assert.equal(passive.phase, 'lost', 'passive build loses');
  assert.ok(passive.wave <= 3, `lost in wave ${passive.wave}`);

  const solid = playBot(SOLID, { untilWave: 3 });
  assert.equal(solid.phase, 'build');
  assert.equal(solid.wave, 3);
  assert.ok(solid.lives >= CONFIG.economy.startLives - 1, `lives ${solid.lives}`);
});

test('simulation: a solid player wins all waves, too little industry does not', () => {
  const solid = playBot(SOLID_D, { spend: true });
  assert.equal(solid.phase, 'won');
  assert.ok(solid.lives <= 12, `a close win, ${solid.lives} lives left`);
  const oneChain = SOLID_D.filter((o, i) => i < 4 || !['sawmill', 'boltshop'].includes(o[0]));
  const weak = playBot(oneChain, { spend: true });
  assert.equal(weak.phase, 'lost', 'same towers with one bolt chain must lose');
});

test('migration: foundation save (v1) becomes a fresh game', () => {
  const old = JSON.stringify({ saveVersion: 1, seed: 5, rng: 5, tick: 3, time: 1, world: { cols: 32, rows: 22 }, markers: [{ col: 1, row: 1 }] });
  const s = deserialize(old);
  assert.equal(s.phase, 'build');
  assert.equal(s.seed, 5);
  assert.equal(s.markers, undefined);
  assert.equal(s.buildings[0].type, 'hq');
  step(s, DT);
});
