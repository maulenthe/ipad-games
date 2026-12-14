// Balance tool (QA-SOFORT 14.12., Frostsee W12): the call button's „jetzt“ forecast against the real call after waiting.
// Usage: node tests/callnow-try.mjs [map=frostsee] [botfile=bots-frost] [bot=FLAK_F] [wave=11]   Env WAITS=0,1,3 (seconds of build phase)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { forecastStart, forecastStep, forecastResult } from '../src/sim/forecast.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';

const [map = 'frostsee', file = 'bots-frost', bot = 'FLAK_F', w = '11'] = process.argv.slice(2);
const bots = await import(`./${file}.js`);
const s0 = playBot(bots[bot], { mapId: map, rules: 'campaign', spend: true, grow: true, untilWave: Number(w) });
if (process.env.PRIO != null) CONFIG.maps[map].prioYield = Number(process.env.PRIO) || undefined; // what-if: the ★ yield round
const DT = 1 / CONFIG.sim.tickRate;
const clone = (s) => JSON.parse(JSON.stringify(s));
const out = [];
for (const wait of (process.env.WAITS ?? '0,0.5,1,1.5,2,2.5,3,4,5,6,8,10').split(',').map(Number)) {
  const s = clone(s0);
  for (let t = 0; t < wait && s.phase === 'build'; t += DT) step(s, DT);
  if (process.env.RESET) for (const b of s.buildings) delete b.prioRun; // what-if: the ★ count starts fresh at the call
  const job = forecastStart(s, { realOnly: true, now: true });
  while (!forecastStep(job, 1000));
  const f = forecastResult(s, job);
  const real = clone(s);
  const lives = real.lives;
  applyAction(real, { type: 'startWave' });
  while (real.phase === 'wave') step(real, DT);
  out.push(`${wait}s:${f?.fatal ? '✗' : -f?.lives}${f?.lives === lives - real.lives ? '' : `≠${real.lives - lives}`}`);
}
console.log(`${map} ${bot} W${s0.wave + 1} (${s0.lives}♥) ${out.join(' ')}`);
