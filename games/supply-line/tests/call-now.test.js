// QA 08.12. (Eisenkessel W14): who calls the wave at once sees what the call costs now – no old line of the last wave.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previewVerdict, callCost, lossText, forecastHead } from '../src/wavebar.js';
import { EN } from '../src/lang/en.js';

test('a running forecast is a grey „Prognose rechnet“, never the old amber „Munition knapp“', () => {
  const v = previewVerdict({ low: true }, { pending: true, ok: false, short: false, level: 'wait' });
  assert.deepEqual(v, { level: 'wait', text: '… Prognose rechnet' });
});

test('the wave button names the price of calling now when the forecast costs lives', () => {
  assert.equal(callCost(null), null, 'forecast still runs: no price');
  assert.equal(callCost({ ok: true, lives: 0 }), null);
  assert.equal(callCost({ ok: false, lives: 0, lost: 4 }), null, 'dry towers without lost lives hold');
  assert.equal(callCost({ ok: false, lives: 3 }), 'jetzt −3 ♥', 'POLISH QA 15.12.: ✗ only at a defeat');
  assert.equal(callCost({ ok: false, lives: 18, fatal: true }), 'jetzt ✗ Niederlage');
  // QA-SOFORT 14.12. (Frostsee W12): the range of the call-now copies (sim/forecast.js callRange)
  assert.equal(callCost({ ok: false, lives: 12, low: 0 }), 'jetzt 0 bis −12 ♥');
  assert.equal(callCost({ ok: false, lives: 12, low: 5 }), 'jetzt −5 bis −12 ♥');
  assert.equal(callCost({ ok: false, lives: 8, low: 8 }), 'jetzt −8 ♥', 'all copies agree: one number');
  assert.equal(callCost({ ok: false, lives: 19, fatal: true, low: 4 }), 'jetzt ✗ Niederlage möglich');
  assert.equal(callCost({ ok: false, lives: 19, fatal: true, low: 19, lowFatal: true }), 'jetzt ✗ Niederlage');
});

test('POLISH QA 17.12. (Kohlental W10): one wave, one number – folded line, open head and call button say the same', () => {
  const wait = { ok: false, lives: 1, low: 0 };
  assert.equal(lossText(wait), '0 bis −1 ♥');
  assert.equal(previewVerdict(null, { lives: 1, loss: lossText(wait), air: { type: 'flyer' } }).text.endsWith('· 0 bis −1 ♥'), true);
  assert.equal(forecastHead(wait, 20), 'Prognose: knapp · 0 bis −1 ♥');
  assert.equal(callCost({ ok: false, lives: 1 }, wait), 'jetzt 0 bis −1 ♥', 'calling now costs no more: the preview number');
  assert.equal(callCost({ ok: false, lives: 4, low: 2 }, wait), 'jetzt −2 bis −4 ♥', 'calling now costs more: its own number');
  assert.equal(callCost({ ok: false, lives: 20, fatal: true }, wait), 'jetzt ✗ Niederlage');
  assert.equal(callCost({ ok: false, lives: 2 }, { ok: true, lives: 0 }), 'jetzt −2 ♥', 'the wave holds when you wait');
  assert.equal(lossText({ lives: 20, fatal: true }), 'Niederlage');
  assert.equal(lossText({ lives: 20, fatal: true, low: 3 }), 'Niederlage möglich');
});

test('main.js + supplypreview.js: the preview waits for the forecast, the button gets the price; English texts exist', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const sp = readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  const body = sp.slice(sp.indexOf('function supplyPreview('), sp.indexOf('const c = supplyCheck(st);', sp.indexOf('function supplyPreview(')));
  assert.match(body, /if \(forecastable\(st\)\) return \{ pending: true/, 'pending before the fallback of the last wave');
  assert.match(main, /callCost\(callForecast\(\), nextForecast\(\)\)\);/); // QA-SOFORT 14.12.: the call-now copy where the forecast waits out
  for (const k of ['Prognose rechnet', 'Prognose rechnet …', 'jetzt ✗ Niederlage', 'jetzt {loss}', 'jetzt ✗ Niederlage möglich', '{a} bis −{n} ♥', 'Niederlage möglich']) assert.ok(EN.text[k], k);
});
