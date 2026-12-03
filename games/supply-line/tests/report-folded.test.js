// Clean-Pass 2026-12-03 (QA Kupferschlucht W8): after a wave the report stays folded – the chip carries its head line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reportHead } from '../src/sim/stats.js';
import { CONFIG } from '../src/config.js';

test('reportHead: lives lost read red, a clean streak green, else plain', () => {
  assert.deepEqual(reportHead({ wave: 8, lost: 10, clean: 0 }), { text: 'Welle 8 überstanden · −10 ♥', tone: 'bad' });
  const n = CONFIG.stats.cleanStreak;
  assert.deepEqual(reportHead({ wave: 5, lost: 0, clean: n }), { text: `Welle 5 geschafft · ✓ ${n} ohne Verlust`, tone: 'good' });
  assert.deepEqual(reportHead({ wave: 2, lost: 0, clean: 1 }), { text: 'Welle 2 geschafft', tone: '' });
});

test('the report opens only on tap and points nowhere else (one step, in the preview)', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const body = ui.slice(ui.indexOf('function showWaveReport'), ui.indexOf('function showWaveReport') + 6000);
  assert.match(body, /report\.classList\.add\('hidden'\);\s*reportChip\.classList\.remove\('hidden'\)/);
  assert.doesNotMatch(ui, /siehe Vorschau/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /siehe Vorschau|setReportLink/);
  assert.match(main, /meta\.tipsSeen\.buildSpeed/); // the tempo note once per player
});
