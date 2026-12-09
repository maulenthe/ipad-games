// Clean-Pass 2026-12-03 (Art Endfenster, QA Niederlage): every fact once on the end screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeIdle } from '../src/sim/stats.js';
import { fixStep } from '../src/sim/breach.js';

const ui = readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8');
const end = ui.slice(ui.indexOf('function openEndWindow('), ui.indexOf('function livesChart('));

test('the box title names the good, the text gives only the step', () => {
  assert.equal(fixStep('Zu wenig Bolzen: +6 Sägewerke, +3 Werkstätten (315 Gold).', 'Bolzen'), 'Baue +6 Sägewerke, +3 Werkstätten (315 Gold).');
  assert.equal(fixStep('Zu wenig Bolzen: baue ein Sägewerk.', 'Bolzen'), 'Baue ein Sägewerk.');
  assert.equal(fixStep('Baue ein Depot.', 'Bolzen'), 'Baue ein Depot.');
});

test('the gold line with the same step as the reason merges into the box', () => {
  const fix = { types: ['sawmill', 'boltshop'], counts: [6, 3], cost: 315 };
  const breach = { text: '6 von 7 Türmen waren zeitweise leer. Baue +6 Sägewerke, +3 Werkstätten (315 Gold).', fix };
  const r = mergeIdle(breach, { gold: 487, fix: { ...fix } });
  assert.equal(r.idle, null);
  assert.equal(r.text, '6 von 7 Türmen waren zeitweise leer. Baue +6 Sägewerke, +3 Werkstätten (315 Gold) – du hattest 487 Gold übrig.');
  // a different step keeps its own line
  const idle = { gold: 487, fix: { types: ['crossbow'], counts: [4], cost: 300 } };
  assert.equal(mergeIdle(breach, idle).idle, idle);
  assert.equal(mergeIdle(null, idle).idle, idle);
});

test('waves stand only in the head, lives only in the star row, time and deliveries only in a tile', () => {
  assert.ok(!end.includes("tile('Wellen'"));
  assert.ok(!end.includes("tile('Leben übrig'"));
  assert.ok(end.includes("tile(t('Lieferungen'), fmt(m.delivered))"));
  assert.ok(end.includes("tile(t('Spielzeit'), formatTime(m.time))"));
  assert.ok(!end.includes("'Lieferungen'), el('b'"), 'no second deliveries line');
  assert.match(end, /`\$\{opts\.mapName\} · \$\{m\.difficulty\} · \$\{waves\}`\)/);
});

test('the challenge stands only in the star row, not on a button', () => {
  assert.ok(!end.includes('opts.replay.label'));
  assert.ok(!ui.includes('n.challenge'));
});
