// QA hotfix v0.21.1: full-screen display layers in #ui must never swallow taps.
// `#ui > * { pointer-events: auto }` beats a plain class rule, so each layer needs an `#ui > .class` entry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const LAYERS = ['hurt', 'hint', 'toast', 'banner', 'spot'];

test('full-screen display layers let taps through to the map and the build bar', () => {
  const rule = css.split('}').find((r) => r.includes('#ui > .hint') && r.includes('pointer-events: none'));
  assert.ok(rule, 'rule with the pointer-free #ui layers exists');
  for (const c of LAYERS) assert.ok(rule.includes(`#ui > .${c}`), `#ui > .${c} is pointer-free`);
});
