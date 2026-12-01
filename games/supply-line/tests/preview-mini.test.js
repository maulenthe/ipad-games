// QA 2026-12-01: with an open building panel the wave preview is one line above the wave button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previewSummary } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

const boss = Object.keys(CONFIG.enemies).find((k) => CONFIG.enemies[k].boss);
const plain = Object.keys(CONFIG.enemies).find((k) => !CONFIG.enemies[k].boss);

test('summary counts all enemies and flags the boss', () => {
  const s = previewSummary([{ type: plain, count: 12 }, { type: boss, count: 1 }]);
  assert.equal(s.count, 13);
  assert.equal(s.boss, true);
  assert.equal(s.warn, null);
  assert.equal(previewSummary([{ type: plain, count: 5 }]).boss, false);
  assert.equal(previewSummary(null), null);
  assert.equal(previewSummary([]), null);
});

test('summary warns with the worst of supply and reach; supply wins a tie', () => {
  const items = [{ type: plain, count: 8 }];
  assert.deepEqual(previewSummary(items, null, { ok: false, level: 'fair' }).warn, { level: 'fair', what: 'Nachschub' });
  assert.deepEqual(previewSummary(items, { low: true }, { ok: false, level: 'fair' }).warn, { level: 'low', what: 'Reichweite' });
  assert.deepEqual(previewSummary(items, { low: false, level: 'fair' }, { ok: false, level: 'low' }).warn, { level: 'low', what: 'Nachschub' });
  assert.deepEqual(previewSummary(items, { low: false, level: 'fair' }, { ok: false, level: 'fair' }).warn.what, 'Nachschub');
  assert.equal(previewSummary(items, { low: false, level: 'good' }, { ok: true }).warn, null);
  assert.deepEqual(previewSummary(items, { low: false, level: 'fair' }, null).warn, { level: 'fair', what: 'Reichweite' });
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
