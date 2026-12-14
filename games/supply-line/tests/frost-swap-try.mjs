// Balance tool (SL-Lead 14.12., Probe „★ als Tausch“): Frostsee with a softer ★ (map flag `prioYield`).
// Usage: node tests/frost-swap-try.mjs   Env YIELD=3 (0 = old hard ★) SEEDS=1,2 FORK=17
// Prints the bot rows of frost-late-try.mjs and the fork after wave FORK: ★ fixed at the foundry or at the flak works.
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { playBot, steerIron } from './helpers.js';
import { PASSIVE_F, CROSS_F, FLAK_F } from './bots-frost.js';
import { step } from '../src/sim/state.js';

const ID = 'frostsee';
if (process.env.YIELD !== undefined) CONFIG.maps[ID].prioYield = Number(process.env.YIELD) || undefined;
const opts = { mapId: ID, rules: 'campaign', spend: true, grow: true };
const rows = [['flak', FLAK_F, {}], ['bows', CROSS_F, {}], ['fixed', FLAK_F, { grow: false }], ['passiv', PASSIVE_F, {}],
  ['iron', FLAK_F, { difficulty: 'iron' }], ['easy', FLAK_F, { difficulty: 'easy' }]];
const seeds = (process.env.SEEDS ?? '1').split(',').map(Number);
console.log(`prioYield ${CONFIG.maps[ID].prioYield ?? '-'}`);
for (const seed of seeds) for (const [label, orders, extra] of rows) {
  const trace = [];
  const s = playBot(orders, { ...opts, ...extra, seed, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  console.log(`${label.padEnd(6)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min | ${trace.join(' ')}`);
}
const fork = Number(process.env.FORK ?? 17);
const dt = 1 / CONFIG.sim.tickRate;
for (const seed of seeds) {
  const base = playBot(FLAK_F, { ...opts, grow: false, seed, untilWave: fork });
  for (const want of ['foundry', 'flakworks']) {
    const s = JSON.parse(JSON.stringify(base));
    const trace = [];
    while (s.phase !== 'lost' && s.phase !== 'won' && s.wave < fork + 3) {
      steerIron(s, want);
      applyAction(s, { type: 'startWave' });
      while (s.phase === 'wave') step(s, dt);
      trace.push(s.phase === 'lost' ? `W${s.wave}✗` : `W${s.wave} ${s.lives}`);
    }
    console.log(`fork W${fork} s${seed} ★ ${want.padEnd(9)} | ${trace.join(' · ')}`);
  }
}
