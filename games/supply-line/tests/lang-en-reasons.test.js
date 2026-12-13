// CEO 2026-12-03 (English step 11): texts on the map and the reasons of actions. Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { t } = await import('../src/i18n.js');
const { createState } = await import('../src/sim/state.js');
const { applyAction } = await import('../src/sim/actions.js');
const { checkPlacement, terrainLabel } = await import('../src/sim/buildings.js');
const { checkDepotUpgrade } = await import('../src/sim/tech.js');
const { getMap, TERRAIN } = await import('../src/sim/map.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|nur|auf|kannst|nicht|bauen|Feld|Nur|Welle|Partie|Stufe|Gold \(|benötigt|Baue|bereit|leer)\b/;
const english = (r) => assert.ok(r.ok || !GERMAN.test(r.reason), r.reason);

test('the reasons of actions speak English', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  english(applyAction(s, { type: 'demolish', col: 0, row: 0 }));
  english(applyAction(s, { type: 'demolish', col: hq.col, row: hq.row }));
  assert.equal(applyAction(s, { type: 'demolish', col: hq.col, row: hq.row }).reason, 'You cannot demolish the HQ');
  for (const type of ['upgradeTower', 'setTarget', 'hold', 'pauseLab', 'setService', 'setPriority']) english(applyAction(s, { type, id: hq.id, path: 0 }));
  english(applyAction(s, { type: 'whatever' }));
  english(applyAction(s, { type: 'endless' }));
  s.gold = 0;
  english(applyAction(s, { type: 'build', building: 'crossbow', col: hq.col + 2, row: hq.row }));
});

test('every placement reason speaks English', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const map = getMap(s.mapId);
  const seen = new Set();
  for (const type of ['crossbow', 'sawmill', 'depot', 'mine', 'unknown']) {
    for (let row = -1; row <= map.rows; row++) {
      for (let col = -1; col <= map.cols; col++) {
        const r = checkPlacement(s, type, col, row);
        if (r.ok) continue;
        seen.add(r.reason);
        english(r);
      }
    }
  }
  assert.ok(seen.has('You cannot build on the path'), [...seen].join(' | '));
  assert.ok(seen.has('Outside the network. Build a depot nearby first.'));
  assert.ok([...seen].some((x) => /^Sawmill only on forest$/i.test(x)), [...seen].join(' | '));
  for (const name of Object.keys(TERRAIN)) assert.doesNotMatch(terrainLabel(name), GERMAN, name);
});

test('the depot upgrade says „top level“ in English and keeps its rule', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.level = 9;
  const r = checkDepotUpgrade(s, hq);
  assert.equal(r.rule, 'max');
  english(r);
});

test('texts on the map go through t()', () => {
  const src = ['render.js', 'shotview.js', 'sitemarks.js', 'upgradefx.js', 'enemypass.js'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.equal(t('bereit'), 'ready');
  assert.equal(t('{n} s leer', { n: 14 }), '14 s empty');
  assert.equal(t('Stufe {n}', { n: 'II' }), 'Level II');
  assert.doesNotMatch(src, /fillText\('bereit'|`Stufe \$\{|s leer`/);
  // every string literal drawn with fillText is a symbol, a number or goes through t()
  const drawn = [...src.matchAll(/fillText\('([^']+)'/g)].map((m) => m[1]);
  for (const s of drawn) assert.doesNotMatch(s, GERMAN, s);
});

test('labels for screen readers go through t()', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  // a literal label in German would stay German in English mode
  assert.doesNotMatch(ui, /'aria-label'[,:] ['`][A-ZÄÖÜ][a-zäöüß]/);
  assert.equal(t('Welle {n} von {total}, {stars} Sterne', { n: 3, total: 14, stars: 2 }), 'Wave 3 of 14, 2 stars');
  assert.equal(t('Zum {name}', { name: 'Gate' }), 'To Gate');
});

test('English is released: the device picks the language, Node tests stay German', async () => {
  const { CONFIG } = await import('../src/config.js');
  const { langInputs, pickLang } = await import('../src/lang/pick.js');
  assert.equal(CONFIG.i18n.released, true);
  assert.equal(langInputs('supply-line').device, '', 'no document → no device language');
  assert.equal(pickLang({ device: 'de-DE', released: true }), 'de');
  assert.equal(pickLang({ device: 'en-GB', released: true }), 'en');
});
