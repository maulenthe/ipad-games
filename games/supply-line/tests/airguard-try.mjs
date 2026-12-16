// Measurement (QA-Spaß 16.12., Kohlental W11: „Ich weiß nicht, ob ich 2 oder 5 Armbrüste brauche“): 0–6 crossbows at
// the red line after the card „Neu: Flieger“, the forecast of W11 with guards, arrival HP and the need of the preview.
// node games/supply-line/tests/airguard-try.mjs
import { playBot, LAB_K } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { stepLearn } from '../src/sim/learn.js';
import { forecastRun } from '../src/sim/forecast.js';
import { airGuardLine } from '../src/supplypreview.js';

const SPOTS = [[17, 13], [17, 11], [16, 13], [17, 15], [16, 11], [17, 9]];
for (const gold of [0, 2000]) {
  for (let k = 0; k <= SPOTS.length; k++) {
    const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: 'kohlental', rules: 'campaign', untilWave: 10 });
    stepLearn(s);
    s.gold += gold;
    const built = SPOTS.slice(0, k).filter(([col, row]) => applyAction(s, { type: 'build', building: 'crossbow', col, row }).ok).length;
    const f = forecastRun(s);
    console.log(`Gold +${gold} · ${built} Armbrüste · W11 −${f?.lives} ♥ · ${f?.air ? airGuardLine(s, f.air) : 'hält'}`);
  }
}
