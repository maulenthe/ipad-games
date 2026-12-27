// v0.99: „Schutz“ alone said "hält" while walls fell. The card runs tonight ahead and says what will probably be lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { runForecast, startForecast } from '../src/sim/night-forecast.js';
import { morningChoice } from '../src/sim/morning-choice.js';
import { TEXT } from '../src/texts.js';
import { cardBot, runNight } from './helpers.js';

test('the forecast is the night itself: losses, their walls and the life of the keep are what comes when nobody acts', () => {
  let held = 0, fell = 0;
  for (const map of ['short', 'ford']) {
    const state = createState(1, 'normal', map);
    const bot = cardBot();
    while (state.phase === 'day') {
      bot.day(state);
      const safe = morningChoice(state).weak.safe, before = JSON.stringify(state), lost = state.stats.lost;
      const said = runForecast(startForecast(state));
      assert.equal(JSON.stringify(state), before, 'the game itself stays untouched');
      const night = state.night;
      runNight(state);
      assert.equal(said.count, state.stats.lost - lost, `${map} night ${night}`);
      assert.equal(said.lost.filter(l => l.wall).length, state.report.wallsLost, `${map} night ${night}: walls`);
      assert.equal(said.falls, state.phase === 'lost');
      if (!said.falls) assert.equal(said.keep, state.report.castleHp / state.report.castleMaxHp);
      if (safe) held++;
      if (safe && said.count) { fell++; assert.ok(said.lost.every(l => l.pathId != null)); }
    }
  }
  assert.ok(held > 10 && fell > 0, 'sides at 90 % and more do lose walls: that is why the card says it');
});

test('cut into slices the forecast says the same', () => {
  const state = createState(2, 'normal', 'graupass');
  const whole = runForecast(startForecast(state)), job = startForecast(state);
  let part = null;
  while (!part) part = runForecast(job, 7);
  assert.deepEqual(part, whole);
});

test('a passive village hears that its keep falls', () => {
  const state = createState(1, 'normal', 'short');
  while (state.phase === 'day') { const said = runForecast(startForecast(state)); runNight(state); assert.equal(said.falls, state.phase === 'lost'); }
});

test('the words: keep first, then the loss; the stars stand in the picker, the manual and the pause menu; advice names a barracks only as something to build', () => {
  const C = TEXT.choice;
  assert.equal(`${C.keepHolds} · ${C.loss('Mauer', 'Westen', 0)}`, 'Burg hält · Mauer im Westen fällt wohl');
  assert.equal(C.loss('Mauer', 'Westen', 2), 'Mauer im Westen und 2 mehr fallen wohl');
  for (const said of [TEXT.picker.sub(3), TEXT.manualCards[0].lines.at(-1), TEXT.pauseStars(2)]) assert.match(said, /Drei Sterne: Sieg, Burg über halbem Leben, kein Gebäude verloren\./);
  assert.match(TEXT.pauseStars(2), /Bisher verloren: 2\./);
  assert.match(TEXT.end.advice.breachAlone, /baue eine Kaserne/);
  assert.match(readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), /side\.safe && !loses\(side\) \? \[icon\('check'\)\]/);
});
