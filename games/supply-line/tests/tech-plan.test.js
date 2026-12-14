// SL 1.1 Punkt 5 (14.12.): the plan bot researches its own plan instead of the research in its build list – the base of
// tests/tech-pick.mjs, which measures which nodes a bot picks when it may choose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, LAB_K, UNLOCKS } from './helpers.js';

test('a plan bot researches only its plan and the research that unlocks its buildings', () => {
  const s = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: true, plan: ['ammoEff', 'reserve'] });
  const got = Object.keys(s.tech).filter((k) => s.tech[k]).sort();
  assert.deepEqual(got, ['ammoEff', 'reserve'], 'list nodes doubleShift, depot2 and masterwork stay out');
  assert.equal(s.phase, 'won');
  assert.ok(UNLOCKS.has('chainB') && !UNLOCKS.has('ammoEff'), 'chain research stays in the build list');
});
