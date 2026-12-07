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
  assert.deepEqual(b.map((x) => x.label), ['Next map', 'Campaign', 'Commander']);
  assert.deepEqual(b.map((x) => x.sub), ['Coal Vale', '4 of 15 stars', '2 talent points free']);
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

// Englisch Schritt 2 (v0.80.0): campaign, commander, records and challenges in English.
const { commanderModel } = await import('../src/commander.js');
const { starRows, starHead } = await import('../src/campaign.js');
const { challengeText } = await import('../src/sim/challenge.js');
const { recordText } = await import('../src/records.js');

test('campaign texts in English: star chips, head, challenges, records', () => {
  const texts = [
    starHead(15),
    ...starRows(15, 'At most 4 depots').flatMap((r) => [r.text, r.title]),
    recordText(null), recordText({ wave: 9, won: false }), recordText({ wave: 15, won: true, lives: 12, total: 15 }),
    recordText({ wave: 22, won: true, lives: 3, total: 15 }),
  ];
  for (const m of CONFIG.campaign.order) {
    const c = CONFIG.maps[m].campaign?.challenge;
    if (c) texts.push(challengeText(c));
  }
  for (const x of texts) assert.doesNotMatch(x, GERMAN, x);
  assert.equal(challengeText(CONFIG.maps.kohlental.campaign.challenge), 'At most 4 depots');
  assert.equal(recordText({ wave: 15, won: true, lives: 12, total: 15 }), 'Victory with 12 lives');
});

test('commander in English: branches, talents, before → after rows and hints', () => {
  const m = commanderModel({ kohlental: { normal: { win: true, lives: true, challenge: false } } }, {}, 'normal');
  assert.deepEqual(m.branches.map((b) => b.name), ['Logistics', 'Industry', 'Firepower']);
  for (const b of m.branches) {
    for (const n of b.nodes) {
      const line = `${n.name} ${n.desc} ${n.need} ${n.delta?.label ?? ''} ${n.delta?.text ?? ''}`;
      assert.doesNotMatch(line, GERMAN, line);
    }
  }
  const gold = m.branches[1].nodes[0].delta;
  assert.equal(gold.label, 'Start gold Normal');
  assert.equal(gold.text, '260 → 300 gold');
});
