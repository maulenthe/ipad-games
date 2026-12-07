// POLISH 2 „Durchscheinend“ (QA/Art 04.12.): buttons that stand on the map have a solid ground – the stock number of a
// building (Ausgeschöpft) does not shine through the wave button, the map list not through the campaign bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME } from '../src/theme.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

/** The background value of the first rule whose selector list is exactly `sel`. */
function backgroundOf(sel) {
  const at = css.indexOf(`\n${sel} {`);
  assert.ok(at >= 0, `rule ${sel}`);
  const body = css.slice(at, css.indexOf('}', at));
  return /background:\s*([^;]+);/.exec(body)?.[1] ?? '';
}

test('tinted buttons on the map lie on the solid panel colour', () => {
  for (const sel of ['.wave-btn', '.net-btn.active', '.tech-btn.ready', '.title-btn.primary', '.btn.primary']) {
    assert.match(backgroundOf(sel), /var\(--panel-solid\)\s*$/, sel);
  }
});

test('the campaign bar is solid', () => {
  assert.match(THEME.css['camp-bar'], /^#[0-9a-f]{6}$/i);
  assert.match(THEME.panelSolid, /^#[0-9a-f]{6}$/i);
});
