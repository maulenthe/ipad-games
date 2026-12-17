// Erstspieler-Pass 2026-12-03 (Gesellschafter): the first match forgives and leads. A newcomer sees one menu button,
// the guided first match has no countdown pressure and names the build step; Normal from map 2 on and Eisern stay as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { isGuided, menuDifficulty, nextDifficulty, nextMap, menuStars, levelChange } from '../src/campaign.js';
import { titleButtons } from '../src/titleview.js';
import { showsAdvice } from '../src/wavebar.js';

const match = (map, diff, rules = 'campaign') => createState(1, map, diff, rules);
const won = { kohlental: { normal: { win: true, lives: false, challenge: false } } };

test('guided: only the tutorial map on the default or first difficulty while no map is won', () => {
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'normal')), true);
  assert.equal(isGuided(undefined, match(CONFIG.tutorialMap, 'normal')), true);
  assert.equal(isGuided(won, match(CONFIG.tutorialMap, 'normal')), false, 'after the first victory Normal is Normal');
  assert.equal(isGuided({ messingkueste: { easy: { win: true } } }, match(CONFIG.tutorialMap, 'normal')), false, 'a win on any map and difficulty');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'iron')), false, 'Eisern is never softened');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'easy')), true, 'CEO 03.12.: the first match runs on Leicht');
  assert.equal(isGuided(won, match(CONFIG.tutorialMap, 'easy')), false);
  assert.equal(isGuided({}, match('messingkueste', 'normal')), false, 'from map 2 on Normal is Normal');
  assert.equal(isGuided({}, match(CONFIG.tutorialMap, 'normal', 'classic')), false);
  const endless = match(CONFIG.tutorialMap, 'normal');
  endless.endless = true;
  assert.equal(isGuided({}, endless), false);
});

test('guided changes no value of the match: same gold, lives and enemies as Normal', () => {
  assert.deepEqual(Object.keys(CONFIG.tutorial.guided).sort(), ['advice', 'hold', 'spendFrom', 'spendGold'], 'help only: countdown, advice, gold tip');
  assert.equal(showsAdvice('normal'), false, 'Normal itself still names no build step');
  assert.equal(showsAdvice('iron'), false);
});

test('main.js: the guided match holds the countdown and turns the build advice on', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/menumodel.js', import.meta.url), 'utf8') /* Code-Umbau Scheibe 5 */ + readFileSync(new URL('../src/coachflow.js', import.meta.url), 'utf8') /* Code-Atlas Scheibe 25 */;
  assert.match(main, /ui\.stagePending\(\) \|\| \(CONFIG\.tutorial\.guided\.hold && isGuided\(meta\.stars, state\)\)/);
  assert.match(main, /showsAdvice\(level\(state\.difficulty\)\.id\) \|\| \(CONFIG\.tutorial\.guided\.advice && isGuided\(meta\.stars, state\)\)/);
  assert.match(main, /fresh: meta\.tutorial !== 'done'/);
});

test('the tutorial card: praise as a title, ✓ as a spotlight target, a ring on places to tap', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/coachview.js', import.meta.url), 'utf8'));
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
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/menumodel.js', import.meta.url), 'utf8') /* Code-Umbau Scheibe 5 */;
  assert.match(main, /enemyAdvise\(tutorialActive\(\), forecastLoss\(state\), duelAdvice\(\) || nextForecast\(\)\?\.air,\s*!!learnBlock\(state, 'upgrade'\), !!\(fc\.shown && fc\.shown\.wave === state\.wave \+ 1 && !fc\.shown\.ok\)\)/);
});

test('main menu after a defeat: the same map is „Nochmal spielen“', async () => {
  const { titleButtons } = await import('../src/titleview.js');
  const m = { cont: null, last: 'Niederlage · Kohlental', next: { id: 'kohlental', name: 'Kohlental' }, diffName: 'Normal', stars: { got: 0, max: 15 }, talents: { points: 0, spent: 0, free: 0 } };
  assert.equal(titleButtons({ ...m, again: true })[0].label, 'Nochmal spielen');
  assert.equal(titleButtons(m)[0].label, 'Nächste Karte');
  assert.equal(titleButtons({ ...m, first: true })[0].label, 'Spielen', 'no victory yet: there is no „next“ map');
  assert.equal(titleButtons({ ...m, first: true })[0].sub, 'Kohlental · Normal');
});

