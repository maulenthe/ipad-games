// QA 2026-12-03 (Clean-Pass Einstellungen): switches show their state, the developer overlay only with ?dev.
import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsModel, devAllowed } from '../src/settings.js';
import { CONFIG } from '../src/config.js';

test('tips are a switch with their state', () => {
  const on = settingsModel({ tipsOn: true });
  // v0.93.0: English is released – the language switch stands first, then the tips.
  assert.deepEqual(on.toggles.map((r) => r.id), ['lang', 'tips', 'weather']);
  assert.deepEqual(on.toggles[1], { id: 'tips', label: 'Tipps', on: true });
  assert.equal(settingsModel({ tipsOn: false }).toggles[1].on, false);
  assert.deepEqual(on.choices.map((c) => c.label), [CONFIG.settings.on, CONFIG.settings.off]);
});

test('ART B3.4: weather is a switch, on by default (snowfall in chapter III)', () => {
  const w = (m) => m.toggles.find((r) => r.id === 'weather');
  assert.deepEqual(w(settingsModel({ tipsOn: true })), { id: 'weather', label: 'Wetter', on: true });
  assert.equal(w(settingsModel({ tipsOn: true, weatherOn: false })).on, false);
});

test('the developer overlay appears only with ?dev in the address', () => {
  assert.equal(devAllowed(''), false);
  assert.equal(devAllowed('?map=kohlental'), false);
  assert.equal(devAllowed('?dev'), true);
  assert.equal(devAllowed('?x=1&dev=1'), true);
  assert.equal(settingsModel({ tipsOn: true }).toggles.some((t) => t.id === 'dev'), false);
  const dev = settingsModel({ tipsOn: true, devAllowed: true, devOn: true }).toggles.find((t) => t.id === 'dev');
  assert.equal(dev.on, true);
});

test('export and import stand under one head, apart from the switches', () => {
  const m = settingsModel({ tipsOn: true });
  assert.equal(m.save.head, 'Spielstand');
  assert.deepEqual(m.save.buttons.map((b) => b.id), ['export', 'import']);
  // short labels: two buttons side by side in the settings window
  for (const b of m.save.buttons) assert.ok(b.label.length <= 12, b.label);
});
