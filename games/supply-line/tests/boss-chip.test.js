// QA 2026-12-01: the preview row „Boss: Dampfkoloss“ had the class `boss` and took the layout of the boss
// health bar (position: absolute, centered on screen). The row must stay in the list like every other row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));

// Every CSS rule whose selector names the bare class `.boss` (not .boss-track, .bosscard ...).
const bossRules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
  .filter(([, sel]) => /\.boss(?![\w-])/.test(sel))
  .map(([, sel, body]) => ({ sel: sel.trim(), body }));

test('preview rows never carry the class of the boss bar', () => {
  const chipLines = ui.split('\n').filter((l) => l.includes("class: `chip"));
  assert.ok(chipLines.length > 0, 'preview chip rows found in ui.js');
  for (const line of chipLines) assert.ok(!/' boss'/.test(line), `chip row uses the bar class: ${line.trim()}`);
  assert.match(css, /\.preview \.chip\.is-boss span \{[^}]*var\(--danger\)/, 'boss row is red');
});

test('the positioned .boss rule is only the boss bar', () => {
  const positioned = bossRules.filter((r) => /position:\s*absolute/.test(r.body));
  assert.equal(positioned.length, 1);
  assert.equal(positioned[0].sel, '.boss');
  // No rule styles a chip with the bare bar class any more.
  assert.ok(!bossRules.some((r) => /\.chip/.test(r.sel)), 'a chip rule still uses .boss');
});