test('a proven fire step stands alone: the reach chip does not say „Zuerst Nachschub“ next to it', async () => {
  const { coverStep, fireFirst } = await import('../src/wavebar.js');
  const cover = { advice: 'crossbow', gold: null };
  assert.equal(coverStep(cover, { short: true, level: 'low' }).advice, 'first');
  assert.equal(coverStep(cover, { short: true, level: 'low', fire: true }).advice, null);
  assert.match(fireFirst('upgrade', { type: 'crossbow', cost: 25, name: 'Langer Lauf' }), /^Hilft jetzt am meisten: Ausbau „Langer Lauf“ \(Armbrust, 25 Gold\)\. Tippe dazu auf den Turm\.$/);
});

test('guided: unused gold gets a tip in every build phase from wave 2 on, never on a normal match', async () => {
  const { tipCandidates, bannerFor } = await import('../src/hints.js');
  const G = CONFIG.tutorial.guided;
  const s = match(CONFIG.tutorialMap, 'normal');
  s.wave = G.spendFrom;
  s.gold = G.spendGold + 250;
  const ids = (guided) => tipCandidates(s, null, guided).map((x) => x.id);
  assert.equal(ids(true)[0], `spend:${s.wave}`, 'the most important tip');
  assert.ok(!ids(false).some((id) => id.startsWith('spend:')), 'Normal after the first victory: no gold tip');
  assert.match(bannerFor(s, { guided: true }).text, new RegExp(`^Tipp: Du hast ${s.gold} Gold übrig\\. Baue mehr Armbrüste am Pfad`));
  assert.match(bannerFor(s, { guided: 'supply' }).text, /Deinen Türmen fehlt Munition: Tippe auf die Vorschau/, 'short ammo: no more crossbows, the preview names the build');
  assert.notEqual(bannerFor(s, { guided: true, seen: { [`spend:${s.wave}`]: true } })?.id, `spend:${s.wave}`, 'closed: gone for this build phase');
  s.wave += 1;
  assert.equal(ids(true)[0], `spend:${s.wave}`, 'the next build phase names it again');
  s.learned = { upgrade: true };
  assert.match(bannerFor(s, { guided: 'towers' }).text, /oder tippe auf einen Turm und baue ihn aus/, 'upgrades open: the tip names them');
  s.gold = G.spendGold - 1;
  assert.ok(!ids(true).some((id) => id.startsWith('spend:')), 'little gold: no tip');
  s.gold = 999;
  s.wave = G.spendFrom - 1;
  assert.ok(!ids(true).some((id) => id.startsWith('spend:')), 'not before wave 2 – the tutorial speaks');
  s.wave = 5;
  s.phase = 'wave';
  assert.ok(!ids(true).some((id) => id.startsWith('spend:')), 'only in the build phase');
  assert.ok(!tipCandidates({ ...s, phase: 'build' }, 'crossbow', true).some((x) => x.id.startsWith('spend:')), 'not while the player builds');
});

test('an upgrade advice names the research it still needs (Kohlental W9: „HQ ausbauen“ was locked)', async () => {
  const { withResearch } = await import('../src/netplan.js');
  const { applyAction } = await import('../src/sim/actions.js');
  const s = match(CONFIG.tutorialMap, 'normal');
  s.gold = 5000;
  const hq = s.buildings.find((b) => b.type === 'hq');
  const base = 'HQ überlastet · HQ ausbauen';
  assert.equal(withResearch(s, hq, base), `${base} · baue zuerst ein Labor und erforsche „Depot II“`);
  s.learned = { network: true, research: true, upgrade: true };
  assert.ok(applyAction(s, { type: 'build', building: 'lab', col: 9, row: 9 }).ok);
  assert.equal(withResearch(s, hq, base), `${base} · erforsche zuerst „Depot II“`);
  s.tech.depot2 = true;
  assert.equal(withResearch(s, hq, base), base, 'researched: the step alone');
  assert.equal(withResearch(s, null, base), base);
});

// CEO 2026-12-03: the first match starts on Leicht until the first victory; the end window then offers Normal.
test('menu level: a new meta save starts on Leicht, a victory or a choice keeps the chosen level', () => {
  assert.equal(CONFIG.difficulty.first, 'easy');
  assert.equal(menuDifficulty({ stars: {}, difficulty: 'normal' }), 'easy', 'new meta save');
  assert.equal(menuDifficulty({ difficulty: 'normal' }), 'easy', 'no stars at all');
  assert.equal(menuDifficulty({ stars: won, difficulty: 'normal', diffChosen: true }), 'normal', 'with a victory: last choice');
  assert.equal(menuDifficulty({ stars: won, difficulty: 'iron', diffChosen: true }), 'iron');
  assert.equal(menuDifficulty({ stars: won, difficulty: 'normal' }), 'normal', 'first victory just now: Normal');
  assert.equal(menuDifficulty({ stars: {}, difficulty: 'normal', diffChosen: true }), 'normal', 'chosen in the campaign');
  assert.equal(menuDifficulty({ stars: {}, difficulty: 'iron', diffChosen: true }), 'iron');
});

