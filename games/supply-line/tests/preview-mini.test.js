// QA 2026-12-01: with an open building panel the wave preview is one line above the wave button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previewVerdict } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

const boss = Object.keys(CONFIG.enemies).find((k) => CONFIG.enemies[k].boss);
const plain = Object.keys(CONFIG.enemies).find((k) => !CONFIG.enemies[k].boss);

test('UX-Pass U4: the line names the verdict – ✓ hält, ! knapp (amber), ✗ only when lives are lost', () => {
  assert.deepEqual(previewVerdict(null, { ok: true, forecast: true }), { level: 'ok', text: '✓ hält' });
  assert.deepEqual(previewVerdict(null, { ok: false, forecast: true, short: true, need: { good: 'bolts' } }), { level: 'fair', text: '! Bolzen knapp' });
  assert.deepEqual(previewVerdict(null, { ok: false, level: 'low' }), { level: 'fair', text: '! Munition knapp' });
  assert.deepEqual(previewVerdict({ low: true }, { ok: true, forecast: true }), { level: 'fair', text: '! Reichweite knapp' });
  assert.deepEqual(previewVerdict(null, { ok: false, short: true, lives: 3, forecast: true, need: { good: 'bolts' } }), { level: 'low', text: '✗ Bolzen fehlen · −3 ♥' });
  assert.deepEqual(previewVerdict(null, { ok: false, short: true, lives: 2, forecast: true, need: { good: 'fireoil' } }).text, '✗ Brandöl fehlt · −2 ♥');
  assert.deepEqual(previewVerdict({ low: true }, { ok: false, short: false, lives: 4, forecast: true }).text, '✗ Reichweite fehlt · −4 ♥');
  assert.deepEqual(previewVerdict(null, { ok: false, short: false, lives: 1, forecast: true }).text, '✗ Türme zu schwach · −1 ♥');
  assert.equal(previewVerdict(null, null), null, 'no forecast yet: no verdict');
  // QA-Spaß 16.12. (Eisenkessel W12): calling now costs more – the folded line names the condition, no bare „✓ hält“
  assert.deepEqual(previewVerdict(null, { ok: true, forecast: true, cond: 'x' }), { level: 'ok', text: '✓ hält, wenn du wartest' });
});

test('style.css: full preview hides under an open panel, the panel ends above the line, the line is a 44 px target', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /#ui\.panel-open > \.preview \{ display: none; \}/);
  const cut = Number(css.match(/#ui\.has-mini > \.info \{ max-height: calc\(.*?- (\d+)px\); \}/)?.[1]);
  const block = css.match(/\.preview-mini \{([^}]*)\}/)[1];
  const bottom = Number(block.match(/bottom: calc\(var\(--safe-b\) \+ (\d+)px\)/)[1]);
  const minH = Number(block.match(/min-height: (\d+)px/)[1]);
  assert.ok(minH >= 44, 'tap target ≥ 44 px');
  // The panel's top is 72 px; with max-height = 100vh − cut its bottom sits cut − 72 px above the screen bottom.
  assert.ok(cut - 72 >= bottom + minH, 'panel ends above the line');
});

test('style.css: a pinned build with ✓ hides the full preview, the ✓ button never lies on the line (QA 2026-12-01)', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /#ui\.pin-open > \.preview \{ display: none; \}/);
  const block = css.match(/\.preview-mini \{([^}]*)\}/)[1];
  const bottom = Number(block.match(/bottom: calc\(var\(--safe-b\) \+ (\d+)px\)/)[1]);
  const minH = Number(block.match(/min-height: (\d+)px/)[1]);
  // confirmPlace keeps the button at least buildConfirm.bottom px above the screen bottom.
  assert.ok(CONFIG.buildConfirm.bottom >= bottom + minH, '✓ button above the line');
});
