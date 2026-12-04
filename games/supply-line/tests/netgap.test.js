// Netz verständlich (Gesellschafter 03.12.): one network state, one cause, one step.
// Teil 1: a gap in the network shows a dashed line to the network and a ghost depot that closes it.
// Teil 3: before a tower runs dry it says how long its ammo lasts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding, checkPlacement } from '../src/sim/buildings.js';
import { getNetwork, networkWith, netRadius, centerOf, linkKey } from '../src/sim/network.js';
import { netGaps, gapFor, gapText, gapAlert, netReach } from '../src/netgap.js';
import { createFlowSampler, ammoLeftSeconds } from '../src/flow.js';

/** Kohlental: HQ (centre 9,8) → depot A → depot B → depot C, a crossbow next to C. */
function chain() {
  const s = createState(1);
  const add = (type, col, row) => {
    assert.ok(checkPlacement(s, type, col, row).ok, `${type} ${col},${row}`);
    const b = makeBuilding(s, type, col, row);
    s.buildings.push(b);
    s.netRev += 1;
    return b;
  };
  const hq = s.buildings[0];
  const A = add('depot', 12, 6);
  const B = add('depot', 15, 6);
  const C = add('depot', 18, 6);
  const bow = add('crossbow', 19, 7);
  return { s, hq, A, B, C, bow };
}
const drop = (s, b) => { s.buildings = s.buildings.filter((x) => x !== b); s.netRev += 1; };

test('a connected network has no gap', () => {
  const { s } = chain();
  assert.deepEqual(netGaps(s), []);
  assert.equal(gapAlert(netGaps(s)), null);
});

test('a demolished depot: one gap, the ghost depot closes it, the line ends on the network edge', () => {
  const { s, A, B, C, bow } = chain();
  drop(s, B);
  const net = getNetwork(s);
  assert.equal(net.online(C), false);
  assert.equal(net.online(bow), false);
  const gaps = netGaps(s);
  assert.equal(gaps.length, 1);
  const g = gaps[0];
  assert.equal(g.kind, 'depot');
  assert.deepEqual([...g.ids].sort(), [C.id, bow.id].sort());
  // The ghost stands on a free tile in the network and brings both online.
  assert.ok(checkPlacement(s, 'depot', g.spot.col, g.spot.row).ok);
  const after = networkWith(s, { id: -1, type: 'depot', col: g.spot.col, row: g.spot.row, level: 1 });
  assert.ok(after.online(C) && after.online(bow));
  // One line: from the unlinked depot (the crossbow stands behind it) to the edge of depot A.
  assert.equal(g.lines.length, 1);
  const l = g.lines[0];
  assert.equal(l.id, C.id);
  const a = centerOf(A);
  assert.ok(Math.abs(Math.hypot(l.x2 - a.x, l.y2 - a.y) - netRadius(s, A)) < 1e-9, 'ends on the edge of A');
  assert.ok(l.d > 0);
  // Panel, map label and map line say the same.
  assert.equal(gapFor(s, bow), g);
  const tx = gapText(g);
  assert.equal(tx.status, 'Kein Weg zum HQ');
  assert.match(tx.label, /baue ein Depot hier/);
  assert.equal(tx.act, 'Depot setzen ›');
  assert.equal(gapAlert(gaps).text, '2 Gebäude ohne Weg zum HQ');
});

test('a long gap: a chain of ghost depots, each one step closer', () => {
  const { s, A, B, C, bow } = chain();
  drop(s, A);
  drop(s, B);
  const gaps = netGaps(s);
  assert.ok(gaps.length >= 2 && gaps.length <= CONFIG.netGap.maxGaps);
  assert.ok(gaps.every((g) => g.spot), 'every step has its ghost');
  const spots = new Set(gaps.map((g) => `${g.spot.col},${g.spot.row}`));
  assert.equal(spots.size, gaps.length, 'no ghost twice');
  // The first ghost is the step to take now – both buildings point to it.
  assert.equal(gapFor(s, C), gaps[0]);
  assert.equal(gapFor(s, bow), gaps[0]);
  // With all ghosts built the buildings are online again.
  let vs = s;
  for (const [k, g] of gaps.entries()) vs = { ...vs, buildings: [...vs.buildings, { id: -10 - k, type: 'depot', col: g.spot.col, row: g.spot.row, level: 1 }], netRev: -10 - k };
  assert.ok(getNetwork(vs).online(C) && getNetwork(vs).online(bow));
  // No line is drawn twice.
  const lineIds = gaps.flatMap((g) => g.lines.map((l) => l.id));
  assert.equal(new Set(lineIds).size, lineIds.length);
});

test('a cut link is no gap to build: no ghost, the panel says when it flows again', () => {
  const { s, hq, A, C } = chain();
  s.cuts = { [linkKey(hq.id, A.id)]: 17.2 };
  s.netRev += 1;
  assert.equal(getNetwork(s).online(C), false);
  const gaps = netGaps(s);
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].kind, 'cut');
  assert.equal(gaps[0].spot, null);
  assert.equal(gapAlert(gaps), null, 'the saboteur line speaks for the cut');
  const tx = gapText(gapFor(s, C));
  assert.equal(tx.status, 'Verbindung gekappt');
  assert.match(tx.step, /In 18 s fließt es wieder/);
  assert.equal(tx.act, null);
});

test('netReach: a point inside the network reaches it, a far point names the missing tiles', () => {
  const { s, hq } = chain();
  const c = centerOf(hq);
  assert.equal(netReach(s, c.x + 1, c.y).d, 0);
  const far = netReach(s, 30.5, 8.5);
  assert.ok(far.d > 0);
  assert.equal(netReach(s, 30.5, 8.5, 10).d, Math.max(0, far.d - (10 - 3)), 'a big own radius closes more');
});

test('one word for „not connected“: the old phrases are gone from the panel', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const old of ['Nicht im Netz', 'Außerhalb des Netzes', 'Nicht mit dem Netz verbunden']) assert.ok(!main.includes(`t('${old}')`), old);
  const plan = readFileSync(new URL('../src/netplan.js', import.meta.url), 'utf8');
  assert.ok(!plan.includes('Nicht mit dem HQ verbunden'));
});

test('ammo pre-warning: seconds left from the falling stock, rounded, only in the warning window', () => {
  const A = CONFIG.ammoSoon;
  assert.equal(ammoLeftSeconds(10, 0.25, A), 40);
  assert.equal(ammoLeftSeconds(10, 0.24, A), 40, '41.7 s → 40');
  assert.equal(ammoLeftSeconds(10, 0.2, A), null, '50 s: no warning yet');
  assert.equal(ammoLeftSeconds(10, 0, A), null, 'the stock does not fall');
  assert.equal(ammoLeftSeconds(10, -1, A), null, 'the stock grows');
  assert.equal(ammoLeftSeconds(1, 1, A), null, 'about to run dry: the empty warning follows');
  assert.equal(ammoLeftSeconds(1, 0.2, A), 5, 'never below one step');
});

test('flow.drain measures how fast a stock falls', () => {
  const flow = createFlowSampler();
  const b = { id: 1, used: {}, made: {}, input: { bolts: 20 } };
  const st = { time: 0, buildings: [b] };
  for (let s = 0; s <= 30; s++) { st.time = s; b.input.bolts = 20 - s * 0.5; flow.sample(st); }
  assert.ok(Math.abs(flow.drain(st, b, 'bolts', 20, 6) - 0.5) < 1e-9);
  st.time = 31;
  const fresh = createFlowSampler();
  fresh.sample(st);
  assert.equal(fresh.drain(st, b, 'bolts', 20, 6), null, 'too little data');
});
