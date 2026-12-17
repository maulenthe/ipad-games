// Messwerkzeug (QA-SOFORT 17.12., „Armbrust ›“ in den ersten Wellen): a player who only follows the preview button.
// Before each wave: while the forecast costs ♥ and (no tower or the reach is low), build the bolt chain if it misses
// (chain: true) and a crossbow on trialSpot of the weakest route; the build phase runs out (as the forecast counts).
// Prints ♥ lost per wave.
// node games/supply-line/tests/w1-chain-try.mjs [map] [waves] [chain 0|1]
import { createState, step, isOver } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { forecastRun } from '../src/sim/forecast.js';
import { trialSpot } from '../src/sim/trial.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { coverageHint } from '../src/sim/breach.js';
import { buildCost } from '../src/sim/talents.js';

const [mapArg, wavesArg = '5', chainArg = '1'] = process.argv.slice(2);
const maps = mapArg && mapArg !== 'all' ? [mapArg] : ['kohlental', 'messingkueste', 'rostfluss', 'eisgang'];
const DT = 1 / CONFIG.sim.tickRate;
for (const mapId of maps) {
  const s = createState(1, mapId, 'normal', 'campaign');
  let line = `${mapId}:`;
  for (let w = 0; w < Number(wavesArg) && !isOver(s); w++) {
    let built = '';
    for (let k = 0; k < 4; k++) {
      const f = forecastRun(s);
      const c = coverageHint(s);
      const none = !s.buildings.some((b) => CONFIG.buildings[b.type].tower);
      if (!f.lives || !(none || c?.low)) break;
      const p = chainArg === '1' ? chainPlan(s, 'crossbow') : null;
      if (p?.steps.length && !p.reason && s.gold >= p.cost + buildCost(s, 'crossbow')) {
        for (const st of p.steps) applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
        built += 'K';
      }
      const sp = trialSpot(s, 'crossbow', c?.low ? c.route : null);
      if (!sp || !applyAction(s, { type: 'build', building: 'crossbow', col: sp.col, row: sp.row }).ok) break;
      built += 'A';
    }
    const before = s.lives;
    const f = forecastRun(s);
    while (!isOver(s) && !(s.phase === 'build' && s.wave === w + 1)) step(s, DT);
    line += ` W${w + 1}[${built}] −${before - s.lives}(fc ${f.lives})`;
  }
  console.log(line, isOver(s) ? 'ENDE' : `♥${s.lives} g${Math.floor(s.gold)}`);
}