test('after the first victory on Leicht the next map is offered on Normal', () => {
  assert.deepEqual(nextDifficulty({ stars: won, difficulty: 'normal' }, 'easy'), { id: 'normal', up: true });
  assert.deepEqual(nextDifficulty({ stars: won, difficulty: 'normal', diffChosen: true }, 'easy'), { id: 'easy', up: false }, 'a chosen Leicht stays');
  assert.deepEqual(nextDifficulty({ stars: won, difficulty: 'normal', diffChosen: true }, 'iron'), { id: 'iron', up: false });
  assert.deepEqual(nextDifficulty({ stars: won, difficulty: 'normal' }, 'normal'), { id: 'normal', up: false });
});

test('the one button of a newcomer names the level: „Kohlental · Leicht · mit Tutorial“', () => {
  const m = { fresh: true, next: { id: 'kohlental', name: 'Kohlental' }, diffName: 'Leicht', talents: { points: 0 }, stars: { got: 0, max: 15 } };
  const b = titleButtons(m)[0];
  assert.equal(b.label, 'Spielen');
  assert.equal(b.sub, 'Kohlental · Leicht · mit Tutorial');
});

test('main.js: menu, campaign and the „Weiter“ button use the menu level', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/menumodel.js', import.meta.url), 'utf8') /* Code-Umbau Scheibe 5 */ + readFileSync(new URL('../src/endflow.js', import.meta.url), 'utf8') /* Code-Atlas Scheibe 35 */;
  assert.match(main, /meta\.diffChosen \?\?= Object\.keys\(meta\.stars\)\.length > 0/, 'players with a victory notice no change');
  assert.match(main, /currentDifficulty: \(\) => menuDifficulty\(meta\)/);
  assert.match(main, /meta\.diffChosen = true/);
  assert.match(main, /nextDifficulty\(meta, state\.difficulty\)/);
  // QA 07.12.: one next map everywhere – the newest open front on every level
  assert.match(main, /nextMap\(meta\.stars, meta\.best, l\.id, meta\.lastMap, true\)/);
  assert.match(main, /suggestMap: \(difficulty\) => nextMap\(meta\.stars, meta\.best, difficulty, meta\.lastMap, true\)/);
});

// QA 2026-12-04: after the first victory on Leicht end window, menu and campaign name the same next map.
const easyWin = { kohlental: { easy: { win: true, lives: true, challenge: false } } };
test('first victory on Leicht: the menu goes on with map 2 on Normal, never back to map 1', () => {
  assert.equal(menuDifficulty({ stars: easyWin, difficulty: 'normal', diffChosen: false }), 'normal');
  assert.equal(nextMap(easyWin, {}, 'normal', 'kohlental', true), 'messingkueste', 'no level chosen: any victory counts');
  assert.equal(nextMap(easyWin, {}, 'normal', 'kohlental', false), 'kohlental', 'a chosen Normal keeps its own stars');
});

test('menu stars: a first victory on Leicht shows its stars with the level name', () => {
  const s = menuStars(easyWin, 'normal');
  assert.equal(s.got, 2);
  assert.equal(s.level, 'Leicht');
  const both = { kohlental: { easy: { win: true }, normal: { win: true } } };
  assert.equal(menuStars(both, 'normal').level, null, 'stars on the menu level: no name');
  assert.deepEqual(menuStars({}, 'normal'), { got: 0, max: CONFIG.campaign.order.length * 3, level: null });
  const m = { next: { id: 'messingkueste', name: 'Messingküste' }, diffName: 'Normal', talents: { points: 2 }, stars: s };
  assert.equal(titleButtons(m).find((b) => b.id === 'campaign').sub, `2 von ${CONFIG.campaign.order.length * 3} Sternen · Leicht`);
});

test('the end window names the step to Normal in numbers', () => {
  assert.equal(levelChange('easy', 'normal'), 'Ab jetzt Normal: 20 ♥ statt 30 · 260 Gold statt 320 · Gegner +33 % Lebenspunkte');
  assert.equal(levelChange('normal', 'normal'), null);
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /opts\.next\?\.change \? later\(el\('span', \{ class: 'level-change' \}, opts\.next\.change\)\)/);
});
