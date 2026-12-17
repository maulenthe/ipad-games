// Measurement (QA-SOFORT 17.12., Kohlental W10 → W11: „3 von ≈4“ after the third crossbow): crossbows one by one on the
// tiles „Armbrust ›“ picks (placement.js airSpot); after each the forecast of W11 and the need of the preview line
// („Luftschutz n von ≈m“, src/airneed.js). The need must stay the same.
// node games/supply-line/tests/airneed-try.mjs
import { playBot, LAB_K } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { stepLearn } from '../src/sim/learn.js';
import { forecastRun } from '../src/sim/forecast.js';
import { airSpot } from '../src/placement.js';
import { airNeedRun } from '../src/airneed.js';
import { airGuardLine } from '../src/supplypreview.js';

const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: 'kohlental', rules: 'campaign', untilWave: 10 });
stepLearn(s);
s.gold += 5000;
for (let k = 0; k <= 4; k++) {
  if (k) {
    const p = airSpot(s, 'crossbow');
    if (!p || !applyAction(s, { type: 'build', building: 'crossbow', col: p.col, row: p.row }).ok) { console.log('kein Platz'); break; }
  }
  const t0 = performance.now();
  const f = forecastRun(s);
  const need = f?.air ? airNeedRun(s, 'crossbow') : null;
  console.log(`${k} Armbrüste · W11 −${f?.lives} ♥ · ${f?.air ? airGuardLine(s, f.air, need) : 'hält'} · ${Math.round(performance.now() - t0)} ms`);
}
