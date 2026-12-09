// Probe „Depot mit Weiche“ (Paket E, SL 1.1 Punkt 4, 08.12.): on the maps in CONFIG.depotBranches the first depot
// upgrade is a choice. Umschlag = more radius and throughput, small store. Arsenal = big store for its towers, the
// radius stays. The choice holds for the depot; the second tier follows it. Other maps keep the plain stages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { depotStats, netRadius } from '../src/sim/network.js';
import { depotCap, arsenalFill } from '../src/sim/logistics.js';
import { nextDepotStage, checkDepotUpgrade, depotBranching } from '../src/sim/tech.js';
import { depotView } from '../src/depotview.js';
import { EN } from '../src/lang/en.js';

const DT = 1 / CONFIG.sim.tickRate;
const D = CONFIG.buildings.depot;
const [UM, AR] = D.branches;

/** Kohlental (same layout as depot-store.test.js): chain A at the HQ, a depot south of it with one crossbow. */
function match(mapIds = ['kohlental']) {
  CONFIG.depotBranches = mapIds;
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 5000;
  s.countdown = 1e6; // quiet time
  s.tech.depot2 = true;
  const build = (building, col, row) => {
    const r = applyAction(s, { type: 'build', building, col, row });
    assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
    return s.buildings.find((b) => b.id === r.id);
  };
  build('sawmill', 11, 7);
  build('sawmill', 12, 8);
  build('boltshop', 10, 9);
  const depot = build('depot', 7, 11);
  const tower = build('crossbow', 5, 13);
  assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: true }).ok);
  return { s, depot, tower };
}
const run = (s, seconds) => { for (let i = 0; i < seconds / DT; i++) step(s, DT); };

test('the Weiche runs on the rollout maps (Rostfluss first); each way trades the network against the store', () => {
  // Rollout v0.283.0 (CEO 09.12.: the Weiche stays): every listed map exists; the rest keep the plain stages for now
  assert.ok(CONFIG.depotBranches.includes('rostfluss'));
  assert.ok(CONFIG.depotBranches.includes('bergpass'), 'Scheibe 2: Bergpass (ways up to stage II)');
  assert.ok(CONFIG.depotBranches.length >= 8);
  // Scheibe 2c (v0.288): Frostsee and Hafenfestung too; Salzküste, Nordlager and Polarnacht stay plain (config.js says why)
  for (const id of ['frostsee', 'hafenfestung']) assert.ok(CONFIG.depotBranches.includes(id), id);
  for (const id of ['salzkueste', 'nordlager', 'polarnacht']) assert.ok(!CONFIG.depotBranches.includes(id), id);
  for (const id of CONFIG.depotBranches) assert.ok(CONFIG.maps[id], id);
  assert.equal(D.branches.length, 2);
  for (let i = 0; i < 2; i++) {
    // Umschlag beats Arsenal in radius and throughput, Arsenal beats Umschlag in the store – at every tier
    assert.ok(UM.tiers[i].radius > AR.tiers[i].radius && UM.tiers[i].throughput > AR.tiers[i].throughput);
    assert.ok(AR.tiers[i].store >= 4 * UM.tiers[i].store, `tier ${i + 2}: the Arsenal store is a real difference`);
    assert.equal(UM.tiers[i].cost, AR.tiers[i].cost, 'both ways cost the same – the choice is the trade-off');
  }
  assert.equal(AR.tiers.at(-1).radius, D.depot.radius, 'Arsenal never grows the network');
});

test('the first upgrade picks the way, the second tier follows it', () => {
  const { s, depot } = match();
  assert.ok(depotBranching(s, depot));
  assert.equal(nextDepotStage(depot, s, 1).store, AR.tiers[0].store, 'the panel can show both ways before the choice');
  const gold = s.gold;
  const r = applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 1 });
  assert.ok(r.ok, r.reason);
  assert.equal(s.gold, gold - AR.tiers[0].cost);
  assert.equal(depot.branch, 1);
  assert.equal(depotCap(depot), AR.tiers[0].store);
  assert.equal(netRadius(s, depot), AR.tiers[0].radius);
  // a later tap with the other way still follows the Arsenal
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 0 }).ok);
  assert.equal(depotCap(depot), AR.tiers[1].store);
  assert.equal(depotStats(depot).throughput, AR.tiers[1].throughput);
  assert.equal(checkDepotUpgrade(s, depot).rule, 'max');
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 2 }).ok, false, 'no third way');
});

test('Arsenal: the store fills far beyond a plain depot and carries the tower through a wave without works', () => {
  const { s, depot, tower } = match();
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 1 }).ok);
  run(s, 480);
  assert.equal(depot.store.bolts, AR.tiers[0].store, 'the Arsenal fills in quiet time');
  for (const b of [...s.buildings]) if (b.type === 'boltshop' || b.type === 'sawmill') applyAction(s, { type: 'demolish', id: b.id });
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  tower.input.bolts = 0;
  run(s, 60);
  assert.ok(tower.input.bolts + depot.store.bolts >= AR.tiers[0].store - 1, 'its stock reaches the tower');
});

