// QA 2026-12-03 (Clean-Pass Einstellungen): switches show their state, the developer overlay only with ?dev.
import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsModel, devAllowed } from '../src/settings.js';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { existsSync, readFileSync } from 'node:fs';

test('tips are a switch with their state', () => {
  const on = settingsModel({ tipsOn: true });
  // v0.93.0: English is released – the language switch stands first, then the tips.
  assert.deepEqual(on.toggles.map((r) => r.id), ['lang', 'tips']);
  assert.deepEqual(on.toggles[1], { id: 'tips', label: 'Tipps', on: true });
  assert.equal(settingsModel({ tipsOn: false }).toggles[1].on, false);
  assert.deepEqual(on.choices.map((c) => c.label), [CONFIG.settings.on, CONFIG.settings.off]);
});

test('Gesellschafter 07.12.: weather is out – no switch, no weather layer', () => {
  assert.equal(settingsModel({ tipsOn: true }).toggles.some((r) => r.id === 'weather'), false);
  assert.equal(THEME.weather, undefined);
  assert.equal(THEME.winterArt.snowfall, undefined);
  assert.ok(THEME.endlessShift.phases.every((p) => !('haze' in p) && !('snow' in p)));
  const dir = new URL('../src/', import.meta.url);
  assert.equal(existsSync(new URL('weatherview.js', dir)), false);
  for (const f of ['render.js', 'main.js', 'ui.js']) {
    assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /weather/i, `${f} ohne Wetter`);
  }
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

test('Gesellschafter 07.12.: no export and import in the settings', () => {
  assert.equal(settingsModel({ tipsOn: true }).save, undefined);
});
