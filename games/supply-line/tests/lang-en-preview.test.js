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

// QA 2026-12-03: the wave report chip and window, the boss card and the build speed note were still German.
test('the wave report, the boss card and the build speed note speak English', async () => {
  const { reportHead, dryText, idleFixText } = await import('../src/sim/stats.js');
  const { bossFacts } = await import('../src/boss.js');
  const { CONFIG } = await import('../src/config.js');
  const texts = [
    reportHead({ wave: 6, lost: 0, clean: 6 }).text, reportHead({ wave: 12, lost: 8, clean: 0 }).text, reportHead({ wave: 2, lost: 0, clean: 1 }).text,
    dryText({ type: 'crossbow', count: 1, towers: 3, secs: 12 }), dryText({ type: 'crossbow', count: 3, towers: 3, secs: 12, ammo: 'bolts' }),
    dryText({ type: 'crossbow', count: 2, towers: 5, secs: 7 }),
    idleFixText({ gold: 120, fix: { types: ['sawmill'], counts: [1], cost: 200 } }),
    idleFixText({ gold: 420, fix: { types: ['sawmill'], counts: [2], cost: 200 } }),
    ...bossFacts('colossus', 4200), CONFIG.sim.buildSpeedNote,
    t('Ankündigung'), t('Welle {n}: {name}', { n: 14, name: CONFIG.enemies.colossus.name }), t('{name} ist da!', { name: 'X' }),
    t('Bilanz'), t('Gold verdient'), t('Leben verloren'), t('Lieferungen'), t('Versorgung'), t('Bester Turm: '),
    t('{gold} Gold nicht genutzt – genug für {bows} und Turm-Ausbau.', { gold: 900, bows: t('{n} Armbrüste', { n: 6 }) }),
  ];
  for (const s of texts) assert.ok(typeof s === 'number' || !GERMAN.test(s), String(s));
  assert.equal(reportHead({ wave: 6, lost: 0, clean: 6 }).text, 'Wave 6 cleared · ✓ 6 without loss');
  assert.equal(reportHead({ wave: 12, lost: 8, clean: 0 }).text, 'Wave 12 survived · −8 ♥');
  assert.match(bossFacts('colossus').join(' · '), /releases \d+× Swarm/);
  // nothing in the report, the boss card or the boss facts is built in German by hand
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.doesNotMatch(src('boss.js'), /(?<!t\()[`'](Panzerung|kostet|lässt|Baue)/);
  assert.doesNotMatch(src('main.js'), /showBossCard\([^)]*(?<!t\()'(Boss|Ankündigung)'/);
  assert.doesNotMatch(src('ui.js'), /(?<!t\()[`'](Welle \$\{m\.wave\} (überstanden|geschafft)|Bilanz['`]|Gold verdient['`]|Engpass: |★ Leben-Stern verloren|Bester Turm: )/);
});

test('a holding forecast speaks English (QA 07.12.)', () => {
  const v = W.holdsView({ ok: false, lives: 0, lost: 4, ammo: 'bolts' });
  assert.equal(v.text, 'Forecast: ✓ holds');
  assert.doesNotMatch(v.cause, GERMAN, v.cause);
  assert.doesNotMatch(W.holdsView({ ok: false, lives: 0 }).cause, GERMAN);
});
