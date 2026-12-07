// POLISH 3 (QA 06.12., „1650 Gold“ in the end window): every whole number from 1000 up carries the thousands mark of
// the language, also where a line only fills {n} (i18n.js fill).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fill, tr } from '../src/i18n.js';

test('fill marks thousands in German and English', () => {
  assert.equal(fill('{n} Gold', { n: 1650 }, 'de'), '1.650 Gold');
  assert.equal(fill('{n} gold', { n: 1650 }, 'en'), '1,650 gold');
  assert.equal(fill('{n} Gold', { n: -12500 }, 'de'), '-12.500 Gold');
  assert.equal(tr('en', 'Wert {n} Gold', { n: 2132 }), 'worth 2,132 gold');
  assert.equal(tr('de', 'Wert {n} Gold', { n: 2132 }), 'Wert 2.132 Gold');
});

test('small numbers, fractions and texts stay as they are', () => {
  assert.equal(fill('{n} Gold', { n: 999 }, 'de'), '999 Gold');
  assert.equal(fill('{n} s', { n: 1234.5 }, 'de'), '1234.5 s');
  assert.equal(fill('Kette {id}', { id: 'B' }, 'de'), 'Kette B');
  assert.equal(fill('{n} Punkte', { n: '2.132' }, 'de'), '2.132 Punkte');
  assert.equal(fill('{a} → {b}', { a: 0 }, 'en'), '0 → {b}');
});
