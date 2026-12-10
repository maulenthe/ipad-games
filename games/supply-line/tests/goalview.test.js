// Goal of the match (goalview.js, moved out of main.js, Code-Atlas Scheibe 10): wave track, boss waves, goal card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { waveCount } from '../src/sim/waves.js';
import { bossWaves, bossNameOf, hudGoal, goalText, shiftView } from '../src/goalview.js';

test('the goal card names the waves left and every boss wave', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  const total = waveCount(s);
  const bosses = bossWaves(s, total);
  assert.ok(bosses.includes(total), 'the finale is a boss wave');
  assert.equal(bossNameOf(s, total), 'Dampfkoloss');
  assert.equal(bossNameOf(s, 1), '');
  const g = hudGoal(s, () => { throw new Error('asked outside endless mode'); });
  assert.deepEqual(g.bossWaves, bosses);
  const card = goalText(s, g);
  assert.equal(card.title, `Ziel: ${total} Wellen überstehen`);
  assert.match(card.text, new RegExp(`^Noch ${total} Wellen\\. Boss in .*Welle ${total}: Dampfkoloss`));
  assert.equal(card.stars.length, 3);
  assert.equal(shiftView(s), null, 'no shift outside endless mode');
});

test('a running wave counts as not done yet', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.wave = 3;
  const built = hudGoal(s, () => 0);
  s.phase = 'wave';
  const running = hudGoal(s, () => 0);
  assert.equal(built.done, 3);
  assert.equal(running.done, 2);
});
