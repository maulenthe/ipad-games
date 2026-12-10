// CEO 2026-12-03 (English step 3): top bar and build bar in English. Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG } = await import('../src/config.js');
const { fixPart } = await import('../src/sim/supply.js');
const { priceText } = await import('../src/ui.js');
const { t } = await import('../src/i18n.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|pro|nur|auf|Welle|Feld|Felder|Gold)\b/;

test('every building on the build bar has an English hint', () => {
  for (const [type, d] of Object.entries(CONFIG.buildings)) {
    if (!d.hint) continue;
    assert.doesNotMatch(`${d.short} ${d.hint}`, GERMAN, type);
  }
  assert.equal(CONFIG.buildings.boltshop.hint, '1 wood → 3 bolts');
});

test('build advice and prices in English', () => {
  assert.equal(fixPart('sawmill', 3), '+3 Sawmills');
  assert.equal(fixPart('boltshop', 1), '+1 Workshop');
  assert.equal(priceText(180, 140), '180 gold, 40 missing');
  assert.equal(priceText(180, 400), '180 gold');
});

test('the texts of the build bar and the top bar go through t() and have English', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8');
  for (const de of ['Welle', 'Auswahl aufheben', 'Bauen', 'Herstellung', 'Bedarf im Kampf', 'Tippe auf ein grünes Feld, dann baue mit ✓. Ein Finger verschiebt die Karte.']) {
    assert.ok(ui.includes(`t('${de}')`), de);
    assert.doesNotMatch(t(de), GERMAN, de);
  }
  assert.equal(t('Prognose Welle {n}: Munition reicht. Auf Dauer zu wenig.', { n: 6 }), 'Forecast wave 6: ammo holds. Too little in the long run.');
});
