// QA 07.12. (Kohlental Normal W10–W13): „Prognose: 4 % leer“ and a build advice although the wave costs no life.
// A wave that costs no life holds: the head says „✓ hält“, the dry share is one small line, no build step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdsView, previewVerdict } from '../src/wavebar.js';

test('a dry forecast without lost lives holds', () => {
  const v = holdsView({ ok: false, lives: 0, fatal: false, lost: 4, demand: { good: 'bolts', need: 531, made: 360 } });
  assert.equal(v.text, 'Prognose: ✓ hält');
  assert.equal(v.cause, 'Bolzen 4 % der Zeit leer · kostet kein ♥');
  // a share below 1 % still names 1 %, never „0 % leer“
  assert.match(holdsView({ ok: false, lives: 0, lost: 0, ammo: 'bolts' }).cause, /^Bolzen 1 %/);
  assert.equal(holdsView({ ok: false, lives: 0 }).cause, 'kostet kein ♥');
});

test('holdsView stays out of green and losing forecasts', () => {
  assert.equal(holdsView({ ok: true, lives: 0 }), null);
  assert.equal(holdsView({ ok: false, lives: 3, lost: 20 }), null);
  assert.equal(holdsView({ ok: false, lives: 20, fatal: true, lost: 20 }), null);
  assert.equal(holdsView(null), null);
});

test('the folded preview line of a holding wave is „✓ hält“', () => {
  // supplyPreview (supplypreview.js) hands a holding forecast over as ok: true, forecast: true
  assert.deepEqual(previewVerdict(null, { ok: true, forecast: true, lives: 0 }), { level: 'ok', text: '✓ hält' });
});
