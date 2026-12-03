// Erstspieler-Pass 2026-12-03 (Gesellschafter): the first match forgives and leads. A newcomer sees one menu button,
// the guided first match has no countdown pressure and names the build step; Normal from map 2 on and Eisern stay as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { isGuided } from '../src/campaign.js';
import { showsAdvice } from '../src/wavebar.js';

const match = (map, diff, rules = 'campaign') => createState(1, map, diff, rules);
const won = { kohlental: { normal: { win: true, lives: false, challenge: false } } };

test('guided: only the tutorial map on the default difficulty while no map is won', () => {
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'normal')), true);
  assert.equal(isGuided(undefined, match(CONFIG.tutorialMap, 'normal')), true);
  assert.equal(isGuided(won, match(CONFIG.tutorialMap, 'normal')), false, 'after the first victory Normal is Normal');
  assert.equal(isGuided({ messingkueste: { easy: { win: true } } }, match(CONFIG.tutorialMap, 'normal')), false, 'a win on any map and difficulty');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'iron')), false, 'Eisern is never softened');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'easy')), false, 'Leicht has its own help');
  assert.equal(isGuided({}, match('messingkueste', 'normal')), false, 'from map 2 on Normal is Normal');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'normal', 'classic')), false);
  const endless = match(CONFIG.tutorialMap, 'normal');
  endless.endless = true;
  assert.equal(isGuided({}, endless), false);
});

test('guided changes no value of the match: same gold, lives and enemies as Normal', () => {
  assert.deepEqual(Object.keys(CONFIG.tutorial.guided).sort(), ['advice', 'hold'], 'help only: countdown and advice');
  assert.equal(showsAdvice('normal'), false, 'Normal itself still names no build step');
  assert.equal(showsAdvice('iron'), false);
});

test('main.js: the guided match holds the countdown and turns the build advice on', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /ui\.stagePending\(\) \|\| \(CONFIG\.tutorial\.guided\.hold && isGuided\(meta\.stars, state\)\)/);
  assert.match(main, /showsAdvice\(level\(state\.difficulty\)\.id\) \|\| \(CONFIG\.tutorial\.guided\.advice && isGuided\(meta\.stars, state\)\)/);
  assert.match(main, /fresh: meta\.tutorial !== 'done'/);
});

test('the tutorial card: praise as a title, ✓ as a spotlight target, a ring on places to tap', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /coachTitle\.textContent = model\.title/);
  assert.match(ui, /key === 'confirm'/);
  assert.match(ui, /spot\.classList\.toggle\('tap'/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.spot\.tap::after/);
  assert.match(css, /\.res\.lives i::before \{ content: '♥'; \}/, 'lives are a heart in the HUD too');
  const titles = CONFIG.tutorial.steps.filter((s) => s.title);
  assert.equal(titles.length, 1, 'one praise');
});

test('a new enemy names no counter while tower upgrades are locked (wave 4: „Kadenz“ opens after wave 4)', async () => {
  const { enemyAdvise } = await import('../src/hints.js');
  assert.equal(enemyAdvise(false, true, null), true);
  assert.equal(enemyAdvise(false, true, null, true), false, 'upgrades locked: traits only');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /enemyAdvise\(tutorialActive\(\), forecastLoss\(state\), duelAdvice\(\), !!learnBlock\(state, 'upgrade'\)\)/);
});

test('main menu after a defeat: the same map is „Nochmal spielen“', async () => {
  const { titleButtons } = await import('../src/titleview.js');
  const m = { cont: null, last: 'Niederlage · Kohlental', next: { id: 'kohlental', name: 'Kohlental' }, diffName: 'Normal', stars: { got: 0, max: 15 }, talents: { points: 0, spent: 0, free: 0 } };
  assert.equal(titleButtons({ ...m, again: true })[0].label, 'Nochmal spielen');
  assert.equal(titleButtons(m)[0].label, 'Nächste Karte');
});
