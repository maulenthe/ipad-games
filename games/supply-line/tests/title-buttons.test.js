// Clean-Pass 2026-12-03 (Hauptmenü): every menu button is name + one line.
// UX-Pass U10: one main button; the difficulty switch lives in the campaign, the main button names the difficulty.
import test from 'node:test';
import assert from 'node:assert/strict';
import { titleButtons } from '../src/titleview.js';

const base = {
  cont: null, last: null, next: { id: 'kohlental', name: 'Kohlental' }, diffName: 'Normal',
  stars: { got: 4, max: 15 }, talents: { points: 0, spent: 0, free: 0 },
};

test('Erstspieler-Pass: a newcomer sees one button „Spielen“ – no campaign, no commander', () => {
  const b = titleButtons({ ...base, fresh: true, stars: { got: 0, max: 15 } });
  assert.deepEqual(b.map((x) => x.id), ['next']);
  assert.equal(b[0].label, 'Spielen');
  assert.equal(b[0].primary, true);
  assert.equal(b[0].sub, 'Kohlental · Normal · mit Tutorial'); // CEO 03.12.: the button names the level
  const running = titleButtons({ ...base, fresh: true, cont: 'Kohlental · vor Welle 1 · Normal' });
  assert.deepEqual(running.map((x) => x.id), ['cont'], 'a tutorial match in progress: only „Weiterspielen“');
  // after the tutorial the campaign comes; the commander waits for the first talent point
  assert.deepEqual(titleButtons({ ...base, stars: { got: 0, max: 15 } }).map((x) => x.id), ['next', 'campaign']);
});

test('a menu with talent points: Nächste Karte is the main button and names map and difficulty once', () => {
  const b = titleButtons({ ...base, talents: { points: 4, spent: 0, free: 4 } });
  assert.deepEqual(b.map((x) => x.id), ['next', 'campaign', 'commander']);
  assert.equal(b[0].primary, true);
  assert.equal(b[0].label, 'Nächste Karte');
  assert.equal(b[0].sub, 'Kohlental · Normal');
  assert.equal(b[1].sub, '4 von 15 Sternen');
  assert.equal(b[1].star, true);
  for (const x of b.slice(1)) assert.ok(!x.sub.includes('Normal'), x.sub);
  assert.equal(b[2].sub, '4 Talentpunkte frei');
});

test('a running match: Weiterspielen is the one main button, no second way to a new map (U10)', () => {
  const b = titleButtons({ ...base, cont: 'Kohlental · Welle 3/14 · Normal', last: null, talents: { points: 1, spent: 0, free: 1 } });
  assert.deepEqual(b.map((x) => x.id), ['cont', 'campaign', 'commander']);
  assert.deepEqual(b.filter((x) => x.primary).map((x) => x.id), ['cont']);
});

test('the commander line says one thing: free points, or points spent', () => {
  const free = titleButtons({ ...base, talents: { points: 5, spent: 3, free: 2 } }).at(-1);
  assert.equal(free.sub, '2 Talentpunkte frei');
  assert.equal(free.tone, 'free');
  const spent = titleButtons({ ...base, talents: { points: 5, spent: 5, free: 0 } }).at(-1);
  assert.equal(spent.sub, '5 Talentpunkte verteilt');
  assert.equal(spent.tone, '');
});

test('every button has the same fields', () => {
  const b = titleButtons({ ...base, cont: 'x', last: 'y', talents: { points: 2, spent: 1, free: 1 } });
  for (const x of b) assert.deepEqual(Object.keys(x).sort(), ['id', 'label', 'primary', 'star', 'sub', 'tone']);
});

test('U10: the main menu has no difficulty switch and no guide button; the guide sits in the settings', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const title = ui.slice(ui.indexOf('function renderTitle()'), ui.indexOf('function openTitle()'));
  assert.doesNotMatch(title, /title-diff|diffBtns|openHelp/);
  const settings = ui.slice(ui.indexOf('function openSettings('), ui.indexOf('// --- Main menu'));
  assert.match(settings, /openHelp\(/);
});

test('POLISH 4: a finished match is one small text line under the main button, not a big button', async () => {
  const { titleLastLine } = await import('../src/titleview.js');
  const b = titleButtons({ ...base, last: 'Niederlage · Hafenfestung · Welle 3/15', talents: { points: 2, spent: 0, free: 2 } });
  assert.ok(!b.some((x) => x.id === 'last'));
  const line = titleLastLine({ last: 'Niederlage · Hafenfestung · Welle 3/15' });
  assert.equal(line.label, 'Letzte Partie');
  assert.equal(line.sub, 'Niederlage · Hafenfestung · Welle 3/15', 'wraps only between the parts');
  assert.equal(titleLastLine({ last: null }), null);
});

test('POLISH 4: Feedback sits once – main menu and ☰ menu, not again in the settings', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const settings = ui.slice(ui.indexOf('function openSettings(back)'), ui.indexOf('// --- Main menu'));
  assert.doesNotMatch(settings, /openFeedback/);
  const title = ui.slice(ui.indexOf('function renderTitle()'), ui.indexOf('function openTitle()'));
  assert.equal(title.match(/openFeedback/g).length, 1);
});
