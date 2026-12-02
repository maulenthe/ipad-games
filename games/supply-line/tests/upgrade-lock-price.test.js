// Art 2026-12-02: tower panel at 1180×820 – a locked upgrade names lock and price, the chain block is short.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { lockPrice } from '../src/sim/learn.js';
import { chainView } from '../src/ui.js';

test('locked upgrade button: lock and price („🔒 Welle 4 · 25 Gold“)', () => {
  const stage = CONFIG.maps.kohlental.campaign.learn.find((st) => st.opens.includes('upgrade'));
  const cost = CONFIG.buildings.crossbow.paths[0].tiers[0].cost;
  assert.equal(lockPrice(stage, cost), `🔒 Welle ${stage.when.after} · ${cost} Gold`);
  assert.equal(lockPrice('Forschung', 60), '🔒 Forschung · 60 Gold');
  assert.match(lockPrice({ when: { built: 'crossbow' } }, 10), /^🔒 nach .+ · 10 Gold$/);
  // Fits one line on the button of a path column (≤ 22 characters for wave locks up to 99 and prices up to 999).
  assert.ok(lockPrice({ when: { after: 12 } }, 999).length <= 22);
});

test('chain block: the fix carries the count for the icon („[Sägewerk] +2“)', () => {
  const v = chainView({ good: 'bolts', made: 60, need: 82, withUp: 91, fix: { types: ['sawmill', 'boltshop'], counts: [2, 1], gain: 40, cost: 75 } });
  assert.deepEqual(v.fix.types.map((t) => t.count), [2, 1]);
  assert.equal(v.fix.types[0].text, `+2 ${CONFIG.supply.plural.sawmill}`);
  assert.equal(v.fix.cost, 75);
  const one = chainView({ good: 'bolts', made: 60, need: 50, withUp: 70, fix: { types: ['sawmill'], gain: 30 } });
  assert.equal(one.fix.types[0].count, 1);
});
