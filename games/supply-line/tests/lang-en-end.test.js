// CEO 2026-12-03 (English step 9): the end screen in English. Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { t } = await import('../src/i18n.js');
const { CONFIG } = await import('../src/config.js');
const { readyTile } = await import('../src/sim/stats.js');
const { END_BUTTONS } = await import('../src/ui.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|nach|Welle|Sieg|Niederlage|Gegner|Leben|Sterne|Karte|Turm|Türme|Nochmal|Endlos|Deine|Baue)\b/;

test('the end screen texts speak English', () => {
  const texts = [
    ...Object.values(END_BUTTONS), t('Weiter: {name} ›', { name: 'Brass Coast' }), t('Endlos bis Welle {n}', { n: 20 }),
    t('Sieg!'), t('Welle {n} von {total}', { n: 9, total: 14 }), t('Welle {n} (Endlos)', { n: 17 }),
    t('Wenig Leben verloren ({n} von {of} übrig)', { n: 18, of: 20 }), t('Gewinne mit mindestens {need} Leben ({n} übrig)', { need: 15, n: 9 }),
    t('Herausforderung verfehlt: {text}', { text: 'x' }), t(' (schon früher geholt)'), t('Sterne auf dieser Karte: {n} von 3', { n: 2 }),
    t('Besiegte Gegner'), t('Türme feuerbereit'), t('Spielzeit'), t('Besiegt von'), t('Leben nach jeder Welle'),
    t('Gold ausgegeben: {n}', { n: 900 }), t('Gold verdient (davon Rufbonus)'), t('Hergestellt'),
    readyTile({ ready: 80, wave: 9, won: false }, { supply: 64 }).sub, readyTile({ noTowers: true }).sub,
    CONFIG.stats.noGoodsText, CONFIG.stats.noKillsText, CONFIG.stats.noTowerKillsText, ...Object.values(CONFIG.stats.bucketNames),
    ...Object.values(CONFIG.stats.tips), CONFIG.stats.idleResearch, ...CONFIG.campaign.order.map((id) => CONFIG.maps[id].wonTip),
  ];
  for (const s of texts) assert.ok(s && !GERMAN.test(s), String(s));
  assert.equal(readyTile({ ready: 80, wave: 9, won: false }, { supply: 64 }).sub, 'Wave 9: 64 %');
});

test('openEnd builds no German text by hand', () => {
  const ui = readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8');
  const body = ui.slice(ui.indexOf('function nextButton('));
  const end = body.indexOf('  label(t(\'Welle {n}\', { n: 1 })');
  assert.ok(end > 0, 'lives chart found');
  // every visible string literal that starts with a capital letter goes through t()
  const hits = [...body.slice(0, end).matchAll(/(?<!\bt\()['`]([A-ZÄÖÜ★][^'`$]{2,})['`]/g)].map((m) => m[1])
    .filter((x) => GERMAN.test(x));
  assert.deepEqual(hits, []);
  // the lives chart labels its axes in the page language
  assert.doesNotMatch(body.slice(0, end), /\} Leben`|`Welle \$\{w\}`|`Boss \$\{w\}`/);
});

test('the replay goal after a victory speaks English (no German literal in endflow.js)', () => {
  assert.doesNotMatch(t('Gewinne mit mindestens {need} Leben', { need: 15 }), GERMAN);
  const src = readFileSync(new URL('../src/endflow.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 35
  const body = src.slice(src.indexOf('function replayView'), src.indexOf('function retryMap'));
  assert.doesNotMatch(body.replace(/t\('[^']*'/g, ''), /`[^`]*(Sieg|Leben|Sterne)[^`]*`/);
});
