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

test('QA-SOFORT 16.12. (Gletscher W21): a holding forecast with dry towers names the condition first', async () => {
  const { createSupplyPreview } = await import('../src/supplypreview.js');
  const { FORECAST_OK_HINT } = await import('../src/wavebar.js');
  const st = { wave: 20, lives: 2, buildings: [], mapId: 'gletscher', netRev: 0 };
  const f = { wave: 21, ok: false, lives: 0, fatal: false, lost: 16, demand: { good: 'grenades', need: 90, made: 76 } };
  const run = (now) => createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, callForecast: () => now })(st);
  const out = run({ wave: 21, fatal: true, lives: 2 });
  assert.equal(out.text, 'Prognose: ✓ hält');
  assert.equal(out.cond, FORECAST_OK_HINT, '„… wenn du die Bauphase abwartest“ first, as beside „jetzt ✗ Niederlage“');
  assert.equal(out.cause, 'Granaten 16 % der Zeit leer · kostet kein ♥');
  // POLISH (QA 16.12., Eisenkessel W12): calling now holds too – the condition has no contrast and stays away
  assert.equal(run({ wave: 21, fatal: false, lives: 0 }).cond, undefined);
  assert.equal(run(null).cond, undefined, 'the call-now copies still run');
});

test('POLISH (QA 16.12.): a green forecast names the condition only when calling now costs lives', async () => {
  const { createSupplyPreview } = await import('../src/supplypreview.js');
  const { FORECAST_OK_HINT } = await import('../src/wavebar.js');
  const st = { wave: 11, lives: 20, buildings: [], mapId: 'eisenkessel', netRev: 0 };
  const f = { wave: 12, ok: true, lives: 0, fatal: false };
  const run = (now) => createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, callForecast: () => now })(st);
  const calm = run({ wave: 12, fatal: false, lives: 0 });
  assert.equal(calm.text, 'Prognose: ✓ hält');
  assert.equal(calm.cond, undefined);
  assert.equal(calm.hint, null, 'no second line beside a call button without „jetzt ✗“');
  assert.equal(run({ wave: 12, fatal: false, lives: 4 }).cond, FORECAST_OK_HINT, 'jetzt ✗ −4 ♥');
});

test('QA-SOFORT 16.12. (Gletscher W20): „14 von 16 ♥ bleiben“ names the condition when calling now costs more', async () => {
  const { createSupplyPreview } = await import('../src/supplypreview.js');
  const { FORECAST_OK_HINT } = await import('../src/wavebar.js');
  const st = { wave: 19, lives: 16, buildings: [], mapId: 'gletscher', netRev: 0 };
  const f = { wave: 20, ok: false, lives: 2, fatal: false, lost: 30, demand: { good: 'grenades', need: 90, made: 60 } };
  const run = (now) => createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, callForecast: () => now })(st);
  assert.equal(run({ wave: 20, fatal: true, lives: 16 }).cond, FORECAST_OK_HINT, 'jetzt ✗ Niederlage');
  assert.equal(run({ wave: 20, fatal: false, lives: 9 }).cond, FORECAST_OK_HINT, 'jetzt ✗ −9 ♥');
  assert.equal(run({ wave: 20, fatal: false, lives: 2 }).cond, undefined, 'calling now costs the same: no extra line');
  assert.equal(run(null).cond, undefined, 'the call-now copies still run');
  f.fatal = true;
  assert.equal(run({ wave: 20, fatal: true, lives: 16 }).cond, undefined, 'a defeat either way needs no condition');
});
