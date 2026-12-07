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

test('QA-Spaß 06.12.: the telegram of a guest map warns of enemies that come earlier than the player knows them', async () => {
  const { guestFoes } = await import('../src/sim/daily.js');
  const { foeText } = await import('../src/daily-ui.js');
  // Rostfluss for a newcomer (only Kohlental): Panzerkäfer in wave 5, on Kohlental not before wave 8.
  assert.deepEqual(guestFoes({ mapId: 'rostfluss' }, ['kohlental']), [{ type: 'beetle', wave: 5, usual: 8 }]);
  // Enemies never met carry usual null; never more than guestFoesMax lines.
  const far = guestFoes({ mapId: 'hafenfestung' }, ['kohlental']);
  assert.ok(far.length <= CONFIG.daily.guestFoesMax);
  assert.ok(far.some((f) => f.type === 'convoy' && f.usual === null));
  // One wave earlier is no surprise; an unlocked map warns of nothing.
  assert.ok(guestFoes({ mapId: 'frostsee' }, campaignOrder().slice(0, 10)).every((f) => f.type !== 'flyer'));
  assert.deepEqual(guestFoes({ mapId: 'rostfluss' }, ['kohlental', 'rostfluss']), []);
  const line = foeText({ wave: 5, usual: 8, name: 'Panzerkäfer', counter: 'baue Mörser' });
  assert.match(line, /Welle 5: Panzerkäfer · sonst erst ab Welle 8 · baue Mörser · STOP/);
  assert.match(foeText({ wave: 4, usual: null, name: 'Tross', counter: 'x' }), /neu für dich/);
});

test('POLISH 1 (QA 06.12.): the warning line prices the counter chain and says when to save', async () => {
  const { counterPrice } = await import('../src/sim/stats.js');
  const { createState } = await import('../src/sim/state.js');
  const { foeText, priceText } = await import('../src/daily-ui.js');
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  // Mörser chain: Erzmine 40 + Zeche 40 + Schmelze 55 + Gießerei 55 + Mörser 90.
  assert.deepEqual(counterPrice(s, 'beetle'), { tower: 'mortar', raw: ['ore', 'coal'], gold: 280 });
  // Flak chain on Frostsee names all three raw goods; advice without a new chain has no price.
  assert.deepEqual(counterPrice(createState(1, 'frostsee', 'normal', 'campaign'), 'flyer').raw.sort(), ['coal', 'gas', 'ore']);
  assert.equal(counterPrice(s, 'convoy'), null);
  assert.equal(counterPrice(createState(1, 'kohlental', 'normal', 'campaign'), 'beetle'), null, 'no mortar on map 1');
  const line = foeText({ wave: 5, usual: 8, name: 'Panzerkäfer', counter: 'baue Mörser', price: counterPrice(s, 'beetle') });
  assert.match(line, /Mörser braucht Erz \+ Kohle, ≈ 280 Gold · spare ab Welle 2 · STOP$/);
  assert.equal(priceText({ tower: 'mortar', raw: [], gold: 94 }, 2), 'Mörser ≈ 90 Gold · spare ab Welle 1 · STOP');
});
