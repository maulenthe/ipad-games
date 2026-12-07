// QA 2026-12-01: at 1180 × 820 the wave preview covered the tab „Netz“ and cut the build hint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bottomRoom } from '../src/dodge.js';
import { CONFIG } from '../src/config.js';

const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// Screen rectangles measured in Chromium at 1180 × 820 (v0.56.2): tab row, wave button.
const view = { w: 1180, h: 820 };
const tabs = { x: 373, y: 668, w: 434, h: 44 };
const waveRight = 1166;

test('wave preview at its widest starts right of the tabs, with a gap', () => {
  const room = bottomRoom(tabs, waveRight, CONFIG.preview.tabsGap);
  assert.ok(room.preview >= 300, `preview needs room for its rows (got ${room.preview} px)`);
  // Widest and tallest preview seen by QA: wave 12 with 3 enemy types and the supply row (~260 px high).
  const preview = { x: waveRight - room.preview, y: view.h - 104 - 260, w: room.preview, h: 260 };
  assert.ok(!meet(preview, tabs), 'preview covers the tabs');
  assert.ok(preview.x - (tabs.x + tabs.w) >= CONFIG.preview.tabsGap);
});

test('build hint stays inside the span of the tabs, so the preview never cuts it', () => {
  const room = bottomRoom(tabs, waveRight, CONFIG.preview.tabsGap);
  const hint = { x: view.w / 2 - room.hint / 2, y: view.h - 162 - 180, w: room.hint, h: 180 };
  const preview = { x: waveRight - room.preview, y: view.h - 104 - 260, w: room.preview, h: 260 };
  assert.ok(hint.x >= tabs.x && hint.x + hint.w <= tabs.x + tabs.w + 1);
  assert.ok(!meet(hint, preview), 'preview covers the build hint');
});

test('1366 × 1024 gives the preview more room; no room is never negative', () => {
  const wide = bottomRoom({ x: 466, y: 872, w: 434, h: 44 }, 1352, CONFIG.preview.tabsGap);
  assert.ok(wide.preview > bottomRoom(tabs, waveRight, CONFIG.preview.tabsGap).preview);
  assert.equal(bottomRoom({ x: 900, y: 0, w: 400, h: 44 }, 1166, 12).preview, 0);
});

test('style.css limits preview and build hint, the fallback fits 1180 px', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const fallback = Number(css.match(/max-width: var\(--preview-max, (\d+)px\)/)?.[1]);
  assert.ok(fallback > 0 && fallback <= bottomRoom(tabs, waveRight, CONFIG.preview.tabsGap).preview);
  assert.match(css, /max-width: var\(--hint-max, \d+px\)/);
});

// QA 04.12. (Bergpass, English, 1180 × 820, measured v0.216.0): running wave button 852–1166, build bar 272–909.
test('the running wave button stacks when it meets the build bar', async () => {
  const { waveMeetsBar } = await import('../src/dodge.js');
  const bar = { left: 272, right: 909, top: 708, bottom: 808 };
  assert.equal(waveMeetsBar({ left: 852, right: 1166, top: 760, bottom: 808 }, bar, 12), true);
  assert.equal(waveMeetsBar({ left: 960, right: 1166, top: 745, bottom: 808 }, bar, 12), false);
  assert.equal(waveMeetsBar({ left: 915, right: 1166, top: 760, bottom: 808 }, bar, 12), true, 'closer than the gap');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /btn\.classList\.add\('stack'\)/);
  assert.match(readFileSync(new URL('../style.css', import.meta.url), 'utf8'), /\.wave-btn\.running\.stack \{ flex-direction: column;/);
});

// POLISH 2 (QA 04.12., Bergpass with 6 build buttons, 1180 × 820): „Auswahl aufheben“ lay on „Forschung“.
test('the cancel button left of the build bar never meets the left buttons', async () => {
  const { cancelFit } = await import('../src/dodge.js');
  const c = CONFIG.buildBar.cancel;
  assert.equal(cancelFit(420, 200, c), 'wide', 'a narrow bar: with label');
  assert.equal(cancelFit(272, 200, c), 'slim', 'Bergpass at 1180 px: ✕ only');
  assert.equal(cancelFit(262, 200, c), 'lift', 'no room: above the bar');
  for (const [bar, left] of [[420, 200], [272, 200]]) {
    const fit = cancelFit(bar, left, c);
    const w = fit === 'wide' ? c.wide : c.slim;
    assert.ok(bar - c.margin - w >= left + c.gap, `${fit} keeps the gap`);
  }
});
