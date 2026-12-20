// Wellen-Aufträge (Gesellschafter 20.12.): one small order before every wave (src/sim/orders.js) – which orders fit,
// when one is met, what it pays, and that a match without a claim plays as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { migrate } from '../src/sim/migrate.js';
import { CONFIG } from '../src/config.js';
import { orderOffers, rollOrder, orderReward, orderProgress, hqStock } from '../src/sim/orders.js';
import { orderModel, orderText, rewardText } from '../src/orderline.js';
import { EN } from '../src/lang/en.js';

const O = CONFIG.orders;
const tick = (s, n = 1) => { for (let i = 0; i < n; i++) step(s, 0.05); };
/** Builds `type` on the free tile nearest to (nearCol, nearRow) – default: the first tile row by row. */
function build(s, type, nearCol = 0, nearRow = 0) {
  const tiles = [];
  for (let row = 0; row < s.world.rows; row++) for (let col = 0; col < s.world.cols; col++) tiles.push([col, row]);
  tiles.sort((a, b) => Math.hypot(a[0] - nearCol, a[1] - nearRow) - Math.hypot(b[0] - nearCol, b[1] - nearRow));
  s.gold += 1000;
  for (const [col, row] of tiles) {
    const r = applyAction(s, { type: 'build', building: type, col, row });
    if (r.ok) { s.gold -= 1000; return s.buildings.find((b) => b.id === r.id); }
  }
  throw new Error(`no spot for ${type}`);
}
/** Runs the match to the end of wave `n` (the enemies get no chance: lives stay high unless `hurt`). */
function toWaveEnd(s, n) {
  for (let i = 0; i < 200000 && !(s.wave === n && s.phase !== 'wave'); i++) {
    if (s.phase === 'build') applyAction(s, { type: 'startWave' });
    step(s, 0.05);
  }
  assert.equal(s.wave, n);
}

test('no order before wave 2; after wave 1 the match hands out one order for wave 2', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(s.order, null);
  s.lives = 500;
  toWaveEnd(s, 1);
  assert.equal(s.phase, 'build');
  assert.equal(s.order.wave, O.fromWave);
  assert.ok(O.kinds.includes(s.order.kind));
  assert.deepEqual(s.order.reward, orderReward(s.order.kind, 2));
});

test('offers fit the state: kills only with a second tower type, fed only with 3 towers, stock while the store has room', () => {
  const s = createState(1);
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.store.bolts = 12;
  assert.deepEqual(orderOffers(s).map((o) => o.kind), ['clean', 'stock']); // classic start: only the crossbow is open
  assert.deepEqual(orderOffers(s)[1], { kind: 'stock', good: 'bolts', need: 35 }); // 12 now + 20, in steps of 5
  hq.store.bolts = 0;
  assert.equal(orderOffers(s)[1].need, O.stock.min);
  hq.store.bolts = 150; // 170 would not fit into 80 % of the store (200)
  assert.deepEqual(orderOffers(s).map((o) => o.kind), ['clean']);
  hq.store.bolts = 12;
  for (let i = 0; i < 3; i++) build(s, 'crossbow');
  assert.deepEqual(orderOffers(s).map((o) => o.kind), ['clean', 'stock', 'fed']);
  s.tech.chainB = true;
  const kills = orderOffers(s).find((o) => o.kind === 'kills');
  assert.equal(kills.tower, 'mortar'); // the open tower type the player has not built
  assert.ok(kills.need >= O.kills.min);
});

test('the pick is fixed by seed and wave, never the same kind twice in a row, and leaves state.rng alone', () => {
  const a = createState(7);
  const b = createState(7);
  const rng = a.rng;
  let last = null;
  for (let w = 1; w < 12; w++) {
    a.wave = w; b.wave = w;
    rollOrder(a); rollOrder(b);
    assert.deepEqual(a.order, b.order);
    assert.notEqual(a.order.kind, last);
    last = a.order.kind;
  }
  assert.equal(a.rng, rng);
});

test('clean: a wave without a loss pays gold once; a lost life breaks the order and costs nothing', () => {
  const s = createState(1);
  s.wave = 1;
  s.order = { wave: 2, kind: 'clean', need: 0, got: 0, failed: false, done: false, reward: orderReward('clean', 2) };
  for (let i = 0; i < 4; i++) build(s, 'crossbow', 8, 5); // at the road north of the HQ (Kohlental)
  build(s, 'sawmill'); build(s, 'boltshop');
  toWaveEnd(s, 2);
  assert.equal(s.orderPay?.gold, orderReward('clean', 2).gold, 'four crossbows hold wave 2');
  const gold = s.gold;
  assert.deepEqual(applyAction(s, { type: 'claimOrder' }), { ok: true, gold: orderReward('clean', 2).gold, fp: 0, kind: 'clean' });
  assert.equal(s.gold, gold + orderReward('clean', 2).gold);
  assert.equal(applyAction(s, { type: 'claimOrder' }).ok, false, 'paid once');
  assert.equal(s.order.wave, 3, 'the next order waits');

  const lost = createState(1);
  lost.wave = 1; lost.lives = 500;
  lost.order = { wave: 2, kind: 'clean', need: 0, got: 0, failed: false, done: false, reward: orderReward('clean', 2) };
  const before = lost.gold;
  toWaveEnd(lost, 2); // no tower: every enemy gets through
  assert.equal(lost.orderPay, null);
  assert.equal(applyAction(lost, { type: 'claimOrder' }).ok, false);
  assert.ok(lost.gold >= before, 'a missed order takes nothing away');
});

