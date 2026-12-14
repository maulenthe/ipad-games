// Balance tool (SL-Lead 14.12., Probe „★ als Tausch“): Frostsee with a softer ★ (map flag `prioYield`).
// Usage: node tests/frost-swap-try.mjs   Env YIELD=3 (0 = old hard ★) SEEDS=1,2 FROM=14 GROW=0 (trial in the fixed match)
//   LATE='[null,[["flyer",28,0.3,6]]]' (late waves as in maps-chapter3.js) LATEHP=3
// Prints the bot rows of frost-late-try.mjs and the swap trial (sim/steertrial.js) at the start of each build phase
// from wave FROM in the main bot's match: ♥ after the trial horizon with ★ at the foundry and with ★ at the flak works.
import { CONFIG } from '../src/config.js';
import { longer } from '../src/latewaves.js';
import { swapTrialRun } from '../src/sim/steertrial.js';
import { playBot } from './helpers.js';
import { PASSIVE_F, CROSS_F, FLAK_F } from './bots-frost.js';

const ID = 'frostsee';
if (process.env.YIELD !== undefined) CONFIG.maps[ID].prioYield = Number(process.env.YIELD) || undefined;
if (process.env.LATE) {
  const c = CONFIG.maps[ID].campaign;
  const k = c.late.length;
  const orig = [...c.waves.slice(0, -1 - k), { ...c.waves.at(-1), wave: c.waves.at(-1).wave - k }];
  c.late = JSON.parse(process.env.LATE);
  c.waves = longer(orig, c.late);
  c.hpRamp = [orig.length - 1, c.waves.length, Number(process.env.LATEHP ?? c.lateHp ?? 3)];
}
const opts = { mapId: ID, rules: 'campaign', spend: true, grow: true };
const rows = [['flak', FLAK_F, {}], ['bows', CROSS_F, {}], ['fixed', FLAK_F, { grow: false }], ['passiv', PASSIVE_F, {}],
  ['iron', FLAK_F, { difficulty: 'iron' }], ['easy', FLAK_F, { difficulty: 'easy' }]];
const seeds = (process.env.SEEDS ?? '1').split(',').map(Number);
console.log(`prioYield ${CONFIG.maps[ID].prioYield ?? '-'} · waves ${CONFIG.maps[ID].campaign.waves.length}`);
for (const seed of seeds) for (const [label, orders, extra] of rows) {
  const trace = [];
  const s = playBot(orders, { ...opts, ...extra, seed, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  console.log(`${label.padEnd(6)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min | ${trace.join(' ')}`);
}
const from = Number(process.env.FROM ?? 14);
for (const seed of seeds) {
  const snaps = [];
  playBot(FLAK_F, { ...opts, grow: process.env.GROW !== '0', seed, onWave: (st) => { if (st.wave >= from && st.phase === 'build') snaps.push(JSON.parse(JSON.stringify(st))); } });
  const line = snaps.map((st) => {
    const r = swapTrialRun(st);
    if (!r) return `W${st.wave}: -`;
    const [g, a] = r.ways.map((w) => (w.lost ? '✗' : w.lives));
    const mark = g === a ? '=' : (a === '✗' || g > a) ? 'G' : 'F';
    return `W${st.wave}→${r.until} ${mark} ${g}/${a}`;
  });
  console.log(`trial s${seed} (Gießerei/Flakwerk) | ${line.join(' · ')}`);
}
