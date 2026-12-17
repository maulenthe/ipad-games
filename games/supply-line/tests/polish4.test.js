// POLISH 4 (QA 06.12.): milestone cards draw icons like the build bar, and the way back pins its depots one by one.
// Browser checks: tests/shot-milestone.mjs (equal cards), tests/shot-thaw-chain.mjs (Eisgang W8: 7 depots, 7 taps on ✓).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { hasIcon, hasTechIcon } from '../src/icons.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('every milestone has a drawn icon (no glyph that is too small to read)', () => {
  for (const [id, m] of Object.entries(CONFIG.milestones.pool)) {
    assert.match(m.art ?? '', /^(building|enemy|fx|tech):\w+$/, id);
    const [kind, key] = m.art.split(':');
    const ok = kind === 'building' ? !!CONFIG.buildings[key] : kind === 'enemy' ? !!CONFIG.enemies[key]
      : kind === 'tech' ? hasTechIcon(key) : hasIcon(key);
    assert.ok(ok, `${id}: ${m.art}`);
  }
  assert.match(read('src/milestoneline.js'), /art: M\.pool\[id\]\.art/); // Code-Atlas Scheibe 38
  assert.match(read('style.css'), /\.milestone \.modifier-list \{ grid-auto-rows: 1fr; \}/);
});

test('a built depot of the way back pins the next one; ✓ keeps the new pin', () => {
  // Code-Atlas Scheibe 41: the way back lives in mapfocus.js (behaviour: mapfocus.test.js).
  const main = read('src/main.js');
  assert.match(main, /if \(r\.ok\) focus\.afterBuild\(chained\);/);
  assert.match(main, /if \(ghost === was\) ghost = null;/);
  assert.match(read('src/mapfocus.js'), /function afterBuild\(chained\)/);
});
