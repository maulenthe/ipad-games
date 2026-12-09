// SL-004: lab, research points and technology tree v1 (Depot II/III, Lagerhaus, Doppelschicht,
// Sparmunition, Notreserve; Kette B announced).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork, depotStats } from '../src/sim/network.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { capOf, hqCap } from '../src/sim/tech.js';
import { deserialize } from '../src/sim/save-format.js';
import { DT, run } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const research = (s, node) => applyAction(s, { type: 'research', node });

function quiet() {
  const s = createState(1);
  s.gold = 10000;
  s.countdown = 1e9;
  return s;
}

test('lab turns bolts into research points and gets bolts after towers', () => {
  const s = quiet();
  build(s, 'lab', 10, 10);
  const lab = s.buildings[1];
  run(s, 20);
  // 1 FP per cycle; the first bolts need a moment to arrive.
  assert.ok(s.fp >= Math.floor(20 / CONFIG.buildings.lab.lab.time) - 1, `fp ${s.fp}`);
  assert.equal(lab.made.fp, s.fp);
  // Scarce bolts: a tower built at the same time is served first.
  const t = quiet();
  t.buildings[0].store.bolts = 12;
  build(t, 'lab', 10, 10);
  build(t, 'crossbow', 9, 5);
  run(t, 3);
  const tower = t.buildings.find((b) => b.type === 'crossbow');
  const lab2 = t.buildings.find((b) => b.type === 'lab');
  assert.ok(tower.input.bolts >= 10, `tower ${tower.input.bolts}`);
  assert.ok(lab2.input.bolts + (lab2.used.bolts ?? 0) <= 2);
});

test('research needs FP and predecessors, "soon" nodes are locked', () => {
  const s = quiet();
  assert.match(research(s, 'depot2').reason, /Forschungspunkte/);
  s.fp = 1000;
  assert.match(research(s, 'depot3').reason, /Depot II/);
  assert.equal(research(s, 'depot2').ok, true);
  assert.equal(s.fp, 1000 - CONFIG.tech.nodes.depot2.cost);
  assert.match(research(s, 'depot2').reason, /Schon/);
  assert.equal(research(s, 'depot3').ok, true);
  assert.equal(research(s, 'chainB').ok, true);
  assert.equal(research(s, 'nope').ok, false);
});

test('depot stages: upgrade needs research and gold, grows radius and throughput', (t) => {
  const ways = CONFIG.depotBranches; // the plain stages (maps without the Weiche; depot-branch.test.js has the ways)
  CONFIG.depotBranches = [];
  t.after(() => { CONFIG.depotBranches = ways; });
  const s = quiet();
  build(s, 'depot', 7, 11);
  const depot = s.buildings[1];
  assert.match(applyAction(s, { type: 'upgradeDepot', id: depot.id }).reason, /Erforsche zuerst „Depot II“/);
  s.fp = 1000;
  research(s, 'depot2');
  s.gold = 10;
  assert.match(applyAction(s, { type: 'upgradeDepot', id: depot.id }).reason, /Gold/);
  s.gold = 1000;
  // (5,14) is out of reach for a stage-I depot at (7,11) ...
  assert.equal(getNetwork(s).covered(5, 14), false);
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok, true);
  assert.equal(depot.level, 2);
  assert.equal(depotStats(depot).radius, CONFIG.buildings.depot.upgrades[0].radius);
  assert.equal(depotStats(depot).throughput, CONFIG.buildings.depot.upgrades[0].throughput);
  // ... but covered at stage II.
  assert.equal(getNetwork(s).covered(5, 14), true);
  assert.match(applyAction(s, { type: 'upgradeDepot', id: depot.id }).reason, /Depot III/);
  research(s, 'depot3');
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok, true);
  assert.match(applyAction(s, { type: 'upgradeDepot', id: depot.id }).reason, /Höchste/);
  // The HQ can be upgraded too; refund covers upgrades.
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: s.buildings[0].id }).ok, true);
  const invested = CONFIG.buildings.depot.cost + CONFIG.buildings.depot.upgrades[0].cost + CONFIG.buildings.depot.upgrades[1].cost;
  const gold = s.gold;
  const r = applyAction(s, { type: 'demolish', id: depot.id });
  assert.equal(r.refund, Math.floor(invested * CONFIG.economy.refundRate));
  assert.equal(s.gold, gold + r.refund);
});

test('Lagerhaus doubles HQ storage', () => {
  const s = quiet();
  assert.equal(hqCap(s), CONFIG.buildings.hq.storageCap);
  s.fp = 1000;
  research(s, 'depot2');
  research(s, 'storage');
  assert.equal(hqCap(s), CONFIG.buildings.hq.storageCapTech);
});

test('Doppelschicht: factories work 25 % faster', () => {
  const plain = quiet();
  build(plain, 'sawmill', 11, 7);
  const fast = quiet();
  build(fast, 'sawmill', 11, 7);
  fast.fp = 1000;
  research(fast, 'doubleShift');
  run(plain, 60);
  run(fast, 60);
  const a = plain.buildings[1].made.wood;
  const b = fast.buildings[1].made.wood;
  assert.equal(a, 20);
  assert.equal(b, 25);
});

test('Sparmunition: 10 shots cost 8 bolts', () => {
  const s = quiet();
  s.buildings[0].store.bolts = 0;
  s.fp = 1000;
  research(s, 'ammoEff');
  build(s, 'crossbow', 9, 5);
  const tower = s.buildings[1];
  tower.input.bolts = 20;
  for (let i = 0; i < 10; i++) {
    spawnEnemy(s, 'runner', 1000); // tanky target right in front of the tower
  }
  for (const e of s.enemies) { e.pos = 9; }
  let ticks = 0;
  while (tower.shots < 10 && ticks++ < 2000) {
    for (const e of s.enemies) e.pos = 9; // keep them in place
    step(s, DT);
  }
  assert.equal(tower.shots, 10);
  assert.equal(20 - tower.input.bolts, 8);
});

test('Notreserve: towers hold 50 % more ammo and fill up to it', () => {
  const s = quiet();
  build(s, 'crossbow', 9, 5);
  const tower = s.buildings[1];
  assert.equal(capOf(s, tower, 'bolts'), 20);
  s.fp = 1000;
  research(s, 'ammoEff');
  research(s, 'reserve');
  assert.equal(capOf(s, tower, 'bolts'), 30);
  s.buildings[0].store.bolts = 100;
  run(s, 15);
  assert.equal(tower.input.bolts, 30);
});

test('migration v3 -> v4 adds research and depot stages', () => {
  const s = createState(4);
  build(s, 'depot', 7, 11);
  build(s, 'crossbow', 9, 5);
  delete s.fp; delete s.tech;
  for (const b of s.buildings) { delete b.level; delete b.invested; delete b.ammoDebt; }
  s.saveVersion = 3;
  const m = deserialize(JSON.stringify(s));
  assert.equal(m.saveVersion, SAVE_VERSION);
  assert.equal(m.fp, 0);
  assert.deepEqual(m.tech, {});
  assert.equal(m.buildings.find((b) => b.type === 'depot').level, 1);
  assert.equal(m.buildings.find((b) => b.type === 'crossbow').ammoDebt, 0);
  for (let i = 0; i < 40; i++) step(m, DT);
});
