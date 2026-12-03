// CEO 2026-12-03: the main menu and the settings in English (?lang=en). Own file = own process, so CONFIG
// is loaded in English here and in German everywhere else.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG, LANG } = await import('../src/config.js');
const { titleButtons } = await import('../src/titleview.js');
const { settingsModel } = await import('../src/settings.js');
const { levelWithTalents } = await import('../src/commander.js');
const { level } = await import('../src/sim/difficulty.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|Sterne|Spiel|Welle)\b/;

test('?lang=en loads CONFIG in English', () => {
  assert.equal(LANG, 'en');
  assert.equal(CONFIG.maps.kohlental.name, 'Coal Vale');
  assert.equal(level('iron').name, 'Iron');
});

test('main menu buttons in English, no German word', () => {
  const m = { cont: null, last: null, next: { name: CONFIG.maps.kohlental.name }, stars: { got: 4, max: 15 },
    talents: { points: 5, spent: 3, free: 2 } };
  const b = titleButtons(m);
  assert.deepEqual(b.map((x) => x.label), ['New game', 'Campaign', 'Commander']);
  assert.deepEqual(b.map((x) => x.sub), ['Coal Vale', '4 of 15 stars', '2 TP free']);
  for (const x of b) assert.doesNotMatch(`${x.label} ${x.sub}`, GERMAN);
});

test('settings in English; the language row names each language in its own words', () => {
  const m = settingsModel({ tipsOn: true, devAllowed: true, lang: 'en' });
  assert.equal(m.title, 'Settings');
  const lang = m.toggles.find((r) => r.id === 'lang');
  assert.equal(lang.label, 'Language');
  assert.equal(lang.on, 'en');
  assert.deepEqual(lang.choices.map((c) => c.label), ['Deutsch', 'English']);
  assert.equal(settingsModel({ tipsOn: true }).toggles.some((r) => r.id === 'lang'), CONFIG.i18n.released, 'hidden before the release');
});

test('difficulty blurbs in English keep the starting funds of the talents', () => {
  const l = levelWithTalents(level('normal'), { startGold: true });
  for (const d of CONFIG.difficulty.order) assert.doesNotMatch(level(d).blurb, GERMAN, d);
  assert.match(level('normal').blurb, /260 gold/);
  assert.match(l.blurb, /260 gold \+ 40 starting funds\./);
});
