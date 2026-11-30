// Art 2026-11-30: the tutorial frame and the selection frame look different at a glance.
// Tutorial: dashed steam white, slow pulse (DOM). Selection: solid gold (canvas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME } from '../src/theme.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const rule = (css, sel) => css.split('}').find((x) => new RegExp(`\\n\\${sel} \\{`).test(x)) ?? '';

test('the tutorial frame is dashed steam white and pulses slowly', () => {
  const css = read('style.css');
  const spot = rule(css, '.spot');
  assert.match(spot, /border: 3px dashed var\(--steam\)/, 'dashed steam white line');
  assert.doesNotMatch(spot, /var\(--brass\)|var\(--gold\)/, 'no gold in the tutorial frame');
  const secs = Number(/spot-pulse ([\d.]+)s/.exec(spot)?.[1]);
  assert.ok(secs >= 2, `slow pulse (≥ 2 s), got ${secs}`);
  const pulse = /@keyframes spot-pulse \{([^\n]*)\}/.exec(css)?.[1] ?? '';
  assert.match(pulse, /var\(--steam-soft\)/, 'the pulse stays in steam white');
  assert.equal(THEME.steam, '#f1ede4');
});

test('the selection frame on the map stays solid gold', () => {
  const src = read('src/render.js');
  const i = src.indexOf('view.selectedId === b.id');
  const block = src.slice(i, i + 300);
  assert.match(block, /strokeStyle = THEME\.gold/);
  assert.doesNotMatch(block, /setLineDash/, 'no dashes on the selection');
});
