// QA 2026-12-02 (Kohlental v0.76.3, Armbrust gewählt): the build hint „Armbrust: 1 Bolzen pro Schuss“ lay over the
// lower path and the free tiles in row 11. The hint never hides tiles where the chosen building may stand: over
// such a tile, or once a tile is pinned, it is one line („Bolzen zu wenig → +1 Sägewerk 30 Gold“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hintSlim } from '../src/ui.js';
import { coversBuildable } from '../src/placement.js';

const RECT = { x: 375, y: 440, w: 430, h: 200 }; // whole hint at 1180 × 820 (QA measure)
const TILE = 48;
const toTile = (sx, sy) => ({ col: sx / TILE, row: sy / TILE });

test('the whole hint over a free tile for the building → one line', () => {
  const freeRow11 = (c, r) => r === 11 && c >= 8 && c <= 12; // row 11 = y 528..576
  const covers = (x, y, w, h) => coversBuildable(x, y, w, h, toTile, freeRow11);
  assert.equal(hintSlim(false, RECT, covers), true);
  // nothing buildable below the hint: the whole hint with bars stays
  assert.equal(hintSlim(false, RECT, (x, y, w, h) => coversBuildable(x, y, w, h, toTile, () => false)), false);
  // not measured yet (first frame): the whole hint
  assert.equal(hintSlim(false, null, () => true), false);
});

test('a pinned tile means the player has chosen → one line', () => {
  assert.equal(hintSlim(true, RECT, () => false), true);
});

test('main, ui and css: fit check each frame, one-line form', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /ui\.setToolFit\(\(x, y, w, h\) => coversBuildable\(x, y, w, h, screenTile, canBuildTool\), !!ghost\?\.pinned\)/);
  assert.match(main, /ui\.setConfirm\(confirmSpot\(\)\);\n\s+toolFit\(\);/);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8');
  assert.match(ui, /el\('i', \{ class: 'pm' \}, t\(' pro Minute'\)\)/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tool-info\.slim > span \{ display: none; \}/);
  assert.match(css, /\.tool-info\.slim \.bal-head \.pm, \.tool-info\.slim \.bal-row, \.tool-info\.slim \.bal-note/);
});
