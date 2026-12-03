// QA 2026-12-03: an element with class `hidden` is gone – no empty brass frame in the top bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('one global rule hides every element with class hidden', () => {
  assert.match(css, /^\.hidden \{ display: none !important; \}$/m);
});

test('no rule shows a hidden element again', () => {
  const shown = css.split('\n').filter((l) => /\.hidden[^)]*\{/.test(l) && !/display: none/.test(l));
  assert.deepEqual(shown, []);
});

test('the stage card button „Verstanden“ is at least 44 px high', () => {
  const m = css.match(/\.unlock-card \.btn \{ min-height: (\d+)px; \}/);
  assert.ok(m && Number(m[1]) >= 44);
});
