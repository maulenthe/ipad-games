// Clean-Pass 2026-12-03 (QA Kohlental W6, 5 crossbows, 486 gold): the forecast row says „zu wenig Feuerkraft: baue eine
// Armbrust mehr am Pfad“, the reach chip said „knapp · Baue eine Armbrust näher am Pfad · 486 Gold frei“ – one advice
// twice, in two words. And „12 s · knapp · gut ab 12 s“ for 11.6 s.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coverStep, coverSeconds, livesCause } from '../src/wavebar.js';
import { previewCoverShown } from '../src/ui.js';

const FAIR = { seconds: 11.6, goal: 12, low: false, level: 'fair', advice: 'crossbow', gold: { gold: 486, towers: 9 }, checked: 'crossbow' };
const f = { ok: true, lives: 14 };
const loss = { ok: false, short: false, lives: 14, level: 'low', forecast: true, cause: livesCause(f, 'crossbow') };

test('a forecast row with cause and step takes the advice; the reach chip keeps value and guide only', () => {
  assert.match(loss.cause, /Armbrust mehr am Pfad/);
  const step = coverStep(FAIR, loss);
  assert.deepEqual(step, { advice: null, gold: null });
  // Without a step the chip waits behind „Details“.
  assert.equal(previewCoverShown(FAIR, step), false);
});

test('a short reach (red) keeps its own advice; the forecast row then only names the reach', () => {
  const low = { ...FAIR, seconds: 6.2, low: true, level: 'low', advice: 'depot' };
  const row = { ...loss, cause: livesCause(f, 'crossbow', true) };
  assert.doesNotMatch(row.cause, /baue/);
  assert.equal(coverStep(low, row).advice, 'depot');
});

test('without lost lives the reach chip still advises (trial proved the step)', () => {
  const fair = { ok: false, short: false, level: 'fair', forecast: true, lives: 0, cause: null };
  assert.equal(coverStep(FAIR, fair).advice, 'crossbow');
});

test('seconds are cut to whole seconds, so value and level match', () => {
  assert.equal(coverSeconds({ seconds: 11.6 }), 11);
  assert.equal(coverSeconds({ seconds: 12 }), 12);
  assert.equal(coverSeconds({ seconds: 11.999 }), 11);
  assert.equal(coverSeconds({ seconds: 12 - 1e-12 }), 12, 'float noise of a whole value');
  assert.equal(coverSeconds(null), null);
  // Level „fair“ below the whole guide value: the shown value is always below it, too.
  for (const s of [7.1, 8.5, 11.2, 11.99]) assert.ok(coverSeconds({ seconds: s }) < 12, String(s));
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /const sec = coverSeconds\(cover\);/);
});
