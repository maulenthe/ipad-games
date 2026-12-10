// QA 2026-12-03 (Messingküste, Endlos W16–21): goal and progress stay visible in endless mode – the record replaces
// the campaign stars in the top bar, and the endless toast is not overwritten by the tempo note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { endlessGoal, goalModel } from '../src/campaign.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');

test('endless goal: the record to beat, then the new record in gold', () => {
  assert.deepEqual(endlessGoal(15, 15), { wave: 15, beaten: false, text: 'Rekord: Welle 15' });
  assert.deepEqual(endlessGoal(18, 22), { wave: 22, beaten: false, text: 'Rekord: Welle 22' });
  assert.deepEqual(endlessGoal(23, 22), { wave: 23, beaten: true, text: 'Neuer Rekord: Welle 23' });
  const m = goalModel({ done: 16, running: false, total: 15, lives: 9, startLives: 20, endless: true, record: endlessGoal(16, 15) });
  assert.equal(m.record.beaten, true);
});

test('top bar shows the record instead of the stars in endless mode', () => {
  assert.match(ui, /if \(m\.record\) goalStars\.replaceChildren\(el\('span', \{ class: `goal-rec/);
  assert.match(readFileSync(new URL('../src/goalview.js', import.meta.url), 'utf8'), /record: s\.endless \? endlessGoal\(/); // Code-Umbau Scheibe 10
});

test('the endless toast names the record and holds the tempo note back', () => {
  assert.match(CONFIG.campaign.endlessGoal.toast, /\{n\}/);
  assert.match(main, /quietUntil = performance\.now\(\) \+ CONFIG\.anim\.endlessToastSeconds \* 1000/);
  assert.match(main, /!tutorialActive\(\) && performance\.now\(\) >= quietUntil\)/);
});

test('wave 17 in progress is displayed as 17 while records count 16 held waves', () => {
  const game = { wave: 17, phase: 'wave', endless: true };
  const held = game.wave - 1;
  const model = goalModel({ done: held, running: true, total: 15, lives: 9, startLives: 20,
    endless: game.endless, record: endlessGoal(held, 15) });
  assert.equal(model.wave, game.wave);
  assert.equal(model.done, 16);
  assert.equal(model.record.wave, 16);
  const between = goalModel({ done: 17, running: false, total: 15, lives: 9, startLives: 20, endless: true });
  assert.equal(between.wave, 17);
});
