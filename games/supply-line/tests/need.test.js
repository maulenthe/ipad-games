// Bedarf sichtbar (Gesellschafter 20.12.): when a building counts as „lacks a good“ (src/sim/need.js) – the rule behind
// the red sign, its tip and the HUD row „Fehlt gerade“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';
import { needOf, needs, needGoods } from '../src/sim/need.js';
import { needTip } from '../src/needtip.js';

/** Builds `type` on the first tile that takes it (row by row) and returns the building. */
function build(s, type) {
  s.gold = 5000;
  for (let row = 0; row < s.world.rows; row++) {
    for (let col = 0; col < s.world.cols; col++) {
      const r = applyAction(s, { type: 'build', building: type, col, row });
      if (r.ok) return s.buildings.find((b) => b.id === r.id);
    }
  }
  throw new Error(`no spot for ${type}`);
}
const run = (s, seconds) => { for (let i = 0; i < seconds * 20; i++) step(s, 0.05); };
const emptyHq = (s) => { const hq = s.buildings.find((b) => b.type === 'hq'); for (const g in hq.store) hq.store[g] = 0; };

test('a workshop without a sawmill lacks wood; with a working sawmill it only waits', () => {
  const s = createState(1);
  const shop = build(s, 'boltshop');
  run(s, 1);
  assert.equal(shop.status, 'noInput');
  assert.equal(needOf(s, shop), 'wood');
  assert.deepEqual(needs(s), [{ id: shop.id, good: 'wood', tower: false }]);
  build(s, 'sawmill');
  run(s, 1); // the sawmill works on its first wood: the workshop still waits, but nothing is missing
  assert.equal(shop.status, 'noInput');
  assert.equal(needOf(s, shop), null);
  run(s, 30);
  assert.deepEqual(needs(s), []);
});

test('a tower in the build phase: a need only when its chain has a gap and no ammo is on its way', () => {
  const s = createState(1);
  emptyHq(s);
  const bow = build(s, 'crossbow');
  run(s, 1);
  assert.equal(bow.status, 'noAmmo');
  assert.equal(needOf(s, bow), 'bolts'); // no workshop, no sawmill
  build(s, 'sawmill');
  build(s, 'boltshop');
  run(s, 0.5);
  assert.equal(needOf(s, bow), null, 'the chain stands: the tower fills by itself');
  const full = createState(1); // start stock in the HQ: the first bolts are on their way
  const fed = build(full, 'crossbow');
  run(full, 1);
  assert.equal(needOf(full, fed), null);
});

test('a tower in a wave: empty is a need, low only when no ammo is on its way', () => {
  const s = createState(1);
  const bow = build(s, 'crossbow');
  build(s, 'sawmill');
  build(s, 'boltshop');
  s.phase = 'wave';
  bow.status = 'noAmmo';
  bow.incoming.bolts = 3;
  assert.equal(needOf(s, bow), 'bolts');
  bow.status = 'lowAmmo';
  assert.equal(needOf(s, bow), null);
  bow.incoming.bolts = 0;
  assert.equal(needOf(s, bow), 'bolts');
  bow.status = 'ok';
  assert.equal(needOf(s, bow), null);
});

test('no need for a building with its own sign: paused lab, building outside the network', () => {
  const s = createState(1);
  emptyHq(s);
  const lab = build(s, 'lab');
  run(s, 1);
  assert.equal(needOf(s, lab), 'bolts'); // no good of the lab is at hand
  applyAction(s, { type: 'pauseLab', id: lab.id, on: true });
  run(s, 0.2);
  assert.equal(needOf(s, lab), null);
  const shop = build(s, 'boltshop');
  shop.col = s.world.cols - 1; shop.row = 0; s.netRev += 1; // far from the HQ: out of the network
  run(s, 0.2);
  assert.equal(shop.status, 'offline');
  assert.equal(needOf(s, shop), null);
});

test('the HUD row: at most 3 goods, a good a tower lacks first, then the good most buildings lack', () => {
  const list = [
    { id: 1, good: 'wood', tower: false }, { id: 2, good: 'wood', tower: false }, { id: 3, good: 'ore', tower: false },
    { id: 4, good: 'coal', tower: false }, { id: 5, good: 'coal', tower: false }, { id: 6, good: 'coal', tower: false },
    { id: 7, good: 'bolts', tower: true },
  ];
  assert.equal(CONFIG.need.max, 3);
  assert.deepEqual(needGoods(list), [{ good: 'bolts', n: 1, id: 7 }, { good: 'coal', n: 3, id: 4 }, { good: 'wood', n: 2, id: 1 }]);
  assert.deepEqual(needGoods([]), []);
});

test('the tip: one sentence and one button that leads to the fix', () => {
  const s = createState(1);
  emptyHq(s);
  const shop = build(s, 'boltshop');
  run(s, 1);
  const tip = needTip(s, shop);
  assert.equal(tip.good, 'wood');
  assert.equal(tip.head, 'Holz fehlt');
  assert.match(tip.step, /Sägewerk/);
  assert.equal(tip.act, 'Bauen ›');
  assert.deepEqual(tip.go, { fix: shop.id });
  const bow = build(s, 'crossbow');
  run(s, 1);
  const t2 = needTip(s, bow);
  assert.equal(t2.head, 'Bolzen fehlen');
  assert.equal(t2.act, 'Kette bauen ›'); // the Kettenplan builds the whole chain with one tap
  assert.deepEqual(t2.go, { chain: 'crossbow' });
  assert.ok(t2.step.length <= 90, t2.step);
});
