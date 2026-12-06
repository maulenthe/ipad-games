// Säule 6 „dieselbe Karte für alle“: a locked map of the daily order is played as a guest map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { dailyOrder, dailyPlausible, orderFit } from '../src/sim/daily.js';
import { guestVictory, campaignOrder } from '../src/campaign.js';
import { scoreFrom } from '../src/sim/score.js';
import { scoreFactor } from '../src/sim/modifiers.js';
import { waveCount } from '../src/sim/waves.js';
import { level } from '../src/sim/difficulty.js';
import { BENCH } from '../src/sim/dailybench.js';

test('a guest victory counts its stars for the daily result but marks nothing new', () => {
  const v = guestVictory(20, 20, true);
  assert.equal(v.gained, 3);
  assert.equal(v.total - v.prev, 0, 'no talent points, no „Sterne auf dieser Karte: a → b“');
  assert.deepEqual(v.before, v.marks, 'the reveal shows no „neu“');
  assert.deepEqual(v.unlocked, []);
  assert.equal(v.guest, true);
  assert.equal(guestVictory(1, 20, false).gained, 1);
});

test('a guest win is a plausible result for every player of the order', () => {
  const date = new Date(Date.UTC(2026, 11, 6, 12));
  for (let d = 0; d < 15; d++) {
    const order = dailyOrder(new Date(date.getTime() + d * CONFIG.daily.dayMs), [CONFIG.defaultMap]);
    if (!order.guest) continue;
    const waves = waveCount({ rules: 'campaign', mapId: order.mapId });
    const lives = level(order.difficulty).lives;
    const stars = guestVictory(lives, lives, true).gained;
    const result = { date: order.date, mapId: order.mapId, wave: waves, lives, stars,
      points: scoreFrom(waves, lives, scoreFactor(order.modifiers)) };
    assert.equal(dailyPlausible(result), true, order.mapId);
    assert.equal(orderFit(dailyOrder(new Date(date.getTime() + d * CONFIG.daily.dayMs)), result), 'ok', 'fits the order of a finished campaign');
  }
});

test('the Werkmeister has a line for every map of the order', () => {
  for (const id of campaignOrder()) {
    for (const diff of CONFIG.daily.difficulties) {
      for (const mod of Object.keys(CONFIG.modifiers)) assert.ok(BENCH[id]?.[diff]?.[mod], `${id} ${diff} ${mod}`);
    }
  }
});

test('QA 06.12.: the end window of a daily order offers no endless (its points would count nowhere)', async () => {
  const { endlessOffered } = await import('../src/sim/endless.js');
  const order = dailyOrder(new Date(Date.UTC(2026, 11, 6, 12)), [CONFIG.defaultMap]);
  assert.equal(endlessOffered({ phase: 'won', endless: false, daily: null }), true, 'campaign victory: endless as before');
  assert.equal(endlessOffered({ phase: 'won', endless: false, daily: order }), false, 'daily victory: the result is final');
  assert.equal(endlessOffered({ phase: 'won', endless: false, daily: { ...order, guest: false } }), false);
  assert.equal(endlessOffered({ phase: 'lost', endless: false, daily: null }), false);
  assert.equal(endlessOffered({ phase: 'won', endless: true, daily: null }), false);
});