// CEO 09.12. (Spaß-Tor bleibt: „wer früh ruft, hat im Arsenal 0–2 von 96 Granaten, und nichts sagt es“): the call
// button counts the Arsenal stock per ammo good (QA 09.12.); stage III is smaller (64 instead of 96).
test('Arsenal am Rufknopf: the fill counts only Arsenal depots and grows in quiet time', () => {
  const { s, depot } = match();
  assert.equal(arsenalFill(s), null, 'a plain depot is no Arsenal');
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 1 }).ok);
  const bolts = Math.floor(depot.store.bolts ?? 0);
  assert.deepEqual(arsenalFill(s), { have: bolts, cap: AR.tiers[0].store, goods: [{ good: 'bolts', have: bolts, cap: AR.tiers[0].store }] });
  run(s, 30);
  const early = arsenalFill(s);
  assert.ok(early.have < early.cap, `early call: ${early.have}/${early.cap}`);
  run(s, 480);
  const full = AR.tiers[0].store;
  assert.deepEqual(arsenalFill(s), { have: full, cap: full, goods: [{ good: 'bolts', have: full, cap: full }] }, 'full after a quiet time');
  assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: false }).ok);
  assert.equal(arsenalFill(s), null, 'a store switched off is not counted');
  assert.equal(AR.tiers[1].store, 64, 'stage III fills sooner than the old 96');
});

test('Umschlag: wider network, the store stays at stage I', () => {
  const { s, depot } = match();
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok, 'no way given: Umschlag (bots, advice)');
  assert.equal(depot.branch, 0);
  assert.equal(netRadius(s, depot), UM.tiers[0].radius);
  assert.equal(depotCap(depot), D.depot.store);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok);
  assert.equal(netRadius(s, depot), UM.tiers[1].radius);
});

test('other maps and old saves keep the plain stages', () => {
  const { s, depot } = match([]);
  assert.equal(depotBranching(s, depot), false);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok);
  assert.equal(depot.branch, undefined);
  assert.equal(depotCap(depot), D.upgrades[0].store);
  // a stage-II depot saved on the probe map before the probe: same values as before, next tier on the Umschlag way
  const old = { type: 'depot', level: 2 };
  assert.deepEqual(depotStats(old), D.upgrades[0]);
  assert.equal(nextDepotStage(old, { mapId: 'rostfluss' }).radius, UM.tiers[1].radius);
});

test('the depot panel shows both ways side by side before the choice, then the way as its head', () => {
  const now = { radius: 3, throughput: 4, store: 12 };
  const way = (w) => ({ name: w.name, icon: w.icon, desc: w.desc, next: { level: 2, cost: w.tiers[0].cost, store: w.tiers[0].store, radius: w.tiers[0].radius, throughput: w.tiers[0].throughput, tech: null } });
  const v = depotView({ kind: 'depot', level: 1, stages: 3, load: 0.2, loadLevel: 'ok', now, next: way(UM).next, ways: D.branches.map(way), branch: null, gold: 100 });
  assert.equal(v.ways.length, 2);
  assert.deepEqual(v.ways.map((w) => w.name), [UM.name, AR.name]);
  const store = v.ways[1].next.rows.find((r) => r.key === 'store');
  assert.deepEqual([store.from, store.to], [12, AR.tiers[0].store], 'the card shows the store before → after');
  assert.ok(v.ways.every((w) => w.next.ok));
  const chosen = depotView({ kind: 'depot', level: 2, stages: 3, load: 0.2, loadLevel: 'ok', now, next: null, branch: AR, gold: 0 });
  assert.equal(chosen.ways, null);
  assert.equal(chosen.pathName, `${AR.icon} ${AR.name}`);
  // every text in English, too
  const en = EN.config.buildings.depot.branches;
  assert.equal(en.length, 2);
  assert.ok(en.every((w) => w.name && w.desc));
});

// Scheibe 2 (09.12., tests/weiche-preload.mjs): Bergpass gets the Weiche, but the ways stop at stage II there
// (campaign.depotTop) – Umschlag III let a network at the foot of the slope win. Other maps keep stage III.
test('Bergpass: the depot picks its way, the ways stop at stage II on this map', () => {
  const saved = CONFIG.depotBranches;
  CONFIG.depotBranches = ['bergpass', 'kohlental'];
  try {
    for (const [mapId, top] of [['bergpass', 2], ['kohlental', 3]]) {
      const s = createState(1, mapId, 'normal', 'campaign');
      s.gold = 5000;
      s.tech.depot2 = true;
      const depot = { id: 900, type: 'depot', col: 0, row: 0, level: 1, store: {}, input: {} };
      s.buildings.push(depot);
      assert.ok(depotBranching(s, depot), mapId);
      assert.ok(checkDepotUpgrade(s, depot, 0).ok, `${mapId}: stage II`);
      depot.level = 2;
      depot.branch = 0;
      const c = checkDepotUpgrade(s, depot);
      assert.equal(c.ok, top === 3, `${mapId}: stage III ${c.reason ?? 'ok'}`);
      if (top === 2) assert.equal(c.rule, 'max');
    }
  } finally {
    CONFIG.depotBranches = saved;
  }
});
