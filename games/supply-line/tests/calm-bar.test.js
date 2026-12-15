// POLISH (QA 15.12., Gletscher W20): „Bolzen: nur 11 % der Zeit leer“ stood over a red ammo bar. When the towers lack
// firepower, not ammo, the bar is grey (level 'calm') – the text and the bar say the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { createSupplyPreview } from '../src/supplypreview.js';

function preview(f) {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const run = createSupplyPreview({ fc: { shown: { wave: s.wave + 1, ...f } }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined });
  return run(s);
}

test('firepower is the cause: the ammo bar is grey', () => {
  const out = preview({ ok: false, lives: 3, lost: 11, list: [], demand: { good: 'bolts', made: 300, need: 776 } });
  assert.match(out.cause, /nur 11 % der Zeit leer/);
  assert.equal(out.need.level, 'calm');
});

test('ammo is the cause: the ammo bar stays red', () => {
  const out = preview({ ok: false, lives: 3, lost: 60, fullLives: 0, list: [], demand: { good: 'bolts', made: 300, need: 776 } });
  assert.doesNotMatch(out.cause ?? '', /nur .* % der Zeit leer/);
  assert.equal(out.need.level, 'low');
});
