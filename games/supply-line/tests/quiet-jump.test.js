// QA-Spaß 07.12. („Dein Bau zählt“ 7/10): „Bauten, die nur Bolzen ändern, bekommen nie eine Antwort.“ Every build gets
// one: the lives stay the same → the pop names the size that changed, in grey.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecastJump, quietJump } from '../src/forecastjump.js';
import { playBot, SOLID } from './helpers.js';
import { forecastRun } from '../src/sim/forecast.js';
import { trialState } from '../src/sim/trial.js';

const base = { wave: 10, ok: false, lives: 0, fatal: false, lost: 12, needs: { bolts: 531 }, made: { bolts: 360 } };

test('a factory that changes no life answers with its production', () => {
  const j = forecastJump(base, { ...base, lost: 12, made: { bolts: 420 } });
  assert.deepEqual(j, { saved: 0, text: 'Bolzen +60/min', sub: null, level: 'info' });
  assert.equal(forecastJump(base, { ...base, made: { bolts: 300 } }).text, 'Bolzen −60/min');
});

test('without a production change the dry share answers', () => {
  // POLISH 4 (QA 07.12.): in words – better or worse is clear without a sign.
  assert.equal(quietJump(base, { ...base, lost: 6 }).text, 'Bolzen 6 % seltener leer');
  assert.equal(quietJump(base, { ...base, ok: true, lost: null }).text, 'Bolzen 12 % seltener leer');
  assert.equal(quietJump(base, { ...base, lost: 15 }).text, 'Bolzen 3 % öfter leer');
  assert.equal(quietJump(base, { ...base }), null, 'nothing changed – no pop');
  assert.equal(quietJump({ ...base, ok: true }, { ...base, ok: true }), null);
});

test('a change in lives still wins', () => {
  const j = forecastJump({ ...base, lives: 5 }, { ...base, lives: 0, made: { bolts: 420 } });
  assert.equal(j.text, '+5 ♥');
  assert.equal(j.level, 'up');
});

test('the forecast measures the production: a sawmill raises it (Kohlental W10)', () => {
  const s = playBot(SOLID.slice(0, 16), { rules: 'campaign', difficulty: 'normal', untilWave: 9 });
  const before = forecastRun(s);
  assert.ok(before.made.bolts > 0);
  const s2 = trialState(s, 'supply', { types: ['sawmill', 'boltshop'], counts: [1, 1] });
  const after = forecastRun(s2);
  assert.ok(after.made.bolts > before.made.bolts, `${before.made.bolts} → ${after.made.bolts}`);
  const j = forecastJump(before, after);
  assert.ok(j, 'the build gets an answer');
});
