// QA 2026-12-02 (Messingküste): map text shone through the tower panel („Süds 30“), and the reason plate at the gate
// was about 8 px high after a zoom-out. The panel is opaque; the plate has a fixed screen size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('the building panel has an opaque background', () => {
  assert.match(THEME.panelSolid, /^#[0-9a-f]{6}$/i, 'no alpha');
  const rule = css.match(/\n\.info \{[^}]*\}/)[0];
  assert.match(rule, /background: var\(--panel-solid\)/);
  assert.doesNotMatch(css, /\.info\.more::after[^}]*var\(--panel\)/, 'the „mehr“ fade ends in the same colour');
});

test('the reason plate at the gate is readable at every zoom', () => {
  const P = CONFIG.breachSign;
  assert.ok(P.font >= 13, 'text at least 13 px');
  assert.ok(P.h >= P.font * 1.6, 'the plate holds the text');
  assert.ok(P.ringTiles >= 1.4, 'outside the pulsing ring (outer radius 1.4 tiles)');
});
