// Design system „Supply Line“ (Gesellschafter 08.12., docs/design/supply-line.md): style.css sets font sizes and corner
// radii, padding, margin and gap only through the variables of THEME.css (7 type steps, 3 radii + round, the 8 grid).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME } from '../src/theme.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('the type scale has exactly seven steps, the radii three plus round, the spacing the 8 grid', () => {
  const fs = Object.keys(THEME.css).filter((k) => k.startsWith('fs-'));
  assert.deepEqual(fs, ['fs-display', 'fs-title', 'fs-headline', 'fs-body', 'fs-value', 'fs-label', 'fs-micro']);
  assert.deepEqual(fs.map((k) => parseInt(THEME.css[k], 10)), [28, 22, 17, 15, 15, 13, 12]);
  assert.deepEqual(['s', 'm', 'l'].map((k) => THEME.css[`radius-${k}`]), ['6px', '12px', '16px']);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((k) => parseInt(THEME.css[`space-${k}`], 10)), [4, 8, 12, 16, 24, 32]);
});

test('style.css: every font size and corner radius comes from a variable', () => {
  const sizes = [...css.matchAll(/font-size:\s*([^;}]+)/g)].map((m) => m[1].trim())
    .filter((v) => !/^var\(--fs-[a-z]+\)$/.test(v) && v !== 'inherit');
  assert.deepEqual(sizes, [], 'fixed font sizes');
  const short = [...css.matchAll(/font:\s*([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => /\d+(\.\d+)?px/.test(v));
  assert.deepEqual(short, [], 'fixed sizes in the font shorthand');
  const radii = [...css.matchAll(/border(?:-(?:top|bottom)-(?:left|right))?-radius:\s*([^;}]+)/g)].map((m) => m[1].trim())
    .filter((v) => !v.split(/\s+/).every((t) => t === '0' || t === 'inherit' || /^var\(--radius-(s|m|l|round)\)$/.test(t)));
  assert.deepEqual(radii, [], 'fixed corner radii');
  // Spacing (Scheibe 2): padding and gap only from the 8 grid; margins too, except negative ones – those are geometry
  // (centring a 44 px marker, a pixel nudge). A negative margin that undoes a panel padding uses the padding's variable.
  const spaces = [...css.matchAll(/(?:^|[;{\s])((?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?):\s*([^;}]+)/g)]
    .flatMap(([, prop, val]) => [...val.matchAll(/(-?)\d*\.?\d+px/g)]
      .filter((m) => !(prop.startsWith('margin') && m[1] === '-')).map(() => `${prop}: ${val.trim()}`));
  assert.deepEqual(spaces, [], 'fixed spacing');
  // Every variable style.css asks for exists.
  for (const [, name] of css.matchAll(/var\(--((?:fs|radius|space)-[a-z0-9]+)\)/g)) assert.ok(name in THEME.css, name);
});
