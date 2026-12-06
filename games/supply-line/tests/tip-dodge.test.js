// Lesbarkeit (v0.45.4): a tip never covers the path. It moves to the slot with the least path under it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { pathTilesUnder, pickSlot } from '../src/dodge.js';

const T = CONFIG.world.tile;

test('pathTilesUnder counts the path tiles under a world rectangle', () => {
  const map = getMap('kohlental');
  const i = map.terrain.indexOf(TERRAIN.path);
  const col = i % map.cols;
  const row = Math.floor(i / map.cols);
  assert.ok(pathTilesUnder(map, { x: col * T + 2, y: row * T + 2, w: T / 2, h: T / 2 }, T) === 1, 'one path tile');
  // The HQ tile is never path.
  const hq = map.hq;
  assert.equal(pathTilesUnder(map, { x: hq.col * T + 2, y: hq.row * T + 2, w: T / 2, h: T / 2 }, T), 0);
  // Outside the map: free, no crash.
  assert.equal(pathTilesUnder(map, { x: -10 * T, y: -10 * T, w: 3 * T, h: 3 * T }, T), 0);
  // The whole map holds every path tile.
  const all = map.terrain.filter((t) => t === TERRAIN.path).length;
  assert.equal(pathTilesUnder(map, { x: 0, y: 0, w: map.cols * T, h: map.rows * T }, T), all);
});

test('pickSlot keeps a free slot and leaves a slot over the path', () => {
  const slots = (top, left, right) => [{ id: 'top', cost: top }, { id: 'left', cost: left }, { id: 'right', cost: right }];
  assert.equal(pickSlot(slots(0, 0, 0)), 'top', 'home first');
  assert.equal(pickSlot(slots(5, 0, 2), 'top'), 'left', 'path under the tip: it moves');
  assert.equal(pickSlot(slots(5, 3, 0), 'top'), 'right', 'the slot with the least path');
  assert.equal(pickSlot(slots(0, 0, 0), 'left'), 'left', 'a free slot never jumps back');
  assert.equal(pickSlot(slots(4, 4, 4), 'right'), 'right', 'no better slot: it stays');
  assert.equal(pickSlot([{ id: 'low', cost: 1 }], 'top'), 'low', 'the old slot is blocked by a panel');
  assert.equal(pickSlot([]), null);
});

test('the tip is rated in the frame loop and gets free slots (wiring)', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(main, /dodgeTip\(now\)/);
  assert.match(main, /pathTilesUnder\(map,/);
  assert.match(ui, /function hintSlots\(\)/);
  assert.match(ui, /hint\.classList\.toggle\('free'/);
  assert.match(css, /\.hint\.free \{ transform: none; \}/);
  assert.ok(CONFIG.tips.edge > 0 && CONFIG.tips.checkSeconds > 0);
});

test('QA 2026-12-01: tip and challenge toast never cover the build hint (wiring)', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  // The build hint and the ✓ button block tip slots; with no free slot the tip waits.
  assert.match(ui, /techBtn, toolInfo, confirmBtn\]/);
  assert.match(ui, /hint\.classList\.toggle\('away', !slot\)/);
  assert.match(main, /if \(!slots\.length\) \{ ui\.setHintSlot\(null\); return; \}/);
  assert.match(css, /\.hint\.away \{ display: none; \}/);
  // A new tool rates the slots at once.
  assert.match(main, /if \(tool !== tipTool\) \{ tipTool = tool; tipCheck = 0; \}/);
  // The challenge toast is soft (information): it waits for its turn in the queue.
  // SLC-022: challenge and delivery share one soft start toast.
  assert.match(main, /lines\.push\(t\('★ Herausforderung: \{text\}', \{ text: challengeText\(c\) \}\)\)/);
  assert.match(main, /ui\.showToast\(lines\.join\(' · '\), 3600 \+ \(lines\.length - 1\) \* 1400, false, true\)/);
  // U6 (03.12.): the toast left the bottom – it stands under the goal bar, the build hint stays free (msg-queue.test.js).
  assert.match(css, /\.toast \{\n  position: absolute; left: 50%; top: calc\(var\(--safe-t\) \+ 66px\)/);
  assert.doesNotMatch(css, /\.toast \{[^}]*bottom:/);
});
