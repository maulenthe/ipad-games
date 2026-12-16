// QA 16.12. („Sichtbarer machen: Touch-Bedienung“): the first match never showed pan and zoom. The last tutorial card
// names the gestures (step.gestures), and the gesture hint shows the fingers while that card is open – also on the
// tutorial map, which fits the screen. The tutorial keeps 10 steps (STANDARDS §7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { EN } from '../src/lang/en.js';
import { stepAt, stepCount } from '../src/tutorial.js';
import { panHintDue } from '../src/panhint.js';

test('the last card names zoom and drag, in German and English', () => {
  const last = stepAt(stepCount() - 1);
  assert.equal(last.id, 'done');
  assert.equal(last.gestures, true);
  assert.equal(CONFIG.tutorial.steps.filter((s) => s.gestures).length, 1);
  assert.match(last.text, /Zoome oder verschiebe die Karte/);
  assert.match(EN.config.tutorial.steps[stepCount() - 1].text, /Zoom or move the map/);
});

test('the gesture hint shows with the card, also on the tutorial map that fits the screen', () => {
  const base = { seen: false, tutorial: true, mapId: CONFIG.tutorialMap, phase: 'build', busy: false, calm: true, fits: true };
  assert.equal(panHintDue(base), false, 'without the card: never in the tutorial');
  assert.equal(panHintDue({ ...base, asked: true }), true);
  assert.equal(panHintDue({ ...base, asked: true, seen: true }), false, 'gone once the player panned or zoomed');
  assert.equal(panHintDue({ ...base, asked: true, busy: true }), false);
  assert.equal(panHintDue({ ...base, asked: true, working: true }), false);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /const asked = tutorialActive\(\) && !!stepAt\(meta\.tutorial\)\?\.gestures/);
  assert.match(main, /if \(!panHint\.tick\(now\) && !panAsked\) markTipSeen\('panZoom'\)/, 'only a real gesture counts as seen');
  // QA-SOFORT 16.12.: the card closes after 10 s, the fingers stay – the time-out of a tutorial showing still never counts
  assert.match(main, /panHint\.show\([^)]*\)\);\n\s*panAsked = asked;/, 'the showing remembers that the card asked');
});

// QA 16.12. („Sichtbarer machen: Boden- und Luft-Gegner“): in the first match the flyers came only with the boss.
test('Kohlental: 2 flyers come alone in wave 11, the preview marks them new with „fliegt“', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { waveGroups, newEnemyTypes } = await import('../src/sim/waves.js');
  const { enemyTraits } = await import('../src/hints.js');
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (let w = 1; w < 11; w++) assert.ok(!newEnemyTypes(w, s).includes('flyer'), `no flyer before wave 11 (${w})`);
  assert.deepEqual(newEnemyTypes(11, s), ['flyer']);
  const groups = waveGroups(11, s);
  const air = groups.filter((g) => g.type === 'flyer');
  assert.equal(air.reduce((n, g) => n + g.count, 0), 2);
  const groundEnd = Math.max(...groups.filter((g) => g.type !== 'flyer').map((g) => g.delay + (g.count - 1) * g.interval));
  assert.ok(air.every((g) => g.delay >= groundEnd), `alone: flyers from ${air[0].delay} s, ground until ${groundEnd} s`);
  assert.ok(enemyTraits('flyer').includes(CONFIG.preview.trait.air));
});
