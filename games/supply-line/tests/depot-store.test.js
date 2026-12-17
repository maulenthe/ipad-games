// Gesellschafter 07.12. („Depots speichern aktuell nicht, sondern transferieren gefühlt nur“): a depot keeps a store of
// ammo for the towers at it. It fills from the surplus of the works in quiet time, feeds its towers in a wave and
// grows with the depot stages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { depotCap, depotGoods } from '../src/sim/logistics.js';
import { migrate } from '../src/sim/migrate.js';
import { depotView } from '../src/depotview.js';
import { EN } from '../src/lang/en.js';

const DT = 1 / CONFIG.sim.tickRate;
const D = CONFIG.buildings.depot;

/** Kohlental: chain A at the HQ, a depot south of it with one crossbow at the depot. */
function match(on = true) {
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 5000;
  s.countdown = 1e6; // quiet time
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
  if (on) assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: true }).ok);
  return { s, depot, tower };
}
const run = (s, seconds) => { for (let i = 0; i < seconds / DT; i++) step(s, DT); };

test('a depot stores the ammo of the towers at it, up to its cap; the stages raise the cap', (t) => {
  const ways = CONFIG.depotBranches; // the plain stages (maps without the Weiche; depot-branch.test.js has the ways)
  CONFIG.depotBranches = [];
  t.after(() => { CONFIG.depotBranches = ways; });
  const { s, depot, tower } = match();
  assert.deepEqual(depotGoods(s, depot), ['bolts']);
  assert.equal(depotCap(depot), D.depot.store);
  run(s, 240);
  assert.equal(tower.input.bolts, CONFIG.buildings.crossbow.inCap.bolts, 'the tower is full first');
  assert.equal(depot.store.bolts, D.depot.store, 'then the depot store fills from the surplus');
  s.tech.depot2 = true;
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id }).ok);
  assert.equal(depotCap(depot), D.upgrades[0].store);
  assert.ok(D.depot.store < D.upgrades[0].store && D.upgrades[0].store < D.upgrades[1].store);
  run(s, 240);
  assert.equal(depot.store.bolts, D.upgrades[0].store);
  assert.equal(depotCap(s.buildings.find((b) => b.type === 'hq')), 0, 'the HQ keeps its own store');
});

test('in a wave the store feeds its towers when the works are gone', () => {
  const { s, depot, tower } = match();
  run(s, 240);
  for (const b of [...s.buildings]) if (b.type === 'boltshop' || b.type === 'sawmill') applyAction(s, { type: 'demolish', id: b.id });
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  tower.input.bolts = 0;
  run(s, 30);
  assert.equal(tower.input.bolts + depot.store.bolts, D.depot.store, 'nothing is lost on the way');
  assert.ok(tower.input.bolts >= D.depot.store - 1, `the tower got the store: ${tower.input.bolts}`);
});

test('a depot without a tower stores nothing; works and labs never take from a depot store', () => {
  const { s, depot, tower } = match();
  run(s, 240);
  applyAction(s, { type: 'demolish', id: tower.id });
  assert.deepEqual(depotGoods(s, depot), []);
  const stored = depot.store.bolts;
  const lab = applyAction(s, { type: 'build', building: 'lab', col: 6, row: 10 });
  assert.ok(lab.ok, lab.reason);
  for (const b of [...s.buildings]) if (b.type === 'boltshop') applyAction(s, { type: 'demolish', id: b.id });
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  run(s, 30);
  assert.equal(depot.store.bolts, stored, 'the lab leaves the depot store alone');
});

test('the switch: a depot stores only while its store is on; switched off it takes nothing and feeds what it has', () => {
  const { s, depot, tower } = match(false);
  assert.equal(depot.storeOn, false, 'the bare rule starts off (bot tests are measured without stores)');
  run(s, 240);
  assert.deepEqual(depot.store, {});
  assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: true }).ok);
  run(s, 240);
  assert.equal(depot.store.bolts, D.depot.store);
  assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: false }).ok);
  tower.input.bolts = 0;
  for (const b of [...s.buildings]) if (b.type === 'boltshop' || b.type === 'sawmill') applyAction(s, { type: 'demolish', id: b.id });
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  run(s, 30);
  assert.ok(tower.input.bolts >= D.depot.store - 1 && depot.store.bolts <= 1, 'the rest goes to the tower');
  assert.equal(applyAction(s, { type: 'setStore', id: tower.id, on: true }).ok, false);
});

test('old saves: depots get an empty store (v37 → v38)', () => {
  const { s } = match();
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 37;
  for (const b of old.buildings) if (b.type === 'depot') { delete b.store; delete b.storeOn; }
  const m = migrate(old);
  assert.equal(m.saveVersion, SAVE_VERSION);
  assert.deepEqual(m.buildings.find((b) => b.type === 'depot').store, {});
  assert.equal(m.buildings.find((b) => b.type === 'depot').storeOn, false);
  step(m, DT);
});

test('the panel shows the store in numbers and the next stage as before → after (DE and EN)', () => {
  const base = { kind: 'depot', level: 1, stages: 2, load: 0.2, loadLevel: 'ok', gold: 100,
    now: { radius: 3, throughput: 4, store: 12 }, next: { level: 2, cost: 50, radius: 4, throughput: 8, store: 24, tech: null } };
  const v = depotView({ ...base, store: { cap: 12, on: true, goods: [['bolts', 8]] } });
  assert.equal(v.store.button, 'Lager an');
  assert.equal(depotView({ ...base, store: { cap: 12, on: false, goods: [] } }).store.button, 'Lager einschalten');
  assert.deepEqual(v.store.rows, [{ good: 'bolts', text: '8 / 12' }]);
  assert.equal(v.store.label, 'Lager');
  assert.deepEqual(v.next.rows.at(-1), { key: 'store', label: 'Lager', from: 12, to: 24, unit: 'je Munition' });
  const empty = depotView({ ...base, store: { cap: 12, on: true, goods: [] } });
  assert.equal(empty.store.note, 'Kein Turm an diesem Depot. Das Lager bleibt leer.');
  assert.equal(depotView({ ...base, kind: 'hq', store: null }).store, null);
  const P = EN.config.panel.depot;
  assert.ok(P.storeLabel && P.storeUnit && P.storeNone && P.storeTip && P.storeOn && P.storeOff && P.storeOffTip);
});