test('stock counts the HQ store at the end of the wave and pays research points; kills is met at its number', () => {
  const s = createState(1);
  s.lives = 500;
  build(s, 'sawmill'); build(s, 'boltshop');
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.store.bolts = 0;
  s.wave = 1;
  s.order = { wave: 2, kind: 'stock', good: 'bolts', need: 30, got: 0, failed: false, done: false, reward: orderReward('stock', 2) };
  applyAction(s, { type: 'startWave' });
  tick(s, 20 * 20); // the first bolts reach the HQ store after some seconds
  assert.ok(s.order.got > 0 && s.order.got < 30, `got ${s.order.got}`);
  assert.equal(orderProgress(s.order).state, 'open');
  toWaveEnd(s, 2); // no tower fires: the chain fills the store
  assert.ok(hqStock(s, 'bolts') >= 30);
  const fp = s.fp;
  assert.equal(applyAction(s, { type: 'claimOrder' }).fp, orderReward('stock', 2).fp);
  assert.equal(s.fp, fp + orderReward('stock', 2).fp);

  const low = createState(1); // no chain: the store stays under the number
  low.lives = 500;
  low.buildings.find((b) => b.type === 'hq').store.bolts = 5;
  low.wave = 1;
  low.order = { wave: 2, kind: 'stock', good: 'bolts', need: 30, got: 0, failed: false, done: false, reward: orderReward('stock', 2) };
  toWaveEnd(low, 2);
  assert.equal(low.orderPay, null);

  const k = createState(1);
  for (let i = 0; i < 3; i++) build(k, 'crossbow', 8, 5);
  k.wave = 1;
  k.order = { wave: 2, kind: 'kills', tower: 'crossbow', need: 3, got: 0, failed: false, done: false, reward: orderReward('kills', 2) };
  applyAction(k, { type: 'startWave' });
  for (let i = 0; i < 20 * 60 && !k.order.done; i++) tick(k);
  assert.equal(k.phase, 'wave', 'met in the wave, the moment the third enemy falls');
  assert.deepEqual(orderProgress(k.order), { share: 1, state: 'done' });
  toWaveEnd(k, 2);
  assert.equal(k.orderPay?.kind, 'kills');
});

test('fed: a tower that stands empty for 2 s breaks the order', () => {
  const s = createState(1);
  s.lives = 500;
  const bows = [0, 1, 2].map(() => build(s, 'crossbow'));
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  for (const b of bows) b.input.bolts = 0;
  s.wave = 1;
  s.order = { wave: 2, kind: 'fed', need: 0, got: 0, failed: false, done: false, reward: orderReward('fed', 2) };
  applyAction(s, { type: 'startWave' });
  tick(s, 20 * (O.fed.drySeconds + 1));
  assert.equal(s.order.failed, true);
  assert.deepEqual(orderProgress(s.order), { share: 0, state: 'failed' });
});

test('the reward is small against the wave bonus and grows with the wave', () => {
  for (const w of [2, 10, 20]) {
    const bonus = CONFIG.waves.bonusBase + CONFIG.waves.bonusPerWave * w;
    const r = orderReward('clean', w);
    assert.ok(r.gold > 0 && r.gold <= bonus, `wave ${w}: ${r.gold} of ${bonus}`);
    assert.equal(r.gold % 5, 0);
    assert.ok(orderReward('stock', w).fp > 0);
  }
  assert.ok(orderReward('clean', 20).gold > orderReward('clean', 2).gold);
});

test('a save from before the orders loads: no order until the next wave end', () => {
  const old = createState(3);
  old.saveVersion = 47;
  delete old.order; delete old.orderPay;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.order, null);
  assert.equal(s.orderPay, null);
  s.lives = 500;
  toWaveEnd(s, 1);
  assert.ok(s.order);
});

test('HUD line: German and English words for every kind, the count only in its wave', () => {
  const s = createState(1);
  s.wave = 1;
  assert.equal(orderModel(s), null);
  s.buildings.find((b) => b.type === 'hq').store.bolts = 12;
  s.order = { wave: 2, kind: 'stock', good: 'bolts', need: 40, got: 0, failed: false, done: false, reward: { fp: 11 } };
  assert.deepEqual(orderModel(s), { key: '2|stock|wait|12/40', text: 'Beende die Welle mit 40 Bolzen im HQ', pay: '+11 FP', share: 0.3, state: 'wait', count: '12/40' });
  s.order = { wave: 2, kind: 'kills', tower: 'crossbow', need: 5, got: 0, failed: false, done: false, reward: { gold: 15 } };
  assert.equal(orderModel(s).count, '', 'a kills order counts only in its wave');
  s.phase = 'wave'; s.wave = 2; s.order.got = 2;
  assert.equal(orderModel(s).count, '2/5');
  assert.equal(orderModel(s).share, 0.4);
  s.order = { wave: 2, kind: 'clean', need: 0, got: 0, failed: true, done: false, reward: { gold: 15 } };
  assert.equal(orderModel(s).state, 'failed');
  assert.equal(orderModel(s).share, 0);
  assert.equal(orderText({ kind: 'kills', tower: 'mortar', need: 6 }), 'Dampfmörser: besiege 6 Gegner');
  assert.equal(orderText({ kind: 'clean' }), 'Halte die Welle ohne Verlust');
  assert.equal(orderText({ kind: 'fed' }), 'Kein Turm steht leer');
  assert.equal(rewardText({ gold: 20 }), '+20 Gold');
  for (const de of ['Beende die Welle mit {n} {good} im HQ', '{tower}: besiege {n} Gegner', 'Kein Turm steht leer', 'Halte die Welle ohne Verlust', 'Auftrag', 'verfehlt',
    '+{n} FP', '+{n} Gold', 'Auftrag erfüllt: {pay}', 'Kein Auftrag erfüllt']) assert.ok(EN.text[de], `English for „${de}“`);
});
