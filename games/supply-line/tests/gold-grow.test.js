// QA-SOFORT 17.12. (Kohlental W8, Normal): 2 crossbows at their last tier, 1 bolt chain, idle gold, the forecast says
// „Niederlage“ – and no gold line, because the gold plan knew only upgrades. The plan 'grow' (a number in
// CONFIG.goldPlan.modes) also builds crossbows with the bolt factories they need.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { forecastRun } from '../src/sim/forecast.js';
import { goldPlanRun, goldPlanBest } from '../src/sim/trial.js';
import { kohlentalW8 } from './qa-w8.js';
import { tiersOf } from '../src/sim/towers.js';
import { goldPlanView } from '../src/wavebar.js';

test('Kohlental W8: all upgrades bought, the forecast loses – new crossbows with a bolt chain hold the wave', () => {
  const s = kohlentalW8();
  const bows = s.buildings.filter((b) => b.type === 'crossbow');
  assert.equal(s.wave + 1, 8);
  assert.ok(bows.length >= 2 && bows.every((b) => tiersOf(b).join() === '2,2'), 'the QA state: crossbows at the last tier');
  s.lives = 12;
  s.gold = 878;
  const f = forecastRun(s);
  assert.ok(f.fatal, 'without a build the match is lost');
  assert.equal(goldPlanRun(s, 'focus', f.needs), null, 'no upgrade left to buy');
  const g = goldPlanBest(s, f.needs);
  assert.ok(g && !g.res.fatal, 'a plan holds');
  assert.ok(g.plan.builds.includes('crossbow') && g.plan.builds.includes('sawmill'), `crossbows and their chain: ${g.plan.builds}`);
  assert.ok(g.plan.cost <= 878);
  // the smallest plan comes first: one new crossbow with its chain already holds
  assert.equal(g.plan.builds.filter((x) => x === 'crossbow').length, 1);

  const normal = goldPlanView(f, g, false);
  assert.equal(normal.text, 'Dein Gold kann die Welle halten');
  assert.match(normal.note, /Mehr Armbrüste und mehr Bolzen/);
  const easy = goldPlanView(f, g, true);
  assert.equal(easy.id, null, 'no tower to show – the builds do not stand yet');
  // QA 17.12. (trim): the crossbow with its chain holds alone – the upgrades of the whole plan fall away
  assert.match(easy.note, /^\+1 Armbrust, \+\d Sägewerke, \+\d Werkstätten \(\d+ Gold\) · dann ohne Verlust$/);
});

test('a plan of upgrades that holds stays first (ties keep the earlier mode)', () => {
  assert.deepEqual(CONFIG.goldPlan.modes.slice(0, 2), ['focus', 'spread']);
  const nums = CONFIG.goldPlan.modes.slice(2);
  assert.ok(nums.every((n, i) => typeof n === 'number' && (i === 0 || n > nums[i - 1])), 'grow plans smallest first');
});
