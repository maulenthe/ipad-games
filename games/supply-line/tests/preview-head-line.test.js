// Clean-Pass 2026-12-03 (Art, Eisenkessel W12): the forecast head of the wave preview is one line, „Zeigen ›“ stands
// right-aligned in the same line (built like the warning card). Layout is CSS; this test holds the rules and a length
// budget: measured at 1180 × 820 with Inter 14 px bold (a bit wider than the iPad font), 30 characters fit the head
// cell (preview 300 px − padding − „Zeigen ›“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tr } from '../src/i18n.js';
import { forecastLine, forecastHead } from '../src/wavebar.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const rule = (sel) => {
  const i = css.indexOf(`${sel} {`);
  assert.ok(i >= 0, `rule ${sel}`);
  return css.slice(i, css.indexOf('}', i));
};
const MAX = 30;

test('the head never wraps and „Zeigen ›“ keeps its own width', () => {
  const b = rule('.preview .chip.supply.go b');
  assert.match(b, /white-space: nowrap/);
  assert.match(b, /flex: 1 1 auto/);
  assert.match(b, /text-overflow: ellipsis/); // a guard only – the budget below keeps every head whole
  // the generic `.chip span { flex: 1 }` gave „Zeigen ›“ half the row (QA measured it 80 px before the edge)
  assert.match(rule('.preview .chip.supply.go .sgo'), /flex: 0 0 auto/);
});

test('every forecast head fits the budget (German)', () => {
  const heads = [
    forecastLine({ fatal: true }), forecastLine({ ok: true }), forecastLine({ lost: 99 }), forecastLine({ count: 12 }),
    forecastLine({ count: 1 }), forecastLine({ lives: 30 }), forecastHead({ lives: 18 }, 30), forecastHead({ lives: 29 }, 30),
  ];
  for (const h of heads) assert.ok(h.length <= MAX, `${h} (${h.length})`);
});

test('every forecast head fits the budget (English)', () => {
  const en = (k, v) => tr('en', k, v);
  const heads = [
    en('Prognose: Niederlage'), en('Prognose: Nachschub reicht'), en('Prognose: {n} % leer', { n: 99 }),
    en('Prognose: {n} Türme leer', { n: 12 }), en('Prognose: 1 Turm leer'), en('Prognose: −{n} ♥', { n: 30 }),
    en('Prognose: {text}', { text: en('{left} von {lives} ♥ bleiben', { left: 12, lives: 30 }) }),
    en('Prognose: {text}', { text: en('{left} von {lives} ♥ bleibt', { left: 1, lives: 30 }) }),
  ];
  for (const h of heads) {
    assert.doesNotMatch(h, /Prognose/, h);
    assert.ok(h.length <= MAX, `${h} (${h.length})`);
  }
});
