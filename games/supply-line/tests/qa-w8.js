// QA-SOFORT 17.12. (Kohlental W8): the state of the QA player – shared by gold-grow.test.js and shot-gold-grow.mjs.
import { createState, step, isOver } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { forecastRun } from '../src/sim/forecast.js';
import { trialSpot, goldPlanRun } from '../src/sim/trial.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { coverageHint } from '../src/sim/breach.js';
import { buildCost } from '../src/sim/talents.js';

/** The QA player: the first button (chain + crossbows) in W1–W3, the upgrade plan when the forecast costs ♥, every wave called at once. */
export function kohlentalW8() {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (let w = 0; w < 7 && !isOver(s); w++) {
    for (let k = 0; k < 4 && w < 3; k++) {
      const f = forecastRun(s);
      const c = coverageHint(s);
      const none = !s.buildings.some((b) => CONFIG.buildings[b.type].tower);
      if (!f.lives || !(none || c?.low)) break;
      const p = chainPlan(s, 'crossbow');
      if (p?.steps.length && !p.reason && s.gold >= p.cost + buildCost(s, 'crossbow')) {
        for (const st of p.steps) applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
      }
      const sp = trialSpot(s, 'crossbow', c?.low ? c.route : null);
      if (!sp || !applyAction(s, { type: 'build', building: 'crossbow', col: sp.col, row: sp.row }).ok) break;
    }
    const g = w >= 3 && forecastRun(s)?.lives > 0 ? goldPlanRun(s, 'focus') : null;
    if (g && !g.res.fatal) for (const u of g.plan.ups) applyAction(s, { type: 'upgradeTower', id: u.id, path: u.path });
    applyAction(s, { type: 'startWave' });
    while (!isOver(s) && !(s.phase === 'build' && s.wave === w + 1)) step(s, 1 / CONFIG.sim.tickRate);
  }
  return s;
}

