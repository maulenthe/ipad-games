// Art 2026-12-02: tower panel readable at a glance – every label ≥ 13 px, price and effect ≥ 15 px,
// the chain line only when the chain delivers too little, the lock reason and the price as two parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chainWarn, costParts, PER_GOLD_NOTE } from '../src/ui.js';
import { lockPrice } from '../src/sim/learn.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

/** Last font size (px) a CSS rule with exactly this selector sets. */
function sizeOf(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\>]/g, '\\$&');
  const re = new RegExp(`(^|\\n|,\\s*)${esc}\\s*(,[^{]*)?\\{([^}]*)\\}`, 'g');
  let px = null;
  for (const m of css.matchAll(re)) {
    const f = m[3].match(/font-size:\s*([\d.]+)px/) ?? m[3].match(/font:[^;]*?\s([\d.]+)px/);
    if (f) px = Number(f[1]);
  }
  return px;
}

test('Turm-Panel: alle Beschriftungen mindestens 13 px', () => {
  for (const sel of ['.btn.prio small', '.btn.demolish small', '.stat .lk', '.seg.target .ctl-label', '.tree .node i',
    '.tree .node.locked i', '.dbar-top > span', '.dchip small', '.upchain', '.path .btn.wide .cost .why-t']) {
    const px = sizeOf(sel);
    assert.ok(px !== null, `${sel} hat eine Schriftgröße`);
    assert.ok(px >= 13, `${sel}: ${px} px`);
  }
  assert.ok(!/\.ctl-note[^}]*font-size:\s*(9|10|11|12)px/.test(css), '„je Gold“-Legende ≥ 13 px');
});

test('Turm-Panel: Preis und Wirkung mindestens 15 px', () => {
  for (const sel of ['.path .btn.wide .cost', '.dmain .dval', '.dbar-row > span b', '.upchain .uc-fix .uc-cost']) {
    const px = sizeOf(sel);
    assert.ok(px !== null && px >= 15, `${sel}: ${px} px`);
  }
});

test('Ausbau-Knopf: Sperre und Preis als zwei Teile', () => {
  assert.deepEqual(costParts(lockPrice({ when: { after: 4 } }, 25)), { why: '🔒 Welle 4', price: '25 Gold', warn: true });
  assert.deepEqual(costParts(lockPrice('Forschung', 60)), { why: '🔒 Forschung', price: '60 Gold', warn: true });
  assert.deepEqual(costParts('fehlen 20 Gold'), { why: '', price: 'fehlen 20 Gold', warn: true });
  assert.deepEqual(costParts('25 Gold'), { why: '', price: '25 Gold', warn: false });
  assert.deepEqual(costParts(''), { why: '', price: '', warn: false });
});

test('Ketten-Zeile nur, wenn die Kette zu wenig liefert', () => {
  const base = { good: 'bolts', made: 60, need: 27 };
  assert.equal(chainWarn({ ...base, withUp: 45 }), null, 'Kette reicht: keine Zeile');
  assert.equal(chainWarn({ ...base, withUp: 27 }), null, 'kein Mehrbedarf: keine Zeile');
  assert.equal(chainWarn(null), null);
  const v = chainWarn({ ...base, withUp: 82, fix: { types: ['sawmill'], counts: [1], cost: 30, gain: 30 } });
  assert.ok(v && v.short);
  assert.equal(v.from, 27);
  assert.equal(v.to, 82);
  assert.equal(v.fix.cost, 30);
  // QA 2026-12-03: the forecast of the next wave says „Nachschub reicht“ – no warning box (like the build hint).
  assert.equal(chainWarn({ ...base, withUp: 82, next: 'ok' }), null, 'Prognose reicht: kein Warnkasten');
  assert.ok(chainWarn({ ...base, withUp: 82, next: 'short' }), 'Prognose leer: Warnkasten');
});

test('„je Gold“-Legende passt in eine Zeile neben „Ausbau“', () => {
  assert.ok(PER_GOLD_NOTE.length <= 32, PER_GOLD_NOTE);
});
