// CEO 2026-12-03 (App Store), Englisch Schritt 6: tower, depot, HQ, factory, lab and hall panels speak English.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { overlay } from '../src/lang/overlay.js';
import { EN } from '../src/lang/en.js';
import { CONFIG } from '../src/config.js';
import { tr } from '../src/i18n.js';

const GERMAN = /[äöüßÄÖÜ]|\b(und|der|die|das|mit|für|je|pro|Schaden|Felder|Reichweite|Gegner|Schuss)\b/;
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('every tower upgrade tier and the panel config have English texts without German words', () => {
  const en = structuredClone(CONFIG);
  assert.deepEqual(overlay(en, EN.config), []);
  for (const [type, b] of Object.entries(en.buildings)) {
    for (const p of b.paths ?? []) {
      // SLC-017: the Meisterstück tier is built from upgrades.master after the overlay (config.js), checked below.
      for (const tier of p.tiers.filter((x) => !x.master)) assert.doesNotMatch(`${p.name} ${tier.name} ${tier.desc}`, GERMAN, `${type}: ${tier.name}`);
    }
  }
  const M = en.upgrades.master;
  assert.doesNotMatch(`${M.name} ${M.desc} ${M.effect}`, GERMAN, 'Meisterstück');
  const P = en.panel;
  const words = [P.doneNote, P.depot.loadLabel, ...Object.values(P.depot.loadWords), ...Object.values(P.depot.fullTip), P.depot.pathName,
    P.depot.radiusLabel, P.depot.radiusUnit, P.depot.throughputLabel, P.depot.throughputUnit, P.factory.details.closed, P.factory.details.open, P.factory.recipeLabel];
  for (const w of words) assert.doesNotMatch(w, GERMAN, w);
});

test('panel texts: English with the same values', () => {
  assert.equal(tr('en', 'fehlen {n} Gold', { n: 12 }), 'need 12 more gold');
  assert.equal(tr('en', '{n} Gold', { n: 25 }), '25 gold');
  assert.equal(tr('en', 'zuletzt {n}/min · {most}', { n: 40, most: tr('en', 'höchstens {n}/min', { n: 60 }) }), 'last 40/min · at most 60/min');
  assert.equal(tr('en', '{recipe} je {s} s', { recipe: '1 Ore + 1 Coal → 1 Iron', s: 3 }), '1 Ore + 1 Coal → 1 Iron per 3 s');
  assert.equal(tr('en', 'Nochmal tippen: abreißen (+{n} Gold)', { n: 18 }), 'Tap again: demolish (+18 gold)');
  // The price chip turns orange on a missing amount in both languages (costParts checks the start of the text).
  const prefix = (lang) => tr(lang, 'fehlen {n} Gold').split('{n}')[0];
  assert.ok(tr('en', 'fehlen {n} Gold', { n: 5 }).startsWith(prefix('en')));
  assert.ok(tr('de', 'fehlen {n} Gold', { n: 5 }).startsWith(prefix('de')));
});

test('every tower state fits in the panel head in English too (at most 14 characters)', () => {
  const row = read('src/infomodel.js').match(/^ {2}tower: \{(.+)\},$/m)[1];
  const texts = [...row.matchAll(/\[t\('([^']+)'\), '\w+'\]/g)].map((m) => m[1]);
  assert.equal(texts.length, 5);
  for (const de of texts) assert.ok(tr('en', de).length <= 14, tr('en', de));
});

test('no bare German text is left in the panel code', () => {
  const model = read('src/infomodel.js'); // Code-Atlas 4a: the panel models left main.js
  const info = model.slice(model.indexOf('function infoModel()'));
  // Every line label and every state goes through t().
  assert.doesNotMatch(info, /lines\.push\(\['[A-ZÄÖÜ]/);
  assert.doesNotMatch(info, /status = \['[A-ZÄÖÜ]/);
  const ui = read('src/ui.js');
  const set = ui.slice(ui.indexOf('function depotParts'), ui.indexOf('// --- Network overlay toggle'));
  assert.doesNotMatch(set, /el\('[a-z0-9]+', \{[^}]*\}, '[A-ZÄÖÜ▶❚][a-zäöüß❚ ]/);
  assert.doesNotMatch(set, /`[^`]*\bGold`/);
  for (const f of ['src/depotview.js', 'src/factoryview.js']) assert.doesNotMatch(read(f), /'de-DE'|\bGold`|`Stufe /, f);
  assert.doesNotMatch(read('src/sim/towers.js').slice(0, read('src/sim/towers.js').indexOf('export function upgradeDelta')), /\['\w+', '[A-ZÄÖÜ]/);
});

test('the scroll hint of the panel follows the language', () => {
  assert.match(read('style.css'), /:root\[lang="en"\] \.info\.more::after \{ content: '▾ more'; \}/);
});
