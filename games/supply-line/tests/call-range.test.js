// QA-SOFORT 14.12. (Frostsee W12, v0.344.0): the call button said „jetzt ✗ −12 ♥“, the call cost 0 ♥. The forecast is
// right for its tick, but this close wave swings 0 to −12 ♥ within 3 s of carrier timing. The call-now copies start at
// CONFIG.forecast.callLeads and the button shows the range (sim/forecast.js callRange, wavebar.js callCost).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { forecastStart, forecastStep, forecastResult, callRange } from '../src/sim/forecast.js';
import { callCost } from '../src/wavebar.js';
import { playBot } from './helpers.js';
import { FLAK_F } from './bots-frost.js';

const DT = 1 / CONFIG.sim.tickRate;
const copy = (s) => JSON.parse(JSON.stringify(s));

/** The real match: wait `lead` seconds of build phase, tap „Welle rufen“, play the wave. */
function realCall(s0, lead) {
  const s = copy(s0);
  for (let t = 0; t < lead && s.phase === 'build'; t += DT) step(s, DT);
  const lives = s.lives;
  applyAction(s, { type: 'startWave' });
  while (s.phase === 'wave') step(s, DT);
  return lives - Math.max(0, s.lives);
}

test('callRange: the worst copy, with the best as low; fatal ranks worst; failed copies drop out', () => {
  assert.equal(callRange([null]), null);
  assert.deepEqual(callRange([{ lives: 8 }, { lives: 0 }, null, { lives: 12 }]), { lives: 12, low: 0, lowFatal: undefined });
  const r = callRange([{ lives: 4 }, { lives: 19, fatal: true }]);
  assert.equal(r.fatal, true);
  assert.equal(r.low, 4);
});

test('Frostsee W12 (FLAK_F): the button names the range of calling now, and each copy is the real call at its lead', () => {
  const s = playBot(FLAK_F, { mapId: 'frostsee', rules: 'campaign', spend: true, grow: true, untilWave: 11 });
  assert.equal(s.phase, 'build');
  const res = CONFIG.forecast.callLeads.map((lead) => {
    const job = forecastStart(s, { realOnly: true, now: true, lead });
    while (!forecastStep(job, 1000));
    const f = forecastResult(s, job);
    assert.equal(f.lives, realCall(s, lead), `copy at +${lead} s = the real call then`);
    return f;
  });
  const f = callRange(res);
  assert.ok(f.low < f.lives, `a close wave shows a range, not one number (${f.low}–${f.lives})`);
  assert.match(callCost(f), /^jetzt ✗ (0|−\d+) bis −\d+ ♥$/);
});
