// POLISH 1.5 (CEO 03.12.): „Karte ziehen und zoomen wird nie gezeigt“ – from map 2 on the map does not fit the
// screen. A one-time hint shows the gestures; the first pan or zoom ends it for good (meta.tipsSeen.panZoom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapFits, panHintDue, panHintBottom, panHintYields } from '../src/panhint.js';
import { CONFIG } from '../src/config.js';
import { tr } from '../src/i18n.js';

const due = (o = {}) => panHintDue({ seen: false, tutorial: false, mapId: 'rostfluss', phase: 'build', busy: false, calm: true, fits: false, ...o });

test('the hint shows once, on a map that does not fit, in a calm build phase', () => {
  assert.equal(due(), true);
  assert.equal(due({ seen: true }), false, 'seen or panned before: never again');
  assert.equal(due({ fits: true }), false, 'the whole map is on screen: nothing to pan');
  assert.equal(due({ tutorial: true }), false);
  assert.equal(due({ mapId: CONFIG.tutorialMap }), false, 'the tutorial map has its own steps');
  assert.equal(due({ phase: 'wave' }), false);
  assert.equal(due({ busy: true }), false, 'not over a menu, card or window');
  assert.equal(due({ calm: false }), false, 'not while the camera glides or a toast speaks');
});

test('mapFits compares the world in screen px with the view', () => {
  assert.equal(mapFits(20, 14, 48, 1, 960, 672), true);
  assert.equal(mapFits(30, 14, 48, 1, 1180, 820), false, '1440 px wide in 1180 px');
  assert.equal(mapFits(30, 14, 48, 0.8, 1180, 820), true, '1152 px at zoom 0.8');
});

test('pan and zoom end the hint; texts in German and English', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /onPan: \(dx, dy\) => \{ camView\.stopGlide\(\); panBy\(cam, dx, dy\); panFound\(\); \}/);
  assert.match(main, /onZoom: \(x, y, f\) => \{ camView\.stopGlide\(\); zoomAt\(cam, x, y, f\); panFound\(\); \}/);
  assert.equal(tr('en', 'Ein Finger ziehen: Karte verschieben'), 'Drag one finger: move the map');
  assert.equal(tr('en', 'Zwei Finger spreizen: zoomen'), 'Spread two fingers: zoom');
});

test('CEO 07.12.: the hint stands above the build tabs, never over a button (1180 × 820 and 1366 × 1024)', () => {
  const gap = CONFIG.panHint.gap;
  assert.ok(gap >= 8);
  // tab row top at 668 px in 820 px: the hint ends gap px above it
  assert.equal(panHintBottom(820, 668), 820 - 668 + gap);
  assert.equal(panHintBottom(1024, 872), 1024 - 872 + gap);
  assert.equal(panHintBottom(820, 0), gap, 'no bar found: just above the bottom edge');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /panHint\.show\(now, panHintBottom\(window\.innerHeight, barTop\)\)/);
  assert.match(main, /const barTop = document\.querySelector\('\.build-tabs'\)/);
});

test('QA 07.12.: a chosen tool, its ghost and a tower panel stay free – the hint waits or gives way', () => {
  assert.equal(due({ working: true }), false, 'never shows while the player works');
  assert.equal(panHintYields({}), false);
  assert.equal(panHintYields({ tool: 'flak' }), true, 'a build tool is chosen');
  assert.equal(panHintYields({ ghost: { x: 3, y: 4 } }), true, 'a ghost with „✓ Bauen“ stands on the map');
  assert.equal(panHintYields({ selected: 7 }), true, 'a building panel is open');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(working\) \{ panHint\.hide\(\); panDueAt = 0; return; \}/, 'an open hint hides at once');
});
