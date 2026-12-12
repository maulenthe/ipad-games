// Measurement (SL-Lead 12.12., QA-SOFORT „Niederlage zu schwarz“): how far the real game drifts from the march when the
// player calls waves early. Plays the EAST_N snapshot to the end: wait = countdown each build phase (the march), early =
// every wave called as soon as the build phase starts, mix = given waves called early (QA: 21,23).
// Usage: node tests/finale-drift-try.mjs [snapWave] [seed] [earlyWaves e.g. 21,23]
import { playBot } from './helpers.js';
import { EAST_N } from './bots-nord.js';
import { step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';

const at = +(process.argv[2] ?? 20), seed = +(process.argv[3] ?? 2);
const mixed = (process.argv[4] ?? '21,23').split(',').map(Number);
let snap = null;
playBot(EAST_N, { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, seed, untilWave: at,
  onWave: (s) => { if (s.wave === at) snap = JSON.parse(JSON.stringify(s)); } });
const run = (early) => {
  const s = JSON.parse(JSON.stringify(snap));
  for (let i = 0; i < 60000 && s.phase !== 'won' && s.phase !== 'lost'; i++) {
    if (s.phase === 'build' && early(s.wave + 1)) applyAction(s, { type: 'startWave' });
    step(s, 1 / CONFIG.sim.tickRate);
  }
  return `${s.phase} W${s.wave} ${Math.max(0, s.lives)}♥ (start ${snap.lives}♥)`;
};
console.log('wait ', run(() => false));
console.log('early', run(() => true));
console.log('mix  ', run((w) => mixed.includes(w)));
