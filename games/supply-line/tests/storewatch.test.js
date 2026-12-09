// QA SOFORT 09.12. (Kupferschlucht W12): „Das Arsenal wird nie voll – die Spulen fehlen.“ The depot window says when
// a store will not be full at the wave, and what makes more of the good; the call button counts per ammo good.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { storeTrend, watchStores } from '../src/storewatch.js';
import { slowStore } from '../src/infomodel.js';
import { depotView } from '../src/depotview.js';
import { depotCap } from '../src/sim/logistics.js';

const DT = 1 / CONFIG.sim.tickRate;
const run = (s, seconds) => { for (let i = 0; i < seconds / DT; i++) step(s, DT); };

/** Kohlental: chain A at the HQ (sawmills as given), an Arsenal depot south of it with one crossbow. */
function match(sawmills) {
  CONFIG.depotBranches = ['kohlental'];
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 5000;
  s.tech.depot2 = true;
  const build = (building, col, row) => {
    const r = applyAction(s, { type: 'build', building, col, row });
    assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
    return s.buildings.find((b) => b.id === r.id);
  };
  for (const [c, r] of sawmills) build('sawmill', c, r);
  build('boltshop', 10, 9);
  const depot = build('depot', 7, 11);
  build('crossbow', 5, 13);
  assert.ok(applyAction(s, { type: 'setStore', id: depot.id, on: true }).ok);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: 1 }).ok);
  run(s, 20); // the tower magazine is full, the works run
  depot.store.bolts = 0; // a fresh build phase after a wave that emptied the store
  s.countdown = CONFIG.waves.buildSeconds;
  return { s, depot };
}

/** The store part of the depot window (infomodel.js builds the same input). */
function window(s, depot) {
  const cap = depotCap(depot);
  return depotView({ kind: 'depot', level: 2, stages: 3, load: 0, loadLevel: 'ok', now: { radius: 3, throughput: 5, store: cap }, next: null, gold: 0,
    store: { cap, on: true, goods: [['bolts', depot.store.bolts]], slow: slowStore(s, depot) } }).store;
}

test('a store that gains too little in the build phase is slow, and the depot window says what helps', () => {
  const { s, depot } = match([[11, 7]]); // one sawmill: about 1 bolt per second, 48 do not fit into 30 s
  delete depot.store.bolts; // an emptied store may lack the key – the count starts at the build phase anyway
  watchStores(s);
  run(s, CONFIG.logistics.storeWatchSeconds + 2);
  const tr = storeTrend(s, depot, 'bolts');
  assert.ok(tr.gain > 0 && tr.slow, `slow: +${tr.gain} after ${CONFIG.logistics.storeWatchSeconds + 2} s`);
  const view = window(s, depot);
  assert.match(view.note, /^Bolzen: nur \+\d+ in dieser Bauphase\. Das Lager wird nicht voll\. Mehr Überschuss: \+1 Sägewerk$/, view.note);
});

test('a store that fills in time is not slow, a full one shows ✓, and waiting without countdown counts a normal build phase', () => {
  const { s, depot } = match([[11, 7], [12, 8]]);
  s.countdown = 1e6; // the countdown waits: plenty of time
  watchStores(s);
  run(s, CONFIG.logistics.storeWatchSeconds + 2);
  assert.equal(storeTrend(s, depot, 'bolts').slow, false);
  depot.store.bolts = depot.store.bolts > 0 ? depot.store.bolts : 0;
  s.hold = true; // tutorial hold: judged against a normal build phase, then every unfilled store is slow
  run(s, CONFIG.waves.buildSeconds);
  const tr = storeTrend(s, depot, 'bolts');
  assert.ok(tr.full || tr.slow, 'after a normal build phase: full or slow');
  depot.store.bolts = 48;
  assert.deepEqual(storeTrend(s, depot, 'bolts').full, true);
  const row = window(s, depot).rows.find((x) => x.good === 'bolts');
  assert.equal(row.text, '48 / 48 ✓');
});

test('no verdict in the first seconds; the count starts anew with each build phase', () => {
  const { s, depot } = match([[11, 7]]);
  watchStores(s);
  run(s, CONFIG.logistics.storeWatchSeconds - 1);
  assert.equal(storeTrend(s, depot, 'bolts').slow, false, 'no verdict in the first seconds');
  run(s, 4);
  assert.ok(storeTrend(s, depot, 'bolts').gain > 0);
  s.wave += 1; // next build phase
  assert.equal(storeTrend(s, depot, 'bolts').gain, 0);
});
