// Messwerkzeug (QA-SOFORT 17.12., Nordlager W4: „Flak ›“ kostet 340 Gold und rettet in dieser Welle kein ♥): a player who
// follows the preview buttons up to wave N, then taps „Flak ›“ with `left` seconds of the build phase left: the chain plan
// for the flak's tile (airSpot) and the flak. Prints the forecast before and after and when the flak fires first.
// node games/supply-line/tests/flak-late-try.mjs [map] [wave] [left …]
import { createState, step, isOver } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { forecastRun } from '../src/sim/forecast.js';
import { trialSpot } from '../src/sim/trial.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { coverageHint } from '../src/sim/breach.js';
import { buildCost } from '../src/sim/talents.js';
import { airSpot } from '../src/placement.js';

const [mapId = 'nordlager', waveArg = '4', ...lefts] = process.argv.slice(2);
const DT = 1 / CONFIG.sim.tickRate;
const s = createState(1, mapId, 'normal', 'campaign');
for (let w = 0; w < Number(waveArg) - 1 && !isOver(s); w++) {
  for (let k = 0; k < 4; k++) {
    const f = forecastRun(s);
    const c = coverageHint(s);
    const none = !s.buildings.some((b) => CONFIG.buildings[b.type].tower);
    if (!f.lives || !(none || c?.low)) break;
    const sp = trialSpot(s, 'crossbow', c?.low ? c.route : null);
    const p = chainPlan(s, 'crossbow', sp);
    if (p?.steps.length && !p.reason && s.gold >= p.cost + buildCost(s, 'crossbow')) for (const st of p.steps) applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
    const sp2 = trialSpot(s, 'crossbow', c?.low ? c.route : null);
    if (!sp2 || !applyAction(s, { type: 'build', building: 'crossbow', col: sp2.col, row: sp2.row }).ok) break;
  }
  const before = s.lives;
  while (!isOver(s) && !(s.phase === 'build' && s.wave === w + 1)) step(s, DT);
  console.log(`W${w + 1} −${before - s.lives} ♥${s.lives} g${Math.floor(s.gold)}`);
}
for (const left of lefts.length ? lefts.map(Number) : [Infinity]) {
  const c = JSON.parse(JSON.stringify(s));
  while (c.phase === 'build' && c.countdown > left) step(c, DT);
  const f0 = forecastRun(c);
  const at = airSpot(c, 'flak');
  const p = chainPlan(c, 'flak', at);
  c.gold = 1e9;
  if (p) for (const st of p.steps) applyAction(c, { type: 'build', building: st.type, col: st.col, row: st.row });
  const sp = airSpot(c, 'flak') ?? at;
  applyAction(c, { type: 'build', building: 'flak', col: sp.col, row: sp.row });
  const f1 = forecastRun(c);
  const fl = c.buildings.filter((b) => b.type === 'flak').at(-1);
  let tt = 0;
  for (; !isOver(c) && tt < 300 && !(fl.shots > 0); tt += DT) step(c, DT);
  console.log(`Bauphase ${Math.round(Math.min(left, s.countdown))} s übrig: ohne −${f0.lives} ♥, Kette ${p?.cost ?? 0} Gold (${p?.steps.map((x) => x.type).join(',') ?? '–'}) + Flak → −${f1.lives} ♥, erster Schuss nach ${tt.toFixed(0)} s`);
}
