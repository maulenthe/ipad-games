// Netz verständlich Teil 2 + 4 (Gesellschafter 03.12.): tapping a factory, the lab or the hall shows where its input
// comes from and, when nothing arrives, the one reason and the one step (src/feedcause.js) – the same model as the
// tower row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding, checkPlacement } from '../src/sim/buildings.js';
import { getNetwork } from '../src/sim/network.js';
import { feedCause, feedGood } from '../src/feedcause.js';

/** Places `type` on the first free spot (row by row) that is (or, without placement check, is not) in the network. */
function place(s, type, online = true) {
  for (let r = 0; r < s.world.rows; r++) {
    for (let c = 0; c < s.world.cols; c++) {
      if (online && !checkPlacement(s, type, c, r).ok) continue;
      const b = makeBuilding(s, type, c, r);
      s.buildings.push(b);
      s.netRev += 1;
      if (getNetwork(s).online(b) === online) return b;
      s.buildings.pop();
      s.netRev += 1;
    }
  }
  throw new Error(`no spot for ${type}`);
}

test('a workshop without a sawmill: „Holz fehlt“, the step builds a sawmill', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.good, 'wood');
  assert.equal(f.kind, 'chain');
  assert.deepEqual(f.row.slice(0, 2), ['Engpass', 'Holz fehlt']);
  assert.match(f.step, /Sägewerk/);
  assert.equal(f.act, 'Bauen ›');
  assert.deepEqual(f.target, { tool: 'sawmill' });
});

test('a sawmill outside the network: the step places a depot at the sawmill', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  const mill = place(s, 'sawmill', false);
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.kind, 'chain');
  assert.equal(f.row[1], 'Holz kommt nicht an');
  assert.equal(f.act, 'Depot setzen ›');
  assert.deepEqual(f.target, { gap: mill.id });
});

test('a sawmill that makes too little: „Zu wenig Holz“, the step builds one more', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  const mill = place(s, 'sawmill');
  mill.output.wood = 0;
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.kind, 'short');
  assert.equal(f.row[1], 'Zu wenig Holz');
  assert.equal(f.step, 'Zu wenig Holz: baue ein Sägewerk.');
  assert.deepEqual(f.target, { tool: 'sawmill' });
  // The route on the map leads from the sawmill to the workshop.
  assert.equal(f.route.src, mill);
  assert.ok(f.route.pts.length >= 4);
});

test('QA 05.12.: a working sawmill with an empty output – the wood comes, no build tip', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  const mill = place(s, 'sawmill');
  mill.output.wood = 0;
  mill.status = 'working';
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.kind, 'wait');
  assert.match(f.row[1], /^Sägewerk · .* · unterwegs$/);
  assert.equal(f.step, null);
  assert.equal(f.act, null);
  mill.status = 'ok'; // the sawmill does not work: now one more sawmill is the step
  assert.equal(feedCause(s, shop).kind, 'short');
});

test('wood on the way: the source and „unterwegs“, no step', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  const mill = place(s, 'sawmill');
  mill.output.wood = 2;
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.kind, 'wait');
  assert.equal(f.row[0], 'Nachschub');
  assert.match(f.row[1], /^Sägewerk · .* · unterwegs$/);
  assert.equal(f.step, null);
  // A working workshop only names its source.
  shop.status = 'working';
  const ok = feedCause(s, shop);
  assert.equal(ok.kind, 'ok');
  assert.doesNotMatch(ok.row[1], /unterwegs/);
});

test('a busy HQ on the way: the same step as the tower warning, the button opens the HQ', () => {
  const s = createState(1);
  const hq = s.buildings[0];
  const shop = place(s, 'boltshop');
  const mill = place(s, 'sawmill');
  mill.output.wood = 2;
  hq.load = 10;
  shop.status = 'noInput';
  const f = feedCause(s, shop);
  assert.equal(f.kind, 'node');
  assert.equal(f.row[0], 'Engpass');
  assert.match(f.row[1], /^HQ (aus|über)lastet$/);
  assert.equal(f.step, 'Der Vorrat ist da, aber das HQ liefert zu langsam. Baue das HQ aus.');
  assert.deepEqual(f.target, { id: hq.id });
  // Nobody holds wood: the busy HQ has nothing to carry – the cause is the sawmill, not the HQ.
  mill.output.wood = 0;
  hq.store.wood = 0;
  assert.equal(feedCause(s, shop).kind, 'short');
});

test('the lab waits behind the towers: „Türme zuerst“ and the maker of the ammo', () => {
  const s = createState(1);
  const shop = place(s, 'boltshop');
  place(s, 'sawmill').output.wood = 2;
  place(s, 'crossbow');
  const lab = place(s, 'lab');
  assert.equal(feedGood(s, lab), 'bolts', 'the workshop makes bolts: the lab follows them');
  shop.output.bolts = 0;
  s.buildings[0].store.bolts = 0;
  lab.status = 'noInput';
  const f = feedCause(s, lab);
  assert.equal(f.kind, 'short');
  assert.equal(f.row[1], 'Türme zuerst · zu wenig Bolzen');
  assert.equal(f.step, 'Türme haben Vorrang. Zu wenig Bolzen: baue eine Werkstatt.');
  assert.deepEqual(f.target, { tool: 'boltshop' });
});

test('a smelter names the input it lacks, not the one it has', () => {
  const s = createState(1);
  s.tech = { ...(s.tech ?? {}) };
  const sm = makeBuilding(s, 'smelter', 0, 0);
  sm.input.ore = 3;
  sm.input.coal = 0;
  assert.equal(feedGood(s, sm), 'coal');
  sm.input.coal = 2;
  sm.input.ore = 0;
  assert.equal(feedGood(s, sm), 'ore');
});

test('buildings without inputs and buildings outside the network', () => {
  const s = createState(1);
  assert.equal(feedCause(s, s.buildings[0]), null, 'the HQ takes no goods');
  const shop = place(s, 'boltshop', false);
  assert.equal(feedCause(s, shop).kind, 'gap', 'netgap.js speaks for a building without a route');
  assert.equal(feedCause(s, shop).row, null);
});
