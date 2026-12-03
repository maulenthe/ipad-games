// CEO 2026-12-03 (App Store): German and English. German is the source; English comes from src/lang/en.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pickLang } from '../src/lang/pick.js';
import { overlay } from '../src/lang/overlay.js';
import { EN } from '../src/lang/en.js';
import { CONFIG, LANG } from '../src/config.js';
import { tr, fill } from '../src/i18n.js';

test('the language: address, then stored choice, then (after the release) the device', () => {
  assert.equal(pickLang({}), 'de');
  assert.equal(pickLang({ search: '?lang=en' }), 'en');
  assert.equal(pickLang({ search: '?lang=fr', stored: 'en' }), 'en');
  assert.equal(pickLang({ stored: 'de', device: 'en-US', released: true }), 'de');
  assert.equal(pickLang({ device: 'en-US' }), 'de', 'not released: German');
  assert.equal(pickLang({ device: 'en-US', released: true }), 'en');
  assert.equal(pickLang({ device: 'de-AT', released: true }), 'de');
  assert.equal(pickLang({ device: 'fr-FR', released: true }), 'en');
  assert.equal(LANG, 'de', 'Node tests run in German');
});

test('every English CONFIG text has its German place', () => {
  const copy = structuredClone(CONFIG);
  assert.deepEqual(overlay(copy, EN.config), []);
  assert.equal(copy.maps.kohlental.name, 'Coal Vale');
  assert.equal(CONFIG.maps.kohlental.name, 'Kohlental', 'the copy changed, not CONFIG');
});

const src = new URL('../src/', import.meta.url);
const files = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((d) => (d.isDirectory() ? files(new URL(`${d.name}/`, dir)) : d.name.endsWith('.js') ? [new URL(d.name, dir)] : []));
const used = new Set(files(src).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1])));
const marks = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

test('every text in t() has an English text with the same {marks}, and no English text is dead', () => {
  for (const de of used) {
    assert.ok(de in EN.text, `missing English: ${de}`);
    assert.equal(marks(EN.text[de]), marks(de), de);
  }
  for (const de of Object.keys(EN.text)) assert.ok(used.has(de), `not used: ${de}`);
});

test('English CONFIG texts keep the {marks} of the German ones', () => {
  const walk = (en, de, path) => {
    for (const [k, v] of Object.entries(en)) {
      if (typeof v === 'string') assert.equal(marks(v), marks(de[k]), `${path}.${k}`);
      else walk(v, de[k], `${path}.${k}`);
    }
  };
  walk(EN.config, CONFIG, 'CONFIG');
});

test('tr and fill', () => {
  assert.equal(tr('de', 'Welle {n}/{total}', { n: 3, total: 14 }), 'Welle 3/14');
  assert.equal(tr('en', 'Welle {n}/{total}', { n: 3, total: 14 }), 'Wave 3/14');
  assert.equal(tr('en', 'kein Eintrag'), 'kein Eintrag', 'unknown text stays German');
  assert.equal(fill('{a} und {b}', { a: 1 }), '1 und {b}');
});
