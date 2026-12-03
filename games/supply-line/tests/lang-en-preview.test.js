// CEO 2026-12-03 (English step 8): the expanded wave preview, the wave banner and the toasts in English.
// Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { t } = await import('../src/i18n.js');
const W = await import('../src/wavebar.js');
const { supplyLine } = await import('../src/sim/stats.js');
const { livesStarText } = await import('../src/campaign.js');
const { PREVIEW_MORE } = await import('../src/ui.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|nach|Welle|Prognose|Nachschub|Türme|Turm|Gold frei|Zuerst|leer|bleibt|bleiben|Braucht|Gegner|Stärke)\b/;
const fix = { types: ['sawmill', 'boltshop'], counts: [1, 2], cost: 60 };

test('the forecast lines speak English', () => {
  const texts = [
    W.forecastLine({ fatal: true }), W.forecastLine({ lives: 4 }), W.forecastLine({ ok: true }),
    W.forecastLine({ lost: 16 }), W.forecastLine({ count: 3 }), W.forecastLine({ count: 1 }),
    W.forecastHead({ lives: 16 }, 20), W.forecastHead({ lives: 9 }, 10),
    W.livesCause({ lives: 2, ok: false, lost: 59 }), W.livesCause({ lives: 2, ok: false }),
    W.livesCause({ lives: 2, ok: true }, 'crossbow', true), W.livesCause({ lives: 2, ok: true }, undefined),
    W.livesCause({ lives: 2, ok: true }, null), W.livesCause({ lives: 2, ok: true }, 'crossbow', false, fix),
    W.livesCause({ lives: 2, ok: true }, 'upgrade'), W.FORECAST_OK_HINT,
    W.needLine({ good: 'bolts', need: 90, made: 60 }), W.chainFirst(fix), W.chainFirst(fix, true),
    W.coverGoldText({ gold: 430, towers: 4 }), W.coverGoldText({ gold: 120, towers: 1, tower: true, depot: true }),
  ];
  for (const s of texts) assert.doesNotMatch(s, GERMAN, s);
  assert.equal(texts[0], 'Forecast: defeat');
  assert.equal(texts[6], 'Forecast: 4 of 20 ♥ left');
  assert.equal(W.chainFirst(fix, true).slice(0, 6), 'first ');
  assert.equal(W.coverGoldText({ gold: 430, towers: 4 }), '430 gold free: enough for 4 crossbows');
});

test('the preview chips, the supply line and the star toasts speak English', () => {
  const texts = [
    PREVIEW_MORE.closed, PREVIEW_MORE.open, t('In Reichweite'), t('knapp · gut ab {n} s', { n: 12 }),
    t('je Gegner · gut ab {n} s ✓', { n: 12 }), t('zu kurz, rot: kein Turm'), t('Mehr Gegner: mehr Munition nötig'),
    t('zur letzten Welle'), t('{made} von {need}', { made: 60, need: 90 }), t('mit Bau'),
    supplyLine({ ok: true, wave: 4 }), supplyLine({ ammo: 'bolts', lost: 20, wave: 4 }),
    supplyLine({ ammo: 'bolts', towers: 4, count: 2, wave: 4 }), supplyLine({ towers: 4, count: 4, wave: 4 }),
    livesStarText('safe', 'lost', 10, 20), livesStarText('safe', 'risk', 17, 20), livesStarText('safe', 'risk', 15, 20),
    t('Welle {n}', { n: 3 }), t('Welle {n} geschafft · +{gold} Gold', { n: 3, gold: 40 }),
    t('Welle {n} überstanden · −{lost} ♥', { n: 3, lost: 2 }) + t(' · ★ Leben-Stern verloren'),
  ];
  for (const s of texts) assert.ok(s && !GERMAN.test(s), String(s));
  assert.equal(supplyLine({ ammo: 'bolts', lost: 20, wave: 4 }), 'Wave 4: towers 20 % of the time without bolts');
});

test('the code builds no German preview, banner or toast text by hand', () => {
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const main = src('main.js');
  const ui = src('ui.js');
  const wave = src('wavebar.js');
  // every toast and banner in main.js takes t(), a CONFIG text, or a text built elsewhere (reason, intro, advice)
  for (const m of main.matchAll(/ui\.show(?:Toast|Banner)\(([^,)]*)/g)) assert.doesNotMatch(m[1], /^[`'][A-ZÄÖÜ]/, m[0]);
  for (const m of ui.matchAll(/showToast\(([^,)]*)/g)) assert.doesNotMatch(m[1], /^[`'][A-ZÄÖÜ]/, m[0]);
  assert.doesNotMatch(wave, /return [`'](Prognose|Türme|Nachschub|Braucht|Zu wenig)/);
  assert.doesNotMatch(ui, /(?<!t\()'(In Reichweite|Zeigen ›)'|'Stärke '/);
});
